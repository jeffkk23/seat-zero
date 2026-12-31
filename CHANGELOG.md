# Changelog

All notable changes to **Seat Zero** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] - 2026-12-31

### Added
- **4-Stage Isolated Investment Swarm Engine (`lib/committee_engine.js`)**:
  - **Phase 0**: Deterministic ground truth combining live market Fact-Pack, 5-point Behavioral Guardrails, and Bayesian-adjusted Dynamic Effective Weights.
  - **Phase 1**: True blind-isolated parallel specialist memos across `1..N` opposing advisors (zero cross-contamination / echo chamber).
  - **Phase 2 (`Seat R · Adversarial Red Team`, `data/advisors/seat-r-red-team.md`)**: Independent non-voting fact auditor that hunts `P0` financial/valuation hallucinations and `P1` groupthink blind spots, enforcing a hard **`MAX_REVISION_ROUNDS = 1`** circuit breaker so agents never loop endlessly burning tokens.
  - **Phase 3 (`Seat #0 · Future Self`)**: Concise 3-part verdict paired with a mandatory **Anti-Paralysis 4-Tier Price Ladder** (`buy_zone`, `catalyst_trigger`, `invalidation_stop`, `cash_opportunity_cost`) to cure bearish red-team paralysis.
- **Market-Graded Bayesian Advisor Baseball Cards (`lib/scorecard.js`)**:
  - 5-session probation lock (`1.00x`) prevents small-sample noise from distorting weights.
  - Bayesian shrinkage multiplier (`0.50x–1.50x`, `PRIOR_N = 5`) computed from per-seat `direction` (`-2..+2`), `lifesaver` medals (`+1`), and `fact_penalty` (`-1`).
  - Automatic tier badges: 🏆 Gold (`≥ 1.25x`), ✅ Active (`0.85x–1.24x`), ⚠️ Yellow (`0.70x–0.84x`), 🔴 Benched (`< 0.70x`), plus Largest Remainder normalization guaranteeing effective weights sum to **exactly `100.0%`** while keeping `0%`-veto seats strictly locked at `0.0%`.
- **Unlimited `1..N` Custom Specialist Seats**:
  - Recruit, edit, reset, or delete custom seats (`#6`, `#7`, `#8`...) via UI, HTTP API (`/api/advisors`, `/api/advisors/delete`, `DELETE /api/advisors/:id`), or MCP (`manage_advisor_seat`).
  - Built-in seats (`#0–#5` and `Seat R`) are protected against deletion and can always be cleanly reset.
- **Post-Mortem Decision-Source Attribution (`lib/accounting.js`)**:
  - Tag positions and trades by origin (`committee`, `independent`, `tip`, `fomo_add`) to expose the retail **"75% Win-Rate Paradox"** (disciplined committee edge eroded by impulsive FOMO/tip bets).
- **12-Tool MCP Server (`mcp-server.js` v2.0.0) & Upgraded Agent Skill (`skills/seat-zero/SKILL.md`)**:
  - Added 3 new closed-loop tools: `run_swarm_preflight`, `get_advisor_scorecards`, and `manage_advisor_seat`.
  - Upgraded `log_committee_decision`, `grade_committee_decision`, `record_trade`, `get_advisors`, and `get_portfolio_summary` to persist and return `red_team`, `price_ladder`, `seat_grades`, `scorecards`, and `postMortem`.
- **v2.0 Interactive Web UI & Static Live Demo (`public/`, `docs/index.html`)**:
  - Dedicated **Swarm War Room** view with live Red-Team `P0` catch showcase (`?page=swarm`), **Advisor Scorecards** baseball-card gallery, **Price Ladder** display, and **Post-Mortem** attribution panel in full English & Simplified Chinese.

### Security
- Hardened custom advisor ID validation (`assertSafeAdvisorId`) against path traversal, null bytes, and reserved filename collisions.
- Enforced built-in seat deletion protection (`seat-00` through `seat-05` and `seat-r-red-team` cannot be removed).
- Preserved strict local-origin CSRF checks, SSRF blocking on private/metadata LLM endpoints, atomic timestamped backups before every state mutation, and zero-leakage isolation for `SEAT_ZERO_DATA_DIR/advisors/custom/`.

### Testing
- Expanded automated adversarial & regression suite (`npm test` / `tests/test_core.js`) to **44/44 passing tests** across Node.js `18`, `20`, and `22` CI matrices—covering all 20 v1.1 core regressions plus 24 new v2.0 tests for Bayesian probation/clamping/normalization, 4-stage swarm & `MAX_REVISION_ROUNDS = 1` hard cap, `1..N` seat CRUD & traversal blocking, Post-Mortem paradox math, HTTP API v2.0, 12-tool MCP JSON-RPC loop, schema parity, and privacy zero-leakage.

---

## [1.1.0] - 2026-12-29

### Added
- **True Two-Stage Isolated Committee**: Blind parallel memos from Seats #1–#5 followed by Seat #0 Future Self synthesis with asset-class Dynamic Authority Weighting (`safety`, `growth`, `momentum`, `bagholder`).
- **9-Tool Zero-Dependency MCP Server**: Native JSON-RPC 2.0 stdio integration for Claude Code, Cursor, Codex, and Antigravity (`$0` extra API cost).
- **Pure-Node SEC EDGAR XBRL Client**: Direct annual Revenue, OCF, CapEx, FCF, SBC dilution, and Real FCF (`FCF − SBC`) retrieval alongside global multi-market quotes (US, HK `.HK`, CN `.SS/.SZ`, Crypto).
- **5-Point Deterministic Behavioral Guardrails**: Pre-trade detection for 30-day post-sale FOMO, `-40%` sunk-cost bag-holding, and sleep-test concentration limits.
- **Market-Graded Accountability**: Live price delta tracking since decision date, 30/90-day `REVIEW DUE` badges, and canonical `seat_id` win-rate leaderboards.
- **1-Click CSV Import & Local-First Privacy**: IBKR / Schwab / generic CSV importer, 3 interactive bilingual demo personas, optional pure-Python SEC 10-K dual-model scanner (`modules/sec-radar/`), and 20 automated regression tests.
