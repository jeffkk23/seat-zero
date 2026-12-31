#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const store = require('./lib/store');
const accounting = require('./lib/accounting');
const scorecard = require('./lib/scorecard');
const quotes = require('./lib/quotes');
const exporter = require('./lib/exporter');
const importer = require('./lib/importer');
const committee = require('./lib/committee_engine');

const APP_VERSION = '2.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8'
};

function parseArgs(argv) {
  const opts = {
    port: Number(process.env.PORT || 8795),
    host: process.env.HOST || '127.0.0.1',
    dataDir: process.env.SEAT_ZERO_DATA_DIR || null,
    demo: false,
    preset: 'fomo_engineer',
    offline: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--port' && argv[i + 1]) opts.port = Number(argv[++i]);
    else if (a === '--host' && argv[i + 1]) opts.host = argv[++i];
    else if (a === '--data-dir' && argv[i + 1]) opts.dataDir = argv[++i];
    else if (a === '--preset' && argv[i + 1]) opts.preset = argv[++i];
    else if (a === '--demo') opts.demo = true;
    else if (a === '--offline') opts.offline = true;
  }
  return opts;
}

function isLocalOriginAllowed(originHeader) {
  if (!originHeader) return true; // Non-browser clients (curl, MCP, tests)
  try {
    const u = new URL(originHeader);
    const h = u.hostname.toLowerCase();
    return h === '127.0.0.1' || h === 'localhost' || h === '::1' || h === '[::1]';
  } catch (_) {
    return false;
  }
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let rejected = false;
    req.on('data', chunk => {
      if (rejected) return;
      body += chunk.toString('utf8');
      if (body.length > 4 * 1024 * 1024) {
        rejected = true;
        const err = new Error('Request body too large');
        err.statusCode = 413;
        req.destroy();
        return reject(err);
      }
    });
    req.on('end', () => {
      if (rejected) return;
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (_) { reject(new Error('Invalid JSON payload')); }
    });
    req.on('error', err => {
      if (rejected) return;
      rejected = true;
      reject(err);
    });
  });
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function normalizeSeatGrades(rawGrades) {
  if (!rawGrades || typeof rawGrades !== 'object' || Array.isArray(rawGrades)) return null;
  const out = {};
  for (const [k, v] of Object.entries(rawGrades)) {
    const canonical = accounting.normalizeSeatId(k);
    if (!canonical) continue;
    out[canonical] = scorecard.normalizeGradeEntry(v);
  }
  return Object.keys(out).length > 0 ? out : null;
}

