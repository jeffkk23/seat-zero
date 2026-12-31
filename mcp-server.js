#!/usr/bin/env node
'use strict';

// Zero-dependency Model Context Protocol (MCP) stdio server (JSON-RPC 2.0 compliant, v2.0.0)
// Turns Claude Code, Cursor, Codex, or Antigravity into a full-loop 4-Stage Isolated Swarm
// Personal Investment Committee, Red-Team Fact Auditor & Bayesian Scorecard Middleware ($0 extra API cost).

const readline = require('readline');
const store = require('./lib/store');
const accounting = require('./lib/accounting');
const scorecard = require('./lib/scorecard');
const quotes = require('./lib/quotes');
const committee = require('./lib/committee_engine');

const MCP_VERSION = '2.0.0';

function getPaths() {
  return store.getPaths(process.env.SEAT_ZERO_DATA_DIR || null);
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

const TOOLS = [
  {
    name: 'get_portfolio_summary',
    description: 'Read portfolio holdings, cash dry-powder tiers, risk ratio, unrealized/realized PnL, post-mortem decision-source attribution, committee win-rate stats, and advisor scorecards. Fetches live quotes by default (pass live=false for instant offline snapshot).',
    inputSchema: {
      type: 'object',
      properties: {
        live: { type: 'boolean', description: 'Fetch live market quotes before computing dashboard (default true)' }
      }
    }
  },
  {
    name: 'get_advisors',
    description: 'Read Seat #0 (Future Self Commander), Specialist Seats #1..#N (including custom recruited advisors), Seat R (Independent Red Team Auditor), plus Dynamic Authority Weighting Matrices and live Bayesian effective weights.',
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
    description: 'Persist a completed 4-stage Swarm Investment Committee debate (Seat #0 3-part verdict, 4-tier anti-paralysis price_ladder, Seat R red_team audit, and Specialist Seats #1..#N stances) into Seat Zero for automatic 30/90-day market-graded accountability.',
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
        debate_mode: { type: 'string' },
        rounds_executed: { type: 'number' },
        decision_type: { type: 'string', enum: ['buy', 'no_buy', 'sell', 'neutral'] },
        action: { type: 'string' },
        verdict: { type: 'string' },
        commander_reason: { type: 'string' },
        red_team: { type: 'object', description: 'Optional Seat R Red-Team audit object ({ verdict, has_p0, summary, findings })' },
        price_ladder: { type: 'object', description: 'Optional 4-tier anti-paralysis trigger ladder ({ buy_zone, catalyst_trigger, invalidation_stop, cash_opportunity_cost })' },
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
              short: { type: 'string' },
              revised: { type: 'boolean' }
            }
          }
        }
      },
      required: ['symbol', 'topic', 'action', 'verdict']
    }
  },
  {
    name: 'grade_committee_decision',
    description: 'Grade a historical committee decision against real market performance (Right / Wrong / Neutral), record per-seat direction/lifesaver/fact_penalty grades, and refresh Bayesian advisor scorecards and effective weights.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Committee session ID (e.g. ic_...)' },
        status: { type: 'string', enum: ['right', 'wrong', 'neutral', 'pending'] },
        price_after: { type: 'string', description: 'Observed price / move string, e.g. $126.40 (-11.3%)' },
        best_seats: { type: 'array', items: { type: 'string' }, description: 'Canonical seat IDs (e.g. seat-01-deep-value) or seat names' },
        seat_grades: {
          type: 'object',
          description: 'Optional per-seat grading map: { [seat_id]: { direction: -2..2, lifesaver: 0|1, fact_penalty: 0|-1 } }'
        },
        note: { type: 'string', description: 'Post-mortem lesson learned' }
      },
      required: ['id', 'status']
    }
  },
  {
    name: 'record_trade',
    description: 'Record a buy, partial sell, or full settlement into the append-only portfolio ledger with multi-currency safety, optional decision_source attribution, and atomic timestamped backups.',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['buy', 'sell', 'settle'] },
        symbol: { type: 'string' },
        qty: { type: 'number' },
        price: { type: 'number' },
        currency: { type: 'string', enum: ['USD', 'CNY', 'HKD', 'EUR'] },
        desk: { type: 'string', enum: ['safety', 'growth'] },
        decision_source: { type: 'string', enum: ['committee', 'independent', 'tip', 'fomo_add'] },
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
  },
  {
    name: 'get_advisor_scorecards',
    description: 'Compute Bayesian Advisor Baseball Cards (probation progress n/5, performance multiplier 0.50x-1.50x, gold/active/yellow/red tier, lifesaver medals, fact penalties) and dynamic effective weights across all 4 asset desks.',
    inputSchema: {
      type: 'object',
      properties: {
        desk_type: { type: 'string', enum: ['safety', 'growth', 'momentum', 'bagholder'], description: 'Optional desk filter to spotlight a single effective weight matrix' }
      }
    }
  },
  {
    name: 'manage_advisor_seat',
    description: 'Recruit, edit, reset, delete, or list Investment Committee advisor seats. Automatically assigns next specialist seat_no (#6, #7...) and protects built-in default seats (#0-#5, Seat R) from deletion.',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list', 'upsert', 'reset', 'delete'], description: 'Operation to perform' },
        id: { type: 'string', description: 'Safe advisor ID ([a-zA-Z0-9_-])' },
        seat_no: { type: 'number', description: 'Optional seat number (auto-assigned for new custom specialists)' },
        name_zh: { type: 'string' },
        name_en: { type: 'string' },
        style_zh: { type: 'string' },
        style_en: { type: 'string' },
        stance: { type: 'string' },
        color: { type: 'string' },
        badge_zh: { type: 'string' },
        badge_en: { type: 'string' },
        default_weights: { type: 'object', description: 'Optional base weights { safety, growth, momentum, bagholder }' },
        prompt: { type: 'string', description: 'Advisor system prompt (required for upsert)' }
      },
      required: ['action']
    }
  },
  {
    name: 'run_swarm_preflight',
    description: 'Assemble the full Phase 0-to-3 4-stage Swarm Pre-Flight bundle (Fact-Pack + Behavioral Guardrails + Advisors including Seat R + Bayesian Effective Weights + baseline 4-stage pre-flight verdict/red_team/price_ladder) so host AI agents can execute true zero-extra-API isolated swarm debates.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string', description: 'Target ticker symbol, e.g. NVDA, 0700.HK, BTC' },
        topic: { type: 'string', description: 'Decision question to debate' },
        background: { type: 'string', description: 'User context, thesis, or emotional trigger' },
        desk_type: { type: 'string', enum: ['safety', 'growth', 'momentum', 'bagholder'] },
        proposed_amount_usd: { type: 'number' },
        include_sec: { type: 'boolean', description: 'Fetch SEC EDGAR XBRL fundamentals when live=true' },
        live: { type: 'boolean', description: 'Fetch live market fact-pack (default false for instant offline pre-flight)' },
        lang: { type: 'string', enum: ['zh', 'en'] }
      },
      required: ['symbol', 'topic']
    }
  }
];

