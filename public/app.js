/* Seat Zero Frontend V2.0 — Swiss Private-Bank Editorial Precision
 * Supports both live local Node server and zero-install static HTML Demo (window.SEAT_ZERO_STATIC_DEMO).
 * Zero third-party dependencies. 100% EN + ZH bilingual parity.
 */
(function () {
  'use strict';

  const PROBATION_THRESHOLD = 5;
  const PRIOR_N = 5;
  const DEFAULT_CUSTOM_WEIGHTS = { safety: 10, growth: 15, momentum: 10, bagholder: 10 };
  const DECISION_SOURCES = ['committee', 'independent', 'tip', 'fomo_add'];

  const DEFAULT_RED_TEAM_ADVISOR = {
    id: 'seat-r-red-team',
    seat_no: 99,
    seat_code: 'R',
    role_type: 'red_team',
    name_zh: 'R 号席位 · 独立红队审计员',
    name_en: 'Seat R · Independent Red-Team Auditor',
    style_zh: '事实打假 · 幻觉拦截 · 风险压测',
    style_en: 'Fact-Check · Hallucination Trap · Stress Test',
    badge_zh: '独立红队',
    badge_en: 'Red Team',
    color: '#b91c1c',
    is_custom: false,
    prompt: '# Seat R · Independent Red-Team Auditor\n\n## Core Mandate\nAudit every specialist opinion against verified market facts, SEC filings, and behavioral guardrails. Flag P0 factual errors or unverified claims, trigger at most 1 targeted correction round (hard-capped at 2 rounds total), and block emotional consensus.'
  };

  const SEAT_ZH_EXCERPT = {
    'seat-01-deep-value': '防守优先、安全边际与财报排雷。拆解真实自由现金流（扣减 SBC）与资产负债表底线，拒绝为打满预期的故事买单。',
    'seat-02-macro-cycle': '宏观流动性与市场钟摆。跟踪 10 年美债、信用利差与情绪温度计，顺风放尺度、逆风保活子弹。',
    'seat-03-momentum-swing': '量价结构与趋势纪律。只做强势主升与紧致突破，严禁追远离 20 日均线的阳线，更不徒手接飞刀。',
    'seat-04-asymmetric-odds': '博弈赔率与预期差。专查筹码结构、解禁与内部人 Form 4 减持，只在非共识、赔率向上倾斜时出手。',
    'seat-05-tech-compounder': '长期商业本质与护城河。问清未来 5 年竞争优势是否在变宽，只把核心重仓留给跌 30% 也拿得住的超级复利机器。',
    'seat-r-red-team': '独立红队打假审计。逐条核验各席位财报数据与逻辑漏洞，标出 P0 级事实硬伤并触发最多 1 轮定向纠偏（封顶 2 轮防死循环）。'
  };

  const I18N = {
    zh: {
      nav_group_portfolio: '资产与仓位',
      nav_group_committee: '蜂群与治理',
      nav_overview: '总览驾驶舱',
      nav_positions: '全部持仓',
      nav_ammo: '弹药与出入金',
      nav_swarm: '蜂群竞技场',
      nav_debates: '决议与归因复盘',
      nav_advisors: '顾问棒球卡与席位',
      nav_knowhow: '个人 Know-How',
      nav_ledger: '账本与 MCP 接入',
      btn_refresh: '刷新实时行情',
      btn_trade: '+ 记录交易',
      btn_import_csv: '导入 CSV',
      btn_convene: '+ 召开 4 阶段蜂群',
      btn_open_arena: '进入蜂群竞技场',
      btn_view_scorecards: '查看棒球卡',
      btn_view_all: '查看全部 →',
      btn_all_pos: '管理全部持仓 →',
      btn_cashflow: '+ 记录出入金',
      btn_add_kh: '+ 新增心法',
      btn_copy: '复制配置',
      btn_export: '导出账本 (CSV / XLSX)',
      btn_cancel: '取消',
      btn_save: '保存',
      btn_run_save: '运行 4 阶段蜂群并进入竞技场',
      btn_save_grade: '保存打分并重算棒球卡权重',
      btn_reset_default: '还原公版默认',
      btn_save_prompt: '保存为私有提示词',
      btn_gen_seat0: '生成并保存 0 号总指挥',
      btn_save_trade: '记录交易',
      btn_csv_tpl: '下载标准 CSV 模板',
      btn_import_now: '立即导入持仓',
      btn_swarm_replay: '⚡ 逐步回放 4 阶段蜂群推演',
      btn_swarm_show_all: '展开全部阶段',
      btn_swarm_new: '+ 现场召开新蜂群',
      btn_featured_p0: '🔥 红队抓假战例',
      btn_recruit: '+ 招募自定义顾问',
      btn_confirm_recruit: '招募该席位（试用期 0/5 · 锁定 1.00x）',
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
      stat_total_debates: '历史蜂群次数',
      stat_winrate: '验真胜率',
      stat_pending: '待事后复盘',
      stat_best_seat: '棒球卡 MVP 席位',
      swarm_select_lbl: '选择 4 阶段蜂群战例',
      debates_list_title: '投委会决议与事后追责台账',
      debates_list_hint: '自动追踪每次决策后的最新行情涨跌，点击任意行查看 0 号拍板、红队打假、价格阶梯并进行四维打分。',
      sc_title: '顾问棒球卡总榜（实时贝叶斯动态乘数）',
      sc_desc: '乘数区间 0.50x–1.50x；新席位满 5 场验真前锁定 1.00x 试用期，防止小样本运气干扰权重。',
      matrix_title: '动态分权矩阵（基础权重 → 乘数加权有效权重）',
      matrix_sub: '有效权重 = 归一化(基础权重 × 棒球卡乘数)；各赛道 0% 否决权护栏始终严格锁死。',
      seats_roster_title: '在编委员会席位与私有提示词隔离层',
      seats_roster_hint: '含全部专家席位（#1–#N）与独立红队审计员（R 号），可在线编辑提示词或扩编新流派。',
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
      mcp_title: '$0 额外 API 成本 · 直连 Claude Code / Cursor / Codex（V2.0 蜂群工具集）',
      mcp_desc: '将 SEAT_ZERO_DATA_DIR 指向你的私有目录（永不提交 Git）。AI 助手直接拉行情、跑 4 阶段隔离蜂群与红队打假并回写棒球卡。',
      export_title: '原子防错备份与导出',
      tx_title: '只增不改交易流水',
      th_symbol: '标的',
      th_platform: '平台',
      th_desk: '定位',
      th_source: '决策来源',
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
      disclaimer: 'Seat Zero V2.0 为开源个人投资决策治理框架（MIT 协议）。不构成任何投资建议，永不接入自动下单 API——最终交易决策权与责任永远属于你本人。',
      page_titles: {
        overview: ['总览驾驶舱', '全盘流动资产、仓位结构、V2.0 蜂群状态与实盘胜率归因总览'],
        swarm: ['蜂群竞技场 · 4 阶段隔离推演', 'Phase 0 事实与动态权重 → Phase 1 隔离盲评 → Phase 2 R 号独立红队打假 → Phase 3 0 号拍板与价格阶梯'],
        debates: ['决议与归因复盘', '拆穿「高胜率仍亏钱」的决策来源漏洞，追踪行情并为各席位进行四维棒球卡打分'],
        advisors: ['顾问棒球卡与席位扩编', '贝叶斯动态权重乘数、无限扩编自定义顾问与独立红队模板管理'],
        positions: ['全部持仓明细', '支持 CSV 一键导入、多币种精确核算、退出规则管理与深套红灯预警'],
        ammo: ['弹药与出入金', '三层流动性管理与锁定汇率的本金出入金剥离'],
        knowhow: ['个人 Know-How 进化库', '沉淀自己的实战心法与踩坑教训，自动接入 MCP 行为防坑体检'],
        ledger: ['账本与 MCP 接入', '零依赖 CSV/Excel 导出、原子备份与 Claude Code / Cursor 零 API 费接入']
      },
      flow_p0: '事实底座与有效权重',
      flow_p1: 'N 席隔离盲评',
      flow_p2: 'R 号独立红队打假',
      flow_p3: '0 号拍板 + 4 档阶梯',
      md_debate_title: '现场召开 4 阶段隔离蜂群（V2.0 Swarm）',
      md_review_title: '决议事后复盘与四维棒球卡打分',
      md_wiz_title: '3 分钟定制你的 0 号总指挥（未来的自己）',
      md_wiz_hint: '诚实回答 4 个问题，自动生成专治你个人心魔的 Seat #0 提示词，只存在你的本机私有目录。',
      md_trade_title: '记录交易 / 平仓结算',
      md_cf_title: '记录外部出入金（锁定汇率、不扭曲收益）',
      md_kh_title: '新增 / 编辑个人 Know-How 心法',
      md_csv_title: 'CSV 一键导入持仓（兼容盈透 / 嘉信 / 通用券商导出）',
      md_csv_hint: '上传或粘贴至少包含 Symbol/代码 和 Qty/数量 的 CSV（可选均价、现价、币种、券商、定位），支持美股/港股(.HK)/A股(.SS/.SZ)/加密资产。',
      md_rule_title: '编辑持仓退出与复盘规则',
      md_recruit_title: '招募自定义顾问席位（无限扩编）',
      md_recruit_hint: '在默认 5 席外扩编专属专家流派（如量化期权、医疗生物、港股高息等）。新席位强制进入 5 场试用期（锁定 1.00x 乘数），经实盘验真后自动解锁动态加减权。',
      lbl_symbol: '标的代码',
      lbl_species: '标的物种（决定动态分权权重）',
      lbl_topic: '本次决策议题',
      lbl_emotion: '真实背景与当下情绪（供 0 号总指挥做心理防坑体检）',
      lbl_enable_redteam: '启用 R 号独立红队审计打假（触发 P0 最多补 1 轮 · 封顶 2 轮防死循环）',
      lbl_isolated_mode: '真·4 阶段隔离蜂群（隔离盲评 → 红队打假 → 0 号三句拍板 + 价格阶梯）',
      lbl_llm_opt: '可选：接入真实大模型（Ollama / LM Studio / OpenAI / DeepSeek，不填则运行离线 4 阶段蜂群推演）',
      lbl_llm_url: '接口地址 Base URL（留空即运行内置 4 阶段推演）',
      lbl_llm_model: '模型名称',
      lbl_llm_key: 'API 密钥（本地模型可留空，仅暂存浏览器内存）',
      lbl_include_sec: '自动附带 SEC EDGAR XBRL 真实自由现金流（美股）',
      lbl_outcome: '事后验真结果',
      lbl_price_after: '观察期后价格 / 涨跌幅',
      lbl_4d_scoring: 'V2.0 四维席位打分面板（提交即实时刷新棒球卡乘数）',
      lbl_4d_hint: '为参战席位逐一打分：方向分（-2 至 +2）、救命勋章（拦截致命坑 +1）、事实硬伤罚单（造假/算错 -1）。',
      lbl_best_seats: '最准顾问席位',
      lbl_lesson: '事后复盘教训（用于沉淀心法与微调权重）',
      lbl_name_zh: '席位名称（中文）',
      lbl_name_en: '席位名称（英文）',
      lbl_style_zh: '流派定位（中文）',
      lbl_style_en: '流派定位（英文）',
      lbl_rec_badge: '徽章短标签（中 / 英）',
      lbl_rec_color: '主题辨识色',
      lbl_rec_color_hint: '用于棒球卡与席位徽章标识',
      lbl_rec_weights: '4 大赛道基础权重配置（%）',
      lbl_w_safety: '安全垫',
      lbl_w_growth: '成长科技',
      lbl_w_momentum: '波段动量',
      lbl_w_bagholder: '深套结算',
      lbl_prompt_md: '系统提示词（Markdown — 仅存在本机私有目录，绝不污染开源默认模板）',
      lbl_currency: '币种',
      lbl_decision_source: '决策来源（用于实盘胜率归因剖析）',
      lbl_cash_acc: '关联现金账户（可选）',
      lbl_csv_file: '选择本地 CSV 文件',
      lbl_csv_mode: '导入方式',
      lbl_csv_paste: '或直接粘贴 CSV 文本',
      lbl_alert_status: '风控灯状态',
      lbl_take_profit: '止盈 / 减仓纪律',
      lbl_review_due: '下次复盘日期',
      lbl_kh_cat: '分类标签',
      lbl_kh_stage: '沉淀阶段',
      lbl_kh_title: '大白话心法标题',
      lbl_kh_detail: '底层原理与实战证据',
      lbl_kh_ex: '关联战例（可选）',
      opt_desk_growth: '高成长科技 / AI 龙头（1 号 0% 否决权）',
      opt_desk_safety: '安全垫 / 核心压舱石（3 号 0% 否决权）',
      opt_desk_momentum: '波段突破 / 催化弹性（1 号与 5 号 0% 否决权）',
      opt_desk_bagholder: '深套腰斩仓结算（强制空仓测试）',
      opt_grade_right: '验证对了 · 逻辑与结果吻合',
      opt_grade_wrong: '市场打脸 · 证明判断失误',
      opt_grade_neutral: '中性 / 持平',
      opt_grade_pending: '待事后验证',
      opt_tr_buy: '买入 / 加仓',
      opt_tr_sell: '卖出 / 减仓（按比例结算盈亏）',
      opt_tr_settle: '清仓结算（卖出 100%）',
      opt_tr_growth: '成长 / 波段',
      opt_tr_safety: '安全垫 / 核心',
      opt_cf_dep: '转入本金',
      opt_cf_wd: '提取资金',
      opt_kh_seed: '刚冒头（假设待验）',
      opt_kh_val: '实战已验证',
      opt_kh_core: '核心肌肉记忆',
      opt_kh_rev: '已修正 / 淘汰',
      opt_csv_merge: '与现有持仓合并',
      opt_csv_replace: '清空并替换现有持仓',
      opt_al_healthy: '健康正常',
      opt_al_watch: '重点观察',
      opt_al_red: '红灯 · 深套硬复盘',
      src_committee: '投委会审批',
      src_independent: '独立研究',
      src_tip: '熟人 / 群聊推荐',
      src_fomo_add: '情绪追高 / 盲补',
      wiz_q1: '1. 你的资金安全垫与这个投资账户的定位',
      wiz_q2: '2. 你投资中最容易反复踩坑的 2 个心魔/老毛病',
      wiz_q3: '3. 主业精力与睡眠红线（仓位过重的底线）',
      wiz_q4: '4. 上头时的自醒暗号（未来的你想对今天的自己喊哪句话）'
    },
    en: {
      nav_group_portfolio: 'Portfolio & Capital',
      nav_group_committee: 'Swarm & Governance',
      nav_overview: 'Overview',
      nav_positions: 'Positions',
      nav_ammo: 'Cash & Flows',
      nav_swarm: 'Swarm Arena',
      nav_debates: 'Decisions & Post-Mortem',
      nav_advisors: 'Scorecards & Seats',
      nav_knowhow: 'Know-How',
      nav_ledger: 'Ledger & MCP',
      btn_refresh: 'Refresh Live Quotes',
      btn_trade: '+ Trade',
      btn_import_csv: 'Import CSV',
      btn_convene: '+ Run 4-Stage Swarm',
      btn_open_arena: 'Open Swarm Arena',
      btn_view_scorecards: 'Scorecards',
      btn_view_all: 'View All →',
      btn_all_pos: 'Manage All →',
      btn_cashflow: '+ Deposit / Withdraw',
      btn_add_kh: '+ Add Principle',
      btn_copy: 'Copy Config',
      btn_export: 'Export Ledger (CSV / XLSX)',
      btn_cancel: 'Cancel',
      btn_save: 'Save',
      btn_run_save: 'Run 4-Stage Swarm & Open Arena',
      btn_save_grade: 'Save Grade & Recalculate Multipliers',
      btn_reset_default: 'Reset to Public Default',
      btn_save_prompt: 'Save Private Prompt',
      btn_gen_seat0: 'Generate & Save Seat #0',
      btn_save_trade: 'Save Trade',
      btn_csv_tpl: 'Download Sample CSV',
      btn_import_now: 'Import Positions',
      btn_swarm_replay: 'Step-by-Step Swarm Replay',
      btn_swarm_show_all: 'Show All Phases',
      btn_swarm_new: '+ Run New 4-Stage Swarm',
      btn_featured_p0: '🔥 Featured P0 Catch',
      btn_recruit: '+ Recruit Custom Seat',
      btn_confirm_recruit: 'Recruit Seat (Start Probation 0/5)',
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
      stat_best_seat: 'MVP Scorecard Seat',
      swarm_select_lbl: 'Select 4-Stage Swarm Case',
      debates_list_title: 'Committee Decision Audit Trail',
      debates_list_hint: 'Automatically tracks live price moves since every call. Click any row to inspect Seat #0 verdict, Seat R audit, price ladder, and 4D grading.',
      sc_title: 'Advisor Baseball Scorecards (Bayesian Dynamic Multipliers)',
      sc_desc: 'Multipliers range from 0.50x to 1.50x. Probation seats stay locked at 1.00x until 5 graded sessions prevent small-sample noise.',
      matrix_title: 'Dynamic Authority Weighting Matrix (Base → Effective Weight)',
      matrix_sub: 'Effective Weight = Normalize(Base Weight × Scorecard Multiplier). Zero-veto guardrails always stay 0%.',
      seats_roster_title: 'Active Committee Roster & Private Prompt Overlays',
      seats_roster_hint: 'Includes specialist seats (#1–#N) and Seat R Independent Red-Team auditor. Edit prompts privately or recruit new specialists.',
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
      mcp_title: '$0 Extra API Cost · Connect Claude Code / Cursor / Codex (V2.0 Swarm Tools)',
      mcp_desc: 'Point SEAT_ZERO_DATA_DIR to your private folder (never committed to Git). Your coding agent fetches live quotes, runs 4-stage isolated swarms, and updates scorecards directly.',
      export_title: 'Atomic Backups & Export',
      tx_title: 'Append-Only Trade Ledger',
      th_symbol: 'Symbol',
      th_platform: 'Platform',
      th_desk: 'Desk',
      th_source: 'Source',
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
      disclaimer: 'Seat Zero V2.0 is an open-source personal decision-governance framework (MIT). Not financial advice. Never connects to automated order execution.',
      page_titles: {
        overview: ['Overview', 'Portfolio net worth, dry powder tiers, V2.0 Swarm status, and real-money decision attribution.'],
        swarm: ['Swarm Arena · 4-Stage Pipeline', 'Phase 0 Fact Base & Effective Weights → Phase 1 Blind Seats → Phase 2 Seat R Red-Team Audit → Phase 3 Seat #0 Verdict & Price Ladder.'],
        debates: ['Decisions & Post-Mortem', 'Expose decision-source leakage behind high win rates, track post-call price moves, and run 4D scorecard grading.'],
        advisors: ['Scorecards & Seats', 'Bayesian performance multipliers, unlimited custom specialist recruitment, and Seat R red-team configuration.'],
        positions: ['All Positions', 'CSV portfolio import, multi-currency tracking, exit rules, and deep drawdown alerts.'],
        ammo: ['Cash & Flows', 'Three-tier liquidity management with strict FX-locked deposit/withdrawal separation.'],
        knowhow: ['Personal Know-How', 'Compound your own hard-won market principles and feed them into behavioral guardrails.'],
        ledger: ['Ledger & MCP Integration', 'Zero-dependency CSV/Excel export, atomic backups, and $0-API-cost MCP swarm integration.']
      },
      flow_p0: 'Fact Base & Effective Weights',
      flow_p1: 'N Blind Seats',
      flow_p2: 'Seat R Red-Team',
      flow_p3: 'Seat #0 + Ladder',
      md_debate_title: 'Run 4-Stage Isolated Swarm Committee',
      md_review_title: 'Grade Decision & Update Advisor Scorecards',
      md_wiz_title: 'Customize Your Seat #0 (Future Self Generator)',
      md_wiz_hint: 'Answer 4 honest questions to build a personalized Seat #0 Commander prompt stored strictly locally.',
      md_trade_title: 'Record Trade / Clean Settlement',
      md_cf_title: 'Record External Cash Flow',
      md_kh_title: 'Add / Edit Personal Know-How Principle',
      md_csv_title: 'Import Positions via CSV (IBKR / Schwab / Generic)',
      md_csv_hint: 'Upload or paste CSV rows containing at least Symbol and Qty (optional: AvgCost, Price, Currency, Platform, Desk, ExitRule).',
      md_rule_title: 'Edit Position Exit & Review Rules',
      md_recruit_title: 'Recruit Custom Advisor Seat',
      md_recruit_hint: 'Expand your committee beyond 5 specialists. New seats enter Probation (0/5 · 1.00x locked) until proven across 5 graded market sessions.',
      lbl_symbol: 'Ticker Symbol',
      lbl_species: 'Asset Species (Sets Dynamic Authority Weights)',
      lbl_topic: 'Decision Question',
      lbl_emotion: 'Honest Context & Emotional Trigger (for Seat #0 Pre-Flight Check)',
      lbl_enable_redteam: 'Enable Seat R Independent Red-Team Audit (max 1 targeted revision · capped at 2 rounds)',
      lbl_isolated_mode: '4-Stage Isolated Swarm (Blind seats → Red-Team → Seat #0 + Price Ladder)',
      lbl_llm_opt: 'Optional: Connect Live OpenAI-Compatible Endpoint (leave blank for instant 4-stage swarm simulation)',
      lbl_llm_url: 'Base URL (leave blank for built-in 4-stage simulation)',
      lbl_llm_model: 'Model Name',
      lbl_llm_key: 'API Key (optional for local Ollama / LM Studio; kept only in browser memory)',
      lbl_include_sec: 'Attach SEC EDGAR XBRL Real FCF (US equities)',
      lbl_outcome: 'Grading Result',
      lbl_price_after: 'Price / Move After Window',
      lbl_4d_scoring: 'V2.0 4D Advisor Scorecard Grading (Updates Multipliers Immediately)',
      lbl_4d_hint: 'Grade every seat on Direction (-2 to +2), Lifesaver Medal (+1 for blocking a major trap), and Fact Penalty (-1 for hallucinated / wrong claims).',
      lbl_best_seats: 'Most Accurate Advisors',
      lbl_lesson: 'Post-Mortem Lesson',
      lbl_name_zh: 'Seat Name (Chinese)',
      lbl_name_en: 'Seat Name (English)',
      lbl_style_zh: 'Style / Mandate (Chinese)',
      lbl_style_en: 'Style / Mandate (English)',
      lbl_rec_badge: 'Short Badge Tag (EN / ZH)',
      lbl_rec_color: 'Accent Color',
      lbl_rec_color_hint: 'Used for seat badge & scorecard accent bar',
      lbl_rec_weights: 'Base Track Weights (%) Across 4 Asset Species',
      lbl_w_safety: 'Safety',
      lbl_w_growth: 'Growth',
      lbl_w_momentum: 'Momentum',
      lbl_w_bagholder: 'Drawdown',
      lbl_prompt_md: 'System Prompt (Markdown — saved locally in private overlay, never mutates Git defaults)',
      lbl_currency: 'Currency',
      lbl_decision_source: 'Decision Source (Post-Mortem Tracking)',
      lbl_cash_acc: 'Linked Cash Account (optional)',
      lbl_csv_file: 'Choose CSV File',
      lbl_csv_mode: 'Import Mode',
      lbl_csv_paste: 'Or Paste CSV Rows Directly',
      lbl_alert_status: 'Alert Status',
      lbl_take_profit: 'Take Profit / Trim Rule',
      lbl_review_due: 'Next Review Date',
      lbl_kh_cat: 'Category',
      lbl_kh_stage: 'Stage',
      lbl_kh_title: 'Plain-English Principle',
      lbl_kh_detail: 'Why It Works / Battle Evidence',
      lbl_kh_ex: 'Battle Example (optional)',
      opt_desk_growth: 'High-Growth Tech / AI (Seat #1 0% Veto)',
      opt_desk_safety: 'Safety / Core Anchor (Seat #3 0% Veto)',
      opt_desk_momentum: 'Momentum Swing / Catalyst (Seats #1 & #5 0% Veto)',
      opt_desk_bagholder: 'Deep Drawdown Settlement (Empty-Hand Test)',
      opt_grade_right: 'Right · Process & Call Validated',
      opt_grade_wrong: 'Wrong · Market Proved Us Wrong',
      opt_grade_neutral: 'Neutral / Mixed',
      opt_grade_pending: 'Pending Review',
      opt_tr_buy: 'Buy / Add',
      opt_tr_sell: 'Sell / Trim (Proportional PnL)',
      opt_tr_settle: 'Full Settlement (Close 100%)',
      opt_tr_growth: 'Growth / Tactical',
      opt_tr_safety: 'Safety / Core',
      opt_cf_dep: 'Deposit (Add Principal)',
      opt_cf_wd: 'Withdraw (Remove Principal)',
      opt_kh_seed: 'Seed (Hypothesis)',
      opt_kh_val: 'Validated (Proven in Market)',
      opt_kh_core: 'Core Muscle Memory',
      opt_kh_rev: 'Revised / Retired',
      opt_csv_merge: 'Merge with existing positions',
      opt_csv_replace: 'Replace current positions',
      opt_al_healthy: 'Healthy',
      opt_al_watch: 'Watch',
      opt_al_red: 'Red · Deep Drawdown Audit',
      src_committee: 'Committee Approved',
      src_independent: 'Independent Research',
      src_tip: 'Tip / Social / Friend',
      src_fomo_add: 'FOMO Chase / Blind Add',
      wiz_q1: '1. Your Financial Cushion & Role of This Portfolio',
      wiz_q2: '2. Your Top 2 Behavioral Weaknesses in Investing',
      wiz_q3: '3. Career / Life Focus Boundary (Sleep Test)',
      wiz_q4: '4. Your Wake-Up Catchphrase (What Future You Says When Emotional)'
    }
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
    activeSwarmId: null,
    swarmVisiblePhase: 3,
    swarmReplayTimer: null,
    swarmReplaying: false,
    revGradesDraft: {},
    dashboard: null
  };

  const isStaticDemo = Boolean(window.SEAT_ZERO_STATIC_DEMO && window.SEAT_ZERO_DEMO_BUNDLE);
  let staticStore = null;

  function ensureRedTeamInList(list) {
    const arr = Array.isArray(list) ? list.map(a => ({ ...a })) : [];
    const hasRed = arr.some(a => a.id === 'seat-r-red-team' || a.role_type === 'red_team' || a.seat_no === 99);
    if (!hasRed) arr.push({ ...DEFAULT_RED_TEAM_ADVISOR });
    return arr;
  }

  function initStaticStore() {
    if (!isStaticDemo) return;
    const bundle = window.SEAT_ZERO_DEMO_BUNDLE;
    const advisors = ensureRedTeamInList(JSON.parse(JSON.stringify(bundle.advisors || [])));
    staticStore = {
      presetId: 'fomo_engineer',
      raw: JSON.parse(JSON.stringify(bundle.presets.fomo_engineer)),
      advisors,
      defaultAdvisors: JSON.parse(JSON.stringify(advisors)),
      weightMatrices: JSON.parse(JSON.stringify(bundle.weightMatrices || {}))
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

  function esc(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function clamp(min, max, val) {
    return Math.max(min, Math.min(max, val));
  }

  function round1(n) {
    return Math.round((Number(n) || 0) * 10) / 10;
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function inferRoleType(adv) {
    if (!adv) return 'specialist';
    if (['commander', 'specialist', 'red_team'].includes(adv.role_type)) return adv.role_type;
    if (adv.seat_no === 0 || adv.id === 'seat-00-future-self') return 'commander';
    if (adv.seat_no === 99 || adv.seat_no === -1 || adv.id === 'seat-r-red-team') return 'red_team';
    return 'specialist';
  }

  function inferSeatCode(adv) {
    if (adv?.seat_code) return String(adv.seat_code);
    const rt = inferRoleType(adv);
    if (rt === 'red_team') return 'R';
    return `#${adv?.seat_no ?? '?'}`;
  }

  function isDefaultSeat(seatId) {
    return [
      'seat-00-future-self',
      'seat-01-deep-value',
      'seat-02-macro-cycle',
      'seat-03-momentum-swing',
      'seat-04-asymmetric-odds',
      'seat-05-tech-compounder',
      'seat-r-red-team'
    ].includes(seatId);
  }

  function normalizeSeatKeyClient(raw, knownIds = new Set()) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (knownIds.has(s)) return s;
    if (/^seat-r-red-team$/i.test(s) || /(?:^|\s)seat\s*r(?:\s|·|$)|R\s*号|红队|red[\s_-]*team/i.test(s)) {
      return 'seat-r-red-team';
    }
    if (/^seat-\d+-/.test(s)) return s;
    const byNo = {
      0: 'seat-00-future-self',
      1: 'seat-01-deep-value',
      2: 'seat-02-macro-cycle',
      3: 'seat-03-momentum-swing',
      4: 'seat-04-asymmetric-odds',
      5: 'seat-05-tech-compounder',
      99: 'seat-r-red-team'
    };
    const m = s.match(/(?:seat\s*#?\s*|#\s*|)(\d+)\s*(?:号|·|\.|\s|$)/i);
    if (m && byNo[Number(m[1])]) return byNo[Number(m[1])];
    if (/deep\s*value|价值守门/i.test(s)) return byNo[1];
    if (/macro|宏观/i.test(s)) return byNo[2];
    if (/momentum|动量|波段/i.test(s)) return byNo[3];
    if (/asymmetric|odds|赔率/i.test(s)) return byNo[4];
    if (/compounder|科技复利|商业本质/i.test(s)) return byNo[5];
    if (/future\s*self|总指挥/i.test(s)) return byNo[0];
    return s;
  }

  function seatNameById(seatIdOrName) {
    const advisors = state.dashboard?.advisors || [];
    const known = new Set(advisors.map(a => a.id));
    const canon = normalizeSeatKeyClient(seatIdOrName, known);
    const found = advisors.find(a => a.id === canon || a.id === seatIdOrName || a.name_en === seatIdOrName || a.name_zh === seatIdOrName);
    if (found) return state.lang === 'zh' ? (found.name_zh || found.name_en) : (found.name_en || found.name_zh);
    return seatIdOrName || '';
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
    el._t = setTimeout(() => el.classList.add('hidden'), 3800);
  }

  function convertCurLocal(amt, fromCur, toCur, fx) {
    const v = Number(amt) || 0;
    const f = (fromCur || 'USD').toUpperCase();
    const to = (toCur || 'USD').toUpperCase();
    if (f === to) return v;
    const usdCny = Number(fx?.USD_CNY) || 7.18;
    const usdHkd = Number(fx?.USD_HKD) || 7.78;
    const eurUsd = Number(fx?.EUR_USD) || 1.05;
    const usd = f === 'USD' ? v : f === 'CNY' ? v / usdCny : f === 'HKD' ? v / usdHkd : f === 'EUR' ? v * eurUsd : v;
    return to === 'USD' ? usd : to === 'CNY' ? usd * usdCny : to === 'HKD' ? usd * usdHkd : to === 'EUR' ? usd / eurUsd : usd;
  }

  function parseEntryPriceLocal(rawPrice, fallbackNum) {
    if (typeof fallbackNum === 'number' && Number.isFinite(fallbackNum) && fallbackNum > 0) return fallbackNum;
    const m = String(rawPrice || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : null;
  }

  function normalizeDecisionSourceLocal(rawSource, noteText = '') {
    const s = String(rawSource || '').trim().toLowerCase();
    if (DECISION_SOURCES.includes(s)) return s;
    const hay = `${s} ${noteText || ''}`.toLowerCase();
    if (/fomo|chase|revenge|追高|补仓|盲补|上头/.test(hay)) return 'fomo_add';
    if (/tip|friend|group|chat|熟人|群聊|推荐|朋友|内幕/.test(hay)) return 'tip';
    if (/committee|seat|投委|蜂群|会诊/.test(hay)) return 'committee';
    return 'independent';
  }

  /* =====================================================================
   * CLIENT-SIDE V2.0 ENGINES (100% PARITY WITH lib/scorecard.js & lib/accounting.js)
   * ===================================================================== */

  function computeEffectiveWeightsClient(deskType = 'growth', advisors = [], scorecards = null, weightMatrices = {}) {
    const matrices = weightMatrices || {};
    const desk = matrices[deskType] ? deskType : 'growth';
    const baseMatrix = matrices[desk] || { label_zh: desk, label_en: desk, weights: {}, veto_note_zh: '', veto_note_en: '' };

    const bySeatIdCard = new Map();
    if (scorecards && Array.isArray(scorecards.seats)) {
      for (const c of scorecards.seats) bySeatIdCard.set(c.seat_id, c);
    } else if (scorecards && scorecards.by_id) {
      for (const [k, v] of Object.entries(scorecards.by_id)) bySeatIdCard.set(k, v);
    }

    const specialists = (advisors || [])
      .filter(a => inferRoleType(a) === 'specialist')
      .sort((a, b) => a.seat_no - b.seat_no);

    const baseWeightsByNo = {};
    const baseWeightsById = {};
    const multipliersById = {};
    const rawEntries = [];

    for (const adv of specialists) {
      let baseW;
      if (baseMatrix.weights && baseMatrix.weights[adv.seat_no] !== undefined) {
        baseW = Number(baseMatrix.weights[adv.seat_no]) || 0;
      } else if (adv.default_weights && adv.default_weights[desk] !== undefined) {
        baseW = Number(adv.default_weights[desk]) || 0;
      } else {
        baseW = DEFAULT_CUSTOM_WEIGHTS[desk] ?? 10;
      }
      const card = bySeatIdCard.get(adv.id);
      const mult = card && typeof card.multiplier === 'number' ? card.multiplier : 1.0;
      baseWeightsByNo[adv.seat_no] = baseW;
      baseWeightsById[adv.id] = baseW;
      multipliersById[adv.id] = mult;
      rawEntries.push({ adv, baseW, mult, weighted: baseW * mult });
    }

    const totalWeighted = rawEntries.reduce((acc, e) => acc + e.weighted, 0);
    const weightsByNo = {};
    const weightsById = {};

    if (totalWeighted > 0) {
      let sumRounded = 0;
      let maxIdx = -1;
      let maxVal = -1;
      const rounded = rawEntries.map((e, idx) => {
        const pct = round1((e.weighted / totalWeighted) * 100);
        sumRounded = round1(sumRounded + pct);
        if (e.weighted > maxVal) {
          maxVal = e.weighted;
          maxIdx = idx;
        }
        return pct;
      });
      const diff = round1(100 - sumRounded);
      if (maxIdx >= 0 && Math.abs(diff) > 0 && Math.abs(diff) <= 0.5) {
        rounded[maxIdx] = round1(rounded[maxIdx] + diff);
      }
      rawEntries.forEach((e, idx) => {
        weightsByNo[e.adv.seat_no] = rounded[idx];
        weightsById[e.adv.id] = rounded[idx];
      });
    } else {
      for (const e of rawEntries) {
        weightsByNo[e.adv.seat_no] = 0;
        weightsById[e.adv.id] = 0;
      }
    }

    return {
      desk,
      label_zh: baseMatrix.label_zh,
      label_en: baseMatrix.label_en,
      veto_note_zh: baseMatrix.veto_note_zh,
      veto_note_en: baseMatrix.veto_note_en,
      base_weights: baseWeightsByNo,
      base_weights_by_id: baseWeightsById,
      weights: weightsByNo,
      by_seat_id: weightsById,
      multipliers: multipliersById
    };
  }

  function computeScorecardsClient(sessions = [], advisors = [], weightMatrices = {}) {
    const advisorList = ensureRedTeamInList(advisors);
    const knownIds = new Set(advisorList.map(a => a.id));
    const statsMap = new Map();

    function ensureSeatStat(adv) {
      if (statsMap.has(adv.id)) return statsMap.get(adv.id);
      const roleType = inferRoleType(adv);
      const rec = {
        seat_id: adv.id,
        seat_no: typeof adv.seat_no === 'number' ? adv.seat_no : 99,
        seat_code: inferSeatCode(adv),
        role_type: roleType,
        name_en: adv.name_en || adv.name_zh || adv.id,
        name_zh: adv.name_zh || adv.name_en || adv.id,
        color: adv.color || '#1d4ed8',
        is_custom: Boolean(adv.is_custom),
        graded_sessions: 0,
        direction_score: 0,
        lifesaver_medals: 0,
        fact_penalties: 0,
        total_points: 0,
        wins: 0,
        losses: 0
      };
      statsMap.set(adv.id, rec);
      return rec;
    }

    for (const adv of advisorList) ensureSeatStat(adv);

    function getOrCreate(seatId) {
      if (statsMap.has(seatId)) return statsMap.get(seatId);
      const m = seatId.match(/^seat-(\d+)-/);
      const seatNo = seatId === 'seat-r-red-team' ? 99 : (m ? Number(m[1]) : 98);
      return ensureSeatStat({ id: seatId, seat_no: seatNo, name_en: seatId, name_zh: seatId, color: '#64748b' });
    }

    let totalGradedSessions = 0;
    for (const s of (sessions || [])) {
      const rev = s && s.review;
      if (!rev || !rev.status || rev.status === 'pending') continue;
      totalGradedSessions++;

      const explicitGrades = rev.seat_grades && typeof rev.seat_grades === 'object' && Object.keys(rev.seat_grades).length > 0
        ? rev.seat_grades
        : null;

      if (explicitGrades) {
        const seen = new Set();
        for (const [rawKey, rawGrade] of Object.entries(explicitGrades)) {
          const seatId = normalizeSeatKeyClient(rawKey, knownIds);
          if (!seatId || seen.has(seatId)) continue;
          seen.add(seatId);
          const rec = getOrCreate(seatId);
          const dir = clamp(-2, 2, Math.round(Number(rawGrade?.direction) || 0));
          const ls = (Number(rawGrade?.lifesaver) > 0 || rawGrade?.lifesaver === true) ? 1 : 0;
          const fpRaw = Number(rawGrade?.fact_penalty) || 0;
          const fp = (fpRaw < 0 || rawGrade?.fact_penalty === true) ? -1 : 0;

          rec.graded_sessions += 1;
          rec.direction_score += dir;
          rec.lifesaver_medals += ls;
          if (fp < 0) rec.fact_penalties += 1;
          rec.total_points += (dir + ls + fp);
          if (dir > 0 || ls > 0) rec.wins += 1;
          else if (dir < 0 || fp < 0) rec.losses += 1;
        }
      } else {
        const bestSet = new Set((rev.best_seats || []).map(x => normalizeSeatKeyClient(x, knownIds)).filter(Boolean));
        const cmd = getOrCreate('seat-00-future-self');
        cmd.graded_sessions += 1;
        const cmdDir = rev.status === 'right' ? 1 : (rev.status === 'wrong' ? -1 : 0);
        cmd.direction_score += cmdDir;
        cmd.total_points += cmdDir;
        if (cmdDir > 0) cmd.wins += 1; else if (cmdDir < 0) cmd.losses += 1;

        const participantIds = new Set();
        const stanceBySeat = new Map();
        for (const op of (s.opinions || [])) {
          const sid = normalizeSeatKeyClient(op.seat_id || op.role || (op.seat_no !== undefined ? `Seat #${op.seat_no}` : ''), knownIds);
          if (sid && sid !== 'seat-00-future-self') {
            participantIds.add(sid);
            stanceBySeat.set(sid, String(op.stance || 'neutral'));
          }
        }
        for (const b of bestSet) if (b !== 'seat-00-future-self') participantIds.add(b);
        for (const sid of participantIds) {
          const rec = getOrCreate(sid);
          rec.graded_sessions += 1;
          let dir = 0;
          if (bestSet.has(sid)) dir = 1;
          else if (rev.status === 'wrong' && stanceBySeat.get(sid) === s.decision_type) dir = -1;
          rec.direction_score += dir;
          rec.total_points += dir;
          if (dir > 0) rec.wins += 1; else if (dir < 0) rec.losses += 1;
        }
      }
    }

    const seats = Array.from(statsMap.values())
      .sort((a, b) => a.seat_no - b.seat_no)
      .map(rec => {
        const probation = rec.graded_sessions < PROBATION_THRESHOLD;
        let multiplier = 1.00;
        if (!probation) {
          const bayesianAvg = rec.total_points / (rec.graded_sessions + PRIOR_N);
          multiplier = clamp(0.50, 1.50, Number((1.0 + bayesianAvg * 0.35).toFixed(2)));
        }
        let tier = 'active';
        if (probation) tier = 'probation';
        else if (multiplier >= 1.25) tier = 'gold';
        else if (multiplier >= 0.85) tier = 'active';
        else if (multiplier >= 0.70) tier = 'yellow';
        else tier = 'red';

        const avgPoints = rec.graded_sessions > 0 ? round2(rec.total_points / rec.graded_sessions) : 0;
        const winRatePct = (rec.wins + rec.losses) > 0 ? round2((rec.wins / (rec.wins + rec.losses)) * 100) : null;
        return {
          ...rec,
          probation,
          probation_progress: `${rec.graded_sessions}/${PROBATION_THRESHOLD}`,
          avg_points: avgPoints,
          multiplier,
          tier,
          win_rate_pct: winRatePct
        };
      });

    const byId = {};
    for (const s of seats) byId[s.seat_id] = s;

    const effectiveMatrices = {};
    for (const desk of ['safety', 'growth', 'momentum', 'bagholder']) {
      effectiveMatrices[desk] = computeEffectiveWeightsClient(desk, advisorList, { seats, by_id: byId }, weightMatrices);
    }

    return {
      probation_threshold: PROBATION_THRESHOLD,
      total_graded_sessions: totalGradedSessions,
      seats,
      by_id: byId,
      effective_matrices: effectiveMatrices
    };
  }

  function computePostMortemClient(rawState, enrichedPositions, fx) {
    const buckets = new Map();
    for (const src of DECISION_SOURCES) {
      buckets.set(src, {
        source: src,
        trades: 0,
        wins: 0,
        losses: 0,
        win_rate_pct: null,
        realized_pnl_usd: 0,
        unrealized_pnl_usd: 0,
        net_pnl_usd: 0
      });
    }

    const buySourceBySymbol = new Map();
    let overallTrades = 0, overallWins = 0, overallLosses = 0;
    let overallRealizedUsd = 0, overallUnrealizedUsd = 0, grossPositiveUsd = 0;

    for (const tx of (rawState.transactions || [])) {
      const src = normalizeDecisionSourceLocal(tx.decision_source, `${tx.note || ''} ${tx.note_zh || ''} ${tx.quadrant || ''}`);
      if (tx.action === 'buy' && tx.symbol && !buySourceBySymbol.has(String(tx.symbol).toUpperCase())) {
        buySourceBySymbol.set(String(tx.symbol).toUpperCase(), src);
      }
      const realizedOrig = Number(tx.realized_pnl) || 0;
      const isRealized = ['sell', 'settle'].includes(tx.action) || Math.abs(realizedOrig) > 1e-6;
      if (isRealized) {
        const b = buckets.get(src);
        const pnlUsd = round2(convertCurLocal(realizedOrig, tx.currency || 'USD', 'USD', fx));
        b.trades += 1;
        b.realized_pnl_usd = round2(b.realized_pnl_usd + pnlUsd);
        b.net_pnl_usd = round2(b.net_pnl_usd + pnlUsd);
        overallRealizedUsd = round2(overallRealizedUsd + pnlUsd);
        overallTrades += 1;
        if (pnlUsd > 0) {
          b.wins += 1;
          overallWins += 1;
          grossPositiveUsd = round2(grossPositiveUsd + pnlUsd);
        } else if (pnlUsd < 0) {
          b.losses += 1;
          overallLosses += 1;
        }
      }
    }

    for (const pos of (enrichedPositions || [])) {
      const pnlUsd = round2(Number(pos.pnlUsd) || 0);
      const sym = String(pos.symbol || '').toUpperCase();
      const explicitPosSource = pos.decision_source || buySourceBySymbol.get(sym) || null;
      const src = explicitPosSource
        ? normalizeDecisionSourceLocal(explicitPosSource)
        : normalizeDecisionSourceLocal('', `${pos.stop_loss || ''} ${pos.stop_loss_zh || ''}`);
      const b = buckets.get(src);
      b.unrealized_pnl_usd = round2(b.unrealized_pnl_usd + pnlUsd);
      b.net_pnl_usd = round2(b.net_pnl_usd + pnlUsd);
      overallUnrealizedUsd = round2(overallUnrealizedUsd + pnlUsd);

      if (explicitPosSource || Math.abs(pnlUsd) >= 1) {
        b.trades += 1;
        overallTrades += 1;
        if (pnlUsd > 0) {
          b.wins += 1;
          overallWins += 1;
          grossPositiveUsd = round2(grossPositiveUsd + pnlUsd);
        } else if (pnlUsd < 0) {
          b.losses += 1;
          overallLosses += 1;
        }
      }
    }

    const bySource = DECISION_SOURCES.map(src => {
      const b = buckets.get(src);
      const decided = b.wins + b.losses;
      b.win_rate_pct = decided > 0 ? round2((b.wins / decided) * 100) : null;
      return b;
    });

    const decidedAll = overallWins + overallLosses;
    const overallWinRatePct = decidedAll > 0 ? round2((overallWins / decidedAll) * 100) : null;
    const overallNetPnlUsd = round2(overallRealizedUsd + overallUnrealizedUsd);
    const tipBucket = buckets.get('tip');
    const fomoBucket = buckets.get('fomo_add');
    const leakagePnlUsd = round2(tipBucket.net_pnl_usd + fomoBucket.net_pnl_usd);
    const disciplinePnlUsd = round2(buckets.get('committee').net_pnl_usd + buckets.get('independent').net_pnl_usd);
    const leakageLossAbs = leakagePnlUsd < 0 ? Math.abs(leakagePnlUsd) : 0;
    const profitBase = Math.max(grossPositiveUsd, disciplinePnlUsd > 0 ? disciplinePnlUsd : 0);
    const paradoxAlert = Boolean(
      overallWinRatePct !== null &&
      overallWinRatePct >= 55 &&
      leakageLossAbs > 0 &&
      (leakageLossAbs > 2000 || (profitBase > 0 && (leakageLossAbs / profitBase) > 0.40))
    );

    return {
      by_source: bySource,
      sources: {
        committee: buckets.get('committee'),
        independent: buckets.get('independent'),
        tip: tipBucket,
        fomo_add: fomoBucket
      },
      overall_trades: overallTrades,
      overall_wins: overallWins,
      overall_losses: overallLosses,
      overall_win_rate_pct: overallWinRatePct,
      overall_realized_pnl_usd: overallRealizedUsd,
      overall_unrealized_pnl_usd: overallUnrealizedUsd,
      overall_net_pnl_usd: overallNetPnlUsd,
      discipline_pnl_usd: disciplinePnlUsd,
      leakage_pnl_usd: leakagePnlUsd,
      paradox_alert: paradoxAlert
    };
  }

  /* =====================================================================
   * STATIC DEMO DASHBOARD & OFFLINE 4-STAGE SWARM ENGINE
   * ===================================================================== */

  function computeStaticDashboard() {
    const raw = staticStore.raw;
    const fx = raw.fx_reference || { USD_CNY: 7.18, USD_HKD: 7.78, HKD_CNY: 0.922, EUR_USD: 1.05 };
    const toUsd = (amt, cur) => convertCurLocal(amt, cur, 'USD', fx);

    let totalCashUsd = 0, instantAmmoUsd = 0, bankAmmoUsd = 0, livingReserveUsd = 0;
    const cashAccounts = (raw.cash_accounts || []).map(c => {
      const usd = round2(toUsd(c.amount, c.currency));
      totalCashUsd += usd;
      if (c.liquidity_tier === 'instant_ammo') instantAmmoUsd += usd;
      else if (c.liquidity_tier === 'living_reserve') livingReserveUsd += usd;
      else bankAmmoUsd += usd;
      return { ...c, usd, cny: round2(usd * fx.USD_CNY) };
    });

    let totalRiskUsd = 0, safetyUsd = 0, growthUsd = 0, totalPnlUsd = 0, redCount = 0;
    const posBySym = new Map();
    const positions = (raw.positions || []).filter(p => p.qty > 1e-8).map(p => {
      const curPx = p.snapshot_price || p.avg_cost;
      const valOrig = round2(p.qty * curPx);
      const pnlOrig = round2((curPx - p.avg_cost) * p.qty);
      const pnlPct = p.avg_cost > 0 ? round2(((curPx - p.avg_cost) / p.avg_cost) * 100) : 0;
      const valUsd = round2(toUsd(valOrig, p.currency));
      const pnlUsd = round2(toUsd(pnlOrig, p.currency));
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
        currentValCny: round2(valUsd * fx.USD_CNY),
        pnlOrig,
        pnlUsd,
        pnlCny: round2(pnlUsd * fx.USD_CNY),
        pnlPct,
        isLive: false,
        quoteSource: 'DEMO',
        isRed
      };
      posBySym.set(row.symbol.toUpperCase(), row);
      return row;
    });

    const totalAllUsd = round2(totalCashUsd + totalRiskUsd);
    const investableUsd = round2(totalAllUsd - livingReserveUsd);
    positions.forEach(p => { p.weightPct = totalAllUsd > 0 ? round2((p.currentValUsd / totalAllUsd) * 100) : 0; });
    positions.sort((a, b) => b.currentValUsd - a.currentValUsd);

    const flows = raw.cash_flows || [];
    const netDepositedUsd = round2(flows.reduce((a, cf) => {
      const locked = typeof cf.amount_usd === 'number' ? cf.amount_usd : toUsd(cf.amount, cf.currency);
      return a + (cf.type === 'withdraw' ? -locked : locked);
    }, 0));
    const realizedTotalUsd = round2((raw.transactions || []).reduce((acc, tx) => {
      const rp = Number(tx.realized_pnl) || 0;
      return acc + (rp ? toUsd(rp, tx.currency || 'USD') : 0);
    }, 0));
    const hasInitial = flows.some(cf => cf.is_initial === true || /init|start|baseline/i.test(`${cf.id || ''} ${cf.note || ''}`));
    const totalInvestmentGainUsd = (hasInitial && netDepositedUsd > 0)
      ? round2(totalAllUsd - netDepositedUsd)
      : round2(totalPnlUsd + realizedTotalUsd);
    const totalInvestmentGainPct = (hasInitial && netDepositedUsd > 0)
      ? round2((totalInvestmentGainUsd / netDepositedUsd) * 100)
      : 0;

    const nowMs = Date.now();
    const sessions = (raw.committee_sessions || []).map(s => {
      const sym = String(s.symbol || '').toUpperCase();
      const entry = parseEntryPriceLocal(s.price_at_decision, s.entry_price_num);
      const pos = posBySym.get(sym);
      const curPx = pos ? pos.currentPrice : null;
      const movePct = (entry && curPx) ? round2(((curPx - entry) / entry) * 100) : null;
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
    const deltaVsPrevUsd = prev ? round2(totalAllUsd - prev.total_all_usd) : 0;
    const deltaVsPrevPct = prev && prev.total_all_usd > 0 ? round2((deltaVsPrevUsd / prev.total_all_usd) * 100) : 0;

    const scorecards = computeScorecardsClient(sessions, staticStore.advisors, staticStore.weightMatrices);
    const postMortem = computePostMortemClient(raw, positions, fx);

    return {
      meta: { schema_version: '2.0', preset_id: staticStore.presetId, profile: raw.profile, fx, sourceStatus: { crypto: 'demo', stocks: 'demo', fx: 'demo' } },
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
        realizedTotalUsd,
        riskRatioInvestablePct: investableUsd > 0 ? round2((totalRiskUsd / investableUsd) * 100) : 0,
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
        winRatePct: (right + wrong) > 0 ? round2((right / (right + wrong)) * 100) : null,
        leaderboard
      },
      scorecards,
      postMortem,
      advisors: staticStore.advisors,
      weightMatrices: staticStore.weightMatrices,
      presets: Object.values(window.SEAT_ZERO_DEMO_BUNDLE.presets).map(p => ({
        id: p.preset_id, title_zh: p.profile.title_zh, title_en: p.profile.title_en
      })),
      backups: [],
      runtime: { demoMode: true, version: '2.0.0', dataDir: 'Browser Memory (Static V2.0 Demo)', xlsxAvailable: false }
    };
  }

  function runStaticSwarmSimulation(body) {
    const raw = staticStore.raw;
    const sym = String(body.symbol || 'NVDA').trim().toUpperCase();
    const desk = body.desk_type || 'growth';
    const enableRedTeam = body.enable_red_team !== false;
    const txt = `${body.topic || ''} ${body.background || ''}`.toLowerCase();

    const recentSell = (raw.transactions || []).some(tx => ['sell', 'settle'].includes(tx.action) && String(tx.symbol || '').toUpperCase() === sym);
    const pos = (raw.positions || []).find(p => String(p.symbol || '').toUpperCase() === sym && p.qty > 0);
    const deepLoss = pos && pos.avg_cost > 0 && ((pos.snapshot_price - pos.avg_cost) / pos.avg_cost) <= -0.3;

    const fomo = recentSell || /fomo|卖飞|追高|chasing|missed|冲|翻倍|暴涨/.test(txt);
    const bag = deepLoss || /套|亏|腰斩|回本|bag|down|割/.test(txt) || desk === 'bagholder';
    const dType = bag ? 'sell' : (fomo ? 'no_buy' : 'buy');

    const inferredCur = pos?.currency || (sym.endsWith('.HK') ? 'HKD' : /\.(SH|SS|SZ)$/.test(sym) ? 'CNY' : 'USD');
    const pxNum = pos ? Number(pos.snapshot_price) : 100;
    const curSym = inferredCur === 'USD' ? '$' : (inferredCur === 'CNY' ? '¥' : `${inferredCur} `);
    const pxStr = pos ? `${curSym}${pxNum}` : `${curSym}${pxNum} (Sim)`;

    const scorecards = computeScorecardsClient(raw.committee_sessions || [], staticStore.advisors, staticStore.weightMatrices);
    const eff = scorecards.effective_matrices[desk] || scorecards.effective_matrices.growth;
    const specialists = staticStore.advisors.filter(a => inferRoleType(a) === 'specialist').sort((a, b) => a.seat_no - b.seat_no);

    const opinions = specialists.map(a => {
      const wEff = eff?.by_seat_id?.[a.id] ?? 0;
      const wBase = eff?.base_weights_by_id?.[a.id] ?? 0;
      let stance = 'neutral';
      let shortEn = '';
      let shortZh = '';

      if (a.seat_no === 1) {
        stance = bag ? 'sell' : (desk === 'safety' && !fomo ? 'buy' : 'no_buy');
        shortEn = `[Eff ${wEff}% · Base ${wBase}%] Demand ex-SBC free cash flow cushion at ${pxStr}; reject paying peak-cycle multiples without downside floor.`;
        shortZh = `[有效权重 ${wEff}% · 基础 ${wBase}%] 要求在 ${pxStr} 看到扣 SBC 真实自由现金流安全边际，拒绝为周期高点估值买单。`;
      } else if (a.seat_no === 2) {
        stance = fomo ? 'no_buy' : (desk === 'safety' ? 'buy' : 'neutral');
        shortEn = `[Eff ${wEff}% · Base ${wBase}%] Rates and liquidity pendulum remain selective; reserve dry powder for macro dislocations.`;
        shortZh = `[有效权重 ${wEff}% · 基础 ${wBase}%] 利率与流动性环境依然偏紧，只在宏观错杀时动用主力弹药。`;
      } else if (a.seat_no === 3) {
        stance = bag ? 'sell' : (fomo ? 'buy' : 'buy');
        shortEn = fomo
          ? `[Eff ${wEff}% · Base ${wBase}%] Strong breakout tape on ${sym}; consider momentum chase with a tight -4% mechanical stop.`
          : `[Eff ${wEff}% · Base ${wBase}%] Tight base above 20/50-SMA; clean R/R pivot if volume expands on breakout.`;
        shortZh = fomo
          ? `[有效权重 ${wEff}% · 基础 ${wBase}%] ${sym} 强势突破吸引趋势资金，主张顺势追进并设 -4% 紧止损。`
          : `[有效权重 ${wEff}% · 基础 ${wBase}%] 缩量贴近 20/50 日均线整理，若放量突破则盈亏比清晰。`;
      } else if (a.seat_no === 4) {
        stance = bag ? 'sell' : (fomo ? 'no_buy' : 'neutral');
        shortEn = `[Eff ${wEff}% · Base ${wBase}%] Crowded positioning skews near-term odds downward; wait for consensus reset or catalyst asymmetry.`;
        shortZh = `[有效权重 ${wEff}% · 基础 ${wBase}%] 一致预期偏拥挤导致短期赔率向下倾斜，等预期差重新拉开再出手。`;
      } else if (a.seat_no === 5) {
        stance = bag ? 'sell' : (fomo ? 'neutral' : 'buy');
        shortEn = `[Eff ${wEff}% · Base ${wBase}%] 5-year moat test: durable franchise worth owning through volatility, but never chase green candles blindly.`;
        shortZh = `[有效权重 ${wEff}% · 基础 ${wBase}%] 五年护城河检验通过，值得长期陪伴，但绝不在情绪阳线上追买。`;
      } else {
        // Dynamically recruited custom seats (#6+)
        stance = bag ? 'sell' : (fomo ? 'no_buy' : 'buy');
        shortEn = `[Eff ${wEff}% · Probation 1.00x] Custom Mandate (${a.style_en || a.name_en}): independent specialist review on ${sym} recommends disciplined sizing and explicit invalidation.`;
        shortZh = `[有效权重 ${wEff}% · 试用期 1.00x] 自定义流派（${a.style_zh || a.name_zh}）：对 ${sym} 独立复核认为须严守双向门仓位与明文证伪止损。`;
      }

      return {
        seat_no: a.seat_no,
        seat_id: a.id,
        role: a.name_en,
        role_zh: a.name_zh,
        weight: wEff,
        base_weight: wBase,
        stance,
        short: shortEn,
        short_zh: shortZh
      };
    });

    // Phase 2: Seat R Independent Red-Team Audit
    let redTeam = null;
    let roundsExecuted = 1;
    if (enableRedTeam) {
      if (fomo) {
        roundsExecuted = 2;
        redTeam = {
          seat_id: 'seat-r-red-team',
          verdict: 'blocked_p0',
          p0_count: 1,
          summary: `Caught 1 P0 risk flaw in Seat #3's momentum chase pitch and triggered Round 2 targeted correction (hard-capped at 2 rounds). Overnight gap risk invalidates tight -4% stops while post-sale FOMO flag is active.`,
          summary_zh: `抓出 3 号席追高方案中 1 项 P0 级硬伤并触发第 2 轮定向纠偏（封顶 2 轮防死循环）：高波动标的极易隔夜跳空击穿 -4% 紧止损，且与卖飞 FOMO 行为红灯直接冲突。`,
          findings: [
            {
              severity: 'P0',
              target_seat: 'seat-03-momentum-swing',
              claim: `Chase ${sym} breakout now with a tight -4% stop-loss for clean risk control.`,
              claim_zh: `此刻顺势追买 ${sym} 突破，并用 -4% 紧止损锁定下行风险。`,
              correction: `Overnight event/earnings gaps routinely exceed 6%–9%, turning mechanical tight stops into slippage traps; wait for mean reversion near 20-SMA.`,
              correction_zh: `财报与事件催化常造成 6%–9% 隔夜跳空，紧止损存在严重滑点失效风险；应等待回踩 20 日均线低吸。`
            }
          ],
          triggered_revision: true,
          revision_note: 'Round 2 targeted correction executed (hard-capped at 2 rounds): Seat #3 downgraded stance from BUY to WAIT.',
          revision_note_zh: '已触发第 2 轮定向纠偏（封顶 2 轮防死循环）：3 号席修正立场为观望，等待回踩买点。'
        };
      } else if (bag) {
        roundsExecuted = 2;
        redTeam = {
          seat_id: 'seat-r-red-team',
          verdict: 'blocked_p0',
          p0_count: 1,
          summary: `Flagged 1 P0 behavioral anchor trap: holding ${sym} merely to wait for breakeven violates the Empty-Hand Test. Triggered Round 2 capital-reallocation audit (capped at 2 rounds).`,
          summary_zh: `捕获 1 项 P0 级沉没成本陷阱：仅因“等回本”继续死扛 ${sym} 违背空仓测试。已触发第 2 轮资金效率重算（封顶 2 轮防死循环）。`,
          findings: [
            {
              severity: 'P0',
              target_seat: 'seat-01-deep-value',
              claim: `Book value looks optically cheap after deep drawdown; wait passively for recovery.`,
              claim_zh: `深跌后账面估值看似便宜，可被动等待反转回本。`,
              correction: `Cash burn and dilution erode intrinsic value per share; every dollar trapped here forfeits 4.5% risk-free yield plus cleaner compounders.`,
              correction_zh: `持续烧钱与增发稀释正在侵蚀每股内在价值，资金死锁同时损失 4.5% 无风险利息与优质复利机会。`
            }
          ],
          triggered_revision: true,
          revision_note: 'Round 2 targeted correction completed (capped at 2 rounds): unanimous shift to decisive trim/settlement ladder.',
          revision_note_zh: '第 2 轮定向纠偏完成（封顶 2 轮防死循环）：全员收敛为果断减仓/结算阶梯。'
        };
      } else {
        redTeam = {
          seat_id: 'seat-r-red-team',
          verdict: 'clean',
          p0_count: 0,
          summary: `Audit passed with 0 P0 fabrication flags on ${sym}. Behavioral guardrails are clean; verified position sizing stays inside the 18% sleep-test boundary.`,
          summary_zh: `对 ${sym} 完成独立审计：0 项 P0 级事实硬伤，行为红灯体检全绿，确认试仓比例严守 18% 睡眠红线。`,
          findings: [],
          triggered_revision: false,
          revision_note: 'Single round clean pass — no revision round required.',
          revision_note_zh: '首轮零硬伤放行，无需二轮纠偏。'
        };
      }
    }

    const buyLow = +(pxNum * 0.90).toFixed(2);
    const buyHigh = +(pxNum * 0.95).toFixed(2);
    const stopPx = +(pxNum * 0.84).toFixed(2);
    const trimPx = +(pxNum * 1.12).toFixed(2);

    const priceLadder = {
      buy_zone: bag
        ? `No new buys on ${sym}. Only reconsider after 2 consecutive cash-flow positive quarters.`
        : `${curSym}${buyLow}–${curSym}${buyHigh} (pullback to 20/50-day SMA support band), max 3% starter tranche`,
      buy_zone_zh: bag
        ? `禁止给 ${sym} 补仓摊平。仅在连续 2 季经营现金流转正后重新立项。`
        : `${curSym}${buyLow}–${curSym}${buyHigh}（缩量回踩 20/50 日均线支撑区），单批上限 3% 双向门`,
      catalyst_trigger: bag
        ? `Trim 50% immediately; exit remaining shares on any dead-cat bounce toward ${curSym}${trimPx}`
        : `Next quarterly revenue & margin guidance beats consensus while volume confirms accumulation`,
      catalyst_trigger_zh: bag
        ? `立即先砍半仓回笼弹药；若反抽至 ${curSym}${trimPx} 区间彻底清仓结算`
        : `下一季营收与毛利率指引超预期，且放量确认机构承接`,
      invalidation_stop: bag
        ? `Hard exit 100% if weekly closes below ${curSym}${stopPx} with zero breakeven hesitation`
        : `Cut or trim 50% if weekly closes below ${curSym}${stopPx} or core thesis metric deteriorates`,
      invalidation_stop_zh: bag
        ? `周线收破 ${curSym}${stopPx} 无条件 100% 清仓，严禁幻想回本`
        : `若放量周线跌破 ${curSym}${stopPx} 或核心基本面指标转弱，果断减半止损`,
      cash_opportunity_cost: `Unspent dry powder earns ~4.5% risk-free in T-Bill/MMF while preserving fat-pitch crash optionality`,
      cash_opportunity_cost_zh: `未出手活子弹放美债货基稳赚 ~4.5% 无风险收益，同时保留暴跌抄底期权`
    };

    const session = {
      id: 'ic_' + Date.now(),
      date: new Date().toISOString().slice(0, 10),
      time_iso: new Date().toISOString(),
      symbol: sym,
      entry_price_num: pxNum,
      entry_currency: inferredCur,
      price_at_decision: pxStr,
      topic: body.topic,
      topic_zh: body.topic,
      background: body.background || '',
      background_zh: body.background || '',
      desk,
      debate_mode: 'swarm_4stage',
      rounds_executed: roundsExecuted,
      decision_type: dType,
      action: bag ? 'SELL · Empty-Hand Settlement' : fomo ? 'PASS · FOMO Blocked by Red-Team' : 'BUY · 2–3% Two-Way Door',
      action_zh: bag ? '果断结算 · 空仓测试' : fomo ? '不买 · 红队拦截 FOMO 追高' : '小仓试错 · 2%–3% 双向门',
      verdict: bag
        ? `SELL / HALVE ${sym}. Stop disguising sunk-cost fear as long-term conviction — Seat R confirmed capital lock-up destroys opportunity cost. Execute the exit ladder calmly.`
        : fomo
        ? `PASS on ${sym} (${pxStr}). Seat R flagged Seat #3's tight-stop chase as P0 risk while Post-Sale FOMO fired. Wait for the ${curSym}${buyLow}–${curSym}${buyHigh} buy zone.`
        : `BUY a 2–3% starter tranche on ${sym} inside the ladder. Seat R audit cleared 0 P0 issues and effective scorecard weights support asymmetric entry with hard stop at ${curSym}${stopPx}.`,
      verdict_zh: bag
        ? `结论：果断清理或砍半 ${sym}。别拿“长线信仰”掩盖不敢认亏，R 号红队确认资金死锁正在吞噬机会成本，按下方结算阶梯冷静执行。`
        : fomo
        ? `结论：今天不买 ${sym}（参考 ${pxStr}）。R 号红队已拦截 3 号席的紧止损追高 P0 风险，且触发卖飞 FOMO 红灯，耐心等待 ${curSym}${buyLow}–${curSym}${buyHigh} 估值买点。`
        : `结论：可按阶梯建 2%–3% 双向门底仓。R 号红队审计零硬伤放行，棒球卡有效权重支持高赔率介入，同时写死 ${curSym}${stopPx} 证伪止损。`,
      commander_reason: `4-Stage Swarm (${specialists.length} blind seats + Seat R audit, ${roundsExecuted} round${roundsExecuted > 1 ? 's' : ''}). ${eff?.veto_note_en || ''}`,
      commander_reason_zh: `4 阶段隔离蜂群（${specialists.length} 席盲评 + R 号独立红队，共 ${roundsExecuted} 轮）。${eff?.veto_note_zh || ''}`,
      review_target_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      opinions,
      red_team: redTeam,
      price_ladder: priceLadder,
      review: { status: 'pending', reviewed_at: '', price_after: '', best_seats: [], seat_grades: {}, note: '', note_zh: '' }
    };

    raw.committee_sessions = [session, ...(raw.committee_sessions || [])];
    return { ok: true, session };
  }

  /* =====================================================================
   * UNIFIED API LAYER (LIVE NODE SERVER + STATIC DEMO PARITY)
   * ===================================================================== */

  async function api(url, method = 'GET', body = null) {
    if (isStaticDemo) return handleStaticApi(url, method, body);
    const res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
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
      const updated = {
        ...body,
        role_type: body.role_type || inferRoleType(body),
        seat_code: body.seat_code || inferSeatCode(body),
        is_custom: true
      };
      if (idx >= 0) {
        staticStore.advisors[idx] = updated;
      } else {
        staticStore.advisors.push(updated);
        if (updated.default_weights) {
          for (const desk of ['safety', 'growth', 'momentum', 'bagholder']) {
            if (staticStore.weightMatrices[desk]?.weights) {
              staticStore.weightMatrices[desk].weights[updated.seat_no] = Number(updated.default_weights[desk]) || 0;
            }
          }
        }
      }
      return { ok: true, advisor: updated };
    }

    if ((url === '/api/advisors/delete' && method === 'POST') || (url.startsWith('/api/advisors/') && method === 'DELETE')) {
      const targetId = body?.id || decodeURIComponent(url.replace('/api/advisors/', ''));
      const found = staticStore.advisors.find(a => a.id === targetId);
      if (found && !isDefaultSeat(found.id)) {
        staticStore.advisors = staticStore.advisors.filter(a => a.id !== targetId);
        for (const desk of ['safety', 'growth', 'momentum', 'bagholder']) {
          if (staticStore.weightMatrices[desk]?.weights) {
            delete staticStore.weightMatrices[desk].weights[found.seat_no];
          }
        }
      }
      return { ok: true, deleted: true, id: targetId };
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
          ? '静态单文件预览页无法跨源代理本地/远程 LLM。请运行 node server.js 启动本地服务，或通过 Claude Code / Cursor MCP 零费用接入。'
          : 'Static HTML preview cannot proxy live LLM APIs (browser CORS). Run `node server.js` locally to connect Ollama/OpenAI, or use MCP with Claude Code/Cursor at $0 extra cost.');
      }
      return runStaticSwarmSimulation(body);
    }

    if (url === '/api/committee/review') {
      const item = (raw.committee_sessions || []).find(s => s.id === body.id);
      if (item) {
        item.review = {
          status: body.status,
          reviewed_at: body.status === 'pending' ? '' : new Date().toISOString().slice(0, 10),
          price_after: body.price_after || '',
          best_seats: body.best_seats || [],
          seat_grades: body.seat_grades || {},
          note: body.note || '',
          note_zh: body.note || ''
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
      const decisionSource = normalizeDecisionSourceLocal(body.decision_source, body.note);
      if (body.action === 'buy') {
        if (body.cashAccountId) {
          const acc = raw.cash_accounts.find(c => c.id === body.cashAccountId);
          if (acc) {
            const need = convertCurLocal(qty * px, tradeCur, acc.currency, fx);
            if (acc.amount + 1e-6 < need) {
              throw new Error(`Insufficient cash in ${acc.name}: need ${acc.currency} ${round2(need)}, available ${acc.currency} ${round2(acc.amount)}`);
            }
            acc.amount = round2(acc.amount - need);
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
            decision_source: decisionSource,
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
        realized = round2((pxPos - p.avg_cost) * sq);
        p.qty = +(p.qty - sq).toFixed(8);
        p.snapshot_price = pxPos;
        if (body.cashAccountId) {
          const acc = raw.cash_accounts.find(c => c.id === body.cashAccountId);
          if (acc) acc.amount = round2(acc.amount + convertCurLocal(sq * pxPos, p.currency, acc.currency, fx));
        }
      }
      raw.transactions = [{
        id: 'tx_' + Date.now(), time_iso: new Date().toISOString(), action: body.action,
        symbol: sym, name: sym, qty: executedQty, price: px, currency: p.currency,
        amount: round2(executedQty * px), realized_pnl: realized,
        decision_source: decisionSource, note: body.note || '', note_zh: body.note || ''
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
        amount_usd: round2(convertCurLocal(amt, acc.currency, 'USD', fx)),
        note: body.note || '', note_zh: body.note || ''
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
        title: body.title, title_zh: body.title,
        detail: body.detail || '', detail_zh: body.detail || '',
        examples: body.examples || '', examples_zh: body.examples || ''
      }, ...(raw.know_how || [])];
      return { ok: true };
    }

    if (url === '/api/knowhow/delete') {
      raw.know_how = (raw.know_how || []).filter(x => x.id !== body.id);
      return { ok: true };
    }

    return { ok: true };
  }

  /* =====================================================================
   * NORMALIZATION HELPERS (ENSURES BACKWARD COMPATIBILITY WITH ANY BACKEND)
   * ===================================================================== */

  function getNormalizedScorecards(d) {
    if (d?.scorecards && Array.isArray(d.scorecards.seats) && d.scorecards.seats.length > 0) {
      return d.scorecards;
    }
    return computeScorecardsClient(d?.committeeSessions || [], d?.advisors || [], d?.weightMatrices || {});
  }

  function getNormalizedPostMortem(d) {
    if (d?.postMortem && Array.isArray(d.postMortem.by_source)) return d.postMortem;
    if (d?.post_mortem && Array.isArray(d.post_mortem.by_source)) return d.post_mortem;
    return computePostMortemClient({ transactions: d?.transactions || [] }, d?.positions || [], d?.meta?.fx || { USD_CNY: 7.18, USD_HKD: 7.78, EUR_USD: 1.05 });
  }

  function formatTierBadge(card) {
    const isZh = state.lang === 'zh';
    if (!card) return { cls: 'probation', text: isZh ? '🧪 试用期 0/5' : '🧪 PROBATION 0/5' };
    const tier = card.tier || (card.probation ? 'probation' : 'active');
    if (tier === 'probation') {
      return { cls: 'probation', text: isZh ? `🧪 试用期 ${card.probation_progress || '0/5'}` : `🧪 PROBATION ${card.probation_progress || '0/5'}` };
    }
    if (tier === 'gold' || tier === 'gold_mvp') {
      return { cls: 'gold', text: isZh ? '🏆 金牌 MVP' : '🏆 GOLD MVP' };
    }
    if (tier === 'active') {
      return { cls: 'active', text: isZh ? '✅ 正常服役' : '✅ ACTIVE' };
    }
    if (tier === 'yellow') {
      return { cls: 'yellow', text: isZh ? '⚠️ 黄牌降权' : '⚠️ YELLOW' };
    }
    return { cls: 'red', text: isZh ? '🔴 红牌停赛' : '🔴 BENCHED' };
  }

  function multPillClass(card) {
    if (!card || card.probation) return '';
    if (card.multiplier >= 1.25) return 'gold';
    if (card.multiplier >= 0.85) return 'green';
    if (card.multiplier >= 0.70) return 'amber';
    return 'red';
  }

  const KH_CATEGORY_ZH = {
    'Behavior & Sizing': '行为与仓位',
    'Exit Discipline': '退出与结算纪律',
    'Process & Poker Odds': '流程与赔率思维',
    'Attribution & Red Team': '归因与红队审计',
    'Valuation & Moat': '估值与护城河',
    'Macro & Liquidity': '宏观与流动性',
    'Risk & Sizing': '风控与仓位',
    'Capital Allocation': '资金配置',
    'Psychology & Discipline': '心理与纪律',
    'Position Management': '仓位管理',
    'Behavior': '行为纪律'
  };

  function translateKhCategory(kh) {
    if (!kh) return '';
    if (state.lang === 'zh') {
      if (kh.category_zh) return kh.category_zh;
      const raw = String(kh.category || '').trim();
      return KH_CATEGORY_ZH[raw] || raw;
    }
    return kh.category_en || kh.category || '';
  }

  function extractLadderField(ladder, baseKey) {
    if (!ladder || typeof ladder !== 'object') return '';
    const isZh = state.lang === 'zh';
    const direct = isZh
      ? (ladder[`${baseKey}_zh`] ?? ladder[baseKey] ?? ladder[`${baseKey}_en`])
      : (ladder[`${baseKey}_en`] ?? ladder[baseKey] ?? ladder[`${baseKey}_zh`]);
    if (direct === null || direct === undefined) return '';
    if (typeof direct === 'string' || typeof direct === 'number') return String(direct);
    if (typeof direct === 'object') {
      const picked = isZh
        ? (direct.trigger_zh || direct.text_zh || direct.label_zh || direct.note_zh || direct.value_zh || direct.trigger_en || direct.text || direct.label || direct.value || direct.price || direct.note)
        : (direct.trigger_en || direct.text_en || direct.label_en || direct.note_en || direct.value_en || direct.trigger_zh || direct.text || direct.label || direct.value || direct.price || direct.note);
      if (picked !== undefined && picked !== null && typeof picked !== 'object') return String(picked);
      const flat = Object.values(direct).filter(v => typeof v === 'string' || typeof v === 'number');
      return flat.join(' · ');
    }
    return String(direct);
  }

  function normalizeRedTeam(rt, roundsExecuted = 1, knownIds = new Set()) {
    if (!rt || typeof rt !== 'object') return null;
    const rawFindings = Array.isArray(rt.findings)
      ? rt.findings
      : (Array.isArray(rt.issues) ? rt.issues : []);
    const findings = rawFindings.map(f => {
      if (!f || typeof f !== 'object') return null;
      const sev = String(f.severity || (rt.has_p0 ? 'P0' : 'P1')).toUpperCase();
      const rawTargets = Array.isArray(f.target_seats)
        ? f.target_seats
        : (f.target_seat ? [f.target_seat] : []);
      const targetIds = rawTargets.map(x => normalizeSeatKeyClient(x, knownIds)).filter(Boolean);
      const claimEn = f.claim || f.issue || f.original_claim || '';
      const claimZh = f.claim_zh || f.issue_zh || f.original_claim_zh || claimEn;
      const corrEn = f.correction || f.correction_prompt || f.rebuttal || '';
      const corrZh = f.correction_zh || f.correction_prompt_zh || f.rebuttal_zh || corrEn;
      return {
        severity: sev,
        target_ids: targetIds,
        target_label: targetIds.length ? targetIds.map(seatNameById).join(', ') : (rawTargets.join(', ') || (state.lang === 'zh' ? '相关席位' : 'Target Seat')),
        claim: claimEn,
        claim_zh: claimZh,
        correction: corrEn,
        correction_zh: corrZh
      };
    }).filter(Boolean);

    const countedP0 = findings.filter(f => f.severity === 'P0').length;
    const p0Count = typeof rt.p0_count === 'number'
      ? rt.p0_count
      : (countedP0 > 0 ? countedP0 : (rt.has_p0 ? 1 : 0));
    const triggeredRevision = Boolean(
      rt.triggered_revision ||
      rt.revision_triggered ||
      (Number(roundsExecuted) || 1) >= 2
    );
    const summaryEn = rt.summary || rt.verdict_summary || '';
    const summaryZh = rt.summary_zh || rt.verdict_summary_zh || summaryEn;
    return {
      ...rt,
      p0_count: p0Count,
      triggered_revision: triggeredRevision,
      summary: summaryEn,
      summary_zh: summaryZh,
      findings
    };
  }

  function findFeaturedP0Session(sessions = []) {
    if (!sessions.length) return null;
    const norm = s => normalizeRedTeam(s.red_team, s.rounds_executed);
    const tier1 = sessions.find(s => {
      const rt = norm(s);
      return rt && rt.p0_count > 0 && rt.triggered_revision;
    });
    if (tier1) return tier1;
    const tier2 = sessions.find(s => {
      const rt = norm(s);
      return rt && rt.p0_count > 0;
    });
    if (tier2) return tier2;
    const tier3 = sessions.find(s => {
      const rt = norm(s);
      return rt && rt.findings.length > 0;
    });
    return tier3 || sessions[0];
  }

  function getSourceLabel(src) {
    const key = `src_${normalizeDecisionSourceLocal(src)}`;
    return t(key);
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

  /* =====================================================================
   * MASTER RENDER PIPELINE
   * ===================================================================== */

  function renderAll() {
    const d = state.dashboard;
    if (!d) return;
    d.advisors = ensureRedTeamInList(d.advisors || []);
    applyI18n();

    const demoBanner = document.getElementById('demoBanner');
    if (d.runtime?.demoMode || isStaticDemo) {
      demoBanner.classList.remove('hidden');
      document.getElementById('demoPillText').textContent = state.lang === 'zh' ? '互动预览 · V2.0' : 'INTERACTIVE DEMO · V2.0';
      document.getElementById('demoBannerDesc').textContent = state.lang === 'zh'
        ? '零安装预览 · 切换 3 套剧本：'
        : 'Zero-install preview · Switch personas:';
      document.getElementById('presetTabs').innerHTML = (d.presets || []).map(p => `
        <button class="preset-btn ${d.meta.preset_id === p.id ? 'active' : ''}" onclick="switchPreset('${esc(p.id)}')">
          ${esc(state.lang === 'zh' ? p.title_zh : p.title_en)}
        </button>
      `).join('');
    } else {
      demoBanner.classList.add('hidden');
    }

    const specialistsCount = d.advisors.filter(a => inferRoleType(a) === 'specialist').length;
    const hasRed = d.advisors.some(a => inferRoleType(a) === 'red_team');
    document.getElementById('navCntPos').textContent = d.positions.length;
    document.getElementById('navCntAmmo').textContent = d.cashAccounts.length;
    document.getElementById('navCntSwarm').textContent = state.lang === 'zh' ? '新' : 'NEW';
    document.getElementById('navCntDebates').textContent = d.committeeSessions.length;
    document.getElementById('navCntSeats').textContent = `1+${specialistsCount}${hasRed ? '+R' : ''}`;
    document.getElementById('navCntKH').textContent = d.knowHow.length;
    document.getElementById('fxUsdVal').textContent = Number(d.meta.fx.USD_CNY || 7.18).toFixed(3);
    document.getElementById('fxHkdVal').textContent = Number(d.meta.fx.USD_HKD || 7.78).toFixed(3);

    const statusPill = document.getElementById('quoteStatusPill');
    const isLive = d.meta.sourceStatus?.stocks === 'live' || d.meta.sourceStatus?.crypto === 'live';
    statusPill.classList.toggle('live', isLive || d.runtime?.demoMode);
    document.getElementById('quoteStatusText').textContent = d.runtime?.demoMode
      ? (state.lang === 'zh' ? 'V2.0 互动演示模式' : 'V2.0 Interactive Demo')
      : isLive
        ? (state.lang === 'zh' ? '实时行情已连接' : 'Live Quotes Connected')
        : (state.lang === 'zh' ? '本地快照模式' : 'Local Snapshot Mode');

    renderOverview(d);
    renderSwarmArena(d);
    renderDebates(d);
    renderAdvisors(d);
    renderPositions(d);
    renderAmmo(d);
    renderKnowHow(d);
    renderLedger(d);
  }

  /* =====================================================================
   * PAGE 1: OVERVIEW (+ V2.0 SWARM STATUS & POST-MORTEM ENTRY STRIP)
   * ===================================================================== */

  function renderOverview(d) {
    const k = d.kpi;
    const sc = getNormalizedScorecards(d);
    const pm = getNormalizedPostMortem(d);
    const isZh = state.lang === 'zh';

    // V2.0 Entry Strip
    const latest = d.committeeSessions[0];
    const featured = findFeaturedP0Session(d.committeeSessions || []);
    const featuredRt = featured ? normalizeRedTeam(featured.red_team, featured.rounds_executed) : null;
    const totalP0 = (d.committeeSessions || []).reduce((acc, s) => {
      const rt = normalizeRedTeam(s.red_team, s.rounds_executed);
      return acc + (rt ? rt.p0_count : 0);
    }, 0);
    const specCount = d.advisors.filter(a => inferRoleType(a) === 'specialist').length;
    const mvpSeat = [...(sc.seats || [])].filter(s => !s.probation).sort((a, b) => b.multiplier - a.multiplier)[0] || sc.seats?.[0];

    const discPnl = pm.discipline_pnl_usd || 0;
    const leakPnl = pm.leakage_pnl_usd || 0;
    const pmTitle = pm.paradox_alert
      ? (isZh ? '归因警报：高胜率掩盖了少数情绪/消息大亏' : 'Attribution Alert: High Win Rate Masks Leakage Losses')
      : (isZh ? '实盘决策来源归因剖析（4 大渠道）' : 'Decision-Source Attribution Post-Mortem');
    const pmDesc = pm.paradox_alert
      ? (isZh
          ? `整体胜率 ${pm.overall_win_rate_pct ?? '--'}%，纪律交易净赚 ${fmtMoney(discPnl, null, true)}，但听消息/追高单拖累 ${fmtMoney(leakPnl, null, true)}。`
          : `Overall win rate is ${pm.overall_win_rate_pct ?? '--'}% with ${fmtMoney(discPnl, null, true)} on disciplined trades, dragged by ${fmtMoney(leakPnl, null, true)} from tips & FOMO adds.`)
      : (isZh
          ? `已追踪 ${pm.overall_trades} 笔决策来源 · 纪律盘净盈亏 ${fmtMoney(discPnl, null, true)} · 情绪/消息盘 ${fmtMoney(leakPnl, null, true)}。`
          : `${pm.overall_trades} attributed ${pm.overall_trades === 1 ? 'trade' : 'trades'} · Disciplined PnL ${fmtMoney(discPnl, null, true)} · Tips & FOMO ${fmtMoney(leakPnl, null, true)}.`);

    const swarmHeadline = featured && featuredRt && featuredRt.p0_count > 0
      ? (isZh
          ? `${featured.symbol} · 红队抓出 ${featuredRt.p0_count} 项 P0 硬伤${featuredRt.triggered_revision ? '并触发第 2 轮定向纠偏' : ''}`
          : `${featured.symbol} · Seat R Caught ${featuredRt.p0_count} P0 ${featuredRt.p0_count === 1 ? 'Flaw' : 'Flaws'}${featuredRt.triggered_revision ? ' & Triggered Round 2' : ''}`)
      : (latest ? `${latest.symbol} · ${pickLang(latest, 'action')}` : (isZh ? '4 阶段隔离多 Agent 蜂群就绪' : '4-Stage Isolated Swarm Ready'));

    document.getElementById('ovSwarmBanner').innerHTML = `
      <div class="v2-entry-card v2-entry-swarm ${totalP0 > 0 ? 'has-p0' : ''}">
        <div style="flex:1;min-width:220px;">
          <div class="eyebrow">${isZh ? 'V2.0 4 阶段隔离蜂群 · 红队打假' : 'V2.0 4-STAGE ISOLATED SWARM · RED-TEAM AUDIT'}</div>
          <div class="v2-entry-title">${esc(swarmHeadline)}</div>
          <div class="v2-entry-meta">
            <span class="v2-chip blue">${isZh ? `席位 1+${specCount}+R` : `Roster 1+${specCount}+R`}</span>
            <span class="v2-chip ${totalP0 > 0 ? 'red' : 'green'}">${isZh ? `红队累计拦截 ${totalP0} 项 P0` : `Red-Team Caught ${totalP0} P0`}</span>
            ${mvpSeat ? `<span class="v2-chip amber">${isZh ? '最高乘数 ' : 'Top Mult '}${mvpSeat.seat_code} ${mvpSeat.multiplier.toFixed(2)}x</span>` : ''}
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="openSwarmArenaWithReplay()">${isZh ? '▶ 观看 4 阶段蜂群红队抓假实况 →' : '▶ Watch 4-Stage Swarm Catch P0 Hallucinations →'}</button>
        </div>
      </div>
      <div class="v2-entry-card v2-entry-pm ${pm.paradox_alert ? 'is-alert' : ''}">
        <div style="flex:1;min-width:210px;">
          <div class="eyebrow">${isZh ? '实盘胜率归因雷达' : 'POST-MORTEM RADAR'}</div>
          <div class="v2-entry-title">${esc(pmTitle)}</div>
          <div class="v2-entry-desc">${esc(pmDesc)}</div>
        </div>
        <button class="btn btn-secondary btn-sm" onclick="goPage('debates')">${isZh ? '查看归因剖析 →' : 'Inspect Attribution →'}</button>
      </div>
    `;

    // Portfolio KPIs
    document.getElementById('ovTotalAll').textContent = fmtMoney(k.totalAllUsd, k.totalAllCny);
    document.getElementById('ovInvestable').textContent = (isZh ? '作战盘 ' : 'Investable ') + fmtMoney(k.investableUsd, k.investableCny);
    const deltaSign = k.deltaVsPrevUsd >= 0 ? 'pos-val' : 'neg-val';
    document.getElementById('ovDeltaPrev').innerHTML = `${isZh ? '较上期 ' : 'vs Prev '}<strong class="${deltaSign}">${fmtMoney(k.deltaVsPrevUsd, k.deltaVsPrevCny, true)} (${k.deltaVsPrevPct >= 0 ? '+' : ''}${k.deltaVsPrevPct}%)</strong>`;

    const gainEl = document.getElementById('ovRealGain');
    gainEl.textContent = `${fmtMoney(k.totalInvestmentGainUsd, k.totalInvestmentGainCny, true)} (${k.totalInvestmentGainPct >= 0 ? '+' : ''}${k.totalInvestmentGainPct}%)`;
    gainEl.className = 'pnl-val tabular ' + (k.totalInvestmentGainUsd >= 0 ? 'pos-val' : 'neg-val');

    const redEl = document.getElementById('ovRedPill');
    redEl.textContent = k.redCount > 0
      ? (isZh ? `${k.redCount} 项深套待复盘 →` : `${k.redCount} deep drawdown review →`)
      : (isZh ? '当前 0 项深套红灯' : '0 deep drawdown alerts');
    redEl.style.color = k.redCount > 0 ? 'var(--red)' : 'var(--green)';

    document.getElementById('ovRiskPct').textContent = `${k.riskRatioInvestablePct}%`;
    document.getElementById('ovUnrealizedMini').textContent = (isZh ? '持仓浮盈亏 ' : 'Unrealized ') + fmtMoney(k.totalPnlUsd, k.totalPnlCny, true);

    const total = k.totalAllUsd || 1;
    const segs = [
      { lbl: isZh ? '安全垫核心' : 'Safety Core', v: k.safetyUsd, color: '#047857' },
      { lbl: isZh ? '成长/波段' : 'Growth/Tactical', v: k.growthUsd, color: '#1d4ed8' },
      { lbl: isZh ? '活子弹' : 'Instant Ammo', v: k.instantAmmoUsd, color: '#64748b' },
      { lbl: isZh ? '银行与生活储备' : 'Reserve Cash', v: k.bankAmmoUsd + k.livingReserveUsd, color: '#cbc7bc' }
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
    document.getElementById('ovGradedSub').textContent = isZh
      ? `对 ${cs.right} · 错 ${cs.wrong} · 待验 ${cs.pending}`
      : `${cs.right} right · ${cs.wrong} wrong · ${cs.pending} pending`;

    if (mvpSeat) {
      document.getElementById('ovTopSeat').textContent = isZh ? mvpSeat.name_zh : mvpSeat.name_en;
      document.getElementById('ovTopSeatSub').textContent = `${mvpSeat.multiplier.toFixed(2)}x · ${mvpSeat.graded_sessions} ${isZh ? '场验真' : 'graded'}`;
    } else {
      document.getElementById('ovTopSeat').textContent = isZh ? '等待首轮复盘' : 'Pending 1st Grade';
      document.getElementById('ovTopSeatSub').textContent = '';
    }

    const lt = latest?.live_tracking || {};
    const liveBadge = lt.move_pct != null
      ? `<span class="live-move-pill ${lt.move_pct >= 0 ? 'up' : 'down'}">${isZh ? '决策后 ' : 'Since call '}${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%</span>`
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
        <td><span class="tag-desk desk-${p.desk === 'safety' ? 'safety' : 'growth'}">${p.desk === 'safety' ? (isZh ? '安全垫' : 'Safety') : (isZh ? '成长/波段' : 'Growth')}</span></td>
        <td class="r tabular">${p.currency} ${p.currentPrice.toLocaleString()}</td>
        <td class="r tabular"><strong>${fmtMoney(p.currentValUsd, p.currentValCny)}</strong></td>
        <td class="r tabular">${p.weightPct}%</td>
        <td class="r tabular ${p.pnlUsd >= 0 ? 'pos-val' : 'neg-val'}">${fmtMoney(p.pnlUsd, p.pnlCny, true)} (${p.pnlPct >= 0 ? '+' : ''}${p.pnlPct}%)</td>
        <td style="font-size:11.5px;color:var(--ink-2);max-width:260px;">${esc(pickLang(p, 'stop_loss') || '—')}</td>
      </tr>
    `).join('');
  }

  /* =====================================================================
   * PAGE 2 (NEW V2.0): SWARM ARENA (4-STAGE ISOLATED PIPELINE)
   * ===================================================================== */

  function renderSwarmArena(d) {
    const sessions = d.committeeSessions || [];
    const sel = document.getElementById('swarmSessionSelect');
    const isZh = state.lang === 'zh';

    if (!sessions.length) {
      sel.innerHTML = `<option value="">${isZh ? '暂无蜂群会话' : 'No swarm sessions yet'}</option>`;
      document.getElementById('swarmPipelineBar').innerHTML = '';
      ['swarmPhase0', 'swarmPhase1', 'swarmPhase2', 'swarmPhase3'].forEach(id => {
        document.getElementById(id).innerHTML = '';
      });
      document.getElementById('swarmPhase0').innerHTML = `<div style="text-align:center;color:var(--ink-3);padding:24px;">${isZh ? '点击右上角「+ 现场召开新蜂群」发起你的第一场 4 阶段隔离推演。' : 'Click "+ Run New 4-Stage Swarm" above to launch your first isolated 4-stage committee.'}</div>`;
      return;
    }

    const featuredP0 = findFeaturedP0Session(sessions);
    const featuredBtn = document.getElementById('btnFeaturedP0');

    if (!state.activeSwarmId || !sessions.some(s => s.id === state.activeSwarmId)) {
      state.activeSwarmId = (featuredP0 || sessions[0]).id;
    }

    if (featuredBtn) {
      const fRt = featuredP0 ? normalizeRedTeam(featuredP0.red_team, featuredP0.rounds_executed) : null;
      const showFeat = Boolean(featuredP0 && fRt && fRt.p0_count > 0);
      featuredBtn.classList.toggle('hidden', !showFeat);
      if (showFeat) {
        featuredBtn.classList.toggle('is-active', state.activeSwarmId === featuredP0.id);
        featuredBtn.textContent = isZh
          ? `🔥 红队抓假战例 (${featuredP0.symbol} · ${fRt.p0_count} P0)`
          : `🔥 Featured P0 Catch (${featuredP0.symbol} · ${fRt.p0_count} P0)`;
      }
    }

    sel.innerHTML = sessions.map(s => {
      const rtCheck = normalizeRedTeam(s.red_team, s.rounds_executed);
      const p0Cnt = rtCheck ? rtCheck.p0_count : 0;
      const p0Tag = p0Cnt > 0 ? ` [${p0Cnt} P0]` : '';
      const rawTopic = pickLang(s, 'topic');
      let shortTopic = rawTopic;
      if (rawTopic.length > 56) {
        const cut = rawTopic.slice(0, 56);
        const trimmed = /\s/.test(cut) ? cut.replace(/\s+\S*$/, '').trimEnd() : cut.trimEnd();
        shortTopic = (trimmed || cut.trimEnd()) + '…';
      }
      return `<option value="${esc(s.id)}" ${s.id === state.activeSwarmId ? 'selected' : ''}>${esc(s.date)} · ${esc(s.symbol)} · ${esc(shortTopic)}${p0Tag}</option>`;
    }).join('');

    const s = sessions.find(x => x.id === state.activeSwarmId) || featuredP0 || sessions[0];
    const sc = getNormalizedScorecards(d);
    const desk = s.desk || 'growth';
    const effMatrix = sc.effective_matrices?.[desk] || computeEffectiveWeightsClient(desk, d.advisors, sc, d.weightMatrices);
    const knownAdvisorIds = new Set(d.advisors.map(a => a.id));
    const rt = normalizeRedTeam(s.red_team, s.rounds_executed, knownAdvisorIds);
    const findings = rt ? rt.findings : [];
    const p0SeatIds = new Set();
    findings.filter(f => f.severity === 'P0').forEach(f => f.target_ids.forEach(id => p0SeatIds.add(id)));

    // Pipeline Bar
    const steps = [
      { idx: 0, code: 'P0', title: isZh ? '事实底座与有效权重' : 'Fact Base & Weights', sub: isZh ? `${esc(s.symbol)} · 棒球卡实时加权` : `${esc(s.symbol)} · Scorecard Weighted`, red: false },
      { idx: 1, code: 'P1', title: isZh ? '多席位隔离盲评' : 'Isolated Blind Seats', sub: isZh ? `${(s.opinions || []).length} 位专家独立发言` : `${(s.opinions || []).length} blind specialists`, red: false },
      { idx: 2, code: 'P2', title: isZh ? 'R 号独立红队打假' : 'Seat R Red-Team Audit', sub: rt ? (rt.p0_count > 0 ? (isZh ? `抓出 ${rt.p0_count} 项 P0 · 触发纠偏` : `${rt.p0_count} P0 Caught · Revised`) : (isZh ? '0 项 P0 · 审计放行' : '0 P0 · Clean Pass')) : (isZh ? '历史记录' : 'Legacy Record'), red: true },
      { idx: 3, code: 'P3', title: isZh ? '0 号拍板 + 价格阶梯' : 'Seat #0 + Price Ladder', sub: esc(pickLang(s, 'action')), red: false }
    ];

    const vis = state.swarmVisiblePhase;
    document.getElementById('swarmPipelineBar').innerHTML = steps.map(st => {
      const cls = st.idx < vis ? 'is-done' : (st.idx === vis ? 'is-active' : 'is-pending');
      return `
        <button class="pipe-step ${cls} ${st.red ? 'is-redteam' : ''}" onclick="jumpSwarmPhase(${st.idx})">
          <div class="pipe-num">${st.idx < vis ? '✓' : st.code}</div>
          <div>
            <div class="pipe-title">${esc(st.title)}</div>
            <div class="pipe-sub">${st.sub}</div>
          </div>
        </button>
      `;
    }).join('');

    // PHASE 0: Neutral Fact Base & Effective Weights
    const lt = s.live_tracking || {};
    const specialists = d.advisors.filter(a => inferRoleType(a) === 'specialist').sort((a, b) => a.seat_no - b.seat_no);
    const p0El = document.getElementById('swarmPhase0');
    p0El.classList.toggle('phase-hidden', vis < 0);
    p0El.innerHTML = `
      <div class="phase-head">
        <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap;">
          <span class="phase-tag">PHASE 0</span>
          <span class="card-title">${isZh ? '中性事实底座与棒球卡有效权重' : 'Neutral Fact Base & Dynamic Effective Weights'}</span>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <span class="debate-sym">${esc(s.symbol)}</span>
          <span class="v2-chip blue">${esc(isZh ? (effMatrix.label_zh || desk) : (effMatrix.label_en || desk))}</span>
          ${lt.move_pct != null ? `<span class="live-move-pill tabular ${lt.move_pct >= 0 ? 'up' : 'down'}">${isZh ? '决策后 ' : 'Since call '}${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%</span>` : ''}
        </div>
      </div>
      <div class="phase0-grid">
        <div class="fact-box">
          <div class="eyebrow">${isZh ? '中性议题与事实快照（隔离投喂各席）' : 'NEUTRAL BRIEFING (ISOLATED INPUT)'}</div>
          <div style="font-size:14px;font-weight:800;color:var(--ink);">${esc(pickLang(s, 'topic'))}</div>
          <div style="font-size:12.5px;color:var(--ink-2);line-height:1.5;">${esc(pickLang(s, 'background') || (isZh ? '无额外背景备注。' : 'No additional background context provided.'))}</div>
          <div class="fact-kv-grid">
            <div class="fact-kv">
              <div class="fact-k">${isZh ? '决策日期 / 价格' : 'Decision Date / Ref Price'}</div>
              <div class="fact-v tabular">${esc(s.date)} · ${esc(s.price_at_decision || '—')}</div>
            </div>
            <div class="fact-kv">
              <div class="fact-k">${isZh ? '推演模式与轮次' : 'Swarm Mode & Rounds'}</div>
              <div class="fact-v tabular">${s.rounds_executed || 1} ${isZh ? '轮（封顶 2 轮防死循环）' : 'Round(s) (Cap: 2)'}</div>
            </div>
          </div>
          <div style="font-size:11.5px;color:var(--amber);background:var(--amber-soft);border:1px solid #fde68a;border-radius:7px;padding:7px 10px;">
            <strong>${isZh ? '零否决权护栏：' : 'Zero-Veto Guardrail: '}</strong>${esc(isZh ? (effMatrix.veto_note_zh || '') : (effMatrix.veto_note_en || ''))}
          </div>
        </div>

        <div>
          <div class="eyebrow" style="margin-bottom:8px;">${isZh ? '当前赛道权重：基础权重 × 棒球卡乘数 = 最终有效权重' : 'TRACK WEIGHTS: BASE × SCORECARD MULTIPLIER = EFFECTIVE WEIGHT'}</div>
          <div class="weight-bars">
            ${specialists.map(a => {
              const card = sc.by_id?.[a.id];
              const mult = card ? card.multiplier : 1.0;
              const baseW = effMatrix.base_weights_by_id?.[a.id] ?? 0;
              const effW = effMatrix.by_seat_id?.[a.id] ?? 0;
              const tierInfo = formatTierBadge(card);
              return `
                <div class="w-row">
                  <div class="w-row-head">
                    <span style="font-weight:700;color:var(--ink);">${esc(isZh ? a.name_zh : a.name_en)}</span>
                    <span class="tabular" style="font-size:11.5px;color:var(--ink-2);">
                      ${baseW}% × <strong class="mult-pill ${multPillClass(card)}">${mult.toFixed(2)}x</strong> = <strong style="color:var(--ink);">${effW}%</strong>
                      ${baseW === 0 ? `<span class="v2-chip" style="margin-left:4px;">${isZh ? '0% 否决权' : '0% Veto'}</span>` : `<span class="sc-tier-badge tier-badge-${tierInfo.cls}" style="margin-left:4px;">${tierInfo.text}</span>`}
                    </span>
                  </div>
                  <div class="w-track">
                    <div class="w-fill" style="width:${Math.min(100, effW * 1.6)}%;background:${esc(a.color || '#1d4ed8')};"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    // PHASE 1: Isolated Blind Opinions
    const p1El = document.getElementById('swarmPhase1');
    p1El.classList.toggle('phase-hidden', vis < 1);
    const opinions = s.opinions || [];
    p1El.innerHTML = `
      <div class="phase-head">
        <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap;">
          <span class="phase-tag">PHASE 1</span>
          <span class="card-title">${isZh ? `并行隔离盲评（${opinions.length} 位流派互斥专家 · 互不可见防从众）` : `Isolated Blind Opinions (${opinions.length} Opposing Seats · Zero Groupthink)`}</span>
        </div>
        <span class="field-hint">${isZh ? '各席仅基于 Phase 0 事实底单独立出稿，绝不偷看他人立场' : 'Each specialist writes blindly from Phase 0 facts only'}</span>
      </div>
      <div class="blind-grid">
        ${opinions.map(op => {
          const canonId = normalizeSeatKeyClient(op.seat_id || op.role, new Set(d.advisors.map(a => a.id)));
          const card = sc.by_id?.[canonId];
          const mult = card ? card.multiplier : 1.0;
          const effW = effMatrix.by_seat_id?.[canonId] ?? op.weight ?? 0;
          const isP0 = p0SeatIds.has(canonId);
          const tierIcon = card?.probation ? '🧪' : (mult >= 1.25 ? '🏆' : (mult < 0.70 ? '🔴' : ''));
          return `
            <div class="blind-card ${isP0 ? 'p0-flagged' : ''}">
              <div class="blind-head">
                <div>
                  <div class="blind-name">${esc(canonId ? seatNameById(canonId) : (isZh ? (op.role_zh || op.role) : op.role))}</div>
                  <div class="blind-meta">
                    <span class="mult-pill ${multPillClass(card)}">${mult.toFixed(2)}x ${tierIcon}</span>
                    <span class="v2-chip tabular">${isZh ? '有效权重 ' : 'Eff '}${effW}%</span>
                    <span class="stance-chip stance-${esc(op.stance || 'neutral')}">${esc(String(op.stance || 'neutral').replace('_', ' '))}</span>
                  </div>
                </div>
                ${isP0 ? `<span class="p0-flag-badge">P0 FLAGGED</span>` : ''}
              </div>
              <div class="blind-body">${esc(pickLang(op, 'short') || op.text || '')}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    // PHASE 2: Seat R Independent Red-Team Audit Station
    const p2El = document.getElementById('swarmPhase2');
    p2El.classList.toggle('phase-hidden', vis < 2);
    const p0Cnt = Number(rt?.p0_count || 0);
    const triggeredRev = Boolean(rt?.triggered_revision || (s.rounds_executed || 1) >= 2);
    const roundBadge = triggeredRev
      ? `<span class="v2-chip red">${isZh ? '触发第 2 轮定向纠偏 · 封顶 2 轮防死循环' : 'Round 2 Targeted Correction · Capped at 2 Rounds'}</span>`
      : `<span class="v2-chip green">${isZh ? '首轮收敛 · 封顶 2 轮防死循环' : 'Round 1 Converged · Hard Cap 2 Rounds'}</span>`;

    p2El.innerHTML = `
      <div class="phase-head">
        <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap;">
          <span class="phase-tag red">PHASE 2 · SEAT R</span>
          <span class="card-title">${isZh ? '独立红队审计台（事实打假与反共识压测）' : 'Seat R Independent Red-Team Audit Station'}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${roundBadge}
          <span class="v2-chip ${p0Cnt > 0 ? 'red' : 'green'}">${isZh ? `P0 硬伤：${p0Cnt} 项` : `P0 Findings: ${p0Cnt}`}</span>
        </div>
      </div>
      ${rt ? `
        <div class="rt-summary ${p0Cnt === 0 && rt.verdict === 'clean' ? 'is-clean' : ''}">
          <strong>${isZh ? '红队总评：' : 'Red-Team Verdict: '}</strong>${esc(pickLang(rt, 'summary'))}
          ${pickLang(rt, 'revision_note') ? `<div style="margin-top:5px;font-size:12px;opacity:0.9;">↳ ${esc(pickLang(rt, 'revision_note'))}</div>` : ''}
        </div>
        ${findings.length ? `
          <div class="rt-issues-list">
            ${findings.map(f => {
              const sev = f.severity;
              return `
                <div class="rt-issue-card">
                  <div class="rt-issue-head">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span class="rt-sev ${sev === 'P0' ? 'rt-sev-p0' : 'rt-sev-p1'}">${esc(sev)}</span>
                      <strong style="font-size:12.5px;">${isZh ? '被审席位：' : 'Target Seat: '}${esc(f.target_label)}</strong>
                    </div>
                    <span class="field-hint">${sev === 'P0' ? (isZh ? '致命事实/风控硬伤 · 自动扣减事实罚单' : 'Critical flaw · Eligible for Fact Penalty') : (isZh ? '黄牌风险提示' : 'Risk Caution')}</span>
                  </div>
                  <div class="rt-compare">
                    <div class="rt-col">
                      <div class="rt-col-lbl">${isZh ? '原席位论断' : 'Original Seat Claim'}</div>
                      <div>${esc(pickLang(f, 'claim'))}</div>
                    </div>
                    <div class="rt-arrow">→</div>
                    <div class="rt-col rebuttal">
                      <div class="rt-col-lbl">${isZh ? '红队打假纠偏' : 'Red-Team Rebuttal & Correction'}</div>
                      <div>${esc(pickLang(f, 'correction'))}</div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `<div class="field-hint">${isZh ? '全部席位核心数据与逻辑核验通过，未发现 P0/P1 冲突条目。' : 'All specialist claims verified clean with zero P0/P1 conflict entries.'}</div>`}
      ` : `<div class="rt-summary is-clean">${isZh ? '该历史会话记录于 V1.1，当时未启用独立红队模块。点击上方「+ 现场召开新蜂群」可体验完整 4 阶段红队审计。' : 'This legacy session was logged before V2.0 Red-Team auditing. Run a new 4-Stage Swarm above to see Seat R live fact-checking.'}</div>`}
    `;

    // PHASE 3: Seat #0 3-Sentence Verdict + 4-Tier Anti-Paralysis Price Ladder
    const p3El = document.getElementById('swarmPhase3');
    p3El.classList.toggle('phase-hidden', vis < 3);
    const ladder = s.price_ladder || {
      buy_zone: isZh ? '等待回踩关键均线支撑带再分批建仓' : 'Wait for pullback to key moving-average support band',
      catalyst_trigger: isZh ? '核心业绩或产品催化落地且放量确认' : 'Earnings/product catalyst beats consensus on strong volume',
      invalidation_stop: isZh ? '跌破结构止损位或核心逻辑证伪即减仓' : 'Trim or exit if key technical or fundamental thesis breaks',
      cash_opportunity_cost: isZh ? '现金暂存美债/货基享无风险利息，保持抄底主动权' : 'Dry powder earns risk-free T-bill yield while keeping crash optionality'
    };

    p3El.innerHTML = `
      <div class="phase-head">
        <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap;">
          <span class="phase-tag">PHASE 3 · SEAT #0</span>
          <span class="card-title">${isZh ? '0 号总指挥极简三句拍板 ＋ 防瘫痪 4 档价格/条件阶梯' : 'Seat #0 3-Sentence Verdict + Anti-Paralysis 4-Tier Price Ladder'}</span>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="badge-decision dec-${esc(s.decision_type || 'neutral')}">${esc(pickLang(s, 'action'))}</span>
          <button class="btn btn-secondary btn-sm" onclick="openReviewModal('${esc(s.id)}')">${isZh ? '去四维复盘打分 →' : '4D Grade Outcome →'}</button>
        </div>
      </div>

      <div class="verdict-box" style="margin-top:0;">
        <div class="verdict-box-head">
          <span>${isZh ? '0 号总指挥 · 未来的自己（终极拍板）' : 'Seat #0 · Future Self (Final Command Verdict)'}</span>
          <span class="tabular">${isZh ? '参考价 ' : 'Ref '}${esc(s.price_at_decision || '—')}</span>
        </div>
        <div class="verdict-text">${esc(pickLang(s, 'verdict'))}</div>
        ${pickLang(s, 'commander_reason') ? `<div class="verdict-reason">${esc(pickLang(s, 'commander_reason'))}</div>` : ''}
      </div>

      <div class="eyebrow" style="margin-top:16px;">${isZh ? '防瘫痪可执行价格 / 条件阶梯（拒绝空喊“再观察”）' : 'ANTI-PARALYSIS EXECUTABLE PRICE & CONDITION LADDER'}</div>
      <div class="ladder-grid">
        <div class="ladder-card l-buy">
          <div class="ladder-k">① ${isZh ? '估值买点 · Buy Zone' : 'Buy Zone'}</div>
          <div class="ladder-v">${esc(extractLadderField(ladder, 'buy_zone'))}</div>
        </div>
        <div class="ladder-card l-cat">
          <div class="ladder-k">② ${isZh ? '催化触发 · Catalyst Trigger' : 'Catalyst Trigger'}</div>
          <div class="ladder-v">${esc(extractLadderField(ladder, 'catalyst_trigger'))}</div>
        </div>
        <div class="ladder-card l-stop">
          <div class="ladder-k">③ ${isZh ? '证伪止损 · Invalidation Stop' : 'Invalidation Stop'}</div>
          <div class="ladder-v">${esc(extractLadderField(ladder, 'invalidation_stop'))}</div>
        </div>
        <div class="ladder-card l-cash">
          <div class="ladder-k">④ ${isZh ? '现金机会成本 · Cash Opportunity Cost' : 'Cash Opportunity Cost'}</div>
          <div class="ladder-v">${esc(extractLadderField(ladder, 'cash_opportunity_cost'))}</div>
        </div>
      </div>
    `;
  }

  /* =====================================================================
   * PAGE 3: DECISIONS & POST-MORTEM ATTRIBUTION
   * ===================================================================== */

  function renderDebates(d) {
    const cs = d.committeeStats;
    const sc = getNormalizedScorecards(d);
    const pm = getNormalizedPostMortem(d);
    const isZh = state.lang === 'zh';

    const mvpSeat = [...(sc.seats || [])].filter(s => !s.probation).sort((a, b) => b.multiplier - a.multiplier)[0] || sc.seats?.[0];
    document.getElementById('stTotalDebates').textContent = cs.total;
    document.getElementById('stWinRate').textContent = cs.winRatePct !== null ? `${cs.winRatePct}%` : '--';
    document.getElementById('stPending').textContent = cs.dueCount > 0
      ? `${cs.pending} (${cs.dueCount} ${isZh ? '到期' : 'due'})`
      : cs.pending;
    document.getElementById('stBestSeat').textContent = mvpSeat
      ? `${isZh ? mvpSeat.name_zh : mvpSeat.name_en} (${mvpSeat.multiplier.toFixed(2)}x)`
      : '--';

    // Post-Mortem Card
    const srcMeta = {
      committee: { color: '#047857', lbl: t('src_committee') },
      independent: { color: '#1d4ed8', lbl: t('src_independent') },
      tip: { color: '#b45309', lbl: t('src_tip') },
      fomo_add: { color: '#b91c1c', lbl: t('src_fomo_add') }
    };

    const paradoxHtml = pm.paradox_alert ? `
      <div class="pm-paradox-banner">
        <div style="font-size:18px;line-height:1;">⚠️</div>
        <div>
          <div class="pm-paradox-title">${isZh ? '核心洞察警报：高胜率却亏大钱的「漏桶效应」已触发' : 'CORE INSIGHT ALERT: High Win-Rate Paradox Detected'}</div>
          <div class="pm-paradox-body">${isZh
            ? `你的整体交易胜率高达 ${pm.overall_win_rate_pct}%，投委会与独立研究盘合计净赚 ${fmtMoney(pm.discipline_pnl_usd, null, true)}；但少数几笔「熟人/群聊推荐」与「情绪追高/盲补」净亏 ${fmtMoney(pm.leakage_pnl_usd, null, true)}，直接拖垮了整盘收益！管住那几笔盘外冲动单，就是最暴利的提分项。`
            : `Your overall win rate is a strong ${pm.overall_win_rate_pct}% with ${fmtMoney(pm.discipline_pnl_usd, null, true)} net profit on Committee & Independent trades — yet a handful of Tips and FOMO Adds leaked ${fmtMoney(pm.leakage_pnl_usd, null, true)}, dragging down the entire portfolio. Cutting off-process impulse trades is your highest-EV edge.`}</div>
        </div>
      </div>
    ` : '';

    document.getElementById('postMortemCard').innerHTML = `
      <div class="card-head" style="margin-bottom:12px;flex-wrap:wrap;">
        <div>
          <span class="card-title">${isZh ? '🔬 实盘胜率归因剖析（按 4 大决策来源拆解）' : '🔬 Decision Source Post-Mortem (Win Rate vs. Net PnL)'}</span>
          <span class="field-hint" style="margin-left:8px;">${isZh ? `共归因 ${pm.overall_trades} 笔 · 综合胜率 ${pm.overall_win_rate_pct ?? '--'}% · 净盈亏 ${fmtMoney(pm.overall_net_pnl_usd, null, true)}` : `${pm.overall_trades} attributed trades · Overall Win Rate ${pm.overall_win_rate_pct ?? '--'}% · Net PnL ${fmtMoney(pm.overall_net_pnl_usd, null, true)}`}</span>
        </div>
      </div>
      ${paradoxHtml}
      <div class="pm-grid">
        ${(pm.by_source || []).map(row => {
          const meta = srcMeta[row.source] || { color: '#475569', lbl: row.source };
          const wr = row.win_rate_pct;
          const wrPct = wr !== null ? wr : 0;
          return `
            <div class="pm-source-box">
              <div class="pm-source-head">
                <span class="pm-source-lbl">${esc(meta.lbl)}</span>
                <span class="pm-source-cnt">${row.trades} ${isZh ? '笔' : (row.trades === 1 ? 'trade' : 'trades')} (${row.wins}W/${row.losses}L)</span>
              </div>
              <div class="pm-win-row">
                <span class="pm-win-pct" style="color:${meta.color};">${wr !== null ? `${wr}%` : '—'}</span>
                <span class="pm-pnl ${row.net_pnl_usd >= 0 ? 'pos-val' : 'neg-val'}">${fmtMoney(row.net_pnl_usd, null, true)}</span>
              </div>
              <div class="pm-bar">
                <div class="pm-bar-fill" style="width:${wrPct}%;background:${meta.color};"></div>
              </div>
              <div style="font-size:11px;color:var(--ink-3);display:flex;justify-content:space-between;">
                <span>${isZh ? '已实现 ' : 'Realized '}${fmtMoney(row.realized_pnl_usd, null, true)}</span>
                <span>${isZh ? '浮盈亏 ' : 'Open '}${fmtMoney(row.unrealized_pnl_usd, null, true)}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const gradeLabel = {
      right: isZh ? '验证对了' : 'Validated Right',
      wrong: isZh ? '市场打脸' : 'Proved Wrong',
      neutral: isZh ? '持平' : 'Neutral',
      pending: isZh ? '待结果验证' : 'Pending Grade'
    };

    const modeLabel = {
      swarm_4stage: isZh ? 'V2.0 4阶段蜂群' : 'V2.0 4-Stage Swarm',
      isolated_2stage: isZh ? '2阶段隔离辩论' : '2-Stage Isolated',
      single_shot_llm: isZh ? '单轮 LLM' : 'Single-Shot LLM',
      mcp_agent: 'MCP Agent',
      behavioral_preflight: isZh ? '规则行为预检' : 'Behavioral Pre-Flight'
    };

    const listEl = document.getElementById('debateList');
    if (!d.committeeSessions.length) {
      listEl.innerHTML = `<div class="card" style="text-align:center;color:var(--ink-3);">${isZh ? '暂无投委会记录。' : 'No committee sessions yet.'}</div>`;
      return;
    }

    if (state.expandedDebates.size === 0 && d.committeeSessions[0]) {
      state.expandedDebates.add(d.committeeSessions[0].id);
    }

    listEl.innerHTML = d.committeeSessions.map(s => {
      const open = state.expandedDebates.has(s.id);
      const rev = s.review || { status: 'pending' };
      const lt = s.live_tracking || {};
      const knownIds = new Set(d.advisors.map(a => a.id));
      const rt = normalizeRedTeam(s.red_team, s.rounds_executed, knownIds);
      const p0Cnt = rt ? rt.p0_count : 0;
      const livePill = lt.move_pct != null
        ? `<span class="live-move-pill tabular ${lt.move_pct >= 0 ? 'up' : 'down'}">${lt.currency || 'USD'} ${lt.current_price} (${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%)</span>`
        : '';
      const duePill = lt.is_due ? `<span class="badge-due">${isZh ? '到期催复盘' : 'REVIEW DUE'}</span>` : '';
      const p0Pill = p0Cnt > 0 ? `<span class="p0-flag-badge">${isZh ? `红队 ${p0Cnt} P0` : `Red-Team ${p0Cnt} P0`}</span>` : '';

      const p0SeatIds = new Set();
      (rt?.findings || []).filter(f => f.severity === 'P0').forEach(f => f.target_ids.forEach(id => p0SeatIds.add(id)));

      return `
        <div class="debate-item">
          <div class="debate-row" onclick="toggleDebate('${esc(s.id)}')">
            <span class="debate-date tabular">${esc(s.date)}</span>
            <span class="debate-sym">${esc(s.symbol || 'GEN')}</span>
            <span class="debate-topic">${esc(pickLang(s, 'topic'))}</span>
            ${p0Pill}
            ${livePill}
            ${duePill}
            <span class="badge-decision dec-${esc(s.decision_type || 'neutral')}">${esc(pickLang(s, 'action'))}</span>
            <span class="badge-grade grade-${esc(rev.status || 'pending')}">${gradeLabel[rev.status || 'pending']}</span>
          </div>
          ${open ? `
            <div class="debate-detail">
              <div class="verdict-box">
                <div class="verdict-box-head">
                  <span>${isZh ? '0 号总指挥 · 未来的自己（极简拍板）' : 'Seat #0 · Future Self (3-Sentence Verdict)'} ${s.debate_mode ? `<span class="mode-pill">${esc(modeLabel[s.debate_mode] || s.debate_mode)}</span>` : ''}</span>
                  <span class="tabular">
                    ${s.price_at_decision ? (isZh ? '决策价 ' : 'Ref ') + esc(s.price_at_decision) : ''}
                    ${lt.current_price != null ? ` → ${lt.currency || 'USD'} ${lt.current_price} (${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%)` : ''}
                  </span>
                </div>
                <div class="verdict-text">${esc(pickLang(s, 'verdict'))}</div>
                ${pickLang(s, 'commander_reason') ? `<div class="verdict-reason">${esc(pickLang(s, 'commander_reason'))}</div>` : ''}
              </div>

              ${rt ? `
                <div class="rt-summary ${p0Cnt === 0 && rt.verdict === 'clean' ? 'is-clean' : ''}" style="margin-top:10px;margin-bottom:0;">
                  <strong>${isZh ? 'R 号独立红队审计：' : 'Seat R Red-Team Audit: '}</strong>${esc(pickLang(rt, 'summary'))}
                </div>
              ` : ''}

              ${s.price_ladder ? `
                <div class="ladder-grid" style="margin-top:10px;">
                  <div class="ladder-card l-buy"><div class="ladder-k">${isZh ? '估值买点' : 'Buy Zone'}</div><div class="ladder-v" style="font-size:12px;">${esc(extractLadderField(s.price_ladder, 'buy_zone'))}</div></div>
                  <div class="ladder-card l-cat"><div class="ladder-k">${isZh ? '催化触发' : 'Catalyst'}</div><div class="ladder-v" style="font-size:12px;">${esc(extractLadderField(s.price_ladder, 'catalyst_trigger'))}</div></div>
                  <div class="ladder-card l-stop"><div class="ladder-k">${isZh ? '证伪止损' : 'Invalidation'}</div><div class="ladder-v" style="font-size:12px;">${esc(extractLadderField(s.price_ladder, 'invalidation_stop'))}</div></div>
                  <div class="ladder-card l-cash"><div class="ladder-k">${isZh ? '现金机会成本' : 'Cash Cost'}</div><div class="ladder-v" style="font-size:12px;">${esc(extractLadderField(s.price_ladder, 'cash_opportunity_cost'))}</div></div>
                </div>
              ` : ''}

              <div class="opinions-grid">
                ${(s.opinions || []).map(o => {
                  const cid = normalizeSeatKeyClient(o.seat_id || o.role, new Set(d.advisors.map(a => a.id)));
                  const flagged = p0SeatIds.has(cid);
                  return `
                    <div class="opinion-card ${flagged ? 'p0-flagged' : ''}">
                      <div class="opinion-role">
                        <span>${esc(cid ? seatNameById(cid) : o.role)}</span>
                        ${o.stance ? `<span class="stance-chip stance-${esc(o.stance)}">${esc(o.stance.replace('_', ' '))}</span>` : ''}
                        ${flagged ? `<span class="p0-flag-badge" style="margin-left:auto;">P0</span>` : ''}
                      </div>
                      <div class="opinion-text">${esc(pickLang(o, 'short') || o.text || '')}</div>
                    </div>
                  `;
                }).join('')}
              </div>

              <div class="review-bar">
                <div style="font-size:12px;color:var(--ink-2);">
                  ${rev.status && rev.status !== 'pending'
                    ? `<strong>${gradeLabel[rev.status]}</strong> ${rev.price_after ? `· ${esc(rev.price_after)}` : ''} ${rev.best_seats?.length ? `· ${isZh ? '最准：' : 'Best: '}${esc(rev.best_seats.map(seatNameById).join(', '))}` : ''}<div style="margin-top:3px;">${esc(pickLang(rev, 'note') || '')}</div>`
                    : (isZh
                        ? `尚未打分验真。目标复盘日：${esc(s.review_target_date || '30 天后')}${lt.move_pct != null ? ` · 当前实时涨跌 ${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%` : ''}。`
                        : `Not graded yet. Target review date: ${esc(s.review_target_date || '+30d')}${lt.move_pct != null ? ` · Live move ${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%` : ''}.`)}
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" onclick="inspectSessionInSwarm('${esc(s.id)}')">${isZh ? '在蜂群竞技场回放 →' : 'Replay in Arena →'}</button>
                  <button class="btn btn-primary btn-sm" onclick="openReviewModal('${esc(s.id)}')">
                    ${rev.status === 'pending' ? (isZh ? '+ 四维复盘打分' : '+ 4D Grade Outcome') : (isZh ? '修改四维打分' : 'Edit 4D Grade')}
                  </button>
                </div>
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  /* =====================================================================
   * PAGE 4: SCORECARDS & SEATS (BASEBALL CARDS + DYNAMIC MATRIX + RECRUIT)
   * ===================================================================== */

  function renderAdvisors(d) {
    const advisors = d.advisors || [];
    const sc = getNormalizedScorecards(d);
    const isZh = state.lang === 'zh';

    const seat0 = advisors.find(a => inferRoleType(a) === 'commander');
    const specialists = advisors.filter(a => inferRoleType(a) === 'specialist').sort((a, b) => a.seat_no - b.seat_no);
    const redTeamSeat = advisors.find(a => inferRoleType(a) === 'red_team');

    if (seat0) {
      const s0Card = sc.by_id?.[seat0.id];
      document.getElementById('seat0Hero').innerHTML = `
        <div>
          <div class="eyebrow" style="color:#94a3b8;">SEAT #0 · ${seat0.is_custom ? (isZh ? '已接入私有自定义提示词' : 'PRIVATE CUSTOM PROMPT ACTIVE') : (isZh ? '公版总指挥模板（可一键定制）' : 'PUBLIC TEMPLATE (CUSTOMIZABLE)')} ${s0Card ? `· ${s0Card.multiplier.toFixed(2)}x` : ''}</div>
          <h2>${esc(isZh ? seat0.name_zh : seat0.name_en)}</h2>
          <p>${esc(isZh ? seat0.style_zh : seat0.style_en)} — ${isZh ? `听完 ${specialists.length} 位流派互斥专家的隔离盲评与 R 号独立红队审计后，按棒球卡有效权重给出极简三句拍板与 4 档可执行价格阶梯。` : `Synthesizes ${specialists.length} blind specialists + Seat R red-team audit using scorecard-weighted authority, outputting a 3-sentence verdict and 4-tier price ladder.`}</p>
        </div>
        <div class="seat0-actions">
          <button class="btn btn-accent" onclick="openWizardModal()">${isZh ? '3 分钟定制 0 号总指挥' : 'Customize Seat #0'}</button>
          <button class="btn btn-secondary" onclick="openAdvisorModal('${esc(seat0.id)}')">${isZh ? '编辑完整 Prompt' : 'Edit Full Prompt'}</button>
          <button class="btn btn-secondary" onclick="openRecruitModal()">${isZh ? '+ 招募新顾问席位' : '+ Recruit Seat'}</button>
        </div>
      `;
    }

    // Baseball Scorecards Grid (All seats: #0, #1..#N, R)
    const cards = sc.seats || [];
    document.getElementById('scorecardsGrid').innerHTML = cards.map(card => {
      const badge = formatTierBadge(card);
      const isRed = card.role_type === 'red_team';
      const probPct = Math.min(100, Math.round((card.graded_sessions / (sc.probation_threshold || 5)) * 100));
      const multCls = card.probation ? '' : (card.multiplier >= 1.25 ? 'gold' : card.multiplier >= 0.85 ? 'green' : card.multiplier < 0.70 ? 'red' : '');
      const dirSign = card.direction_score > 0 ? `+${card.direction_score}` : `${card.direction_score}`;
      return `
        <div class="sc-card tier-${esc(card.tier)} ${isRed ? 'is-redteam' : ''}">
          <div class="sc-top">
            <div>
              <div class="sc-name">${esc(isZh ? card.name_zh : card.name_en)}</div>
              <div class="sc-role-sub tabular">${esc(card.seat_code)} · ${card.role_type === 'commander' ? (isZh ? '终极总指挥' : 'Commander') : isRed ? (isZh ? '独立红队' : 'Red-Team') : (isZh ? '专家席位' : 'Specialist')}</div>
            </div>
            <span class="sc-tier-badge tier-badge-${badge.cls}">${badge.text}</span>
          </div>

          <div class="sc-mult-row">
            <div class="sc-mult-big ${multCls}">${card.multiplier.toFixed(2)}x</div>
            <div class="sc-mult-sub tabular">
              <div>${isZh ? '胜率 ' : 'Win Rate '}<strong>${card.win_rate_pct !== null ? `${card.win_rate_pct}%` : '—'}</strong></div>
              <div>${isZh ? '总积分 ' : 'Total Pts '}<strong>${card.total_points >= 0 ? '+' : ''}${card.total_points}</strong></div>
            </div>
          </div>

          <div class="sc-metrics-3">
            <div class="sc-m-box">
              <div class="sc-m-k">${isZh ? '方向分' : 'Direction'}</div>
              <div class="sc-m-v ${card.direction_score > 0 ? 'pos-val' : card.direction_score < 0 ? 'neg-val' : ''}">${dirSign}</div>
            </div>
            <div class="sc-m-box">
              <div class="sc-m-k">${isZh ? '救命勋章' : 'Lifesaver'}</div>
              <div class="sc-m-v" style="color:var(--gold);">${card.lifesaver_medals}</div>
            </div>
            <div class="sc-m-box">
              <div class="sc-m-k">${isZh ? '事实罚单' : 'Penalties'}</div>
              <div class="sc-m-v ${card.fact_penalties > 0 ? 'neg-val' : ''}">${card.fact_penalties > 0 ? `-${card.fact_penalties}` : '0'}</div>
            </div>
          </div>

          <div class="sc-prob-wrap">
            <div class="sc-prob-head tabular">
              <span>${card.probation ? (isZh ? '试用期进度（满 5 场解锁乘数）' : 'Probation (Unlocks at 5 sessions)') : (isZh ? '动态乘数已激活' : 'Dynamic Multiplier Active')}</span>
              <strong>${card.graded_sessions}/${sc.probation_threshold || 5}</strong>
            </div>
            <div class="sc-prob-bar">
              <div class="sc-prob-fill ${card.probation ? '' : 'done'}" style="width:${probPct}%;"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Dynamic Authority Weighting Matrix (Base -> Effective, dynamically adapts to #1..#N)
    const wm = d.weightMatrices || {};
    document.getElementById('matrixHead').innerHTML = `
      <tr>
        <th>${esc(t('mx_species'))}</th>
        ${specialists.map(a => `<th class="r">${esc(inferSeatCode(a))} ${esc((isZh ? a.badge_zh : a.badge_en) || '')}</th>`).join('')}
        <th>${esc(t('mx_veto'))}</th>
      </tr>
    `;

    document.getElementById('matrixBody').innerHTML = ['safety', 'growth', 'momentum', 'bagholder'].filter(k => wm[k]).map(desk => {
      const m = wm[desk];
      const eff = sc.effective_matrices?.[desk] || computeEffectiveWeightsClient(desk, advisors, sc, wm);
      return `
        <tr>
          <td><strong>${esc(isZh ? m.label_zh : m.label_en)}</strong></td>
          ${specialists.map(a => {
            const baseW = eff.base_weights_by_id?.[a.id] ?? 0;
            const effW = eff.by_seat_id?.[a.id] ?? 0;
            const diffCls = effW > baseW + 0.5 ? 'up' : (effW < baseW - 0.5 ? 'down' : '');
            return `
              <td class="r tabular">
                <span class="mx-cell-base">${isZh ? '基 ' : 'Base '}${baseW}%</span>
                <span class="mx-cell-eff ${diffCls}">→ ${effW}%</span>
              </td>
            `;
          }).join('')}
          <td style="font-size:12px;color:var(--ink-2);">${esc(isZh ? m.veto_note_zh : m.veto_note_en)}</td>
        </tr>
      `;
    }).join('');

    // Roster Cards (Specialists + Seat R)
    const rosterList = [...specialists, ...(redTeamSeat ? [redTeamSeat] : [])];
    document.getElementById('advisorsGrid').innerHTML = rosterList.map(a => {
      const isRed = inferRoleType(a) === 'red_team';
      const deletable = !isDefaultSeat(a.id);
      const card = sc.by_id?.[a.id];
      const excerpt = (isZh && !a.is_custom && SEAT_ZH_EXCERPT[a.id])
        ? SEAT_ZH_EXCERPT[a.id]
        : String(a.prompt || '').replace(/^#.*$/gm, '').replace(/\*\*/g, '').replace(/\n+/g, ' ').trim().slice(0, 210) + '...';
      return `
        <div class="advisor-card ${isRed ? 'is-redteam' : ''}">
          <div class="adv-head">
            <div>
              <div class="adv-title">${esc(isZh ? a.name_zh : a.name_en)}</div>
              <div class="adv-style">${esc(isZh ? a.style_zh : a.style_en)}</div>
            </div>
            <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
              ${card ? `<span class="mult-pill ${multPillClass(card)}">${card.multiplier.toFixed(2)}x</span>` : ''}
              <span class="adv-tag" style="background:${esc(a.color || '#1d4ed8')}18;color:${esc(a.color || '#1d4ed8')};">${esc(isZh ? (a.badge_zh || a.seat_code) : (a.badge_en || a.seat_code))}</span>
            </div>
          </div>
          <div class="adv-excerpt">${esc(excerpt)}</div>
          <div class="adv-footer">
            ${deletable
              ? `<span class="adv-custom-pill">${isZh ? '自定义招募席位' : 'Recruited Custom Seat'}</span>`
              : a.is_custom
                ? `<span class="adv-custom-pill">${isZh ? '私有自定义覆盖' : 'Private Custom'}</span>`
                : `<span style="font-size:11.5px;color:var(--ink-3);">${isRed ? (isZh ? '独立审计模板' : 'Independent Auditor') : (isZh ? '公版模板 · 零隐私' : 'Public Archetype')}</span>`}
            <div style="display:flex;gap:6px;">
              ${deletable ? `<button class="btn btn-danger btn-sm" onclick="deleteCustomSeat('${esc(a.id)}')">${isZh ? '移除' : 'Remove'}</button>` : ''}
              <button class="btn btn-secondary btn-sm" onclick="openAdvisorModal('${esc(a.id)}')">${isZh ? '编辑提示词' : 'Edit Prompt'}</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /* =====================================================================
   * PAGES 5–8: POSITIONS, CASH & FLOWS, KNOW-HOW, LEDGER & MCP
   * ===================================================================== */

  function renderPositions(d) {
    const isZh = state.lang === 'zh';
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
        <td><span class="tag-desk desk-${p.desk === 'safety' ? 'safety' : 'growth'}">${p.desk === 'safety' ? (isZh ? '安全垫' : 'Safety') : (isZh ? '成长/波段' : 'Growth')}</span></td>
        <td class="r tabular">${p.qty}</td>
        <td class="r tabular">${p.currency} ${Number(p.avg_cost).toLocaleString()}</td>
        <td class="r tabular">${p.currency} ${Number(p.currentPrice).toLocaleString()} <span style="font-size:10px;color:var(--ink-3);">${esc(p.quoteSource)}</span></td>
        <td class="r tabular"><strong>${fmtMoney(p.currentValUsd, p.currentValCny)}</strong></td>
        <td class="r tabular ${p.pnlUsd >= 0 ? 'pos-val' : 'neg-val'}">${fmtMoney(p.pnlUsd, p.pnlCny, true)}<div style="font-size:11px;">${p.pnlPct >= 0 ? '+' : ''}${p.pnlPct}%</div></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-secondary btn-sm" onclick="openPositionRuleModal('${esc(p.id)}')">${isZh ? '规则' : 'Rules'}</button>
          <button class="btn btn-secondary btn-sm" onclick="openDebateForSymbol('${esc(p.symbol)}','${p.isRed ? 'bagholder' : p.desk}')">${isZh ? '蜂群会诊' : 'Swarm'}</button>
        </td>
      </tr>
    `).join('');
  }

  function renderAmmo(d) {
    const isZh = state.lang === 'zh';
    const tierLbl = {
      instant_ammo: isZh ? '站内活子弹' : 'Instant Ammo',
      bank_ammo: isZh ? '银行/货基后备' : 'Reserve Ammo',
      living_reserve: isZh ? '生活备用金' : 'Living Reserve'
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
        <td><span class="badge-grade ${cf.type === 'deposit' ? 'grade-right' : 'grade-wrong'}">${cf.type === 'deposit' ? (isZh ? '转入本金' : 'Deposit') : (isZh ? '提取资金' : 'Withdraw')}</span></td>
        <td class="r tabular">${cf.currency} ${Number(cf.amount).toLocaleString()}</td>
        <td style="font-size:12px;color:var(--ink-2);">${esc(pickLang(cf, 'note') || '')}</td>
      </tr>
    `).join('');
  }

  function renderKnowHow(d) {
    const isZh = state.lang === 'zh';
    const stageLbl = {
      core: isZh ? '核心肌肉记忆' : 'Core Muscle',
      validated: isZh ? '实战已验证' : 'Validated',
      seed: isZh ? '刚冒头待验' : 'Seed',
      revised: isZh ? '已修正迭代' : 'Revised'
    };
    document.getElementById('khGrid').innerHTML = (d.knowHow || []).map(kh => `
      <div class="kh-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span style="font-size:11px;font-weight:700;color:var(--ink-3);">${esc(translateKhCategory(kh))} · ${esc(kh.date)}</span>
          <span class="stage-pill stage-${esc(kh.stage || 'seed')}">${stageLbl[kh.stage || 'seed']}</span>
        </div>
        <div style="font-size:14.5px;font-weight:800;color:var(--ink);line-height:1.4;">${esc(pickLang(kh, 'title'))}</div>
        <div style="font-size:12.5px;color:var(--ink-2);line-height:1.5;">${esc(pickLang(kh, 'detail') || '')}</div>
        <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;padding-top:6px;gap:6px;">
          <span style="font-size:11px;color:var(--ink-3);">${esc(pickLang(kh, 'examples') || '')}</span>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-secondary btn-sm" onclick="openKnowHowModal('${esc(kh.id)}')">${isZh ? '编辑' : 'Edit'}</button>
            <button class="btn btn-secondary btn-sm" onclick="deleteKnowHow('${esc(kh.id)}')">${isZh ? '删除' : 'Delete'}</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  function renderLedger(d) {
    const isZh = state.lang === 'zh';
    document.getElementById('ledgerRuntimeInfo').textContent = `${isZh ? '当前数据目录：' : 'Data Directory: '}${d.runtime?.dataDir || './data'} · ${d.runtime?.xlsxAvailable ? 'XLSX + CSV Ready' : 'Zero-Dependency CSV Mode'}`;
    document.getElementById('backupBody').innerHTML = (d.backups || []).length
      ? d.backups.slice(0, 8).map(b => `<tr><td class="tabular" style="font-size:12px;">${esc(b.name)}</td><td class="r tabular">${(b.size / 1024).toFixed(1)} KB</td></tr>`).join('')
      : `<tr><td colspan="2" style="color:var(--ink-3);">${isZh ? '每次本地写入自动创建时间戳防错快照（演示模式存内存）。' : 'Timestamped atomic snapshots created automatically on every local write.'}</td></tr>`;

    document.getElementById('txBody').innerHTML = (d.transactions || []).length
      ? d.transactions.map(tx => {
          const src = normalizeDecisionSourceLocal(tx.decision_source, `${tx.note || ''} ${tx.quadrant || ''}`);
          return `
            <tr>
              <td class="tabular">${esc((tx.time_iso || '').slice(0, 10))}</td>
              <td><span class="badge-grade ${tx.action === 'buy' ? 'grade-right' : 'grade-wrong'}">${esc(tx.action.toUpperCase())}</span></td>
              <td><strong>${esc(tx.symbol)}</strong></td>
              <td><span class="source-pill src-${esc(src)}">${esc(getSourceLabel(src))}</span></td>
              <td class="r tabular">${tx.qty}</td>
              <td class="r tabular">${tx.currency} ${tx.price}</td>
              <td class="r tabular ${(tx.realized_pnl || 0) >= 0 ? 'pos-val' : 'neg-val'}">${tx.realized_pnl ? `${tx.realized_pnl > 0 ? '+' : ''}${tx.currency} ${tx.realized_pnl}` : '—'}</td>
              <td style="font-size:12px;color:var(--ink-2);">${esc(pickLang(tx, 'note') || tx.quadrant || '')}</td>
            </tr>
          `;
        }).join('')
      : `<tr><td colspan="8" style="color:var(--ink-3);text-align:center;">${isZh ? '暂无交易记录。' : 'No transactions logged yet.'}</td></tr>`;
  }

  /* =====================================================================
   * INTERACTIVE HANDLERS & SWARM REPLAY CONTROLLER
   * ===================================================================== */

  function stopSwarmReplayTimer() {
    if (state.swarmReplayTimer) {
      clearInterval(state.swarmReplayTimer);
      state.swarmReplayTimer = null;
    }
    state.swarmReplaying = false;
  }

  window.goPage = function (page, filter) {
    stopSwarmReplayTimer();
    state.page = page;
    if (filter) state.posFilter = filter;
    document.querySelectorAll('.page-section').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById(`page-${page}`);
    if (target) target.classList.remove('hidden');
    document.querySelectorAll('#mainNav .nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    renderAll();
  };

  window.openSwarmArenaWithReplay = function () {
    const featured = findFeaturedP0Session(state.dashboard?.committeeSessions || []);
    if (featured) state.activeSwarmId = featured.id;
    window.goPage('swarm');
    window.startSwarmReplay();
  };

  window.jumpToFeaturedP0 = function () {
    const featured = findFeaturedP0Session(state.dashboard?.committeeSessions || []);
    if (!featured) return;
    stopSwarmReplayTimer();
    state.activeSwarmId = featured.id;
    state.swarmVisiblePhase = 3;
    renderSwarmArena(state.dashboard);
    showToast(state.lang === 'zh'
      ? `已定位红队抓假战例：${featured.symbol}`
      : `Jumped to Featured P0 Catch: ${featured.symbol}`);
  };

  window.inspectSessionInSwarm = function (sessionId) {
    state.activeSwarmId = sessionId;
    state.swarmVisiblePhase = 3;
    window.goPage('swarm');
  };

  window.selectSwarmSession = function (sessionId) {
    stopSwarmReplayTimer();
    state.activeSwarmId = sessionId;
    state.swarmVisiblePhase = 3;
    renderSwarmArena(state.dashboard);
  };

  window.jumpSwarmPhase = function (idx) {
    stopSwarmReplayTimer();
    state.swarmVisiblePhase = idx;
    renderSwarmArena(state.dashboard);
    const el = document.getElementById(`swarmPhase${idx}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  window.showAllSwarmPhases = function () {
    stopSwarmReplayTimer();
    state.swarmVisiblePhase = 3;
    renderSwarmArena(state.dashboard);
  };

  window.startSwarmReplay = function () {
    stopSwarmReplayTimer();
    state.swarmReplaying = true;
    state.swarmVisiblePhase = 0;
    renderSwarmArena(state.dashboard);

    const p0 = document.getElementById('swarmPhase0');
    if (p0) { p0.classList.remove('phase-entering'); void p0.offsetWidth; p0.classList.add('phase-entering'); }

    state.swarmReplayTimer = setInterval(() => {
      if (state.swarmVisiblePhase >= 3) {
        stopSwarmReplayTimer();
        showToast(state.lang === 'zh' ? '4 阶段蜂群推演回放完成' : '4-Stage Swarm replay complete');
        return;
      }
      state.swarmVisiblePhase += 1;
      renderSwarmArena(state.dashboard);
      const curEl = document.getElementById(`swarmPhase${state.swarmVisiblePhase}`);
      if (curEl) {
        curEl.classList.remove('phase-entering');
        void curEl.offsetWidth;
        curEl.classList.add('phase-entering');
        curEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 900);
  };

  window.switchPreset = async function (presetId) {
    stopSwarmReplayTimer();
    await api('/api/preset/load', 'POST', { preset_id: presetId });
    state.expandedDebates.clear();
    state.activeSwarmId = null;
    state.swarmVisiblePhase = 3;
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
      const enableRedTeam = document.getElementById('dbEnableRedTeam')?.checked !== false;
      const includeSec = Boolean(document.getElementById('dbIncludeSec')?.checked);
      const payload = {
        symbol: document.getElementById('dbSymbol').value.trim(),
        desk_type: document.getElementById('dbDeskType').value,
        topic: document.getElementById('dbTopic').value.trim(),
        background: document.getElementById('dbBackground').value.trim(),
        lang: state.lang,
        include_sec: includeSec,
        enable_red_team: enableRedTeam,
        auto_save: true,
        llm: (llmUrl && llmModel) ? { baseUrl: llmUrl, model: llmModel, apiKey: llmKey, singleShot: !isolated } : null
      };
      if (!payload.symbol || !payload.topic) {
        return showToast(state.lang === 'zh' ? '请填写标的代码和议题' : 'Symbol and topic are required');
      }
      const res = await api('/api/committee/run', 'POST', payload);
      closeModal('debateModal');
      if (res.session?.id) {
        state.expandedDebates.add(res.session.id);
        state.activeSwarmId = res.session.id;
      }
      await loadDashboard(false);
      goPage('swarm');
      startSwarmReplay();
      showToast(state.lang === 'zh' ? '4 阶段蜂群已完成推演并入账' : '4-Stage Swarm verdict logged & opened in Arena');
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
    }
  };

  /* =====================================================================
   * MODAL 2: V2.0 4D ADVISOR SCORECARD GRADING
   * ===================================================================== */

  function renderFourDimGrid() {
    const isZh = state.lang === 'zh';
    const advisors = (state.dashboard?.advisors || []).slice().sort((a, b) => a.seat_no - b.seat_no);
    document.getElementById('revFourDimGrid').innerHTML = advisors.map(a => {
      const g = state.revGradesDraft[a.id] || { direction: 0, lifesaver: 0, fact_penalty: 0 };
      const dirs = [-2, -1, 0, 1, 2];
      return `
        <div class="fd-row">
          <div class="fd-seat-name">${esc(isZh ? a.name_zh : a.name_en)}</div>
          <div class="fd-dir-group">
            ${dirs.map(v => {
              const active = g.direction === v;
              const tone = v > 0 ? 'pos' : (v < 0 ? 'neg' : '');
              return `<button type="button" class="fd-dir-btn ${active ? `active ${tone}` : ''}" onclick="setSeatGradeDir('${esc(a.id)}',${v})">${v > 0 ? `+${v}` : v}</button>`;
            }).join('')}
          </div>
          <button type="button" class="fd-toggle-btn ${g.lifesaver > 0 ? 'active-life' : ''}" onclick="toggleSeatGradeFlag('${esc(a.id)}','lifesaver')">
            🛡️ ${isZh ? '救命 +1' : 'Lifesaver +1'}
          </button>
          <button type="button" class="fd-toggle-btn ${g.fact_penalty < 0 ? 'active-pen' : ''}" onclick="toggleSeatGradeFlag('${esc(a.id)}','fact_penalty')">
            ⚠️ ${isZh ? '硬伤 -1' : 'Penalty -1'}
          </button>
        </div>
      `;
    }).join('');
  }

  window.setSeatGradeDir = function (seatId, val) {
    if (!state.revGradesDraft[seatId]) state.revGradesDraft[seatId] = { direction: 0, lifesaver: 0, fact_penalty: 0 };
    state.revGradesDraft[seatId].direction = val;
    renderFourDimGrid();
  };

  window.toggleSeatGradeFlag = function (seatId, field) {
    if (!state.revGradesDraft[seatId]) state.revGradesDraft[seatId] = { direction: 0, lifesaver: 0, fact_penalty: 0 };
    if (field === 'lifesaver') {
      state.revGradesDraft[seatId].lifesaver = state.revGradesDraft[seatId].lifesaver > 0 ? 0 : 1;
    } else if (field === 'fact_penalty') {
      state.revGradesDraft[seatId].fact_penalty = state.revGradesDraft[seatId].fact_penalty < 0 ? 0 : -1;
    }
    renderFourDimGrid();
  };

  window.openReviewModal = function (sessionId) {
    const isZh = state.lang === 'zh';
    const s = (state.dashboard?.committeeSessions || []).find(x => x.id === sessionId);
    if (!s) return;
    document.getElementById('revSessionId').value = s.id;
    const lt = s.live_tracking || {};
    const autoPriceStr = (!s.review?.price_after && lt.current_price != null)
      ? `${lt.currency || 'USD'} ${lt.current_price} (${lt.move_pct >= 0 ? '+' : ''}${lt.move_pct}%)`
      : (s.review?.price_after || '');

    document.getElementById('revSessionSummary').innerHTML = `
      <strong>${esc(s.date)} · ${esc(s.symbol)}</strong> — ${esc(pickLang(s, 'topic'))}
      <div style="margin-top:4px;color:var(--ink-2);">${esc(pickLang(s, 'action'))}</div>
    `;

    const ctxEl = document.getElementById('revSwarmContext');
    const normRt = normalizeRedTeam(s.red_team, s.rounds_executed, new Set((state.dashboard?.advisors || []).map(a => a.id)));
    if (normRt || s.price_ladder) {
      ctxEl.classList.remove('hidden');
      ctxEl.innerHTML = `
        ${normRt ? `<div><strong>${isZh ? 'R 号红队审计：' : 'Seat R Audit: '}</strong>${esc(pickLang(normRt, 'summary'))}</div>` : ''}
        ${s.price_ladder ? `<div><strong>${isZh ? '原定买点 / 止损：' : 'Original Ladder: '}</strong>${esc(extractLadderField(s.price_ladder, 'buy_zone'))} ｜ ${esc(extractLadderField(s.price_ladder, 'invalidation_stop'))}</div>` : ''}
      `;
    } else {
      ctxEl.classList.add('hidden');
    }

    document.getElementById('revStatus').value = s.review?.status === 'pending' ? 'right' : (s.review?.status || 'right');
    document.getElementById('revPriceAfter').value = autoPriceStr;
    document.getElementById('revNote').value = pickLang(s.review || {}, 'note') || '';

    // Pre-populate 4D seat grades
    const existingGrades = s.review?.seat_grades || {};
    const bestSet = new Set(s.review?.best_seats || []);
    const p0Seats = new Set();
    (normRt?.findings || []).filter(f => f.severity === 'P0').forEach(f => f.target_ids.forEach(id => p0Seats.add(id)));

    state.revGradesDraft = {};
    for (const a of (state.dashboard?.advisors || [])) {
      const ex = existingGrades[a.id];
      if (ex) {
        state.revGradesDraft[a.id] = {
          direction: clamp(-2, 2, Number(ex.direction) || 0),
          lifesaver: Number(ex.lifesaver) > 0 ? 1 : 0,
          fact_penalty: Number(ex.fact_penalty) < 0 ? -1 : 0
        };
      } else {
        state.revGradesDraft[a.id] = {
          direction: bestSet.has(a.id) ? 1 : 0,
          lifesaver: 0,
          fact_penalty: p0Seats.has(a.id) ? -1 : 0
        };
      }
    }

    renderFourDimGrid();
    document.getElementById('reviewModal').classList.remove('hidden');
  };

  window.submitReview = async function () {
    const id = document.getElementById('revSessionId').value;
    const seat_grades = JSON.parse(JSON.stringify(state.revGradesDraft));
    const best_seats = Object.entries(seat_grades)
      .filter(([sid, g]) => sid !== 'seat-00-future-self' && (g.direction > 0 || g.lifesaver > 0))
      .map(([sid]) => sid);

    await api('/api/committee/review', 'POST', {
      id,
      status: document.getElementById('revStatus').value,
      price_after: document.getElementById('revPriceAfter').value.trim(),
      best_seats,
      seat_grades,
      note: document.getElementById('revNote').value.trim()
    });
    closeModal('reviewModal');
    await loadDashboard(false);
    showToast(state.lang === 'zh' ? '四维打分已保存，棒球卡乘数与有效权重已实时重算' : '4D grades saved — scorecards & effective weights recalculated');
  };

  /* =====================================================================
   * MODAL 3, 4, 10: ADVISOR PROMPT, SEAT #0 WIZARD, RECRUIT CUSTOM SEAT
   * ===================================================================== */

  window.openAdvisorModal = function (id) {
    const a = (state.dashboard?.advisors || []).find(x => x.id === id);
    if (!a) return;
    document.getElementById('advId').value = a.id;
    document.getElementById('advSeatNo').value = a.seat_no;
    document.getElementById('advModalTitle').textContent = state.lang === 'zh' ? `自定义顾问提示词 · ${a.name_zh}` : `Customize Prompt · ${a.name_en}`;
    document.getElementById('advNameZh').value = a.name_zh || '';
    document.getElementById('advNameEn').value = a.name_en || '';
    document.getElementById('advStyleZh').value = a.style_zh || '';
    document.getElementById('advStyleEn').value = a.style_en || '';
    document.getElementById('advPrompt').value = a.prompt || '';
    document.getElementById('btnResetAdv').style.visibility = (a.is_custom && isDefaultSeat(a.id)) ? 'visible' : 'hidden';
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

  window.openRecruitModal = function () {
    const specs = (state.dashboard?.advisors || []).filter(a => inferRoleType(a) === 'specialist');
    const nextNo = Math.max(6, ...specs.map(s => Number(s.seat_no) || 0)) + (specs.some(s => Number(s.seat_no) >= 6) ? 1 : 0);
    const actualNext = specs.reduce((m, s) => Math.max(m, Number(s.seat_no) || 0), 5) + 1;
    const n = Math.max(6, actualNext, nextNo === actualNext ? actualNext : actualNext);
    document.getElementById('recruitModalTitle').textContent = state.lang === 'zh'
      ? `招募第 #${n} 号自定义顾问席位`
      : `Recruit Custom Advisor Seat #${n}`;
    document.getElementById('recNameEn').value = `Seat #${n} · Quant Risk & Options`;
    document.getElementById('recNameZh').value = `${n} 号席位 · 量化期权与尾部对冲`;
    document.getElementById('recStyleEn').value = 'Implied Volatility & Tail-Risk Hedging';
    document.getElementById('recStyleZh').value = '隐含波动率曲面与尾部对冲';
    document.getElementById('recBadge').value = state.lang === 'zh' ? '量化对冲' : 'Quant Risk';
    document.getElementById('recColor').value = '#0f766e';
    document.getElementById('recWSafety').value = 10;
    document.getElementById('recWGrowth').value = 15;
    document.getElementById('recWMomentum').value = 20;
    document.getElementById('recWBagholder').value = 15;
    document.getElementById('recPrompt').value = `# Seat #${n} · Custom Specialist\n\n## Core Mandate\nAudit implied volatility skew, tail-risk drawdowns, and hedge cost before approving any new risk allocation.`;
    document.getElementById('recruitModal').classList.remove('hidden');
  };

  window.submitRecruitAdvisor = async function () {
    try {
      const specs = (state.dashboard?.advisors || []).filter(a => inferRoleType(a) === 'specialist');
      const nextNo = specs.reduce((m, s) => Math.max(m, Number(s.seat_no) || 0), 5) + 1;
      const nameEn = document.getElementById('recNameEn').value.trim();
      const nameZh = document.getElementById('recNameZh').value.trim() || nameEn;
      const styleEn = document.getElementById('recStyleEn').value.trim() || 'Custom Specialist';
      const styleZh = document.getElementById('recStyleZh').value.trim() || styleEn;
      const badgeRaw = document.getElementById('recBadge').value.trim() || `#${nextNo}`;
      const color = document.getElementById('recColor').value || '#0f766e';
      const prompt = document.getElementById('recPrompt').value.trim();
      if (!nameEn || !prompt) {
        return showToast(state.lang === 'zh' ? '请填写席位名称与系统提示词' : 'Seat name and system prompt are required');
      }

      const slug = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || `custom-${nextNo}`;
      const id = `seat-${String(nextNo).padStart(2, '0')}-${slug}`;
      const default_weights = {
        safety: Math.max(0, Number(document.getElementById('recWSafety').value) || 0),
        growth: Math.max(0, Number(document.getElementById('recWGrowth').value) || 0),
        momentum: Math.max(0, Number(document.getElementById('recWMomentum').value) || 0),
        bagholder: Math.max(0, Number(document.getElementById('recWBagholder').value) || 0)
      };

      await api('/api/advisors', 'POST', {
        id,
        seat_no: nextNo,
        seat_code: `#${nextNo}`,
        role_type: 'specialist',
        name_en: nameEn,
        name_zh: nameZh,
        style_en: styleEn,
        style_zh: styleZh,
        badge_en: badgeRaw,
        badge_zh: badgeRaw,
        color,
        default_weights,
        prompt,
        is_custom: true
      });
      closeModal('recruitModal');
      await loadDashboard(false);
      showToast(state.lang === 'zh'
        ? `已招募 #${nextNo} 号席位（进入试用期 0/5 · 锁定 1.00x）`
        : `Recruited Seat #${nextNo} (Probation 0/5 · Locked 1.00x)`);
    } catch (err) {
      showToast(err.message);
    }
  };

  window.deleteCustomSeat = async function (seatId) {
    const ok = window.confirm(state.lang === 'zh'
      ? '确定移除这个自定义招募席位吗？'
      : 'Remove this custom recruited advisor seat?');
    if (!ok) return;
    try {
      if (isStaticDemo) {
        await api('/api/advisors/delete', 'POST', { id: seatId });
      } else {
        try {
          await api(`/api/advisors/${encodeURIComponent(seatId)}`, 'DELETE');
        } catch (_) {
          await api('/api/advisors/delete', 'POST', { id: seatId });
        }
      }
      await loadDashboard(false);
      showToast(state.lang === 'zh' ? '已移除自定义席位并重算权重矩阵' : 'Custom seat removed & weights recalculated');
    } catch (err) {
      showToast(err.message);
    }
  };

  window.openWizardModal = function () {
    document.getElementById('wizardModal').classList.remove('hidden');
  };

  window.applySeat0Wizard = async function () {
    const cushion = document.getElementById('wizCushion').value.trim() || '12+ months emergency cash ring-fenced outside this portfolio';
    const biases = document.getElementById('wizBiases').value.trim() || 'Chasing rallies after selling early; refusing to settle -40% losers';
    const focus = document.getElementById('wizFocus').value.trim() || 'Protect weekday deep work; max 20 min/day on market checks';
    const phrase = document.getElementById('wizPhrase').value.trim() || 'Are you rushing again? Step back — Command handles this.';

    const seat0 = (state.dashboard?.advisors || []).find(a => inferRoleType(a) === 'commander') || { id: 'seat-00-future-self', seat_no: 0 };
    const customPrompt = `# Seat #0 · Future Self (Personalized Investment Commander)\n\n## My Core Profile\n- **Financial Cushion**: ${cushion}\n- **Known Behavioral Traps**: ${biases}\n- **Career & Sleep Red Line**: ${focus}\n- **Signature Wake-Up Call**: "${phrase}"\n\n## Decision Protocol\n1. Never average specialists into bland consensus — apply Scorecard-weighted Dynamic Authority.\n2. Audit Seat R Red-Team findings first before finalizing.\n3. Output ONLY a 3-sentence verdict plus a 4-tier Anti-Paralysis Price Ladder.`;

    await api('/api/advisors', 'POST', { ...seat0, prompt: customPrompt });
    closeModal('wizardModal');
    await loadDashboard(false);
    showToast(state.lang === 'zh' ? '你的专属 0 号总指挥已生成并私有保存' : 'Custom Seat #0 generated & saved privately');
  };

  /* =====================================================================
   * MODALS 5–9: TRADE, CSV, RULES, CASH FLOW, KNOW-HOW, EXPORT
   * ===================================================================== */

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
        decision_source: document.getElementById('trSource').value,
        cashAccountId: document.getElementById('trCashAcc').value || null,
        note: document.getElementById('trNote').value.trim()
      });
      closeModal('tradeModal');
      await loadDashboard(false);
      showToast(state.lang === 'zh' ? '交易已入账并更新胜率归因' : 'Trade recorded & Post-Mortem updated');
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
    if (!title) return showToast(state.lang === 'zh' ? '请填写心法标题' : 'Title required');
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

  // Event Bindings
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

  const VALID_PAGES = new Set(['overview', 'positions', 'ammo', 'swarm', 'debates', 'advisors', 'knowhow', 'ledger']);

  function resolveInitialPage() {
    const qsPage = new URLSearchParams(location.search).get('page');
    if (qsPage && VALID_PAGES.has(qsPage)) return qsPage;
    const hashPage = String(location.hash || '').replace(/^#/, '').split('?')[0].trim().toLowerCase();
    if (hashPage && VALID_PAGES.has(hashPage)) return hashPage;
    return null;
  }

  window.addEventListener('hashchange', () => {
    const hp = String(location.hash || '').replace(/^#/, '').split('?')[0].trim().toLowerCase();
    if (hp && VALID_PAGES.has(hp) && hp !== state.page) window.goPage(hp);
  });

  initStaticStore();
  const qs = new URLSearchParams(location.search);
  const initPage = resolveInitialPage();
  const initOpen = qs.get('open');
  loadDashboard(false).then(() => {
    if (initPage) window.goPage(initPage);
    if (initOpen === 'review' && state.dashboard?.committeeSessions?.[0]) {
      window.openReviewModal(state.dashboard.committeeSessions[0].id);
    } else if (initOpen === 'debate') {
      window.openDebateModal();
    } else if (initOpen === 'recruit') {
      window.openRecruitModal();
    } else if (initOpen === 'advisor' && state.dashboard?.advisors?.[1]) {
      window.openAdvisorModal(state.dashboard.advisors[1].id);
    } else if (initOpen === 'csv') {
      window.openCsvImportModal();
    }
  }).catch(err => showToast(err.message));
})();
