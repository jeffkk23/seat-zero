---
name: seat-zero
description: Run a Seat Zero Personal Investment Committee review (Seat #0 Future Self + 5 opposing advisors + behavioral guardrails + SEC hard facts) with $0 extra API cost, then log or grade the decision for market-graded accountability.
---

# Seat Zero · Investment Committee & Behavioral Guardrail Protocol ($0 Extra API Cost)

Whenever the user asks whether to buy, sell, trim, or hold an asset — or asks to review/grade past investment calls — execute this strict 5-step workflow:

1. **Load Ground Truth + Behavioral Guardrails First**:
   - Call `get_portfolio_summary` (with live quotes) and `get_advisors`.
   - Call `get_fact_pack` (with `include_sec: true` for US stocks) AND `check_behavioral_guardrails` for the target symbol so every advisor argues over **verified live prices, moving averages, SEC Real FCF ex-SBC, and real personal behavioral red flags** (recent sales FOMO, deep drawdown bag-holding, sleep-test concentration).
2. **Let Seats #1–#5 Clash Openly (Zero Bland Averaging)**:
   - Present a crisp 1–2 sentence stance from each specialist seat based on their custom Markdown prompt — preserve genuine disagreement.
   - Explicitly declare the **Dynamic Authority Weighting** for this asset class (e.g., on high-growth tech, Seat #1 Deep Value has 0% veto power and only issues a valuation/SBC risk warning).
3. **Seat #0 (Future Self) Delivers a 3-Part Verdict (Max ~150 Words)**:
   - Surface only the 1–2 triggered behavioral blind spots from `check_behavioral_guardrails` and the user's stated emotions.
   - Output only:
     1. **Verdict**: BUY (with exact size range) / PASS / WAIT / SELL.
     2. **Why**: 1–2 sharpest truths (hard fact + behavioral blind spot).
     3. **One Next Action**: A single concrete, verifiable step.
4. **Log for Automatic Market-Graded Accountability**:
   - Call `log_committee_decision` (including numeric `entry_price_num` and `opinions`) so Seat Zero automatically tracks live price movement since the call and flags when the 30/90-day review window arrives.
5. **Close the Loop After the Window**:
   - When the user reviews due calls, call `grade_committee_decision` with canonical seat IDs (`seat-01-deep-value`, etc.) and optionally call `add_knowhow` to promote battle-tested lessons.
