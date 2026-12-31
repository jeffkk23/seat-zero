const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_DATA_DIR = path.join(ROOT_DIR, 'data');
const DEFAULT_ADVISORS_DIR = path.join(DEFAULT_DATA_DIR, 'advisors');
const PRESETS_DIR = path.join(DEFAULT_DATA_DIR, 'presets');

const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;
const DEFAULT_CUSTOM_WEIGHTS = { safety: 10, growth: 15, momentum: 10, bagholder: 10 };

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

function normalizeDefaultWeights(raw) {
  if (!raw) return null;
  let obj = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      obj = JSON.parse(trimmed);
    } catch (_) {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const out = {};
  for (const desk of ['safety', 'growth', 'momentum', 'bagholder']) {
    const n = Number(obj[desk]);
    if (Number.isFinite(n) && n >= 0) out[desk] = n;
  }
  return Object.keys(out).length > 0 ? out : null;
}

function inferRoleType(seatNo, id, explicitRole) {
  if (['commander', 'specialist', 'red_team'].includes(explicitRole)) return explicitRole;
  if (seatNo === 0 || id === 'seat-00-future-self') return 'commander';
  if (seatNo === 99 || id === 'seat-r-red-team') return 'red_team';
  return 'specialist';
}

function inferSeatCode(seatNo, roleType, explicitCode) {
  if (explicitCode && String(explicitCode).trim()) return String(explicitCode).trim();
  if (roleType === 'red_team') return 'R';
  return `#${seatNo}`;
}

function assertSafeAdvisorId(rawId) {
  const str = String(rawId || '').trim();
  if (!str || str.length > 64 || !SAFE_ID_RE.test(str) || str.includes('..')) {
    throw new Error(`Invalid advisor id "${rawId}". Only [a-zA-Z0-9_-] characters are allowed.`);
  }
  return str;
}

function computeNextSpecialistSeatNo(existingAdvisors = []) {
  const used = new Set(existingAdvisors.map(a => Number(a.seat_no)).filter(Number.isFinite));
  let maxSpecialist = 5;
  for (const a of existingAdvisors) {
    const no = Number(a.seat_no);
    if (Number.isFinite(no) && no > 0 && no !== 99 && a.role_type !== 'red_team') {
      if (no > maxSpecialist) maxSpecialist = no;
    }
  }
  let candidate = maxSpecialist + 1;
  while (candidate === 99 || used.has(candidate)) {
    candidate++;
  }
  return candidate;
}

function sanitizeSingleLine(val, fallback = '') {
  const cleaned = String(val ?? fallback).replace(/[\r\n]+/g, ' ').trim();
  return cleaned;
}

