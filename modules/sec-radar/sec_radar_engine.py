#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Seat Zero — SEC Anti-Hallucination Dual-Model Research Engine (v1.1.0, Optional CLI Module)
Zero third-party dependencies (Python 3.9+ stdlib only).

Four Hard Locks:
  1. Deterministic SEC EDGAR XBRL facts (Revenue, OCF, CapEx, FCF, SBC, Real FCF = FCF - SBC)
  2. Real SEC 10-K / 20-F primary filing excerpt extraction (Risk Factors / MD&A plain text)
  3. Dual-model draft -> adversarial bear audit (Ollama / LM Studio / OpenAI-compatible)
  4. Python exact-substring quote verification against the raw SEC filing text (not just JSON numbers)
"""
import argparse
import html
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timezone

LLM_BASE_URL = os.environ.get("LLM_BASE_URL", "http://127.0.0.1:11434/v1").rstrip("/")
LLM_API_KEY = os.environ.get("LLM_API_KEY", "")
LLM_MODEL_DRAFT = os.environ.get("LLM_MODEL_DRAFT", "qwen2.5:14b")
LLM_MODEL_JUDGE = os.environ.get("LLM_MODEL_JUDGE", "qwen2.5:32b")
SEC_USER_AGENT = os.environ.get("SEC_USER_AGENT", "").strip()


def get_sec_headers():
    ua = SEC_USER_AGENT
    if not ua:
        print(
            "[WARN] SEC_USER_AGENT is not set. SEC EDGAR requires a contact User-Agent "
            "(e.g. export SEC_USER_AGENT='MyApp/1.0 (you@yourdomain.com)').",
            file=sys.stderr,
        )
        ua = "SeatZeroOpenSource/1.1 (contact: seatzero-oss@users.noreply.github.com)"
    return {"User-Agent": ua}


def http_get_text(url: str, headers=None, timeout: int = 20):
    req = urllib.request.Request(url, headers=headers or get_sec_headers())
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def http_get_json(url: str, headers=None, timeout: int = 15):
    return json.loads(http_get_text(url, headers=headers, timeout=timeout))


def resolve_cik(ticker: str):
    data = http_get_json("https://www.sec.gov/files/company_tickers.json")
    t = ticker.upper().strip()
    for _, item in data.items():
        if str(item.get("ticker", "")).upper() == t:
            return str(item["cik_str"]).zfill(10), item.get("title", t)
    return None, t


def latest_annual_fact(us_gaap: dict, tags: list):
    best = None
    for tag in tags:
        units = us_gaap.get(tag, {}).get("units", {})
        for unit_name, entries in units.items():
            for e in entries:
                if e.get("form") not in ("10-K", "20-F"):
                    continue
                val = e.get("val")
                end = e.get("end", "")
                if val is None or not end:
                    continue
                if best is None or end > best["end"]:
                    best = {"tag": tag, "unit": unit_name, "val": val, "end": end, "fy": e.get("fy")}
    return best


def fetch_latest_annual_filing_excerpt(cik: str, max_chars: int = 12000):
    """Fetch plain-text excerpt from the latest 10-K / 20-F filing for real quote grounding."""
    try:
        sub = http_get_json(f"https://data.sec.gov/submissions/CIK{cik}.json")
        recent = sub.get("filings", {}).get("recent", {})
        forms = recent.get("form", [])
        accs = recent.get("accessionNumber", [])
        docs = recent.get("primaryDocument", [])
        dates = recent.get("filingDate", [])
        for form, acc, doc, fdate in zip(forms, accs, docs, dates):
            if form in ("10-K", "20-F") and acc and doc:
                acc_nodash = acc.replace("-", "")
                cik_int = str(int(cik))
                url = f"https://www.sec.gov/Archives/edgar/data/{cik_int}/{acc_nodash}/{doc}"
                raw_html = http_get_text(url, timeout=25)[:350000]
                text = re.sub(r"(?is)<(script|style).*?>.*?</\1>", " ", raw_html)
                text = html.unescape(re.sub(r"<[^>]+>", " ", text))
                text = re.sub(r"\s+", " ", text).strip()
                # Skip cover page boilerplate and locate Item 1A / Item 7 if present
                m = re.search(r"item\s+1a\.?\s+risk\s+factors", text, re.I)
                start = m.start() if m else min(3000, len(text))
                return {
                    "form": form,
                    "filing_date": fdate,
                    "source_url": url,
                    "excerpt": text[start : start + max_chars],
                }
    except Exception as exc:
        return {"error": str(exc), "excerpt": ""}
    return {"error": "NO_ANNUAL_FILING_FOUND", "excerpt": ""}


def fetch_sec_hard_financials(ticker: str):
    cik, title = resolve_cik(ticker)
    if not cik:
        return {"ticker": ticker.upper(), "status": "CIK_NOT_FOUND"}
    facts = http_get_json(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json")
    gaap = facts.get("facts", {}).get("us-gaap", {})

    rev = latest_annual_fact(gaap, ["RevenueFromContractWithCustomerExcludingAssessedTax", "Revenues", "SalesRevenueNet"])
    ocf = latest_annual_fact(gaap, ["NetCashProvidedByUsedInOperatingActivities"])
    capex = latest_annual_fact(gaap, ["PaymentsToAcquirePropertyPlantAndEquipment"])
    sbc = latest_annual_fact(gaap, ["ShareBasedCompensation", "AllocatedShareBasedCompensationExpense"])
    cash = latest_annual_fact(gaap, ["CashAndCashEquivalentsAtCarryingValue"])
    sti = latest_annual_fact(gaap, ["ShortTermInvestments", "MarketableSecuritiesCurrent"])

    fcf = None
    if ocf and capex and ocf["unit"] == capex["unit"]:
        fcf = ocf["val"] - abs(capex["val"])
    real_fcf = (fcf - abs(sbc["val"])) if (fcf is not None and sbc and sbc["unit"] == ocf["unit"]) else None
    total_cash = (cash["val"] if cash else 0) + (sti["val"] if sti else 0)

    return {
        "ticker": ticker.upper(),
        "title": title,
        "cik": cik,
        "fetched_at_utc": datetime.now(timezone.utc).isoformat(),
        "status": "OK",
        "currency_unit": rev["unit"] if rev else "USD",
        "revenue": rev,
        "operating_cash_flow": ocf,
        "capex": capex,
        "free_cash_flow": fcf,
        "stock_based_compensation": sbc,
        "real_fcf_ex_sbc": real_fcf,
        "cash_plus_short_term_investments": total_cash if (cash or sti) else None,
    }


def call_llm(model: str, system_prompt: str, user_prompt: str):
    payload = json.dumps({
        "model": model,
        "temperature": 0.2,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }).encode("utf-8")
    headers = {"Content-Type": "application/json"}
    if LLM_API_KEY:
        headers["Authorization"] = f"Bearer {LLM_API_KEY}"
    req = urllib.request.Request(f"{LLM_BASE_URL}/chat/completions", data=payload, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    content = data["choices"][0]["message"]["content"]
    m = re.search(r"\{[\s\S]*\}", content)
    return json.loads(m.group(0)) if m else {"raw": content}


def verify_quotes(quotes: list, filing_excerpt: str):
    """Hard Python substring check against actual 10-K/20-F prose (minimum 16 chars)."""
    norm_ev = re.sub(r"\s+", " ", filing_excerpt or "").lower()
    verified = 0
    for q in quotes or []:
        norm_q = re.sub(r"\s+", " ", str(q)).strip().lower()
        if len(norm_q) >= 16 and norm_q in norm_ev:
            verified += 1
    total = len(quotes or [])
    return {
        "verified": verified,
        "total": total,
        "ratio": round(verified / total, 3) if total else 0.0,
    }


def main():
    parser = argparse.ArgumentParser(description="Seat Zero SEC Anti-Hallucination Scanner (v1.1.0)")
    parser.add_argument("--ticker", required=True, help="US Ticker symbol, e.g. MSFT, NVDA")
    parser.add_argument("--facts-only", action="store_true", help="Only fetch deterministic SEC XBRL facts + filing metadata")
    args = parser.parse_args()

    hard_facts = fetch_sec_hard_financials(args.ticker)
    if hard_facts.get("status") != "OK":
        print(json.dumps(hard_facts, indent=2, ensure_ascii=False))
        return

    filing = fetch_latest_annual_filing_excerpt(hard_facts["cik"])
    if args.facts_only:
        print(json.dumps({
            "hard_facts": hard_facts,
            "filing": {k: v for k, v in filing.items() if k != "excerpt"},
            "excerpt_chars": len(filing.get("excerpt", "")),
        }, indent=2, ensure_ascii=False))
        return

    evidence_payload = json.dumps({"xbrl_facts": hard_facts, "filing_excerpt": filing.get("excerpt", "")}, ensure_ascii=False)
    draft = call_llm(
        LLM_MODEL_DRAFT,
        "You are a forensic financial analyst. Use ONLY the provided SEC XBRL facts and 10-K/20-F filing_excerpt. Output JSON with keys: bull_summary, bear_risks, verified_quotes (verbatim >=20-char substrings copied strictly from filing_excerpt).",
        evidence_payload,
    )
    audit = call_llm(
        LLM_MODEL_JUDGE,
        "You are an adversarial bear auditor. Check the draft against SEC facts and filing_excerpt, flag SBC dilution or exaggeration, and output JSON with keys: grade (S/A/B/REJECT), verdict, hallucinations_caught (int), verified_quotes (verbatim >=20-char substrings strictly from filing_excerpt).",
        json.dumps({"xbrl_facts": hard_facts, "filing_excerpt": filing.get("excerpt", ""), "draft": draft}, ensure_ascii=False),
    )
    quote_check = verify_quotes(audit.get("verified_quotes", []), filing.get("excerpt", ""))
    print(json.dumps({
        "hard_facts": hard_facts,
        "filing_source": filing.get("source_url"),
        "draft": draft,
        "audit": audit,
        "quote_grounding_check": quote_check,
    }, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
