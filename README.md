<div align="center">

<img src="public/favicon.svg" width="56" height="56" alt="Seat Zero" />

# Seat Zero

**Before your next emotional trade, let your Future Self (#0) and 5 opposing AI advisors step in — then grade every call against the real market.**

A calm, local-first personal investment committee that cures FOMO chasing and sunk-cost bag-holding.<br />
Zero dependencies. $0 extra API cost. Your private playbook never leaves your machine.

[English](README.md) · [简体中文](README.zh-CN.md) · Sibling projects: [Agent Ledger](https://github.com/jeffkk23/agent-ledger) · [Agent Office](https://github.com/jeffkk23/agent-office)

[![Try Live Demo](https://img.shields.io/badge/Try_Live_Demo-No_Install-10b981?style=flat-square)](https://jeffkk23.github.io/seat-zero/)
[![CI](https://github.com/jeffkk23/seat-zero/actions/workflows/ci.yml/badge.svg)](https://github.com/jeffkk23/seat-zero/actions/workflows/ci.yml)
[![Zero Dependencies](https://img.shields.io/badge/Zero_Dependencies-Node.js_18+-0b1220?style=flat-square)](#quick-start)
[![License: MIT](https://img.shields.io/badge/License-MIT-334155?style=flat-square)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/seat-zero/">
  <img src="assets/preview-overview.png" alt="Seat Zero personal investment committee dashboard showing portfolio overview, dry powder tiers, live decision tracking, and advisor win rate" width="100%" />
</a>

*See your real portfolio structure, challenge impulsive trades before you click Buy, and keep score on which AI advisor actually gets it right.*

</div>

---

## Why I built this

Most individual investors don't lose big money because they lacked one more spreadsheet. They lose money because of three painfully human habits:

- **Post-sale FOMO**: You trim a winner for good risk management, it rallies another +6%, and suddenly you're itching to chase right back in.
- **Sunk-cost paralysis**: A short-term trade drops -45%, and instead of closing it cleanly, you quietly rebrand it as a "long-term conviction hold."
- **Sleep-wrecking position sizes**: You bet big enough that checking prices at 2 AM hijacks your sleep and your actual career.

Most AI investing repos try to "predict tomorrow's breakout stock" — burning dollars on raw API keys, letting 5 agents nod along in one chat, and immediately forgetting every bad call they made.

So I built **Seat Zero** — not another stock-picking bot, but a **calm decision room** where your calmer Future Self sits at Seat #0, forces 5 clashing perspectives to argue honestly, and keeps an unforgiving scorecard of what actually happened 30 and 90 days later.

---

## What makes Seat Zero different

### 1. Your Future Self (#0) leads 5 genuinely opposing advisors
Instead of averaging everyone into bland consensus (or letting a conservative risk bot veto every growth stock):
- **5 blind, clashing seats** — Deep Value, Macro Cycle, Momentum Swing, Asymmetric Odds, and Tech Compounder — each evaluate the setup independently without seeing each other's answers.
- **Dynamic authority weights** — On a high-growth AI leader, Deep Value gets **0% veto power** (valuation risk warning only). On a -50% bag-holding review, breakeven illusions are banned and the Empty-Hand Test takes over.
- **Brutally concise 3-part verdict** — Seat #0 checks your emotional blind spots and delivers one clear call: **BUY (with size) / PASS / WAIT**, the 1–2 truths that matter, and **one next step**.

### 2. Every AI call gets graded by the real market
No more confident AI hot takes that disappear into chat history. Every decision is logged with its entry reference price, automatically tracks **live price movement since the call**, and lights up **`REVIEW DUE`** when the 30/90-day window arrives — updating your **Commander Win Rate** and **Most Accurate Seat Leaderboard**.

### 3. $0 extra API bills
Already paying for **Claude Code, Cursor, or Codex**? Plug Seat Zero right into your existing coding assistant — it pulls live prices, checks your portfolio and recent sells for FOMO triggers, runs the committee, and logs the verdict straight back to your dashboard at **$0 extra API cost**. You can also connect local **Ollama / LM Studio** or any OpenAI-compatible endpoint right from the browser.

### 4. Bring your own private edge (100% local)
Seat Zero ships with 5 distilled public archetypes plus a **3-minute Seat #0 Wizard** to personalize your Future Self. Rewrite any advisor into your own mentors or private investing rules — every custom prompt and portfolio file lives exclusively in your local folder and never touches Git.

---

## Visual Tour

| Automatic Market Tracking & Grading | Customizable 1+5 Advisor Cockpit |
|---|---|
| ![Decisions & Grading](assets/preview-debates.png) | ![Advisor Cockpit](assets/preview-advisors.png) |

---

## Quick Start

### 1. Try it in your browser right now (no install)

**[Launch Live Interactive Demo →](https://jeffkk23.github.io/seat-zero/)**

Switch between 3 relatable investor personas right in the top bar:
- **Tech Builder · Post-Sale FOMO Chaser ($268K)** — Strong product sense, tempted to chase NVDA back after trimming early
- **Reluctant Bagholder · Sunk-Cost Trap ($92K)** — Sitting on -68% losers hoping for breakeven
- **Cash Hoarder · Analysis Paralysis ($420K)** — 73% stuck in cash waiting for a crash that never hits the limit order

### 2. Run on your own machine (10 seconds · Node.js >= 18)

Zero dependencies. No `npm install` needed.

```bash
git clone https://github.com/jeffkk23/seat-zero.git
cd seat-zero

# Try demo mode locally (in-memory, touches no files)
node server.js --demo

# Start your own private cockpit (imports IBKR / Schwab / generic CSV in 1 click)
export SEAT_ZERO_DATA_DIR="$HOME/.seat-zero-private"
node server.js --port 8795
```

### 3. Connect Claude Code / Cursor / Codex ($0 extra API cost)

Add Seat Zero to your MCP config and drop [`skills/seat-zero/SKILL.md`](skills/seat-zero/SKILL.md) into your agent skills folder:

```json
{
  "mcpServers": {
    "seat-zero": {
      "command": "node",
      "args": ["/absolute/path/to/seat-zero/mcp-server.js"],
      "env": {
        "SEAT_ZERO_DATA_DIR": "/absolute/path/to/your-private-data"
      }
    }
  }
}
```

<details>
<summary><strong>See all 9 built-in assistant tools & optional local SEC scanner</strong></summary>

- `get_portfolio_summary` — Live multi-market valuation, cash dry-powder tiers, and committee win rate
- `get_advisors` — Your Seat #0 + 5 specialist prompts and dynamic authority matrix
- `get_fact_pack` — Live price, 52-week drawdown, 20/50/200-day moving averages, relative volume, and trend regime (US, HK `.HK`, CN `.SS/.SZ`, Crypto)
- `get_sec_fundamentals` — Official US SEC EDGAR annual Revenue, FCF, Stock-Based Compensation, Real FCF (`FCF − SBC`), and Cash
- `check_behavioral_guardrails` — Automatic 5-point check against your recent sales (30-day FOMO), deep-drawdown holdings, and sleep-test concentration
- `log_committee_decision` / `grade_committee_decision` — Save verdicts and grade them against real market moves
- `record_trade` / `add_knowhow` — Log trades with automatic backups and build your personal Know-How library

For local GPU / Mac Studio power users, an optional pure-Python SEC 10-K/20-F dual-model scanner is included in [`modules/sec-radar/`](modules/sec-radar/README.md).

</details>

---

## Under the hood

- **Zero required dependencies** — Runs on plain Node.js 18+ (`npm install xlsx` is optional if you prefer 6-sheet `.xlsx` over the built-in UTF-8 `.csv` export).
- **Safe by design** — Atomic timestamped backups before every write, strict multi-currency & cash-flow separation, local-only origin checks, and **20 automated tests** (`npm test`).
- **Strictly human-in-the-loop** — Seat Zero intentionally **never connects to live brokerage order-execution APIs**.

---

## Disclaimer

**Not Financial Advice.** Seat Zero is an open-source personal decision-governance and journaling tool licensed under MIT. All investment decisions and risks remain solely yours.