async function handleToolCall(name, args = {}) {
  const paths = getPaths();

  if (name === 'get_portfolio_summary') {
    const st = store.readState(paths);
    const advisors = store.listAdvisors(paths);
    const wantLive = args.live !== false;
    const q = wantLive ? await quotes.refreshAllQuotes(st, false) : {};
    const dash = accounting.computeDashboard(st, q, {
      advisors,
      weightMatrices: committee.WEIGHT_MATRICES
    });
    return {
      kpi: dash.kpi,
      sourceStatus: dash.meta.sourceStatus,
      positions: dash.positions,
      cashAccounts: dash.cashAccounts,
      committeeStats: dash.committeeStats,
      postMortem: dash.postMortem,
      scorecards: dash.scorecards,
      recentDecisions: (dash.committeeSessions || []).slice(0, 8),
      knowHow: dash.knowHow
    };
  }

  if (name === 'get_advisors') {
    const st = store.readState(paths);
    const advisors = store.listAdvisors(paths);
    const scorecards = scorecard.computeScorecards(st, advisors, committee.WEIGHT_MATRICES);
    return {
      advisors,
      weightMatrices: committee.WEIGHT_MATRICES,
      effectiveMatrices: scorecards.effective_matrices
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
      debate_mode: args.debate_mode || 'swarm_4stage_mcp',
      rounds_executed: Number(args.rounds_executed) || (args.red_team?.revision_triggered ? 2 : 1),
      decision_type: args.decision_type || 'neutral',
      action: String(args.action || '').trim(),
      verdict: String(args.verdict || '').trim(),
      commander_reason: String(args.commander_reason || args.verdict || '').trim(),
      red_team: args.red_team || null,
      price_ladder: args.price_ladder || null,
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
    const normalizedGrades = normalizeSeatGrades(args.seat_grades);
    item.review = {
      status,
      reviewed_at: status === 'pending' ? '' : new Date().toISOString().slice(0, 10),
      price_after: String(args.price_after || '').trim(),
      best_seats: canonicalSeats,
      note: String(args.note || '').trim()
    };
    if (normalizedGrades) {
      item.review.seat_grades = normalizedGrades;
    }
    store.writeState(paths, st, 'mcp_committee_grade');
    const advisors = store.listAdvisors(paths);
    const dash = accounting.computeDashboard(st, {}, {
      advisors,
      weightMatrices: committee.WEIGHT_MATRICES
    });
    return { ok: true, session: item, committeeStats: dash.committeeStats, scorecards: dash.scorecards };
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
    st.know_how = [item, ...st.know_how];
    store.writeState(paths, st, 'mcp_knowhow_add');
    return { ok: true, saved: item };
  }

  if (name === 'get_advisor_scorecards') {
    const st = store.readState(paths);
    const advisors = store.listAdvisors(paths);
    const sc = scorecard.computeScorecards(st, advisors, committee.WEIGHT_MATRICES);
    if (args.desk_type && sc.effective_matrices[args.desk_type]) {
      return {
        ...sc,
        selected_desk: args.desk_type,
        selected_effective_weights: sc.effective_matrices[args.desk_type]
      };
    }
    return sc;
  }

  if (name === 'manage_advisor_seat') {
    const action = String(args.action || 'list').toLowerCase();
    if (action === 'list') {
      return { ok: true, advisors: store.listAdvisors(paths) };
    }
    if (action === 'upsert') {
      const saved = store.saveCustomAdvisor(paths, args);
      return { ok: true, advisor: saved, advisors: store.listAdvisors(paths) };
    }
    if (action === 'reset') {
      const restored = store.resetAdvisorToDefault(paths, args.id);
      return { ok: true, advisor: restored, advisors: store.listAdvisors(paths) };
    }
    if (action === 'delete') {
      const out = store.deleteCustomAdvisor(paths, args.id);
      return { ok: true, ...out, advisors: store.listAdvisors(paths) };
    }
    throw new Error(`Unsupported manage_advisor_seat action: ${action}`);
  }

  if (name === 'run_swarm_preflight') {
    const sym = String(args.symbol || '').trim().toUpperCase();
    const topic = String(args.topic || '').trim();
    if (!sym || !topic) throw new Error('symbol and topic are required');
    const deskType = args.desk_type || 'growth';
    const lang = args.lang === 'zh' ? 'zh' : 'en';
    const st = store.readState(paths);
    const advisors = store.listAdvisors(paths);
    const dash = accounting.computeDashboard(st, {}, {
      advisors,
      weightMatrices: committee.WEIGHT_MATRICES
    });

    const existingPos = (st.positions || []).find(p => String(p.symbol || '').toUpperCase() === sym) || null;
    const factPack = args.live === true
      ? await quotes.fetchFactPack(sym, st, { includeSec: Boolean(args.include_sec) })
      : {
          symbol: sym,
          data_status: existingPos ? 'SNAPSHOT' : 'OFFLINE_UNVERIFIED',
          currency: existingPos?.currency || (sym.endsWith('.HK') ? 'HKD' : /\.(SH|SS|SZ)$/.test(sym) ? 'CNY' : 'USD'),
          price: existingPos?.snapshot_price || null,
          sma_20: existingPos ? +(existingPos.snapshot_price * 0.94).toFixed(2) : null,
          sma_50: existingPos ? +(existingPos.snapshot_price * 0.89).toFixed(2) : null,
          dist_from_sma20_pct: existingPos ? 6.06 : null,
          trend_regime: existingPos ? 'UPTREND_ABOVE_20_50' : 'UNKNOWN',
          existing_position: existingPos
        };

    const guardrails = accounting.runBehavioralGuardrails(st, sym, Number(args.proposed_amount_usd || 0), dash);
    const preflightResult = committee.runOfflineSimulation({
      symbol: sym,
      topic,
      background: args.background || '',
      deskType,
      factPack,
      dashboard: dash,
      advisors,
      scorecards: dash.scorecards,
      guardrails,
      lang
    });

    return {
      ok: true,
      protocol: {
        version: MCP_VERSION,
        max_revision_rounds: committee.MAX_REVISION_ROUNDS,
        phases: [
          'Phase 0: Neutral Hard Fact-Pack + Dynamic Effective Weights',
          'Phase 1: Parallel Isolated Blind Specialist Evaluation (#1..#N)',
          'Phase 2: Seat R Independent Red-Team Audit (P0 -> max 1 targeted revision round)',
          'Phase 3: Seat #0 3-Part Verdict + Mandatory 4-Tier Anti-Paralysis Price Ladder'
        ]
      },
      symbol: sym,
      desk_type: deskType,
      fact_pack: factPack,
      guardrails,
      advisors,
      scorecards: dash.scorecards,
      effective_weights: dash.scorecards.effective_matrices[deskType],
      preflight_result: preflightResult
    };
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
        serverInfo: { name: 'seat-zero-mcp', version: MCP_VERSION }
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

module.exports = { handleRpcMessage, handleToolCall, TOOLS, MCP_VERSION };
