// Seat Zero Committee Engine (v1.1.0):
// 1. Dynamic Authority Weighting Matrix (never averages opposing styles)
// 2. True Two-Stage Isolated Multi-Seat LLM Debate (Stage 1: 5 isolated blind seats -> Stage 2: Seat #0 synthesis)
// 3. Optional Single-Shot fast mode for low-latency endpoints
// 4. Honest Deterministic Behavioral Pre-Flight (when no LLM is connected — never fakes AI or produces identical stances)

const accounting = require('./accounting');

const WEIGHT_MATRICES = {
  safety: {
    label_zh: '安全垫 / 核心压舱资产',
    label_en: 'Core / Safety Asset',
    weights: { 1: 50, 2: 30, 3: 0, 4: 0, 5: 20 },
    veto_note_zh: '3 号激进波段派今日 0% 否决权（不拿短线尺子乱砍压舱石）',
    veto_note_en: 'Seat #3 Momentum has 0% veto power on long-term safety anchors.'
  },
  growth: {
    label_zh: '高成长科技 / AI 龙头',
    label_en: 'High-Growth Tech / AI Leader',
    weights: { 1: 0, 2: 25, 3: 20, 4: 20, 5: 35 },
    veto_note_zh: '1 号保守价值派今日 0% 否决权（仅作财务/估值风险提示，防止错过科技复利）',
    veto_note_en: 'Seat #1 Deep Value has 0% veto power here (risk warning only, prevents missing tech compounders).'
  },
  momentum: {
    label_zh: '波段突破 / 题材催化 / 高弹性',
    label_en: 'Momentum Swing / Catalyst',
    weights: { 1: 0, 2: 20, 3: 45, 4: 35, 5: 0 },
    veto_note_zh: '1 号与 5 号长线派今日 0% 否决权（按量价赔率与硬止损定输赢）',
    veto_note_en: 'Seats #1 and #5 have 0% veto power; governed strictly by price/volume odds & stop rules.'
  },
  bagholder: {
    label_zh: '深套腰斩仓去留结算',
    label_en: 'Deep Drawdown Settlement Audit',
    weights: { 1: 20, 2: 0, 3: 40, 4: 40, 5: 0 },
    veto_note_zh: '禁用一切“等回本”情绪幻想，强制执行空仓测试',
    veto_note_en: 'Breakeven illusions banned; governed by Empty-Hand Test & capital structure audit.'
  }
};

function getWeightMatrix(deskType = 'growth') {
  return WEIGHT_MATRICES[deskType] || WEIGHT_MATRICES.growth;
}

function validateLlmBaseUrl(rawUrl) {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) throw new Error('LLM baseUrl is required');
  let parsed;
  try {
    parsed = new URL(cleaned);
  } catch (_) {
    throw new Error('Invalid LLM baseUrl format');
  }
  const host = parsed.hostname.toLowerCase();
  const isLoopback = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';

  // Block cloud metadata and private non-loopback SSRF targets
  if (/^169\.254\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
    throw new Error('Private network / metadata endpoints are blocked for security. Use localhost/127.0.0.1 for local models or HTTPS for remote APIs.');
  }
  if (parsed.protocol === 'http:' && !isLoopback) {
    throw new Error('Remote LLM endpoints must use https:// (http:// is allowed only for localhost / 127.0.0.1).');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Unsupported LLM URL protocol');
  }
  return cleaned;
}

