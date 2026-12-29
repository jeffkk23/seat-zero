// Zero-dependency CSV/JSON ledger exporter with optional Excel (.xlsx) upgrade
// Never swallows EBUSY file-lock errors silently — always returns actionable diagnostics.

const fs = require('fs');
const path = require('path');

let optionalXlsx = null;
try {
  optionalXlsx = require('xlsx');
} catch (_) {
  optionalXlsx = null;
}

function csvEscape(v) {
  const s = v === null || v === undefined ? '' : String(v);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function rowsToCsv(rows) {
  // UTF-8 BOM ensures Excel on Windows opens Chinese & English characters cleanly
  return '\uFEFF' + rows.map(r => r.map(csvEscape).join(',')).join('\r\n') + '\r\n';
}

function buildTables(dashboard) {
  const k = dashboard.kpi;
  const overview = [
    ['Metric', 'Value (USD)', 'Value (CNY)', 'Notes'],
    ['Total Liquid Assets', k.totalAllUsd, k.totalAllCny, 'Cash + Risk Positions'],
    ['Investable Capital (Ex-Living Reserve)', k.investableUsd, k.investableCny, 'Denominator for risk allocation'],
    ['Risk Assets', k.totalRiskUsd, k.totalRiskCny, `${k.riskRatioInvestablePct}% of investable capital`],
    ['  Safety / Core Assets', k.safetyUsd, k.safetyCny, 'Core anchors'],
    ['  Growth / Speculative Assets', k.growthUsd, k.growthCny, 'High-beta / tactical'],
    ['Total Cash & Money Market', k.totalCashUsd, k.totalCashCny, 'All liquid cash'],
    ['  Instant Brokerage Ammo', k.instantAmmoUsd, k.instantAmmoCny, 'Ready to deploy'],
    ['  Bank / Treasury Ammo', k.bankAmmoUsd, k.bankAmmoCny, 'Reserve liquidity'],
    ['  Living Reserve', k.livingReserveUsd, k.livingReserveCny, 'Ring-fenced emergency cash'],
    ['Net Deposited Principal', k.netDepositedUsd, '', 'Cash-flow tracked basis'],
    ['Cash-Flow-Adjusted Total Gain', k.totalInvestmentGainUsd, k.totalInvestmentGainCny, `${k.totalInvestmentGainPct}%`],
    ['Unrealized Position PnL', k.totalPnlUsd, k.totalPnlCny, 'Open positions'],
    ['Committee Graded Win Rate', dashboard.committeeStats.winRatePct !== null ? `${dashboard.committeeStats.winRatePct}%` : 'N/A', '', `${dashboard.committeeStats.right} right / ${dashboard.committeeStats.wrong} wrong / ${dashboard.committeeStats.pending} pending`]
  ];

  const positions = [
    ['Symbol', 'Name', 'Platform', 'Desk', 'Qty', 'Currency', 'Avg Cost', 'Current Price', 'Value (USD)', 'Weight %', 'Unrealized PnL (USD)', 'PnL %', 'Quote Source', 'Exit / Stop Note']
  ];
  for (const p of dashboard.positions) {
    positions.push([
      p.symbol, p.name, p.platform, p.desk, p.qty, p.currency,
      p.avg_cost, p.currentPrice, p.currentValUsd, p.weightPct,
      p.pnlUsd, p.pnlPct, p.quoteSource, p.stop_loss || ''
    ]);
  }

  const decisions = [
    ['ID', 'Date', 'Symbol', 'Price At Decision', 'Live Price', 'Move %', 'Topic', 'Action', 'Seat #0 Verdict', 'Review Status', 'Price After', 'Best Advisors', 'Review Lesson']
  ];
  for (const s of (dashboard.committeeSessions || [])) {
    const r = s.review || {};
    const lt = s.live_tracking || {};
    decisions.push([
      s.id, s.date, s.symbol, s.price_at_decision || '',
      lt.current_price != null ? `${lt.currency} ${lt.current_price}` : '',
      lt.move_pct != null ? `${lt.move_pct}%` : '',
      s.topic, s.action,
      s.verdict, r.status || 'pending', r.price_after || '',
      (r.best_seats || []).join('; '), r.note || ''
    ]);
  }

  const transactions = [
    ['ID', 'Time (ISO)', 'Action', 'Symbol', 'Qty', 'Price', 'Currency', 'Amount', 'Realized PnL', 'Quadrant', 'Note']
  ];
  for (const t of (dashboard.transactions || [])) {
    transactions.push([
      t.id, t.time_iso, t.action, t.symbol, t.qty, t.price,
      t.currency, t.amount, t.realized_pnl || 0, t.quadrant || '', t.note || ''
    ]);
  }

  const cashFlows = [
    ['ID', 'Date', 'Type', 'Account', 'Currency', 'Amount', 'Note']
  ];
  for (const cf of (dashboard.cashFlows || [])) {
    cashFlows.push([cf.id, cf.date, cf.type, cf.accountName || '', cf.currency, cf.amount, cf.note || '']);
  }

  const knowHow = [
    ['ID', 'Date', 'Category', 'Stage', 'Principle', 'Detail', 'Examples']
  ];
  for (const kh of (dashboard.knowHow || [])) {
    knowHow.push([kh.id, kh.date, kh.category, kh.stage, kh.title, kh.detail, kh.examples || '']);
  }

  return { overview, positions, decisions, transactions, cashFlows, knowHow };
}

function exportLedgerBundle(exportsDir, dashboard, format = 'auto') {
  if (!fs.existsSync(exportsDir)) fs.mkdirSync(exportsDir, { recursive: true });
  const tables = buildTables(dashboard);

  const wantXlsx = (format === 'xlsx' || format === 'auto') && Boolean(optionalXlsx);
  if (wantXlsx) {
    const outPath = path.join(exportsDir, 'seat_zero_ledger.xlsx');
    const tmpPath = outPath + '.tmp.xlsx';
    try {
      const wb = optionalXlsx.utils.book_new();
      optionalXlsx.utils.book_append_sheet(wb, optionalXlsx.utils.aoa_to_sheet(tables.overview), '1_Overview');
      optionalXlsx.utils.book_append_sheet(wb, optionalXlsx.utils.aoa_to_sheet(tables.positions), '2_Positions');
      optionalXlsx.utils.book_append_sheet(wb, optionalXlsx.utils.aoa_to_sheet(tables.decisions), '3_Decisions');
      optionalXlsx.utils.book_append_sheet(wb, optionalXlsx.utils.aoa_to_sheet(tables.transactions), '4_Transactions');
      optionalXlsx.utils.book_append_sheet(wb, optionalXlsx.utils.aoa_to_sheet(tables.cashFlows), '5_CashFlows');
      optionalXlsx.utils.book_append_sheet(wb, optionalXlsx.utils.aoa_to_sheet(tables.knowHow), '6_KnowHow');
      optionalXlsx.writeFile(wb, tmpPath);
      fs.renameSync(tmpPath, outPath);
      return { format: 'xlsx', path: outPath, mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename: 'seat_zero_ledger.xlsx' };
    } catch (err) {
      try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch (_) {}
      if (err.code === 'EBUSY' || err.code === 'EPERM') {
        throw new Error(`Export file is currently open/locked (${outPath}). Close Excel and retry.`);
      }
      throw err;
    }
  }

  // Default zero-dependency CSV export (combined sections or positions/decisions)
  const outPath = path.join(exportsDir, 'seat_zero_ledger.csv');
  const combined = [
    ...tables.overview,
    [],
    ['=== OPEN POSITIONS ==='],
    ...tables.positions,
    [],
    ['=== COMMITTEE DECISIONS & GRADING ==='],
    ...tables.decisions,
    [],
    ['=== TRANSACTIONS ==='],
    ...tables.transactions,
    [],
    ['=== CASH FLOWS ==='],
    ...tables.cashFlows,
    [],
    ['=== PERSONAL KNOW-HOW ==='],
    ...tables.knowHow
  ];
  const tmpCsv = outPath + '.tmp';
  try {
    fs.writeFileSync(tmpCsv, rowsToCsv(combined), 'utf8');
    fs.renameSync(tmpCsv, outPath);
  } catch (err) {
    try { if (fs.existsSync(tmpCsv)) fs.unlinkSync(tmpCsv); } catch (_) {}
    if (err.code === 'EBUSY' || err.code === 'EPERM') {
      throw new Error(`CSV file is locked (${outPath}). Close any app holding it and retry.`);
    }
    throw err;
  }

  return {
    format: 'csv',
    path: outPath,
    mime: 'text/csv; charset=utf-8',
    filename: 'seat_zero_ledger.csv',
    xlsxAvailable: Boolean(optionalXlsx)
  };
}

module.exports = {
  exportLedgerBundle,
  xlsxAvailable: Boolean(optionalXlsx)
};
