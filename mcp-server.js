#!/usr/bin/env node
'use strict';

// Zero-dependency Model Context Protocol (MCP) stdio server (JSON-RPC 2.0 compliant, v1.1.0)
// Turns Claude Code, Cursor, Codex, or Antigravity into a full-loop Personal Investment Committee
// & Behavioral Finance Guardrail Middleware with $0 extra API cost.

const readline = require('readline');
const store = require('./lib/store');
const accounting = require('./lib/accounting');
const quotes = require('./lib/quotes');
const committee = require('./lib/committee_engine');

const paths = store.getPaths(process.env.SEAT_ZERO_DATA_DIR || null);

const TOOLS = [
  {
    name: 'get_portfolio_summary',
    description: 'Read portfolio holdings, cash dry-powder tiers, risk ratio, unrealized/realized PnL, and committee win-rate stats. Fetches live quotes by default (pass live=false for instant offline snapshot).',
    inputSchema: {
      type: 'object',
      properties: {
        live: { type: 'boolean', description: 'Fetch live market quotes before computing dashboard (default true)' }
      }
    }
  },
  {
    name: 'get_advisors',
    description: 'Read Seat #0 (Future Self Commander) and Seats #1-#5 opposing advisor prompts plus the Dynamic Authority Weighting Matrix.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'get_fact_pack',
    description: 'Fetch deterministic hard market facts (live price, 52W drawdown, 20/50/200 SMA, RVOL, trend regime, existing position, and optional SEC XBRL Real FCF) before running a committee debate.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string', description: 'Ticker symbol, e.g. NVDA, BRK.B, 0700.HK, BTC' },
        include_sec: { type: 'boolean', description: 'Also fetch US SEC EDGAR XBRL fundamentals (Real FCF ex-SBC)' }
      },
      required: ['symbol']
    }
  },
  {
    name: 'get_sec_fundamentals',
    description: 'Fetch deterministic US SEC EDGAR XBRL audited annual fundamentals (Revenue, OCF, CapEx, FCF, SBC dilution, Real FCF ex-SBC, Cash+Short-Term Investments).',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string', description: 'US ticker symbol, e.g. MSFT, NVDA, META' }
      },
      required: ['symbol']
    }
  },
  {
    name: 'check_behavioral_guardrails',
    description: 'Run the deterministic 5-point behavioral finance pre-flight audit against the user\'s actual trade history, existing deep-drawdown positions, single-name sleep-test concentration, and Know-How lessons.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string', description: 'Target ticker symbol' },
        proposed_amount_usd: { type: 'number', description: 'Optional proposed buy size in USD to test sleep-test concentration' }
      },
      required: ['symbol']
    }
  },
  {
    name: 'log_committee_decision',
    description: 'Persist a completed Investment Committee debate (Seat #0 3-part verdict + Seats #1-#5 opposing stances) into Seat Zero for automatic 30/90-day market-graded accountability.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string' },
        topic: { type: 'string' },
        background: { type: 'string' },
        price_at_decision: { type: 'string' },
        entry_price_num: { type: 'number' },
        entry_currency: { type: 'string' },
        desk: { type: 'string', enum: ['safety', 'growth', 'momentum', 'bagholder'] },
        decision_type: { type: 'string', enum: ['buy', 'no_buy', 'sell', 'neutral'] },
        action: { type: 'string' },
        verdict: { type: 'string' },
        commander_reason: { type: 'string' },
        review_target_date: { type: 'string', description: 'YYYY-MM-DD target review date (defaults to +30 days)' },
        opinions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              seat_no: { type: 'number' },
              seat_id: { type: 'string' },
              role: { type: 'string' },
              stance: { type: 'string' },
              short: { type: 'string' }
            }
          }
        }
      },
      required: ['symbol', 'topic', 'action', 'verdict']
    }
  },
  {
    name: 'grade_committee_decision',
    description: 'Grade a historical committee decision against real market performance (Right / Wrong / Neutral), credit the most accurate advisor seats, and refresh the win-rate leaderboard.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Committee session ID (e.g. ic_...)' },
        status: { type: 'string', enum: ['right', 'wrong', 'neutral', 'pending'] },
        price_after: { type: 'string', description: 'Observed price / move string, e.g. $126.40 (-11.3%)' },
        best_seats: { type: 'array', items: { type: 'string' }, description: 'Canonical seat IDs (e.g. seat-01-deep-value) or seat names' },
        note: { type: 'string', description: 'Post-mortem lesson learned' }
      },
      required: ['id', 'status']
    }
  },
  {
    name: 'record_trade',
    description: 'Record a buy, partial sell, or full settlement into the append-only portfolio ledger with multi-currency safety and atomic timestamped backups.',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['buy', 'sell', 'settle'] },
        symbol: { type: 'string' },
        qty: { type: 'number' },
        price: { type: 'number' },
        currency: { type: 'string', enum: ['USD', 'CNY', 'HKD', 'EUR'] },
        desk: { type: 'string', enum: ['safety', 'growth'] },
        cashAccountId: { type: 'string' },
        note: { type: 'string' }
      },
      required: ['action', 'symbol', 'qty', 'price']
    }
  },
  {
    name: 'add_knowhow',
    description: 'Save or upgrade a battle-tested personal investing principle in the Know-How growth library.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Optional existing ID to update' },
        title: { type: 'string' },
        detail: { type: 'string' },
        category: { type: 'string' },
        stage: { type: 'string', enum: ['seed', 'validated', 'core', 'revised'] },
        examples: { type: 'string' }
      },
      required: ['title']
    }
  }
];

