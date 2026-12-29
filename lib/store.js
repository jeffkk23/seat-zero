const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_DATA_DIR = path.join(ROOT_DIR, 'data');
const DEFAULT_ADVISORS_DIR = path.join(DEFAULT_DATA_DIR, 'advisors');
const PRESETS_DIR = path.join(DEFAULT_DATA_DIR, 'presets');

function resolveDataDir(cliDataDir) {
  const raw = cliDataDir || process.env.SEAT_ZERO_DATA_DIR || DEFAULT_DATA_DIR;
  return path.resolve(raw);
}

function getPaths(dataDir) {
  const base = resolveDataDir(dataDir);
  return {
    base,
    statePath: path.join(base, 'portfolio_state.json'),
    backupsDir: path.join(base, 'backups'),
    exportsDir: path.join(base, 'exports'),
    customAdvisorsDir: path.join(base, 'advisors', 'custom'),
    defaultAdvisorsDir: DEFAULT_ADVISORS_DIR,
    presetsDir: PRESETS_DIR
  };
}

function ensureDirs(paths) {
  for (const dir of [paths.base, paths.backupsDir, paths.exportsDir, paths.customAdvisorsDir]) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
}

function validateState(state) {
  if (!state || typeof state !== 'object') throw new Error('Invalid portfolio state object');
  if (!Array.isArray(state.cash_accounts)) throw new Error('Missing cash_accounts array');
  if (!Array.isArray(state.positions)) throw new Error('Missing positions array');
  for (const c of state.cash_accounts) {
    if (typeof c.amount !== 'number' || Number.isNaN(c.amount) || c.amount < 0) {
      throw new Error(`Invalid cash balance for ${c.platform || c.id}: ${c.amount}`);
    }
  }
  for (const p of state.positions) {
    if (typeof p.qty !== 'number' || Number.isNaN(p.qty) || p.qty < 0) {
      throw new Error(`Invalid position qty for ${p.symbol}: ${p.qty}`);
    }
  }
}

function loadPreset(presetId = 'fomo_engineer') {
  const safeId = String(presetId || 'fomo_engineer').replace(/[^a-zA-Z0-9_-]/g, '');
  const p = path.join(PRESETS_DIR, `${safeId}.json`);
  const fallback = path.join(PRESETS_DIR, 'fomo_engineer.json');
  const target = fs.existsSync(p) ? p : fallback;
  return JSON.parse(fs.readFileSync(target, 'utf8'));
}

function listPresets() {
  if (!fs.existsSync(PRESETS_DIR)) return [];
  return fs.readdirSync(PRESETS_DIR)
    .filter(f => f.endsWith('.json'))
    .map(f => {
      try {
        const obj = JSON.parse(fs.readFileSync(path.join(PRESETS_DIR, f), 'utf8'));
        return {
          id: obj.preset_id || f.replace(/\.json$/, ''),
          title_zh: obj.profile?.title_zh || f,
          title_en: obj.profile?.title_en || f,
          subtitle_zh: obj.profile?.subtitle_zh || '',
          subtitle_en: obj.profile?.subtitle_en || ''
        };
      } catch (_) {
        return null;
      }
    })
    .filter(Boolean);
}