async function callOpenAiJson(llmConfig, systemPrompt, userPrompt, timeoutMs = 40000) {
  const baseUrl = validateLlmBaseUrl(llmConfig.baseUrl);
  const model = String(llmConfig.model || '').trim();
  const apiKey = String(llmConfig.apiKey || '').trim();
  if (!model) throw new Error('LLM model name is required');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.35,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`LLM HTTP ${res.status}: ${errText.slice(0, 160)}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('LLM response did not contain valid JSON');
    return JSON.parse(jsonMatch[0]);
  } finally {
    clearTimeout(timer);
  }
}

function buildContextPayload({ symbol, topic, background, factPack, dashboard, guardrails }) {
  const posText = factPack?.existing_position
    ? `Holds ${factPack.existing_position.qty} shares @ avg ${factPack.existing_position.avg_cost} ${factPack.existing_position.currency}`
    : 'No existing position';

  return JSON.stringify({
    symbol,
    topic,
    user_context_and_emotion: background || 'Not specified',
    portfolio_snapshot: {
      total_liquid_usd: dashboard?.kpi?.totalAllUsd,
      instant_ammo_usd: dashboard?.kpi?.instantAmmoUsd,
      risk_ratio_pct: dashboard?.kpi?.riskRatioInvestablePct,
      existing_position: posText
    },
    behavioral_guardrails: guardrails || { risk_level: 'CLEAN', flags: [] },
    hard_fact_pack: factPack
  }, null, 2);
}

// True Two-Stage Isolated Debate:
// Stage 1: Each specialist seat (#1-#5) evaluates independently WITHOUT seeing the other 4 seats (zero echo chamber).
// Stage 2: Seat #0 (Future Self) reviews all 5 isolated memos + dynamic authority matrix + behavioral guardrails.
async function runIsolatedTwoStageCommittee(params, llmConfig) {
  const { deskType, advisors, lang = 'zh' } = params;
  const matrix = getWeightMatrix(deskType);
  const seat0 = advisors.find(a => a.seat_no === 0);
  const specialists = advisors.filter(a => a.seat_no > 0).sort((a, b) => a.seat_no - b.seat_no);
  const contextJson = buildContextPayload(params);
  const langRule = lang === 'zh'
    ? 'Respond in crisp Simplified Chinese (大白话，犀利简洁).'
    : 'Respond in crisp, direct English.';

  // Stage 1: Parallel isolated specialist evaluations
  const stage1Results = await Promise.all(specialists.map(async seat => {
    const role = lang === 'zh' ? seat.name_zh : seat.name_en;
    const weight = matrix.weights[seat.seat_no] ?? 0;
    const sys = [
      `You are ${role} (Seat #${seat.seat_no}) in an ISOLATED blind evaluation.`,
      'You CANNOT see what other advisors think. Stay 100% loyal to your own philosophy even if unpopular.',
      'Do NOT invent financial numbers missing from hard_fact_pack; mark missing figures as unverified.',
      langRule,
      'Output VALID JSON ONLY with exact keys: stance ("buy"|"no_buy"|"sell"|"neutral"), short (2-3 sharp sentences grounded in facts).',
      '',
      seat.prompt
    ].join('\n');

    try {
      const out = await callOpenAiJson(llmConfig, sys, contextJson, 35000);
      return {
        seat_no: seat.seat_no,
        seat_id: seat.id,
        role,
        weight,
        stance: ['buy', 'no_buy', 'sell', 'neutral'].includes(out.stance) ? out.stance : 'neutral',
        short: String(out.short || '').trim()
      };
    } catch (err) {
      return {
        seat_no: seat.seat_no,
        seat_id: seat.id,
        role,
        weight,
        stance: 'neutral',
        short: lang === 'zh'
          ? `[席位响应异常] ${err.message}`
          : `[Seat timeout/error] ${err.message}`
      };
    }
  }));

  // Stage 2: Seat #0 Commander synthesis
  const seat0Sys = [
    'You are Seat #0 — the user\'s Future Self (Investment Commander).',
    'The 5 specialists below spoke in STRICT ISOLATION. Never average their stances into mushy consensus.',
    `Apply the Dynamic Authority Weights (${matrix.label_en}): ${JSON.stringify(matrix.weights)}`,
    `Veto Rule: ${matrix.veto_note_en}`,
    'Run the 5-point behavioral pre-flight check using behavioral_guardrails and user_context_and_emotion.',
    langRule,
    'Output VALID JSON ONLY with exact keys: decision_type ("buy"|"no_buy"|"sell"|"neutral"), action (short 2-5 word badge), verdict (brutally concise 3-part verdict <= 120 words), commander_reason (1-2 sentences citing weights + triggered behavioral flags).',
    '',
    seat0 ? seat0.prompt : 'Be calm, concise, and direct.'
  ].join('\n');

  const stage2Input = JSON.stringify({
    decision_context: JSON.parse(contextJson),
    isolated_specialist_memos: stage1Results
  }, null, 2);

  const cmdOut = await callOpenAiJson(llmConfig, seat0Sys, stage2Input, 40000);

  return {
    mode: 'isolated_2stage',
    model: llmConfig.model,
    decision_type: ['buy', 'no_buy', 'sell', 'neutral'].includes(cmdOut.decision_type) ? cmdOut.decision_type : 'neutral',
    action: String(cmdOut.action || 'WAIT').trim(),
    verdict: String(cmdOut.verdict || '').trim(),
    commander_reason: String(cmdOut.commander_reason || '').trim(),
    opinions: stage1Results,
    weight_matrix: matrix
  };
}

