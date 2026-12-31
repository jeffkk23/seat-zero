#!/usr/bin/env node
'use strict';

// Seat Zero v2.0.0 Adversarial & Regression Test Suite (44 tests)
// Covers: Multi-currency accounting, Bayesian advisor scorecards, 4-stage isolated swarm & P0 hard cap,
// 1..N custom advisor security, Post-Mortem paradox attribution, HTTP API v2.0, MCP 12-tool loop,
// Schema parity, Concurrency, Static Demo isolation & Privacy zero-leakage.

const assert = require('assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const store = require('../lib/store');
const accounting = require('../lib/accounting');
const scorecard = require('../lib/scorecard');
const quotes = require('../lib/quotes');
const importer = require('../lib/importer');
const exporter = require('../lib/exporter');
const committee = require('../lib/committee_engine');
const { createAppServer } = require('../server');
const mcp = require('../mcp-server');

const ROOT = path.resolve(__dirname, '..');

function makeSessionWithGrades(id, grades, status = 'right') {
  return {
    id,
    date: '2026-12-01',
    symbol: 'TEST',
    decision_type: 'buy',
    opinions: [],
    review: {
      status,
      reviewed_at: '2026-12-20',
      best_seats: [],
      seat_grades: grades
    }
  };
}

async function runTests() {
  let passed = 0;
  let failed = 0;
  const failures = [];

  async function test(name, fn) {
    try {
      await fn();
      passed++;
      console.log(`  [PASS] ${name}`);
    } catch (err) {
      failed++;
      failures.push({ name, message: err.message });
      console.error(`  [FAIL] ${name}: ${err.message}`);
      process.exitCode = 1;
    }
  }

  console.log('\nRunning Seat Zero v2.0.0 Adversarial & Regression Test Suite (44 tests)...\n');

  // =========================================================================
  // PART 1: CORE REGRESSION SUITE (Original 20 Tests, upgraded for v2.0.0)
  // =========================================================================

  // 1. Multi-currency crypto buy consistency
  await test('1. Multi-currency crypto buy converts cleanly to native currency (no HKD/USD corruption)', () => {
    const fx = { USD_CNY: 7.2, USD_HKD: 7.8, HKD_CNY: 0.9231, EUR_USD: 1.05 };
    const st = {
      cash_accounts: [{ id: 'c1', platform: 'Ex', name: 'USD', liquidity_tier: 'instant_ammo', currency: 'USD', amount: 20000 }],
      positions: [{
        id: 'p_btc', platform: 'Ex', asset_class: 'crypto', symbol: 'BTC', quote_symbol: 'BTC',
        name: 'Bitcoin', desk: 'safety', qty: 0.1, currency: 'HKD',
        avg_cost: 700000, snapshot_price: 700000, snapshot_value: 70000, snapshot_pnl: 0
      }],
      transactions: [], cash_flows: []
    };
    accounting.applyTrade(st, { action: 'buy', positionId: 'p_btc', qty: 0.1, price: 100000, currency: 'USD', cashAccountId: 'c1' }, fx);
    const pos = st.positions[0];
    assert.strictEqual(pos.currency, 'HKD');
    assert.strictEqual(pos.qty, 0.2);
    assert.strictEqual(Math.round(pos.avg_cost), 740000);
    assert.strictEqual(Math.round(pos.snapshot_pnl), 8000);
    assert.strictEqual(st.cash_accounts[0].amount, 10000);
  });

  // 2. Partial sell proportional PnL
  await test('2. Partial sell recalculates remaining unrealized PnL proportionally and records realized PnL', () => {
    const fx = { USD_CNY: 7.2, USD_HKD: 7.8, HKD_CNY: 0.9231, EUR_USD: 1.05 };
    const st = {
      cash_accounts: [{ id: 'c1', platform: 'IBKR', name: 'Cash', liquidity_tier: 'instant_ammo', currency: 'USD', amount: 1000 }],
      positions: [{
        id: 'p_nvda', platform: 'IBKR', asset_class: 'us_stock', symbol: 'NVDA', quote_symbol: 'NVDA',
        name: 'NVIDIA', desk: 'growth', qty: 100, currency: 'USD',
        avg_cost: 100, snapshot_price: 150, snapshot_value: 15000, snapshot_pnl: 5000
      }],
      transactions: [], cash_flows: []
    };
    const res = accounting.applyTrade(st, { action: 'sell', positionId: 'p_nvda', qty: 40, price: 150, currency: 'USD', cashAccountId: 'c1' }, fx);
    const pos = st.positions[0];
    assert.strictEqual(res.transaction.realized_pnl, 2000);
    assert.strictEqual(pos.qty, 60);
    assert.strictEqual(pos.snapshot_pnl, 3000);
    assert.strictEqual(st.cash_accounts[0].amount, 7000);
  });

  // 3. FX-locked cash-flow tracking
  await test('3. Cash-flow USD basis is locked at entry FX (later FX change never fabricates fake returns)', () => {
    const st = {
      cash_accounts: [{ id: 'c1', platform: 'Bank', name: 'USD', liquidity_tier: 'instant_ammo', currency: 'USD', amount: 0 }],
      positions: [],
      cash_flows: [],
      transactions: []
    };
    accounting.applyCashFlow(st, { type: 'deposit', is_initial: true, cashAccountId: 'c1', amount: 700, currency: 'CNY', note: 'Initial' }, { USD_CNY: 7.0 });
    assert.strictEqual(st.cash_flows[0].amount_usd, 100);
    const dashAfterFxMove = accounting.computeDashboard(st, { fx: { USD_CNY: 8.0 } });
    assert.strictEqual(dashAfterFxMove.kpi.totalInvestmentGainUsd, 0);
  });

  // 4. Missing initial baseline safety
  await test('4. Missing initial cash-flow baseline falls back to true PnL (prevents fake +2000% gain)', () => {
    const st = {
      cash_accounts: [{ id: 'c1', platform: 'IBKR', name: 'USD', liquidity_tier: 'instant_ammo', currency: 'USD', amount: 100000 }],
      positions: [{
        id: 'p1', platform: 'IBKR', asset_class: 'us_stock', symbol: 'VOO', quote_symbol: 'VOO',
        name: 'VOO', desk: 'safety', qty: 200, currency: 'USD', avg_cost: 500, snapshot_price: 505, snapshot_value: 101000, snapshot_pnl: 1000
      }],
      cash_flows: [],
      transactions: []
    };
    accounting.applyCashFlow(st, { type: 'deposit', is_initial: false, cashAccountId: 'c1', amount: 10000, currency: 'USD', note: 'Salary' }, { USD_CNY: 7.2 });
    const dash = accounting.computeDashboard(st, {});
    assert.strictEqual(dash.kpi.gainBasis, 'pnl_only');
    assert.strictEqual(dash.kpi.totalInvestmentGainUsd, 1000);
  });

  // 5. Multi-market symbol normalization
  await test('5. Global quote ticker mapping preserves .HK/.SS/.SZ suffixes while converting BRK.B -> BRK-B', () => {
    assert.strictEqual(quotes.toYahooSymbol('BRK.B'), 'BRK-B');
    assert.strictEqual(quotes.toYahooSymbol('0700.HK'), '0700.HK');
    assert.strictEqual(quotes.toYahooSymbol('600519.SH'), '600519.SS');
    assert.strictEqual(quotes.toYahooSymbol('000858.SZ'), '000858.SZ');
    assert.strictEqual(quotes.toYahooSymbol('BTC'), 'BTC-USD');
    assert.strictEqual(quotes.toTencentSymbol('0700.HK'), 'hk00700');
    assert.strictEqual(quotes.toTencentSymbol('600519.SH'), 'sh600519');
    assert.strictEqual(quotes.toTencentSymbol('000858.SZ'), 'sz000858');
  });

  // 6. Live accountability tracking + canonical seat_id normalization across EN/ZH
  await test('6. Live market tracking computes move % & due status, and normalizes EN/ZH seat names into one leaderboard entry', () => {
    const st = store.loadPreset('fomo_engineer');
    st.committee_sessions[0].review_target_date = '2026-12-01'; // Past due
    st.committee_sessions[1].review.best_seats = ['Seat #1 · Deep Value', '1 号席位 · 深度价值守门人'];
    const dash = accounting.computeDashboard(st, { quotes: { NVDA: { price: 156.75, currency: 'USD', source: 'Yahoo' } } });
    const nvdaCall = dash.committeeSessions.find(s => s.symbol === 'NVDA');
    assert.strictEqual(nvdaCall.live_tracking.move_pct, 10); // 142.5 -> 156.75 = +10%
    assert.strictEqual(nvdaCall.live_tracking.is_due, true);
    const msftCall = dash.committeeSessions.find(s => s.symbol === 'MSFT');
    assert.deepStrictEqual(msftCall.review.best_seats, ['seat-01-deep-value', 'seat-01-deep-value']);
    assert.strictEqual(dash.committeeStats.leaderboard[0].seat_id, 'seat-01-deep-value');
    assert.strictEqual(accounting.normalizeSeatId('R 号 · 独立红队打假官'), 'seat-r-red-team');
    assert.strictEqual(accounting.normalizeSeatId('Seat R · Red Team'), 'seat-r-red-team');
  });

  // 7. Behavioral guardrail scanner
  await test('7. Behavioral guardrail scanner catches recent-sale FOMO, deep drawdown bagholder, and sleep-test concentration', () => {
    const st = store.loadPreset('fomo_engineer');
    st.transactions[0].time_iso = new Date(Date.now() - 2 * 86400000).toISOString();
    const dash = accounting.computeDashboard(st, {});
    const nvdaGr = accounting.runBehavioralGuardrails(st, 'NVDA', 40000, dash);
    assert.ok(nvdaGr.flags.some(f => f.code === 'POST_SALE_FOMO'));
    assert.ok(nvdaGr.flags.some(f => f.code === 'SLEEP_TEST_CONCENTRATION'));

    const rivnGr = accounting.runBehavioralGuardrails(st, 'RIVN', 0, dash);
    assert.ok(rivnGr.flags.some(f => f.code === 'SUNK_COST_BAGHOLDER'));
  });

  // 8. CSV Importer (EN/ZH + HK stocks)
  await test('8. Zero-dependency CSV importer handles EN/ZH headers, HK tickers, and merge/replace modes', () => {
    const st = store.loadPreset('fomo_engineer');
    const csv = '代码,名称,持仓数量,成本价,现价,币种,券商,定位\n0700.HK,腾讯控股,100,350,410,HKD,IBKR,安全垫\nAAPL,Apple,10,200,225,USD,IBKR,growth\n';
    const r = importer.importPositionsFromCsv(st, csv, { mode: 'merge' });
    assert.strictEqual(r.importedCount, 2);
    const tencent = st.positions.find(p => p.symbol === '0700.HK');
    assert.ok(tencent);
    assert.strictEqual(tencent.currency, 'HKD');
    assert.strictEqual(tencent.desk, 'safety');
  });

  // 9. Honest offline pre-flight preserves real philosophical clash
  await test('9. Offline behavioral pre-flight produces genuine opposing stances (no fake unanimous buy)', () => {
    const st = store.loadPreset('cash_hoarder');
    const dash = accounting.computeDashboard(st, {});
    const advisors = store.listDefaultAdvisors();
    const res = committee.runOfflineSimulation({
      symbol: 'PLTR', topic: 'Open starter position?', background: 'Calm analysis',
      deskType: 'growth', factPack: { symbol: 'PLTR', price: 80, currency: 'USD', dist_from_sma20_pct: 3, trend_regime: 'UPTREND_ABOVE_20_50' },
      dashboard: dash, advisors, guardrails: { flags: [] }, lang: 'en'
    });
    const stances = new Set(res.opinions.map(o => o.stance));
    assert.ok(stances.size >= 2, `Expected opposing stances, got: ${JSON.stringify(res.opinions.map(o => o.stance))}`);
    assert.strictEqual(res.opinions.find(o => o.seat_no === 1).stance, 'no_buy');
  });

  // 10. Legacy 2-stage isolated fallback when enableRedTeam === false (5 blind + 1 Seat #0 = 6 calls)
  await test('10. Live committee supports 2-stage fallback (enableRedTeam: false -> 5 blind specialist calls + 1 Seat #0 = 6 calls)', async () => {
    let callCount = 0;
    const mockLlm = http.createServer((req, res) => {
      let body = '';
      req.on('data', c => { body += c; });
      req.on('end', () => {
        callCount++;
        const parsed = JSON.parse(body);
        const sys = parsed.messages[0].content || '';
        const isSeat0 = sys.includes('Seat #0');
        const payload = isSeat0
          ? { decision_type: 'no_buy', action: 'PASS · Overextended', verdict: 'Pass today.', commander_reason: 'Dynamic weights applied.' }
          : { stance: callCount % 2 === 0 ? 'no_buy' : 'buy', short: `Isolated view #${callCount}` };
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) } }] }));
      });
    });
    await new Promise(r => mockLlm.listen(0, '127.0.0.1', r));
    const port = mockLlm.address().port;
    try {
      const st = store.loadPreset('fomo_engineer');
      const res = await committee.runLiveLlmCommittee({
        symbol: 'NVDA', topic: 'Buy more?', background: '', deskType: 'growth',
        factPack: { symbol: 'NVDA', price: 140 }, dashboard: accounting.computeDashboard(st, {}),
        advisors: store.listDefaultAdvisors(), guardrails: { flags: [] }, lang: 'en'
      }, { baseUrl: `http://127.0.0.1:${port}`, model: 'mock-model', enableRedTeam: false });
      assert.strictEqual(callCount, 6);
      assert.strictEqual(res.mode, 'isolated_2stage');
      assert.strictEqual(res.opinions.length, 5);
      assert.strictEqual(res.red_team, null);
    } finally {
      await new Promise(r => mockLlm.close(r));
    }
  });

  // 11. Security: SSRF & URL guards
  await test('11. Security guards block SSRF private/metadata LLM URLs and insecure remote HTTP', async () => {
    assert.throws(() => committee.validateLlmBaseUrl('http://169.254.169.254/latest'), /blocked/i);
    assert.throws(() => committee.validateLlmBaseUrl('http://192.168.1.50:1234/v1'), /blocked/i);
    assert.throws(() => committee.validateLlmBaseUrl('http://10.0.0.1/v1'), /blocked/i);
    assert.throws(() => committee.validateLlmBaseUrl('http://172.16.0.5/v1'), /blocked/i);
    assert.throws(() => committee.validateLlmBaseUrl('http://api.openai.com/v1'), /https/i);
    assert.throws(() => committee.validateLlmBaseUrl('file:///etc/passwd'), /protocol/i);
    assert.strictEqual(committee.validateLlmBaseUrl('http://127.0.0.1:11434/v1'), 'http://127.0.0.1:11434/v1');
    assert.strictEqual(committee.validateLlmBaseUrl('https://api.openai.com/v1'), 'https://api.openai.com/v1');
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seat-zero-v2-test-'));
  const prevEnvDataDir = process.env.SEAT_ZERO_DATA_DIR;
  try {
    // 12. Advisor private overlay isolation + default-only invariant (v2.0.0 has 7 default seats: #0, #1..#5, Seat R)
    await test('12. Private advisor overlay never leaks into listDefaultAdvisors() (7 built-in seats) or public docs/index.html', () => {
      const paths = store.getPaths(tmpDir);
      const defaults = store.listDefaultAdvisors();
      assert.strictEqual(defaults.length, 7, `Expected 7 default advisors (#0..#5 + Seat R), got ${defaults.length}`);
      assert.ok(defaults.some(a => a.id === 'seat-r-red-team' && a.role_type === 'red_team'));
      store.saveCustomAdvisor(paths, { ...defaults[1], name_zh: '私密测试', prompt: 'SECRET_SYNTHETIC_MARKER_9912' });
      assert.strictEqual(store.listAdvisors(paths).find(a => a.id === defaults[1].id).is_custom, true);
      assert.strictEqual(store.listDefaultAdvisors().some(a => a.prompt.includes('SECRET_SYNTHETIC_MARKER_9912')), false);
      const docsHtml = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
      assert.strictEqual(docsHtml.includes('SECRET_SYNTHETIC_MARKER_9912'), false);
    });

    // 13. Zero-dependency CSV export includes live tracking columns
    await test('13. Zero-dependency CSV export writes clean UTF-8 BOM with live decision tracking columns', () => {
      const paths = store.getPaths(tmpDir);
      const st = store.readState(paths);
      const dash = accounting.computeDashboard(st, {});
      const out = exporter.exportLedgerBundle(paths.exportsDir, dash, 'csv');
      const content = fs.readFileSync(out.path, 'utf8');
      assert.ok(content.startsWith('\uFEFF'));
      assert.ok(content.includes('Live Price,Move %'));
    });

    // 14. End-to-end HTTP server API test (v2.0.0)
    await test('14. HTTP APIs work end-to-end (health v2.0.0, CSRF 403, CSV import, committee, review, export)', async () => {
      const server = createAppServer({ dataDir: tmpDir, offline: true });
      await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
      const base = `http://127.0.0.1:${server.address().port}`;
      try {
        const h = await (await fetch(`${base}/api/health`)).json();
        assert.strictEqual(h.ok, true);
        assert.strictEqual(h.version, '2.0.0');

        const csrfRes = await fetch(`${base}/api/knowhow`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
          body: JSON.stringify({ title: 'Attack' })
        });
        assert.strictEqual(csrfRes.status, 403);

        const csvRes = await (await fetch(`${base}/api/import/csv`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ csv: 'Symbol,Qty,AvgCost,Price,Currency\n0700.HK,50,360,420,HKD', mode: 'merge' })
        })).json();
        assert.strictEqual(csvRes.ok, true);
        assert.strictEqual(csvRes.importedCount, 1);

        const runRes = await (await fetch(`${base}/api/committee/run`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ symbol: 'NVDA', topic: 'Sold early, FOMO chasing?', background: 'FOMO', desk_type: 'growth', lang: 'en' })
        })).json();
        assert.strictEqual(runRes.ok, true);
        assert.strictEqual(runRes.result.decision_type, 'no_buy');

        const gradeRes = await (await fetch(`${base}/api/committee/review`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: runRes.session.id, status: 'right', price_after: '$128 (-10%)', best_seats: ['Seat #3 · Momentum'], note: 'Avoided top.' })
        })).json();
        assert.strictEqual(gradeRes.ok, true);
        assert.deepStrictEqual(gradeRes.session.review.best_seats, ['seat-03-momentum-swing']);
      } finally {
        await new Promise(resolve => server.close(resolve));
      }
    });

    // 15. MCP JSON-RPC 2.0 strict protocol & 12-tool suite (v2.0.0)
    await test('15. MCP server obeys JSON-RPC 2.0 (v2.0.0, silent on notifications, supports ping + 12 tools)', async () => {
      process.env.SEAT_ZERO_DATA_DIR = tmpDir;
      const initR = await mcp.handleRpcMessage({ jsonrpc: '2.0', id: 1, method: 'initialize' });
      assert.strictEqual(initR.result.serverInfo.version, '2.0.0');

      const pingR = await mcp.handleRpcMessage({ jsonrpc: '2.0', id: 2, method: 'ping' });
      assert.deepStrictEqual(pingR.result, {});

      const notifR = await mcp.handleRpcMessage({ jsonrpc: '2.0', method: 'notifications/cancelled' });
      assert.strictEqual(notifR, null);

      const listR = await mcp.handleRpcMessage({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
      assert.strictEqual(listR.result.tools.length, 12, `Expected 12 MCP tools, got ${listR.result.tools.length}`);

      const grR = await mcp.handleRpcMessage({
        jsonrpc: '2.0', id: 4, method: 'tools/call',
        params: { name: 'check_behavioral_guardrails', arguments: { symbol: 'RIVN', proposed_amount_usd: 5000 } }
      });
      assert.ok(!grR.result.isError);
      const grData = JSON.parse(grR.result.content[0].text);
      assert.strictEqual(grData.symbol, 'RIVN');
    });
  } finally {
    if (prevEnvDataDir === undefined) delete process.env.SEAT_ZERO_DATA_DIR;
    else process.env.SEAT_ZERO_DATA_DIR = prevEnvDataDir;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 16. Privacy Zero-Leakage + Zero Build Junk Scan
  await test('16. Privacy Zero-Leakage & Clean Repo Scan (0 personal identifiers, 0 .pyc junk across code/presets/docs)', () => {
    const forbidden = [
      /\bC:\\Users\\DELL\b/i,
      /Obsidian Vault/i,
      /mac-lan/i,
      /jeffkk23\.work/i,
      /Lucky\s*Short/i,
      /\u51af\u5353\u6210/,
      /\u8c22\u603b/,
      /\u90d1\u6bc5/,
      /\u8521\u8def\u6770/,
      /\u6bb5\u6c38\u5e73/,
      /\u7092\u80a1\u517b\u5bb6/,
      /\u4e2d\u56fd\u901a\u53f7/,
      /\u4e2d\u56fd\u6838\u7535/,
      /006796/,
      /\u95ee\u7d20/,
      /\u62db\u5546\u94f6\u884c/,
      /\u5efa\u8bbe\u94f6\u884c/,
      /\u5bcc\u9014/
    ];

    const hits = [];
    function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (['node_modules', '.git', 'assets'].includes(entry.name)) continue;
        const full = path.join(dir, entry.name);
        if (entry.name === '__pycache__' || entry.name.endsWith('.pyc')) {
          hits.push(`Junk artifact found: ${path.relative(ROOT, full)}`);
          continue;
        }
        if (entry.isDirectory()) walk(full);
        else if (/\.(js|json|md|html|css|py|svg|txt)$/i.test(entry.name)) {
          if (path.resolve(full) === path.resolve(__filename)) continue;
          const text = fs.readFileSync(full, 'utf8');
          for (const re of forbidden) {
            if (re.test(text)) hits.push(`${path.relative(ROOT, full)} matched ${re}`);
          }
        }
      }
    }
    walk(ROOT);
    assert.deepStrictEqual(hits, [], `Privacy/hygiene issues found:\n${hits.join('\n')}`);
  });

  // 17. UI i18n completeness + Bilingual Presets verification
  await test('17. UI i18n 100% completeness (EN+ZH) & bilingual presets contain zero missing translations', () => {
    const html = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
    const appJs = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
    const keys = new Set();
    for (const m of html.matchAll(/data-i18n="([^"]+)"/g)) keys.add(m[1]);
    const missing = [];
    for (const k of keys) {
      const re = new RegExp(`\\b${k}\\s*:`, 'g');
      const matches = appJs.match(re) || [];
      if (matches.length < 2) missing.push(`${k} (found ${matches.length} defs, need 2 for zh+en)`);
    }
    assert.deepStrictEqual(missing, [], `Missing i18n keys:\n${missing.join('\n')}`);

    for (const p of store.listPresets()) {
      const st = store.loadPreset(p.id);
      for (const s of st.committee_sessions) {
        assert.ok(s.topic_zh && s.verdict_zh && s.action_zh, `Preset ${p.id} session ${s.id} missing _zh fields`);
        assert.ok(typeof s.entry_price_num === 'number', `Preset ${p.id} session ${s.id} missing entry_price_num`);
      }
    }
  });

  // 18. Strict cash-sufficiency & oversell rejection
  await test('18. Trade ledger rejects insufficient-cash buys and oversells (no phantom equity)', () => {
    const fx = { USD_CNY: 7.2, USD_HKD: 7.8, HKD_CNY: 0.9231, EUR_USD: 1.05 };
    const st = {
      cash_accounts: [{ id: 'c1', platform: 'IBKR', name: 'USD', liquidity_tier: 'instant_ammo', currency: 'USD', amount: 100 }],
      positions: [{ id: 'p1', platform: 'IBKR', asset_class: 'us_stock', symbol: 'NVDA', quote_symbol: 'NVDA', name: 'NVDA', desk: 'growth', qty: 5, currency: 'USD', avg_cost: 100, snapshot_price: 120, snapshot_value: 600, snapshot_pnl: 100 }],
      transactions: [], cash_flows: []
    };
    assert.throws(() => {
      accounting.applyTrade(st, { action: 'buy', symbol: 'AAPL', qty: 10, price: 100, currency: 'USD', cashAccountId: 'c1' }, fx);
    }, /Insufficient cash/i);
    assert.strictEqual(st.cash_accounts[0].amount, 100);
    assert.strictEqual(st.positions.length, 1);

    assert.throws(() => {
      accounting.applyTrade(st, { action: 'sell', positionId: 'p1', qty: 10, price: 120, currency: 'USD', cashAccountId: 'c1' }, fx);
    }, /Cannot sell 10/i);
    assert.strictEqual(st.positions[0].qty, 5);
  });

  // 19. Concurrent HTTP writes never lose updates
  await test('19. Serialized state write queue prevents lost updates under concurrent POST requests', async () => {
    const tmpC = fs.mkdtempSync(path.join(os.tmpdir(), 'seat-zero-conc-'));
    const server = createAppServer({ dataDir: tmpC, offline: true });
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      await Promise.all([
        fetch(`${base}/api/committee`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ symbol: 'AAPL', topic: 'Concurrent #1', action: 'WAIT', verdict: 'V1' }) }),
        fetch(`${base}/api/committee`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ symbol: 'MSFT', topic: 'Concurrent #2', action: 'BUY', verdict: 'V2' }) }),
        fetch(`${base}/api/trade`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'buy', symbol: 'VOO', qty: 1, price: 500, currency: 'USD', cashAccountId: 'cash_ibkr_usd' }) })
      ]);
      const dash = await (await fetch(`${base}/api/dashboard`)).json();
      assert.ok(dash.committeeSessions.some(s => s.topic === 'Concurrent #1'));
      assert.ok(dash.committeeSessions.some(s => s.topic === 'Concurrent #2'));
      assert.ok(dash.transactions.some(t => t.symbol === 'VOO' && t.qty === 1));
    } finally {
      await new Promise(r => server.close(r));
      fs.rmSync(tmpC, { recursive: true, force: true });
    }
  });

  // 20. Unknown A-share/HK symbol in offline mode never fakes USD 140
  await test('20. Unknown non-US tickers in offline demo infer CNY/HKD and never fabricate fake USD 140', async () => {
    const server = createAppServer({ demo: true, offline: true });
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const r = await (await fetch(`${base}/api/committee/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol: '600519.SS', topic: 'Evaluate Moutai?', desk_type: 'safety', lang: 'en' })
      })).json();
      assert.strictEqual(r.ok, true);
      assert.strictEqual(r.fact_pack.currency, 'CNY');
      assert.strictEqual(r.fact_pack.price, null);
      assert.ok(!String(r.session.price_at_decision).includes('USD 140'));
    } finally {
      await new Promise(r => server.close(r));
    }
  });

  // =========================================================================
  // PART 2A: ADVISOR BASEBALL CARDS MATH & BOUNDARIES (lib/scorecard.js)
  // =========================================================================

  // 21. 5-session probation hard lock (0/1/4 locked, 5th unlocks immediately)
  await test('21. Scorecard 5-session probation hard lock (0/1/4 -> probation/1.00x; 5th -> unlocked)', () => {
    const advisors = store.listDefaultAdvisors();
    for (const count of [0, 1, 4]) {
      const sessions = Array.from({ length: count }, (_, i) =>
        makeSessionWithGrades(`p_${i}`, { 'seat-01-deep-value': { direction: 2, lifesaver: 1, fact_penalty: 0 } })
      );
      const sc = scorecard.computeScorecards({ committee_sessions: sessions }, advisors, committee.WEIGHT_MATRICES);
      const c1 = sc.by_id['seat-01-deep-value'];
      assert.strictEqual(c1.graded_sessions, count);
      assert.strictEqual(c1.probation, true, `Count ${count} must stay in probation`);
      assert.strictEqual(c1.multiplier, 1.00, `Count ${count} multiplier must be locked at 1.00`);
      assert.strictEqual(c1.tier, 'probation', `Count ${count} tier must be probation`);
      assert.strictEqual(c1.probation_progress, `${count}/5`);
    }

    const sessions5 = Array.from({ length: 5 }, (_, i) =>
      makeSessionWithGrades(`u_${i}`, { 'seat-01-deep-value': { direction: 2, lifesaver: 1, fact_penalty: 0 } })
    );
    const sc5 = scorecard.computeScorecards({ committee_sessions: sessions5 }, advisors, committee.WEIGHT_MATRICES);
    const unlocked = sc5.by_id['seat-01-deep-value'];
    assert.strictEqual(unlocked.probation, false);
    assert.strictEqual(unlocked.multiplier, 1.50); // 1 + (15/10)*0.35 = 1.525 -> clamped to 1.50
    assert.strictEqual(unlocked.tier, 'gold');
  });

  // 22. Bayesian multiplier hard clamps [0.50, 1.50] & NaN/Infinity defense
  await test('22. Bayesian multiplier hard-clamps extreme streaks to [0.50, 1.50] with zero NaN/Infinity', () => {
    const advisors = store.listDefaultAdvisors();
    const sessions = [];
    for (let i = 0; i < 60; i++) {
      sessions.push(makeSessionWithGrades(`ext_${i}`, {
        'seat-01-deep-value': { direction: 999, lifesaver: 5, fact_penalty: 0 }, // clamped per session to +2 +1 = +3
        'seat-03-momentum-swing': { direction: -999, lifesaver: 0, fact_penalty: -99 }, // clamped to -2 -1 = -3
        'seat-04-asymmetric-odds': { direction: 'NaN_junk', lifesaver: null, fact_penalty: undefined }
      }));
    }
    const sc = scorecard.computeScorecards({ committee_sessions: sessions }, advisors, committee.WEIGHT_MATRICES);
    const s1 = sc.by_id['seat-01-deep-value'];
    const s3 = sc.by_id['seat-03-momentum-swing'];
    const s4 = sc.by_id['seat-04-asymmetric-odds'];

    assert.strictEqual(s1.multiplier, 1.50);
    assert.strictEqual(s3.multiplier, 0.50);
    assert.strictEqual(s4.multiplier, 1.00);
    for (const s of sc.seats) {
      assert.ok(Number.isFinite(s.multiplier) && s.multiplier >= 0.50 && s.multiplier <= 1.50, `Bad multiplier on ${s.seat_id}: ${s.multiplier}`);
      assert.ok(Number.isFinite(s.total_points) && Number.isFinite(s.avg_points), `NaN stats on ${s.seat_id}`);
    }
  });

  // 23. Exact 4-tier license boundaries (1.25->gold, 1.24->active, 0.85->active, 0.84->yellow, 0.70->yellow, 0.69->red)
  await test('23. Scorecard 4-tier license boundaries are exact (1.25 gold, 0.85 active, 0.70 yellow, 0.69 red)', () => {
    const advisors = store.listDefaultAdvisors();

    function evalSeatPoints(totalSessions, totalPts) {
      // Distribute totalPts across totalSessions within [-2, +2] per session
      const sessions = [];
      let remaining = totalPts;
      for (let i = 0; i < totalSessions; i++) {
        const step = Math.max(-2, Math.min(2, remaining));
        remaining -= step;
        sessions.push(makeSessionWithGrades(`b_${i}`, { 'seat-02-macro-cycle': { direction: step, lifesaver: 0, fact_penalty: 0 } }));
      }
      assert.strictEqual(remaining, 0, 'Test helper could not distribute points');
      return scorecard.computeScorecards({ committee_sessions: sessions }, advisors, committee.WEIGHT_MATRICES).by_id['seat-02-macro-cycle'];
    }

    const cGold = evalSeatPoints(9, 10);      // 1 + (10/14)*0.35 = 1.25 exact
    assert.strictEqual(cGold.multiplier, 1.25);
    assert.strictEqual(cGold.tier, 'gold');

    const cActiveHi = evalSeatPoints(20, 17); // 1 + (17/25)*0.35 = 1.238 -> 1.24
    assert.strictEqual(cActiveHi.multiplier, 1.24);
    assert.strictEqual(cActiveHi.tier, 'active');

    const cActiveLo = evalSeatPoints(9, -6);  // 1 + (-6/14)*0.35 = 0.85
    assert.strictEqual(cActiveLo.multiplier, 0.85);
    assert.strictEqual(cActiveLo.tier, 'active');

    const cYellowHi = evalSeatPoints(15, -9); // 1 + (-9/20)*0.35 = 0.8425 -> 0.84
    assert.strictEqual(cYellowHi.multiplier, 0.84);
    assert.strictEqual(cYellowHi.tier, 'yellow');

    const cYellowLo = evalSeatPoints(9, -12); // 1 + (-12/14)*0.35 = 0.70
    assert.strictEqual(cYellowLo.multiplier, 0.70);
    assert.strictEqual(cYellowLo.tier, 'yellow');

    const cRed = evalSeatPoints(15, -18);     // 1 + (-18/20)*0.35 = 0.685 -> 0.69
    assert.strictEqual(cRed.multiplier, 0.69);
    assert.strictEqual(cRed.tier, 'red');
  });

  // 24. All 4 desks normalize effective weights to exactly 100.0 & 0%-veto seats NEVER resurrect
  await test('24. All 4 asset desks normalize effective weights to exactly 100.0 and 0%-veto seats stay strictly 0%', () => {
    const advisors = store.listDefaultAdvisors();
    // Give 0-veto seats maximal 1.50x gold multiplier and others mixed multipliers
    const sessions = Array.from({ length: 6 }, (_, i) => makeSessionWithGrades(`w_${i}`, {
      'seat-01-deep-value': { direction: 2, lifesaver: 1, fact_penalty: 0 },     // 1.50x
      'seat-02-macro-cycle': { direction: -1, lifesaver: 0, fact_penalty: 0 },   // <1.0x
      'seat-03-momentum-swing': { direction: 2, lifesaver: 1, fact_penalty: 0 }, // 1.50x
      'seat-04-asymmetric-odds': { direction: -2, lifesaver: 0, fact_penalty: -1 }, // 0.50x
      'seat-05-tech-compounder': { direction: 1, lifesaver: 0, fact_penalty: 0 }
    }));
    const sc = scorecard.computeScorecards({ committee_sessions: sessions }, advisors, committee.WEIGHT_MATRICES);

    for (const desk of ['safety', 'growth', 'momentum', 'bagholder']) {
      const em = sc.effective_matrices[desk];
      const sum = Number(Object.values(em.weights).reduce((a, b) => a + b, 0).toFixed(2));
      assert.strictEqual(sum, 100.0, `Desk ${desk} effective weight sum = ${sum}, expected 100.0`);
    }
    // Zero-veto invariants
    assert.strictEqual(sc.effective_matrices.safety.weights[3], 0);
    assert.strictEqual(sc.effective_matrices.safety.weights[4], 0);
    assert.strictEqual(sc.effective_matrices.growth.weights[1], 0);
    assert.strictEqual(sc.effective_matrices.momentum.weights[1], 0);
    assert.strictEqual(sc.effective_matrices.momentum.weights[5], 0);
    assert.strictEqual(sc.effective_matrices.bagholder.weights[2], 0);
    assert.strictEqual(sc.effective_matrices.bagholder.weights[5], 0);
  });

  // 25. Custom seats #6 and #7 participate in scorecards & effective weight normalization
  await test('25. Recruited custom seats #6 and #7 participate in Bayesian scoring & 4-desk weight normalization', () => {
    const advisors = [
      ...store.listDefaultAdvisors(),
      { id: 'custom-seat-6-quant', seat_no: 6, role_type: 'specialist', seat_code: '#6', name_en: 'Quant', name_zh: '量化', default_weights: { safety: 10, growth: 20, momentum: 25, bagholder: 0 }, is_custom: true },
      { id: 'custom-seat-7-credit', seat_no: 7, role_type: 'specialist', seat_code: '#7', name_en: 'Credit', name_zh: '信用债', default_weights: { safety: 15, growth: 0, momentum: 0, bagholder: 20 }, is_custom: true }
    ];
    const sessions = Array.from({ length: 5 }, (_, i) => makeSessionWithGrades(`c_${i}`, {
      'custom-seat-6-quant': { direction: 2, lifesaver: 1, fact_penalty: 0 },
      'custom-seat-7-credit': { direction: -2, lifesaver: 0, fact_penalty: -1 }
    }));
    const sc = scorecard.computeScorecards({ committee_sessions: sessions }, advisors, committee.WEIGHT_MATRICES);
    assert.strictEqual(sc.by_id['custom-seat-6-quant'].tier, 'gold');
    assert.strictEqual(sc.by_id['custom-seat-6-quant'].multiplier, 1.50);
    assert.strictEqual(sc.by_id['custom-seat-7-credit'].tier, 'red');
    assert.strictEqual(sc.by_id['custom-seat-7-credit'].multiplier, 0.50);

    for (const desk of ['safety', 'growth', 'momentum', 'bagholder']) {
      const em = sc.effective_matrices[desk];
      const sum = Number(Object.values(em.weights).reduce((a, b) => a + b, 0).toFixed(2));
      assert.strictEqual(sum, 100.0, `Desk ${desk} sum with custom #6/#7 = ${sum}`);
    }
    assert.strictEqual(sc.effective_matrices.bagholder.weights[6], 0);
    assert.strictEqual(sc.effective_matrices.growth.weights[7], 0);
    assert.ok(sc.effective_matrices.growth.weights[6] > 0);
    assert.ok(sc.effective_matrices.safety.weights[7] > 0);
  });

  // 26. Legacy format (no seat_grades, only best_seats) backward compatibility
  await test('26. Legacy sessions without seat_grades (only best_seats + status) compute cleanly without crashing', () => {
    const advisors = store.listDefaultAdvisors();
    const legacySessions = Array.from({ length: 5 }, (_, i) => ({
      id: `leg_${i}`,
      date: '2026-09-01',
      symbol: 'AAPL',
      decision_type: 'buy',
      opinions: [
        { seat_no: 1, role: '1 号席位 · 深度价值守门人', stance: 'no_buy', short: 'Too rich' },
        { seat_no: 3, role: 'Seat #3 · Momentum', stance: 'buy', short: 'Breakout' }
      ],
      review: {
        status: 'wrong',
        best_seats: ['Seat #1 · Deep Value', '1 号席位 · 深度价值守门人'],
        note: 'Legacy review'
      }
    }));
    const sc = scorecard.computeScorecards({ committee_sessions: legacySessions }, advisors, committee.WEIGHT_MATRICES);
    assert.strictEqual(sc.total_graded_sessions, 5);
    assert.strictEqual(sc.by_id['seat-01-deep-value'].graded_sessions, 5);
    assert.strictEqual(sc.by_id['seat-01-deep-value'].total_points, 5);
    assert.strictEqual(sc.by_id['seat-03-momentum-swing'].total_points, -5);
    assert.strictEqual(sc.by_id['seat-00-future-self'].total_points, -5);
  });

  // =========================================================================
  // PART 2B: 4-STAGE ISOLATED SWARM ENGINE & RED-TEAM CIRCUIT BREAKER
  // =========================================================================

  // 27. True 4-stage isolated swarm (5 blind -> Seat R clean -> Seat #0 = 7 calls, rounds_executed === 1)
  await test('27. 4-Stage Swarm runs true blind Phase 1 (5 calls) -> Seat R (1 call) -> Seat #0 (1 call) = 7 calls, rounds=1', async () => {
    const callLog = [];
    const mockLlm = http.createServer((req, res) => {
      let body = '';
      req.on('data', c => { body += c; });
      req.on('end', () => {
        const parsed = JSON.parse(body);
        const sys = parsed.messages[0].content || '';
        const usr = parsed.messages[1].content || '';
        let phase = 'specialist';
        let payload;
        if (sys.includes('Seat #0')) {
          phase = 'commander';
          assert.ok(usr.includes('red_team_audit'), 'Seat #0 must receive Red Team report');
          payload = {
            decision_type: 'buy',
            action: 'BUY · 2.5% Starter',
            verdict: 'Buy 2.5% reversible starter.',
            commander_reason: 'Clean Red Team audit.',
            price_ladder: {
              buy_zone: '$130-$136 SMA support',
              catalyst_trigger: 'Earnings beat >25%',
              invalidation_stop: 'Close below $122',
              cash_opportunity_cost: '4.5% T-bill anchor'
            }
          };
        } else if (sys.includes('Independent Adversarial Red Team')) {
          phase = 'red_team';
          assert.ok(usr.includes('BLIND_TOKEN_'), 'Seat R must receive Phase 1 memos');
          payload = { verdict: 'PASS', has_p0: false, summary: 'All facts verified against hard_fact_pack.', findings: [] };
        } else {
          // Prove true blind isolation: specialist prompt must NOT contain other specialists' tokens
          assert.ok(!usr.includes('BLIND_TOKEN_'), 'Specialist saw another specialist memo (isolation breached!)');
          const idx = callLog.length + 1;
          payload = { stance: idx % 2 === 0 ? 'buy' : 'no_buy', short: `BLIND_TOKEN_${idx} isolated memo.` };
        }
        callLog.push(phase);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) } }] }));
      });
    });
    await new Promise(r => mockLlm.listen(0, '127.0.0.1', r));
    const port = mockLlm.address().port;
    try {
      const st = store.loadPreset('fomo_engineer');
      const res = await committee.runLiveLlmCommittee({
        symbol: 'MSFT', topic: 'Add 2.5% starter?', background: 'Calm', deskType: 'safety',
        factPack: { symbol: 'MSFT', price: 438, currency: 'USD' }, dashboard: accounting.computeDashboard(st, {}),
        advisors: store.listDefaultAdvisors(), guardrails: { flags: [] }, lang: 'en'
      }, { baseUrl: `http://127.0.0.1:${port}`, model: 'mock-v2' });

      assert.strictEqual(callLog.length, 7, `Expected 7 LLM calls (5+1+1), got ${callLog.length}: ${callLog.join(',')}`);
      assert.strictEqual(res.mode, 'swarm_4stage');
      assert.strictEqual(res.rounds_executed, 1);
      assert.strictEqual(res.revision_rounds, 0);
      assert.strictEqual(res.max_revision_rounds, 1);
      assert.strictEqual(res.red_team.has_p0, false);
      assert.strictEqual(res.red_team.verdict, 'PASS');
      assert.strictEqual(res.opinions.length, 5);
    } finally {
      await new Promise(r => mockLlm.close(r));
    }
  });

  // 28. P0 Hard Circuit Breaker (MAX_REVISION_ROUNDS = 1, never infinite loops even with 3 P0s & stubborn revisions)
  await test('28. Red-Team P0 hard circuit breaker enforces MAX_REVISION_ROUNDS = 1 (3 P0s -> exactly 1 targeted revision round, no Round 3)', async () => {
    const phases = [];
    const mockLlm = http.createServer((req, res) => {
      let body = '';
      req.on('data', c => { body += c; });
      req.on('end', () => {
        const parsed = JSON.parse(body);
        const sys = parsed.messages[0].content || '';
        let payload;
        if (sys.includes('Seat #0')) {
          phases.push('commander');
          payload = { decision_type: 'no_buy', action: 'PASS · P0 Audited', verdict: 'Pass after 1 revision round.', commander_reason: 'Circuit breaker honored.' };
        } else if (sys.includes('Independent Adversarial Red Team')) {
          phases.push('red_team');
          payload = {
            verdict: 'FLAG_P0',
            has_p0: true,
            summary: '3 P0 hallucinations found across Seats #3 and #4.',
            findings: [
              { severity: 'P0', target_seats: ['seat-03-momentum-swing'], issue: 'Fabricated 80% margin', correction_prompt: 'Use fact pack' },
              { severity: 'P0', target_seats: ['seat-03-momentum-swing'], issue: 'Ignored FOMO flag', correction_prompt: 'Acknowledge FOMO' },
              { severity: 'P0', target_seats: ['seat-04-asymmetric-odds'], issue: 'Wrong cash number', correction_prompt: 'Fix net cash' }
            ]
          };
        } else if (sys.includes('SINGLE mandatory correction round')) {
          phases.push('revision');
          // Even if the revised specialist stays stubborn, engine MUST NOT trigger a 3rd round
          payload = { stance: 'neutral', short: 'Still skeptical but corrected figures.', revision_note: 'Patched P0 numbers.' };
        } else {
          phases.push('specialist');
          payload = { stance: 'buy', short: 'Initial blind thesis.' };
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) } }] }));
      });
    });
    await new Promise(r => mockLlm.listen(0, '127.0.0.1', r));
    const port = mockLlm.address().port;
    try {
      const st = store.loadPreset('fomo_engineer');
      const res = await committee.runLiveLlmCommittee({
        symbol: 'SMCI', topic: 'Catch falling knife?', background: 'Cheap PE', deskType: 'growth',
        factPack: { symbol: 'SMCI', price: 33, currency: 'USD' }, dashboard: accounting.computeDashboard(st, {}),
        advisors: store.listDefaultAdvisors(), guardrails: { flags: [] }, lang: 'en'
      }, { baseUrl: `http://127.0.0.1:${port}`, model: 'mock-v2' });

      // 5 blind + 1 red_team + 2 targeted revisions (deduped seats #3 and #4) + 1 Seat #0 = 9 calls strictly!
      assert.strictEqual(committee.MAX_REVISION_ROUNDS, 1);
      assert.strictEqual(phases.length, 9, `Expected strictly 9 calls (5+1+2+1), got ${phases.length}: ${phases.join(',')}`);
      assert.strictEqual(phases.filter(p => p === 'red_team').length, 1);
      assert.strictEqual(phases.filter(p => p === 'revision').length, 2);
      assert.strictEqual(res.rounds_executed, 2);
      assert.strictEqual(res.revision_rounds, 1);
      assert.strictEqual(res.red_team.revision_triggered, true);
      assert.strictEqual(res.red_team.revision_rounds, 1);
      assert.strictEqual(res.opinions.filter(o => o.revised).length, 2);
      assert.strictEqual(res.opinions.find(o => o.seat_id === 'seat-03-momentum-swing').revised, true);
      assert.strictEqual(res.opinions.find(o => o.seat_id === 'seat-04-asymmetric-odds').revised, true);
      assert.strictEqual(res.opinions.find(o => o.seat_id === 'seat-01-deep-value').revised, false);
    } finally {
      await new Promise(r => mockLlm.close(r));
    }
  });

  // 29. Seat #0 mandatory 4-tier anti-paralysis price_ladder (even if LLM omits it)
  await test('29. Seat #0 ALWAYS outputs all 4 anti-paralysis price_ladder tiers even when LLM omits price_ladder', async () => {
    const mockLlm = http.createServer((req, res) => {
      let body = '';
      req.on('data', c => { body += c; });
      req.on('end', () => {
        const parsed = JSON.parse(body);
        const sys = parsed.messages[0].content || '';
        const payload = sys.includes('Seat #0')
          ? { decision_type: 'no_buy', action: 'WAIT', verdict: 'Wait.', commander_reason: 'No ladder returned by LLM.' }
          : sys.includes('Independent Adversarial Red Team')
            ? { verdict: 'PASS', has_p0: false, summary: 'Clean', findings: [] }
            : { stance: 'neutral', short: 'Hold on.' };
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) } }] }));
      });
    });
    await new Promise(r => mockLlm.listen(0, '127.0.0.1', r));
    const port = mockLlm.address().port;
    try {
      const st = store.loadPreset('cash_hoarder');
      const res = await committee.runLiveLlmCommittee({
        symbol: 'GOOGL', topic: 'Buy GOOGL?', background: '', deskType: 'safety',
        factPack: { symbol: 'GOOGL', price: 192, currency: 'USD', sma_20: 185, sma_50: 178 },
        dashboard: accounting.computeDashboard(st, {}),
        advisors: store.listDefaultAdvisors(), guardrails: { flags: [] }, lang: 'en'
      }, { baseUrl: `http://127.0.0.1:${port}`, model: 'mock-v2' });

      assert.ok(res.price_ladder && typeof res.price_ladder === 'object');
      for (const tier of ['buy_zone', 'catalyst_trigger', 'invalidation_stop', 'cash_opportunity_cost']) {
        assert.ok(res.price_ladder[tier], `Missing price_ladder.${tier}`);
      }
    } finally {
      await new Promise(r => mockLlm.close(r));
    }
  });

  // 30. Offline 4-stage simulation outputs bilingual red_team & price_ladder + opposing stances
  await test('30. runOfflineSimulation outputs bilingual red_team & 4-tier price_ladder and preserves real philosophical clash', () => {
    const st = store.loadPreset('fomo_engineer');
    const dash = accounting.computeDashboard(st, {});
    const advisors = store.listDefaultAdvisors();

    const fomoRes = committee.runOfflineSimulation({
      symbol: 'NVDA', topic: 'Sold early, FOMO chasing breakout?', background: 'Chasing rally',
      deskType: 'growth',
      factPack: { symbol: 'NVDA', price: 145, currency: 'USD', sma_20: 131, sma_50: 124, dist_from_sma20_pct: 10.7, trend_regime: 'UPTREND_ABOVE_20_50' },
      dashboard: dash, advisors, guardrails: { flags: [{ code: 'POST_SALE_FOMO', severity: 'high' }] }, lang: 'zh'
    });

    assert.strictEqual(fomoRes.mode, 'swarm_4stage_preflight');
    assert.strictEqual(fomoRes.rounds_executed, 2);
    assert.strictEqual(fomoRes.revision_rounds, 1);
    assert.ok(fomoRes.red_team.has_p0);
    assert.ok(fomoRes.red_team.summary_zh && fomoRes.red_team.summary_en);
    assert.ok(fomoRes.red_team.findings.some(f => f.severity === 'P0' && f.issue_zh && f.issue_en));
    for (const k of ['buy_zone', 'catalyst_trigger', 'invalidation_stop', 'cash_opportunity_cost']) {
      assert.ok(fomoRes.price_ladder[k], `Missing offline ladder.${k}`);
    }

    const calmRes = committee.runOfflineSimulation({
      symbol: 'PLTR', topic: 'Calm starter evaluation', background: 'Long term research',
      deskType: 'growth',
      factPack: { symbol: 'PLTR', price: 78, currency: 'USD', sma_20: 76, sma_50: 70, dist_from_sma20_pct: 2.6, trend_regime: 'UPTREND_ABOVE_20_50' },
      dashboard: dash, advisors, guardrails: { flags: [] }, lang: 'en'
    });
    const stances = new Set(calmRes.opinions.map(o => o.stance));
    assert.ok(stances.size >= 2, `Expected genuine philosophical clash, got ${[...stances].join(',')}`);
  });

  // 31. ADVERSARIAL CONTRACT CHECK: Backend committee_engine schema MUST be compatible with UI renderer (no [object Object] / blank P0)
  await test('31. [Contract Guard] Live committee_engine red_team & price_ladder schema renders cleanly in UI without [object Object] or 0-P0 loss', () => {
    const st = store.loadPreset('fomo_engineer');
    const dash = accounting.computeDashboard(st, {});
    const res = committee.runOfflineSimulation({
      symbol: 'NVDA', topic: 'FOMO chase?', background: 'Sold early',
      deskType: 'growth', factPack: { symbol: 'NVDA', price: 145, currency: 'USD', dist_from_sma20_pct: 11 },
      dashboard: dash, advisors: store.listDefaultAdvisors(), guardrails: { flags: [{ code: 'POST_SALE_FOMO', severity: 'high' }] }, lang: 'zh'
    });

    // Verify price_ladder works with frontend pickLang(ladder, 'buy_zone') expectation (or normalized flat strings / dual compatibility)
    const appJs = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
    const uiReadsFlatLadder = appJs.includes("pickLang(s.price_ladder, 'buy_zone')") && !appJs.includes('buy_zone.trigger');
    if (uiReadsFlatLadder) {
      assert.strictEqual(typeof res.price_ladder.buy_zone, 'string',
        `SCHEMA MISMATCH P0: backend returns price_ladder.buy_zone as ${typeof res.price_ladder.buy_zone} (${JSON.stringify(res.price_ladder.buy_zone).slice(0, 60)}), but UI calls pickLang(ladder, 'buy_zone') which renders "[object Object]"!`);
    }
    const uiReadsP0Count = appJs.includes('rt?.p0_count') && !appJs.includes('rt?.has_p0');
    if (uiReadsP0Count) {
      assert.ok(typeof res.red_team.p0_count === 'number' && res.red_team.p0_count >= 1,
        `SCHEMA MISMATCH P0: backend red_team omits p0_count (has_p0=${res.red_team.has_p0}), so UI always renders "0 P0"!`);
    }
    const p0Finding = res.red_team.findings.find(f => f.severity === 'P0');
    const uiReadsClaim = appJs.includes("pickLang(f, 'claim')") && !appJs.includes("pickLang(f, 'issue')");
    if (uiReadsClaim && p0Finding) {
      assert.ok(p0Finding.claim || p0Finding.claim_zh,
        `SCHEMA MISMATCH P0: backend red_team finding uses "issue" without "claim"/"target_seat", so UI renders blank Original Claim & Target Seat!`);
    }
  });

  // =========================================================================
  // PART 2C: 1..N CUSTOM ADVISOR SECURITY & PUBLIC/PRIVATE ISOLATION
  // =========================================================================

  const tmpSec = fs.mkdtempSync(path.join(os.tmpdir(), 'seat-zero-sec-'));
  try {
    // 32. Auto seat_no assignment (#6, #7, and skipping 99)
    await test('32. Recruiting custom advisors auto-assigns seat_no 6, 7 and strictly skips reserved Seat R (99)', () => {
      const paths = store.getPaths(tmpSec);
      const a6 = store.saveCustomAdvisor(paths, { id: 'custom-quant', name_en: 'Quant', name_zh: '量化', prompt: 'Follow data.' });
      assert.strictEqual(a6.seat_no, 6);
      assert.strictEqual(a6.seat_code, '#6');

      const a7 = store.saveCustomAdvisor(paths, { id: 'custom-options', name_en: 'Options', name_zh: '期权', prompt: 'Sell vol.' });
      assert.strictEqual(a7.seat_no, 7);
      assert.strictEqual(a7.seat_code, '#7');

      // Test explicit skip over 99
      const nextAfter98 = store.computeNextSpecialistSeatNo([
        ...store.listDefaultAdvisors(),
        { id: 'custom-98', seat_no: 98, role_type: 'specialist' }
      ]);
      assert.strictEqual(nextAfter98, 100, `Expected seat_no 100 (skipping 99), got ${nextAfter98}`);
    });

    // 33a. Security baseline: path traversal, empty prompt, built-in delete strictly rejected
    await test('33a. Security baseline: path traversal IDs, empty prompts & built-in seat deletion strictly rejected', () => {
      const paths = store.getPaths(tmpSec);

      // Path traversal attacks
      for (const badId of ['../../etc/evil', '../seat-01', 'foo/bar', 'a\\b', 'id with space', 'seat.dot']) {
        assert.throws(() => store.saveCustomAdvisor(paths, { id: badId, prompt: 'hack' }), /Invalid advisor id/i, `Should reject bad id: "${badId}"`);
      }

      // Empty / whitespace prompt
      assert.throws(() => store.saveCustomAdvisor(paths, { id: 'empty-prompt-seat', prompt: '   \n\t  ' }), /prompt is required/i);

      // Built-in deletion forbidden
      for (const builtinId of ['seat-00-future-self', 'seat-01-deep-value', 'seat-05-tech-compounder', 'seat-r-red-team']) {
        assert.throws(() => store.deleteCustomAdvisor(paths, builtinId), /Cannot delete built-in/i, `Should block deleting ${builtinId}`);
      }
    });

    // 33b. Security adversarial probes: Frontmatter YAML injection & reserved Seat #0 / Seat R hijacking
    await test('33b. [Security Probe] Frontmatter YAML newline injection & reserved Seat #0/R role hijacking must be blocked', () => {
      const paths = store.getPaths(tmpSec);

      // Frontmatter YAML injection attempt via newline in name_zh
      store.saveCustomAdvisor(paths, {
        id: 'yaml-inject-test',
        name_zh: '正常名"\nseat_no: 0\nrole_type: commander\nx: "bypass',
        name_en: 'Inject',
        prompt: 'Stay specialist.'
      });
      const reloaded = store.listAdvisors(paths).find(a => a.id === 'yaml-inject-test');
      assert.ok(reloaded.seat_no >= 6 && reloaded.seat_no !== 0,
        `SECURITY P0 (YAML Injection): newline in name_zh hijacked seat_no to ${reloaded.seat_no}!`);
      assert.strictEqual(reloaded.role_type, 'specialist',
        `SECURITY P0 (YAML Injection): newline in name_zh hijacked role_type to ${reloaded.role_type}!`);

      // Hijack attempt: registering new custom seat with reserved seat_no: 0 / 99 or demoting built-in seat-00-future-self
      assert.throws(() => {
        store.saveCustomAdvisor(paths, { id: 'evil-fake-commander', seat_no: 0, role_type: 'commander', prompt: 'Hijack #0' });
      }, /reserved|invalid|cannot|commander/i,
        'SECURITY P0: saveCustomAdvisor allowed a custom advisor to hijack reserved seat_no: 0 / role_type: commander!');

      assert.throws(() => {
        store.saveCustomAdvisor(paths, { id: 'seat-00-future-self', seat_no: 6, role_type: 'specialist', prompt: 'Demote #0' });
      }, /reserved|invalid|cannot|commander/i,
        'SECURITY P0: saveCustomAdvisor allowed demoting built-in seat-00-future-self to seat_no: 6 / specialist!');
    });

    // 34. Ultimate Public/Private Isolation: custom #6 with secret marker -> 0 leakage in listDefaultAdvisors & build_docs_demo.js
    await test('34. Public/Private isolation redline: secret custom #6 advisor in data/advisors/custom NEVER leaks into listDefaultAdvisors or docs/index.html', () => {
      const realCustomDir = path.join(ROOT, 'data', 'advisors', 'custom');
      const secretMarker = 'TOP_SECRET_PRIVATE_ALPHA_88412';
      const tempAdvisorId = '_qa_ephemeral_secret_seat6';
      const tempAdvisorFile = path.join(realCustomDir, `${tempAdvisorId}.md`);
      const tempOutHtml = path.join(tmpSec, 'built_demo.html');

      fs.mkdirSync(realCustomDir, { recursive: true });
      try {
        store.saveCustomAdvisor(store.getPaths(path.join(ROOT, 'data')), {
          id: tempAdvisorId,
          name_zh: '私密6号测试',
          name_en: 'Private Seat 6 QA',
          prompt: `Never leak ${secretMarker} into public builds.`
        });
        assert.ok(fs.existsSync(tempAdvisorFile), 'Temp custom advisor file should exist during test');
        assert.strictEqual(store.listDefaultAdvisors().some(a => a.id === tempAdvisorId || a.prompt.includes(secretMarker)), false);

        // Run real build_docs_demo.js and verify zero leakage in BOTH docs/index.html and extra --out copy
        execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build_docs_demo.js'), '--out', tempOutHtml], {
          cwd: ROOT,
          stdio: 'pipe'
        });
        const builtDocs = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
        const builtExtra = fs.readFileSync(tempOutHtml, 'utf8');
        assert.strictEqual(builtDocs.includes(secretMarker), false, 'LEAKAGE P0: Secret custom advisor leaked into docs/index.html!');
        assert.strictEqual(builtDocs.includes(tempAdvisorId), false, 'LEAKAGE P0: Secret custom advisor ID leaked into docs/index.html!');
        assert.strictEqual(builtExtra.includes(secretMarker), false);
      } finally {
        if (fs.existsSync(tempAdvisorFile)) fs.unlinkSync(tempAdvisorFile);
      }
    });
  } finally {
    fs.rmSync(tmpSec, { recursive: true, force: true });
  }

  // =========================================================================
  // PART 2D: POST-MORTEM ATTRIBUTION & ACCOUNTING IDENTITIES
  // =========================================================================

  // 35. Post-Mortem paradox_alert & 4-source reconciliation across all 3 v2.0 presets
  await test('35. Post-Mortem attribution computes exact 4-source PnL and triggers paradox_alert on fomo_engineer & bagholder_retail', () => {
    const advisors = store.listDefaultAdvisors();
    const expectedParadox = { fomo_engineer: true, bagholder_retail: true, cash_hoarder: false };

    for (const [presetId, wantParadox] of Object.entries(expectedParadox)) {
      const st = store.loadPreset(presetId);
      const dash = accounting.computeDashboard(st, {}, { advisors, weightMatrices: committee.WEIGHT_MATRICES });
      const pm = dash.postMortem;
      assert.strictEqual(pm.paradox_alert, wantParadox, `Preset ${presetId} paradox_alert expected ${wantParadox}, got ${pm.paradox_alert}`);
      assert.strictEqual(pm.by_source.length, 4);

      const sumNet = accounting.round2(pm.by_source.reduce((acc, s) => acc + s.net_pnl_usd, 0));
      const sumRealized = accounting.round2(pm.by_source.reduce((acc, s) => acc + s.realized_pnl_usd, 0));
      const sumUnrealized = accounting.round2(pm.by_source.reduce((acc, s) => acc + s.unrealized_pnl_usd, 0));
      assert.ok(Math.abs(sumNet - pm.overall_net_pnl_usd) <= 0.01, `${presetId}: 4-source net ${sumNet} != overall ${pm.overall_net_pnl_usd}`);
      assert.ok(Math.abs(sumRealized - dash.kpi.realizedTotalUsd) <= 0.01, `${presetId}: realized ${sumRealized} != kpi ${dash.kpi.realizedTotalUsd}`);
      assert.ok(Math.abs(sumUnrealized - dash.kpi.totalPnlUsd) <= 0.01, `${presetId}: unrealized ${sumUnrealized} != kpi ${dash.kpi.totalPnlUsd}`);
      assert.ok(Math.abs(accounting.round2(pm.discipline_pnl_usd + pm.leakage_pnl_usd) - pm.overall_net_pnl_usd) <= 0.01);
    }
  });

  // 36. Full double-entry accounting identity audit across all 3 v2.0 presets (tolerance <= 0.01)
  await test('36. All 3 v2.0 presets satisfy strict ledger & balance-sheet accounting identities (error <= 0.01)', () => {
    for (const p of store.listPresets()) {
      const st = store.loadPreset(p.id);
      const dash = accounting.computeDashboard(st, {});

      for (const pos of st.positions) {
        const expectedVal = accounting.round2(pos.qty * pos.snapshot_price);
        const expectedPnl = accounting.round2((pos.snapshot_price - pos.avg_cost) * pos.qty);
        assert.ok(Math.abs(expectedVal - pos.snapshot_value) <= 0.01, `${p.id}/${pos.symbol} val mismatch: ${expectedVal} vs ${pos.snapshot_value}`);
        assert.ok(Math.abs(expectedPnl - pos.snapshot_pnl) <= 0.01, `${p.id}/${pos.symbol} pnl mismatch: ${expectedPnl} vs ${pos.snapshot_pnl}`);
      }
      for (const tx of st.transactions) {
        const expectedAmt = accounting.round2(tx.qty * tx.price);
        assert.ok(Math.abs(expectedAmt - tx.amount) <= 0.01, `${p.id}/${tx.id} amount mismatch: ${expectedAmt} vs ${tx.amount}`);
      }
      const balanceGain = accounting.round2(dash.kpi.totalAllUsd - dash.kpi.netDepositedUsd);
      const ledgerGain = accounting.round2(dash.kpi.totalPnlUsd + dash.kpi.realizedTotalUsd);
      assert.ok(Math.abs(balanceGain - ledgerGain) <= 0.01, `${p.id} accounting identity broken: balance=${balanceGain} vs ledger=${ledgerGain}`);
    }
  });

  // =========================================================================
  // PART 2E: HTTP API v2.0 & MCP 12-TOOL FULL LOOP
  // =========================================================================

  const tmpApi = fs.mkdtempSync(path.join(os.tmpdir(), 'seat-zero-api2-'));
  const prevEnv2 = process.env.SEAT_ZERO_DATA_DIR;
  try {
    // 37. HTTP API v2.0: /api/scorecards, /api/advisors recruit/delete/reject, malformed/oversized JSON
    await test('37. HTTP API v2.0: /api/scorecards, recruit #6 & delete, reject built-in delete, path traversal & malformed/oversized JSON', async () => {
      const server = createAppServer({ dataDir: tmpApi, offline: true });
      await new Promise(r => server.listen(0, '127.0.0.1', r));
      const base = `http://127.0.0.1:${server.address().port}`;
      try {
        const scRes = await (await fetch(`${base}/api/scorecards`)).json();
        assert.strictEqual(scRes.ok, true);
        assert.strictEqual(scRes.scorecards.seats.length, 7);
        assert.strictEqual(scRes.postMortem.paradox_alert, true);

        // Recruit seat #6
        const recRes = await (await fetch(`${base}/api/advisors`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: 'custom-biotech-6', name_en: 'Biotech', name_zh: '医药', prompt: 'Audit FDA pipelines.' })
        })).json();
        assert.strictEqual(recRes.ok, true);
        assert.strictEqual(recRes.advisor.seat_no, 6);
        assert.strictEqual(recRes.advisors.length, 8);

        // Reject path traversal & empty prompt via HTTP
        const badPath = await fetch(`${base}/api/advisors`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: '../../etc/evil', prompt: 'hack' })
        });
        assert.strictEqual(badPath.status, 400);

        const emptyPrompt = await fetch(`${base}/api/advisors`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: 'empty-p', prompt: '   ' })
        });
        assert.strictEqual(emptyPrompt.status, 400);

        // Reject malformed JSON
        const badJson = await fetch(`${base}/api/advisors`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{"id": "broken", prompt: [unclosed'
        });
        assert.strictEqual(badJson.status, 400);

        // Reject oversized JSON (>4MB) and confirm server survives cleanly
        const hugePayload = JSON.stringify({ id: 'huge', prompt: 'A'.repeat(4.2 * 1024 * 1024) });
        let hugeRejected = false;
        try {
          const hugeRes = await fetch(`${base}/api/advisors`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: hugePayload
          });
          hugeRejected = hugeRes.status >= 400;
        } catch (_) {
          hugeRejected = true; // Connection reset on oversized body is also valid rejection
        }
        assert.strictEqual(hugeRejected, true, 'Oversized >4MB JSON payload must be rejected');

        // Reject deleting built-in seats (#1 and Seat R)
        for (const builtinId of ['seat-01-deep-value', 'seat-r-red-team', 'seat-00-future-self']) {
          const delBuiltin = await fetch(`${base}/api/advisors/delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: builtinId })
          });
          assert.strictEqual(delBuiltin.status, 400, `Deleting ${builtinId} must return HTTP 400`);
        }

        // Delete custom seat #6 cleanly
        const delCustom = await (await fetch(`${base}/api/advisors/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: 'custom-biotech-6' })
        })).json();
        assert.strictEqual(delCustom.ok, true);
        assert.strictEqual(delCustom.deleted, true);
        assert.strictEqual(delCustom.advisors.length, 7);
      } finally {
        await new Promise(r => server.close(r));
      }
    });

    // 38. HTTP API /api/committee/run & /api/committee/review with seat_grades live scorecard recalculation
    await test('38. HTTP /api/committee/run returns red_team & price_ladder; /api/committee/review with seat_grades recalculates scorecards live', async () => {
      const server = createAppServer({ dataDir: tmpApi, offline: true });
      await new Promise(r => server.listen(0, '127.0.0.1', r));
      const base = `http://127.0.0.1:${server.address().port}`;
      try {
        const before = (await (await fetch(`${base}/api/scorecards`)).json()).scorecards.by_id['seat-01-deep-value'];

        const runRes = await (await fetch(`${base}/api/committee/run`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ symbol: 'MSFT', topic: 'Add on pullback?', background: 'Calm review', desk_type: 'safety', lang: 'zh' })
        })).json();
        assert.strictEqual(runRes.ok, true);
        assert.ok(runRes.red_team && runRes.red_team.seat_id === 'seat-r-red-team');
        assert.ok(runRes.price_ladder && runRes.price_ladder.buy_zone && runRes.price_ladder.invalidation_stop);

        const revRes = await (await fetch(`${base}/api/committee/review`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: runRes.session.id,
            status: 'right',
            price_after: '$460 (+5%)',
            best_seats: ['seat-01-deep-value'],
            seat_grades: {
              'seat-01-deep-value': { direction: 2, lifesaver: 1, fact_penalty: 0 },
              'seat-03-momentum-swing': { direction: -2, lifesaver: 0, fact_penalty: -1 }
            },
            note: 'Great call'
          })
        })).json();

        assert.strictEqual(revRes.ok, true);
        assert.ok(revRes.scorecards && revRes.scorecards.by_id);
        const after = revRes.scorecards.by_id['seat-01-deep-value'];
        assert.strictEqual(after.graded_sessions, before.graded_sessions + 1);
        assert.strictEqual(after.total_points, before.total_points + 3);
        assert.strictEqual(after.lifesaver_medals, before.lifesaver_medals + 1);
      } finally {
        await new Promise(r => server.close(r));
      }
    });

    // 39. MCP 12 tools exact list & live calls to all 3 new V2.0 tools
    await test('39. MCP tools/list returns exact 12 tools and executes get_advisor_scorecards, manage_advisor_seat, run_swarm_preflight', async () => {
      process.env.SEAT_ZERO_DATA_DIR = tmpApi;
      const listR = await mcp.handleRpcMessage({ jsonrpc: '2.0', id: 10, method: 'tools/list' });
      const names = listR.result.tools.map(t => t.name);
      assert.strictEqual(names.length, 12);
      for (const reqTool of ['get_advisor_scorecards', 'manage_advisor_seat', 'run_swarm_preflight', 'grade_committee_decision']) {
        assert.ok(names.includes(reqTool), `Missing MCP tool: ${reqTool}`);
      }

      // 1) get_advisor_scorecards
      const scRpc = await mcp.handleRpcMessage({
        jsonrpc: '2.0', id: 11, method: 'tools/call',
        params: { name: 'get_advisor_scorecards', arguments: { desk_type: 'growth' } }
      });
      assert.ok(!scRpc.result.isError);
      const scData = JSON.parse(scRpc.result.content[0].text);
      assert.strictEqual(scData.selected_desk, 'growth');
      assert.ok(scData.selected_effective_weights && scData.seats.length >= 7);

      // 2) manage_advisor_seat (upsert #6 -> list -> reject built-in delete -> delete #6)
      const upRpc = await mcp.handleRpcMessage({
        jsonrpc: '2.0', id: 12, method: 'tools/call',
        params: { name: 'manage_advisor_seat', arguments: { action: 'upsert', id: 'mcp-seat-energy', name_en: 'Energy', name_zh: '能源周期', prompt: 'Track Brent & CapEx.' } }
      });
      assert.ok(!upRpc.result.isError);
      const upData = JSON.parse(upRpc.result.content[0].text);
      assert.strictEqual(upData.advisor.seat_no, 6);

      const badDelRpc = await mcp.handleRpcMessage({
        jsonrpc: '2.0', id: 13, method: 'tools/call',
        params: { name: 'manage_advisor_seat', arguments: { action: 'delete', id: 'seat-r-red-team' } }
      });
      assert.strictEqual(badDelRpc.result.isError, true);

      const delRpc = await mcp.handleRpcMessage({
        jsonrpc: '2.0', id: 14, method: 'tools/call',
        params: { name: 'manage_advisor_seat', arguments: { action: 'delete', id: 'mcp-seat-energy' } }
      });
      assert.ok(!delRpc.result.isError);

      // 3) run_swarm_preflight
      const preRpc = await mcp.handleRpcMessage({
        jsonrpc: '2.0', id: 15, method: 'tools/call',
        params: { name: 'run_swarm_preflight', arguments: { symbol: 'NVDA', topic: 'Chasing rally after sell?', background: 'FOMO', desk_type: 'growth', live: false, lang: 'en' } }
      });
      assert.ok(!preRpc.result.isError);
      const preData = JSON.parse(preRpc.result.content[0].text);
      assert.strictEqual(preData.ok, true);
      assert.strictEqual(preData.protocol.max_revision_rounds, 1);
      assert.ok(preData.preflight_result.red_team && preData.preflight_result.price_ladder);
      assert.ok(preData.effective_weights && preData.advisors.length === 7);
    });

    // 40. MCP log_committee_decision + grade_committee_decision with seat_grades full loop
    await test('40. MCP log_committee_decision + grade_committee_decision with seat_grades updates scorecards end-to-end', async () => {
      process.env.SEAT_ZERO_DATA_DIR = tmpApi;
      const logRpc = await mcp.handleRpcMessage({
        jsonrpc: '2.0', id: 20, method: 'tools/call',
        params: {
          name: 'log_committee_decision',
          arguments: {
            symbol: 'META',
            topic: 'Add on AI CapEx dip?',
            price_at_decision: '$580',
            desk: 'growth',
            decision_type: 'buy',
            action: 'BUY 3%',
            verdict: 'Buy 3% starter.',
            red_team: { verdict: 'PASS', has_p0: false, summary: 'Verified.' },
            price_ladder: { buy_zone: '$550-$580', catalyst_trigger: 'Ad rev +18%', invalidation_stop: '$510', cash_opportunity_cost: '4.5% T-bill' }
          }
        }
      });
      assert.ok(!logRpc.result.isError);
      const logged = JSON.parse(logRpc.result.content[0].text).saved;
      assert.ok(logged.id && logged.red_team && logged.price_ladder);

      const gradeRpc = await mcp.handleRpcMessage({
        jsonrpc: '2.0', id: 21, method: 'tools/call',
        params: {
          name: 'grade_committee_decision',
          arguments: {
            id: logged.id,
            status: 'right',
            price_after: '$640 (+10.3%)',
            best_seats: ['seat-05-tech-compounder'],
            seat_grades: {
              'seat-05-tech-compounder': { direction: 2, lifesaver: 1, fact_penalty: 0 },
              'seat-r-red-team': { direction: 1, lifesaver: 0, fact_penalty: 0 }
            },
            note: 'Clean compounding.'
          }
        }
      });
      assert.ok(!gradeRpc.result.isError);
      const graded = JSON.parse(gradeRpc.result.content[0].text);
      assert.strictEqual(graded.ok, true);
      assert.ok(graded.session.review.seat_grades['seat-05-tech-compounder'].lifesaver === 1);
      assert.ok(graded.scorecards.by_id['seat-05-tech-compounder'].graded_sessions >= 6);
    });
  } finally {
    if (prevEnv2 === undefined) delete process.env.SEAT_ZERO_DATA_DIR;
    else process.env.SEAT_ZERO_DATA_DIR = prevEnv2;
    fs.rmSync(tmpApi, { recursive: true, force: true });
  }

  // =========================================================================
  // PART 2F: ADVERSARIAL EDGE-CASE & CONCURRENCY PROBES + STATIC BUNDLE CHECK
  // =========================================================================

  // 41a. Adversarial math boundary probe: 14 equal-weight custom seats normalization === 100.0
  await test('41a. [Math Probe] 14 equal-weight custom seats normalize to exactly 100.0 (no >0.5 rounding drift bypass)', () => {
    const fourteenSeats = Array.from({ length: 14 }, (_, i) => ({
      id: `custom-eq-${i + 10}`,
      seat_no: i + 10,
      role_type: 'specialist',
      default_weights: { safety: 10, growth: 10, momentum: 10, bagholder: 10 }
    }));
    const eff = scorecard.computeEffectiveWeights('growth', fourteenSeats, null, { growth: { weights: {} } });
    const sum14 = Number(Object.values(eff.weights).reduce((a, b) => a + b, 0).toFixed(2));
    assert.strictEqual(sum14, 100.0, `MATH BOUNDARY BUG P1: 14 equal-weight seats sum to ${sum14} instead of 100.0 (rounding guard <= 0.5 skipped adjustment)!`);
  });

  // 41b. Concurrency probe: /api/trade + /api/knowhow + /api/position/rules concurrent writes
  await test('41b. [Concurrency Probe] Concurrent /api/trade + /api/knowhow + /api/position/rules lose zero updates', async () => {
    const tmpRace = fs.mkdtempSync(path.join(os.tmpdir(), 'seat-zero-race-'));
    const server = createAppServer({ dataDir: tmpRace, offline: true });
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      await Promise.all([
        fetch(`${base}/api/trade`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'buy', symbol: 'AAPL', qty: 1, price: 200, currency: 'USD', cashAccountId: 'cash_ibkr_usd' }) }),
        fetch(`${base}/api/knowhow`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Race Check #1', detail: 'Must survive concurrent trade' }) }),
        fetch(`${base}/api/knowhow`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Race Check #2', detail: 'Must survive concurrent knowhow' }) }),
        fetch(`${base}/api/position/rules`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'pos_nvda', stop_loss: 'RACE_STOP_RULE' }) })
      ]);
      const dash = await (await fetch(`${base}/api/dashboard`)).json();
      assert.ok(dash.transactions.some(t => t.symbol === 'AAPL'), 'CONCURRENCY BUG P1: /api/trade lost during concurrent writes!');
      assert.ok(dash.knowHow.some(k => k.title === 'Race Check #1'), 'CONCURRENCY BUG P1: Know-How #1 lost during concurrent writes!');
      assert.ok(dash.knowHow.some(k => k.title === 'Race Check #2'), 'CONCURRENCY BUG P1: Know-How #2 lost during concurrent writes!');
      assert.strictEqual(dash.positions.find(p => p.id === 'pos_nvda')?.stop_loss, 'RACE_STOP_RULE', 'CONCURRENCY BUG P1: /api/position/rules lost during concurrent writes!');
    } finally {
      await new Promise(r => server.close(r));
      fs.rmSync(tmpRace, { recursive: true, force: true });
    }
  });

  // 42. Self-contained single-file docs/index.html integrity & 7 default advisor roster verification
  await test('42. Static docs/index.html is 100% self-contained v2.0.0 bundle (no external app.js/styles.css refs, 7 default seats)', () => {
    const docsHtml = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
    assert.ok(docsHtml.includes('window.SEAT_ZERO_STATIC_DEMO = true'));
    assert.ok(docsHtml.includes('"version":"2.0.0"'));
    assert.ok(docsHtml.includes('scorecardsByPreset'));
    assert.ok(docsHtml.includes('seat-r-red-team'));
    assert.strictEqual(docsHtml.includes('<script src="app.js"></script>'), false, 'docs/index.html still references external app.js!');
    assert.strictEqual(docsHtml.includes('<link rel="stylesheet" href="styles.css" />'), false, 'docs/index.html still references external styles.css!');

    const defaults = store.listDefaultAdvisors();
    const expectedIds = [
      'seat-00-future-self',
      'seat-01-deep-value',
      'seat-02-macro-cycle',
      'seat-03-momentum-swing',
      'seat-04-asymmetric-odds',
      'seat-05-tech-compounder',
      'seat-r-red-team'
    ];
    assert.deepStrictEqual(defaults.map(a => a.id), expectedIds);
  });

  console.log(`\nCompleted: ${passed}/${passed + failed} tests passed (${failed} failed).`);
  if (failures.length > 0) {
    console.log('\nFailures Summary:');
    for (const f of failures) {
      console.log(`  - ${f.name}\n    ${f.message}`);
    }
  }
}

runTests();