function createAppServer(options = {}) {
  const paths = store.getPaths(options.dataDir);
  const publicDir = path.join(__dirname, 'public');
  const demoMode = Boolean(options.demo);
  const offlineMode = Boolean(options.offline || demoMode);
  let activePreset = options.preset || 'fomo_engineer';

  let memoryState = demoMode ? store.loadPreset(activePreset) : null;
  let memoryCustomAdvisors = new Map();

  let quoteCache = {
    fetchedAt: 0,
    fetchedAtIso: null,
    fx: { USD_CNY: 7.18, USD_HKD: 7.78, HKD_CNY: 0.922, EUR_USD: 1.05 },
    quotes: {},
    sourceStatus: { crypto: 'idle', stocks: 'idle', fx: 'idle' }
  };
  let inflightQuote = null;
  // In-process serialized state write queue: prevents concurrent mutations from overwriting each other across async awaits
  let writeChain = Promise.resolve();

  function withStateWrite(reason, mutator) {
    const task = writeChain.then(() => {
      const fresh = loadCurrentState();
      const out = mutator(fresh);
      saveCurrentState(fresh, reason);
      return out;
    });
    writeChain = task.catch(() => {});
    return task;
  }

  function guessCurrencyForSymbol(sym) {
    const s = String(sym || '').trim().toUpperCase();
    if (s.endsWith('.HK')) return 'HKD';
    if (/\.(SH|SS|SZ)$/.test(s)) return 'CNY';
    return 'USD';
  }

  function loadCurrentState() {
    if (demoMode) return memoryState;
    return store.readState(paths, activePreset);
  }

  function saveCurrentState(nextState, reason = 'update') {
    store.validateState(nextState);
    if (demoMode) {
      nextState.last_modified_iso = new Date().toISOString();
      memoryState = nextState;
      return memoryState;
    }
    return store.writeState(paths, nextState, reason);
  }

  function getCurrentAdvisors() {
    const baseList = demoMode ? store.listDefaultAdvisors() : store.listAdvisors(paths);
    if (!demoMode || memoryCustomAdvisors.size === 0) return baseList;
    const byId = new Map(baseList.map(a => [a.id, a]));
    for (const [id, adv] of memoryCustomAdvisors.entries()) {
      byId.set(id, adv);
    }
    return Array.from(byId.values()).sort((a, b) => a.seat_no - b.seat_no);
  }

  function computeCurrentScorecards(st) {
    return scorecard.computeScorecards(st, getCurrentAdvisors(), committee.WEIGHT_MATRICES);
  }

  async function ensureQuotes(force = false) {
    const now = Date.now();
    const ttl = force ? 3000 : 60000;
    if (quoteCache.fetchedAt && (now - quoteCache.fetchedAt) < ttl) return quoteCache;
    if (inflightQuote) return inflightQuote;

    const st = loadCurrentState();
    inflightQuote = quotes.refreshAllQuotes(st, offlineMode)
      .then(res => {
        quoteCache = { ...res, fetchedAt: Date.now() };
        return quoteCache;
      })
      .finally(() => { inflightQuote = null; });
    return inflightQuote;
  }

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url, `http://${options.host || '127.0.0.1'}:${options.port || 8795}`);
    const pathname = urlObj.pathname;

    // CSRF protection for mutating endpoints: reject cross-site browser origins
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      if (!isLocalOriginAllowed(req.headers.origin)) {
        return sendJson(res, 403, { error: 'Forbidden cross-origin mutation' });
      }
    }

    try {
      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          app: 'seat-zero',
          version: APP_VERSION,
          demoMode,
          dataDir: demoMode ? 'memory (demo)' : paths.base,
          xlsxAvailable: exporter.xlsxAvailable,
          time_iso: new Date().toISOString()
        });
      }

      if (pathname === '/api/dashboard' && req.method === 'GET') {
        const force = urlObj.searchParams.get('force') === '1';
        const q = await ensureQuotes(force);
        const st = loadCurrentState();
        const advisors = getCurrentAdvisors();
        const dash = accounting.computeDashboard(st, q, {
          advisors,
          weightMatrices: committee.WEIGHT_MATRICES
        });
        dash.advisors = advisors;
        dash.weightMatrices = committee.WEIGHT_MATRICES;
        dash.presets = store.listPresets();
        dash.backups = demoMode ? [] : store.listBackups(paths);
        dash.runtime = {
          demoMode,
          version: APP_VERSION,
          dataDir: demoMode ? 'in-memory demo' : paths.base,
          xlsxAvailable: exporter.xlsxAvailable
        };
        return sendJson(res, 200, dash);
      }

      if (pathname === '/api/scorecards' && req.method === 'GET') {
        const q = await ensureQuotes(false);
        const st = loadCurrentState();
        const advisors = getCurrentAdvisors();
        const dash = accounting.computeDashboard(st, q, {
          advisors,
          weightMatrices: committee.WEIGHT_MATRICES
        });
        return sendJson(res, 200, {
          ok: true,
          scorecards: dash.scorecards,
          postMortem: dash.postMortem
        });
      }

      if (pathname === '/api/presets' && req.method === 'GET') {
        return sendJson(res, 200, { presets: store.listPresets(), active: activePreset });
      }

      if (pathname === '/api/preset/load' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        const nextPreset = String(body.preset_id || 'fomo_engineer');
        await withStateWrite(`preset_${nextPreset}`, fresh => {
          const loaded = store.loadPreset(nextPreset);
          for (const key of Object.keys(fresh)) delete fresh[key];
          Object.assign(fresh, loaded);
          activePreset = nextPreset;
        });
        quoteCache.fetchedAt = 0;
        return sendJson(res, 200, { ok: true, preset_id: activePreset });
      }

      if (pathname === '/api/advisors' && req.method === 'GET') {
        const st = loadCurrentState();
        const advisors = getCurrentAdvisors();
        const scorecards = scorecard.computeScorecards(st, advisors, committee.WEIGHT_MATRICES);
        return sendJson(res, 200, {
          advisors,
          weightMatrices: committee.WEIGHT_MATRICES,
          scorecards
        });
      }

      if (pathname === '/api/advisors' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        if (!String(body.prompt || '').trim()) {
          return sendJson(res, 400, { error: 'Advisor prompt is required' });
        }

        if (demoMode) {
          const saved = store.prepareCustomAdvisorPayload(body, getCurrentAdvisors(), store.listDefaultAdvisors());
          memoryCustomAdvisors.set(saved.id, saved);
          return sendJson(res, 200, { ok: true, advisor: saved, advisors: getCurrentAdvisors() });
        }

        const saved = store.saveCustomAdvisor(paths, body);
        return sendJson(res, 200, { ok: true, advisor: saved, advisors: getCurrentAdvisors() });
      }

      if (
        (pathname === '/api/advisors/delete' && req.method === 'POST') ||
        (pathname.startsWith('/api/advisors/') && req.method === 'DELETE')
      ) {
        let rawId = '';
        if (req.method === 'DELETE') {
          rawId = decodeURIComponent(pathname.slice('/api/advisors/'.length));
        } else {
          const body = await parseJsonBody(req);
          rawId = body.id;
        }
        const safeId = store.assertSafeAdvisorId(rawId);
        if (demoMode) {
          const defaults = store.listDefaultAdvisors();
          if (defaults.some(d => d.id === safeId)) {
            return sendJson(res, 400, { error: `Cannot delete built-in default advisor "${safeId}". Use reset instead.` });
          }
          if (!memoryCustomAdvisors.has(safeId)) {
            return sendJson(res, 404, { error: `Custom advisor not found: ${safeId}` });
          }
          memoryCustomAdvisors.delete(safeId);
          return sendJson(res, 200, { ok: true, deleted: true, id: safeId, advisors: getCurrentAdvisors() });
        }
        const out = store.deleteCustomAdvisor(paths, safeId);
        return sendJson(res, 200, { ok: true, ...out, advisors: getCurrentAdvisors() });
      }

      if (pathname === '/api/advisors/reset' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        const safeId = store.assertSafeAdvisorId(body.id);
        if (demoMode) {
          memoryCustomAdvisors.delete(safeId);
          const restored = getCurrentAdvisors().find(a => a.id === safeId) || null;
          return sendJson(res, 200, { ok: true, advisor: restored });
        }
        const restored = store.resetAdvisorToDefault(paths, safeId);
        return sendJson(res, 200, { ok: true, advisor: restored });
      }

      if (pathname === '/api/fact-pack' && req.method === 'GET') {
        const sym = urlObj.searchParams.get('symbol') || '';
        if (!sym.trim()) return sendJson(res, 400, { error: 'Missing symbol query parameter' });
        const includeSec = urlObj.searchParams.get('sec') === '1';
        const st = loadCurrentState();
        const symUp = sym.trim().toUpperCase();
        const existingPos = st.positions.find(p => p.symbol.toUpperCase() === symUp) || null;
        const pack = offlineMode
          ? {
              symbol: symUp,
              data_status: existingPos ? 'DEMO_SNAPSHOT' : 'DEMO_UNVERIFIED',
              currency: existingPos?.currency || guessCurrencyForSymbol(symUp),
              price: existingPos?.snapshot_price || null,
              sma_20: existingPos ? +(existingPos.snapshot_price * 0.94).toFixed(2) : null,
              sma_50: existingPos ? +(existingPos.snapshot_price * 0.89).toFixed(2) : null,
              dist_from_sma20_pct: existingPos ? 6.38 : null,
              rvol_20d: existingPos ? 1.25 : null,
              trend_regime: existingPos ? 'UPTREND_ABOVE_20_50' : 'UNKNOWN',
              existing_position: existingPos
            }
          : await quotes.fetchFactPack(sym, st, { includeSec });
        return sendJson(res, 200, pack);
      }

      if (pathname === '/api/sec-facts' && req.method === 'GET') {
        const sym = urlObj.searchParams.get('symbol') || '';
        if (!sym.trim()) return sendJson(res, 400, { error: 'Missing symbol query parameter' });
        const data = offlineMode
          ? { ticker: sym.trim().toUpperCase(), status: 'DEMO_OFFLINE', note: 'Run without --demo/--offline to query live SEC EDGAR XBRL.' }
          : await quotes.fetchSecFundamentals(sym);
        return sendJson(res, 200, data);
      }

      if (pathname === '/api/guardrails' && req.method === 'GET') {
        const sym = urlObj.searchParams.get('symbol') || '';
        const amt = Number(urlObj.searchParams.get('amount_usd') || 0);
        const st = loadCurrentState();
        const q = await ensureQuotes(false);
        const dash = accounting.computeDashboard(st, q);
        const gr = accounting.runBehavioralGuardrails(st, sym, amt, dash);
        return sendJson(res, 200, gr);
      }

      // Run AI Investment Committee (4-Stage Swarm Engine; async I/O completes BEFORE serialized state write)
      if (pathname === '/api/committee/run' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        const symbol = String(body.symbol || '').trim().toUpperCase();
        const topic = String(body.topic || '').trim();
        if (!symbol || !topic) {
          return sendJson(res, 400, { error: 'Symbol and topic are required' });
        }

        const q = await ensureQuotes(false);
        const readSnap = loadCurrentState();
        const advisors = getCurrentAdvisors();
        const dash = accounting.computeDashboard(readSnap, q, {
          advisors,
          weightMatrices: committee.WEIGHT_MATRICES
        });
        const existingPos = readSnap.positions.find(p => p.symbol.toUpperCase() === symbol) || null;
        const factPack = body.fact_pack || (offlineMode
          ? {
              symbol,
              data_status: existingPos ? 'DEMO_SNAPSHOT' : 'DEMO_UNVERIFIED',
              currency: existingPos?.currency || guessCurrencyForSymbol(symbol),
              price: existingPos?.snapshot_price || null,
              sma_20: existingPos ? +(existingPos.snapshot_price * 0.94).toFixed(2) : null,
              sma_50: existingPos ? +(existingPos.snapshot_price * 0.89).toFixed(2) : null,
              dist_from_sma20_pct: existingPos ? 6.06 : null,
              trend_regime: existingPos ? 'UPTREND_ABOVE_20_50' : 'UNKNOWN',
              existing_position: existingPos
            }
          : await quotes.fetchFactPack(symbol, readSnap, { includeSec: Boolean(body.include_sec) }));

        const guardrails = accounting.runBehavioralGuardrails(readSnap, symbol, Number(body.proposed_amount_usd || 0), dash);
        const params = {
          symbol,
          topic,
          background: body.background || '',
          deskType: body.desk_type || 'growth',
          factPack,
          dashboard: dash,
          advisors,
          scorecards: dash.scorecards,
          guardrails,
          lang: body.lang === 'zh' ? 'zh' : 'en'
        };

        let result;
        if (body.llm && body.llm.baseUrl && body.llm.model) {
          committee.validateLlmBaseUrl(body.llm.baseUrl);
          result = await committee.runLiveLlmCommittee(params, body.llm);
        } else {
          result = committee.runOfflineSimulation(params);
        }

        let savedSession = null;
        if (body.auto_save !== false) {
          const nowIso = new Date().toISOString();
          savedSession = {
            id: 'ic_' + Date.now(),
            date: nowIso.slice(0, 10),
            time_iso: nowIso,
            symbol,
            entry_price_num: factPack.price || null,
            entry_currency: factPack.currency || guessCurrencyForSymbol(symbol),
            price_at_decision: factPack.price
              ? `${factPack.currency || guessCurrencyForSymbol(symbol)} ${factPack.price}`
              : (body.lang === 'zh' ? '未连实盘（待核价）' : 'Unverified (Offline)'),
            topic,
            background: body.background || '',
            desk: body.desk_type || 'growth',
            debate_mode: result.debate_mode || result.mode || 'swarm_4stage_preflight',
            rounds_executed: result.rounds_executed || 1,
            revision_rounds: result.revision_rounds || 0,
            decision_type: result.decision_type || 'neutral',
            action: result.action || 'WAIT',
            verdict: result.verdict || '',
            commander_reason: result.commander_reason || '',
            red_team: result.red_team || null,
            price_ladder: result.price_ladder || null,
            effective_weights: result.effective_weights || null,
            review_target_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
            opinions: result.opinions || [],
            review: { status: 'pending', reviewed_at: '', price_after: '', best_seats: [], note: '' }
          };
          await withStateWrite('committee_run', fresh => {
            fresh.committee_sessions = [savedSession, ...(fresh.committee_sessions || [])];
          });
        }

        const latestScorecards = computeCurrentScorecards(loadCurrentState());
        return sendJson(res, 200, {
          ok: true,
          result,
          session: savedSession,
          red_team: result.red_team || null,
          price_ladder: result.price_ladder || null,
          scorecards: latestScorecards,
          fact_pack: factPack,
          guardrails
        });
      }

      if (pathname === '/api/committee' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        if (!String(body.topic || '').trim()) {
          return sendJson(res, 400, { error: 'Topic is required' });
        }
        const nowIso = new Date().toISOString();
        const actionStr = String(body.action || '').trim();
        let dType = String(body.decision_type || '').toLowerCase();
        if (!['buy', 'no_buy', 'sell', 'neutral'].includes(dType)) {
          if (/pass|wait|不买|观望|空仓|暂缓/i.test(actionStr)) dType = 'no_buy';
          else if (/sell|trim|exit|卖|清仓|止损|结算/i.test(actionStr)) dType = 'sell';
          else if (/buy|add|买|加仓|建仓/i.test(actionStr)) dType = 'buy';
          else dType = 'neutral';
        }
        const priceStr = String(body.price_at_decision || '').trim();
        const item = {
          id: 'ic_' + Date.now(),
          date: nowIso.slice(0, 10),
          time_iso: nowIso,
          symbol: String(body.symbol || '').trim().toUpperCase(),
          entry_price_num: accounting.parseEntryPrice(priceStr, body.entry_price_num),
          entry_currency: body.entry_currency || guessCurrencyForSymbol(body.symbol),
          price_at_decision: priceStr,
          topic: String(body.topic).trim(),
          background: String(body.background || '').trim(),
          desk: body.desk || 'growth',
          debate_mode: body.debate_mode || 'mcp_agent',
          rounds_executed: Number(body.rounds_executed) || 1,
          decision_type: dType,
          action: actionStr || dType.toUpperCase(),
          verdict: String(body.verdict || '').trim(),
          commander_reason: String(body.commander_reason || body.verdict || '').trim(),
          red_team: body.red_team || null,
          price_ladder: body.price_ladder || null,
          review_target_date: body.review_target_date || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
          opinions: Array.isArray(body.opinions) ? body.opinions : [],
          review: { status: 'pending', reviewed_at: '', price_after: '', best_seats: [], note: '' }
        };
        await withStateWrite('committee_add', fresh => {
          fresh.committee_sessions = [item, ...(fresh.committee_sessions || [])];
        });
        return sendJson(res, 200, { ok: true, session: item });
      }

      if (pathname === '/api/committee/review' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        const session = await withStateWrite('committee_review', fresh => {
          const item = (fresh.committee_sessions || []).find(s => s.id === body.id);
          if (!item) {
            const e = new Error('Committee session not found');
            e.statusCode = 404;
            throw e;
          }
          const status = ['pending', 'right', 'wrong', 'neutral'].includes(body.status) ? body.status : 'pending';
          const canonicalSeats = Array.isArray(body.best_seats)
            ? [...new Set(body.best_seats.map(accounting.normalizeSeatId).filter(Boolean))]
            : [];
          const normalizedGrades = normalizeSeatGrades(body.seat_grades);
          item.review = {
            status,
            reviewed_at: status === 'pending' ? '' : new Date().toISOString().slice(0, 10),
            price_after: String(body.price_after || '').trim(),
            best_seats: canonicalSeats,
            note: String(body.note || '').trim()
          };
          if (normalizedGrades) {
            item.review.seat_grades = normalizedGrades;
          }
          return item;
        });
        const latestScorecards = computeCurrentScorecards(loadCurrentState());
        return sendJson(res, 200, {
          ok: true,
          session,
          red_team: session.red_team || null,
          price_ladder: session.price_ladder || null,
          scorecards: latestScorecards
        });
      }

      if (pathname === '/api/trade' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        const q = await ensureQuotes(false);
        const resTrade = await withStateWrite(`trade_${body.action}`, fresh => {
          const fx = { ...(fresh.fx_reference || {}), ...(q.fx || {}) };
          return accounting.applyTrade(fresh, body, fx);
        });
        return sendJson(res, 200, { ok: true, ...resTrade });
      }

      if (pathname === '/api/cashflow' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        const q = await ensureQuotes(false);
        const cf = await withStateWrite(`cashflow_${body.type}`, fresh => {
          const fx = { ...(fresh.fx_reference || {}), ...(q.fx || {}) };
          return accounting.applyCashFlow(fresh, body, fx);
        });
        return sendJson(res, 200, { ok: true, cash_flow: cf });
      }

      if (pathname === '/api/import/csv' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        if (!body.csv || !String(body.csv).trim()) {
          return sendJson(res, 400, { error: 'CSV content is required' });
        }
        const summary = await withStateWrite('csv_import', fresh => {
          return importer.importPositionsFromCsv(fresh, body.csv, { mode: body.mode || 'merge' });
        });
        quoteCache.fetchedAt = 0;
        return sendJson(res, 200, { ok: true, ...summary });
      }

      if (pathname === '/api/import/template' && req.method === 'GET') {
        const csv = importer.getCsvTemplate();
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="seat_zero_import_template.csv"',
          'Cache-Control': 'no-store'
        });
        return res.end(csv);
      }

      if (pathname === '/api/position/rules' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        const pos = await withStateWrite('position_rules', fresh => {
          const target = (fresh.positions || []).find(p => p.id === body.id);
          if (!target) {
            const err = new Error('Position not found');
            err.statusCode = 404;
            throw err;
          }
          if (body.desk) target.desk = body.desk;
          if (body.stop_loss !== undefined) target.stop_loss = body.stop_loss || null;
          if (body.take_profit !== undefined) target.take_profit = body.take_profit || null;
          if (body.review_due !== undefined) target.review_due = body.review_due || null;
          if (body.alert_status) target.alert_status = body.alert_status;
          if (body.decision_source) target.decision_source = accounting.normalizeDecisionSource(body.decision_source);
          return target;
        });
        return sendJson(res, 200, { ok: true, position: pos });
      }

      if (pathname === '/api/knowhow' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        if (!body.id && !String(body.title || '').trim()) {
          return sendJson(res, 400, { error: 'Title is required' });
        }
        const item = await withStateWrite(body.id ? 'knowhow_edit' : 'knowhow_add', fresh => {
          fresh.know_how = fresh.know_how || [];
          if (body.id) {
            const existing = fresh.know_how.find(x => x.id === body.id);
            if (!existing) {
              const err = new Error('Know-how entry not found');
              err.statusCode = 404;
              throw err;
            }
            if (body.category) existing.category = body.category;
            if (body.stage) existing.stage = body.stage;
            if (body.title !== undefined) existing.title = String(body.title).trim();
            if (body.detail !== undefined) existing.detail = String(body.detail).trim();
            if (body.examples !== undefined) existing.examples = String(body.examples).trim();
            return existing;
          }
          const created = {
            id: 'kh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
            date: new Date().toISOString().slice(0, 10),
            category: body.category || 'Behavior & Sizing',
            stage: body.stage || 'seed',
            title: String(body.title || '').trim(),
            detail: String(body.detail || '').trim(),
            examples: String(body.examples || '').trim()
          };
          fresh.know_how = [created, ...fresh.know_how];
          return created;
        });
        return sendJson(res, 200, { ok: true, item });
      }

      if (pathname === '/api/knowhow/delete' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        await withStateWrite('knowhow_del', fresh => {
          fresh.know_how = (fresh.know_how || []).filter(x => x.id !== body.id);
        });
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/export' && req.method === 'GET') {
        const format = urlObj.searchParams.get('format') || 'auto';
        const q = await ensureQuotes(false);
        const st = loadCurrentState();
        const dash = accounting.computeDashboard(st, q, {
          advisors: getCurrentAdvisors(),
          weightMatrices: committee.WEIGHT_MATRICES
        });
        const out = exporter.exportLedgerBundle(paths.exportsDir, dash, format);
        const buf = fs.readFileSync(out.path);
        res.writeHead(200, {
          'Content-Type': out.mime,
          'Content-Disposition': `attachment; filename="${out.filename}"`,
          'Cache-Control': 'no-store'
        });
        return res.end(buf);
      }

      // Static frontend
      const reqPath = pathname === '/' ? '/index.html' : pathname;
      const safePath = path.normalize(path.join(publicDir, reqPath));
      if (!safePath.startsWith(publicDir)) {
        res.writeHead(403);
        return res.end('Forbidden');
      }
      if (fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
        const ext = path.extname(safePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Cache-Control': 'no-cache'
        });
        return fs.createReadStream(safePath).pipe(res);
      }

      res.writeHead(404);
      res.end('Not Found');
    } catch (err) {
      sendJson(res, err.statusCode || 400, { error: err.message || 'Internal error' });
    }
  });

  return server;
}

if (require.main === module) {
  const opts = parseArgs(process.argv.slice(2));
  const server = createAppServer(opts);
  server.listen(opts.port, opts.host, () => {
    const url = `http://${opts.host}:${opts.port}`;
    console.log(`\n  Seat Zero v${APP_VERSION} running at ${url}`);
    console.log(`  Mode: ${opts.demo ? 'In-Memory Demo' : 'Local-First Private Ledger'}`);
    if (!opts.demo) console.log(`  Data Dir: ${store.resolveDataDir(opts.dataDir)}`);
    console.log('  Press Ctrl+C to stop.\n');
  });
}

module.exports = { createAppServer, parseArgs, isLocalOriginAllowed, APP_VERSION };
