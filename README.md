# Football Ownership Atlas

Who controls football clubs, where the capital comes from and how it moves. Bilingual (EN/IT).

## Data model (`data/`)
The JSON files are the source of truth. The site is rebuilt from them on every commit.

| File | What it holds |
|---|---|
| `clubs.json` | Club, league, country, stadium, ownership model, coverage (`full` / `base`) |
| `owners.json` | Investors: type, HQ country, **ultimate beneficial owner country**, state link, notes EN/IT |
| `stakes.json` | Every holding, current and past: owner → club (or owner → owner, for chains), %, control, `start`, `end`, vehicle, sources, confidence (A/B/C), verification |
| `deals.json` | Transactions: date, buyer, seller, stake, price, implied value, sources |
| `stadiums.json` | Name, capacity, year opened, owned by the club (yes / no / partial / owner's group) |
| `financials.json` | Empty until v1; one row per club per season (schema in `financials.schema.json`) |

**History rule**: a change of ownership never edits an old record. Close the old holding (set `end`) and add a new one with `start`. Add a `deals.json` entry when the price is known.

## Confidence
A = official document · B = reputable press/reference · C = estimate or single source · `to_verify` = shown with a `?` until checked.

## Develop
```
npm install
npm run dev
npm run build   # static site in dist/
```
`scripts/build_seed.py` generated the first seed (2 Dec 2026) and must not be re-run: the JSON in `data/` is now the source of truth. New leagues and corrections arrive through the two-agent workflow in `agents/` (researcher → fact-checker → `scripts/merge_research.py`, which publishes only confirmed or corrected records).
