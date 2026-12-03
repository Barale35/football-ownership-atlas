import clubsJson from '@data/clubs.json'
import ownersJson from '@data/owners.json'
import stakesJson from '@data/stakes.json'
import stadiumsJson from '@data/stadiums.json'
import leaguesJson from '@data/leagues.json'
import dealsJson from '@data/deals.json'
import fxJson from '@data/fx_rates.json'

export type L10n = { en: string; it: string }
export type Club = { id: string; name: string; league: string; country: string; city: string; stadium: string | null; ownership_model: string; coverage: 'full' | 'base' }
export type Owner = { id: string; name: string; type: string; hq_country: string; ubo_country: string; state_link: string | null; note: L10n; us_franchise?: boolean }
export type Stake = { id: string; owner: string; target_type: 'club' | 'owner'; target: string; pct: number | null; control: boolean; start: string | null; end: string | null; vehicle: string | null; sources: string[]; confidence: 'A' | 'B' | 'C'; verification: 'verified' | 'to_verify'; last_checked: string; pre2000?: boolean; lead?: boolean }
export type Stadium = { id: string; name: string; city: string; capacity: number; opened: number; club_owned: string; owner_type: string; note: L10n; verification: string }
export type League = { id: string; name: string; country: string | null; tier: number | null; coverage: string }
export type Deal = { id: string; date: string; club: string; buyer: string[]; seller: string[]; stake_pct: number | null; price_eur: number | null; implied_value_eur: number | null; structure: string | null; sources: string[]; confidence: string; note: L10n }

export const clubs = clubsJson as Club[]
export const owners = ownersJson as Owner[]
export const stakes = stakesJson as Stake[]
export const stadiums = stadiumsJson as Stadium[]
export const leagues = leaguesJson as League[]
export const deals = dealsJson as Deal[]

const byId = <T extends { id: string }>(xs: T[]) => Object.fromEntries(xs.map((x) => [x.id, x])) as Record<string, T>
export const clubById = byId(clubs)
export const ownerById = byId(owners)
export const stadiumById = byId(stadiums)
export const leagueById = byId(leagues)

/** Home nations count as the UK when comparing capital origin. */
export const nation = (c: string) => (['ENG', 'WAL', 'SCO', 'NIR'].includes(c) ? 'GBR' : c)

export const isCurrent = (s: Stake) => !s.end
/** Stake that defines who a club 'belongs to' over time: control, or the largest shareholder where nobody controls. */
export const isReference = (s: Stake) => s.control || !!s.lead
/** Start year; control that began before 2000 with no exact date counts as 1999. */
export const startYear = (s: Stake) => (s.start ? Number(s.start.slice(0, 4)) : s.pre2000 ? 1999 : null)
export const stakesOf = (type: 'club' | 'owner', id: string) => stakes.filter((s) => s.target_type === type && s.target === id)
export const currentStakes = (type: 'club' | 'owner', id: string) => stakesOf(type, id).filter(isCurrent)
/** Controlling stake; where nobody controls, the largest shareholder (lead) is the reference owner. */
export const controller = (clubId: string) => currentStakes('club', clubId).find((s) => s.control) ?? currentStakes('club', clubId).find((s) => s.lead) ?? currentStakes('club', clubId).sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0))[0]

/** Walks up the ownership chain (owner owned by owner...) and returns the ultimate controlling owner. */
export function ultimate(ownerId: string, depth = 0): Owner {
  const up = currentStakes('owner', ownerId).find((s) => s.control)
  if (!up || depth > 5) return ownerById[ownerId]
  return ultimate(up.owner, depth + 1)
}
export function chain(ownerId: string): Owner[] {
  const out = [ownerById[ownerId]]
  let cur = ownerId
  for (let i = 0; i < 5; i++) {
    const up = currentStakes('owner', cur).find((s) => s.control)
    if (!up) break
    out.push(ownerById[up.owner]); cur = up.owner
  }
  return out
}

/** Current controlling party for a club, resolved to its ultimate owner. */
export function clubProfile(c: Club) {
  const s = controller(c.id)
  const direct = s ? ownerById[s.owner] : undefined
  const top = direct ? ultimate(direct.id) : undefined
  return { stake: s, direct, top, origin: top?.ubo_country ?? null, foreign: top ? top.ubo_country !== nation(c.country) : false }
}

