<div align="center">

<img src="public/favicon.svg" width="56" height="56" alt="Seat Zero" />

# Seat Zero `v2.0`

**Stop asking one LLM "should I buy NVDA?" and getting a polite echo chamber.**<br />
**Run a 4-Stage Isolated Investment Swarm with an Adversarial Red Team, Anti-Paralysis Price Ladders, and Market-Graded Bayesian Advisor Scorecards.**

Local-first · Zero third-party dependencies · $0 extra API cost via 12-Tool MCP · Your private playbook never leaves your machine.

[English](README.md) · [简体中文](README.zh-CN.md) · [Changelog](CHANGELOG.md) · Sibling projects: [Agent Ledger](https://github.com/jeffkk23/agent-ledger) · [Agent Office](https://github.com/jeffkk23/agent-office)

[![Watch Live Red-Team Catch](https://img.shields.io/badge/Live_Demo-Watch_Red--Team_Catch-10b981?style=flat-square)](https://jeffkk23.github.io/seat-zero/?lang=en&page=swarm)
[![Version](https://img.shields.io/badge/Version-v2.0.0-0f172a?style=flat-square)](CHANGELOG.md)
[![CI](https://github.com/jeffkk23/seat-zero/actions/workflows/ci.yml/badge.svg)](https://github.com/jeffkk23/seat-zero/actions/workflows/ci.yml)
[![Zero Dependencies](https://img.shields.io/badge/Zero_Dependencies-Node.js_18%20%7C%2020%20%7C%2022-0b1220?style=flat-square)](#30-second-quick-start)
[![MCP 12 Tools](https://img.shields.io/badge/MCP_Server-12_Tools-1d4ed8?style=flat-square)](#connect-claude-code--cursor--codex-0-extra-api-cost)
[![License: MIT](https://img.shields.io/badge/License-MIT-334155?style=flat-square)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/seat-zero/?lang=en&page=swarm">
  <img src="assets/preview-swarm.png" alt="Seat Zero v2.0 — 4-Stage Investment Swarm & Red-Team Catch" width="100%" />
</a>

**[▶ Launch Live Demo: Watch Seat R Catch a P0 Hallucination →](https://jeffkk23.github.io/seat-zero/?lang=en&page=swarm)** &nbsp;·&nbsp; [Explore Full Portfolio Cockpit](https://jeffkk23.github.io/seat-zero/)

*No install. No API keys. Switch between 3 investor personas and inspect live swarm memos, red-team catches, price ladders, and Bayesian scorecards in your browser.*

</div>

---

## The Problem Every AI Investor Hits

> **Asking one LLM "should I buy NVDA?" gives you a polite echo chamber. Asking 5 roles in one chat window still shares the same blind spots, hallucinated multiples, and zero accountability.**

Most "multi-agent investing" repos fail in four predictable ways:

1. **Fake multi-agent theater**: One model role-plays 5 analysts in the same context window, so everyone anchors on the same framing and politely agrees.
2. **Confident financial hallucinations**: An agent cites a stale P/E or invents cash-flow math—and nobody challenges it before you size a position.
3. **Bearish red-team paralysis**: When you *do* add a skeptic, it yells "too expensive!" on every growth stock until you sit 75% in cash forever.
4. **Zero market accountability**: Agents drop hot takes and disappear into chat history. You never learn which advisor actually saves your skin 30–90 days later—or why a **75% win rate** on disciplined trades still leaves your account flat after two impulsive FOMO/tip bets.

---

## How Seat Zero v2.0 Solves It: The 4-Stage Isolated Swarm

Seat Zero is **not** a stock-picking bot and **never** touches brokerage execution APIs. It is a calm, local-first **decision governance engine** built on a strict 4-stage protocol:

```text
Phase 0 · Deterministic Ground Truth
  ├── Hard Market Fact-Pack (live quote, 20/50/200 SMA, RVOL, SEC EDGAR Real FCF ex-SBC)
  ├── 5-Point Behavioral Guardrails (30-day post-sale FOMO, -40% sunk-cost trap, sleep-test sizing)
  └── Dynamic Effective Weights (Asset-Desk Matrix × Bayesian Scorecard Multiplier)
            │
            ▼
Phase 1 · True Blind Isolation (Seats #1..#N in parallel)
  ├── Deep Value · Macro Cycle · Momentum Swing · Asymmetric Odds · Tech Compounder + Unlimited Custom Seats
  └── Advisors NEVER see each other's memos — zero echo chamber, genuine clash preserved
            │
            ▼
Phase 2 · Seat R Adversarial Red Team (Fact-Check + 1-Round Circuit Breaker)
  ├── Hunts P0 fabricated metrics / arithmetic contradictions / ignored HIGH behavioral flags
  ├── Surfaces P1 echo-chamber blind spots & asymmetric risks without blocking
  └── Hard cap: MAX_REVISION_ROUNDS = 1 (targeted P0 repair only — agents never burn tokens arguing forever)
            │
            ▼
Phase 3 · Seat #0 (Future Self) Verdict + Anti-Paralysis 4-Tier Price Ladder
  ├── Brutally concise 3-part call: BUY (with size) / WAIT / PASS / SELL + core truth + 1 next action
  └── Mandatory 4-Tier Price Ladder cures bearish paralysis:
      [1] Buy Zone  ·  [2] Catalyst Trigger  ·  [3] Hard Invalidation Stop  ·  [4] Cash Opportunity Cost
```

---

## What's New in v2.0

### 1. Market-Graded Bayesian Advisor Baseball Cards
Every advisor starts on a **5-session probation lock (`1.00x`)** so one lucky call never hijacks your committee. Once an advisor clears 5 real-market reviews (`T+30` / `T+90`), Seat Zero computes a live **Bayesian Performance Multiplier (`0.50x–1.50x`)** from directional accuracy, **Lifesaver Medals** (catching a trap before you buy), and **Fact Penalties** (P0 hallucinations caught by Seat R):

- 🏆 **Gold (`≥ 1.25x`)** — Earned higher voice weight on desks where they belong
- ✅ **Active (`0.85x–1.24x`)** — Solid, calibrated contributor
- ⚠️ **Yellow (`0.70x–0.84x`)** — Under watch; voice automatically trimmed
- 🔴 **Benched (`< 0.70x`)** — Slump detected; prompt audit recommended

And **0%-veto guardrails stay absolute**: even a `1.50x` Gold Deep Value seat stays locked at `0.0%` veto power on a High-Growth AI desk (risk warning only, never blocking compounders).

### 2. Unlimited `1..N` Custom Seats
Start with 5 battle-tested specialist archetypes + Seat #0 + Seat R, or recruit **Seat #6, #7, #8...** (e.g., *Semiconductor Supply Chain*, *Options Volatility*, *China Macro*, or your own mentor's playbook). Custom seats are saved cleanly in your local `SEAT_ZERO_DATA_DIR/advisors/custom/` folder, automatically normalized into the weight matrix, and protected from accidental Git leaks.

### 3. Post-Mortem Attribution: Exposing the "75% Win-Rate Paradox"
Tag every trade by its true origin (`Committee` / `Independent` / `Tip` / `FOMO Add`). Seat Zero's Post-Mortem engine separates your **disciplined committee edge** from your **impulsive side-bets**—making it impossible to ignore when a 75% win rate on committee trades is being wiped out by 2 impulsive FOMO or hot-tip trades.

---

## Why Upgrade? At a Glance

| Capability | Single Chat Prompt | Seat Zero `v1.1` | **Seat Zero `v2.0`** |
|---|---|---|---|
| **Isolation against echo chamber** | None (single shared context) | 2-Stage blind 5-seat memos | **4-Stage Isolated Swarm (`1..N` unlimited seats)** |
| **Hallucination & math defense** | None (polite agreement) | Manual user fact-check | **Seat R Adversarial Red Team + 1-round P0 cap** |
| **Curing bearish paralysis** | Generic "DCA carefully" | Text-only 3-part verdict | **Mandatory 4-Tier Anti-Paralysis Price Ladder** |
| **Advisor accountability** | Zero memory after chat ends | Static win-rate count | **Bayesian Baseball Cards (`0.50x–1.50x`, 5-session probation)** |
| **Behavioral leak diagnosis** | None | Pre-trade 5-point guardrails | **Guardrails + Post-Mortem "75% Win-Rate Paradox" Attribution** |
| **Coding Agent MCP loop** | Copy-paste prompts | 9 MCP tools | **12 MCP tools (`run_swarm_preflight` + scorecards + seat CRUD)** |

---

## Visual Tour

| Bayesian Advisor Scorecards & Live Multipliers | Market-Graded Debates & Price Ladders |
|---|---|
| ![Advisor Scorecards](assets/preview-scorecards.png) | ![Decisions & Grading](assets/preview-debates.png) |

<details open>
<summary><strong>Portfolio Overview, Dry-Powder Tiers & Post-Mortem Attribution</strong></summary>
<br />

![Portfolio Overview](assets/preview-overview.png)

</details>

---

## 30-Second Quick Start

### Option A: Zero-Install Interactive Demo (Browser)
- **[Watch Live Red-Team P0 Catch & Swarm Room →](https://jeffkk23.github.io/seat-zero/?lang=en&page=swarm)**
- **[Open Full Dashboard Overview →](https://jeffkk23.github.io/seat-zero/)**

Switch personas in the top bar: **Tech Builder · Post-Sale FOMO Chaser ($268K)**, **Reluctant Bagholder · Sunk-Cost Trap ($92K)**, or **Cash Hoarder · Analysis Paralysis ($420K)**.

### Option B: Run Locally in 10 Seconds (Node.js 18+ · Zero Dependencies)

No `npm install` required.

```bash
git clone https://github.com/jeffkk23/seat-zero.git
cd seat-zero

# 1) Try in-memory demo mode (touches zero files on disk)
npm run demo

# 2) Launch your private local cockpit (IBKR / Schwab / CSV 1-click import)
export SEAT_ZERO_DATA_DIR="$HOME/.seat-zero-private"
npm start
```

### Option C: Connect Claude Code / Cursor / Codex ($0 Extra API Cost)

Already paying for Claude Code, Cursor, Codex, or Antigravity? Connect Seat Zero's **12-Tool MCP server** and copy [`skills/seat-zero/SKILL.md`](skills/seat-zero/SKILL.md) into your skills folder. Your coding agent orchestrates the full 4-stage swarm using your existing subscription—**$0 extra API bills**.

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

> You can also connect local **Ollama / LM Studio** or any HTTPS OpenAI-compatible endpoint directly in the browser UI.

---

## Technical Deep Dive (Expandable)

<details>
<summary><strong>12 Built-In MCP Tools (JSON-RPC 2.0 over stdio)</strong></summary>

| # | Tool | Purpose |
|---|---|---|
| 1 | `get_portfolio_summary` | Live multi-market valuation, cash dry-powder tiers, risk ratio, post-mortem attribution, committee win rate & scorecards |
| 2 | `get_advisors` | Read Seat #0, Specialist Seats `#1..#N`, Seat R, base desk matrices & live Bayesian effective weights |
| 3 | `get_fact_pack` | Deterministic live price, 52W drawdown, 20/50/200 SMA, RVOL, trend regime, current holding & optional SEC XBRL |
| 4 | `get_sec_fundamentals` | Official US SEC EDGAR XBRL annual Revenue, OCF, CapEx, FCF, SBC dilution, Real FCF (`FCF − SBC`) & Cash |
| 5 | `check_behavioral_guardrails` | 5-point audit against actual trade history (30-day post-sale FOMO, -40% bagholder trap, sleep-test sizing, Know-How) |
| 6 | `run_swarm_preflight` | One-call Phase 0–3 swarm bundle (Fact-Pack + Guardrails + Advisors + Effective Weights + baseline Red Team & Price Ladder) |
| 7 | `log_committee_decision` | Persist completed 4-stage swarm verdict, `red_team` audit, 4-tier `price_ladder` & all `#1..#N` stances |
| 8 | `grade_committee_decision` | Grade historical calls (`right`/`wrong`/`neutral`) with per-seat `direction`, `lifesaver`, `fact_penalty` & refresh scorecards |
| 9 | `get_advisor_scorecards` | Compute Bayesian baseball cards (`n/5` probation, `0.50x–1.50x` multiplier, tier badge) & effective weights per desk |
| 10 | `manage_advisor_seat` | `list` / `upsert` / `reset` / `delete` custom seats (`#6`, `#7`...); built-in `#0–#5` and Seat R are deletion-protected |
| 11 | `record_trade` | Append-only multi-currency buy/sell/settle with `decision_source` attribution (`committee`/`independent`/`tip`/`fomo_add`) |
| 12 | `add_knowhow` | Save or promote battle-tested investing principles (`seed` → `validated` → `core` → `revised`) |

</details>

<details>
<summary><strong>HTTP API Route Reference (Localhost Server)</strong></summary>

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Runtime version (`2.0.0`), demo/private mode, data directory & optional `.xlsx` status |
| `GET` | `/api/dashboard` | Full portfolio KPIs, positions, cash tiers, committee history, post-mortem & scorecards (`?force=1` refreshes quotes) |
| `GET` | `/api/scorecards` | Bayesian advisor baseball cards, effective weight matrices & post-mortem attribution |
| `GET` | `/api/advisors` | All seats (`#0`, `#1..#N`, `R`), base weight matrices & live scorecards |
| `POST` | `/api/advisors` | Upsert custom advisor prompt / recruit new specialist (`#6`, `#7`...) |
| `POST` | `/api/advisors/reset` | Reset a customized built-in seat back to its clean template |
| `DELETE` / `POST` | `/api/advisors/:id` · `/api/advisors/delete` | Delete a custom recruited seat (built-in seats protected) |
| `GET` | `/api/fact-pack` | Deterministic market fact-pack (`?symbol=NVDA&sec=1`) |
| `GET` | `/api/sec-facts` | US SEC EDGAR XBRL audited annual fundamentals (`?symbol=NVDA`) |
| `GET` | `/api/guardrails` | 5-point behavioral finance pre-flight audit (`?symbol=NVDA&amount_usd=15000`) |
| `POST` | `/api/committee/run` | Execute 4-stage isolated swarm (live LLM or deterministic pre-flight) and optionally save |
| `POST` | `/api/committee` | Persist an externally orchestrated (e.g., MCP host agent) swarm decision |
| `POST` | `/api/committee/review` | Grade a historical decision (including `seat_grades`) and recalculate Bayesian scorecards |
| `POST` | `/api/trade` · `/api/cashflow` | Record multi-currency trades (with `decision_source`) or deposit/withdrawal cash flows |
| `POST` / `GET` | `/api/import/csv` · `/api/import/template` | One-click IBKR / Schwab / generic CSV import & template download |
| `POST` | `/api/position/rules` | Update desk tag, stop-loss, take-profit, review due date or `decision_source` |
| `POST` | `/api/knowhow` · `/api/knowhow/delete` | Manage personal Know-How principles |
| `GET` | `/api/presets` · `POST` `/api/preset/load` | List or switch interactive demo personas |
| `GET` | `/api/export` | Export UTF-8 CSV ledger bundle (or 6-sheet `.xlsx` when optional `xlsx` is installed) |

</details>

<details>
<summary><strong>Bayesian Multiplier Math & Exact Weight Normalization</strong></summary>

Each graded committee review scores participating advisors across three deterministic components:

- **Direction (`direction`)**: `-2` to `+2` (right call vs. wrong call severity)
- **Lifesaver Medal (`lifesaver`)**: `+1` when an advisor's warning prevents a verifiable trap
- **Fact Penalty (`fact_penalty`)**: `-1` when an advisor commits a P0 factual/hallucination error

For an advisor with `n` graded sessions and cumulative score `S = Σ(direction + lifesaver + fact_penalty)`:

1. **5-Session Probation Lock**: If `n < 5`, multiplier is strictly locked at `M = 1.00` (`tier = probation`), preventing small-sample noise from warping weights.
2. **Bayesian Shrinkage Multiplier (`n ≥ 5`, prior strength `PRIOR_N = 5`)**:
   ```text
   bayesian_avg = S / (n + 5)
   M = clamp(0.50, 1.50, round(1.00 + 0.35 × bayesian_avg, 2))
   ```
3. **Tier Mapping**:
   - `M ≥ 1.25` → 🏆 **Gold**
   - `0.85 ≤ M < 1.25` → ✅ **Active**
   - `0.70 ≤ M < 0.85` → ⚠️ **Yellow**
   - `M < 0.70` → 🔴 **Benched**
4. **Exact Desk Normalization (Largest Remainder Method)**:
   - For each specialist seat `i` on desk `d`: `raw_i = base_weight(d, i) × M_i`.
   - Any seat with `base_weight(d, i) = 0` remains strictly **`0.0%`** (veto-ban immunity).
   - Positive seats are normalized in `0.1%` increments via Largest Remainder so effective weights sum to **exactly `100.0%`** for any `1..N` roster size.

</details>

<details>
<summary><strong>SEC EDGAR XBRL Real FCF & Optional Local Dual-Model 10-K Scanner</strong></summary>

- **Built-in pure-Node SEC XBRL client** (`lib/quotes.js`): Queries official SEC EDGAR `companyfacts` JSON directly with zero dependencies, extracting multi-year **Revenue**, **Operating Cash Flow**, **CapEx**, **Free Cash Flow**, **Stock-Based Compensation (SBC)**, **Real FCF (`FCF − SBC`)**, and **Cash + Short-Term Investments**—so advisors cannot hide behind "adjusted non-GAAP FCF" while SBC quietly dilutes shareholders.
- **Optional Local SEC 10-K/20-F Scanner** ([`modules/sec-radar/`](modules/sec-radar/README.md)): Pure Python standard-library dual-model short-seller audit with verbatim substring quote verification against original SEC filings for local GPU / Mac Studio setups.

</details>

---

## Security, Privacy & Engineering Guarantees

- **Zero required dependencies** — Runs natively on Node.js `18`, `20`, and `22` (CI verified).
- **44 automated adversarial & regression tests (`npm test`)** — Covers multi-currency crypto/equity accounting, Bayesian probation & exact `100.0%` normalization, 4-stage swarm & `MAX_REVISION_ROUNDS = 1` circuit breaker, `1..N` custom seat path-traversal guards, Post-Mortem paradox attribution, 12-tool MCP JSON-RPC compliance, concurrent write serialization, CSRF/SSRF blocking, and zero-leakage privacy checks.
- **Hard local-first isolation** — Atomic timestamped backups before every write; custom prompts live strictly inside `SEAT_ZERO_DATA_DIR/advisors/custom/` and never enter Git.
- **Strictly human-in-the-loop** — Seat Zero intentionally **never connects to live brokerage order-execution APIs**.

---

## Disclaimer

**Not Financial Advice.** Seat Zero is an open-source personal decision-governance and journaling tool licensed under [MIT](LICENSE). All investment decisions and risks remain solely yours.
