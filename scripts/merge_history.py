"""Merge an ownership-history research file (prompt "Ownership history since 2000") into data/*.json.

Usage: python3 scripts/merge_history.py research/external/<file>.json [--apply]
Without --apply it only prints the plan.

Rules
- Open entry (end = null) = current controller: never replaced; only its missing start is filled
  ("pre-2000" -> pre2000 flag). A different name is reported for manual review.
- Closed entry: if the club already has a closed control stake ending the same year, only its
  missing start is filled; otherwise a new closed control stake is created, unless it overlaps an
  existing control period by more than a year (reported, skipped).
- Deals are added only when the club has no deal in the same year.
"""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
from merge_research import norm_type

ROOT = os.path.join(os.path.dirname(__file__), "..")
P = lambda n: os.path.join(ROOT, "data", f"{n}.json")

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:48]

def yr(d, pre=False):
    if not d: return None
    if d == "pre-2000": return 1999
    m = re.match(r"\d{4}", str(d))
    return int(m.group()) if m else None

GENERIC = {"group", "grupo", "groupe", "holding", "holdings", "family", "familia", "famille", "sports", "sport", "football", "futbol",
           "club", "clube", "capital", "investments", "invest", "partners", "limited", "stichting", "founding", "shareholders", "local",
           "international", "entertainment", "company", "consortium", "owners", "members", "socios", "dispersed"}
def tokens(n):
    return {w for w in slug(n).split("-") if len(w) >= 5 and w not in GENERIC}

def clean(t):
    t = t[:t.rindex("}") + 1]
    return re.sub(r'\[(https?://[^\]]+)\]\((https?://[^)]+)\)([^",\]]*)', lambda m: m.group(2) + m.group(3), t)