async function runSingleShotLlmCommittee(params, llmConfig) {
  const { deskType, advisors, lang = 'zh' } = params;
  const matrix = getWeightMatrix(deskType);
  const seat0 = advisors.find(a => a.seat_no === 0);
  const specialists = advisors.filter(a => a.seat_no > 0).sort((a, b) => a.seat_no - b.seat_no);

  const systemPrompt = [
    'You are orchestrating a Seat Zero Personal Investment Committee session.',
    'STRICT RULES:',
    '1. Seats #1-#5 MUST preserve their conflicting philosophies and MUST NOT average into bland consensus.',
    '2. Seat #0 applies the dynamic authority weights below, runs the 5-point behavioral check, and gives a concise 3-part verdict.',
    `3. Respond in ${lang === 'zh' ? 'Simplified Chinese (大白话，犀利简洁)' : 'crisp, direct English'}.`,
    '4. Output VALID JSON ONLY with keys: decision_type ("buy"|"no_buy"|"sell"|"neutral"), action, verdict, commander_reason, opinions (array of {seat_no, seat_id, role, stance, short}).',
    `DYNAMIC WEIGHTS (${matrix.label_en}): ${JSON.stringify(matrix.weights)}`,
    `VETO RULE: ${matrix.veto_note_en}`,
    '',
    '=== SEAT #0 ===',
    seat0 ? seat0.prompt : '',
    ...specialists.map(a => `--- Seat #${a.seat_no} (${a.id}, Weight ${matrix.weights[a.seat_no] ?? 0}%): ${lang === 'zh' ? a.name_zh : a.name_en} ---\n${a.prompt}`)
  ].join('\n');

  const parsed = await callOpenAiJson(llmConfig, systemPrompt, buildContextPayload(params), 45000);
  return {
    ...parsed,
    mode: 'single_shot_llm',
    model: llmConfig.model,
    weight_matrix: matrix
  };
}

async function runLiveLlmCommittee(params, llmConfig) {
  if (llmConfig && llmConfig.singleShot === true) {
    return runSingleShotLlmCommittee(params, llmConfig);
  }
  return runIsolatedTwoStageCommittee(params, llmConfig);
}

