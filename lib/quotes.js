// Zero-dependency free multi-market quotes + Deterministic Hard Fact-Pack + SEC EDGAR XBRL fetcher (v1.1.0)
// Supports:
//   - Crypto: Kraken -> CoinGecko -> OKX
//   - Global Equities (US/HK/CN/EU/JP): Yahoo Finance v8 (preserving exchange suffixes!) + Tencent Finance fallback
//   - FX: open.er-api
//   - SEC EDGAR XBRL Fundamentals (Real FCF ex-SBC, Revenue, Cash+STI) in pure Node.js

const CRYPTO_PAIRS = {
  BTC: { kraken: 'XXBTZUSD', coingecko: 'bitcoin', okx: 'BTC-USDT' },
  ETH: { kraken: 'XETHZUSD', coingecko: 'ethereum', okx: 'ETH-USDT' },
  SOL: { kraken: 'SOLUSD', coingecko: 'solana', okx: 'SOL-USDT' },
  DOGE: { kraken: 'XDGUSD', coingecko: 'dogecoin', okx: 'DOGE-USDT' },
  AVAX: { kraken: 'AVAXUSD', coingecko: 'avalanche-2', okx: 'AVAX-USDT' },
  LINK: { kraken: 'LINKUSD', coingecko: 'chainlink', okx: 'LINK-USDT' },
  SUI: { kraken: 'SUIUSD', coingecko: 'sui', okx: 'SUI-USDT' }
};

let secTickerCache = null;

function toYahooSymbol(rawSymbol) {
  const s = String(rawSymbol || '').trim().toUpperCase();
  if (!s) return '';
  if (CRYPTO_PAIRS[s]) return `${s}-USD`;
  // Convert Shanghai .SH -> Yahoo .SS
  if (/^\d{6}\.SH$/.test(s)) return s.replace(/\.SH$/, '.SS');
  // Preserve real exchange suffixes (.HK, .SS, .SZ, .T, .L, .TO, .DE, .PA, .SI, .AX, .KS, .TW)
  if (/\.(HK|SS|SZ|T|L|TO|DE|PA|SI|AX|KS|TW|BO|NS)$/.test(s)) return s;
  // Convert US share-class dot (e.g., BRK.B -> BRK-B, BF.B -> BF-B)
  if (/^[A-Z]{1,5}\.[A-Z]$/.test(s)) return s.replace('.', '-');
  return s;
}

function toTencentSymbol(rawSymbol) {
  const s = String(rawSymbol || '').trim().toUpperCase();
  if (/^\d{6}\.(SH|SS)$/.test(s)) return 'sh' + s.slice(0, 6);
  if (/^\d{6}\.SZ$/.test(s)) return 'sz' + s.slice(0, 6);
  if (/^\d{1,5}\.HK$/.test(s)) return 'hk' + s.replace('.HK', '').padStart(5, '0');
  if (/^[A-Z]{1,5}(?:\.[A-Z])?$/.test(s)) return 'us' + s;
  return null;
}

