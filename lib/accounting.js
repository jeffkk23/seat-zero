// Core accounting & behavioral governance engine (v2.0.0):
// 1. Strict multi-currency conversion (prevents HKD/USD crypto currency mismatch)
// 2. Proportional unrealized PnL adjustment + exact realized PnL on partial sells
// 3. FX-locked external cash-flow tracking + safe gain basis fallback (no fake +2000% gain)
// 4. Canonical seat_id normalization for language-independent advisor leaderboards (including Seat R & custom seats)
// 5. Automatic market-graded live tracking on every logged committee decision
// 6. Deterministic 5-point behavioral guardrail scanner
// 7. V2.0 Post-Mortem decision-source attribution (Committee vs Independent vs Tip vs FOMO Add) & Paradox Alert
// 8. V2.0 Bayesian Advisor Scorecard integration

const scorecard = require('./scorecard');

const SEAT_ID_BY_NO = {
  0: 'seat-00-future-self',
  1: 'seat-01-deep-value',
  2: 'seat-02-macro-cycle',
  3: 'seat-03-momentum-swing',
  4: 'seat-04-asymmetric-odds',
  5: 'seat-05-tech-compounder',
  99: 'seat-r-red-team'
};

const DECISION_SOURCES = ['committee', 'independent', 'tip', 'fomo_add'];