// Honest Deterministic Behavioral Pre-Flight (used when no LLM endpoint is configured).
// Preserves genuine philosophical clashes across Seats #1-#5 instead of outputting identical stances.
function runOfflineSimulation({ symbol, topic, background, deskType, factPack, dashboard, advisors, guardrails, lang = 'zh' }) {
  const matrix = getWeightMatrix(deskType);
  const isZh = lang === 'zh';
  const sym = String(symbol || 'TICKER').toUpperCase();
  const text = `${topic || ''} ${background || ''}`.toLowerCase();

  const gr = guardrails || { flags: [] };
  const fomoFlag = gr.flags.some(f => f.code === 'POST_SALE_FOMO');
  const bagFlag = gr.flags.some(f => f.code === 'SUNK_COST_BAGHOLDER');
  const sleepFlag = gr.flags.some(f => f.code === 'SLEEP_TEST_CONCENTRATION');

  const fomoHit = fomoFlag || /fomo|卖飞|追高|chasing|sold early|missed|暴涨|飙升|冲进去/.test(text);
  const bagHit = bagFlag || /套|亏|腰斩|回本|bag|down|underwater|breakeven|割肉/.test(text) || deskType === 'bagholder';
  const extended = typeof factPack?.dist_from_sma20_pct === 'number' && factPack.dist_from_sma20_pct > 8;
  const downtrend = factPack?.trend_regime === 'DOWNTREND_BELOW_20_50';
  const pxStr = factPack?.price ? `${factPack.currency || 'USD'} ${factPack.price}` : (isZh ? '待核实' : 'Unverified');

  let decision_type = 'no_buy';
  let action = isZh ? '暂缓 · 等更优赔率' : 'WAIT · Better R/R';
  let verdict = '';
  let commander_reason = '';

  if (bagHit) {
    decision_type = 'sell';
    action = isZh ? '果断结算 · 空仓测试' : 'SELL · Empty-Hand Test';
    verdict = isZh
      ? `[规则预检] 建议先砍半或干脆结算 ${sym}。别拿“长线信仰”掩盖不敢认亏的心理——如果今天手里全是现金，你不会在这里买它。下一步：设定收盘前明确执行线，或接入 Claude Code MCP / 本地 Ollama 跑完整双阶段 AI 辩论。`
      : `[Pre-Flight Rule] Trim or settle ${sym} cleanly. Stop rebranding a broken trade as long-term conviction — if your account were 100% cash today, you wouldn't buy here. Next: connect MCP ($0 extra API) or local Ollama for a full isolated LLM debate.`;
    commander_reason = isZh
      ? `触发行为红灯 #4（沉没成本/怕结算）。动态权重由 3 号波段（40%）+ 4 号赔率（40%）主导。`
      : `Behavioral Flag #4 (Sunk-cost trap). Weighted by Seat #3 (40%) + Seat #4 (40%).`;
  } else if (fomoHit || extended) {
    decision_type = 'no_buy';
    action = isZh ? '不买 · 拦截 FOMO 追高' : 'PASS · FOMO Blocked';
    verdict = isZh
      ? `[规则预检] 今天不买 ${sym}（参考价 ${pxStr}）。你触发了卖飞/追高情绪红灯，而非新基本面变化。下一步：挂一个 20 日均线提醒并关掉行情软件。`
      : `[Pre-Flight Rule] PASS on ${sym} (${pxStr}). Behavioral Flag #1 (FOMO / extended entry) fired without new fundamentals. Next: set a 20-SMA alert and close the trading app.`;
    commander_reason = isZh
      ? `${fomoFlag ? '实盘交易流水确认你 30 天内刚卖过该标的；' : ''}${matrix.veto_note_zh}。`
      : `${fomoFlag ? 'Trade ledger confirms you sold this ticker within 30 days. ' : ''}${matrix.veto_note_en}`;
  } else if (downtrend) {
    decision_type = 'no_buy';
    action = isZh ? '观望 · 勿接飞刀' : 'WAIT · Downtrend';
    verdict = isZh
      ? `[规则预检] 暂缓重仓 ${sym}（${pxStr} 位于 20/50 日均线下方）。左侧抄底极耗心态，等放量站回 20 日均线或财报落地再审。`
      : `[Pre-Flight Rule] WAIT on ${sym} (${pxStr} sits below 20 & 50-day SMAs). Avoid catching falling knives; revisit after reclaiming 20-SMA.`;
    commander_reason = isZh
      ? `硬事实底单确认弱势趋势；${sleepFlag ? '且单票仓位已逼近睡眠红线。' : '优先保住活子弹与睡眠质量。'}`
      : `Fact-Pack confirms downtrend below key SMAs; ${sleepFlag ? 'single-name concentration also hits sleep-test threshold.' : 'protect dry powder.'}`;
  } else {
    decision_type = 'buy';
    const starter = Math.round((dashboard?.kpi?.investableUsd || 100000) * 0.025);
    action = isZh ? '小仓试错 · 2%–3% 双向门' : 'BUY · 2–3% Two-Way Door';
    verdict = isZh
      ? `[规则预检] 行为体检绿灯，可下 2%–3% 双向门观察仓（约 $${starter.toLocaleString()}），但 1 号保守派与 5 号成长派存在明显分歧。下一步：先写死退出开关，再通过 MCP/Ollama 跑一遍真 AI 隔离辩论核验基本面。`
      : `[Pre-Flight Rule] Behavioral checks clean for a 2–3% reversible starter (~$${starter.toLocaleString()}), though Value (#1) and Growth (#5) clash sharply. Next: write your invalidation rule and run live MCP/Ollama debate before sizing up.`;
    commander_reason = isZh
      ? `未触发情绪红灯，双向门仓位通过睡眠测试。${matrix.veto_note_zh}。`
      : `No behavioral red flags; two-way door sizing passes sleep test. ${matrix.veto_note_en}`;
  }

  // Genuine philosophical clashes across the 5 specialist seats (never all identical!)
  const specialists = advisors.filter(a => a.seat_no > 0).sort((a, b) => a.seat_no - b.seat_no);
  const opinions = specialists.map(a => {
    const w = matrix.weights[a.seat_no] ?? 0;
    const role = isZh ? a.name_zh : a.name_en;
    let stance = 'neutral';
    let short = '';
    if (a.seat_no === 1) {
      // Conservative Value ALWAYS resists momentum/growth chasing and demands FCF floor
      stance = bagHit ? 'sell' : (deskType === 'safety' && !fomoHit && !extended ? 'buy' : 'no_buy');
      short = isZh
        ? `[权重 ${w}%] 估值与现金流守门：${deskType === 'growth' ? '高成长溢价缺乏安全边际（今日 0% 否决权，仅提示扣 SBC 真实自由现金流与下行底线）。' : `先核实 ${sym} 在 ${pxStr} 的真实自由现金流与资产负债表底线。`}`
        : `[Weight ${w}%] Downside floor first: ${deskType === 'growth' ? 'rich growth multiple lacks margin of safety (0% veto weight here — forensic SBC & Real FCF risk warning logged).' : `demand verifiable Real FCF ex-SBC cushion at ${pxStr}.`}`;
    } else if (a.seat_no === 2) {
      stance = (fomoHit || downtrend) ? 'no_buy' : 'neutral';
      short = isZh
        ? `[权重 ${w}%] 宏观与流动性钟摆：不要孤立看个股，核对 10 年美债收益率与市场拥挤度，逆风期务必留足活子弹。`
        : `[Weight ${w}%] Macro & liquidity pendulum: check 10Y yields and sentiment crowding; preserve dry powder unless macro tailwind is clear.`;
    } else if (a.seat_no === 3) {
      stance = bagHit ? 'sell' : ((extended || downtrend || fomoHit) ? 'no_buy' : 'buy');
      short = isZh
        ? `[权重 ${w}%] 量价与均线纪律：${factPack?.sma_20 ? `20日均线 ${factPack.sma_20}` : '核对20/50均线'}，${extended ? '偏离均线过远绝不追阳线。' : downtrend ? '空头排列严禁接飞刀。' : '结构健康，但必须挂好破位止损线。'}`
        : `[Weight ${w}%] Tape & moving-average discipline (${factPack?.sma_20 ? `20-SMA ${factPack.sma_20}` : 'check 20/50-SMA'}): ${extended ? 'too extended to chase.' : downtrend ? 'broken downtrend — hands off.' : 'constructive structure if hard stop is pre-set.'}`;
    } else if (a.seat_no === 4) {
      stance = bagHit ? 'sell' : (fomoHit ? 'no_buy' : 'neutral');
      short = isZh
        ? `[权重 ${w}%] 预期差与筹码结构：共识越一致赔率越差，出手前先查近 90 天 Form 4 内部人减持与解禁日程。`
        : `[Weight ${w}%] Variant perception & supply overhang: crowded consensus ruins asymmetric odds — check Form 4 insider sales & lockup dates first.`;
    } else {
      stance = bagHit ? 'sell' : (fomoHit ? 'neutral' : 'buy');
      short = isZh
        ? `[权重 ${w}%] 长期商业本质：只把核心仓位留给未来 5 年护城河越挖越宽的公司；若只是题材博弈则严格限仓。`
        : `[Weight ${w}%] 5-year moat test: reserve core capital for widening business moats you can hold through -30%; cap speculative trades tightly.`;
    }
    return { seat_no: a.seat_no, seat_id: a.id, role, weight: w, stance, short };
  });

  return {
    mode: 'behavioral_preflight',
    decision_type,
    action,
    verdict,
    commander_reason,
    behavioral_guardrails: gr,
    opinions,
    weight_matrix: matrix,
    fact_pack: factPack
  };
}

module.exports = {
  WEIGHT_MATRICES,
  getWeightMatrix,
  validateLlmBaseUrl,
  runIsolatedTwoStageCommittee,
  runLiveLlmCommittee,
  runOfflineSimulation
};