async function handleToolCall(name, args = {}) {
  if (name === 'get_portfolio_summary') {
    const st = store.readState(paths);
    const wantLive = args.live !== false;
    const q = wantLive ? await quotes.refreshAllQuotes(st, false) : {};
    const dash = accounting.computeDashboard(st, q);
    return {
      kpi: dash.kpi,
      sourceStatus: dash.meta.sourceStatus,
      positions: dash.positions,
      cashAccounts: dash.cashAccounts,
      committeeStats: dash.committeeStats,
      recentDecisions: (dash.committeeSessions || []).slice(0, 8),
      knowHow: dash.knowHow
    };
  }

  if (name === 'get_advisors') {
    return {
      advisors: store.listAdvisors(paths),
      weightMatrices: committee.WEIGHT_MATRICES
    };
  }

  if (name === 'get_fact_pack') {
    const st = store.readState(paths);
    return await quotes.fetchFactPack(args.symbol, st, { includeSec: Boolean(args.include_sec) });
  }

  if (name === 'get_sec_fundamentals') {
    return await quotes.fetchSecFundamentals(args.symbol);
  }

  if (name === 'check_behavioral_guardrails') {
    const st = store.readState(paths);
    const dash = accounting.computeDashboard(st, {});
    return accounting.runBehavioralGuardrails(st, args.symbol, Number(args.proposed_amount_usd || 0), dash);
  }

  if (name === 'log_committee_decision') {
    const st = store.readState(paths);
    const nowIso = new Date().toISOString();
    const priceStr = String(args.price_at_decision || '').trim();
    const item = {
      id: 'ic_' + Date.now(),
      date: nowIso.slice(0, 10),
      time_iso: nowIso,
      symbol: String(args.symbol || '').trim().toUpperCase(),
      entry_price_num: accounting.parseEntryPrice(priceStr, args.entry_price_num),
      entry_currency: String(args.entry_currency || 'USD').toUpperCase(),
      price_at_decision: priceStr,
      topic: String(args.topic || '').trim(),
      background: String(args.background || '').trim(),
      desk: args.desk || 'growth',
      debate_mode: 'mcp_agent',
      decision_type: args.decision_type || 'neutral',
      action: String(args.action || '').trim(),
      verdict: String(args.verdict || '').trim(),
      commander_reason: String(args.commander_reason || args.verdict || '').trim(),
      review_target_date: args.review_target_date || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      opinions: Array.isArray(args.opinions) ? args.opinions : [],
      review: { status: 'pending', reviewed_at: '', price_after: '', best_seats: [], note: '' }
    };
    st.committee_sessions = [item, ...(st.committee_sessions || [])];
    store.writeState(paths, st, 'mcp_committee_log');
    return { ok: true, saved: item };
  }

  if (name === 'grade_committee_decision') {
    const st = store.readState(paths);
    const item = (st.committee_sessions || []).find(s => s.id === args.id);
    if (!item) throw new Error(`Committee session not found: ${args.id}`);
    const status = ['pending', 'right', 'wrong', 'neutral'].includes(args.status) ? args.status : 'pending';
    const canonicalSeats = Array.isArray(args.best_seats)
      ? [...new Set(args.best_seats.map(accounting.normalizeSeatId).filter(Boolean))]
      : [];
    item.review = {
      status,
      reviewed_at: status === 'pending' ? '' : new Date().toISOString().slice(0, 10),
      price_after: String(args.price_after || '').trim(),
      best_seats: canonicalSeats,
      note: String(args.note || '').trim()
    };
    store.writeState(paths, st, 'mcp_committee_grade');
    const dash = accounting.computeDashboard(st, {});
    return { ok: true, session: item, committeeStats: dash.committeeStats };
  }

  if (name === 'record_trade') {
    const st = store.readState(paths);
    const resTrade = accounting.applyTrade(st, args, st.fx_reference || {});
    store.writeState(paths, st, `mcp_trade_${args.action}`);
    return { ok: true, ...resTrade };
  }

  if (name === 'add_knowhow') {
    const st = store.readState(paths);
    st.know_how = st.know_how || [];
    if (args.id) {
      const existing = st.know_how.find(x => x.id === args.id);
      if (!existing) throw new Error(`Know-how entry not found: ${args.id}`);
      if (args.title) existing.title = String(args.title).trim();
      if (args.detail !== undefined) existing.detail = String(args.detail).trim();
      if (args.category) existing.category = args.category;
      if (args.stage) existing.stage = args.stage;
      if (args.examples !== undefined) existing.examples = String(args.examples).trim();
      store.writeState(paths, st, 'mcp_knowhow_edit');
      return { ok: true, saved: existing };
    }
    const item = {
      id: 'kh_' + Date.now(),
      date: new Date().toISOString().slice(0, 10),
      category: args.category || 'Behavior & Sizing',
      stage: args.stage || 'seed',
      title: String(args.title || '').trim(),
      detail: String(args.detail || '').trim(),
      examples: String(args.examples || '').trim()
    };
    st.know_how = [item, ...(st.know_how || [])];
    store.writeState(paths, st, 'mcp_knowhow_add');
    return { ok: true, saved: item };
  }

  throw new Error(`Unknown tool: ${name}`);
}

async function handleRpcMessage(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined && msg.id !== null;
  const { id, method, params } = msg;

  // Per JSON-RPC 2.0 & MCP spec, notifications (no id) MUST NEVER receive a response
  if (!hasId) return null;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'seat-zero-mcp', version: '1.1.0' }
      }
    };
  }
  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }
  if (method === 'tools/call') {
    try {
      const data = await handleToolCall(params?.name, params?.arguments || {});
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }]
        }
      };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: err.message }]
        }
      };
    }
  }
  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` }
  };
}

if (require.main === module) {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on('line', async line => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      const reply = await handleRpcMessage(msg);
      if (reply) process.stdout.write(JSON.stringify(reply) + '\n');
    } catch (err) {
      process.stdout.write(JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: err.message }
      }) + '\n');
    }
  });
}

module.exports = { handleRpcMessage, handleToolCall, TOOLS };
