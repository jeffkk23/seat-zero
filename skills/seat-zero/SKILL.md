---
name: seat-zero
version: 2.0.0
description: Run Seat Zero v2.0's 4-Stage Isolated Investment Swarm (Phase 0 Fact-Pack + Phase 1 Blind 1..N Specialists + Phase 2 Seat R Red Team with 1-round P0 circuit breaker + Phase 3 Seat #0 Verdict & 4-Tier Price Ladder) via 12 MCP tools at $0 extra API cost, then grade calls to evolve Bayesian Advisor Scorecards.
---

# Seat Zero v2.0 · 4-Stage Isolated Investment Swarm Protocol ($0 Extra API Cost)

Whenever the user asks whether to **buy, sell, trim, hold, or audit** an asset — or asks to **review/grade past calls**, **inspect advisor scorecards**, or **recruit/edit advisor seats** — execute this strict **4-Stage Swarm Workflow** using Seat Zero's **12 built-in MCP tools**.

---

## 12-Tool MCP Reference

| Category | Tools |
|---|---|
| **Pre-Flight & Ground Truth** | `run_swarm_preflight`, `get_portfolio_summary`, `get_advisors`, `get_fact_pack`, `get_sec_fundamentals`, `check_behavioral_guardrails` |
| **Decision & Grading Loop** | `log_committee_decision`, `grade_committee_decision`, `get_advisor_scorecards` |
| **Ledger, Roster & Memory** | `record_trade`, `manage_advisor_seat`, `add_knowhow` |

---

## Mandatory 4-Stage Swarm Workflow (New Decision / Audit)

### Phase 0 · Deterministic Ground Truth & Dynamic Weights
1. Call **`run_swarm_preflight`** with `symbol`, `topic`, `background`, `desk_type` (`safety` | `growth` | `momentum` | `bagholder`), `proposed_amount_usd` (if buying), `live: true`, and `include_sec: true` (for US equities).
   - Optionally call `get_portfolio_summary` or `get_sec_fundamentals` if you need extra portfolio context or multi-year Real FCF (`FCF − SBC`) history.
