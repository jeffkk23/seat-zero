// Seat Zero V2.0 — Advisor Baseball Cards & Bayesian Dynamic Performance Weighting
// Zero dependencies. Pure deterministic scoring from market-graded committee reviews.

const PROBATION_THRESHOLD = 5;
const PRIOR_N = 5;
const DEFAULT_CUSTOM_WEIGHTS = { safety: 10, growth: 15, momentum: 10, bagholder: 10 };

const DEFAULT_WEIGHT_MATRICES = {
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

const CANONICAL_BY_NO = {
  0: 'seat-00-future-self',
  1: 'seat-01-deep-value',
  2: 'seat-02-macro-cycle',
  3: 'seat-03-momentum-swing',
  4: 'seat-04-asymmetric-odds',
  5: 'seat-05-tech-compounder',
  99: 'seat-r-red-team'
};

function clamp(min, max, val) {
  return Math.max(min, Math.min(max, val));
}

function round1(n) {
  return Math.round((Number(n) || 0) * 10) / 10;
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function normalizeSeatKey(raw, knownIds = new Set()) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (knownIds.has(s)) return s;
  if (/^seat-r-red-team$/i.test(s) || /(?:^|\s)seat\s*r(?:\s|·|$)|R\s*号|红队|red[\s_-]*team/i.test(s)) {
    return 'seat-r-red-team';
  }
  if (/^seat-\d+-/.test(s)) return s;
  const m = s.match(/(?:seat\s*#?\s*|#\s*|)(\d+)\s*(?:号|·|\.|\s|$)/i);
  if (m && CANONICAL_BY_NO[Number(m[1])]) return CANONICAL_BY_NO[Number(m[1])];
  if (/deep\s*value|价值守门/i.test(s)) return CANONICAL_BY_NO[1];
  if (/macro|宏观/i.test(s)) return CANONICAL_BY_NO[2];
  if (/momentum|动量|波段/i.test(s)) return CANONICAL_BY_NO[3];
  if (/asymmetric|odds|赔率/i.test(s)) return CANONICAL_BY_NO[4];
  if (/compounder|科技复利|商业本质/i.test(s)) return CANONICAL_BY_NO[5];
  if (/future\s*self|总指挥/i.test(s)) return CANONICAL_BY_NO[0];
  return s;
}

function inferRoleType(adv) {
  if (['commander', 'specialist', 'red_team'].includes(adv.role_type)) return adv.role_type;
  if (adv.seat_no === 0 || adv.id === 'seat-00-future-self') return 'commander';
  if (adv.seat_no === 99 || adv.id === 'seat-r-red-team') return 'red_team';
  return 'specialist';
}

function inferSeatCode(adv, roleType) {
  if (adv.seat_code && String(adv.seat_code).trim()) return String(adv.seat_code).trim();
  if (roleType === 'red_team') return 'R';
  return `#${adv.seat_no}`;
}

function normalizeGradeEntry(raw) {
  if (!raw || typeof raw !== 'object') {
    return { direction: 0, lifesaver: 0, fact_penalty: 0 };
  }
  const dir = clamp(-2, 2, Math.round(Number(raw.direction) || 0));
  const ls = Number(raw.lifesaver) > 0 || raw.lifesaver === true ? 1 : 0;
  const fpRaw = Number(raw.fact_penalty) || 0;
  const fp = (fpRaw !== 0 || raw.fact_penalty === true) ? -1 : 0;
  return { direction: dir, lifesaver: ls, fact_penalty: fp };
}

function computeTier(multiplier, probation) {
  if (probation) return 'probation';
  if (multiplier >= 1.25) return 'gold';
  if (multiplier >= 0.85) return 'active';
  if (multiplier >= 0.70) return 'yellow';
  return 'red';
}

function computeEffectiveWeights(deskType = 'growth', advisors = [], scorecards = null, weightMatrices = DEFAULT_WEIGHT_MATRICES) {
  const matrices = weightMatrices || DEFAULT_WEIGHT_MATRICES;
  const desk = matrices[deskType] ? deskType : 'growth';
  const baseMatrix = matrices[desk] || DEFAULT_WEIGHT_MATRICES.growth;

  const bySeatIdCard = new Map();
  if (scorecards && Array.isArray(scorecards.seats)) {
    for (const c of scorecards.seats) bySeatIdCard.set(c.seat_id, c);
  } else if (scorecards && scorecards.by_id && typeof scorecards.by_id === 'object') {
    for (const [k, v] of Object.entries(scorecards.by_id)) bySeatIdCard.set(k, v);
  } else if (Array.isArray(scorecards)) {
    for (const c of scorecards) if (c && c.seat_id) bySeatIdCard.set(c.seat_id, c);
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
    // Largest Remainder Method in 0.1% steps (1000 tenths = 100.0%)
    // Guarantees exact sum === 100.0 for any N >= 1 positive-weight seats while keeping 0%-veto seats strictly at 0.
    const tenths = new Array(rawEntries.length).fill(0);
    const active = [];
    let floorSum = 0;

    rawEntries.forEach((e, idx) => {
      if (e.weighted <= 0) {
        tenths[idx] = 0;
        return;
      }
      const exact = (e.weighted / totalWeighted) * 1000;
      const fl = Math.floor(exact);
      tenths[idx] = fl;
      floorSum += fl;
      active.push({ idx, remainder: exact - fl, weighted: e.weighted, seatNo: e.adv.seat_no });
    });

    let leftover = 1000 - floorSum;
    active.sort((a, b) => {
      if (Math.abs(b.remainder - a.remainder) > 1e-12) return b.remainder - a.remainder;
      if (Math.abs(b.weighted - a.weighted) > 1e-12) return b.weighted - a.weighted;
      return a.seatNo - b.seatNo;
    });
    for (let i = 0; i < leftover && i < active.length; i++) {
      tenths[active[i].idx] += 1;
    }

    rawEntries.forEach((e, idx) => {
      const pct = round1(tenths[idx] / 10);
      weightsByNo[e.adv.seat_no] = pct;
      weightsById[e.adv.id] = pct;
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

function computeScorecards(state = {}, advisors = [], weightMatrices = DEFAULT_WEIGHT_MATRICES) {
  const advisorList = Array.isArray(advisors) ? [...advisors] : [];
  const knownIds = new Set(advisorList.map(a => a.id));

  const statsMap = new Map();
  function ensureSeatStat(adv) {
    if (statsMap.has(adv.id)) return statsMap.get(adv.id);
    const roleType = inferRoleType(adv);
    const seatCode = inferSeatCode(adv, roleType);
    const rec = {
      seat_id: adv.id,
      seat_no: typeof adv.seat_no === 'number' ? adv.seat_no : 99,
      seat_code: seatCode,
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

  for (const adv of advisorList) {
    ensureSeatStat(adv);
  }

  function getOrCreateBySeatId(seatId) {
    if (statsMap.has(seatId)) return statsMap.get(seatId);
    // Fallback stub if a historical graded session references an advisor not in current roster
    const m = seatId.match(/^seat-(\d+)-/);
    const seatNo = seatId === 'seat-r-red-team' ? 99 : (m ? Number(m[1]) : 98);
    return ensureSeatStat({
      id: seatId,
      seat_no: seatNo,
      name_en: seatId,
      name_zh: seatId,
      color: '#64748b',
      is_custom: false
    });
  }

  const sessions = Array.isArray(state.committee_sessions) ? state.committee_sessions : [];
  let totalGradedSessions = 0;

  for (const s of sessions) {
    const rev = s && s.review;
    if (!rev || !rev.status || rev.status === 'pending') continue;
    totalGradedSessions++;

    const explicitGrades = rev.seat_grades && typeof rev.seat_grades === 'object' && Object.keys(rev.seat_grades).length > 0
      ? rev.seat_grades
      : null;

    if (explicitGrades) {
      const seenInSession = new Set();
      for (const [rawKey, rawGrade] of Object.entries(explicitGrades)) {
        const seatId = normalizeSeatKey(rawKey, knownIds);
        if (!seatId || seenInSession.has(seatId)) continue;
        seenInSession.add(seatId);
        const rec = getOrCreateBySeatId(seatId);
        const g = normalizeGradeEntry(rawGrade);
        rec.graded_sessions += 1;
        rec.direction_score += g.direction;
        rec.lifesaver_medals += g.lifesaver;
        if (g.fact_penalty < 0) rec.fact_penalties += 1;
        rec.total_points += (g.direction + g.lifesaver + g.fact_penalty);
        if (g.direction > 0 || g.lifesaver > 0) rec.wins += 1;
        else if (g.direction < 0 || g.fact_penalty < 0) rec.losses += 1;
      }
    } else {
      // Smooth legacy fallback from review.best_seats + review.status
      const bestSet = new Set(
        (rev.best_seats || []).map(x => normalizeSeatKey(x, knownIds)).filter(Boolean)
      );

      // Commander (Seat #0) graded by session outcome
      if (statsMap.has('seat-00-future-self') || bestSet.has('seat-00-future-self')) {
        const cmd = getOrCreateBySeatId('seat-00-future-self');
        cmd.graded_sessions += 1;
        const dir = rev.status === 'right' ? 1 : (rev.status === 'wrong' ? -1 : 0);
        cmd.direction_score += dir;
        cmd.total_points += dir;
        if (dir > 0) cmd.wins += 1;
        else if (dir < 0) cmd.losses += 1;
      }

      // Specialists who participated in session opinions or were named in best_seats
      const participantIds = new Set();
      const stanceBySeat = new Map();
      for (const op of (s.opinions || [])) {
        const sid = normalizeSeatKey(op.seat_id || op.role || (op.seat_no !== undefined ? `Seat #${op.seat_no}` : ''), knownIds);
        if (sid && sid !== 'seat-00-future-self') {
          participantIds.add(sid);
          stanceBySeat.set(sid, String(op.stance || 'neutral'));
        }
      }
      for (const b of bestSet) {
        if (b !== 'seat-00-future-self') participantIds.add(b);
      }

      for (const sid of participantIds) {
        const rec = getOrCreateBySeatId(sid);
        rec.graded_sessions += 1;
        let dir = 0;
        if (bestSet.has(sid)) {
          dir = 1;
        } else if (rev.status === 'wrong' && stanceBySeat.get(sid) && stanceBySeat.get(sid) === s.decision_type) {
          dir = -1;
        }
        rec.direction_score += dir;
        rec.total_points += dir;
        if (dir > 0) rec.wins += 1;
        else if (dir < 0) rec.losses += 1;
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
      const tier = computeTier(multiplier, probation);
      const avgPoints = rec.graded_sessions > 0 ? round2(rec.total_points / rec.graded_sessions) : 0;
      const winRatePct = (rec.wins + rec.losses) > 0
        ? round2((rec.wins / (rec.wins + rec.losses)) * 100)
        : null;

      return {
        seat_id: rec.seat_id,
        seat_no: rec.seat_no,
        seat_code: rec.seat_code,
        role_type: rec.role_type,
        name_en: rec.name_en,
        name_zh: rec.name_zh,
        color: rec.color,
        is_custom: rec.is_custom,
        graded_sessions: rec.graded_sessions,
        probation,
        probation_progress: `${rec.graded_sessions}/${PROBATION_THRESHOLD}`,
        direction_score: rec.direction_score,
        lifesaver_medals: rec.lifesaver_medals,
        fact_penalties: rec.fact_penalties,
        total_points: rec.total_points,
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
    effectiveMatrices[desk] = computeEffectiveWeights(desk, advisorList, { seats, by_id: byId }, weightMatrices);
  }

  return {
    probation_threshold: PROBATION_THRESHOLD,
    total_graded_sessions: totalGradedSessions,
    seats,
    by_id: byId,
    effective_matrices: effectiveMatrices
  };
}

module.exports = {
  PROBATION_THRESHOLD,
  DEFAULT_CUSTOM_WEIGHTS,
  computeScorecards,
  computeEffectiveWeights,
  normalizeGradeEntry,
  normalizeSeatKey
};
