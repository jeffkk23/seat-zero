# Seat Zero · SEC Anti-Hallucination Dual-Model Scanner (Optional CLI)

Zero third-party dependencies (Python 3.9+ stdlib only). Designed for local LLM power users (Ollama / LM Studio / Mac Studio).

> **Note**: For instant SEC XBRL hard financials (Revenue, OCF, CapEx, SBC, Real FCF ex-SBC) inside the main app and MCP server without running Python, use `GET /api/sec-facts?symbol=MSFT` or the `get_sec_fundamentals` MCP tool directly.

## Four Hard Locks

1. **Deterministic SEC EDGAR XBRL**: Pulls audited 10-K / 20-F facts and computes `Real FCF = FCF - SBC` in Python.
2. **Real 10-K / 20-F Primary Filing Excerpt**: Fetches the latest annual filing plain-text excerpt (Risk Factors / MD&A) directly from `data.sec.gov/submissions/`.
3. **Dual-Model Adversarial Bear Audit**: Draft model summarizes evidence; independent Bear Judge model audits for SBC dilution and exaggeration.
4. **Python Exact-Substring Grounding**: Rejects any quote not literally present (≥16 chars) inside the raw 10-K/20-F filing text.

## Usage

```bash
# SEC EDGAR requires a contact User-Agent header
export SEC_USER_AGENT="MyResearchApp/1.0 (you@yourdomain.com)"

# Deterministic SEC XBRL facts + filing metadata only (no LLM required)
python3 sec_radar_engine.py --ticker MSFT --facts-only

# Full dual-model local audit via Ollama / LM Studio
export LLM_BASE_URL="http://127.0.0.1:11434/v1"
export LLM_MODEL_DRAFT="qwen2.5:14b"
export LLM_MODEL_JUDGE="qwen2.5:32b"
python3 sec_radar_engine.py --ticker NVDA
```