2. Inspect the returned:
   - `fact_pack` (live price, 20/50/200 SMA, 52W drawdown, RVOL, SEC Real FCF ex-SBC),
   - `guardrails` (30-day post-sale FOMO, `-40%` bagholder sunk-cost trap, sleep-test sizing alerts),
   - `advisors` (Seat #0 + all Specialist Seats `#1..#N` including any custom seats + **Seat R Red Team**), and
   - `effective_weights` (Base Desk Matrix × live **Bayesian Scorecard Multiplier**, normalized to `100.0%`, preserving `0.0%` veto bans).

> **Hard Grounding Rule**: Never fabricate live prices, valuation multiples, or SEC numbers. If a metric is missing from `fact_pack`, explicitly mark it as unverified.

---

### Phase 1 · True Blind Isolation (Specialist Seats `#1..#N`)
1. Run all active specialist seats (`#1..#N`, excluding Seat #0 and Seat R) **in isolation**:
   - **Preferred (True Physical Isolation)**: If your host runtime supports parallel subagents (e.g., Claude Code Task / Codex / Antigravity subagents), spawn one isolated subagent per specialist seat so **no advisor ever sees another advisor's memo**.
   - **Fallback (Single-Runtime Blind Emulation)**: If subagents are unavailable, evaluate each seat strictly against Phase 0 `fact_pack` + its own Markdown prompt only, explicitly preserving sharp disagreement and never averaging into bland consensus.
2. Keep each specialist memo crisp: `stance` (`buy` | `no_buy` | `sell` | `neutral`), 1–2 sentence core argument grounded in `fact_pack`, and key thesis risk.

---

### Phase 2 · Seat R Adversarial Red Team + Hard 1-Round Circuit Breaker
1. Feed **all Phase 1 specialist memos + Phase 0 `fact_pack` + `guardrails`** to **Seat R (`seat-r-red-team`)** (ideally in an isolated subagent or cross-model review).
2. Seat R **does NOT vote buy/sell**. It outputs structured JSON (`verdict`: `"PASS"` | `"WARN_P1"` | `"FLAG_P0"`, `has_p0`, `summary`, `findings[]`):
   - **P0 (Critical Fact/Math Error or Ignored HIGH Guardrail)**: Triggers **at most 1 targeted revision round (`MAX_REVISION_ROUNDS = 1`)** ONLY for the flagged `target_seats`, supplying each seat's `correction_prompt`.
   - **P1 (Echo Chamber / Asymmetric Risk Blind Spot)**: Passed straight to Seat #0 without blocking.
   - **P2 (Minor Precision Note)**: Logged cleanly without blocking.
3. **Circuit Breaker Law**: **NEVER exceed 1 revision round.** After a single targeted P0 correction (or immediately when `has_p0 === false`), proceed directly to Phase 3.

---

### Phase 3 · Seat #0 (Future Self) Verdict + Mandatory 4-Tier Price Ladder
Synthesize the final memos, Seat R audit, `effective_weights`, and triggered behavioral blind spots as **Seat #0**:
1. **3-Part Executive Verdict (Max ~150 words)**:
   - **Action**: `BUY (exact size range)` / `WAIT` / `PASS` / `SELL`
   - **Why**: 1–2 sharpest truths (hard fact + behavioral blind spot; explicitly note which seat has `0%` veto power on this desk)
   - **One Next Action**: Single concrete, verifiable step
2. **Mandatory Anti-Paralysis 4-Tier Price Ladder** (prevents red-team bearish paralysis):
   - `buy_zone`: Exact pullback/valuation zone & starter size (or why none exists)
   - `catalyst_trigger`: Fundamental/technical inflection required to scale or re-enter
   - `invalidation_stop`: Hard price or KPI break triggering the Empty-Hand Test within 24h
   - `cash_opportunity_cost`: Explicit yield/optionality value of holding dry powder in T-bills/MMF

---

### Phase 4 · Persist for Automatic Market-Graded Accountability
Call **`log_committee_decision`** with:
- `symbol`, `topic`, `background`, `desk`, `debate_mode: "swarm_4stage_mcp"`, `rounds_executed` (`1` or `2`),
- `price_at_decision`, numeric `entry_price_num`, `entry_currency`,
- `decision_type`, `action`, `verdict`, `commander_reason`,
- `red_team` (full Seat R JSON audit object),
- `price_ladder` (`{ buy_zone, catalyst_trigger, invalidation_stop, cash_opportunity_cost }`), and
- `opinions` (canonical `seat_id`, `seat_no`, `role`, `stance`, `short`, `revised`).

When the user actually executes a trade, call **`record_trade`** and **always set `decision_source`** (`committee` | `independent` | `tip` | `fomo_add`) so Seat Zero's Post-Mortem engine tracks whether disciplined trades are being undermined by impulsive side-bets.

---

## Closing the Loop: Grading & Bayesian Baseball Scorecards (`T+30` / `T+90`)

When reviewing due sessions (or when the user asks "how did my advisors do?"):
1. Fetch current market reality via `get_portfolio_summary` / `get_fact_pack`.
2. Call **`grade_committee_decision`** with:
   - `id`, `status` (`right` | `wrong` | `neutral`), `price_after`, `note`, `best_seats` (canonical IDs), and
   - `seat_grades`: per-seat map `{ [seat_id]: { direction: -2..2, lifesaver: 0|1, fact_penalty: 0|-1 } }`.
     - Award `lifesaver: 1` when an advisor's warning concretely prevented a bad loss.
     - Apply `fact_penalty: -1` when an advisor committed a confirmed P0 hallucination.
3. Call **`get_advisor_scorecards`** to inspect updated probation progress (`n/5` locked at `1.00x`), Bayesian multipliers (`0.50x–1.50x`: 🏆 Gold / ✅ Active / ⚠️ Yellow / 🔴 Benched), and refreshed effective desk weights.
4. Optionally call **`add_knowhow`** to promote battle-tested lessons, or **`manage_advisor_seat`** (`list` / `upsert` / `reset` / `delete`) to tune underperforming prompts or recruit custom `#6+` specialist seats.