export const history = (clubId: string) =>
  stakesOf('club', clubId).filter((s) => s.control || isCurrent(s)).sort((a, b) => (b.start ?? '').localeCompare(a.start ?? ''))

export const portfolio = (ownerId: string) => stakes.filter((s) => s.owner === ownerId)

export const recentChanges = (n = 6) =>
  stakes.filter((s) => s.target_type === 'club' && s.control && s.start && s.start >= '2024').sort((a, b) => (b.start ?? '').localeCompare(a.start ?? '')).slice(0, n)

export const sourceHost = (url: string) => { try { return new URL(url).hostname.replace('www.', '') } catch { return url } }
export const fmtYear = (d: string | null) => (d ? d.slice(0, 7).replace('-', '/') : '—')
export const fmtPct = (p: number | null) => (p == null ? 'n.d.' : `${p.toLocaleString('en', { maximumFractionDigits: 2 })}%`)
export const fmtEur = (n: number | null) => (n == null ? 'n.d.' : `€${(n / 1e6).toLocaleString('en', { maximumFractionDigits: 1 })}m`)

/* ---------- Euro value of a deal: reported by the source, or converted at the ECB annual average ---------- */
const FX = fxJson as unknown as Record<string, Record<string, number>>
export type EurValue = { eur: number; kind: 'reported' | 'converted'; currency?: string; rate?: number; rateYear?: string }
export function eurValue(d: Deal): EurValue | null {
  if (d.price_eur) return { eur: d.price_eur, kind: 'reported' }
  const po = (d as Deal & { price_original?: { amount: number | null; currency: string | null } }).price_original
  if (!po?.amount || !po.currency || !FX[po.currency]) return null
  const y = String(d.date).slice(0, 4)
  const rateYear = FX[po.currency][y] ? y : y >= '2026' ? '2025' : ''
  const rate = FX[po.currency][rateYear]
  if (!rate) return null
  return { eur: po.amount / rate, kind: 'converted', currency: po.currency, rate, rateYear }
}
/** Buyer of a deal; when the source did not name one, the owner whose control period starts in the deal year. */
export function dealBuyer(d: Deal): string | undefined {
  if (d.buyer[0] && ownerById[d.buyer[0]]) return d.buyer[0]
  const y = String(d.date).slice(0, 4)
  return stakes.find((s) => s.target_type === 'club' && s.target === d.club && s.control && s.start?.slice(0, 4) === y)?.owner
}

/** Clubs an owner reaches through the companies it holds stakes in (e.g. Clara Vista → Portman → Gamechanger 20 → Ipswich). */
export function indirectClubs(ownerId: string, depth = 0, via: string[] = []): { club: string; via: string[]; stake: Stake }[] {
  if (depth > 3) return []
  const out: { club: string; via: string[]; stake: Stake }[] = []
  stakes.filter((s) => s.owner === ownerId && s.target_type === 'owner' && !s.end).forEach((s) => {
    const path = [...via, s.target]
    stakes.filter((c) => c.owner === s.target && c.target_type === 'club' && !c.end).forEach((c) => out.push({ club: c.target, via: path, stake: c }))
    out.push(...indirectClubs(s.target, depth + 1, path))
  })
  return out
}

/* ---------- Exposures: every current link between an owner and a club, direct or through other companies ---------- */
export type Mode = 'direct' | 'indirect'
export type Level = 'majority' | 'minority'
export type Exposure = { club: string; owner: string; mode: Mode; level: Level; pct: number | null; effPct: number | null; via: string[]; stake: Stake }
export const isMajority = (s: Stake) => s.control || (s.pct ?? 0) > 50

let _exp: Exposure[] | null = null
/** All current exposures. Indirect = the owner reaches the club through one or more companies it holds stakes in.
 *  Majority = control of the club stake and of every link above it; otherwise minority.
 *  Effective % = product of the percentages along the path, when all are known. */
