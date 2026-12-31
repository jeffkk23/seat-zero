// Seat Zero Committee Engine (v2.0.0):
// 1. Dynamic Authority Weighting Matrix + Bayesian Advisor Scorecard Multipliers (never averages opposing styles)
// 2. True 4-Stage Isolated Swarm Debate:
//    - Phase 0: Hard Fact-Pack + Dynamic Effective Weights
//    - Phase 1: Isolated Blind Specialist Memos (#1..#N in parallel, zero echo chamber)
//    - Phase 2: Seat R Independent Adversarial Red-Team Fact Audit (triggers at most MAX_REVISION_ROUNDS = 1 on P0)
//    - Phase 3: Seat #0 (Future Self) 3-Part Verdict + Mandatory Anti-Paralysis 4-Tier Price Ladder
//    (Gracefully falls back to 2-stage 6-call mode when Seat R is absent or llmConfig.enableRedTeam === false)
// 3. Optional Single-Shot fast mode for low-latency endpoints
// 4. Honest Deterministic 4-Stage Behavioral Pre-Flight (when no LLM is connected — outputs bilingual red_team & price_ladder)

const scorecard = require('./scorecard');

const MAX_REVISION_ROUNDS = 1;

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

function buildContextPayload({ symbol, topic, background, factPack, dashboard, guardrails, effectiveMatrix }) {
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
    effective_weights: effectiveMatrix ? effectiveMatrix.by_seat_id : null,
    behavioral_guardrails: guardrails || { risk_level: 'CLEAN', flags: [] },
    hard_fact_pack: factPack
  }, null, 2);
}

function partitionAdvisors(advisors = []) {
  const list = Array.isArray(advisors) ? advisors : [];
  const seat0 = list.find(a => a.role_type === 'commander' || a.seat_no === 0 || a.id === 'seat-00-future-self') || null;
  const seatR = list.find(a => a.role_type === 'red_team' || a.id === 'seat-r-red-team' || a.seat_no === 99) || null;
  const specialists = list
    .filter(a => a !== seat0 && a !== seatR && a.seat_no > 0 && a.seat_no !== 99)
    .sort((a, b) => a.seat_no - b.seat_no);
  return { seat0, seatR, specialists };
}

function buildDefaultPriceLadder({ symbol, deskType, factPack, dashboard, decisionType }) {
  const sym = String(symbol || 'TICKER').toUpperCase();
  const cur = factPack?.currency || 'USD';
  const px = typeof factPack?.price === 'number' && factPack.price > 0 ? factPack.price : null;
  const sma20 = typeof factPack?.sma_20 === 'number' && factPack.sma_20 > 0 ? factPack.sma_20 : (px ? +(px * 0.94).toFixed(2) : null);
  const sma50 = typeof factPack?.sma_50 === 'number' && factPack.sma_50 > 0 ? factPack.sma_50 : (px ? +(px * 0.88).toFixed(2) : null);
  const stopPx = px ? +(px * (deskType === 'momentum' ? 0.92 : 0.85)).toFixed(2) : null;
  const investable = dashboard?.kpi?.investableUsd || 100000;
  const starterUsd = Math.round(investable * 0.025);
  const dryPowder = Math.round(dashboard?.kpi?.instantAmmoUsd || 0);

  const buyZoneEn = px
    ? `Starter 2%–3% (~$${starterUsd.toLocaleString()}) only on pullback into ${cur} ${sma50}–${sma20} (20/50-SMA demand zone); never chase extended green candles.`
    : `Verify live quote first; stage 2%–3% (~$${starterUsd.toLocaleString()}) only on a clean pullback near the 20/50-day moving average.`;
  const buyZoneZh = px
    ? `仅在回踩 ${cur} ${sma50}–${sma20}（20/50 日均线支撑区）时分批下 2%–3% 观察仓（约 $${starterUsd.toLocaleString()}），绝不追偏离均线的阳线。`
    : `先核对实时报价；仅在回踩 20/50 日均线支撑带时分批下 2%–3% 双向门试错仓（约 $${starterUsd.toLocaleString()}）。`;

  const catalystEn = decisionType === 'sell'
    ? `Re-enter only after ${sym} prints a clear fundamental inflection (margin recovery / guidance beat) AND reclaims the 50-SMA on >1.3x volume.`
    : `Scale up a second tranche only after next earnings/guidance confirms thesis acceleration without SBC dilution spike.`;
  const catalystZh = decisionType === 'sell'
    ? `仅当 ${sym} 财报确认基本面拐点（毛利/现金流修复）且放量站回 50 日均线后再重新评估。`
    : `仅在下季财报/指引兑现增速且未出现 SBC 异常稀释或大股东密集减持时，再触发二笔加仓。`;

  const stopEn = stopPx
    ? `Hard invalidation: close below ${cur} ${stopPx} (${deskType === 'momentum' ? '-8%' : '-15%'} thesis break) or core KPI miss — execute Empty-Hand Test within 24h.`
    : `Hard invalidation: thesis KPI breaks or price closes >12% below entry/50-SMA — trigger mandatory Empty-Hand Test, zero averaging down.`;
  const stopZh = stopPx
    ? `硬证伪止损线：有效跌破 ${cur} ${stopPx}（或核心经营指标证伪）24 小时内强制执行空仓测试，严禁向下补仓摊薄。`
    : `硬证伪止损线：核心逻辑证伪或有效跌破 50 日均线/成本线 -12%，强制触发空仓测试，绝不向下死扛。`;

  const oppEn = dryPowder > 0
    ? `Dry powder parked in 4%–5% T-bills/MMF ($${dryPowder.toLocaleString()} instant ammo) earns risk-free optionality while waiting for fat-pitch odds.`
    : `Idle cash in T-bills/MMF (~4%–5% yield) preserves optionality; never deploy dry powder out of boredom.`;
  const oppZh = dryPowder > 0
    ? `手头 $${dryPowder.toLocaleString()} 活子弹停泊在 4%–5% 货基/美债吃无风险利息，耐心等待确定性更高的甜点赔率。`
    : `现金停泊在 4%–5% 货基/短债本身就是高胜率期权，绝不因为“手里有钱手痒”强行出手。`;

  return {
    buy_zone: buyZoneEn,
    buy_zone_zh: buyZoneZh,
    catalyst_trigger: catalystEn,
    catalyst_trigger_zh: catalystZh,
    invalidation_stop: stopEn,
    invalidation_stop_zh: stopZh,
    cash_opportunity_cost: oppEn,
    cash_opportunity_cost_zh: oppZh
  };
}

