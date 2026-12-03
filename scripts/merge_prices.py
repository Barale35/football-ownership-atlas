"""Merge a deal-price research file (prompt "Deal prices") into data/deals.json.

Usage: python3 scripts/merge_prices.py research/external/<file>.json [--apply]
Fills price, structure, debt, investment commitment and implied value of existing deals (matched by deal_id).
Never overwrites a price already in the database; a found date or stake replaces ours only when ours is vaguer.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from merge_history import clean

ROOT = os.path.join(os.path.dirname(__file__), "..")
P = os.path.join(ROOT, "data", "deals.json")
money = lambda m: m if m and m.get("amount") is not None else None

def main(path, apply, extra=None):
    src = json.loads(clean(open(path).read()))
    D = json.load(open(P)); by = {d["id"]: d for d in D}
    for r in src["deals"]:
        d = by.get(r["deal_id"])
        if not d: print("?? unknown", r["deal_id"]); continue
        ch = []
        po = money(r.get("price_original"))
        if po and not d.get("price_eur") and not money(d.get("price_original")):
            d["price_original"] = po; ch.append(f"price {po['amount']:,} {po['currency']}")
            if r.get("price_eur") is not None: d["price_eur"] = r["price_eur"]
        for k in ("investment_commitment", "debt_assumed", "implied_value_100pct"):
            if money(r.get(k)): d[k] = r[k]; ch.append(f"{k} {r[k]['amount']:,} {r[k]['currency']}")
        iv = money(r.get("implied_value_100pct"))
        if iv and iv["currency"] == "EUR": d["implied_value_eur"] = iv["amount"]
        if r.get("includes_debt") is not None: d["includes_debt"] = r["includes_debt"]
        if r.get("structure") and r["structure"] != "undisclosed": d["structure"] = r["structure"]
        if r.get("stake_pct") is not None and r["stake_pct"] != d.get("stake_pct"): ch.append(f"stake {d.get('stake_pct')}→{r['stake_pct']}"); d["stake_pct"] = r["stake_pct"]
        rd = r.get("date") or ""
        if len(rd) > len(str(d["date"])) and rd[:4] == str(d["date"])[:4]: d["date"] = rd
        elif rd and rd[:4] != str(d["date"])[:4]: ch.append(f"DATE CONFLICT ours {d['date']} research {rd}")
        d["sources"] = list(dict.fromkeys((r.get("sources") or []) + d.get("sources", [])))[:5]
        if r.get("confidence"): d["confidence"] = r["confidence"]
        if r.get("note"): d["note"] = {"en": r["note"], "it": d.get("note", {}).get("it", "")}
        print(f"{r['deal_id']}: " + ("; ".join(ch) or "no figures (undisclosed)"))
    if apply: json.dump(D, open(P, "w"), ensure_ascii=False, indent=1); print("applied")

if __name__ == "__main__":
    main(sys.argv[1], "--apply" in sys.argv)
