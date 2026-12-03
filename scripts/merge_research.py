"""Merge a fact-checked research file into data/*.json.

Usage: python3 scripts/merge_research.py research/checked/<scope>.json <league_id> [--replace-history]

Records without a "check" (research not yet fact-checked) are published flagged to_verify.
Checked records are published only when check.verdict is "confirmed" or "corrected".
"unconfirmed" and "rejected" records stay out of the site (they remain in research/ for follow-up).
With --replace-history, the club's existing ownership records are replaced by the checked ones
(used when re-verifying clubs already in the database).
"""
import json, os, re, sys, unicodedata

ROOT = os.path.join(os.path.dirname(__file__), "..")
D = lambda n: os.path.join(ROOT, "data", f"{n}.json")
load = lambda n: json.load(open(D(n)))
OK = {"confirmed", "corrected"}

LEGACY_TYPES = {"family": "entrepreneur", "individual": "entrepreneur", "us_sports_group": "sports_group", "mco_holding": "sports_group"}
VALID_TYPES = {"entrepreneur", "corporate", "private_equity", "sports_group", "state_linked", "members", "vehicle", "other"}
def norm_type(t):
    t = LEGACY_TYPES.get(t or "", t)
    return t if t in VALID_TYPES else "entrepreneur"

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:48]

def ok(x):
    # Records without any source are never published.
    if not x.get("sources"):
        return False
    # Not yet fact-checked: publish, flagged as to_verify. Checked: only confirmed / corrected.
    return "check" not in x or (x.get("check") or {}).get("verdict") in OK

def ver(x):
    return "verified" if "check" in x else "to_verify"

def grade(x):
    return (x.get("check") or {}).get("confidence") or x.get("confidence") or "C"