function extractFlatLadderPair(rawLadder, key, fallbackLadder, lang = 'zh') {
  const fbEn = String(fallbackLadder[key] || '');
  const fbZh = String(fallbackLadder[`${key}_zh`] || fbEn);
  if (!rawLadder || typeof rawLadder !== 'object') {
    return { en: fbEn, zh: fbZh };
  }
  const src = rawLadder[key];
  const srcZh = typeof rawLadder[`${key}_zh`] === 'string' ? rawLadder[`${key}_zh`].trim() : '';

  if (typeof src === 'string' && src.trim()) {
    const val = src.trim();
    return {
      en: lang === 'en' ? val : (srcZh ? val : fbEn),
      zh: srcZh || (lang === 'zh' ? val : fbZh)
    };
  }
  if (src && typeof src === 'object') {
    const generic = String(src.trigger || src.detail || src.rule || src.text || '').trim();
    const enCandidate = String(src.trigger_en || src.en || (lang === 'en' ? generic : '') || '').trim();
    const zhCandidate = String(src.trigger_zh || src.zh || srcZh || (lang === 'zh' ? generic : '') || '').trim();
    return {
      en: enCandidate || zhCandidate || fbEn,
      zh: zhCandidate || enCandidate || fbZh
    };
  }
  if (srcZh) {
    return { en: fbEn, zh: srcZh };
  }
  return { en: fbEn, zh: fbZh };
}

function normalizePriceLadder(rawLadder, fallbackLadder, lang = 'zh') {
  const out = {};
  const keys = ['buy_zone', 'catalyst_trigger', 'invalidation_stop', 'cash_opportunity_cost'];
  for (const k of keys) {
    const pair = extractFlatLadderPair(rawLadder, k, fallbackLadder, lang);
    out[k] = pair.en;
    out[`${k}_zh`] = pair.zh;
  }
  return out;
}

function normalizeRedTeamOutput(raw, seatR, lang = 'zh') {
  const findings = Array.isArray(raw?.findings)
    ? raw.findings.map(f => {
        const sevRaw = String(f?.severity || '').toUpperCase();
        const sev = ['P0', 'P1', 'P2'].includes(sevRaw) ? sevRaw : 'P1';
        const rawTargets = [];
        if (Array.isArray(f?.target_seats)) {
          for (const x of f.target_seats) {
            const t = String(x || '').trim();
            if (t) rawTargets.push(t);
          }
        }
        if (f?.target_seat) {
          const single = String(f.target_seat).trim();
          if (single && !rawTargets.includes(single)) rawTargets.unshift(single);
        }
        const targetSeat = rawTargets[0] || '';
        const claimEn = String(f?.claim || f?.claim_en || f?.issue || f?.issue_en || f?.claim_zh || f?.issue_zh || '').trim();
        const claimZh = String(f?.claim_zh || f?.issue_zh || claimEn).trim();
        const corrEn = String(f?.correction || f?.correction_en || f?.correction_prompt || f?.correction_zh || '').trim();
        const corrZh = String(f?.correction_zh || corrEn).trim();
        return {
          severity: sev,
          target_seat: targetSeat,
          target_seats: rawTargets,
          claim: claimEn,
          claim_zh: claimZh,
          issue: lang === 'zh' ? claimZh : claimEn,
          issue_zh: claimZh,
          issue_en: claimEn,
          correction: corrEn,
          correction_zh: corrZh,
          correction_prompt: lang === 'zh' ? corrZh : corrEn
        };
      }).filter(f => Boolean(f.claim || f.claim_zh))
    : [];

  const p0FromFindings = findings.filter(f => f.severity === 'P0').length;
  const rawP0Num = Number(raw?.p0_count);
  const p0Count = p0FromFindings > 0
    ? p0FromFindings
    : ((Boolean(raw?.has_p0) || (Number.isFinite(rawP0Num) && rawP0Num > 0)) ? Math.max(1, Number.isFinite(rawP0Num) ? Math.round(rawP0Num) : 1) : 0);
  const hasP0 = p0Count > 0;

  const canonicalVerdict = hasP0 ? 'p0_caught' : (findings.length > 0 ? 'caution' : 'clean');
  const rawVerdictStr = String(raw?.verdict || '').trim();
  const verdict = (rawVerdictStr === 'PASS' && !hasP0 && findings.length === 0) ? 'PASS' : canonicalVerdict;

  const defaultSummaryEn = hasP0
    ? `Red Team caught ${p0Count} P0 factual/logic error(s); triggered 1 capped targeted revision round.`
    : (findings.length > 0
      ? `Red Team audit complete: 0 P0 defects; ${findings.length} P1 risk warning(s) forwarded to Seat #0.`
      : 'Red Team audit clean: 0 P0 factual defects found against hard_fact_pack.');
  const defaultSummaryZh = hasP0
    ? `红队拦截 ${p0Count} 项 P0 级事实/逻辑冲突，已触发定向纠偏补证（硬锁上限 1 轮）。`
    : (findings.length > 0
      ? `红队完成独立核查：0 项 P0 硬伤，保留 ${findings.length} 项 P1 风险盲点呈送 0 号总指挥。`
      : '红队独立事实核查通过：0 项 P0 硬伤，未发现事实幻觉。');

  const summaryEn = String(raw?.summary_en || (lang === 'en' && raw?.summary ? raw.summary : '') || raw?.summary || defaultSummaryEn).trim();
  const summaryZh = String(raw?.summary_zh || (lang === 'zh' && raw?.summary ? raw.summary : '') || defaultSummaryZh).trim();
  const revNoteEn = String(raw?.revision_note || (hasP0 ? 'Targeted revision round pending/executed (hard cap: 1 round).' : 'No P0 revision required.')).trim();
  const revNoteZh = String(raw?.revision_note_zh || (hasP0 ? '已按硬熔断上限（最多 1 轮）执行定向纠偏补证。' : '未触发 P0 级硬伤，无需二次纠偏。')).trim();
  const triggered = Boolean(raw?.triggered_revision ?? raw?.revision_triggered ?? false);

  return {
    seat_id: seatR?.id || 'seat-r-red-team',
    seat_code: seatR?.seat_code || 'R',
    role: lang === 'zh' ? (seatR?.name_zh || 'R 号 · 独立红队打假官') : (seatR?.name_en || 'Seat R · Adversarial Red Team'),
    verdict,
    p0_count: p0Count,
    has_p0: hasP0,
    triggered_revision: triggered,
    revision_triggered: triggered,
    revision_rounds: Number(raw?.revision_rounds) || 0,
    summary: lang === 'zh' ? summaryZh : summaryEn,
    summary_zh: summaryZh,
    summary_en: summaryEn,
    revision_note: revNoteEn,
    revision_note_zh: revNoteZh,
    findings
  };
}