function normalizeSeatId(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^seat-r-red-team$/i.test(s) || /(?:^|\s)seat\s*r(?:\s|·|$)|R\s*号|红队|red[\s_-]*team/i.test(s)) {
    return 'seat-r-red-team';
  }
  if (/^seat-\d+-/.test(s) || /^custom-/.test(s)) return s;
  const m = s.match(/(?:seat\s*#?\s*|#\s*|)(\d+)\s*(?:号|·|\.|\s|$)/i);
  if (m && SEAT_ID_BY_NO[Number(m[1])]) return SEAT_ID_BY_NO[Number(m[1])];
  if (/deep\s*value|价值守门/i.test(s)) return SEAT_ID_BY_NO[1];
  if (/macro|宏观/i.test(s)) return SEAT_ID_BY_NO[2];
  if (/momentum|动量|波段/i.test(s)) return SEAT_ID_BY_NO[3];
  if (/asymmetric|odds|赔率/i.test(s)) return SEAT_ID_BY_NO[4];
  if (/compounder|科技复利|商业本质/i.test(s)) return SEAT_ID_BY_NO[5];
  if (/future\s*self|总指挥/i.test(s)) return SEAT_ID_BY_NO[0];
  return s;
}

function normalizeDecisionSource(raw, fallbackText = '') {
  const s = String(raw || '').trim().toLowerCase();
  if (DECISION_SOURCES.includes(s)) return s;
  if (/committee|ic|swarm|投委会|蜂群/.test(s)) return 'committee';
  if (/fomo|chase|追高|卖飞|上头|情绪/.test(s)) return 'fomo_add';
  if (/tip|rumor|friend|insider|kol|消息|内幕|大v|朋友|群友|推荐|听人/.test(s)) return 'tip';
  if (/independent|self|own|独立|自主/.test(s)) return 'independent';

  const txt = String(fallbackText || '').toLowerCase();
  if (/committee|投委会|蜂群|seat\s*#?0/.test(txt)) return 'committee';
  if (/fomo|chasing|追高|卖飞|revenge|上头/.test(txt)) return 'fomo_add';
  if (/tip|friend|rumor|kol|听消息|朋友推荐|群里|内幕|大v/.test(txt)) return 'tip';
  return 'independent';
}

function parseEntryPrice(rawPrice, fallbackNum) {
  if (typeof fallbackNum === 'number' && Number.isFinite(fallbackNum) && fallbackNum > 0) {
    return fallbackNum;
  }
  const str = String(rawPrice || '').replace(/,/g, '');
  const m = str.match(/(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const num = Number(m[1]);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function detectPriceCurrency(rawPrice, fallbackCur = 'USD') {
  const str = String(rawPrice || '').toUpperCase();
  if (str.includes('HKD') || str.includes('HK$')) return 'HKD';
  if (str.includes('CNY') || str.includes('RMB') || str.includes('¥')) return 'CNY';
  if (str.includes('EUR') || str.includes('€')) return 'EUR';
  if (str.includes('USD') || str.includes('$')) return 'USD';
  return (fallbackCur || 'USD').toUpperCase();
}

function convertCurrency(amount, fromCur, toCur, fx) {
  const v = Number(amount) || 0;
  const f = (fromCur || 'USD').toUpperCase();
  const t = (toCur || 'USD').toUpperCase();
  if (f === t) return v;

  const usdCny = Number(fx?.USD_CNY) || 7.18;
  const hkdCny = Number(fx?.HKD_CNY) || 0.922;
  const usdHkd = Number(fx?.USD_HKD) || (usdCny / hkdCny);
  const eurUsd = Number(fx?.EUR_USD) || 1.05;

  let usd = v;
  if (f === 'USD') usd = v;
  else if (f === 'CNY') usd = v / usdCny;
  else if (f === 'HKD') usd = v / usdHkd;
  else if (f === 'EUR') usd = v * eurUsd;

  if (t === 'USD') return usd;
  if (t === 'CNY') return usd * usdCny;
  if (t === 'HKD') return usd * usdHkd;
  if (t === 'EUR') return usd / eurUsd;
  return usd;
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function applyTrade(state, payload, fx) {
  const {
    action,
    positionId,
    symbol,
    name,
    platform,
    asset_class,
    currency,
    desk,
    qty,
    price,
    cashAccountId,
    quadrant,
    note,
    stop_loss,
    take_profit,
    decision_source
  } = payload;

  const numQty = Number(qty);
  const numPrice = Number(price);
  if (!['buy', 'sell', 'settle'].includes(action)) {
    throw new Error(`Unsupported trade action: ${action}`);
  }
  if (!Number.isFinite(numQty) || numQty <= 0) {
    throw new Error('Quantity must be a positive number');
  }
  if (!Number.isFinite(numPrice) || numPrice < 0) {
    throw new Error('Price must be zero or positive');
  }

  const nowIso = new Date().toISOString();
  let targetPos = positionId
    ? state.positions.find(p => p.id === positionId)
    : state.positions.find(p => p.symbol.toUpperCase() === String(symbol || '').trim().toUpperCase() && p.qty > 0);

  let realizedPnl = 0;
  let executedQty = numQty;
  let tradeCurrency = (currency || targetPos?.currency || 'USD').toUpperCase();
  const resolvedSource = decision_source ? normalizeDecisionSource(decision_source) : null;

  if (action === 'buy') {
    const destCur = targetPos
      ? (targetPos.currency || 'USD').toUpperCase()
      : (currency || (
          String(symbol || '').trim().toUpperCase().endsWith('.HK') ? 'HKD'
            : /\.(SH|SZ|SS)$/.test(String(symbol || '').trim().toUpperCase()) ? 'CNY'
              : 'USD'
        )).toUpperCase();

    // Strict cash-sufficiency check BEFORE mutating positions (prevents creating phantom equity from insufficient cash)
    if (cashAccountId) {
      const cashAcc = state.cash_accounts.find(c => c.id === cashAccountId);
      if (!cashAcc) throw new Error(`Cash account not found: ${cashAccountId}`);
      const tradeValInDestCur = numQty * convertCurrency(numPrice, currency || destCur, destCur, fx);
      const deltaCash = convertCurrency(tradeValInDestCur, destCur, cashAcc.currency, fx);
      if (cashAcc.amount + 1e-6 < deltaCash) {
        throw new Error(`Insufficient cash in ${cashAcc.name}: need ${cashAcc.currency} ${round2(deltaCash)}, available ${cashAcc.currency} ${round2(cashAcc.amount)}`);
      }
      cashAcc.amount = round2(cashAcc.amount - deltaCash);
    }

    if (targetPos) {
      const posCur = (targetPos.currency || 'USD').toUpperCase();
      const priceInPosCur = convertCurrency(numPrice, tradeCurrency, posCur, fx);
      const oldQty = Number(targetPos.qty) || 0;
      const oldCost = Number(targetPos.avg_cost) || priceInPosCur;
      const newQty = +(oldQty + numQty).toFixed(8);
      const newAvgCost = +(((oldQty * oldCost) + (numQty * priceInPosCur)) / newQty).toFixed(6);

      targetPos.qty = newQty;
      targetPos.avg_cost = newAvgCost;
      targetPos.snapshot_price = +priceInPosCur.toFixed(6);
      targetPos.snapshot_value = round2(newQty * priceInPosCur);
      targetPos.snapshot_pnl = round2((priceInPosCur - newAvgCost) * newQty);
      if (stop_loss !== undefined && stop_loss !== '') targetPos.stop_loss = stop_loss;
      if (take_profit !== undefined && take_profit !== '') targetPos.take_profit = take_profit;
      if (resolvedSource) targetPos.decision_source = resolvedSource;
      tradeCurrency = posCur;
    } else {
      const symUp = String(symbol || 'NEW').trim().toUpperCase();
      const guessClass = asset_class || (
        symUp.endsWith('.HK') ? 'hk_stock'
          : /\.(SH|SZ|SS)$/.test(symUp) ? 'a_stock'
            : ['BTC', 'ETH', 'SOL', 'DOGE', 'AVAX', 'LINK', 'SUI'].includes(symUp) ? 'crypto'
              : 'us_stock'
      );
      const posCur = (currency || (guessClass === 'hk_stock' ? 'HKD' : guessClass === 'a_stock' ? 'CNY' : 'USD')).toUpperCase();
      targetPos = {
        id: 'pos_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        platform: platform || (guessClass === 'crypto' ? 'Coinbase' : 'Interactive Brokers'),
        asset_class: guessClass,
        symbol: symUp,
        quote_symbol: symUp,
        name: (name || symUp).trim(),
        desk: desk === 'safety' ? 'safety' : 'growth',
        qty: +numQty.toFixed(8),
        currency: posCur,
        avg_cost: +numPrice.toFixed(6),
        snapshot_price: +numPrice.toFixed(6),
        snapshot_value: round2(numQty * numPrice),
        snapshot_pnl: 0,
        stop_loss: stop_loss || null,
        take_profit: take_profit || null,
        review_due: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        alert_status: 'healthy'
      };
      if (resolvedSource) targetPos.decision_source = resolvedSource;
      state.positions.push(targetPos);
      tradeCurrency = posCur;
    }
  } else {
    if (!targetPos) throw new Error('Target position not found');
    const posCur = (targetPos.currency || 'USD').toUpperCase();
    const sellPriceInPosCur = convertCurrency(numPrice, tradeCurrency, posCur, fx);
    const oldQty = Number(targetPos.qty) || 0;
    if (action === 'sell' && numQty > oldQty + 1e-8) {
      throw new Error(`Cannot sell ${numQty} ${targetPos.symbol}: only ${oldQty} held`);
    }
    const sellQty = action === 'settle' ? oldQty : Math.min(numQty, oldQty);
    executedQty = sellQty;
    const remainQty = +(oldQty - sellQty).toFixed(8);
    const avgCost = Number(targetPos.avg_cost) || sellPriceInPosCur;

    realizedPnl = round2((sellPriceInPosCur - avgCost) * sellQty);

    if (remainQty <= 1e-8) {
      targetPos.qty = 0;
      targetPos.snapshot_price = +sellPriceInPosCur.toFixed(6);
      targetPos.snapshot_value = 0;
      targetPos.snapshot_pnl = 0;
      targetPos.alert_status = 'settled';
    } else {
      targetPos.qty = remainQty;
      targetPos.snapshot_price = +sellPriceInPosCur.toFixed(6);
      targetPos.snapshot_value = round2(remainQty * sellPriceInPosCur);
      targetPos.snapshot_pnl = round2((sellPriceInPosCur - avgCost) * remainQty);
    }

    if (cashAccountId) {
      const cashAcc = state.cash_accounts.find(c => c.id === cashAccountId);
      if (cashAcc) {
        const proceedsInPosCur = sellQty * sellPriceInPosCur;
        const deltaCash = convertCurrency(proceedsInPosCur, posCur, cashAcc.currency, fx);
        cashAcc.amount = round2(cashAcc.amount + deltaCash);
      }
    }
    tradeCurrency = posCur;
  }

  const execPriceInPosCur = +convertCurrency(numPrice, currency || tradeCurrency, targetPos.currency, fx).toFixed(6);
  const tx = {
    id: 'tx_' + Date.now(),
    time_iso: nowIso,
    action,
    symbol: targetPos.symbol,
    name: targetPos.name,
    qty: +executedQty.toFixed(8),
    price: execPriceInPosCur,
    currency: targetPos.currency,
    amount: round2(executedQty * execPriceInPosCur),
    realized_pnl: realizedPnl,
    quadrant: String(quadrant || '').trim(),
    note: String(note || '').trim()
  };
  if (resolvedSource || targetPos.decision_source) {
    tx.decision_source = resolvedSource || targetPos.decision_source;
  }

  state.transactions = [tx, ...(state.transactions || [])];
  return { transaction: tx, position: targetPos };
}

function applyCashFlow(state, payload, fx) {
  const { type, cashAccountId, amount, currency, note, date, is_initial } = payload;
  if (!['deposit', 'withdraw'].includes(type)) {
    throw new Error('Cash flow type must be deposit or withdraw');
  }
  const numAmt = Number(amount);
  if (!Number.isFinite(numAmt) || numAmt <= 0) {
    throw new Error('Cash flow amount must be positive');
  }

  const acc = state.cash_accounts.find(c => c.id === cashAccountId) || state.cash_accounts[0];
  if (!acc) throw new Error('No cash account available');

  const flowCur = (currency || acc.currency || 'USD').toUpperCase();
  const deltaInAccCur = convertCurrency(numAmt, flowCur, acc.currency, fx);

  if (type === 'deposit') {
    acc.amount = round2(acc.amount + deltaInAccCur);
  } else {
    if (acc.amount < deltaInAccCur) {
      throw new Error(`Insufficient balance in ${acc.name} for withdrawal`);
    }
    acc.amount = round2(acc.amount - deltaInAccCur);
  }

  // Lock USD equivalent at transaction-time FX so later FX drift never fabricates fake returns
  const lockedUsd = round2(convertCurrency(numAmt, flowCur, 'USD', fx));

  const cf = {
    id: 'cf_' + Date.now(),
    date: (date || new Date().toISOString().slice(0, 10)).slice(0, 10),
    type,
    is_initial: Boolean(is_initial),
    cashAccountId: acc.id,
    accountName: acc.name,
    currency: flowCur,
    amount: round2(numAmt),
    amount_usd: lockedUsd,
    fx_usd_cny: Number(fx?.USD_CNY) || 7.18,
    note: String(note || '').trim()
  };

  state.cash_flows = [cf, ...(state.cash_flows || [])];
  return cf;
}

function computeCommitteeStats(sessions = []) {
  let total = sessions.length;
  let right = 0;
  let wrong = 0;
  let neutral = 0;
  let pending = 0;
  let dueCount = 0;
  const seatWins = new Map();

  for (const s of sessions) {
    const st = s.review?.status || 'pending';
    if (st === 'right') right++;
    else if (st === 'wrong') wrong++;
    else if (st === 'neutral') neutral++;
    else pending++;

    if (st === 'pending' && s.live_tracking?.is_due) dueCount++;

    for (const best of (s.review?.best_seats || [])) {
      const canonical = normalizeSeatId(best);
      if (canonical) seatWins.set(canonical, (seatWins.get(canonical) || 0) + 1);
    }
  }

  const graded = right + wrong + neutral;
  const winRatePct = (right + wrong) > 0 ? round2((right / (right + wrong)) * 100) : null;
  const leaderboard = Array.from(seatWins.entries())
    .map(([seat_id, wins]) => ({ seat_id, seat: seat_id, wins }))
    .sort((a, b) => b.wins - a.wins);

  return { total, graded, pending, dueCount, right, wrong, neutral, winRatePct, leaderboard };
}

function computePostMortem(state = {}, enrichedPositions = [], fx = {}) {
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
  for (const tx of (state.transactions || [])) {
    if (tx.action === 'buy' && tx.symbol && tx.decision_source) {
      const sym = String(tx.symbol).toUpperCase();
      if (!buySourceBySymbol.has(sym)) {
        buySourceBySymbol.set(sym, normalizeDecisionSource(tx.decision_source, `${tx.note || ''} ${tx.quadrant || ''}`));
      }
    }
  }

  let overallRealizedUsd = 0;
  let overallUnrealizedUsd = 0;
  let overallWins = 0;
  let overallLosses = 0;
  let overallTrades = 0;
  let grossPositiveUsd = 0;

  // 1. Scan realized / tagged transactions
  for (const tx of (state.transactions || [])) {
    const realizedOrig = Number(tx.realized_pnl) || 0;
    const isRealized = tx.action === 'sell' || tx.action === 'settle' || realizedOrig !== 0;
    const hasExplicitSource = Boolean(tx.decision_source);
    if (!isRealized && !hasExplicitSource) continue;

    const src = normalizeDecisionSource(tx.decision_source, `${tx.note || ''} ${tx.note_zh || ''} ${tx.quadrant || ''}`);
    const b = buckets.get(src);

    if (isRealized) {
      const pnlUsd = round2(convertCurrency(realizedOrig, tx.currency || 'USD', 'USD', fx));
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

  // 2. Scan active positions (supports explicit position.decision_source or inferred from buy tx)
  for (const pos of (enrichedPositions || [])) {
    const pnlUsd = round2(Number(pos.pnlUsd) || 0);
    const sym = String(pos.symbol || '').toUpperCase();
    const explicitPosSource = pos.decision_source || buySourceBySymbol.get(sym) || null;
    const src = explicitPosSource
      ? normalizeDecisionSource(explicitPosSource)
      : normalizeDecisionSource('', `${pos.stop_loss || ''} ${pos.stop_loss_zh || ''}`);
    const b = buckets.get(src);

    b.unrealized_pnl_usd = round2(b.unrealized_pnl_usd + pnlUsd);
    b.net_pnl_usd = round2(b.net_pnl_usd + pnlUsd);
    overallUnrealizedUsd = round2(overallUnrealizedUsd + pnlUsd);

    // Count open positions with non-zero PnL or explicit source tag in win/loss attribution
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

function computeSessionLiveTracking(session, positionsBySym, quotes, fx) {
  const sym = String(session.symbol || '').trim().toUpperCase();
  const entryNum = parseEntryPrice(session.price_at_decision, session.entry_price_num);
  const entryCur = detectPriceCurrency(session.price_at_decision, session.entry_currency || 'USD');

  const todayMs = Date.now();
  const decisionMs = session.date ? Date.parse(session.date + 'T00:00:00Z') : todayMs;
  const targetMs = session.review_target_date ? Date.parse(session.review_target_date + 'T00:00:00Z') : (decisionMs + 30 * 86400000);
  const daysElapsed = Math.max(0, Math.floor((todayMs - decisionMs) / 86400000));
  const daysToReview = Math.ceil((targetMs - todayMs) / 86400000);
  const isDue = (session.review?.status || 'pending') === 'pending' && daysToReview <= 0;

  let currentPrice = null;
  let priceSource = null;

  const q = quotes[sym] || null;
  const pos = positionsBySym.get(sym) || null;
  if (q && Number.isFinite(q.price) && q.price > 0) {
    currentPrice = +convertCurrency(q.price, q.currency || 'USD', entryCur, fx).toFixed(4);
    priceSource = q.source || 'LIVE';
  } else if (pos && Number.isFinite(pos.currentPrice) && pos.currentPrice > 0) {
    currentPrice = +convertCurrency(pos.currentPrice, pos.currency || 'USD', entryCur, fx).toFixed(4);
    priceSource = pos.quoteSource || 'POS';
  }

  const movePct = (entryNum && currentPrice)
    ? round2(((currentPrice - entryNum) / entryNum) * 100)
    : null;

  return {
    entry_price_num: entryNum,
    currency: entryCur,
    current_price: currentPrice ? +Number(currentPrice).toFixed(2) : null,
    move_pct: movePct,
    price_source: priceSource,
    days_elapsed: daysElapsed,
    days_to_review: daysToReview,
    is_due: isDue
  };
}

function runBehavioralGuardrails(state, symbol, proposedAmountUsd = 0, dashboard = null) {
  const sym = String(symbol || '').trim().toUpperCase();
  const flags = [];
  const nowMs = Date.now();

  // 1. Post-sale FOMO check (sold this symbol within last 30 days)
  const recentSells = (state.transactions || []).filter(tx => {
    if (!['sell', 'settle'].includes(tx.action)) return false;
    if (String(tx.symbol || '').toUpperCase() !== sym) return false;
    const tMs = Date.parse(tx.time_iso || '');
    return Number.isFinite(tMs) && (nowMs - tMs) <= 30 * 86400000;
  });
  if (recentSells.length > 0) {
    const last = recentSells[0];
    flags.push({
      code: 'POST_SALE_FOMO',
      severity: 'high',
      title_en: `Recent Sale Trigger (${sym} sold @ ${last.currency} ${last.price})`,
      title_zh: `卖飞 FOMO 警报（30天内曾于 ${last.currency} ${last.price} 卖出 ${sym}）`,
      detail_en: 'Buying back shortly after trimming/selling is the #1 retail FOMO trap. Verify whether fundamentals actually changed.',
      detail_zh: '刚卖不久就想买回是最典型的情绪追高，先核对是不是单纯想抹平卖飞刺痛感。'
    });
  }

  // 2. Deep drawdown / sunk-cost bagholder check
  const existing = (dashboard?.positions || state.positions || []).find(p => String(p.symbol || '').toUpperCase() === sym && Number(p.qty) > 1e-8);
  if (existing) {
    const pnlPct = typeof existing.pnlPct === 'number'
      ? existing.pnlPct
      : (existing.avg_cost > 0 ? round2(((existing.snapshot_price - existing.avg_cost) / existing.avg_cost) * 100) : 0);
    if (pnlPct <= -30 || existing.alert_status === 'red') {
      flags.push({
        code: 'SUNK_COST_BAGHOLDER',
        severity: 'high',
        title_en: `Deep Drawdown Trap (${sym} at ${pnlPct}%)`,
        title_zh: `深套沉没成本红灯（${sym} 当前浮亏 ${pnlPct}%）`,
        detail_en: 'Mandatory Empty-Hand Test: if your account were 100% cash today, would you buy this exact asset at this price?',
        detail_zh: '强制执行空仓测试：如果今天手里全是现金，你还会在这个位置买它吗？禁止用长线信仰掩盖不敢结算。'
      });
    }
  }

  // 3. Sleep test / single-position concentration check
  const investable = dashboard?.kpi?.investableUsd || 0;
  const currentVal = existing?.currentValUsd || 0;
  const projectedVal = currentVal + (Number(proposedAmountUsd) || 0);
  if (investable > 0 && projectedVal / investable > 0.18) {
    const pct = round2((projectedVal / investable) * 100);
    flags.push({
      code: 'SLEEP_TEST_CONCENTRATION',
      severity: 'medium',
      title_en: `Sleep-Test Concentration (${sym} would reach ${pct}% of investable capital)`,
      title_zh: `睡眠红线预警（${sym} 仓位将达作战盘 ${pct}%）`,
      detail_en: 'A -30% drawdown on a >18% single position can hijack weekday focus and trigger panic selling.',
      detail_zh: '单票超过作战盘 18%，一旦暴跌 30% 容易毁掉睡眠并干扰主业精力，确认是否为双向门仓位。'
    });
  }

  // 4. Portfolio-wide overexposure check
  const riskRatio = dashboard?.kpi?.riskRatioInvestablePct || 0;
  if (riskRatio >= 85 && proposedAmountUsd > 0) {
    flags.push({
      code: 'LOW_DRY_POWDER',
      severity: 'medium',
      title_en: `Dry Powder Low (Already ${riskRatio}% invested)`,
      title_zh: `活子弹偏紧（当前已建仓位 ${riskRatio}%）`,
      detail_en: 'Adding new risk when >85% deployed leaves minimal buffer for true fat-pitch crashes.',
      detail_zh: '仓位已超 85%，继续加仓将削弱大跌时的抄底缓冲。'
    });
  }

  // 5. Relevant personal Know-How lessons
  const matchedLessons = (state.know_how || []).filter(kh => {
    const hay = `${kh.title || ''} ${kh.detail || ''} ${kh.examples || ''}`.toUpperCase();
    return hay.includes(sym) || kh.stage === 'core';
  }).slice(0, 3);

  return {
    symbol: sym,
    flag_count: flags.length,
    risk_level: flags.some(f => f.severity === 'high') ? 'HIGH' : (flags.length > 0 ? 'MEDIUM' : 'CLEAN'),
    flags,
    relevant_know_how: matchedLessons
  };
}

function computeDashboard(state, quoteCache = {}, options = {}) {
  const fx = { ...(state.fx_reference || {}), ...(quoteCache.fx || {}) };
  const quotes = quoteCache.quotes || {};

  // 1. Cash accounts
  let totalCashUsd = 0;
  let instantAmmoUsd = 0;
  let bankAmmoUsd = 0;
  let livingReserveUsd = 0;

  const cashAccounts = (state.cash_accounts || []).map(c => {
    const usd = round2(convertCurrency(c.amount, c.currency, 'USD', fx));
    const cny = round2(convertCurrency(usd, 'USD', 'CNY', fx));
    totalCashUsd += usd;
    if (c.liquidity_tier === 'instant_ammo') instantAmmoUsd += usd;
    else if (c.liquidity_tier === 'living_reserve') livingReserveUsd += usd;
    else bankAmmoUsd += usd;
    return { ...c, usd, cny };
  });

  // 2. Positions (strict native currency conversion for live quotes)
  let totalRiskUsd = 0;
  let safetyUsd = 0;
  let growthUsd = 0;
  let totalPnlUsd = 0;
  let liveCount = 0;
  let activeCount = 0;
  let redCount = 0;

  const positions = (state.positions || [])
    .filter(p => (Number(p.qty) || 0) > 1e-8)
    .map(p => {
      activeCount++;
      const posCur = (p.currency || 'USD').toUpperCase();
      const q = quotes[p.quote_symbol] || quotes[p.symbol] || null;
      let isLive = false;
      let currentPrice = Number(p.snapshot_price) || Number(p.avg_cost) || 0;
      let quoteSource = 'SNAP';
      let quoteTime = null;

      if (q && Number.isFinite(q.price) && q.price > 0) {
        currentPrice = +convertCurrency(q.price, q.currency || 'USD', posCur, fx).toFixed(6);
        isLive = true;
        liveCount++;
        quoteSource = q.source || 'LIVE';
        quoteTime = q.time_iso || null;
      }

      const qty = Number(p.qty) || 0;
      const avgCost = Number(p.avg_cost) || currentPrice;
      const currentValOrig = round2(qty * currentPrice);
      const costBasisOrig = round2(qty * avgCost);
      const pnlOrig = round2(currentValOrig - costBasisOrig);
      const pnlPct = costBasisOrig > 0 ? round2((pnlOrig / costBasisOrig) * 100) : 0;

      const currentValUsd = round2(convertCurrency(currentValOrig, posCur, 'USD', fx));
      const currentValCny = round2(convertCurrency(currentValUsd, 'USD', 'CNY', fx));
      const pnlUsd = round2(convertCurrency(pnlOrig, posCur, 'USD', fx));
      const pnlCny = round2(convertCurrency(pnlUsd, 'USD', 'CNY', fx));

      totalRiskUsd += currentValUsd;
      totalPnlUsd += pnlUsd;
      if (p.desk === 'safety') safetyUsd += currentValUsd;
      else growthUsd += currentValUsd;

      const isRed = p.alert_status === 'red' || pnlPct <= -35;
      if (isRed) redCount++;

      return {
        ...p,
        currency: posCur,
        currentPrice,
        currentValOrig,
        currentValUsd,
        currentValCny,
        pnlOrig,
        pnlUsd,
        pnlCny,
        pnlPct,
        isLive,
        quoteSource,
        quoteTime,
        isRed
      };
    });

  totalCashUsd = round2(totalCashUsd);
  totalRiskUsd = round2(totalRiskUsd);
  const totalAllUsd = round2(totalCashUsd + totalRiskUsd);
  const totalAllCny = round2(convertCurrency(totalAllUsd, 'USD', 'CNY', fx));
  const investableUsd = round2(totalAllUsd - livingReserveUsd);
  const investableCny = round2(convertCurrency(investableUsd, 'USD', 'CNY', fx));

  const positionsBySym = new Map();
  for (const p of positions) {
    p.weightPct = totalAllUsd > 0 ? round2((p.currentValUsd / totalAllUsd) * 100) : 0;
    positionsBySym.set(p.symbol.toUpperCase(), p);
  }
  positions.sort((a, b) => b.currentValUsd - a.currentValUsd);

  // 3. FX-locked cash-flow-adjusted investment return (fixes FX drift & missing-initial-capital bugs)
  const flows = state.cash_flows || [];
  const netDepositedUsd = round2(flows.reduce((acc, cf) => {
    const locked = (typeof cf.amount_usd === 'number' && Number.isFinite(cf.amount_usd))
      ? cf.amount_usd
      : convertCurrency(cf.amount, cf.currency || 'USD', 'USD', fx);
    return acc + (cf.type === 'withdraw' ? -locked : locked);
  }, 0));

  const realizedTotalUsd = round2((state.transactions || []).reduce((acc, tx) => {
    const rp = Number(tx.realized_pnl) || 0;
    return acc + (rp ? convertCurrency(rp, tx.currency || 'USD', 'USD', fx) : 0);
  }, 0));

  const hasInitialBaseline = flows.some(cf => cf.is_initial === true || /init|start|baseline/i.test(`${cf.id || ''} ${cf.note || ''}`));
  let gainBasis = 'pnl_only';
  let totalInvestmentGainUsd = round2(totalPnlUsd + realizedTotalUsd);
  let totalInvestmentGainPct = (totalAllUsd - totalInvestmentGainUsd) > 0
    ? round2((totalInvestmentGainUsd / (totalAllUsd - totalInvestmentGainUsd)) * 100)
    : 0;

  if (hasInitialBaseline && netDepositedUsd > 0) {
    gainBasis = 'cashflow_adjusted';
    totalInvestmentGainUsd = round2(totalAllUsd - netDepositedUsd);
    totalInvestmentGainPct = round2((totalInvestmentGainUsd / netDepositedUsd) * 100);
  }

  // Daily change vs previous history entry
  const history = Array.isArray(state.daily_nav_history) ? [...state.daily_nav_history] : [];
  const prevSnap = history.length >= 2 ? history[history.length - 2] : history[0] || null;
  const deltaVsPrevUsd = prevSnap ? round2(totalAllUsd - prevSnap.total_all_usd) : 0;
  const deltaVsPrevPct = prevSnap && prevSnap.total_all_usd > 0
    ? round2((deltaVsPrevUsd / prevSnap.total_all_usd) * 100)
    : 0;

  // 4. Enrich every committee session with live market accountability tracking + canonical best_seats
  const committeeSessions = (state.committee_sessions || []).map(s => {
    const rev = s.review ? {
      ...s.review,
      best_seats: (s.review.best_seats || []).map(normalizeSeatId).filter(Boolean)
    } : { status: 'pending', reviewed_at: '', price_after: '', best_seats: [], note: '' };

    return {
      ...s,
      review: rev,
      live_tracking: computeSessionLiveTracking(s, positionsBySym, quotes, fx)
    };
  });

  const committeeStats = computeCommitteeStats(committeeSessions);
  const postMortem = computePostMortem(state, positions, fx);
  const scorecards = Array.isArray(options.advisors)
    ? scorecard.computeScorecards({ ...state, committee_sessions: committeeSessions }, options.advisors, options.weightMatrices)
    : scorecard.computeScorecards({ ...state, committee_sessions: committeeSessions }, [], options.weightMatrices);

  return {
    meta: {
      schema_version: state.schema_version || '2.0',
      preset_id: state.preset_id || 'custom',
      profile: state.profile || {},
      last_modified_iso: state.last_modified_iso,
      quotes_fetched_iso: quoteCache.fetchedAtIso || null,
      sourceStatus: quoteCache.sourceStatus || { crypto: 'idle', stocks: 'idle', fx: 'idle' },
      fx,
      liveCount,
      activeCount
    },
    kpi: {
      totalAllUsd,
      totalAllCny,
      investableUsd,
      investableCny,
      totalRiskUsd,
      totalRiskCny: round2(convertCurrency(totalRiskUsd, 'USD', 'CNY', fx)),
      safetyUsd: round2(safetyUsd),
      safetyCny: round2(convertCurrency(safetyUsd, 'USD', 'CNY', fx)),
      growthUsd: round2(growthUsd),
      growthCny: round2(convertCurrency(growthUsd, 'USD', 'CNY', fx)),
      totalCashUsd,
      totalCashCny: round2(convertCurrency(totalCashUsd, 'USD', 'CNY', fx)),
      instantAmmoUsd: round2(instantAmmoUsd),
      instantAmmoCny: round2(convertCurrency(instantAmmoUsd, 'USD', 'CNY', fx)),
      bankAmmoUsd: round2(bankAmmoUsd),
      bankAmmoCny: round2(convertCurrency(bankAmmoUsd, 'USD', 'CNY', fx)),
      livingReserveUsd: round2(livingReserveUsd),
      livingReserveCny: round2(convertCurrency(livingReserveUsd, 'USD', 'CNY', fx)),
      totalPnlUsd: round2(totalPnlUsd),
      totalPnlCny: round2(convertCurrency(totalPnlUsd, 'USD', 'CNY', fx)),
      realizedTotalUsd,
      riskRatioInvestablePct: investableUsd > 0 ? round2((totalRiskUsd / investableUsd) * 100) : 0,
      riskRatioAllPct: totalAllUsd > 0 ? round2((totalAllUsd > 0 ? (totalRiskUsd / totalAllUsd) * 100 : 0)) : 0,
      netDepositedUsd,
      gainBasis,
      totalInvestmentGainUsd,
      totalInvestmentGainCny: round2(convertCurrency(totalInvestmentGainUsd, 'USD', 'CNY', fx)),
      totalInvestmentGainPct,
      deltaVsPrevUsd,
      deltaVsPrevCny: round2(convertCurrency(deltaVsPrevUsd, 'USD', 'CNY', fx)),
      deltaVsPrevPct,
      redCount
    },
    positions,
    cashAccounts,
    cashFlows: flows,
    transactions: state.transactions || [],
    knowHow: state.know_how || [],
    committeeSessions,
    committeeStats,
    postMortem,
    scorecards,
    dailyHistory: history
  };
}

module.exports = {
  SEAT_ID_BY_NO,
  DECISION_SOURCES,
  normalizeSeatId,
  normalizeDecisionSource,
  parseEntryPrice,
  convertCurrency,
  round2,
  applyTrade,
  applyCashFlow,
  computeCommitteeStats,
  computePostMortem,
  runBehavioralGuardrails,
  computeDashboard
};
