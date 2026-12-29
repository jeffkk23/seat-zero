/* Seat Zero Frontend v1.1.0 — supports both live local Node server and zero-install static GitHub Pages Demo */
(function () {
  'use strict';

  const I18N = {
    zh: {
      nav_group_portfolio: '资产与仓位',
      nav_group_committee: '投委会与追责',
      nav_overview: '总览驾驶舱',
      nav_positions: '全部持仓',
      nav_ammo: '弹药与出入金',
      nav_debates: '投资讨论与追责',
      nav_advisors: '顾问驾驶舱',
      nav_knowhow: '个人 Know-How',
      nav_ledger: '账本与 MCP 接入',
      btn_refresh: '刷新实时行情',
      btn_trade: '+ 记录交易',
      btn_import_csv: '导入 CSV',
      btn_convene: '+ 发起投委会辩论',
      btn_convene_now: '+ 立即开一场投委会',
      btn_edit_prompts: '自定义顾问提示词',
      btn_view_all: '查看全部 →',
      btn_all_pos: '管理全部持仓 →',
      btn_cashflow: '+ 记录出入金',
      btn_add_kh: '+ 新增心法',
      btn_copy: '复制配置',
      btn_export: '导出账本 (CSV / XLSX)',
      btn_cancel: '取消',
      btn_save: '保存',
      btn_run_save: '运行辩论并自动入账',
      btn_save_grade: '保存复盘打分',
      btn_reset_default: '还原公版默认',
      btn_save_prompt: '保存为私有提示词',
      btn_gen_seat0: '生成并保存 0 号总指挥',
      btn_save_trade: '记录交易',
      btn_csv_tpl: '下载标准 CSV 模板',
      btn_import_now: '立即导入持仓',
      ov_total_lbl: '总流动操盘资产',
      ov_gain_lbl: '剥离出入金 · 真实累计收益',
      ov_risk_ratio: '当前已建仓位',
      ov_instant_ammo: '随时可用活子弹',
      ov_instant_sub: '券商 / 交易所内',
      ov_bank_ammo: '银行与货基后备',
      ov_bank_sub: '稳健流动性储备',
      ov_living: '生活备用金',
      ov_living_sub: '隔离不动 · 保心态',
      ov_ic_title: '0 号总指挥 · 实盘追责胜率',
      ov_top_pos: '核心持仓一览',
      stat_total_debates: '历史决策次数',
      stat_winrate: '验真胜率',
      stat_pending: '待事后复盘',
      stat_best_seat: '目前最准顾问',
      debates_list_title: '投委会决策与事后追责台账',
      debates_list_hint: '自动追踪每次决策后的最新行情涨跌与到期复盘节点，点击任意行展开详情并打分。',
      matrix_title: '动态分权矩阵（绝不和稀泥取平均，按标的物种分配否决权）',
      mx_species: '标的物种 / 决策场景',
      mx_veto: '零否决权护栏',
      flt_all: '全部',
      flt_safety: '安全垫核心',
      flt_growth: '成长/波段',
      flt_red: '深套待复盘',
      ammo_accounts: '现金与弹药分层账户',
      cf_title: '外部出入金记录（净值归因剥离）',
      cf_desc: '单独记录外部转入与提取本金并锁定入账汇率，确保新转入资金或汇率波动不会扭曲真实收益。',
      kh_title: '个人 Know-How 进化库',
      kh_desc: '让每一次实盘感悟从「刚冒头 → 实战有效 → 核心肌肉记忆」持续沉淀，并自动联动 MCP 行为体检。',
      mcp_title: '$0 额外 API 成本 · 直连 Claude Code / Cursor / Codex（9 个闭环工具）',
      mcp_desc: '将 SEAT_ZERO_DATA_DIR 指向你的私有目录（永不提交 Git）。AI 助手直接拉行情、查 SEC 财报、跑行为红灯体检并自动落盘追责。',
      export_title: '原子防错备份与导出',
      tx_title: '只增不改交易流水',
      th_symbol: '标的',
      th_platform: '平台',
      th_desk: '定位',
      th_qty: '数量',
      th_avg: '均价',
      th_price: '现价',
      th_value: '市值',
      th_weight: '占比',
      th_pnl: '未实现盈亏',
      th_rule: '退出 / 复盘提醒',
      th_actions: '操作',
      th_account: '账户',
      th_tier: '资金层级',
      th_balance: '原币余额',
      th_converted: '折算金额',
      th_date: '日期',
      th_type: '类型',
      th_amount: '金额',
      th_note: '备注',
      th_backup: '快照文件',
      th_size: '大小',
      th_action: '方向',
      th_realized: '已实现盈亏',
      disclaimer: 'Seat Zero 为开源个人投资决策治理框架（MIT 协议）。不构成任何投资建议，永不接入自动下单 API——最终交易决策权与责任永远属于你本人。',
      page_titles: {
        overview: ['总览驾驶舱', '全盘流动资产、仓位结构、剥离出入金后的真实收益与投委会胜率总览'],
        debates: ['投资讨论与追责', '自动追踪决策后真实行情涨跌幅，到期亮灯提醒给总指挥与各位顾问打分验真'],
        advisors: ['顾问驾驶舱（1 总指挥 + 5 互斥席位）', '开箱内置 5 派公版提示词，全部支持在线改写成你的私密顾问并物理隔离存储'],
        positions: ['全部持仓明细', '支持 CSV 一键导入、多币种精确核算、退出规则管理与深套红灯预警'],
        ammo: ['弹药与出入金', '三层流动性管理与锁定汇率的本金出入金剥离'],
        knowhow: ['个人 Know-How 进化库', '沉淀自己的实战心法与踩坑教训，自动接入 MCP 行为防坑体检'],
        ledger: ['账本与 MCP 接入', '零依赖 CSV/Excel 导出、原子备份与 Claude Code / Cursor 9 工具零 API 费接入']
      },
      md_debate_title: '发起 Seat Zero AI 投委会辩论',
      md_review_title: '填写事后复盘打分（真实市场验真）',
      md_wiz_title: '3 分钟定制你的 0 号总指挥（未来的自己）',
      md_wiz_hint: '诚实回答 4 个问题，自动生成专治你个人心魔的 Seat #0 提示词，只存在你的本机私有目录。',
      md_trade_title: '记录交易 / 平仓结算',
      md_cf_title: '记录外部出入金（锁定汇率、不扭曲收益）',
      md_kh_title: '新增 / 编辑个人 Know-How 心法',
      md_csv_title: 'CSV 一键导入持仓（兼容盈透 / 嘉信 / 通用券商导出）',
      md_csv_hint: '上传或粘贴至少包含 Symbol/代码 和 Qty/数量 的 CSV（可选均价、现价、币种、券商、定位），支持美股/港股(.HK)/A股(.SS/.SZ)/加密资产。',
      md_rule_title: '编辑持仓退出与复盘规则',
      lbl_symbol: '标的代码',
      lbl_species: '标的物种（决定动态分权权重）',
      lbl_topic: '本次决策议题',
      lbl_emotion: '真实背景与当下情绪（供 0 号总指挥做心理防坑体检）',
      lbl_llm_opt: '可选：接入真实大模型（Ollama / LM Studio / OpenAI / DeepSeek，不填则运行规则行为预检）',
      lbl_isolated_mode: '真·两阶段隔离辩论（5 席互不可见独立发言 → 0 号总指挥终裁）',
      lbl_include_sec: '自动附带 SEC EDGAR XBRL 真实自由现金流（美股）',
      lbl_outcome: '事后验真结果',
      lbl_price_after: '观察期后价格 / 涨跌幅',
      lbl_best_seats: '复盘认定：本次哪些顾问说得最准？',
      lbl_lesson: '事后复盘教训（用于微调后续权重）',
      lbl_prompt_md: '系统提示词（Markdown — 仅存在本机私有目录，绝不污染开源默认模板）',
      lbl_cash_acc: '关联现金账户（可选）',
      lbl_csv_file: '选择本地 CSV 文件',
      lbl_csv_mode: '导入方式',
      lbl_csv_paste: '或直接粘贴 CSV 文本',
      lbl_alert_status: '风控灯状态',
      lbl_take_profit: '止盈 / 减仓纪律',
      lbl_review_due: '下次复盘日期',
      wiz_q1: '1. 你的资金安全垫与这个投资账户的定位',
      wiz_q2: '2. 你投资中最容易反复踩坑的 2 个心魔/老毛病',
      wiz_q3: '3. 主业精力与睡眠红线（仓位过重的底线）',
      wiz_q4: '4. 上头时的自醒暗号（未来的你想对今天的自己喊哪句话）'
    },
    en: {
      nav_group_portfolio: 'Portfolio & Capital',
      nav_group_committee: 'Committee & Audit',
      nav_overview: 'Overview',
      nav_positions: 'Positions',
      nav_ammo: 'Cash & Flows',
      nav_debates: 'Decisions & Grading',
      nav_advisors: 'Advisor Cockpit',
      nav_knowhow: 'Know-How',
      nav_ledger: 'Ledger & MCP',
      btn_refresh: 'Refresh Live Quotes',
      btn_trade: '+ Trade',
      btn_import_csv: 'Import CSV',
      btn_convene: '+ Convene Committee',
      btn_convene_now: '+ Run Committee Debate',
      btn_edit_prompts: 'Customize Prompts',
      btn_view_all: 'View All →',
      btn_all_pos: 'Manage All →',
      btn_cashflow: '+ Deposit / Withdraw',
      btn_add_kh: '+ Add Principle',
      btn_copy: 'Copy Config',
      btn_export: 'Export Ledger (CSV / XLSX)',
      btn_cancel: 'Cancel',
      btn_save: 'Save',
      btn_run_save: 'Run Debate & Log Decision',
      btn_save_grade: 'Save Grade',
      btn_reset_default: 'Reset to Public Default',
      btn_save_prompt: 'Save Private Prompt',
      btn_gen_seat0: 'Generate & Save Seat #0',
      btn_save_trade: 'Save Trade',
      btn_csv_tpl: 'Download Sample CSV',
      btn_import_now: 'Import Positions',
      ov_total_lbl: 'Total Liquid Assets',
      ov_gain_lbl: 'Cash-Flow-Adjusted Gain',
      ov_risk_ratio: 'Invested Risk Ratio',
      ov_instant_ammo: 'Instant Brokerage Ammo',
      ov_instant_sub: 'Ready to deploy',
      ov_bank_ammo: 'Bank & T-Bill Reserve',
      ov_bank_sub: 'Secondary liquidity',
      ov_living: 'Living Reserve',
      ov_living_sub: 'Ring-fenced emergency cash',
      ov_ic_title: 'Seat #0 Market Accountability',
      ov_top_pos: 'Top Active Positions',
      stat_total_debates: 'Total Sessions',
      stat_winrate: 'Graded Win Rate',
      stat_pending: 'Pending Review',
      stat_best_seat: 'Most Accurate Seat',
      debates_list_title: 'Committee Decision Audit Trail',
      debates_list_hint: 'Automatically tracks live price moves since every call and highlights due reviews. Click any row to grade.',
      matrix_title: 'Dynamic Authority Weighting Matrix (Never Average Conflicting Styles)',
      mx_species: 'Asset Species / Scenario',
      mx_veto: 'Zero-Veto Guardrail',
      flt_all: 'All',
      flt_safety: 'Safety Core',
      flt_growth: 'Growth / Tactical',
      flt_red: 'Deep Drawdown',
      ammo_accounts: 'Cash & Dry Powder Accounts',
      cf_title: 'External Cash Flows (FX-Locked Separation)',
      cf_desc: 'Deposits and withdrawals lock entry FX so adding savings or currency swings never distort investment return.',
      kh_title: 'Personal Know-How Compounding Library',
      kh_desc: 'Graduate battle-tested lessons from Seed → Validated → Core Muscle Memory, automatically wired into MCP guardrails.',
      mcp_title: '$0 Extra API Cost · Connect Claude Code / Cursor / Codex (9 MCP Tools)',
      mcp_desc: 'Point SEAT_ZERO_DATA_DIR to your private folder (never committed to Git). Your coding agent fetches live quotes, SEC Real FCF, behavioral guardrails, and logs verdicts directly.',
      export_title: 'Atomic Backups & Export',
      tx_title: 'Append-Only Trade Ledger',
      th_symbol: 'Symbol',
      th_platform: 'Platform',
      th_desk: 'Desk',
      th_qty: 'Qty',
      th_avg: 'Avg Cost',
      th_price: 'Price',
      th_value: 'Value',
      th_weight: 'Weight',
      th_pnl: 'Unrealized PnL',
      th_rule: 'Exit / Review Rule',
      th_actions: 'Actions',
      th_account: 'Account',
      th_tier: 'Liquidity Tier',
      th_balance: 'Native Balance',
      th_converted: 'Converted',
      th_date: 'Date',
      th_type: 'Type',
      th_amount: 'Amount',
      th_note: 'Note',
      th_backup: 'Snapshot File',
      th_size: 'Size',
      th_action: 'Action',
      th_realized: 'Realized PnL',
      disclaimer: 'Seat Zero is an open-source personal decision-governance framework (MIT). Not financial advice. Never connects to automated order execution.',
      page_titles: {
        overview: ['Overview', 'Portfolio net worth, dry powder tiers, FX-locked return, and market-graded committee accuracy.'],
        debates: ['Decisions & Grading', 'Live price tracking since every committee verdict with due-date review reminders.'],
        advisors: ['Advisor Cockpit (Seat #0 + 5 Opposing Seats)', 'Includes 5 distilled public archetypes — edit any prompt privately in one click.'],
        positions: ['All Positions', 'CSV portfolio import, multi-currency tracking, exit rules, and deep drawdown alerts.'],
        ammo: ['Cash & Flows', 'Three-tier liquidity management with strict FX-locked deposit/withdrawal separation.'],
        knowhow: ['Personal Know-How', 'Compound your own hard-won market principles and feed them into behavioral guardrails.'],
        ledger: ['Ledger & MCP Integration', 'Zero-dependency CSV/Excel export, atomic backups, and 9-tool $0-API-cost MCP setup.']
      },
      md_debate_title: 'Convene Seat Zero Investment Committee',
      md_review_title: 'Grade Historical Decision (Market Accountability)',
      md_wiz_title: 'Customize Your Seat #0 (Future Self Generator)',
      md_wiz_hint: 'Answer 4 honest questions to build a personalized Seat #0 Commander prompt stored strictly locally.',
      md_trade_title: 'Record Trade / Clean Settlement',
      md_cf_title: 'Record External Cash Flow',
      md_kh_title: 'Add / Edit Personal Know-How Principle',
      md_csv_title: 'Import Positions via CSV (IBKR / Schwab / Generic)',
      md_csv_hint: 'Upload or paste CSV rows containing at least Symbol and Qty (optional: AvgCost, Price, Currency, Platform, Desk, ExitRule).',
      md_rule_title: 'Edit Position Exit & Review Rules',
      lbl_symbol: 'Ticker Symbol',
      lbl_species: 'Asset Species (Sets Dynamic Authority Weights)',
      lbl_topic: 'Decision Question',
      lbl_emotion: 'Honest Context & Emotional Trigger (for Seat #0 Pre-Flight Check)',
      lbl_llm_opt: 'Optional: Connect Live OpenAI-Compatible Endpoint (leave blank for deterministic behavioral pre-flight)',
      lbl_isolated_mode: 'True 2-Stage Isolated Debate (5 blind seats → Seat #0 synthesis)',
      lbl_include_sec: 'Attach SEC EDGAR XBRL Real FCF (US equities)',
      lbl_outcome: 'Grading Result',
      lbl_price_after: 'Price / Move After Window',
      lbl_best_seats: 'Which Advisors Were Most Accurate?',
      lbl_lesson: 'Post-Mortem Lesson',
      lbl_prompt_md: 'System Prompt (Markdown — saved locally in private overlay, never mutates Git defaults)',
      lbl_cash_acc: 'Linked Cash Account (optional)',
      lbl_csv_file: 'Choose CSV File',
      lbl_csv_mode: 'Import Mode',
      lbl_csv_paste: 'Or Paste CSV Rows Directly',
      lbl_alert_status: 'Alert Status',
      lbl_take_profit: 'Take Profit / Trim Rule',
      lbl_review_due: 'Next Review Date',
      wiz_q1: '1. Your Financial Cushion & Role of This Portfolio',
      wiz_q2: '2. Your Top 2 Behavioral Weaknesses in Investing',
      wiz_q3: '3. Career / Life Focus Boundary (Sleep Test)',
      wiz_q4: '4. Your Wake-Up Catchphrase (What Future You Says When Emotional)'
    }
  };

  const SEAT_ZH_EXCERPT = {
    'seat-01-deep-value': '防守优先、安全边际与财报排雷。拆解真实自由现金流（扣减 SBC）与资产负债表底线，拒绝为打满预期的故事买单。',
    'seat-02-macro-cycle': '宏观流动性与市场钟摆。跟踪 10 年美债、信用利差与情绪温度计，顺风放尺度、逆风保活子弹。',
    'seat-03-momentum-swing': '量价结构与趋势纪律。只做强势主升与紧致突破，严禁追远离 20 日均线的阳线，更不徒手接飞刀。',
    'seat-04-asymmetric-odds': '博弈赔率与预期差。专查筹码结构、解禁与内部人 Form 4 减持，只在非共识、赔率向上倾斜时出手。',
    'seat-05-tech-compounder': '长期商业本质与护城河。问清未来 5 年竞争优势是否在变宽，只把核心重仓留给跌 30% 也拿得住的超级复利机器。'
  };

  const urlLang = new URLSearchParams(location.search).get('lang');
  const initialLang = (urlLang === 'en' || urlLang === 'zh')
    ? urlLang
    : (/^zh\b/i.test(navigator.language || '') ? 'zh' : 'en');

  let state = {
    lang: initialLang,
    cur: 'USD',
    page: 'overview',
    posFilter: 'all',
    expandedDebates: new Set(),
    dashboard: null
  };

  const isStaticDemo = Boolean(window.SEAT_ZERO_STATIC_DEMO && window.SEAT_ZERO_DEMO_BUNDLE);
  let staticStore = null;

  function initStaticStore() {
    if (!isStaticDemo) return;
    const bundle = window.SEAT_ZERO_DEMO_BUNDLE;
    staticStore = {
      presetId: 'fomo_engineer',
      raw: JSON.parse(JSON.stringify(bundle.presets.fomo_engineer)),
      advisors: JSON.parse(JSON.stringify(bundle.advisors)),
      defaultAdvisors: JSON.parse(JSON.stringify(bundle.advisors)),
      weightMatrices: bundle.weightMatrices
    };
  }

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || (I18N.en[key] || key);
  }

  function pickLang(obj, baseField) {
    if (!obj) return '';
    if (state.lang === 'zh' && obj[`${baseField}_zh`]) return obj[`${baseField}_zh`];
    if (state.lang === 'en' && obj[`${baseField}_en`]) return obj[`${baseField}_en`];
    return obj[baseField] || obj[`${baseField}_zh`] || obj[`${baseField}_en`] || '';
  }

  function seatNameById(seatIdOrName) {
    const advisors = state.dashboard?.advisors || [];
    const found = advisors.find(a => a.id === seatIdOrName || a.name_en === seatIdOrName || a.name_zh === seatIdOrName);
    if (found) return state.lang === 'zh' ? found.name_zh : found.name_en;
    return seatIdOrName || '';
  }

  function esc(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtMoney(usd, cny, showSign = false) {
    const val = state.cur === 'CNY'
      ? (typeof cny === 'number' ? cny : (usd * (state.dashboard?.meta?.fx?.USD_CNY || 7.18)))
      : usd;
    const sym = state.cur === 'CNY' ? '¥' : '$';
    const sign = val > 0 && showSign ? '+' : (val < 0 ? '-' : '');
    return `${sign}${sym}${Math.abs(Math.round(val)).toLocaleString('en-US')}`;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), 3600);
  }

  function convertCurLocal(amt, fromCur, toCur, fx) {
    const v = Number(amt) || 0;
    const f = (fromCur || 'USD').toUpperCase();
    const to = (toCur || 'USD').toUpperCase();
    if (f === to) return v;
    const usd = f === 'USD' ? v : f === 'CNY' ? v / fx.USD_CNY : f === 'HKD' ? v / fx.USD_HKD : f === 'EUR' ? v * fx.EUR_USD : v;
    return to === 'USD' ? usd : to === 'CNY' ? usd * fx.USD_CNY : to === 'HKD' ? usd * fx.USD_HKD : to === 'EUR' ? usd / fx.EUR_USD : usd;
  }

  function parseEntryPriceLocal(rawPrice, fallbackNum) {
    if (typeof fallbackNum === 'number' && Number.isFinite(fallbackNum) && fallbackNum > 0) return fallbackNum;
    const m = String(rawPrice || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : null;
  }

  // Client-side dashboard computation for zero-install static GitHub Pages Demo (aligned with lib/accounting.js)
  function computeStaticDashboard() {
    const raw = staticStore.raw;
    const fx = raw.fx_reference || { USD_CNY: 7.18, USD_HKD: 7.78, HKD_CNY: 0.922, EUR_USD: 1.05 };
    const toUsd = (amt, cur) => convertCurLocal(amt, cur, 'USD', fx);

    let totalCashUsd = 0, instantAmmoUsd = 0, bankAmmoUsd = 0, livingReserveUsd = 0;
    const cashAccounts = raw.cash_accounts.map(c => {
      const usd = Math.round(toUsd(c.amount, c.currency) * 100) / 100;
      totalCashUsd += usd;
      if (c.liquidity_tier === 'instant_ammo') instantAmmoUsd += usd;
      else if (c.liquidity_tier === 'living_reserve') livingReserveUsd += usd;
      else bankAmmoUsd += usd;
      return { ...c, usd, cny: Math.round(usd * fx.USD_CNY * 100) / 100 };
    });

    let totalRiskUsd = 0, safetyUsd = 0, growthUsd = 0, totalPnlUsd = 0, redCount = 0;
    const posBySym = new Map();
    const positions = raw.positions.filter(p => p.qty > 1e-8).map(p => {
      const curPx = p.snapshot_price || p.avg_cost;
      const valOrig = Math.round(p.qty * curPx * 100) / 100;
      const pnlOrig = Math.round((curPx - p.avg_cost) * p.qty * 100) / 100;
      const pnlPct = p.avg_cost > 0 ? Math.round(((curPx - p.avg_cost) / p.avg_cost) * 10000) / 100 : 0;
      const valUsd = Math.round(toUsd(valOrig, p.currency) * 100) / 100;
      const pnlUsd = Math.round(toUsd(pnlOrig, p.currency) * 100) / 100;
      totalRiskUsd += valUsd;
      totalPnlUsd += pnlUsd;
      if (p.desk === 'safety') safetyUsd += valUsd; else growthUsd += valUsd;
      const isRed = p.alert_status === 'red' || pnlPct <= -35;
      if (isRed) redCount++;
      const row = {
        ...p,
        currentPrice: curPx,
        currentValOrig: valOrig,
        currentValUsd: valUsd,
        currentValCny: Math.round(valUsd * fx.USD_CNY * 100) / 100,
        pnlOrig,
        pnlUsd,
        pnlCny: Math.round(pnlUsd * fx.USD_CNY * 100) / 100,
        pnlPct,
        isLive: false,
        quoteSource: 'DEMO',
        isRed
      };
      posBySym.set(row.symbol.toUpperCase(), row);
      return row;
    });

    const totalAllUsd = Math.round((totalCashUsd + totalRiskUsd) * 100) / 100;
    const investableUsd = Math.round((totalAllUsd - livingReserveUsd) * 100) / 100;
    positions.forEach(p => { p.weightPct = totalAllUsd > 0 ? Math.round((p.currentValUsd / totalAllUsd) * 10000) / 100 : 0; });
    positions.sort((a, b) => b.currentValUsd - a.currentValUsd);

    const flows = raw.cash_flows || [];
    const netDepositedUsd = flows.reduce((a, cf) => {
      const locked = typeof cf.amount_usd === 'number' ? cf.amount_usd : toUsd(cf.amount, cf.currency);
      return a + (cf.type === 'withdraw' ? -locked : locked);
    }, 0);
    const hasInitial = flows.some(cf => cf.is_initial === true || /init|start|baseline/i.test(`${cf.id || ''} ${cf.note || ''}`));
    const totalInvestmentGainUsd = (hasInitial && netDepositedUsd > 0)
      ? Math.round((totalAllUsd - netDepositedUsd) * 100) / 100
      : Math.round(totalPnlUsd * 100) / 100;
    const totalInvestmentGainPct = (hasInitial && netDepositedUsd > 0)
      ? Math.round((totalInvestmentGainUsd / netDepositedUsd) * 10000) / 100
      : 0;

    const nowMs = Date.now();
    const sessions = (raw.committee_sessions || []).map(s => {
      const sym = String(s.symbol || '').toUpperCase();
      const entry = parseEntryPriceLocal(s.price_at_decision, s.entry_price_num);
      const pos = posBySym.get(sym);
      const curPx = pos ? pos.currentPrice : null;
      const movePct = (entry && curPx) ? Math.round(((curPx - entry) / entry) * 10000) / 100 : null;
      const targetMs = s.review_target_date ? Date.parse(s.review_target_date + 'T00:00:00Z') : (nowMs + 30 * 86400000);
      const daysToReview = Math.ceil((targetMs - nowMs) / 86400000);
      const isDue = (s.review?.status || 'pending') === 'pending' && daysToReview <= 0;
      return {
        ...s,
        live_tracking: {
          entry_price_num: entry,
          currency: s.entry_currency || 'USD',
          current_price: curPx,
          move_pct: movePct,
          days_to_review: daysToReview,
          is_due: isDue
        }
      };
    });

    let right = 0, wrong = 0, neutral = 0, pending = 0, dueCount = 0;
    const wins = {};
    sessions.forEach(s => {
      const st = s.review?.status || 'pending';
      if (st === 'right') right++; else if (st === 'wrong') wrong++; else if (st === 'neutral') neutral++; else pending++;
      if (st === 'pending' && s.live_tracking?.is_due) dueCount++;
      (s.review?.best_seats || []).forEach(b => { wins[b] = (wins[b] || 0) + 1; });
    });
    const leaderboard = Object.entries(wins).map(([seat_id, w]) => ({ seat_id, seat: seat_id, wins: w })).sort((a, b) => b.wins - a.wins);

    const hist = raw.daily_nav_history || [];
    const prev = hist.length >= 2 ? hist[hist.length - 2] : hist[0];
    const deltaVsPrevUsd = prev ? Math.round((totalAllUsd - prev.total_all_usd) * 100) / 100 : 0;
    const deltaVsPrevPct = prev && prev.total_all_usd > 0 ? Math.round((deltaVsPrevUsd / prev.total_all_usd) * 10000) / 100 : 0;

    return {
      meta: { preset_id: staticStore.presetId, profile: raw.profile, fx, sourceStatus: { crypto: 'demo', stocks: 'demo', fx: 'demo' } },
      kpi: {
        totalAllUsd, totalAllCny: totalAllUsd * fx.USD_CNY,
        investableUsd, investableCny: investableUsd * fx.USD_CNY,
        totalRiskUsd, totalRiskCny: totalRiskUsd * fx.USD_CNY,
        safetyUsd, safetyCny: safetyUsd * fx.USD_CNY,
        growthUsd, growthCny: growthUsd * fx.USD_CNY,
        totalCashUsd, totalCashCny: totalCashUsd * fx.USD_CNY,
        instantAmmoUsd, instantAmmoCny: instantAmmoUsd * fx.USD_CNY,
        bankAmmoUsd, bankAmmoCny: bankAmmoUsd * fx.USD_CNY,
        livingReserveUsd, livingReserveCny: livingReserveUsd * fx.USD_CNY,
        totalPnlUsd, totalPnlCny: totalPnlUsd * fx.USD_CNY,
        riskRatioInvestablePct: investableUsd > 0 ? Math.round((totalRiskUsd / investableUsd) * 10000) / 100 : 0,
        netDepositedUsd, totalInvestmentGainUsd, totalInvestmentGainCny: totalInvestmentGainUsd * fx.USD_CNY,
        totalInvestmentGainPct, deltaVsPrevUsd, deltaVsPrevCny: deltaVsPrevUsd * fx.USD_CNY, deltaVsPrevPct, redCount
      },
      positions,
      cashAccounts,
      cashFlows: flows,
      transactions: raw.transactions || [],
      knowHow: raw.know_how || [],
      committeeSessions: sessions,
      committeeStats: {
        total: sessions.length, graded: right + wrong + neutral, pending, dueCount, right, wrong, neutral,
        winRatePct: (right + wrong) > 0 ? Math.round((right / (right + wrong)) * 10000) / 100 : null,
        leaderboard
      },
      advisors: staticStore.advisors,
      weightMatrices: staticStore.weightMatrices,
      presets: Object.values(window.SEAT_ZERO_DEMO_BUNDLE.presets).map(p => ({
        id: p.preset_id, title_zh: p.profile.title_zh, title_en: p.profile.title_en
      })),
      backups: [],
      runtime: { demoMode: true, version: '1.1.0', dataDir: 'Browser Memory (Static Preview)', xlsxAvailable: false }
    };
  }

  async function api(url, method = 'GET', body = null) {
    if (isStaticDemo) return handleStaticApi(url, method, body);
    const res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function handleStaticApi(url, method, body) {
    const raw = staticStore.raw;
    const fx = raw.fx_reference || { USD_CNY: 7.18, USD_HKD: 7.78, HKD_CNY: 0.922, EUR_USD: 1.05 };
    if (url.startsWith('/api/dashboard')) return computeStaticDashboard();
    if (url === '/api/preset/load') {
      staticStore.presetId = body.preset_id;
      staticStore.raw = JSON.parse(JSON.stringify(window.SEAT_ZERO_DEMO_BUNDLE.presets[body.preset_id]));
      return { ok: true };
    }
    if (url === '/api/advisors' && method === 'POST') {
      const idx = staticStore.advisors.findIndex(a => a.id === body.id);
      const updated = { ...body, is_custom: true };
      if (idx >= 0) staticStore.advisors[idx] = updated; else staticStore.advisors.push(updated);
      return { ok: true, advisor: updated };
    }
    if (url === '/api/advisors/reset') {
      const def = staticStore.defaultAdvisors.find(a => a.id === body.id);
      const idx = staticStore.advisors.findIndex(a => a.id === body.id);
      if (def && idx >= 0) staticStore.advisors[idx] = JSON.parse(JSON.stringify(def));
      return { ok: true };
    }
    if (url === '/api/committee/run') {
      if (body.llm && body.llm.baseUrl) {
        throw new Error(state.lang === 'zh'
          ? '静态单文件预览页无法跨源代理本地/远程 LLM。请在终端运行 node server.js 启动本地服务，或直接通过 Claude Code / Cursor MCP 零费用接入。'
          : 'Static HTML preview cannot proxy live LLM APIs (browser CORS). Run `node server.js` locally to connect Ollama/OpenAI, or use MCP with Claude Code/Cursor at $0 extra cost.');
      }
      const sym = String(body.symbol || 'NVDA').toUpperCase();
      const isZh = body.lang === 'zh';
      const txt = `${body.topic || ''} ${body.background || ''}`.toLowerCase();
      const recentSell = (raw.transactions || []).some(tx => ['sell', 'settle'].includes(tx.action) && tx.symbol.toUpperCase() === sym);
      const pos = raw.positions.find(p => p.symbol.toUpperCase() === sym && p.qty > 0);
      const deepLoss = pos && pos.avg_cost > 0 && ((pos.snapshot_price - pos.avg_cost) / pos.avg_cost) <= -0.3;

      const fomo = recentSell || /fomo|卖飞|追高|chasing|missed|冲/.test(txt);
      const bag = deepLoss || /套|亏|腰斩|回本|bag|down|割/.test(txt) || body.desk_type === 'bagholder';
      const dType = bag ? 'sell' : (fomo ? 'no_buy' : 'buy');
      const m = staticStore.weightMatrices[body.desk_type || 'growth'] || staticStore.weightMatrices.growth;
      const inferredCur = pos?.currency || (sym.endsWith('.HK') ? 'HKD' : /\.(SH|SS|SZ)$/.test(sym) ? 'CNY' : 'USD');
      const pxNum = pos ? pos.snapshot_price : null;
      const pxStr = pxNum !== null ? `${inferredCur} ${pxNum}` : (isZh ? `离线演示 · 未连实盘 (${inferredCur})` : `Unverified (${inferredCur} · Offline Demo)`);

      // Genuine opposing specialist stances (never all identical!)
      const opinions = staticStore.advisors.filter(a => a.seat_no > 0).map(a => {
        const w = m.weights[a.seat_no] ?? 0;
        let stance = 'neutral';
        let shortEn = '';
        let shortZh = '';
        if (a.seat_no === 1) {
          stance = bag ? 'sell' : (body.desk_type === 'safety' && !fomo ? 'buy' : 'no_buy');
          shortEn = `[Weight ${w}%] Downside floor check: demand real FCF ex-SBC margin of safety at ${pxStr} (0% veto weight on growth).`;
          shortZh = `[权重 ${w}%] 估值与现金流守门：要求在 ${pxStr} 看到扣 SBC 真实自由现金流安全边际（成长股 0% 否决权，仅提示风险）。`;
        } else if (a.seat_no === 2) {
          stance = fomo ? 'no_buy' : 'neutral';
          shortEn = `[Weight ${w}%] Macro & liquidity pendulum: verify rates & crowding before deploying dry powder.`;
          shortZh = `[权重 ${w}%] 宏观与流动性钟摆：先核对利率与市场拥挤度，逆风期留足活子弹。`;
        } else if (a.seat_no === 3) {
          stance = bag ? 'sell' : (fomo ? 'no_buy' : 'buy');
          shortEn = `[Weight ${w}%] Tape & SMA discipline: never chase extended candles; pre-commit hard stop before entry.`;
          shortZh = `[权重 ${w}%] 量价均线纪律：绝不追远离均线的阳线，出手前必须写死破位止损。`;
        } else if (a.seat_no === 4) {
          stance = bag ? 'sell' : (fomo ? 'no_buy' : 'neutral');
          shortEn = `[Weight ${w}%] Variant perception: check insider Form 4 filings & consensus crowding before betting.`;
          shortZh = `[权重 ${w}%] 预期差与筹码：出手前核查 Form 4 减持与一致预期拥挤度。`;
        } else {
          stance = bag ? 'sell' : (fomo ? 'neutral' : 'buy');
          shortEn = `[Weight ${w}%] 5-year moat test: commit core capital only to widening moats you can hold through -30%.`;
          shortZh = `[权重 ${w}%] 长期商业本质：只把重仓留给跌 30% 也拿得住的宽护城河复利机器。`;
        }
        return {
          seat_no: a.seat_no,
          seat_id: a.id,
          role: isZh ? a.name_zh : a.name_en,
          weight: w,
          stance,
          short: shortEn,
          short_zh: shortZh
        };
      });

      const session = {
        id: 'ic_' + Date.now(),
        date: new Date().toISOString().slice(0, 10),
        symbol: sym,
        entry_price_num: pxNum,
        entry_currency: inferredCur,
        price_at_decision: pxStr,
        topic: body.topic,
        background: body.background || '',
        desk: body.desk_type || 'growth',
        debate_mode: 'behavioral_preflight',
        decision_type: dType,
        action: bag ? 'SELL · Empty-Hand Test' : fomo ? 'PASS · FOMO Blocked' : 'BUY · 2–3% Two-Way Door',
        action_zh: bag ? '果断结算 · 空仓测试' : fomo ? '不买 · 拦截 FOMO 追高' : '小仓试错 · 2%–3% 双向门',
        verdict: bag
          ? `[Pre-Flight Rule] Exit or halve ${sym}. Stop disguising sunk-cost fear as long-term conviction — if your account were 100% cash today, you wouldn't buy here.`
          : fomo
          ? `[Pre-Flight Rule] PASS on ${sym} (${pxStr}). Behavioral Flag #1 (Post-sale FOMO) fired. Set a 20-SMA alert and close the app.`
          : `[Pre-Flight Rule] Behavioral checks clean for a 2–3% starter tranche, though Value (#1) and Growth (#5) clash. Connect local MCP/Ollama for full 2-stage isolated AI debate.`,
        verdict_zh: bag
          ? `[规则预检] 建议清理或砍半 ${sym}。别拿“长线信仰”掩盖不敢认亏，如果今天手里全是现金你不会在这里买它。`
          : fomo
          ? `[规则预检] 今天不买 ${sym}（参考 ${pxStr}）。触发卖飞 FOMO 红灯，挂好 20 日均线提醒并关掉行情软件。`
          : `[规则预检] 行为体检通过，可下 2%–3% 双向门底仓（1 号保守派与 5 号成长派有明显分歧）。连接本地 MCP/Ollama 可跑完整两阶段真 AI 隔离辩论。`,
        commander_reason: `Dynamic weighting active: ${m.veto_note_en}`,
        commander_reason_zh: `动态分权生效：${m.veto_note_zh}`,
        review_target_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        opinions,
        review: { status: 'pending', reviewed_at: '', price_after: '', best_seats: [], note: '' }
      };
      raw.committee_sessions = [session, ...(raw.committee_sessions || [])];
      return { ok: true, session };
    }
    if (url === '/api/committee/review') {
      const item = (raw.committee_sessions || []).find(s => s.id === body.id);
      if (item) {
        item.review = {
          status: body.status,
          reviewed_at: body.status === 'pending' ? '' : new Date().toISOString().slice(0, 10),
          price_after: body.price_after || '',
          best_seats: body.best_seats || [],
          note: body.note || ''
        };
      }
      return { ok: true };
    }
    if (url === '/api/trade') {
      const sym = String(body.symbol || 'NEW').toUpperCase();
      const qty = Number(body.qty), px = Number(body.price);
      const tradeCur = (body.currency || 'USD').toUpperCase();
      if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(px) || px < 0) throw new Error('Invalid quantity or price');
      let p = raw.positions.find(x => x.symbol.toUpperCase() === sym && x.qty > 0);
      let realized = 0;
      let executedQty = qty;
      if (body.action === 'buy') {
        if (body.cashAccountId) {
          const acc = raw.cash_accounts.find(c => c.id === body.cashAccountId);
          if (acc) {
            const need = convertCurLocal(qty * px, tradeCur, acc.currency, fx);
            if (acc.amount + 1e-6 < need) {
              throw new Error(`Insufficient cash in ${acc.name}: need ${acc.currency} ${Math.round(need * 100) / 100}, available ${acc.currency} ${Math.round(acc.amount * 100) / 100}`);
            }
            acc.amount = Math.round((acc.amount - need) * 100) / 100;
          }
        }
        if (p) {
          const pxPos = convertCurLocal(px, tradeCur, p.currency, fx);
          const nq = +(p.qty + qty).toFixed(8);
          p.avg_cost = +(((p.qty * p.avg_cost) + (qty * pxPos)) / nq).toFixed(4);
          p.qty = nq;
          p.snapshot_price = pxPos;
        } else {
          p = {
            id: 'pos_' + Date.now(), platform: 'Demo Broker', asset_class: 'us_stock',
            symbol: sym, quote_symbol: sym, name: sym, desk: body.desk || 'growth',
            qty, currency: tradeCur, avg_cost: px, snapshot_price: px,
            stop_loss: 'User entry', alert_status: 'healthy'
          };
          raw.positions.push(p);
        }
      } else {
        if (!p) throw new Error('Target position not found');
        if (body.action === 'sell' && qty > p.qty + 1e-8) {
          throw new Error(`Cannot sell ${qty} ${sym}: only ${p.qty} held`);
        }
        const pxPos = convertCurLocal(px, tradeCur, p.currency, fx);
        const sq = body.action === 'settle' ? p.qty : Math.min(qty, p.qty);
        executedQty = sq;
        realized = Math.round((pxPos - p.avg_cost) * sq * 100) / 100;
        p.qty = +(p.qty - sq).toFixed(8);
        p.snapshot_price = pxPos;
        if (body.cashAccountId) {
          const acc = raw.cash_accounts.find(c => c.id === body.cashAccountId);
          if (acc) acc.amount = Math.round((acc.amount + convertCurLocal(sq * pxPos, p.currency, acc.currency, fx)) * 100) / 100;
        }
      }
      raw.transactions = [{
        id: 'tx_' + Date.now(), time_iso: new Date().toISOString(), action: body.action,
        symbol: sym, name: sym, qty: executedQty, price: px, currency: p.currency,
        amount: Math.round(executedQty * px * 100) / 100, realized_pnl: realized, note: body.note || ''
      }, ...(raw.transactions || [])];
      return { ok: true };
    }
    if (url === '/api/cashflow') {
      const acc = raw.cash_accounts.find(c => c.id === body.cashAccountId) || raw.cash_accounts[0];
      const amt = Number(body.amount);
      if (body.type === 'deposit') acc.amount += amt; else acc.amount = Math.max(0, acc.amount - amt);
      raw.cash_flows = [{
        id: 'cf_' + Date.now(), date: new Date().toISOString().slice(0, 10), type: body.type,
        accountName: acc.name, currency: acc.currency, amount: amt,
        amount_usd: Math.round(convertCurLocal(amt, acc.currency, 'USD', fx) * 100) / 100,
        note: body.note || ''
      }, ...(raw.cash_flows || [])];
      return { ok: true };
    }
    if (url === '/api/import/csv') {
      const lines = String(body.csv || '').trim().split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) throw new Error('CSV needs header + at least 1 row');
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const iSym = headers.findIndex(h => /symbol|ticker|代码|标的/.test(h));
      const iQty = headers.findIndex(h => /qty|quantity|shares|数量/.test(h));
      const iCost = headers.findIndex(h => /cost|均价|成本/.test(h));
      const iPx = headers.findIndex(h => /price|现价/.test(h));
      const iCur = headers.findIndex(h => /cur|币种/.test(h));
      const iDesk = headers.findIndex(h => /desk|定位/.test(h));
      if (iSym < 0 || iQty < 0) throw new Error('Need Symbol and Qty columns');
      if (body.mode === 'replace') raw.positions = [];
      let added = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim());
        const sym = (cols[iSym] || '').toUpperCase();
        const qty = Number(cols[iQty]);
        if (!sym || !Number.isFinite(qty) || qty <= 0) continue;
        const cost = Number(cols[iCost]) || Number(cols[iPx]) || 100;
        const px = Number(cols[iPx]) || cost;
        raw.positions.push({
          id: 'pos_csv_' + Date.now() + '_' + i, platform: 'Imported CSV', asset_class: 'us_stock',
          symbol: sym, quote_symbol: sym, name: sym,
          desk: /safe|core|安全/.test(String(cols[iDesk] || '').toLowerCase()) ? 'safety' : 'growth',
          qty, currency: (cols[iCur] || 'USD').toUpperCase(), avg_cost: cost, snapshot_price: px,
          stop_loss: '', alert_status: 'healthy'
        });
        added++;
      }
      return { ok: true, importedCount: added, added, updated: 0 };
    }
    if (url === '/api/position/rules') {
      const pos = raw.positions.find(p => p.id === body.id);
      if (pos) {
        if (body.desk) pos.desk = body.desk;
        if (body.stop_loss !== undefined) { pos.stop_loss = body.stop_loss; pos.stop_loss_zh = body.stop_loss; }
        if (body.take_profit !== undefined) pos.take_profit = body.take_profit;
        if (body.review_due !== undefined) pos.review_due = body.review_due;
        if (body.alert_status) pos.alert_status = body.alert_status;
      }
      return { ok: true };
    }
    if (url === '/api/knowhow') {
      if (body.id) {
        const existing = (raw.know_how || []).find(x => x.id === body.id);
        if (existing) {
          existing.category = body.category || existing.category;
          existing.stage = body.stage || existing.stage;
          existing.title = body.title; existing.title_zh = body.title;
          existing.detail = body.detail || ''; existing.detail_zh = body.detail || '';
          existing.examples = body.examples || ''; existing.examples_zh = body.examples || '';
        }
        return { ok: true };
      }
      raw.know_how = [{
        id: 'kh_' + Date.now(), date: new Date().toISOString().slice(0, 10),
        category: body.category || 'Behavior', stage: body.stage || 'seed',
        title: body.title, detail: body.detail || '', examples: body.examples || ''
      }, ...(raw.know_how || [])];
      return { ok: true };
    }
    if (url === '/api/knowhow/delete') {
      raw.know_how = (raw.know_how || []).filter(x => x.id !== body.id);
      return { ok: true };
    }
    return { ok: true };
  }

  function applyI18n() {
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (k) el.textContent = t(k);
    });
    const pt = I18N[state.lang].page_titles[state.page] || ['Seat Zero', ''];
    document.getElementById('pageTitle').textContent = pt[0];
    document.getElementById('pageDesc').textContent = pt[1];
    document.querySelectorAll('#langSwitch .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.lang === state.lang));
    document.querySelectorAll('#curSwitch .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.cur === state.cur));
  }

  function renderAll() {
    const d = state.dashboard;
    if (!d) return;
    applyI18n();

    const demoBanner = document.getElementById('demoBanner');
    if (d.runtime?.demoMode || isStaticDemo) {
      demoBanner.classList.remove('hidden');
      document.getElementById('demoBannerDesc').textContent = state.lang === 'zh'
        ? '零安装互动预览 · 切换 3 套模拟投资人剧本，体验 0 号总指挥与追责复盘：'
        : 'Zero-install interactive preview · Switch 3 investor personas to test Seat #0:';
      document.getElementById('presetTabs').innerHTML = (d.presets || []).map(p => `
        <button class="preset-btn ${d.meta.preset_id === p.id ? 'active' : ''}" onclick="switchPreset('${esc(p.id)}')">
          ${esc(state.lang === 'zh' ? p.title_zh : p.title_en)}
        </button>
      `).join('');
    } else {
      demoBanner.classList.add('hidden');
    }

    document.getElementById('navCntPos').textContent = d.positions.length;
    document.getElementById('navCntAmmo').textContent = d.cashAccounts.length;
    document.getElementById('navCntDebates').textContent = d.committeeSessions.length;
    document.getElementById('navCntSeats').textContent = `1+${Math.max(0, (d.advisors || []).length - 1)}`;
    document.getElementById('navCntKH').textContent = d.knowHow.length;
    document.getElementById('fxUsdVal').textContent = Number(d.meta.fx.USD_CNY || 7.18).toFixed(3);
    document.getElementById('fxHkdVal').textContent = Number(d.meta.fx.USD_HKD || 7.78).toFixed(3);

    const statusPill = document.getElementById('quoteStatusPill');
    const isLive = d.meta.sourceStatus?.stocks === 'live' || d.meta.sourceStatus?.crypto === 'live';
    statusPill.classList.toggle('live', isLive || d.runtime?.demoMode);
    document.getElementById('quoteStatusText').textContent = d.runtime?.demoMode
      ? (state.lang === 'zh' ? '互动演示模式' : 'Interactive Demo')
      : isLive
        ? (state.lang === 'zh' ? '实时行情已连接' : 'Live Quotes Connected')
        : (state.lang === 'zh' ? '本地快照模式' : 'Local Snapshot Mode');

    renderOverview(d);
    renderDebates(d);
    renderAdvisors(d);
    renderPositions(d);
    renderAmmo(d);
    renderKnowHow(d);
    renderLedger(d);
  }

  function renderOverview(d) {
    const k = d.kpi;
    document.getElementById('ovTotalAll').textContent = fmtMoney(k.totalAllUsd, k.totalAllCny);
    document.getElementById('ovInvestable').textContent = (state.lang === 'zh' ? '作战盘 ' : 'Investable ') + fmtMoney(k.investableUsd, k.investableCny);
    const deltaSign = k.deltaVsPrevUsd >= 0 ? 'pos-val' : 'neg-val';
    document.getElementById('ovDeltaPrev').innerHTML = `${state.lang === 'zh' ? '较上期 ' : 'vs Prev '}<strong class="${deltaSign}">${fmtMoney(k.deltaVsPrevUsd, k.deltaVsPrevCny, true)} (${k.deltaVsPrevPct >= 0 ? '+' : ''}${k.deltaVsPrevPct}%)</strong>`;

    const gainEl = document.getElementById('ovRealGain');
    gainEl.textContent = `${fmtMoney(k.totalInvestmentGainUsd, k.totalInvestmentGainCny, true)} (${k.totalInvestmentGainPct >= 0 ? '+' : ''}${k.totalInvestmentGainPct}%)`;
    gainEl.className = 'pnl-val tabular ' + (k.totalInvestmentGainUsd >= 0 ? 'pos-val' : 'neg-val');

    const redEl = document.getElementById('ovRedPill');
    redEl.textContent = k.redCount > 0
      ? (state.lang === 'zh' ? `${k.redCount} 项深套待复盘 →` : `${k.redCount} deep drawdown review →`)
      : (state.lang === 'zh' ? '当前 0 项深套红灯' : '0 deep drawdown alerts');
    redEl.style.color = k.redCount > 0 ? 'var(--red)' : 'var(--green)';

    document.getElementById('ovRiskPct').textContent = `${k.riskRatioInvestablePct}%`;
    document.getElementById('ovUnrealizedMini').textContent = (state.lang === 'zh' ? '持仓浮盈亏 ' : 'Unrealized ') + fmtMoney(k.totalPnlUsd, k.totalPnlCny, true);

    const total = k.totalAllUsd || 1;
    const segs = [
      { lbl: state.lang === 'zh' ? '安全垫核心' : 'Safety Core', v: k.safetyUsd, color: '#059669' },
      { lbl: state.lang === 'zh' ? '成长/波段' : 'Growth/Tactical', v: k.growthUsd, color: '#1d4ed8' },
      { lbl: state.lang === 'zh' ? '活子弹' : 'Instant Ammo', v: k.instantAmmoUsd, color: '#64748b' },
      { lbl: state.lang === 'zh' ? '银行与生活储备' : 'Reserve Cash', v: k.bankAmmoUsd + k.livingReserveUsd, color: '#cbd5e1' }
    ];
    document.getElementById('ovCapitalStack').innerHTML = segs.map(s => `<div class="stack-seg" style="width:${(s.v / total * 100).toFixed(2)}%;background:${s.color};"></div>`).join('');
    document.getElementById('ovCapitalLegend').innerHTML = segs.map(s => `
      <span class="legend-item">
        <span class="legend-dot" style="background:${s.color}"></span>
        ${esc(s.lbl)} <strong class="tabular">${fmtMoney(s.v)} (${(s.v / total * 100).toFixed(1)}%)</strong>
      </span>
    `).join('');

    document.getElementById('ovInstantAmmo').textContent = fmtMoney(k.instantAmmoUsd, k.instantAmmoCny);
    document.getElementById('ovBankAmmo').textContent = fmtMoney(k.bankAmmoUsd, k.bankAmmoCny);
    document.getElementById('ovLiving').textContent = fmtMoney(k.livingReserveUsd, k.livingReserveCny);

    const cs = d.committeeStats;
    document.getElementById('ovWinRate').textContent = cs.winRatePct !== null ? `${cs.winRatePct}%` : '--';
    document.getElementById('ovGradedSub').textContent = state.lang === 'zh'
      ? `对 ${cs.right} · 错 ${cs.wrong} · 待验 ${cs.pending}`
      : `${cs.right} right · ${cs.wrong} wrong · ${cs.pending} pending`;
    const top = cs.leaderboard[0];
    document.getElementById('ovTopSeat').textContent = top ? seatNameById(top.seat_id || top.seat) : (state.lang === 'zh' ? '等待首轮复盘' : 'Pending 1st Grade');
    document.getElementById('ovTopSeatSub').textContent = top ? (state.lang === 'zh' ? `获评最准 ${top.wins} 次` : `Top call ${top.wins}x`) : '';

    const latest = d.committeeSessions[0];
    const lt = latest?.live_tracking || {};
    const liveBadge = lt.move_pct != null
      ? `<span class="live-move-pill ${lt.move_pct >= 0 ? 'up' : 'down'}">${state.lang === 'zh' ? '决策后 ' : 'Since call '}${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%</span>`
      : '';
    document.getElementById('ovLatestVerdict').innerHTML = latest ? `
      <div style="background:var(--surface-subtle);border:1px solid var(--border);border-radius:10px;padding:11px 13px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;flex-wrap:wrap;">
          <span style="font-size:11px;font-weight:700;color:var(--ink-3);">${esc(latest.date)} · ${esc(latest.symbol)}</span>
          <div style="display:flex;gap:6px;align-items:center;">
            ${liveBadge}
            <span class="badge-decision dec-${esc(latest.decision_type)}">${esc(pickLang(latest, 'action'))}</span>
          </div>
        </div>
        <div style="font-size:12.5px;font-weight:600;color:var(--ink);line-height:1.45;">${esc(pickLang(latest, 'verdict'))}</div>
      </div>
    ` : '';

    document.getElementById('ovPosBody').innerHTML = d.positions.slice(0, 6).map(p => `
      <tr>
        <td><strong>${esc(p.symbol)}</strong> <span style="color:var(--ink-3);font-size:11.5px;">${esc(p.name)}</span> ${p.isRed ? '<span class="tag-red">RED</span>' : ''}</td>
        <td><span class="tag-desk desk-${p.desk === 'safety' ? 'safety' : 'growth'}">${p.desk === 'safety' ? (state.lang === 'zh' ? '安全垫' : 'Safety') : (state.lang === 'zh' ? '成长/波段' : 'Growth')}</span></td>
        <td class="r tabular">${p.currency} ${p.currentPrice.toLocaleString()}</td>
        <td class="r tabular"><strong>${fmtMoney(p.currentValUsd, p.currentValCny)}</strong></td>
        <td class="r tabular">${p.weightPct}%</td>
        <td class="r tabular ${p.pnlUsd >= 0 ? 'pos-val' : 'neg-val'}">${fmtMoney(p.pnlUsd, p.pnlCny, true)} (${p.pnlPct >= 0 ? '+' : ''}${p.pnlPct}%)</td>
        <td style="font-size:11.5px;color:var(--ink-2);max-width:260px;">${esc(pickLang(p, 'stop_loss') || '—')}</td>
      </tr>
    `).join('');
  }

  function renderDebates(d) {
    const cs = d.committeeStats;
    document.getElementById('stTotalDebates').textContent = cs.total;
    document.getElementById('stWinRate').textContent = cs.winRatePct !== null ? `${cs.winRatePct}%` : '--';
    document.getElementById('stPending').textContent = cs.dueCount > 0
      ? `${cs.pending} (${cs.dueCount} ${state.lang === 'zh' ? '到期' : 'due'})`
      : cs.pending;
    document.getElementById('stBestSeat').textContent = cs.leaderboard[0]
      ? `${seatNameById(cs.leaderboard[0].seat_id || cs.leaderboard[0].seat)} (${cs.leaderboard[0].wins}x)`
      : '--';

    const gradeLabel = {
      right: state.lang === 'zh' ? '验证对了' : 'Validated Right',
      wrong: state.lang === 'zh' ? '市场打脸' : 'Proved Wrong',
      neutral: state.lang === 'zh' ? '持平' : 'Neutral',
      pending: state.lang === 'zh' ? '待结果验证' : 'Pending Grade'
    };

    const modeLabel = {
      isolated_2stage: state.lang === 'zh' ? '2阶段隔离辩论' : '2-Stage Isolated',
      single_shot_llm: state.lang === 'zh' ? '单轮 LLM' : 'Single-Shot LLM',
      mcp_agent: 'MCP Agent',
      behavioral_preflight: state.lang === 'zh' ? '规则行为预检' : 'Behavioral Pre-Flight'
    };

    const listEl = document.getElementById('debateList');
    if (!d.committeeSessions.length) {
      listEl.innerHTML = `<div class="card" style="text-align:center;color:var(--ink-3);">No committee sessions yet.</div>`;
      return;
    }

    if (state.expandedDebates.size === 0 && d.committeeSessions[0]) {
      state.expandedDebates.add(d.committeeSessions[0].id);
    }

    listEl.innerHTML = d.committeeSessions.map(s => {
      const open = state.expandedDebates.has(s.id);
      const rev = s.review || { status: 'pending' };
      const lt = s.live_tracking || {};
      const livePill = lt.move_pct != null
        ? `<span class="live-move-pill tabular ${lt.move_pct >= 0 ? 'up' : 'down'}">${lt.currency || 'USD'} ${lt.current_price} (${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%)</span>`
        : '';
      const duePill = lt.is_due
        ? `<span class="badge-due">${state.lang === 'zh' ? '到期催复盘' : 'REVIEW DUE'}</span>`
        : '';

      return `
        <div class="debate-item">
          <div class="debate-row" onclick="toggleDebate('${esc(s.id)}')">
            <span class="debate-date tabular">${esc(s.date)}</span>
            <span class="debate-sym">${esc(s.symbol || 'GEN')}</span>
            <span class="debate-topic">${esc(pickLang(s, 'topic'))}</span>
            ${livePill}
            ${duePill}
            <span class="badge-decision dec-${esc(s.decision_type || 'neutral')}">${esc(pickLang(s, 'action'))}</span>
            <span class="badge-grade grade-${esc(rev.status || 'pending')}">${gradeLabel[rev.status || 'pending']}</span>
          </div>
          ${open ? `
            <div class="debate-detail">
              <div class="verdict-box">
                <div class="verdict-box-head">
                  <span>${state.lang === 'zh' ? '0 号总指挥 · 未来的自己（极简拍板）' : 'Seat #0 · Future Self (3-Part Verdict)'} ${s.debate_mode ? `<span class="mode-pill">${esc(modeLabel[s.debate_mode] || s.debate_mode)}</span>` : ''}</span>
                  <span class="tabular">
                    ${s.price_at_decision ? (state.lang === 'zh' ? '决策价 ' : 'Ref ') + esc(s.price_at_decision) : ''}
                    ${lt.current_price != null ? ` → ${lt.currency || 'USD'} ${lt.current_price} (${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%)` : ''}
                  </span>
                </div>
                <div class="verdict-text">${esc(pickLang(s, 'verdict'))}</div>
                ${pickLang(s, 'commander_reason') ? `<div class="verdict-reason">${esc(pickLang(s, 'commander_reason'))}</div>` : ''}
              </div>
              <div class="opinions-grid">
                ${(s.opinions || []).map(o => `
                  <div class="opinion-card">
                    <div class="opinion-role">
                      ${esc(o.seat_id ? seatNameById(o.seat_id) : o.role)}
                      ${o.stance ? `<span class="stance-chip stance-${esc(o.stance)}">${esc(o.stance.replace('_', ' '))}</span>` : ''}
                    </div>
                    <div class="opinion-text">${esc(pickLang(o, 'short') || o.text || '')}</div>
                  </div>
                `).join('')}
              </div>
              <div class="review-bar">
                <div style="font-size:12px;color:var(--ink-2);">
                  ${rev.status && rev.status !== 'pending'
                    ? `<strong>${gradeLabel[rev.status]}</strong> ${rev.price_after ? `· ${esc(rev.price_after)}` : ''} ${rev.best_seats?.length ? `· ${state.lang === 'zh' ? '最准：' : 'Best: '}${esc(rev.best_seats.map(seatNameById).join(', '))}` : ''}<div style="margin-top:3px;">${esc(pickLang(rev, 'note') || '')}</div>`
                    : (state.lang === 'zh'
                        ? `尚未打分验真。目标复盘日：${esc(s.review_target_date || '30 天后')}${lt.move_pct != null ? ` · 当前实时涨跌 ${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%` : ''}。`
                        : `Not graded yet. Target review date: ${esc(s.review_target_date || '+30d')}${lt.move_pct != null ? ` · Live move ${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%` : ''}.`)}
                </div>
                <button class="btn btn-secondary btn-sm" onclick="openReviewModal('${esc(s.id)}')">
                  ${rev.status === 'pending' ? (state.lang === 'zh' ? '+ 填写事后复盘打分' : '+ Grade Outcome') : (state.lang === 'zh' ? '修改复盘打分' : 'Edit Grade')}
                </button>
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  function renderAdvisors(d) {
    const advisors = d.advisors || [];
    const seat0 = advisors.find(a => a.seat_no === 0);
    const others = advisors.filter(a => a.seat_no > 0);

    if (seat0) {
      document.getElementById('seat0Hero').innerHTML = `
        <div>
          <div class="eyebrow" style="color:#94a3b8;">SEAT #0 · ${seat0.is_custom ? (state.lang === 'zh' ? '已接入私有自定义提示词' : 'PRIVATE CUSTOM PROMPT ACTIVE') : (state.lang === 'zh' ? '公版总指挥模板（可一键定制）' : 'PUBLIC TEMPLATE (CUSTOMIZABLE)')}</div>
          <h2>${esc(state.lang === 'zh' ? seat0.name_zh : seat0.name_en)}</h2>
          <p>${esc(state.lang === 'zh' ? seat0.style_zh : seat0.style_en)} — ${state.lang === 'zh' ? '听完 5 位流派互斥的顾问独立发言后，动态分配否决权、照穿你此刻的情绪盲区，只给极简三句唯一拍板。' : 'Listens to 5 isolated opposing specialists, assigns dynamic veto weights, runs your 5-point behavioral check, and outputs a crisp 3-part verdict.'}</p>
        </div>
        <div class="seat0-actions">
          <button class="btn btn-accent" onclick="openWizardModal()">${state.lang === 'zh' ? '3 分钟定制我的 0 号总指挥' : 'Customize My Seat #0'}</button>
          <button class="btn btn-secondary" onclick="openAdvisorModal('${esc(seat0.id)}')">${state.lang === 'zh' ? '编辑完整 Prompt' : 'Edit Full Prompt'}</button>
        </div>
      `;
    }

    const wm = d.weightMatrices || {};
    document.getElementById('matrixBody').innerHTML = Object.entries(wm).map(([k, m]) => `
      <tr>
        <td><strong>${esc(state.lang === 'zh' ? m.label_zh : m.label_en)}</strong></td>
        <td class="r tabular">${m.weights[1]}%</td>
        <td class="r tabular">${m.weights[2]}%</td>
        <td class="r tabular">${m.weights[3]}%</td>
        <td class="r tabular">${m.weights[4]}%</td>
        <td class="r tabular">${m.weights[5]}%</td>
        <td style="font-size:12px;color:var(--ink-2);">${esc(state.lang === 'zh' ? m.veto_note_zh : m.veto_note_en)}</td>
      </tr>
    `).join('');

    document.getElementById('advisorsGrid').innerHTML = others.map(a => {
      const excerpt = (state.lang === 'zh' && !a.is_custom && SEAT_ZH_EXCERPT[a.id])
        ? SEAT_ZH_EXCERPT[a.id]
        : a.prompt.replace(/^#.*$/gm, '').replace(/\*\*/g, '').replace(/\n+/g, ' ').trim().slice(0, 210) + '...';
      return `
        <div class="advisor-card">
          <div class="adv-head">
            <div>
              <div class="adv-title">${esc(state.lang === 'zh' ? a.name_zh : a.name_en)}</div>
              <div class="adv-style">${esc(state.lang === 'zh' ? a.style_zh : a.style_en)}</div>
            </div>
            <span class="adv-tag" style="background:${esc(a.color)}18;color:${esc(a.color)};">${esc(state.lang === 'zh' ? a.badge_zh : a.badge_en)}</span>
          </div>
          <div class="adv-excerpt">${esc(excerpt)}</div>
          <div class="adv-footer">
            ${a.is_custom
              ? `<span class="adv-custom-pill">${state.lang === 'zh' ? '私有自定义' : 'Private Custom'}</span>`
              : `<span style="font-size:11.5px;color:var(--ink-3);">${state.lang === 'zh' ? '公版模板 · 零隐私' : 'Public Archetype'}</span>`}
            <button class="btn btn-secondary btn-sm" onclick="openAdvisorModal('${esc(a.id)}')">${state.lang === 'zh' ? '编辑 / 替换提示词' : 'Edit / Replace Prompt'}</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderPositions(d) {
    const filtered = d.positions.filter(p => {
      if (state.posFilter === 'safety') return p.desk === 'safety';
      if (state.posFilter === 'growth') return p.desk !== 'safety';
      if (state.posFilter === 'red') return p.isRed;
      return true;
    });
    document.querySelectorAll('#posFilter .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === state.posFilter));
    document.getElementById('allPosBody').innerHTML = filtered.map(p => `
      <tr>
        <td><strong>${esc(p.symbol)}</strong><div style="font-size:11px;color:var(--ink-3);">${esc(p.name)}</div></td>
        <td>${esc(p.platform)}</td>
        <td><span class="tag-desk desk-${p.desk === 'safety' ? 'safety' : 'growth'}">${p.desk === 'safety' ? (state.lang === 'zh' ? '安全垫' : 'Safety') : (state.lang === 'zh' ? '成长/波段' : 'Growth')}</span></td>
        <td class="r tabular">${p.qty}</td>
        <td class="r tabular">${p.currency} ${Number(p.avg_cost).toLocaleString()}</td>
        <td class="r tabular">${p.currency} ${Number(p.currentPrice).toLocaleString()} <span style="font-size:10px;color:var(--ink-3);">${esc(p.quoteSource)}</span></td>
        <td class="r tabular"><strong>${fmtMoney(p.currentValUsd, p.currentValCny)}</strong></td>
        <td class="r tabular ${p.pnlUsd >= 0 ? 'pos-val' : 'neg-val'}">${fmtMoney(p.pnlUsd, p.pnlCny, true)}<div style="font-size:11px;">${p.pnlPct >= 0 ? '+' : ''}${p.pnlPct}%</div></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-secondary btn-sm" onclick="openPositionRuleModal('${esc(p.id)}')">${state.lang === 'zh' ? '规则' : 'Rules'}</button>
          <button class="btn btn-secondary btn-sm" onclick="openDebateForSymbol('${esc(p.symbol)}','${p.isRed ? 'bagholder' : p.desk}')">${state.lang === 'zh' ? '会诊' : 'Debate'}</button>
        </td>
      </tr>
    `).join('');
  }

  function renderAmmo(d) {
    const tierLbl = {
      instant_ammo: state.lang === 'zh' ? '站内活子弹' : 'Instant Ammo',
      bank_ammo: state.lang === 'zh' ? '银行/货基后备' : 'Reserve Ammo',
      living_reserve: state.lang === 'zh' ? '生活备用金' : 'Living Reserve'
    };
    document.getElementById('cashBody').innerHTML = d.cashAccounts.map(c => `
      <tr>
        <td><strong>${esc(c.platform)}</strong></td>
        <td>${esc(pickLang(c, 'name'))}</td>
        <td>${tierLbl[c.liquidity_tier] || esc(c.liquidity_tier)}</td>
        <td class="r tabular">${c.currency} ${Number(c.amount).toLocaleString()}</td>
        <td class="r tabular"><strong>${fmtMoney(c.usd, c.cny)}</strong></td>
      </tr>
    `).join('');

    document.getElementById('cfBody').innerHTML = (d.cashFlows || []).map(cf => `
      <tr>
        <td class="tabular">${esc(cf.date)}</td>
        <td><span class="badge-grade ${cf.type === 'deposit' ? 'grade-right' : 'grade-wrong'}">${cf.type === 'deposit' ? (state.lang === 'zh' ? '转入本金' : 'Deposit') : (state.lang === 'zh' ? '提取资金' : 'Withdraw')}</span></td>
        <td class="r tabular">${cf.currency} ${Number(cf.amount).toLocaleString()}</td>
        <td style="font-size:12px;color:var(--ink-2);">${esc(pickLang(cf, 'note') || '')}</td>
      </tr>
    `).join('');
  }

  function renderKnowHow(d) {
    const stageLbl = {
      core: state.lang === 'zh' ? '核心肌肉记忆' : 'Core Muscle',
      validated: state.lang === 'zh' ? '实战已验证' : 'Validated',
      seed: state.lang === 'zh' ? '刚冒头待验' : 'Seed',
      revised: state.lang === 'zh' ? '已修正迭代' : 'Revised'
    };
    document.getElementById('khGrid').innerHTML = (d.knowHow || []).map(kh => `
      <div class="kh-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span style="font-size:11px;font-weight:700;color:var(--ink-3);">${esc(kh.category)} · ${esc(kh.date)}</span>
          <span class="stage-pill stage-${esc(kh.stage || 'seed')}">${stageLbl[kh.stage || 'seed']}</span>
        </div>
        <div style="font-size:14.5px;font-weight:800;color:var(--ink);line-height:1.4;">${esc(pickLang(kh, 'title'))}</div>
        <div style="font-size:12.5px;color:var(--ink-2);line-height:1.5;">${esc(pickLang(kh, 'detail') || '')}</div>
        <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;padding-top:6px;gap:6px;">
          <span style="font-size:11px;color:var(--ink-3);">${esc(pickLang(kh, 'examples') || '')}</span>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-secondary btn-sm" onclick="openKnowHowModal('${esc(kh.id)}')">${state.lang === 'zh' ? '编辑' : 'Edit'}</button>
            <button class="btn btn-secondary btn-sm" onclick="deleteKnowHow('${esc(kh.id)}')">${state.lang === 'zh' ? '删除' : 'Delete'}</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  function renderLedger(d) {
    document.getElementById('ledgerRuntimeInfo').textContent = `${state.lang === 'zh' ? '当前数据目录：' : 'Data Directory: '}${d.runtime?.dataDir || './data'} · ${d.runtime?.xlsxAvailable ? 'XLSX + CSV Ready' : 'Zero-Dependency CSV Mode'}`;
    document.getElementById('backupBody').innerHTML = (d.backups || []).length
      ? d.backups.slice(0, 8).map(b => `<tr><td class="tabular" style="font-size:12px;">${esc(b.name)}</td><td class="r tabular">${(b.size / 1024).toFixed(1)} KB</td></tr>`).join('')
      : `<tr><td colspan="2" style="color:var(--ink-3);">${state.lang === 'zh' ? '每次本地写入自动创建时间戳防错快照（演示模式存内存）。' : 'Timestamped atomic snapshots created automatically on every local write.'}</td></tr>`;

    document.getElementById('txBody').innerHTML = (d.transactions || []).length
      ? d.transactions.map(tx => `
          <tr>
            <td class="tabular">${esc((tx.time_iso || '').slice(0, 10))}</td>
            <td><span class="badge-grade ${tx.action === 'buy' ? 'grade-right' : 'grade-wrong'}">${esc(tx.action.toUpperCase())}</span></td>
            <td><strong>${esc(tx.symbol)}</strong></td>
            <td class="r tabular">${tx.qty}</td>
            <td class="r tabular">${tx.currency} ${tx.price}</td>
            <td class="r tabular ${(tx.realized_pnl || 0) >= 0 ? 'pos-val' : 'neg-val'}">${tx.realized_pnl ? `${tx.realized_pnl > 0 ? '+' : ''}${tx.currency} ${tx.realized_pnl}` : '—'}</td>
            <td style="font-size:12px;color:var(--ink-2);">${esc(pickLang(tx, 'note') || tx.quadrant || '')}</td>
          </tr>
        `).join('')
      : `<tr><td colspan="7" style="color:var(--ink-3);text-align:center;">No transactions logged yet.</td></tr>`;
  }

  // Global window handlers
  window.goPage = function (page, filter) {
    state.page = page;
    if (filter) state.posFilter = filter;
    document.querySelectorAll('.page-section').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById(`page-${page}`);
    if (target) target.classList.remove('hidden');
    document.querySelectorAll('#mainNav .nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    renderAll();
  };

  window.switchPreset = async function (presetId) {
    await api('/api/preset/load', 'POST', { preset_id: presetId });
    state.expandedDebates.clear();
    await loadDashboard(false);
    showToast(state.lang === 'zh' ? '已切换模拟剧本' : 'Switched demo persona');
  };

  window.toggleDebate = function (id) {
    if (state.expandedDebates.has(id)) state.expandedDebates.delete(id);
    else state.expandedDebates.add(id);
    renderDebates(state.dashboard);
  };

  window.closeModal = function (id) {
    document.getElementById(id).classList.add('hidden');
  };

  window.openDebateModal = function () {
    document.getElementById('dbPreviewBox').classList.add('hidden');
    document.getElementById('debateModal').classList.remove('hidden');
  };

  window.openDebateForSymbol = function (sym, deskType) {
    document.getElementById('dbSymbol').value = sym;
    document.getElementById('dbDeskType').value = ['safety', 'growth', 'momentum', 'bagholder'].includes(deskType) ? deskType : 'growth';
    document.getElementById('dbTopic').value = state.lang === 'zh' ? `是否调整 ${sym} 仓位？` : `Should I add, hold, or trim ${sym}?`;
    openDebateModal();
  };

  window.submitDebateRun = async function () {
    const btn = document.getElementById('btnRunDebate');
    btn.disabled = true;
    try {
      const llmUrl = document.getElementById('dbLlmUrl').value.trim();
      const llmModel = document.getElementById('dbLlmModel').value.trim();
      const llmKey = document.getElementById('dbLlmKey').value.trim();
      const isolated = document.getElementById('dbIsolatedMode')?.checked !== false;
      const includeSec = Boolean(document.getElementById('dbIncludeSec')?.checked);
      const payload = {
        symbol: document.getElementById('dbSymbol').value.trim(),
        desk_type: document.getElementById('dbDeskType').value,
        topic: document.getElementById('dbTopic').value.trim(),
        background: document.getElementById('dbBackground').value.trim(),
        lang: state.lang,
        include_sec: includeSec,
        auto_save: true,
        llm: (llmUrl && llmModel) ? { baseUrl: llmUrl, model: llmModel, apiKey: llmKey, singleShot: !isolated } : null
      };
      if (!payload.symbol || !payload.topic) {
        return showToast(state.lang === 'zh' ? '请填写标的代码和议题' : 'Symbol and topic are required');
      }
      const res = await api('/api/committee/run', 'POST', payload);
      closeModal('debateModal');
      if (res.session?.id) state.expandedDebates.add(res.session.id);
      await loadDashboard(false);
      goPage('debates');
      showToast(state.lang === 'zh' ? '投委会已拍板并记入追责账本' : 'Committee verdict logged for accountability');
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
    }
  };

  window.openReviewModal = function (sessionId) {
    const s = (state.dashboard?.committeeSessions || []).find(x => x.id === sessionId);
    if (!s) return;
    document.getElementById('revSessionId').value = s.id;
    const lt = s.live_tracking || {};
    const autoPriceStr = (!s.review?.price_after && lt.current_price != null)
      ? `${lt.currency || 'USD'} ${lt.current_price} (${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%)`
      : (s.review?.price_after || '');

    document.getElementById('revSessionSummary').innerHTML = `<strong>${esc(s.date)} · ${esc(s.symbol)}</strong> — ${esc(pickLang(s, 'topic'))}<div style="margin-top:4px;color:var(--ink-2);">${esc(pickLang(s, 'action'))}</div>`;
    document.getElementById('revStatus').value = s.review?.status === 'pending' ? 'right' : (s.review?.status || 'right');
    document.getElementById('revPriceAfter').value = autoPriceStr;
    document.getElementById('revNote').value = pickLang(s.review || {}, 'note') || '';

    const selected = new Set(s.review?.best_seats || []);
    const specialists = (state.dashboard?.advisors || []).filter(a => a.seat_no > 0);
    document.getElementById('revSeatChecks').innerHTML = specialists.map(a => `
      <label class="check-chip">
        <input type="checkbox" value="${esc(a.id)}" ${selected.has(a.id) ? 'checked' : ''} />
        <span>${esc(state.lang === 'zh' ? a.name_zh : a.name_en)}</span>
      </label>
    `).join('');
    document.getElementById('reviewModal').classList.remove('hidden');
  };

  window.submitReview = async function () {
    const id = document.getElementById('revSessionId').value;
    const best_seats = Array.from(document.querySelectorAll('#revSeatChecks input:checked')).map(i => i.value);
    await api('/api/committee/review', 'POST', {
      id,
      status: document.getElementById('revStatus').value,
      price_after: document.getElementById('revPriceAfter').value.trim(),
      best_seats,
      note: document.getElementById('revNote').value.trim()
    });
    closeModal('reviewModal');
    await loadDashboard(false);
    showToast(state.lang === 'zh' ? '复盘打分已更新，胜率榜已刷新' : 'Grade saved & leaderboard updated');
  };

  window.openAdvisorModal = function (id) {
    const a = (state.dashboard?.advisors || []).find(x => x.id === id);
    if (!a) return;
    document.getElementById('advId').value = a.id;
    document.getElementById('advSeatNo').value = a.seat_no;
    document.getElementById('advModalTitle').textContent = state.lang === 'zh' ? `自定义顾问提示词 · ${a.name_zh}` : `Customize Prompt · ${a.name_en}`;
    document.getElementById('advNameZh').value = a.name_zh;
    document.getElementById('advNameEn').value = a.name_en;
    document.getElementById('advStyleZh').value = a.style_zh;
    document.getElementById('advStyleEn').value = a.style_en;
    document.getElementById('advPrompt').value = a.prompt;
    document.getElementById('btnResetAdv').style.visibility = a.is_custom ? 'visible' : 'hidden';
    document.getElementById('advisorModal').classList.remove('hidden');
  };

  window.saveAdvisorModal = async function () {
    const id = document.getElementById('advId').value;
    const orig = (state.dashboard?.advisors || []).find(x => x.id === id) || {};
    await api('/api/advisors', 'POST', {
      ...orig,
      id,
      seat_no: Number(document.getElementById('advSeatNo').value),
      name_zh: document.getElementById('advNameZh').value.trim(),
      name_en: document.getElementById('advNameEn').value.trim(),
      style_zh: document.getElementById('advStyleZh').value.trim(),
      style_en: document.getElementById('advStyleEn').value.trim(),
      prompt: document.getElementById('advPrompt').value
    });
    closeModal('advisorModal');
    await loadDashboard(false);
    showToast(state.lang === 'zh' ? '已保存至本地私有目录（绝不覆盖公版）' : 'Saved to local private overlay');
  };

  window.resetCurrentAdvisor = async function () {
    const id = document.getElementById('advId').value;
    await api('/api/advisors/reset', 'POST', { id });
    closeModal('advisorModal');
    await loadDashboard(false);
    showToast(state.lang === 'zh' ? '已还原公版默认提示词' : 'Restored public default prompt');
  };

  window.openWizardModal = function () {
    document.getElementById('wizardModal').classList.remove('hidden');
  };

  window.applySeat0Wizard = async function () {
    const cushion = document.getElementById('wizCushion').value.trim() || '12+ months emergency cash ring-fenced outside this portfolio';
    const biases = document.getElementById('wizBiases').value.trim() || 'Chasing rallies after selling early; refusing to settle -40% losers';
    const focus = document.getElementById('wizFocus').value.trim() || 'Protect weekday deep work; max 20 min/day on market checks';
    const phrase = document.getElementById('wizPhrase').value.trim() || 'Are you rushing again? Step back — Command handles this.';

    const seat0 = (state.dashboard?.advisors || []).find(a => a.seat_no === 0) || { id: 'seat-00-future-self', seat_no: 0 };
    const customPrompt = `# Seat #0 · Future Self (Personalized Investment Commander)\n\n## My Core Profile\n- **Financial Cushion**: ${cushion}\n- **Known Behavioral Traps**: ${biases}\n- **Career & Sleep Red Line**: ${focus}\n- **Signature Wake-Up Call**: "${phrase}"\n\n## Decision Protocol\n1. Never average Seats #1–#5 into bland consensus — apply asset-class Dynamic Authority Weights.\n2. Run the 5-point behavioral pre-flight check silently and call out only triggered blind spots.\n3. Output ONLY a 3-part verdict (max 150 words): Verdict (BUY with size / PASS / WAIT), 1–2 sharpest truths, and One Next Action.`;

    await api('/api/advisors', 'POST', { ...seat0, prompt: customPrompt });
    closeModal('wizardModal');
    await loadDashboard(false);
    showToast(state.lang === 'zh' ? '你的专属 0 号总指挥已生成并私有保存' : 'Custom Seat #0 generated & saved privately');
  };

  window.openTradeModal = function () {
    const sel = document.getElementById('trCashAcc');
    sel.innerHTML = `<option value="">${state.lang === 'zh' ? '不联动现金账户' : 'Do not adjust cash account'}</option>` +
      (state.dashboard?.cashAccounts || []).map(c => `<option value="${esc(c.id)}">${esc(c.platform)} · ${esc(pickLang(c, 'name'))} (${c.currency} ${Number(c.amount).toLocaleString()})</option>`).join('');
    document.getElementById('tradeModal').classList.remove('hidden');
  };

  window.submitTrade = async function () {
    try {
      await api('/api/trade', 'POST', {
        action: document.getElementById('trAction').value,
        symbol: document.getElementById('trSymbol').value.trim(),
        qty: Number(document.getElementById('trQty').value),
        price: Number(document.getElementById('trPrice').value),
        currency: document.getElementById('trCurrency').value,
        desk: document.getElementById('trDesk').value,
        cashAccountId: document.getElementById('trCashAcc').value || null,
        note: document.getElementById('trNote').value.trim()
      });
      closeModal('tradeModal');
      await loadDashboard(false);
      showToast(state.lang === 'zh' ? '交易已入账并创建防错快照' : 'Trade recorded with atomic backup');
    } catch (err) { showToast(err.message); }
  };

  window.openCsvImportModal = function () {
    document.getElementById('csvImportModal').classList.remove('hidden');
  };

  window.handleCsvFilePick = function (input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { document.getElementById('csvRawText').value = String(reader.result || ''); };
    reader.readAsText(file, 'utf-8');
  };

  window.downloadCsvTemplate = function () {
    if (isStaticDemo) {
      const csv = '\uFEFFSymbol,Name,Qty,AvgCost,Price,Currency,Platform,Desk,ExitRule\r\nVOO,Vanguard S&P 500 ETF,50,470,546.2,USD,Interactive Brokers,safety,Core index\r\n0700.HK,Tencent Holdings,200,340,418,HKD,Interactive Brokers,safety,Watch gaming growth\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'seat_zero_import_template.csv';
      a.click();
      return;
    }
    window.location.href = '/api/import/template';
  };

  window.submitCsvImport = async function () {
    try {
      const csv = document.getElementById('csvRawText').value.trim();
      if (!csv) return showToast(state.lang === 'zh' ? '请先选择或粘贴 CSV 内容' : 'Please pick or paste CSV rows first');
      const mode = document.getElementById('csvMode').value;
      const res = await api('/api/import/csv', 'POST', { csv, mode });
      closeModal('csvImportModal');
      document.getElementById('csvRawText').value = '';
      await loadDashboard(false);
      showToast(state.lang === 'zh' ? `成功导入 ${res.importedCount} 条持仓记录` : `Imported ${res.importedCount} positions`);
    } catch (err) { showToast(err.message); }
  };

  window.openPositionRuleModal = function (posId) {
    const p = (state.dashboard?.positions || []).find(x => x.id === posId);
    if (!p) return;
    document.getElementById('prPosId').value = p.id;
    document.getElementById('prModalTitle').textContent = state.lang === 'zh' ? `编辑退出与复盘规则 · ${p.symbol}` : `Edit Rules · ${p.symbol}`;
    document.getElementById('prDesk').value = p.desk === 'safety' ? 'safety' : 'growth';
    document.getElementById('prAlert').value = p.alert_status || 'healthy';
    document.getElementById('prStopLoss').value = pickLang(p, 'stop_loss') || '';
    document.getElementById('prTakeProfit').value = p.take_profit || '';
    document.getElementById('prReviewDue').value = p.review_due || '';
    document.getElementById('posRuleModal').classList.remove('hidden');
  };

  window.submitPositionRules = async function () {
    try {
      await api('/api/position/rules', 'POST', {
        id: document.getElementById('prPosId').value,
        desk: document.getElementById('prDesk').value,
        alert_status: document.getElementById('prAlert').value,
        stop_loss: document.getElementById('prStopLoss').value.trim(),
        take_profit: document.getElementById('prTakeProfit').value.trim(),
        review_due: document.getElementById('prReviewDue').value || null
      });
      closeModal('posRuleModal');
      await loadDashboard(false);
      showToast(state.lang === 'zh' ? '持仓纪律规则已更新' : 'Position rules updated');
    } catch (err) { showToast(err.message); }
  };

  window.openCashFlowModal = function () {
    const sel = document.getElementById('cfAcc');
    sel.innerHTML = (state.dashboard?.cashAccounts || []).map(c => `<option value="${esc(c.id)}">${esc(c.platform)} · ${esc(pickLang(c, 'name'))} (${c.currency})</option>`).join('');
    document.getElementById('cashFlowModal').classList.remove('hidden');
  };

  window.submitCashFlow = async function () {
    try {
      await api('/api/cashflow', 'POST', {
        type: document.getElementById('cfType').value,
        amount: Number(document.getElementById('cfAmount').value),
        cashAccountId: document.getElementById('cfAcc').value,
        note: document.getElementById('cfNote').value.trim()
      });
      closeModal('cashFlowModal');
      await loadDashboard(false);
      showToast(state.lang === 'zh' ? '出入金已记录并锁定入账汇率' : 'Cash flow recorded with locked FX');
    } catch (err) { showToast(err.message); }
  };

  window.openKnowHowModal = function (editId = '') {
    const item = editId ? (state.dashboard?.knowHow || []).find(x => x.id === editId) : null;
    document.getElementById('khEditId').value = item ? item.id : '';
    document.getElementById('khCat').value = item ? item.category : 'Behavior & Sizing';
    document.getElementById('khStage').value = item ? item.stage : 'seed';
    document.getElementById('khTitle').value = item ? pickLang(item, 'title') : '';
    document.getElementById('khDetail').value = item ? pickLang(item, 'detail') : '';
    document.getElementById('khExamples').value = item ? pickLang(item, 'examples') : '';
    document.getElementById('khModal').classList.remove('hidden');
  };

  window.submitKnowHow = async function () {
    const title = document.getElementById('khTitle').value.trim();
    if (!title) return showToast('Title required');
    await api('/api/knowhow', 'POST', {
      id: document.getElementById('khEditId').value || undefined,
      category: document.getElementById('khCat').value.trim(),
      stage: document.getElementById('khStage').value,
      title,
      detail: document.getElementById('khDetail').value.trim(),
      examples: document.getElementById('khExamples').value.trim()
    });
    closeModal('khModal');
    await loadDashboard(false);
    showToast(state.lang === 'zh' ? '心法已保存' : 'Principle saved');
  };

  window.deleteKnowHow = async function (id) {
    const ok = window.confirm(state.lang === 'zh' ? '确定删除这条个人心法吗？' : 'Delete this Know-How principle?');
    if (!ok) return;
    await api('/api/knowhow/delete', 'POST', { id });
    await loadDashboard(false);
  };

  window.copyMcpSnippet = function () {
    const txt = document.getElementById('mcpCodeBox').textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    showToast(state.lang === 'zh' ? 'MCP 配置已复制到剪贴板' : 'MCP config copied');
  };

  window.exportLedger = function () {
    if (isStaticDemo) {
      const rows = [['Symbol', 'Qty', 'AvgCost', 'Price', 'ValueUSD', 'PnLUSD']]
        .concat((state.dashboard?.positions || []).map(p => [p.symbol, p.qty, p.avg_cost, p.currentPrice, p.currentValUsd, p.pnlUsd]));
      const blob = new Blob(['\uFEFF' + rows.map(r => r.join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'seat_zero_demo_ledger.csv';
      a.click();
      return showToast(state.lang === 'zh' ? '已导出演示版 CSV 账本' : 'Exported demo CSV ledger');
    }
    window.location.href = '/api/export';
  };

  async function loadDashboard(force = false) {
    state.dashboard = await api(`/api/dashboard${force ? '?force=1' : ''}`);
    renderAll();
  }

  document.querySelectorAll('#mainNav .nav-item').forEach(btn => {
    btn.addEventListener('click', () => goPage(btn.dataset.page));
  });
  document.querySelectorAll('#langSwitch .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => { state.lang = btn.dataset.lang; renderAll(); });
  });
  document.querySelectorAll('#curSwitch .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => { state.cur = btn.dataset.cur; renderAll(); });
  });
  document.querySelectorAll('#posFilter .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => { state.posFilter = btn.dataset.filter; renderPositions(state.dashboard); });
  });
  document.getElementById('btnOpenTrade').addEventListener('click', () => openTradeModal());
  document.getElementById('btnOpenDebate').addEventListener('click', () => openDebateModal());
  document.getElementById('btnRefresh').addEventListener('click', async () => {
    await loadDashboard(true);
    showToast(state.lang === 'zh' ? '行情已刷新' : 'Quotes refreshed');
  });

  initStaticStore();
  const qs = new URLSearchParams(location.search);
  const initPage = qs.get('page');
  const initOpen = qs.get('open');
  loadDashboard(false).then(() => {
    if (initPage && I18N.en.page_titles[initPage]) goPage(initPage);
    if (initOpen === 'review' && state.dashboard?.committeeSessions?.[0]) {
      openReviewModal(state.dashboard.committeeSessions[0].id);
    } else if (initOpen === 'debate') {
      openDebateModal();
    } else if (initOpen === 'advisor' && state.dashboard?.advisors?.[1]) {
      openAdvisorModal(state.dashboard.advisors[1].id);
    } else if (initOpen === 'csv') {
      openCsvImportModal();
    }
  }).catch(err => showToast(err.message));
})();