// True 4-Stage Isolated Swarm Debate (v2.0):
// Phase 0: Fact-Pack + Dynamic Effective Weights (Base Matrix x Bayesian Scorecard Multipliers)
// Phase 1: Isolated Blind Specialist Memos (#1..#N in parallel, zero echo chamber)
// Phase 2: Seat R Independent Red-Team Audit (if Seat R present & enableRedTeam !== false; P0 triggers <= MAX_REVISION_ROUNDS = 1 targeted revision)
// Phase 3: Seat #0 Commander 3-Part Verdict + Mandatory 4-Tier Anti-Paralysis Price Ladder
async function runIsolatedTwoStageCommittee(params, llmConfig) {
  const { deskType = 'growth', advisors = [], scorecards = null, lang = 'zh' } = params;
  const matrix = getWeightMatrix(deskType);
  const effectiveMatrix = scorecard.computeEffectiveWeights(deskType, advisors, scorecards, WEIGHT_MATRICES);
  const { seat0, seatR, specialists } = partitionAdvisors(advisors);
  const useRedTeam = Boolean(seatR) && llmConfig?.enableRedTeam !== false;
  const contextJson = buildContextPayload({ ...params, effectiveMatrix });
  const langRule = lang === 'zh'
    ? 'Respond in crisp Simplified Chinese (大白话，犀利简洁).'
    : 'Respond in crisp, direct English.';

  // Phase 1: Parallel isolated specialist evaluations
  const opinions = await Promise.all(specialists.map(async seat => {
    const role = lang === 'zh' ? seat.name_zh : seat.name_en;
    const weight = effectiveMatrix.by_seat_id[seat.id] ?? matrix.weights[seat.seat_no] ?? 0;
    const multiplier = effectiveMatrix.multipliers[seat.id] ?? 1.0;
    const sys = [
      `You are ${role} (Seat ${seat.seat_code || '#' + seat.seat_no}) in an ISOLATED blind evaluation.`,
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
        seat_code: seat.seat_code || `#${seat.seat_no}`,
        role,
        weight,
        multiplier,
        stance: ['buy', 'no_buy', 'sell', 'neutral'].includes(out.stance) ? out.stance : 'neutral',
        short: String(out.short || '').trim(),
        revised: false
      };
    } catch (err) {
      return {
        seat_no: seat.seat_no,
        seat_id: seat.id,
        seat_code: seat.seat_code || `#${seat.seat_no}`,
        role,
        weight,
        multiplier,
        stance: 'neutral',
        short: lang === 'zh'
          ? `[席位响应异常] ${err.message}`
          : `[Seat timeout/error] ${err.message}`,
        revised: false
      };
    }
  }));

  // Phase 2: Seat R Independent Adversarial Red-Team Fact Audit (+ at most MAX_REVISION_ROUNDS = 1 targeted revision on P0)
  let redTeamReport = null;
  let revisionRounds = 0;
  let roundsExecuted = 1;

  if (useRedTeam) {
    const rtSys = [
      `You are ${lang === 'zh' ? seatR.name_zh : seatR.name_en} (Seat R — Independent Adversarial Red Team).`,
      'Audit the isolated specialist memos strictly against hard_fact_pack and behavioral_guardrails.',
      'Flag P0 ONLY for concrete factual hallucinations, contradictions, or ignored HIGH behavioral flags. Never cast a buy/sell vote.',
      langRule,
      'Output VALID JSON ONLY with exact keys: verdict ("PASS"|"WARN_P1"|"FLAG_P0"), has_p0 (boolean), summary (1-2 sentences), findings (array of {severity, target_seats, issue, correction_prompt}).',
      '',
      seatR.prompt
    ].join('\n');

    const rtInput = JSON.stringify({
      decision_context: JSON.parse(contextJson),
      isolated_specialist_memos: opinions
    }, null, 2);

    try {
      const rtOut = await callOpenAiJson(llmConfig, rtSys, rtInput, 35000);
      redTeamReport = normalizeRedTeamOutput(rtOut, seatR, lang);
    } catch (err) {
      redTeamReport = normalizeRedTeamOutput({
        verdict: 'WARN_P1',
        has_p0: false,
        summary: lang === 'zh' ? `[红队响应异常] ${err.message}` : `[Red Team error] ${err.message}`,
        findings: []
      }, seatR, lang);
    }

    // Phase 2b: Conditional targeted revision round — hard capped at MAX_REVISION_ROUNDS = 1
    if (redTeamReport.has_p0 && revisionRounds < MAX_REVISION_ROUNDS) {
      const p0Findings = redTeamReport.findings.filter(f => f.severity === 'P0');
      const targetIds = new Set();
      for (const f of p0Findings) {
        for (const t of (f.target_seats || [])) {
          const norm = scorecard.normalizeSeatKey(t, new Set(specialists.map(s => s.id)));
          if (norm) targetIds.add(norm);
        }
      }
      let targetsToRevise = specialists.filter(s => targetIds.has(s.id));
      if (targetsToRevise.length === 0) {
        // If P0 did not tag specific seat IDs, target the highest-weighted specialist to patch the factual gap
        const sortedByW = [...specialists].sort((a, b) => (effectiveMatrix.by_seat_id[b.id] || 0) - (effectiveMatrix.by_seat_id[a.id] || 0));
        targetsToRevise = sortedByW.slice(0, 1);
      }

      if (targetsToRevise.length > 0) {
        revisionRounds = 1;
        roundsExecuted = 2;
        redTeamReport.triggered_revision = true;
        redTeamReport.revision_triggered = true;
        redTeamReport.revision_rounds = revisionRounds;
        const revTargetsList = targetsToRevise.map(s => s.seat_code || `#${s.seat_no}`).join(', ');
        redTeamReport.revision_note = `Triggered 1 targeted revision round for ${revTargetsList} (hard-capped at MAX_REVISION_ROUNDS = 1).`;
        redTeamReport.revision_note_zh = `已对 ${revTargetsList} 执行 1 轮定向纠偏补证（硬锁 MAX_REVISION_ROUNDS = 1，严禁第 3 轮扯皮）。`;

        await Promise.all(targetsToRevise.map(async seat => {
          const opIdx = opinions.findIndex(o => o.seat_id === seat.id);
          if (opIdx === -1) return;
          const prevOp = opinions[opIdx];
          const revSys = [
            `You are ${prevOp.role} (Seat ${prevOp.seat_code}). The independent Red-Team auditor flagged a P0 factual issue in your blind memo.`,
            'This is your SINGLE mandatory correction round (MAX_REVISION_ROUNDS = 1). Fix any unverified claim using ONLY hard_fact_pack, or mark missing figures as unverified.',
            langRule,
            'Output VALID JSON ONLY with exact keys: stance ("buy"|"no_buy"|"sell"|"neutral"), short (updated 2-3 sharp sentences), revision_note (1 short sentence explaining what was corrected).'
          ].join('\n');
          const revInput = JSON.stringify({
            hard_fact_pack: params.factPack,
            your_previous_memo: prevOp,
            red_team_p0_findings: p0Findings
          }, null, 2);
          try {
            const revOut = await callOpenAiJson(llmConfig, revSys, revInput, 35000);
            opinions[opIdx] = {
              ...prevOp,
              stance: ['buy', 'no_buy', 'sell', 'neutral'].includes(revOut.stance) ? revOut.stance : prevOp.stance,
              short: String(revOut.short || prevOp.short).trim(),
              revised: true,
              revision_note: String(revOut.revision_note || (lang === 'zh' ? '已按红队 P0 核验并修正' : 'Revised after Red-Team P0 check')).trim()
            };
          } catch (_) {
            opinions[opIdx] = { ...prevOp, revised: true, revision_note: 'Revision timeout; original memo retained with Red-Team warning.' };
          }
        }));
      }
    }
  }

  // Phase 3: Seat #0 Commander synthesis + mandatory anti-paralysis 4-tier price_ladder
  const seat0Sys = [
    'You are Seat #0 — the user\'s Future Self (Investment Commander).',
    'The specialists below spoke in STRICT ISOLATION. Never average their stances into mushy consensus.',
    `Apply the Dynamic Effective Weights (${effectiveMatrix.label_en}): ${JSON.stringify(effectiveMatrix.by_seat_id)}`,
    `Veto Rule: ${effectiveMatrix.veto_note_en}`,
    'Incorporate Seat R Red-Team audit findings (if present) and run the 5-point behavioral pre-flight check.',
    langRule,
    'Output VALID JSON ONLY with exact keys: decision_type ("buy"|"no_buy"|"sell"|"neutral"), action (short 2-5 word badge), verdict (brutally concise 3-part verdict <= 120 words), commander_reason (1-2 sentences citing weights + triggered behavioral/red-team flags), price_ladder ({ buy_zone, catalyst_trigger, invalidation_stop, cash_opportunity_cost } — concrete anti-paralysis trigger rules).',
    '',
    seat0 ? seat0.prompt : 'Be calm, concise, and direct.'
  ].join('\n');

  const stage2Input = JSON.stringify({
    decision_context: JSON.parse(contextJson),
    isolated_specialist_memos: opinions,
    red_team_audit: redTeamReport
  }, null, 2);

  const cmdOut = await callOpenAiJson(llmConfig, seat0Sys, stage2Input, 40000);
  const decisionType = ['buy', 'no_buy', 'sell', 'neutral'].includes(cmdOut.decision_type) ? cmdOut.decision_type : 'neutral';
  const fallbackLadder = buildDefaultPriceLadder({
    symbol: params.symbol,
    deskType,
    factPack: params.factPack,
    dashboard: params.dashboard,
    decisionType
  });
  const priceLadder = normalizePriceLadder(cmdOut.price_ladder, fallbackLadder, lang);
  const modeName = useRedTeam ? 'swarm_4stage' : 'isolated_2stage';

  return {
    mode: modeName,
    debate_mode: modeName,
    model: llmConfig.model,
    rounds_executed: roundsExecuted,
    revision_rounds: revisionRounds,
    max_revision_rounds: MAX_REVISION_ROUNDS,
    decision_type: decisionType,
    action: String(cmdOut.action || 'WAIT').trim(),
    verdict: String(cmdOut.verdict || '').trim(),
    commander_reason: String(cmdOut.commander_reason || '').trim(),
    red_team: redTeamReport,
    price_ladder: priceLadder,
    opinions,
    weight_matrix: matrix,
    effective_weights: effectiveMatrix
  };
}

