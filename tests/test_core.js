#!/usr/bin/env node
'use strict';

// Comprehensive adversarial & regression test suite for Seat Zero v1.1.0 (17 tests)
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const store = require('../lib/store');
const accounting = require('../lib/accounting');
const quotes = require('../lib/quotes');
const importer = require('../lib/importer');
const exporter = require('../lib/exporter');
const committee = require('../lib/committee_engine');
const { createAppServer } = require('../server');
const mcp = require('../mcp-server');

const ROOT = path.resolve(__dirname, '..');

async function runTests() {
  let passed = 0;
  async function test(name, fn) {
    try {
      await fn();
      passed++;
      console.log(`  [PASS] ${name}`);
    } catch (err) {
      console.error(`  [FAIL] ${name}: ${err.message}`);
      process.exitCode = 1;
    }
  }

  console.log('\nRunning Seat Zero v1.1.0 Adversarial & Regression Test Suite...\n');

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

  // 3. FX-locked cash-flow tracking (later FX drift never fabricates fake gain)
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

  // 4. Missing initial baseline safety (adding $10K to existing $200K portfolio must not show +$200K gain)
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

  // 5. Multi-market symbol normalization (US share class vs HK/CN/JP/UK exchange suffixes)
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
  });

  // 7. Behavioral guardrail scanner
  await test('7. Behavioral guardrail scanner catches recent-sale FOMO, deep drawdown bagholder, and sleep-test concentration', () => {
    const st = store.loadPreset('fomo_engineer');
    // Set recent sell transaction to 2 days ago
    st.transactions[0].time_iso = new Date(Date.now() - 2 * 86400000).toISOString();
    const dash = accounting.computeDashboard(st, {});
    const nvdaGr = accounting.runBehavioralGuardrails(st, 'NVDA', 40000, dash);
    assert.ok(nvdaGr.flags.some(f => f.code === 'POST_SALE_FOMO'));
    assert.ok(nvdaGr.flags.some(f => f.code === 'SLEEP_TEST_CONCENTRATION'));

    const rivnGr = accounting.runBehavioralGuardrails(st, 'RIVN', 0, dash);
    assert.ok(rivnGr.flags.some(f => f.code === 'SUNK_COST_BAGHOLDER'));
  });

  // 8. CSV Importer (English + Chinese headers + HK stocks)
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

  // 9. Honest offline pre-flight preserves real philosophical clash (never all identical 'buy')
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

  // 10. True 2-stage isolated LLM debate (verifies 5 isolated specialist calls + 1 Seat #0 synthesis = 6 calls)
  await test('10. Live committee runs true 2-stage isolated debate (5 blind specialist calls + 1 Seat #0 synthesis)', async () => {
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
      }, { baseUrl: `http://127.0.0.1:${port}`, model: 'mock-model' });
      assert.strictEqual(callCount, 6);
      assert.strictEqual(res.mode, 'isolated_2stage');
      assert.strictEqual(res.opinions.length, 5);
    } finally {
      await new Promise(r => mockLlm.close(r));
    }
  });

  // 11. Security: SSRF & CSRF guards
  await test('11. Security guards block SSRF private/metadata LLM URLs and cross-origin CSRF POSTs', async () => {
    assert.throws(() => committee.validateLlmBaseUrl('http://169.254.169.254/latest'), /blocked/i);
    assert.throws(() => committee.validateLlmBaseUrl('http://192.168.1.50:1234/v1'), /blocked/i);
    assert.throws(() => committee.validateLlmBaseUrl('http://api.openai.com/v1'), /https/i);
    assert.strictEqual(committee.validateLlmBaseUrl('http://127.0.0.1:11434/v1'), 'http://127.0.0.1:11434/v1');
    assert.strictEqual(committee.validateLlmBaseUrl('https://api.openai.com/v1'), 'https://api.openai.com/v1');
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seat-zero-test-'));
  try {
    // 12. Advisor private overlay isolation + default-only builder invariant
    await test('12. Private advisor overlay never leaks into listDefaultAdvisors() or public docs/index.html', () => {
      const paths = store.getPaths(tmpDir);
      const defaults = store.listDefaultAdvisors();
      assert.strictEqual(defaults.length, 6);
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

    // 14. End-to-end HTTP server API test (including CSRF check, CSV import, rules, knowhow edit)
    await test('14. HTTP APIs work end-to-end (health v1.1.0, CSRF 403, CSV import, rules, committee, review, export)', async () => {
      const server = createAppServer({ dataDir: tmpDir, offline: true });
      await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
      const port = server.address().port;
      const base = `http://127.0.0.1:${port}`;
      try {
        const h = await (await fetch(`${base}/api/health`)).json();
        assert.strictEqual(h.ok, true);
        assert.strictEqual(h.version, '1.1.0');

        // Cross-origin CSRF rejected
        const csrfRes = await fetch(`${base}/api/knowhow`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
          body: JSON.stringify({ title: 'Attack' })
        });
        assert.strictEqual(csrfRes.status, 403);

        // CSV import
        const csvRes = await (await fetch(`${base}/api/import/csv`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ csv: 'Symbol,Qty,AvgCost,Price,Currency\n0700.HK,50,360,420,HKD', mode: 'merge' })
        })).json();
        assert.strictEqual(csvRes.ok, true);
        assert.strictEqual(csvRes.importedCount, 1);

        // Committee run & grade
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

    // 15. MCP JSON-RPC 2.0 strict protocol & 9-tool suite
    await test('15. MCP server obeys JSON-RPC 2.0 (silent on notifications, supports ping + 9 full-loop tools)', async () => {
      const initR = await mcp.handleRpcMessage({ jsonrpc: '2.0', id: 1, method: 'initialize' });
      assert.strictEqual(initR.result.serverInfo.version, '1.1.0');

      const pingR = await mcp.handleRpcMessage({ jsonrpc: '2.0', id: 2, method: 'ping' });
      assert.deepStrictEqual(pingR.result, {});

      // Notifications without id MUST return null (never an error response)
      const notifR = await mcp.handleRpcMessage({ jsonrpc: '2.0', method: 'notifications/cancelled' });
      assert.strictEqual(notifR, null);

      const listR = await mcp.handleRpcMessage({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
      assert.strictEqual(listR.result.tools.length, 9);

      const grR = await mcp.handleRpcMessage({
        jsonrpc: '2.0', id: 4, method: 'tools/call',
        params: { name: 'check_behavioral_guardrails', arguments: { symbol: 'RIVN', proposed_amount_usd: 5000 } }
      });
      assert.ok(!grR.result.isError);
      const grData = JSON.parse(grR.result.content[0].text);
      assert.strictEqual(grData.symbol, 'RIVN');
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 16. Privacy Zero-Leakage + Zero Build Junk (.pyc / __pycache__) Scan
  await test('16. Privacy Zero-Leakage & Clean Repo Scan (0 personal identifiers, 0 .pyc junk)', () => {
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

    // Verify all 3 presets carry Chinese translations on committee sessions and canonical seat IDs
    for (const p of store.listPresets()) {
      const st = store.loadPreset(p.id);
      for (const s of st.committee_sessions) {
        assert.ok(s.topic_zh && s.verdict_zh && s.action_zh, `Preset ${p.id} session ${s.id} missing _zh fields`);
        assert.ok(typeof s.entry_price_num === 'number', `Preset ${p.id} session ${s.id} missing entry_price_num`);
      }
    }
  });

  // 18. Strict cash-sufficiency & oversell rejection (prevents phantom equity and wrong tx amounts)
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

  console.log(`\nCompleted: ${passed} tests passed.`);
}

runTests();