async function fetchJsonWithTimeout(url, timeoutMs = 4500, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SeatZero/1.1 (+https://github.com/jeffkk23/seat-zero)',
        ...headers
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTextWithTimeout(url, timeoutMs = 4500, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SeatZero/1.1 (+https://github.com/jeffkk23/seat-zero)',
        ...headers
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTencentQuote(symbol) {
  const tcSym = toTencentSymbol(symbol);
  if (!tcSym) return null;
  const txt = await fetchTextWithTimeout(`https://qt.gtimg.cn/q=${encodeURIComponent(tcSym)}`, 4000);
  const m = txt.match(/="([^"]+)"/);
  if (!m) return null;
  const parts = m[1].split('~');
  const px = Number(parts[3]);
  if (!Number.isFinite(px) || px <= 0) return null;
  const cur = tcSym.startsWith('hk') ? 'HKD' : (tcSym.startsWith('sh') || tcSym.startsWith('sz')) ? 'CNY' : 'USD';
  return {
    price: px,
    currency: cur,
    source: 'Tencent',
    time_iso: new Date().toISOString()
  };
}

async function fetchFxRates(fallbackFx = {}) {
  try {
    const data = await fetchJsonWithTimeout('https://open.er-api.com/v6/latest/USD', 4000);
    const r = data?.rates || {};
    if (r.CNY && r.HKD) {
      return {
        ok: true,
        fx: {
          USD_CNY: +Number(r.CNY).toFixed(4),
          USD_HKD: +Number(r.HKD).toFixed(4),
          HKD_CNY: +(Number(r.CNY) / Number(r.HKD)).toFixed(4),
          EUR_USD: r.EUR ? +(1 / Number(r.EUR)).toFixed(4) : (fallbackFx.EUR_USD || 1.05)
        }
      };
    }
  } catch (_) {}
  return {
    ok: false,
    fx: {
      USD_CNY: fallbackFx.USD_CNY || 7.18,
      USD_HKD: fallbackFx.USD_HKD || 7.78,
      HKD_CNY: fallbackFx.HKD_CNY || 0.922,
      EUR_USD: fallbackFx.EUR_USD || 1.05
    }
  };
}

async function fetchCryptoQuotes(symbols) {
  const out = {};
  const unique = [...new Set(symbols.map(s => s.toUpperCase()))].filter(s => CRYPTO_PAIRS[s]);
  if (!unique.length) return { status: 'idle', quotes: out };

  try {
    const pairs = unique.map(s => CRYPTO_PAIRS[s].kraken).join(',');
    const data = await fetchJsonWithTimeout(`https://api.kraken.com/0/public/Ticker?pair=${encodeURIComponent(pairs)}`, 4000);
    const res = data?.result || {};
    for (const s of unique) {
      const k = CRYPTO_PAIRS[s].kraken;
      const entry = res[k] || res[Object.keys(res).find(x => x.includes(s))];
      const px = Number(entry?.c?.[0]);
      if (Number.isFinite(px) && px > 0) {
        out[s] = { price: px, currency: 'USD', source: 'Kraken', time_iso: new Date().toISOString() };
      }
    }
  } catch (_) {}

  const missing = unique.filter(s => !out[s]);
  if (missing.length) {
    try {
      const ids = missing.map(s => CRYPTO_PAIRS[s].coingecko).join(',');
      const data = await fetchJsonWithTimeout(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=usd`, 4500);
      for (const s of missing) {
        const px = Number(data?.[CRYPTO_PAIRS[s].coingecko]?.usd);
        if (Number.isFinite(px) && px > 0) {
          out[s] = { price: px, currency: 'USD', source: 'CoinGecko', time_iso: new Date().toISOString() };
        }
      }
    } catch (_) {}
  }

  const stillMissing = unique.filter(s => !out[s]);
  for (const s of stillMissing) {
    try {
      const data = await fetchJsonWithTimeout(`https://www.okx.com/api/v5/market/ticker?instId=${CRYPTO_PAIRS[s].okx}`, 3500);
      const px = Number(data?.data?.[0]?.last);
      if (Number.isFinite(px) && px > 0) {
        out[s] = { price: px, currency: 'USD', source: 'OKX', time_iso: new Date().toISOString() };
      }
    } catch (_) {}
  }

  return { status: Object.keys(out).length ? 'live' : 'fallback', quotes: out };
}

async function fetchYahooChart(symbol, range = '6mo') {
  const yahooSym = toYahooSymbol(symbol);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSym)}?range=${range}&interval=1d`;
  const data = await fetchJsonWithTimeout(url, 4500);
  const result = data?.chart?.result?.[0];
  if (!result) throw new Error('No Yahoo chart result');
  return result;
}

async function fetchStockQuotes(items) {
  const out = {};
  const uniqueMap = new Map();
  for (const item of items) {
    const sym = String(item.symbol || '').trim().toUpperCase();
    if (!sym || CRYPTO_PAIRS[sym]) continue;
    if (!uniqueMap.has(sym)) uniqueMap.set(sym, item.currency || 'USD');
  }
  if (!uniqueMap.size) return { status: 'idle', quotes: out };

  await Promise.all(Array.from(uniqueMap.entries()).map(async ([symbol, defaultCur]) => {
    try {
      const res = await fetchYahooChart(symbol, '5d');
      const meta = res.meta || {};
      const px = Number(meta.regularMarketPrice);
      if (Number.isFinite(px) && px > 0) {
        out[symbol] = {
          price: px,
          currency: (meta.currency || defaultCur || 'USD').toUpperCase(),
          source: 'Yahoo',
          time_iso: new Date().toISOString()
        };
        return;
      }
    } catch (_) {}

    // Fallback to Tencent Finance (works cleanly for CN/HK/US tickers)
    try {
      const tc = await fetchTencentQuote(symbol);
      if (tc) out[symbol] = tc;
    } catch (_) {}
  }));

  return { status: Object.keys(out).length ? 'live' : 'fallback', quotes: out };
}

async function refreshAllQuotes(state, offlineMode = false) {
  if (offlineMode) {
    return {
      fetchedAtIso: new Date().toISOString(),
      fx: state.fx_reference || { USD_CNY: 7.18, USD_HKD: 7.78, HKD_CNY: 0.922, EUR_USD: 1.05 },
      quotes: {},
      sourceStatus: { crypto: 'demo', stocks: 'demo', fx: 'demo' }
    };
  }

  const cryptoSyms = [];
  const stockItems = [];

  for (const p of (state.positions || [])) {
    if ((Number(p.qty) || 0) <= 1e-8) continue;
    const sym = String(p.quote_symbol || p.symbol || '').trim().toUpperCase();
    if (!sym) continue;
    if (p.asset_class === 'crypto' || CRYPTO_PAIRS[sym]) cryptoSyms.push(sym);
    else stockItems.push({ symbol: sym, currency: p.currency || 'USD' });
  }

  // Also fetch live prices for recent/pending committee decisions for automatic market accountability
  for (const s of (state.committee_sessions || []).slice(0, 20)) {
    const sym = String(s.symbol || '').trim().toUpperCase();
    if (!sym || sym === 'GEN') continue;
    if (CRYPTO_PAIRS[sym]) cryptoSyms.push(sym);
    else stockItems.push({ symbol: sym, currency: s.entry_currency || 'USD' });
  }

  const [fxRes, cryptoRes, stockRes] = await Promise.all([
    fetchFxRates(state.fx_reference),
    fetchCryptoQuotes(cryptoSyms),
    fetchStockQuotes(stockItems)
  ]);

  return {
    fetchedAtIso: new Date().toISOString(),
    fx: fxRes.fx,
    quotes: { ...cryptoRes.quotes, ...stockRes.quotes },
    sourceStatus: {
      fx: fxRes.ok ? 'live' : 'fallback',
      crypto: cryptoRes.status,
      stocks: stockRes.status
    }
  };
}

function calcSma(arr, n) {
  const clean = arr.filter(x => Number.isFinite(x));
  if (clean.length < n) return null;
  const slice = clean.slice(-n);
  return +(slice.reduce((a, b) => a + b, 0) / n).toFixed(2);
}

// Pure Node.js SEC EDGAR XBRL hard-facts fetcher (Revenue, FCF, SBC, Real FCF ex-SBC, Cash+STI)
async function fetchSecFundamentals(rawSymbol) {
  const ticker = String(rawSymbol || '').trim().toUpperCase();
  if (!ticker || CRYPTO_PAIRS[ticker] || /\.(HK|SS|SZ|SH|T|L)$/.test(ticker)) {
    return { ticker, status: 'NOT_US_SEC_ISSUER' };
  }

  const secUa = process.env.SEC_USER_AGENT || 'SeatZeroOpenSource/1.1 (contact: seatzero-oss@users.noreply.github.com)';
  try {
    if (!secTickerCache) {
      secTickerCache = await fetchJsonWithTimeout('https://www.sec.gov/files/company_tickers.json', 7000, { 'User-Agent': secUa });
    }
    let match = null;
    for (const key of Object.keys(secTickerCache)) {
      const it = secTickerCache[key];
      if (String(it.ticker || '').toUpperCase() === ticker) {
        match = { cik: String(it.cik_str).padStart(10, '0'), title: it.title };
        break;
      }
    }
    if (!match) return { ticker, status: 'CIK_NOT_FOUND' };

    const facts = await fetchJsonWithTimeout(
      `https://data.sec.gov/api/xbrl/companyfacts/CIK${match.cik}.json`,
      8000,
      { 'User-Agent': secUa }
    );
    const gaap = facts?.facts?.['us-gaap'] || {};

    function latestAnnual(tags) {
      let best = null;
      for (const tag of tags) {
        const units = gaap[tag]?.units || {};
        for (const [unit, entries] of Object.entries(units)) {
          for (const e of entries) {
            if (!['10-K', '20-F'].includes(e.form)) continue;
            if (typeof e.val !== 'number' || !e.end) continue;
            if (!best || e.end > best.end) {
              best = { tag, unit, val: e.val, end: e.end, fy: e.fy };
            }
          }
        }
      }
      return best;
    }

    const rev = latestAnnual(['RevenueFromContractWithCustomerExcludingAssessedTax', 'Revenues', 'SalesRevenueNet']);
    const ocf = latestAnnual(['NetCashProvidedByUsedInOperatingActivities']);
    const capex = latestAnnual(['PaymentsToAcquirePropertyPlantAndEquipment']);
    const sbc = latestAnnual(['ShareBasedCompensation', 'AllocatedShareBasedCompensationExpense']);
    const cash = latestAnnual(['CashAndCashEquivalentsAtCarryingValue']);
    const sti = latestAnnual(['ShortTermInvestments', 'MarketableSecuritiesCurrent']);

    const fcf = (ocf && capex && ocf.unit === capex.unit) ? (ocf.val - Math.abs(capex.val)) : null;
    const realFcf = (fcf !== null && sbc && sbc.unit === ocf.unit) ? (fcf - Math.abs(sbc.val)) : null;
    const totalCash = (cash || sti) ? ((cash?.val || 0) + (sti?.val || 0)) : null;

    return {
      ticker,
      title: match.title,
      cik: match.cik,
      status: 'OK',
      currency_unit: rev?.unit || ocf?.unit || 'USD',
      fiscal_period_end: rev?.end || ocf?.end || null,
      revenue: rev?.val ?? null,
      operating_cash_flow: ocf?.val ?? null,
      capex: capex ? Math.abs(capex.val) : null,
      free_cash_flow: fcf,
      stock_based_compensation: sbc ? Math.abs(sbc.val) : null,
      real_fcf_ex_sbc: realFcf,
      sbc_pct_of_fcf: (fcf && fcf > 0 && sbc) ? +((Math.abs(sbc.val) / fcf) * 100).toFixed(1) : null,
      cash_plus_short_term_investments: totalCash
    };
  } catch (err) {
    return { ticker, status: 'FETCH_ERROR', error: err.message };
  }
}