def main(path, league, replace):
    src = json.load(open(path))
    clubs, owners, stakes, stadiums, deals = (load(n) for n in ("clubs", "owners", "stakes", "stadiums", "deals"))
    club_ids = {c["id"] for c in clubs}
    short = lambda n: slug(re.split(r"[(,]", n)[0])
    by_name = {}
    for o in owners:
        by_name[slug(o["name"])] = o["id"]; by_name.setdefault(short(o["name"]), o["id"])
    owner_ids = {o["id"] for o in owners}
    checked_on = src.get("researched_on", "")
    stats = {"clubs": 0, "stakes": 0, "deals": 0, "stadiums": 0, "skipped": 0}

    def owner_id(r):
        name = r["owner_name"] if "owner_name" in r else r
        k = slug(name)
        if k in by_name: return by_name[k]
        if short(name) in by_name: return by_name[short(name)]
        oid = k if k not in owner_ids else f"{k}-2"
        if isinstance(r, dict):
            owners.append({"id": oid, "name": name, "type": norm_type(r.get("owner_type")),
                           "hq_country": r.get("hq_country") or r.get("ubo_country") or None, "ubo_country": r.get("ubo_country") or r.get("hq_country") or None,
                           "state_link": r.get("state_link"), "note": {"en": r.get("note") or "", "it": ""}})
        else:
            return None
        by_name[k] = oid; by_name.setdefault(short(name), oid); owner_ids.add(oid)
        return oid

    for c in src["clubs"]:
        cid = c["id"]
        if cid not in club_ids:
            if league is None: continue
            clubs.append({"id": cid, "name": c["name"], "league": league, "country": c["country"], "city": c.get("city", ""),
                          "stadium": None, "ownership_model": c.get("ownership_model", "private"),
                          "coverage": "full" if any(ok(r) for r in c.get("ownership", [])) else "pending"})
            club_ids.add(cid); stats["clubs"] += 1
        club = next(x for x in clubs if x["id"] == cid)
        st = c.get("stadium")
        if st and ok(st):
            sid = f"{cid}-stadium"
            stadiums[:] = [s for s in stadiums if s["id"] != sid]
            stadiums.append({"id": sid, "name": st["name"], "city": c.get("city", ""), "capacity": st.get("capacity"), "opened": st.get("opened"),
                             "club_owned": st.get("club_owned", "no"), "owner_type": st.get("owner_type", "other"),
                             "note": {"en": (st.get("check") or {}).get("note", ""), "it": ""}, "capacity_source": (st.get("sources") or [None])[0],
                             "verification": ver(st)})
            club["stadium"] = sid; stats["stadiums"] += 1
        rows = [r for r in c.get("ownership", []) if ok(r)]
        stats["skipped"] += len(c.get("ownership", [])) - len(rows)
        if rows and replace:
            stakes[:] = [s for s in stakes if not (s["target_type"] == "club" and s["target"] == cid)]
        for r in rows:
            oid = owner_id(r)
            sid = f"{cid}-{oid}-{r.get('start')}"
            stakes[:] = [s for s in stakes if s["id"] != sid]
            stakes.append({"id": sid, "owner": oid, "target_type": "club", "target": cid, "pct": r.get("pct"), "control": bool(r.get("control")),
                           "start": r.get("start"), "end": r.get("end"), "vehicle": r.get("vehicle"),
                           "sources": sorted(set((r.get("sources") or []) + ((r.get("check") or {}).get("checked_sources") or [])))[:4],
                           "confidence": grade(r), "verification": ver(r), "last_checked": checked_on})
            stats["stakes"] += 1
            # Control chain above the direct holder -> owner-to-owner stakes (indirect holdings).
            # Each layer holds the layer before it, unless it names its target in "of".
            prev = oid
            for layer in r.get("chain") or []:
                if not layer.get("owner_name") or not ok(layer): continue
                lid = owner_id(layer)
                tgt = owner_id(layer["of"]) if layer.get("of") else prev
                if lid == tgt: continue
                kid = f"{tgt}-{lid}"
                stakes[:] = [s for s in stakes if s["id"] != kid]
                stakes.append({"id": kid, "owner": lid, "target_type": "owner", "target": tgt, "pct": layer.get("pct_of_layer_below"),
                               "control": bool(layer.get("control")), "start": None, "end": None, "vehicle": None,
                               "sources": (layer.get("sources") or [])[:4], "confidence": grade(layer), "verification": ver(layer),
                               "last_checked": checked_on})
                stats["chain"] = stats.get("chain", 0) + 1
                prev = lid
        # Closed history entries -> closed controlling stakes (history rule: never edit, only close).
        for h in c.get("history", []):
            if not h.get("end") or not ok(h): continue
            hid = owner_id({"owner_name": h["owner_name"], "owner_type": h.get("owner_type"), "ubo_country": h.get("ubo_country") or None})
            sid = f"{cid}-{hid}-{h.get('start') or 'na'}"
            if any(s["id"] == sid or (s["target"] == cid and s["owner"] == hid) for s in stakes): continue
            stakes.append({"id": sid, "owner": hid, "target_type": "club", "target": cid, "pct": None, "control": True,
                           "start": h.get("start") or None, "end": h["end"], "vehicle": None, "sources": (h.get("sources") or [])[:4],
                           "confidence": grade(h), "verification": ver(h), "last_checked": checked_on})
            stats["history"] = stats.get("history", 0) + 1
        for i, d in enumerate(c.get("deals", [])):
            if not ok(d): stats["skipped"] += 1; continue
            did = f"{cid}-{d.get('date')}-{i}"
            buyer = owner_id(d["buyer"]) if d.get("buyer") else None
            deals[:] = [x for x in deals if x["id"] != did and not (x["club"] == cid and x["date"][:4] == str(d.get("date"))[:4] and buyer in x.get("buyer", []))]
            deals.append({"id": did, "date": d.get("date"), "club": cid, "buyer": [buyer] if buyer else [], "seller": [d["seller"]] if d.get("seller") else [],
                          "stake_pct": d.get("stake_pct"), "price_eur": d.get("price_eur"), "implied_value_eur": d.get("implied_value_eur"),
                          "price_original": d.get("price_original"), "includes_debt": d.get("includes_debt"), "structure": d.get("structure"),
                          "sources": sorted(set((d.get("sources") or []) + ((d.get("check") or {}).get("checked_sources") or [])))[:4],
                          "confidence": grade(d), "verification": ver(d), "note": {"en": d.get("note") or (d.get("check") or {}).get("note", ""), "it": ""}})
            stats["deals"] += 1

    for n, obj in (("clubs", clubs), ("owners", owners), ("stakes", stakes), ("stadiums", stadiums), ("deals", deals)):
        json.dump(obj, open(D(n), "w"), ensure_ascii=False, indent=1)
    print(path, stats)

if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    main(a[0], a[1] if len(a) > 1 and a[1] != "none" else None, "--replace-history" in sys.argv)
