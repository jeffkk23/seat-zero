// Zero-dependency Portfolio CSV Importer (v1.1.0)
// Supports standard Seat Zero template, IBKR/Schwab/Robinhood exports, and EN/ZH headers.

const accounting = require('./accounting');

function parseCsvRows(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some(c => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some(c => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some(c => c !== '')) rows.push(row);
  return rows;
}

const HEADER_ALIASES = {
  symbol: ['symbol', 'ticker', 'code', 'stock', 'asset', '代码', '标的代码', '股票代码', '标的'],
  name: ['name', 'description', 'security', 'company', '名称', '股票名称'],
  qty: ['qty', 'quantity', 'shares', 'units', 'position', 'amount_qty', '数量', '持仓数量', '股数'],
  avg_cost: ['avg_cost', 'avgcost', 'cost', 'cost_basis', 'costprice', 'average_cost', 'costbasisprice', '均价', '成本价', '持仓成本'],
  price: ['price', 'current_price', 'markprice', 'closeprice', 'market_price', '现价', '市价', '收盘价'],
  currency: ['currency', 'cur', 'ccy', '币种', '货币'],
  platform: ['platform', 'broker', 'account', 'exchange', '平台', '券商', '账户'],
  desk: ['desk', 'bucket', 'category', 'tier', '定位', '类别'],
  stop_loss: ['stop_loss', 'exit_rule', 'rule', 'note', '退出提醒', '止损', '备注']
};

function mapHeaders(headerRow) {
  const mapped = {};
  headerRow.forEach((raw, idx) => {
    const norm = String(raw || '').toLowerCase().replace(/[\s\-()（）]/g, '');
    for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
      if (mapped[key] !== undefined) continue;
      if (aliases.some(a => norm === a.replace(/[\s_-]/g, '') || norm.includes(a.replace(/[\s_-]/g, '')))) {
        mapped[key] = idx;
      }
    }
  });
  return mapped;
}

function parseNumber(val) {
  if (val === null || val === undefined || val === '') return NaN;
  const cleaned = String(val).replace(/[$¥€£,\s]/g, '');
  return Number(cleaned);
}

function guessAssetClass(sym) {
  if (sym.endsWith('.HK')) return 'hk_stock';
  if (/\.(SH|SZ|SS)$/.test(sym)) return 'a_stock';
  if (['BTC', 'ETH', 'SOL', 'DOGE', 'AVAX', 'LINK', 'SUI'].includes(sym)) return 'crypto';
  return 'us_stock';
}

function importPositionsFromCsv(state, csvText, options = {}) {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one position row');
  }

  const col = mapHeaders(rows[0]);
  if (col.symbol === undefined || col.qty === undefined) {
    throw new Error('CSV header must include at least Symbol (or Ticker/代码) and Qty (or Quantity/Shares/数量)');
  }

  const mode = options.mode === 'replace' ? 'replace' : 'merge';
  const imported = [];
  const skipped = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const symbol = String(r[col.symbol] || '').trim().toUpperCase();
    const qty = parseNumber(r[col.qty]);
    if (!symbol || !Number.isFinite(qty) || qty <= 0) {
      skipped.push({ row: i + 1, reason: 'Missing symbol or non-positive qty' });
      continue;
    }

    const rawCost = col.avg_cost !== undefined ? parseNumber(r[col.avg_cost]) : NaN;
    const rawPrice = col.price !== undefined ? parseNumber(r[col.price]) : NaN;
    const avgCost = Number.isFinite(rawCost) && rawCost >= 0 ? rawCost : (Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : 0);
    const snapPrice = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : avgCost;

    const assetClass = guessAssetClass(symbol);
    const defaultCur = assetClass === 'hk_stock' ? 'HKD' : assetClass === 'a_stock' ? 'CNY' : 'USD';
    const currency = (col.currency !== undefined && r[col.currency] ? r[col.currency] : defaultCur).toUpperCase();
    const rawDesk = (col.desk !== undefined ? String(r[col.desk] || '') : '').toLowerCase();
    const desk = /safe|core|index|安全|核心/.test(rawDesk) ? 'safety' : 'growth';

    imported.push({
      symbol,
      name: (col.name !== undefined && r[col.name]) ? r[col.name] : symbol,
      platform: (col.platform !== undefined && r[col.platform]) ? r[col.platform] : 'Imported CSV',
      asset_class: assetClass,
      desk,
      qty: +qty.toFixed(8),
      currency,
      avg_cost: +avgCost.toFixed(6),
      snapshot_price: +snapPrice.toFixed(6),
      stop_loss: (col.stop_loss !== undefined && r[col.stop_loss]) ? r[col.stop_loss] : ''
    });
  }

  if (!imported.length) {
    throw new Error('No valid positive-quantity rows found in CSV');
  }

  if (mode === 'replace') {
    state.positions = [];
  }

  let added = 0;
  let updated = 0;
  for (const item of imported) {
    const existing = state.positions.find(p => p.symbol.toUpperCase() === item.symbol && p.qty > 0);
    if (existing && mode === 'merge') {
      const oldQty = Number(existing.qty) || 0;
      const newQty = +(oldQty + item.qty).toFixed(8);
      const oldCost = Number(existing.avg_cost) || item.avg_cost;
      existing.qty = newQty;
      if (item.avg_cost > 0) {
        existing.avg_cost = +(((oldQty * oldCost) + (item.qty * item.avg_cost)) / newQty).toFixed(6);
      }
      if (item.snapshot_price > 0) existing.snapshot_price = item.snapshot_price;
      existing.snapshot_value = accounting.round2(existing.qty * existing.snapshot_price);
      existing.snapshot_pnl = accounting.round2((existing.snapshot_price - existing.avg_cost) * existing.qty);
      if (item.stop_loss) existing.stop_loss = item.stop_loss;
      updated++;
    } else {
      state.positions.push({
        id: 'pos_csv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        platform: item.platform,
        asset_class: item.asset_class,
        symbol: item.symbol,
        quote_symbol: item.symbol,
        name: item.name,
        desk: item.desk,
        qty: item.qty,
        currency: item.currency,
        avg_cost: item.avg_cost,
        snapshot_price: item.snapshot_price,
        snapshot_value: accounting.round2(item.qty * item.snapshot_price),
        snapshot_pnl: accounting.round2((item.snapshot_price - item.avg_cost) * item.qty),
        stop_loss: item.stop_loss || null,
        take_profit: null,
        review_due: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        alert_status: 'healthy'
      });
      added++;
    }
  }

  return { mode, importedCount: imported.length, added, updated, skipped };
}

function getCsvTemplate() {
  return '\uFEFF' + [
    'Symbol,Name,Qty,AvgCost,Price,Currency,Platform,Desk,ExitRule',
    'VOO,Vanguard S&P 500 ETF,50,470.00,546.20,USD,Interactive Brokers,safety,Core index — add on >15% drawdown',
    'NVDA,NVIDIA Corp.,120,115.00,139.80,USD,Interactive Brokers,growth,Watch 50-SMA breakdown on volume',
    '0700.HK,Tencent Holdings,200,340.00,418.00,HKD,Interactive Brokers,safety,Review if gaming + ads growth slows',
    'BTC,Bitcoin,0.25,68000,95200,USD,Coinbase,safety,Never use leverage'
  ].join('\r\n') + '\r\n';
}

module.exports = {
  parseCsvRows,
  importPositionsFromCsv,
  getCsvTemplate
};