async function fetchFactPack(rawSymbol, state = null, opts = {}) {
  const symbol = String(rawSymbol || '').trim().toUpperCase();
  if (!symbol) throw new Error('Symbol is required');

  const isCrypto = Boolean(CRYPTO_PAIRS[symbol]);
  const existingPos = state?.positions?.find(p => p.symbol.toUpperCase() === symbol && p.qty > 0) || null;

  const pack = {
    symbol,
    asset_type: isCrypto ? 'crypto' : 'equity',
    fetched_at_iso: new Date().toISOString(),
    data_status: 'UNAVAILABLE',
    currency: existingPos?.currency || 'USD',
    price: null,
    change_1d_pct: null,
    high_52w: null,
    low_52w: null,
    drawdown_from_52w_high_pct: null,
    sma_20: null,
    sma_50: null,
    sma_200: null,
    dist_from_sma20_pct: null,
    rvol_20d: null,
    trend_regime: 'UNKNOWN',
    existing_position: existingPos ? {
      qty: existingPos.qty,
      avg_cost: existingPos.avg_cost,
      currency: existingPos.currency,
      desk: existingPos.desk
    } : null
  };

  try {
    const res = await fetchYahooChart(symbol, '1y');
    const meta = res.meta || {};
    const q = res.indicators?.quote?.[0] || {};
    const closes = (q.close || []).filter(x => Number.isFinite(x));
    const volumes = (q.volume || []).filter(x => Number.isFinite(x));

    const price = Number(meta.regularMarketPrice) || closes[closes.length - 1] || null;
    const prevClose = Number(meta.chartPreviousClose) || closes[closes.length - 2] || null;
    const high52 = Number(meta.fiftyTwoWeekHigh) || (closes.length ? Math.max(...closes) : null);
    const low52 = Number(meta.fiftyTwoWeekLow) || (closes.length ? Math.min(...closes) : null);
    const sma20 = calcSma(closes, 20);
    const sma50 = calcSma(closes, 50);
    const sma200 = calcSma(closes, 200);

    const avgVol20 = volumes.length >= 21
      ? volumes.slice(-21, -1).reduce((a, b) => a + b, 0) / 20
      : null;
    const lastVol = volumes.length ? volumes[volumes.length - 1] : null;
    const rvol = avgVol20 && lastVol ? +(lastVol / avgVol20).toFixed(2) : null;

    pack.data_status = 'LIVE';
    pack.currency = (meta.currency || pack.currency || 'USD').toUpperCase();
    pack.price = price ? +price.toFixed(2) : null;
    pack.change_1d_pct = (price && prevClose) ? +(((price - prevClose) / prevClose) * 100).toFixed(2) : null;
    pack.high_52w = high52 ? +high52.toFixed(2) : null;
    pack.low_52w = low52 ? +low52.toFixed(2) : null;
    pack.drawdown_from_52w_high_pct = (price && high52) ? +(((price - high52) / high52) * 100).toFixed(2) : null;
    pack.sma_20 = sma20;
    pack.sma_50 = sma50;
    pack.sma_200 = sma200;
    pack.dist_from_sma20_pct = (price && sma20) ? +(((price - sma20) / sma20) * 100).toFixed(2) : null;
    pack.rvol_20d = rvol;

    if (price && sma20 && sma50) {
      if (price > sma20 && sma20 > sma50) pack.trend_regime = 'UPTREND_ABOVE_20_50';
      else if (price < sma20 && price < sma50) pack.trend_regime = 'DOWNTREND_BELOW_20_50';
      else pack.trend_regime = 'CONSOLIDATION_CHOP';
    }
  } catch (err) {
    // Fallback to Tencent Finance for price if Yahoo fails
    try {
      const tc = await fetchTencentQuote(symbol);
      if (tc) {
        pack.data_status = 'LIVE_TENCENT_FALLBACK';
        pack.price = tc.price;
        pack.currency = tc.currency;
      }
    } catch (_) {}

    if (pack.price === null) {
      pack.fetch_error = err.message;
      if (existingPos?.snapshot_price) {
        pack.data_status = 'SNAPSHOT_FALLBACK';
        pack.price = existingPos.snapshot_price;
        pack.currency = existingPos.currency || 'USD';
      }
    }
  }

  if (opts.includeSec && !isCrypto) {
    pack.sec_fundamentals = await fetchSecFundamentals(symbol);
  }

  return pack;
}

module.exports = {
  CRYPTO_PAIRS,
  toYahooSymbol,
  toTencentSymbol,
  refreshAllQuotes,
  fetchFactPack,
  fetchSecFundamentals
};