export function exposures(): Exposure[] {
  if (_exp) return _exp
  const out = new Map<string, Exposure>()
  const add = (e: Exposure) => {
    const k = `${e.owner}|${e.club}`, cur = out.get(k)
    const rank = (x: Exposure) => (x.mode === 'direct' ? 2 : 0) + (x.level === 'majority' ? 1 : 0)
    if (!cur || rank(e) > rank(cur)) out.set(k, e)
  }
  const up = (ownerId: string) => stakes.filter((s) => s.target_type === 'owner' && s.target === ownerId && !s.end)
  stakes.filter((s) => s.target_type === 'club' && !s.end && clubById[s.target] && ownerById[s.owner]).forEach((s) => {
    const maj = isMajority(s)
    add({ club: s.target, owner: s.owner, mode: 'direct', level: maj ? 'majority' : 'minority', pct: s.pct, effPct: s.pct, via: [], stake: s })
    const walk = (ownerId: string, via: string[], allCtl: boolean, eff: number | null, depth: number) => {
      if (depth > 5) return
      up(ownerId).forEach((l) => {
        if (!ownerById[l.owner] || via.includes(l.owner) || l.owner === s.owner) return
        const ctl = allCtl && (l.control || (l.pct ?? 0) > 50)
        const e2 = eff != null && l.pct != null ? (eff * l.pct) / 100 : null
        const path = [ownerId, ...via]
        add({ club: s.target, owner: l.owner, mode: 'indirect', level: ctl ? 'majority' : 'minority', pct: s.pct, effPct: e2, via: path, stake: s })
        walk(l.owner, path, ctl, e2, depth + 1)
      })
    }
    walk(s.owner, [], maj, s.pct, 0)
  })
  _exp = [...out.values()]
  return _exp
}
export type HoldingFilter = { mode: 'all' | Mode; level: 'all' | Level }
export const matches = (e: Exposure, f: HoldingFilter) => (f.mode === 'all' || e.mode === f.mode) && (f.level === 'all' || e.level === f.level)
export const exposuresOfClub = (clubId: string) => exposures().filter((e) => e.club === clubId)
export const exposuresOfOwner = (ownerId: string) => exposures().filter((e) => e.owner === ownerId)
/** Multi-club: current stakes (direct or indirect) in 2+ clubs, controlling at least one. Computed, never stored. */
export function isMultiClub(ownerId: string) {
  const ex = exposuresOfOwner(ownerId)
  return new Set(ex.map((e) => e.club)).size >= 2 && ex.some((e) => e.level === 'majority')
}
export const ownerTags = (o: Owner) => [...(isMultiClub(o.id) ? ['multi' as const] : []), ...(o.us_franchise ? ['franchise' as const] : [])]
/** Country of the capital behind an exposure. */
export const capitalCountry = (e: Exposure) => { const c = ownerById[e.owner]?.ubo_country; return c ? nation(c) : null }
/** Countries whose capital reaches a club under the filter. */
/** One class per group of exposures, so that counts add up across filters:
 *  direct if any exposure in the group is direct, otherwise indirect;
 *  majority if any exposure in the group is majority, otherwise minority. */
export function classify(xs: Exposure[]): { mode: Mode; level: Level } | null {
  if (!xs.length) return null
  return { mode: xs.some((e) => e.mode === 'direct') ? 'direct' : 'indirect', level: xs.some((e) => e.level === 'majority') ? 'majority' : 'minority' }
}
const fits = (c: { mode: Mode; level: Level } | null, f: HoldingFilter) => !!c && (f.mode === 'all' || c.mode === f.mode) && (f.level === 'all' || c.level === f.level)
/** Countries whose capital reaches a club under the filter (each club-country pair is classified once). */
export function clubCountries(clubId: string, f: HoldingFilter): string[] {
  const by = new Map<string, Exposure[]>()
  exposuresOfClub(clubId).forEach((e) => { const c = capitalCountry(e); if (c) { if (!by.has(c)) by.set(c, []); by.get(c)!.push(e) } })
  return [...by].filter(([, xs]) => fits(classify(xs), f)).map(([c]) => c)
}
/** Whether a club has foreign capital under the filter (all foreign exposures classified together). */
export function clubHasForeign(clubId: string, f: HoldingFilter): boolean {
  const home = nation(clubById[clubId]?.country ?? '')
  return fits(classify(exposuresOfClub(clubId).filter((e) => { const c = capitalCountry(e); return c && c !== home })), f)
}