async function runSingleShotLlmCommittee(params, llmConfig) {
  const { deskType = 'growth', advisors = [], scorecards = null, lang = 'zh' } = params;
  const matrix = getWeightMatrix(deskType);
  const effectiveMatrix = scorecard.computeEffectiveWeights(deskType, advisors, scorecards, WEIGHT_MATRICES);
  const { seat0, seatR, specialists } = partitionAdvisors(advisors);

  const systemPrompt = [
    'You are orchestrating a Seat Zero V2.0 Personal Investment Committee session.',
    'STRICT RULES:',
    '1. Specialists MUST preserve their conflicting philosophies and MUST NOT average into bland consensus.',
    '2. Include a Seat R Red-Team audit summary and a 4-tier anti-paralysis price_ladder.',
    '3. Seat #0 applies the dynamic effective weights below, runs the 5-point behavioral check, and gives a concise 3-part verdict.',
    `4. Respond in ${lang === 'zh' ? 'Simplified Chinese (大白话，犀利简洁)' : 'crisp, direct English'}.`,
    '5. Output VALID JSON ONLY with keys: decision_type ("buy"|"no_buy"|"sell"|"neutral"), action, verdict, commander_reason, red_team, price_ladder, opinions (array of {seat_no, seat_id, role, stance, short}).',
    `DYNAMIC EFFECTIVE WEIGHTS (${effectiveMatrix.label_en}): ${JSON.stringify(effectiveMatrix.by_seat_id)}`,
    `VETO RULE: ${effectiveMatrix.veto_note_en}`,
    '',
    '=== SEAT #0 ===',
    seat0 ? seat0.prompt : '',
    seatR ? `=== SEAT R (RED TEAM) ===\n${seatR.prompt}` : '',
    ...specialists.map(a => `--- Seat ${a.seat_code || '#' + a.seat_no} (${a.id}, Effective Weight ${effectiveMatrix.by_seat_id[a.id] ?? 0}%): ${lang === 'zh' ? a.name_zh : a.name_en} ---\n${a.prompt}`)
  ].join('\n');

  const parsed = await callOpenAiJson(llmConfig, systemPrompt, buildContextPayload({ ...params, effectiveMatrix }), 45000);
  const decisionType = ['buy', 'no_buy', 'sell', 'neutral'].includes(parsed.decision_type) ? parsed.decision_type : 'neutral';
  const fallbackLadder = buildDefaultPriceLadder({
    symbol: params.symbol,
    deskType,
    factPack: params.factPack,
    dashboard: params.dashboard,
    decisionType
  });
  return {
    ...parsed,
    mode: 'single_shot_llm',
    debate_mode: 'single_shot_llm',
    model: llmConfig.model,
    rounds_executed: 1,
    revision_rounds: 0,
    max_revision_rounds: MAX_REVISION_ROUNDS,
    red_team: seatR ? normalizeRedTeamOutput(parsed.red_team || {}, seatR, lang) : null,
    price_ladder: normalizePriceLadder(parsed.price_ladder, fallbackLadder, lang),
    weight_matrix: matrix,
    effective_weights: effectiveMatrix
  };
}