def main(path, apply):
    src = json.loads(clean(open(path).read()))
    O, S, D = (json.load(open(P(n))) for n in ("owners", "stakes", "deals"))
    ob = {o["id"]: o for o in O}
    by = {}
    for o in O:
        by.setdefault(slug(o["name"]), o["id"]); by.setdefault(slug(re.split(r"[(,/]", o["name"])[0]), o["id"])
    when = src.get("researched_on", "")
    log = []

    def owner_for(h):
        n = h["owner_name"]
        for k in (slug(n), slug(re.split(r"[(,/]", n)[0])):
            if k in by: return by[k]
        oid = slug(re.split(r"[(;]", n)[0]) or slug(n)
        while oid in ob: oid += "-2"
        t = norm_type(h.get("owner_type"))
        if re.search(r"administrat|widely held|dispersed|no controlling|board-led|estate of|settlement trust", n, re.I): t = "other"
        o = {"id": oid, "name": n, "type": t, "hq_country": h.get("ubo_country") or None, "ubo_country": h.get("ubo_country") or None, "state_link": None, "note": {"en": "", "it": ""}}
        O.append(o); ob[oid] = o; by[slug(n)] = oid
        return oid

    for c in src["clubs"]:
        cid = c["id"]
        ctl = lambda: [s for s in S if s["target"] == cid and s["target_type"] == "club" and s["control"]]
        for h in c.get("history", []):
            if not h.get("sources") or re.match(r"(previous|post-|not established|current owners|unknown)", h["owner_name"], re.I): continue
            pre = h.get("start") == "pre-2000"
            start = None if pre else (h.get("start") if yr(h.get("start")) else None)
            if not h.get("end"):
                cur = [s for s in ctl() if not s["end"]]
                if not cur: log.append(f"{cid}: no current controller, research says {h['owner_name']}  -> review"); continue
                s = cur[0]
                same_owner = slug(re.split(r"[(,/]", h["owner_name"])[0])[:8] in slug(ob[s["owner"]]["name"]) or bool(tokens(h["owner_name"]) & tokens(ob[s["owner"]]["name"]))
                if same_owner and not s["start"] and not s.get("pre2000"):
                    if pre: s["pre2000"] = True
                    elif start: s["start"] = start
                    if pre or start: log.append(f"{cid}: current {ob[s['owner']]['name'][:35]} start := {h['start']}")
                if not same_owner:
                    # Research is out of date: its "current" owner was replaced by ours. Keep it as a closed period
                    # ending when our controller took over, if that leaves no overlap.
                    cy, ry = yr(s["start"]), yr(h.get("start"))
                    if cy and (ry is None or ry < cy) and not any(x is not s and x["end"] and yr(x["end"]) and yr(x["end"]) > (ry or cy) for x in ctl()):
                        h = dict(h, end=s["start"])
                    else:
                        log.append(f"{cid}: CHECK current is '{ob[s['owner']]['name'][:40]}', research says '{h['owner_name'][:50]}'")
                        continue
                else:
                    continue
            if not h.get("end"):
                continue
            ey, sy = yr(h["end"]), yr(h.get("start"))
            same = [s for s in ctl() if s["end"] and yr(s["end"]) == ey]
            if same:
                s = same[0]
                if not s["start"] and not s.get("pre2000") and (pre or start):
                    if pre: s["pre2000"] = True
                    else: s["start"] = start
                    log.append(f"{cid}: past {ob[s['owner']]['name'][:35]} start := {h['start']}")
                continue
            lo = sy if sy is not None else ey
            clash = [s for s in ctl() if (yr(s["start"]) or (1999 if s.get("pre2000") else None)) is not None
                     and min(ey, yr(s["end"]) or 2027) - max(lo, yr(s["start"]) or 1999) > 1]
            if clash:
                log.append(f"{cid}: SKIP {h['owner_name'][:40]} {h.get('start')}-{h['end']} overlaps {ob[clash[0]['owner']]['name'][:30]}"); continue
            oid = owner_for(h)
            st = {"id": f"{cid}-{oid}-{start or 'pre2000'}", "owner": oid, "target_type": "club", "target": cid, "pct": h.get("pct"), "control": True,
                  "start": start, "end": h["end"], "vehicle": None, "sources": h["sources"][:4], "confidence": h.get("confidence") or "C",
                  "verification": "to_verify", "last_checked": when}
            if pre: st["pre2000"] = True
            S.append(st); log.append(f"{cid}: + {h['owner_name'][:45]} {h.get('start')} -> {h['end']}")
        for i, d in enumerate(c.get("deals", [])):
            if not d.get("date") or not d.get("sources") or re.search(r"collaps|not a change of control|fell through", d.get("note") or "", re.I): continue
            if any(x["club"] == cid and str(x["date"])[:4] == str(d["date"])[:4] for x in D): continue
            if (d.get("confidence") or "C") == "C":  # single weak source: keep the deal, drop the figure
                d["price_eur"] = None; d["price_original"] = {"amount": None, "currency": None}
            buyer = by.get(slug(d["buyer"])) or by.get(slug(re.split(r"[(,/]", d["buyer"])[0])) if d.get("buyer") else None
            D.append({"id": f"{cid}-{d['date']}-h{i}", "date": d["date"], "club": cid, "buyer": [buyer] if buyer else [], "seller": [d["seller"]] if d.get("seller") else [],
                      "stake_pct": d.get("stake_pct"), "price_eur": d.get("price_eur"), "implied_value_eur": None, "price_original": d.get("price_original"),
                      "includes_debt": d.get("includes_debt"), "structure": None, "sources": d["sources"][:4], "confidence": d.get("confidence") or "C",
                      "verification": "to_verify", "note": {"en": d.get("note") or "", "it": ""}})
            log.append(f"{cid}: deal {d['date']} {d.get('buyer','')[:30]} {(d.get('price_original') or {}).get('amount')} {(d.get('price_original') or {}).get('currency')}")
    print("\n".join(log))
    if apply:
        for n, x in (("owners", O), ("stakes", S), ("deals", D)): json.dump(x, open(P(n), "w"), ensure_ascii=False, indent=1)
        print("applied")

if __name__ == "__main__":
    main(sys.argv[1], "--apply" in sys.argv)