function initStateIfNeeded(paths, presetId = 'fomo_engineer') {
  ensureDirs(paths);
  if (!fs.existsSync(paths.statePath)) {
    const initial = loadPreset(presetId);
    initial.last_modified_iso = new Date().toISOString();
    fs.writeFileSync(paths.statePath, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function readState(paths, presetId = 'fomo_engineer') {
  initStateIfNeeded(paths, presetId);
  const raw = fs.readFileSync(paths.statePath, 'utf8');
  return JSON.parse(raw);
}

function createBackup(paths, reason = 'update') {
  ensureDirs(paths);
  if (!fs.existsSync(paths.statePath)) return null;
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 15);
  const safeReason = String(reason).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'update';
  const dest = path.join(paths.backupsDir, `portfolio_${stamp}_${safeReason}.json`);
  fs.copyFileSync(paths.statePath, dest);

  // Keep latest 50 backups to prevent unbounded disk growth
  const all = fs.readdirSync(paths.backupsDir).filter(f => f.endsWith('.json')).sort().reverse();
  for (const old of all.slice(50)) {
    try { fs.unlinkSync(path.join(paths.backupsDir, old)); } catch (_) {}
  }
  return dest;
}

function writeState(paths, state, reason = 'update') {
  validateState(state);
  ensureDirs(paths);
  createBackup(paths, reason);
  state.last_modified_iso = new Date().toISOString();
  const tmp = paths.statePath + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, paths.statePath);
  return state;
}

function listBackups(paths) {
  ensureDirs(paths);
  return fs.readdirSync(paths.backupsDir)
    .filter(f => f.endsWith('.json'))
    .map(f => {
      const st = fs.statSync(path.join(paths.backupsDir, f));
      return { name: f, size: st.size, time_iso: st.mtime.toISOString() };
    })
    .sort((a, b) => b.name.localeCompare(a.name))
    .slice(0, 25);
}

// Lightweight zero-dependency Markdown frontmatter parser/serializer for advisor prompts
function parseAdvisorMarkdown(raw, filename, isCustom = false) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const meta = {};
  let body = raw;
  if (m) {
    body = m[2].trim();
    for (const line of m[1].split(/\r?\n/)) {
      const idx = line.indexOf(':');
      if (idx === -1) continue;
      const k = line.slice(0, idx).trim();
      let v = line.slice(idx + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (/^\d+$/.test(v)) v = Number(v);
      meta[k] = v;
    }
  }
  const id = meta.id || filename.replace(/\.md$/i, '');
  return {
    id,
    seat_no: typeof meta.seat_no === 'number' ? meta.seat_no : 99,
    name_zh: meta.name_zh || id,
    name_en: meta.name_en || meta.name_zh || id,
    style_zh: meta.style_zh || '',
    style_en: meta.style_en || meta.style_zh || '',
    stance: meta.stance || 'balanced',
    color: meta.color || '#1d4ed8',
    badge_zh: meta.badge_zh || '自定义',
    badge_en: meta.badge_en || 'Custom',
    is_custom: isCustom,
    prompt: body
  };
}

function serializeAdvisorMarkdown(adv) {
  const esc = (s) => `"${String(s || '').replace(/"/g, '\\"')}"`;
  const front = [
    '---',
    `seat_no: ${Number.isFinite(Number(adv.seat_no)) ? Number(adv.seat_no) : 99}`,
    `id: ${String(adv.id || 'custom-seat').replace(/[^a-zA-Z0-9_-]/g, '')}`,
    `name_zh: ${esc(adv.name_zh)}`,
    `name_en: ${esc(adv.name_en || adv.name_zh)}`,
    `style_zh: ${esc(adv.style_zh)}`,
    `style_en: ${esc(adv.style_en || adv.style_zh)}`,
    `stance: ${String(adv.stance || 'balanced').replace(/[^a-zA-Z0-9_-]/g, '')}`,
    `color: ${esc(adv.color || '#1d4ed8')}`,
    `badge_zh: ${esc(adv.badge_zh || '自定义')}`,
    `badge_en: ${esc(adv.badge_en || 'Custom')}`,
    '---',
    ''
  ].join('\n');
  return front + String(adv.prompt || '').trim() + '\n';
}

function listDefaultAdvisors() {
  const byId = new Map();
  if (fs.existsSync(DEFAULT_ADVISORS_DIR)) {
    for (const f of fs.readdirSync(DEFAULT_ADVISORS_DIR).filter(x => x.endsWith('.md'))) {
      const raw = fs.readFileSync(path.join(DEFAULT_ADVISORS_DIR, f), 'utf8');
      const parsed = parseAdvisorMarkdown(raw, f, false);
      byId.set(parsed.id, parsed);
    }
  }
  return Array.from(byId.values()).sort((a, b) => a.seat_no - b.seat_no);
}

function listAdvisors(paths) {
  ensureDirs(paths);
  const byId = new Map(listDefaultAdvisors().map(a => [a.id, a]));

  // Private overlay overrides default templates cleanly without mutating git-tracked defaults
  if (fs.existsSync(paths.customAdvisorsDir)) {
    for (const f of fs.readdirSync(paths.customAdvisorsDir).filter(x => x.endsWith('.md'))) {
      const raw = fs.readFileSync(path.join(paths.customAdvisorsDir, f), 'utf8');
      const parsed = parseAdvisorMarkdown(raw, f, true);
      byId.set(parsed.id, parsed);
    }
  }

  return Array.from(byId.values()).sort((a, b) => a.seat_no - b.seat_no);
}

function saveCustomAdvisor(paths, adv) {
  ensureDirs(paths);
  const safeId = String(adv.id || `custom-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '');
  const payload = { ...adv, id: safeId, is_custom: true };
  const dest = path.join(paths.customAdvisorsDir, `${safeId}.md`);
  const tmp = dest + '.tmp';
  fs.writeFileSync(tmp, serializeAdvisorMarkdown(payload), 'utf8');
  fs.renameSync(tmp, dest);
  return payload;
}

function resetAdvisorToDefault(paths, id) {
  const safeId = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const customFile = path.join(paths.customAdvisorsDir, `${safeId}.md`);
  if (fs.existsSync(customFile)) {
    fs.unlinkSync(customFile);
  }
  return listAdvisors(paths).find(a => a.id === safeId) || null;
}

module.exports = {
  ROOT_DIR,
  resolveDataDir,
  getPaths,
  ensureDirs,
  validateState,
  loadPreset,
  listPresets,
  initStateIfNeeded,
  readState,
  writeState,
  createBackup,
  listBackups,
  listDefaultAdvisors,
  listAdvisors,
  saveCustomAdvisor,
  resetAdvisorToDefault,
  parseAdvisorMarkdown,
  serializeAdvisorMarkdown
};