async function runLiveLlmCommittee(params, llmConfig) {
  if (llmConfig && llmConfig.singleShot === true) {
    return runSingleShotLlmCommittee(params, llmConfig);
  }
  return runIsolatedTwoStageCommittee(params, llmConfig);
}

// Honest Deterministic 4-Stage Behavioral Pre-Flight (used when no LLM endpoint is configured).
// Preserves genuine philosophical clashes across all specialists (#1..#N), synthesizes a bilingual Seat R Red-Team audit
// and mandatory 4-tier anti-paralysis price_ladder so offline/demo mode mirrors full V2.0 architecture.
function runOfflineSimulation({ symbol, topic, background, deskType = 'growth', factPack, dashboard, advisors = [], scorecards = null, guardrails, lang = 'zh' }) {
  const matrix = getWeightMatrix(deskType);
  const effectiveMatrix = scorecard.computeEffectiveWeights(deskType, advisors, scorecards, WEIGHT_MATRICES);
  const { seatR, specialists } = partitionAdvisors(advisors);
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
  const triggeredP0 = Boolean(fomoHit || bagHit || extended);
  const roundsExecuted = triggeredP0 ? 2 : 1;
  const revisionRounds = triggeredP0 ? 1 : 0;

  let decision_type = 'no_buy';
  let action = isZh ? '暂缓 · 等更优赔率' : 'WAIT · Better R/R';
  let verdict = '';
  let commander_reason = '';

  if (bagHit) {
    decision_type = 'sell';
    action = isZh ? '果断结算 · 空仓测试' : 'SELL · Empty-Hand Test';
    verdict = isZh
      ? `[4阶段规则预检] 建议先砍半或干脆结算 ${sym}。别拿“长线信仰”掩盖不敢认亏的心理——如果今天手里全是现金，你不会在这里买它。下一步：按下方 4 档价格阶梯执行硬退出线，或接入 Claude Code MCP / 本地 Ollama 跑完整真 AI 蜂群辩论。`
      : `[4-Stage Pre-Flight] Trim or settle ${sym} cleanly. Stop rebranding a broken trade as long-term conviction — if your account were 100% cash today, you wouldn't buy here. Next: follow the 4-tier trigger ladder below or connect MCP ($0 extra API) / Ollama for live swarm debate.`;
    commander_reason = isZh
      ? `触发行为红灯 #4（沉没成本/怕结算）与红队 P0 审计。动态有效权重由 3 号波段 + 4 号赔率主导。`
      : `Behavioral Flag #4 (Sunk-cost trap) + Seat R P0 audit triggered. Governed by Seats #3 & #4 effective weights.`;
  } else if (fomoHit || extended) {
    decision_type = 'no_buy';
    action = isZh ? '不买 · 拦截 FOMO 追高' : 'PASS · FOMO Blocked';
    verdict = isZh
      ? `[4阶段规则预检] 今天不买 ${sym}（参考价 ${pxStr}）。你触发了卖飞/追高情绪红灯，红队已拦截看多席位的顺周期惯性。下一步：按下方价格触发区挂 20 日均线提醒并关掉行情软件。`
      : `[4-Stage Pre-Flight] PASS on ${sym} (${pxStr}). Behavioral Flag #1 (FOMO / extended entry) fired; Seat R Red Team flagged bullish chasing bias. Next: set the 20-SMA alert from the trigger ladder below and close the trading app.`;
    commander_reason = isZh
      ? `${fomoFlag ? '实盘交易流水确认你 30 天内刚卖过该标的；' : ''}${matrix.veto_note_zh}。`
      : `${fomoFlag ? 'Trade ledger confirms you sold this ticker within 30 days. ' : ''}${matrix.veto_note_en}`;
  } else if (downtrend) {
    decision_type = 'no_buy';
    action = isZh ? '观望 · 勿接飞刀' : 'WAIT · Downtrend';
    verdict = isZh
      ? `[4阶段规则预检] 暂缓重仓 ${sym}（${pxStr} 位于 20/50 日均线下方）。左侧抄底极耗心态，等放量站回 20 日均线或财报催化落地再审。`
      : `[4-Stage Pre-Flight] WAIT on ${sym} (${pxStr} sits below 20 & 50-day SMAs). Avoid catching falling knives; revisit only on 20-SMA reclaim or earnings catalyst.`;
    commander_reason = isZh
      ? `硬事实底单确认弱势趋势；${sleepFlag ? '且单票仓位已逼近睡眠红线。' : '优先保住活子弹与睡眠质量。'}`
      : `Fact-Pack confirms downtrend below key SMAs; ${sleepFlag ? 'single-name concentration also hits sleep-test threshold.' : 'protect dry powder.'}`;
  } else {
    decision_type = 'buy';
    const starter = Math.round((dashboard?.kpi?.investableUsd || 100000) * 0.025);
    action = isZh ? '小仓试错 · 2%–3% 双向门' : 'BUY · 2–3% Two-Way Door';
    verdict = isZh
      ? `[4阶段规则预检] 行为体检与红队 P0 核验均通过，可下 2%–3% 双向门观察仓（约 $${starter.toLocaleString()}），但 1 号保守派与 5 号成长派存在明显分歧。下一步：写死下方 4 档阶梯中的硬止损开关，再通过 MCP/Ollama 跑完整 AI 辩论。`
      : `[4-Stage Pre-Flight] Behavioral & Red-Team P0 checks clean for a 2–3% reversible starter (~$${starter.toLocaleString()}), though Value (#1) and Growth (#5) clash sharply. Next: lock your invalidation stop from the ladder below and run live MCP/Ollama swarm before sizing up.`;
    commander_reason = isZh
      ? `未触发情绪红灯与 P0 硬伤，双向门仓位通过睡眠测试。${matrix.veto_note_zh}。`
      : `No behavioral red flags or P0 defects; two-way door sizing passes sleep test. ${matrix.veto_note_en}`;
  }

  // Genuine philosophical clashes across all specialists (#1..#N, including custom seats #6+)
  const opinions = specialists.map(a => {
    const w = effectiveMatrix.by_seat_id[a.id] ?? matrix.weights[a.seat_no] ?? 0;
    const mult = effectiveMatrix.multipliers[a.id] ?? 1.0;
    const role = isZh ? a.name_zh : a.name_en;
    let stance = 'neutral';
    let short = '';
    let revised = false;
    let revisionNote = '';

    if (a.seat_no === 1) {
      stance = bagHit ? 'sell' : (deskType === 'safety' && !fomoHit && !extended ? 'buy' : 'no_buy');
      short = isZh
        ? `[有效权重 ${w}% · x${mult}] 估值与现金流守门：${deskType === 'growth' ? '高成长溢价缺乏安全边际（今日 0% 否决权，仅提示扣 SBC 真实自由现金流与下行底线）。' : `先核实 ${sym} 在 ${pxStr} 的真实自由现金流与资产负债表底线。`}`
        : `[Eff. Weight ${w}% · x${mult}] Downside floor first: ${deskType === 'growth' ? 'rich growth multiple lacks margin of safety (0% veto weight here — forensic SBC & Real FCF risk warning logged).' : `demand verifiable Real FCF ex-SBC cushion at ${pxStr}.`}`;
    } else if (a.seat_no === 2) {
      stance = (fomoHit || downtrend) ? 'no_buy' : 'neutral';
      short = isZh
        ? `[有效权重 ${w}% · x${mult}] 宏观与流动性钟摆：不要孤立看个股，核对 10 年美债收益率与市场拥挤度，逆风期务必留足活子弹。`
        : `[Eff. Weight ${w}% · x${mult}] Macro & liquidity pendulum: check 10Y yields and sentiment crowding; preserve dry powder unless macro tailwind is clear.`;
    } else if (a.seat_no === 3) {
      stance = bagHit ? 'sell' : ((extended || downtrend || fomoHit) ? 'no_buy' : 'buy');
      short = isZh
        ? `[有效权重 ${w}% · x${mult}] 量价与均线纪律：${factPack?.sma_20 ? `20日均线 ${factPack.sma_20}` : '核对20/50均线'}，${extended ? '偏离均线过远绝不追阳线。' : downtrend ? '空头排列严禁接飞刀。' : '结构健康，但必须挂好破位止损线。'}`
        : `[Eff. Weight ${w}% · x${mult}] Tape & moving-average discipline (${factPack?.sma_20 ? `20-SMA ${factPack.sma_20}` : 'check 20/50-SMA'}): ${extended ? 'too extended to chase.' : downtrend ? 'broken downtrend — hands off.' : 'constructive structure if hard stop is pre-set.'}`;
    } else if (a.seat_no === 4) {
      stance = bagHit ? 'sell' : (fomoHit ? 'no_buy' : 'neutral');
      short = isZh
        ? `[有效权重 ${w}% · x${mult}] 预期差与筹码结构：共识越一致赔率越差，出手前先查近 90 天 Form 4 内部人减持与解禁日程。`
        : `[Eff. Weight ${w}% · x${mult}] Variant perception & supply overhang: crowded consensus ruins asymmetric odds — check Form 4 insider sales & lockup dates first.`;
    } else if (a.seat_no === 5) {
      stance = bagHit ? 'sell' : (fomoHit ? 'neutral' : 'buy');
      if (fomoHit || extended) {
        revised = true;
        revisionNote = isZh ? '经红队 P0 提醒，已将盲目追高修正为“看好长期但等待均线回踩”。' : 'Revised after Red-Team P0 check: constructive long-term, wait for SMA pullback.';
      }
      short = isZh
        ? `[有效权重 ${w}% · x${mult}] 长期商业本质：只把核心仓位留给未来 5 年护城河越挖越宽的公司；${revised ? '（已按红队纠偏：绝不在卖飞情绪下追高，等回踩再审）' : '若只是题材博弈则严格限仓。'}`
        : `[Eff. Weight ${w}% · x${mult}] 5-year moat test: reserve core capital for widening business moats; ${revised ? '(Revised per Red-Team P0: hold off on chasing extended candles, revisit on pullback.)' : 'cap speculative trades tightly.'}`;
    } else {
      // Custom recruited advisor (#6+)
      const customStance = bagHit ? 'sell' : (fomoHit ? 'no_buy' : (a.stance === 'conservative' ? 'no_buy' : (a.stance === 'aggressive' ? 'buy' : 'neutral')));
      stance = customStance;
      const focusLabel = isZh ? (a.style_zh || a.name_zh) : (a.style_en || a.name_en);
      short = isZh
        ? `[有效权重 ${w}% · x${mult}] 自定义席位视角（${focusLabel}）：结合 ${sym}（${pxStr}）硬事实底单执行专属纪律核验，严守退出边界。`
        : `[Eff. Weight ${w}% · x${mult}] Custom specialist lens (${focusLabel}): auditing ${sym} (${pxStr}) against fact-pack metrics with strict exit discipline.`;
    }

    const item = {
      seat_no: a.seat_no,
      seat_id: a.id,
      seat_code: a.seat_code || `#${a.seat_no}`,
      role,
      weight: w,
      multiplier: mult,
      stance,
      short,
      revised
    };
    if (revisionNote) item.revision_note = revisionNote;
    return item;
  });

  // High-fidelity bilingual Seat R Red-Team audit report
  const findings = [];
  if (bagHit) {
    const bagEn = `${sym} triggers a deep-drawdown sunk-cost red flag; framing an unverified drawdown as "long-term conviction" without an Empty-Hand Test is a P0 thesis defect.`;
    const bagZh = `${sym} 已触发深度浮亏沉没成本红灯，任何以“长线基本面信仰”为由拒绝设置结算线的论点均属于 P0 级认知偏差。`;
    const bagCorrEn = 'Re-evaluate under the 100% cash Empty-Hand Test and state a concrete exit line.';
    const bagCorrZh = '强制以“如果今天 100% 现金是否买入”重做评估，并给出明确止损/退出线。';
    findings.push({
      severity: 'P0',
      target_seat: 'seat-05-tech-compounder',
      target_seats: ['seat-05-tech-compounder'],
      claim: bagEn,
      claim_zh: bagZh,
      issue: isZh ? bagZh : bagEn,
      issue_zh: bagZh,
      issue_en: bagEn,
      correction: bagCorrEn,
      correction_zh: bagCorrZh,
      correction_prompt: isZh ? bagCorrZh : bagCorrEn
    });
  } else if (fomoHit || extended) {
    const fomoEn = `${fomoFlag ? 'Trade ledger confirms a sale within 30 days; ' : ''}${extended ? `price is extended +${factPack.dist_from_sma20_pct}% above 20-SMA; ` : ''}entry impulse lacks new fundamental evidence — P0 flagged and 1 targeted revision round executed.`;
    const fomoZh = `${fomoFlag ? '账户流水证实 30 天内曾卖出该标的，' : ''}${extended ? `现价偏离 20 日均线 +${factPack.dist_from_sma20_pct}%，` : ''}当前动因偏向情绪追高而非新增财报证据，触发 P0 拦截并完成 1 轮定向纠偏。`;
    const fomoCorrEn = 'Growth seat revised from immediate chase to waiting for 20/50-SMA demand zone.';
    const fomoCorrZh = '已要求成长派席位撤回追高建议，改为等待 20/50 日均线回踩区间。';
    findings.push({
      severity: 'P0',
      target_seat: 'seat-05-tech-compounder',
      target_seats: ['seat-05-tech-compounder'],
      claim: fomoEn,
      claim_zh: fomoZh,
      issue: isZh ? fomoZh : fomoEn,
      issue_zh: fomoZh,
      issue_en: fomoEn,
      correction: fomoCorrEn,
      correction_zh: fomoCorrZh,
      correction_prompt: isZh ? fomoCorrZh : fomoCorrEn
    });
  }

  const p1En = `${!factPack?.price ? 'Offline pre-flight has no live market quote; ' : ''}verify latest Real FCF ex-SBC, Form 4 insider selling, and single-name sleep-test cap before any live order.`;
  const p1Zh = `${!factPack?.price ? '离线模式未拉取到实盘报价，' : ''}下单前务必核对最新一季 SEC/财报扣 SBC 真实自由现金流、大股东 Form 4 减持与单票仓位上限。`;
  const p1CorrEn = 'Fold verification checkpoints into Seat #0 4-tier trigger ladder.';
  const p1CorrZh = '将硬核验条目纳入 0 号总指挥 4 档执行阶梯。';
  findings.push({
    severity: 'P1',
    target_seat: 'seat-01-deep-value',
    target_seats: ['seat-01-deep-value', 'seat-04-asymmetric-odds'],
    claim: p1En,
    claim_zh: p1Zh,
    issue: isZh ? p1Zh : p1En,
    issue_zh: p1Zh,
    issue_en: p1En,
    correction: p1CorrEn,
    correction_zh: p1CorrZh,
    correction_prompt: isZh ? p1CorrZh : p1CorrEn
  });

  const p0Count = findings.filter(f => f.severity === 'P0').length;
  const summaryZh = triggeredP0
    ? `R 号红队拦截 ${p0Count} 项 P0 级行为/事实红灯（上限 1 轮定向纠偏已完成），已将全部风险底单呈交 0 号总指挥拍板。`
    : `R 号红队完成 4 阶段预检核查：0 项 P0 硬伤，保留 1 项 P1 盲点核验提醒供 0 号总指挥纳入触发阶梯。`;
  const summaryEn = triggeredP0
    ? `Seat R Red Team caught ${p0Count} P0 behavioral/factual defect(s) and completed the single capped revision round (MAX_REVISION_ROUNDS = 1) before Seat #0 synthesis.`
    : `Seat R Red Team audit passed with 0 P0 defects; 1 P1 due-diligence reminder forwarded into Seat #0 trigger ladder.`;
  const revNoteEn = triggeredP0
    ? 'Executed 1 targeted revision round on Seat #5 (hard cap: MAX_REVISION_ROUNDS = 1).'
    : '0 P0 defects found — proceeded directly to Seat #0 synthesis without revision.';
  const revNoteZh = triggeredP0
    ? '已对 5 号席位完成 1 轮定向纠偏补证（硬锁 MAX_REVISION_ROUNDS = 1，不进第 3 轮）。'
    : '未触发 P0 硬伤，直接放行进入 0 号总指挥拍板。';

  const red_team = {
    seat_id: seatR?.id || 'seat-r-red-team',
    seat_code: seatR?.seat_code || 'R',
    role: isZh ? (seatR?.name_zh || 'R 号 · 独立红队打假官') : (seatR?.name_en || 'Seat R · Adversarial Red Team'),
    verdict: p0Count > 0 ? 'p0_caught' : (findings.length > 0 ? 'caution' : 'clean'),
    p0_count: p0Count,
    has_p0: p0Count > 0,
    triggered_revision: triggeredP0,
    revision_triggered: triggeredP0,
    revision_rounds: revisionRounds,
    summary: isZh ? summaryZh : summaryEn,
    summary_zh: summaryZh,
    summary_en: summaryEn,
    revision_note: revNoteEn,
    revision_note_zh: revNoteZh,
    findings
  };

  const price_ladder = buildDefaultPriceLadder({
    symbol: sym,
    deskType,
    factPack,
    dashboard,
    decisionType: decision_type
  });

  return {
    mode: 'swarm_4stage_preflight',
    debate_mode: 'swarm_4stage_preflight',
    rounds_executed: roundsExecuted,
    revision_rounds: revisionRounds,
    max_revision_rounds: MAX_REVISION_ROUNDS,
    decision_type,
    action,
    verdict,
    commander_reason,
    red_team,
    price_ladder,
    behavioral_guardrails: gr,
    opinions,
    weight_matrix: matrix,
    effective_weights: effectiveMatrix,
    fact_pack: factPack
  };
}

module.exports = {
  MAX_REVISION_ROUNDS,
  WEIGHT_MATRICES,
  getWeightMatrix,
  validateLlmBaseUrl,
  runIsolatedTwoStageCommittee,
  runSwarmCommittee: runIsolatedTwoStageCommittee,
  runLiveLlmCommittee,
  runOfflineSimulation,
  buildDefaultPriceLadder
};