function sanitizeColor(val, fallback = '#1d4ed8') {
  const cleaned = sanitizeSingleLine(val, fallback).replace(/[^#a-zA-Z0-9(),.% -]/g, '');
  return cleaned || fallback;
}

function sanitizeSeatCode(val, fallback) {
  const cleaned = sanitizeSingleLine(val, fallback).replace(/[^#a-zA-Z0-9_-]/g, '');
  return cleaned || fallback;
}

function sanitizeStance(val, fallback = 'balanced') {
  const cleaned = sanitizeSingleLine(val, fallback).replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || fallback;
}

function prepareCustomAdvisorPayload(adv, existingList = [], defaultList = listDefaultAdvisors()) {
  if (!adv || typeof adv !== 'object') throw new Error('Invalid advisor payload');
  const promptText = String(adv.prompt || '').trim();
  if (!promptText) throw new Error('Advisor prompt is required and cannot be empty');

  const rawId = adv.id !== undefined && adv.id !== null && String(adv.id).trim() !== ''
    ? String(adv.id).trim()
    : `custom-seat-${Date.now()}`;
  const safeId = assertSafeAdvisorId(rawId);

  const defaultMatch = defaultList.find(d => d.id === safeId) || null;
  const existing = existingList.find(a => a.id === safeId) || defaultMatch;

  let seatNo;
  let roleType;
  let seatCode;

  if (defaultMatch) {
    // Built-in advisor private overlay: allow editing prompt/labels, strictly forbid changing seat_no or role_type
    if (adv.seat_no !== undefined && adv.seat_no !== null && adv.seat_no !== '') {
      const reqNo = Number(adv.seat_no);
      if (!Number.isInteger(reqNo) || reqNo !== defaultMatch.seat_no) {
        throw new Error(`Cannot modify reserved seat_no of built-in advisor "${safeId}" (locked to ${defaultMatch.seat_no}).`);
      }
    }
    if (adv.role_type !== undefined && adv.role_type !== null && String(adv.role_type).trim() !== '') {
      const reqRole = sanitizeSingleLine(adv.role_type);
      if (reqRole !== defaultMatch.role_type) {
        throw new Error(`Cannot modify reserved role_type of built-in advisor "${safeId}" (locked to ${defaultMatch.role_type}).`);
      }
    }
    seatNo = defaultMatch.seat_no;
    roleType = defaultMatch.role_type;
    seatCode = defaultMatch.seat_code;
  } else {
    // Custom recruited advisor: strictly block reserved role_types (commander/red_team) and reserved/invalid seat numbers (0, 99, <=0, non-int)
    if (adv.role_type !== undefined && adv.role_type !== null && String(adv.role_type).trim() !== '') {
      const reqRole = sanitizeSingleLine(adv.role_type);
      if (reqRole !== 'specialist') {
        throw new Error(`Reserved role_type "${reqRole}" cannot be assigned to custom advisor "${safeId}". Only "specialist" is permitted.`);
      }
    }
    if (adv.seat_no !== undefined && adv.seat_no !== null && adv.seat_no !== '') {
      const reqNo = Number(adv.seat_no);
      if (!Number.isInteger(reqNo) || reqNo <= 0 || reqNo === 0 || reqNo === 99) {
        throw new Error(`Reserved or invalid seat_no "${adv.seat_no}" for custom advisor "${safeId}" (0 and 99 are reserved).`);
      }
      seatNo = reqNo;
    } else if (existing && Number.isInteger(existing.seat_no) && existing.seat_no > 0 && existing.seat_no !== 99) {
      seatNo = existing.seat_no;
    } else {
      seatNo = computeNextSpecialistSeatNo(existingList);
    }
    roleType = 'specialist';
    seatCode = sanitizeSeatCode(adv.seat_code || existing?.seat_code, `#${seatNo}`);
  }

  const defaultWeights = normalizeDefaultWeights(adv.default_weights)
    || existing?.default_weights
    || (roleType === 'specialist' && seatNo > 5 ? { ...DEFAULT_CUSTOM_WEIGHTS } : null);

  const nameZh = sanitizeSingleLine(adv.name_zh || existing?.name_zh || safeId);
  const nameEn = sanitizeSingleLine(adv.name_en || adv.name_zh || existing?.name_en || safeId);
  const styleZh = sanitizeSingleLine(adv.style_zh !== undefined ? adv.style_zh : (existing?.style_zh || ''));
  const styleEn = sanitizeSingleLine(adv.style_en !== undefined ? adv.style_en : (adv.style_zh || existing?.style_en || ''));
  const badgeZh = sanitizeSingleLine(adv.badge_zh || existing?.badge_zh || '自定义');
  const badgeEn = sanitizeSingleLine(adv.badge_en || existing?.badge_en || 'Custom');
  const stance = sanitizeStance(adv.stance || existing?.stance, roleType === 'red_team' ? 'red_team' : (roleType === 'commander' ? 'commander' : 'balanced'));
  const color = sanitizeColor(adv.color || existing?.color, '#1d4ed8');

  const payload = {
    ...(existing || {}),
    id: safeId,
    seat_no: seatNo,
    seat_code: seatCode,
    role_type: roleType,
    name_zh: nameZh,
    name_en: nameEn,
    style_zh: styleZh,
    style_en: styleEn,
    stance,
    color,
    badge_zh: badgeZh,
    badge_en: badgeEn,
    prompt: promptText,
    is_custom: true
  };
  if (defaultWeights) payload.default_weights = defaultWeights;
  return payload;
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
        v = v.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
      }
      if (/^\d+$/.test(v)) v = Number(v);
      meta[k] = v;
    }
  }
  const id = meta.id || filename.replace(/\.md$/i, '');
  const seatNo = typeof meta.seat_no === 'number' ? meta.seat_no : 99;
  const roleType = inferRoleType(seatNo, id, meta.role_type);
  const seatCode = inferSeatCode(seatNo, roleType, meta.seat_code);
  const defaultWeights = normalizeDefaultWeights(meta.default_weights);

  const parsed = {
    id,
    seat_no: seatNo,
    seat_code: seatCode,
    role_type: roleType,
    name_zh: meta.name_zh || id,
    name_en: meta.name_en || meta.name_zh || id,
    style_zh: meta.style_zh || '',
    style_en: meta.style_en || meta.style_zh || '',
    stance: meta.stance || (roleType === 'red_team' ? 'red_team' : 'balanced'),
    color: meta.color || '#1d4ed8',
    badge_zh: meta.badge_zh || '自定义',
    badge_en: meta.badge_en || 'Custom',
    is_custom: isCustom,
    prompt: body
  };
  if (defaultWeights) parsed.default_weights = defaultWeights;
  return parsed;
}

function serializeAdvisorMarkdown(adv) {
  const esc = (s) => {
    const clean = sanitizeSingleLine(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    return `"${clean}"`;
  };
  const seatNo = Number.isInteger(Number(adv.seat_no)) ? Number(adv.seat_no) : 99;
  const id = assertSafeAdvisorId(adv.id || 'custom-seat');
  const roleType = inferRoleType(seatNo, id, sanitizeSingleLine(adv.role_type));
  const seatCode = sanitizeSeatCode(adv.seat_code, inferSeatCode(seatNo, roleType));
  const defaultWeights = normalizeDefaultWeights(adv.default_weights);
  const stance = sanitizeStance(adv.stance, 'balanced');
  const color = sanitizeColor(adv.color, '#1d4ed8');

  const frontLines = [
    '---',
    `seat_no: ${seatNo}`,
    `id: ${id}`,
    `role_type: ${roleType}`,
    `seat_code: ${esc(seatCode)}`,
    `name_zh: ${esc(adv.name_zh)}`,
    `name_en: ${esc(adv.name_en || adv.name_zh)}`,
    `style_zh: ${esc(adv.style_zh)}`,
    `style_en: ${esc(adv.style_en || adv.style_zh)}`,
    `stance: ${stance}`,
    `color: ${esc(color)}`,
    `badge_zh: ${esc(adv.badge_zh || '自定义')}`,
    `badge_en: ${esc(adv.badge_en || 'Custom')}`
  ];
  if (defaultWeights) {
    frontLines.push(`default_weights: '${JSON.stringify(defaultWeights)}'`);
  }
  frontLines.push('---', '');
  return frontLines.join('\n') + String(adv.prompt || '').trim() + '\n';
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
  const existingList = listAdvisors(paths);
  const payload = prepareCustomAdvisorPayload(adv, existingList, listDefaultAdvisors());

  const customDirResolved = path.resolve(paths.customAdvisorsDir);
  const dest = path.resolve(customDirResolved, `${payload.id}.md`);
  if (!dest.startsWith(customDirResolved + path.sep)) {
    throw new Error('Path traversal blocked while saving advisor');
  }
  const tmp = dest + '.tmp';
  fs.writeFileSync(tmp, serializeAdvisorMarkdown(payload), 'utf8');
  fs.renameSync(tmp, dest);
  return payload;
}

function resetAdvisorToDefault(paths, id) {
  const safeId = assertSafeAdvisorId(id);
  const customDirResolved = path.resolve(paths.customAdvisorsDir);
  const customFile = path.resolve(customDirResolved, `${safeId}.md`);
  if (!customFile.startsWith(customDirResolved + path.sep)) {
    throw new Error('Path traversal blocked while resetting advisor');
  }
  if (fs.existsSync(customFile)) {
    fs.unlinkSync(customFile);
  }
  return listAdvisors(paths).find(a => a.id === safeId) || null;
}

function deleteCustomAdvisor(paths, id) {
  ensureDirs(paths);
  const safeId = assertSafeAdvisorId(id);
  const defaults = listDefaultAdvisors();
  if (defaults.some(d => d.id === safeId)) {
    throw new Error(`Cannot delete built-in default advisor "${safeId}". Use reset instead.`);
  }
  const customDirResolved = path.resolve(paths.customAdvisorsDir);
  const customFile = path.resolve(customDirResolved, `${safeId}.md`);
  if (!customFile.startsWith(customDirResolved + path.sep)) {
    throw new Error('Path traversal blocked while deleting advisor');
  }
  if (!fs.existsSync(customFile)) {
    const err = new Error(`Custom advisor not found: ${safeId}`);
    err.statusCode = 404;
    throw err;
  }
  fs.unlinkSync(customFile);
  return { deleted: true, id: safeId };
}

module.exports = {
  ROOT_DIR,
  DEFAULT_CUSTOM_WEIGHTS,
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
  deleteCustomAdvisor,
  computeNextSpecialistSeatNo,
  assertSafeAdvisorId,
  prepareCustomAdvisorPayload,
  parseAdvisorMarkdown,
  serializeAdvisorMarkdown
};
