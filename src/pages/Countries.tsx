import { useMemo, useState } from 'react'
import { ArrowUpDown } from 'lucide-react'
import { clubs, deals, leagues, stakes, leagueById, clubById, ultimate, nation, clubProfile, fmtEur, fmtPct, eurValue, dealBuyer, clubCountries, clubHasForeign, exposuresOfClub, matches, capitalCountry, classify, startYear, ownerById, type HoldingFilter } from '@/lib/atlas'
import { useHolding, HoldingFilterBar, holdingLabel, HoldingTags } from '@/lib/holding'
import { useLang, country, TYPE, TYPE_COLOR, FLOW_OUT, FLOW_IN } from '@/lib/i18n'
import { PageHeader, Panel, Label, EntityLink, Provenance } from '@/ui'

type Row = { iso: string; out: number; inn: number; dom: number; outEur: number; inEur: number; leagues: number }

function useCountryStats(hf: HoldingFilter) {
  return useMemo(() => {
    const prof = clubs.map((c) => ({ c, p: clubProfile(c), home: nation(c.country), cs: clubCountries(c.id, hf), fx: clubHasForeign(c.id, hf) }))
    const m = new Map<string, Row>()
    const get = (iso: string) => { if (!m.has(iso)) m.set(iso, { iso, out: 0, inn: 0, dom: 0, outEur: 0, inEur: 0, leagues: 0 }); return m.get(iso)! }
    const lg = new Map<string, Set<string>>()
    prof.forEach(({ c, home, cs, fx }) => {
      cs.forEach((o) => {
        if (o === home) get(home).dom++
        else get(o).out++
        if (!lg.has(o)) lg.set(o, new Set()); lg.get(o)!.add(c.league)
      })
      if (fx) get(home).inn++
    })
    deals.forEach((d) => {
      if (d.club === 'bahia') return
      const v = eurValue(d), buyer = dealBuyer(d)
      if (!v || !buyer || !clubById[d.club]) return
      const from = ultimate(buyer).ubo_country, to = nation(clubById[d.club].country)
      if (!from || from === to) return
      get(from).outEur += v.eur; get(to).inEur += v.eur
    })
    m.forEach((r) => { r.leagues = lg.get(r.iso)?.size ?? 0 })
    return { rows: [...m.values()], prof }
  }, [hf])
}

const ORIGIN_COLORS = ['#2563EB', '#D9468F', '#7C5CDB', '#E8932B', '#C2A878', '#3BA55C']
const HOME_COLOR = '#475569'
const OTHER_COLOR = '#CBD5E1'
/** Foreign countries outside the top ones are grouped by region, so the residual segment stays small and readable. */
const REGIONS: { id: string; en: string; it: string; color: string; members: string[] }[] = [
  { id: 'R_GULF', en: 'Gulf states', it: 'Paesi del Golfo', color: '#B45309', members: ['ARE', 'SAU', 'QAT', 'BHR', 'KWT', 'OMN'] },
  { id: 'R_ASIA', en: 'Asia-Pacific', it: 'Asia-Pacifico', color: '#9F1239', members: ['CHN', 'HKG', 'IDN', 'THA', 'SGP', 'IND', 'JPN', 'MYS', 'KOR', 'VNM', 'PHL', 'AUS', 'NZL'] },
  { id: 'R_LATAM', en: 'Latin America', it: 'America Latina', color: '#65A30D', members: ['MEX', 'ARG', 'VEN', 'BRA', 'COL', 'CHL', 'URY', 'PER'] },
  { id: 'R_EUR', en: 'Rest of Europe', it: 'Resto d’Europa', color: '#0EA5A4', members: ['GBR', 'ITA', 'ESP', 'DEU', 'FRA', 'NLD', 'CHE', 'PRT', 'BEL', 'DNK', 'AUT', 'LUX', 'IRL', 'CZE', 'POL', 'ROU', 'GRC', 'TUR', 'RUS', 'LIE', 'SWE', 'NOR', 'FIN', 'HUN', 'HRV', 'SRB', 'UKR', 'CYP', 'MLT', 'MCO', 'ISR'] },
]
const regionOf = (o: string) => REGIONS.find((r) => r.members.includes(o))?.id ?? 'OTHER'

/** Stacked bar per league: domestic capital, then the main foreign countries, then foreign capital grouped by region. */
function LeagueOrigins() {
  const { lang } = useLang()
  const it = lang === 'it'
  const [mode, setMode] = useState<'pct' | 'n'>('pct')
  const [hover, setHover] = useState<string | null>(null)
  const data = useMemo(() => {
    const byLeague = new Map<string, Map<string, number>>()
    const foreignTot = new Map<string, number>()
    clubs.forEach((c) => {
      const o = clubProfile(c).origin
      if (!o || c.league === 'outside') return
      const home = leagueById[c.league]?.country ? nation(leagueById[c.league].country!) : null
      if (!byLeague.has(c.league)) byLeague.set(c.league, new Map())
      const m = byLeague.get(c.league)!; m.set(o, (m.get(o) ?? 0) + 1)
      if (o !== home) foreignTot.set(o, (foreignTot.get(o) ?? 0) + 1)
    })
    // Named: foreign countries with 5+ clubs, except Gulf and Asia-Pacific investors, which read better as one area each
    const grouped = (o: string) => ['R_GULF', 'R_ASIA'].includes(regionOf(o))
    const top = [...foreignTot.entries()].filter(([o, v]) => v >= 5 && !grouped(o)).sort((a, b) => b[1] - a[1]).slice(0, ORIGIN_COLORS.length).map(([o]) => o)
    const cats = ['HOME', ...top, ...REGIONS.map((r) => r.id), 'OTHER']
    const rows = [...byLeague.entries()].map(([l, m]) => {
      const home = leagueById[l]?.country ? nation(leagueById[l].country!) : null
      const n = [...m.values()].reduce((a, b) => a + b, 0)
      const seg = new Map<string, { v: number; members: Map<string, number> }>()
      m.forEach((v, o) => {
        const k = o === home ? 'HOME' : top.includes(o) ? o : regionOf(o)
        if (!seg.has(k)) seg.set(k, { v: 0, members: new Map() })
        const g = seg.get(k)!; g.v += v; g.members.set(o, (g.members.get(o) ?? 0) + v)
      })
      const segs = [...seg.entries()].map(([o, g]) => ({ o, v: g.v, members: [...g.members.entries()].sort((a, b) => b[1] - a[1]) })).sort((a, b) => cats.indexOf(a.o) - cats.indexOf(b.o))
      const foreign = n - (m.get(home ?? '') ?? 0)
      return { l, n, segs, home, foreign }
    }).filter((r) => r.n >= 2).sort((a, b) => b.foreign / b.n - a.foreign / a.n)
    const used = new Set(rows.flatMap((r) => r.segs.map((s) => s.o)))
    const maxN = Math.max(...rows.map((r) => r.n))
    return { rows, legend: cats.filter((c) => used.has(c)), maxN }
  }, [])
  const color = (o: string) => (o === 'HOME' ? HOME_COLOR : o === 'OTHER' ? OTHER_COLOR : REGIONS.find((r) => r.id === o)?.color ?? ORIGIN_COLORS[data.legend.filter((x) => x !== 'HOME' && !x.startsWith('R_') && x !== 'OTHER').indexOf(o)])
  const label = (o: string) => (o === 'HOME' ? (it ? 'Capitale nazionale' : 'Domestic capital') : o === 'OTHER' ? (it ? 'Altri paesi' : 'Other countries') : REGIONS.find((r) => r.id === o)?.[it ? 'it' : 'en'] ?? country(o, lang))
  const short = (o: string, home: string | null) => (o === 'HOME' ? home ?? '' : o.startsWith('R_') || o === 'OTHER' ? '' : o)
  return (
    <div className="px-5 py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px]">
          {data.legend.map((o) => (
            <li key={o} onMouseEnter={() => setHover(o)} onMouseLeave={() => setHover(null)} className={`flex cursor-default items-center gap-1.5 ${hover && hover !== o ? 'opacity-40' : ''}`}>
              <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: color(o), backgroundImage: o === 'HOME' ? 'repeating-linear-gradient(135deg, rgba(255,255,255,.35) 0 2px, transparent 2px 5px)' : undefined }} />{label(o)}
            </li>
          ))}
        </ul>
        <div className="flex rounded-md border border-line p-0.5">{([['pct', '%'], ['n', it ? 'Numero' : 'Count']] as const).map(([v, l]) => <button key={v} onClick={() => setMode(v)} className={`num rounded px-2 py-0.5 text-[11px] ${mode === v ? 'bg-navy text-white' : 'text-muted'}`}>{l}</button>)}</div>
      </div>
      <div className="grid grid-cols-[170px_1fr_90px] items-center gap-x-4 border-b border-line pb-2 font-mono text-[11px] uppercase tracking-[0.04em] text-muted">
        <span>{it ? 'Campionato' : 'League'}</span><span>{it ? 'Club per paese del proprietario finale' : 'Clubs by ultimate owner’s country'}</span><span className="text-right">{it ? 'Esteri' : 'Foreign'}</span>
      </div>
      <ul>
        {data.rows.map((r) => (
          <li key={r.l} className="grid grid-cols-[170px_1fr_90px] items-center gap-x-4 border-b border-line py-3">
            <span className="text-[13px]">{leagueById[r.l]?.name} <span className="num text-[11px] text-muted">{r.n}</span></span>
            <div className="flex h-6 overflow-hidden rounded-[3px] bg-canvas" style={{ width: mode === 'n' ? `${(r.n / data.maxN) * 100}%` : '100%' }}>
              {r.segs.map((sg) => {
                const detail = sg.members.length > 1 || sg.o.startsWith('R_') || sg.o === 'OTHER' ? ` — ${sg.members.map(([c, v]) => `${country(c, lang)} ${v}`).join(', ')}` : ''
                return (
                  <span key={sg.o} onMouseEnter={() => setHover(sg.o)} onMouseLeave={() => setHover(null)}
                    title={`${sg.o === 'HOME' ? `${label('HOME')} (${country(r.home, lang)})` : label(sg.o)}: ${sg.v} club (${Math.round((sg.v / r.n) * 100)}%)${detail}`}
                    className={`relative flex items-center justify-center border-r border-white text-[10px] font-medium text-white last:border-0 ${hover && hover !== sg.o ? 'opacity-25' : ''}`}
                    style={{ width: `${(sg.v / r.n) * 100}%`, background: color(sg.o), backgroundImage: sg.o === 'HOME' ? 'repeating-linear-gradient(135deg, rgba(255,255,255,.22) 0 3px, transparent 3px 7px)' : undefined }}>
                    {sg.v / r.n >= 0.1 && <span className="num">{short(sg.o, r.home)}</span>}
                  </span>
                )
              })}
            </div>
            <span className="num text-right text-[13px]">{Math.round((r.foreign / r.n) * 100)}%</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-muted">{it ? 'Ogni barra è un campionato; i segmenti sono i club controllati da ciascun paese. Il grigio tratteggiato è il capitale del paese del campionato. I paesi esteri con più club hanno un colore proprio, gli altri sono raggruppati per area: passa sopra un segmento per vedere i paesi che contiene. Campionati ordinati per quota di club controllati dall’estero.' : 'Each bar is a league; segments are clubs controlled from each country. Hatched grey is capital from the league’s own country. The foreign countries with most clubs have their own colour; the rest are grouped by region: hover a segment to see the countries in it. Leagues sorted by share of foreign-controlled clubs.'}</p>
    </div>
  )
}

/** For one origin country: clubs it controls, by league (simple bars, no crossing lines). */
function OriginByLeague({ origin }: { origin: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const hf = useHolding()
  const m = new Map<string, number>()
  clubs.forEach((c) => { if (clubCountries(c.id, hf).includes(origin)) m.set(c.league, (m.get(c.league) ?? 0) + 1) })
  const rows = [...m.entries()].sort((a, b) => b[1] - a[1])
  if (!rows.length) return <p className="px-5 py-8 text-sm text-muted">{it ? 'Nessun club controllato da questo paese.' : 'No clubs controlled from this country.'}</p>
  const max = rows[0][1]
  return (
    <ul className="px-5 py-4">
      {rows.map(([l, n]) => {
        const home = leagueById[l]?.country ? nation(leagueById[l].country!) === origin : false
        return (
          <li key={l} className="grid grid-cols-[200px_1fr_40px] items-center gap-4 py-1.5">
            <span className="text-[13px]">{leagueById[l]?.name}</span>
            <span className="h-4 rounded-[2px] bg-canvas"><span className="block h-4 rounded-[2px]" style={{ width: `${(n / max) * 100}%`, background: home ? '#94A3B8' : FLOW_OUT }} /></span>
            <span className="num text-right text-[13px]">{n}</span>
          </li>
        )
      })}
      <li className="mt-2 flex gap-4 text-[11px] text-muted"><span><span className="mr-1 inline-block h-2 w-2" style={{ background: FLOW_OUT }} />{it ? 'all’estero' : 'abroad'}</span><span><span className="mr-1 inline-block h-2 w-2 bg-[#94A3B8]" />{it ? 'in patria' : 'at home'}</span></li>
    </ul>
  )
}

/** For one origin country: share of each foreign league's clubs where its capital holds a majority or a minority stake. */
function ShareByLeague({ origin }: { origin: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const rows = useMemo(() => {
    const m = new Map<string, { n: number; maj: number; min: number }>()
    clubs.forEach((c) => {
      if (c.league === 'outside' || nation(leagueById[c.league]?.country ?? c.country) === origin) return
      const r = m.get(c.league) ?? { n: 0, maj: 0, min: 0 }
      r.n++
      const k = classify(exposuresOfClub(c.id).filter((e) => capitalCountry(e) === origin))
      if (k?.level === 'majority') r.maj++; else if (k) r.min++
      m.set(c.league, r)
    })
    return [...m.entries()].map(([l, r]) => ({ l, ...r })).filter((r) => r.maj + r.min > 0).sort((a, b) => (b.maj + b.min) / b.n - (a.maj + a.min) / a.n || b.maj / b.n - a.maj / a.n)
  }, [origin])
  if (!rows.length) return null
  const tot = rows.reduce((a, r) => ({ n: a.n, maj: a.maj + r.maj, min: a.min + r.min }), { n: clubs.filter((c) => c.league !== 'outside' && nation(leagueById[c.league]?.country ?? c.country) !== origin).length, maj: 0, min: 0 })
  const MAJ = FLOW_OUT, MIN = '#93C5FD'
  return (
    <div className="px-5 py-5">
      <div className="mb-5 flex flex-wrap items-end gap-x-10 gap-y-3">
        <div><Label>{it ? 'Club esteri monitorati' : 'Foreign clubs tracked'}</Label><div className="num mt-1 text-[28px] font-medium tracking-[-0.03em]">{tot.maj + tot.min}<span className="text-[16px] text-muted"> / {tot.n}</span></div></div>
        <div><Label>{it ? 'Di maggioranza' : 'Majority'}</Label><div className="num mt-1 text-[28px] font-medium tracking-[-0.03em]" style={{ color: MAJ }}>{tot.maj}</div></div>
        <div><Label>{it ? 'Di minoranza' : 'Minority'}</Label><div className="num mt-1 text-[28px] font-medium tracking-[-0.03em]" style={{ color: '#3B82F6' }}>{tot.min}</div></div>
        <ul className="ml-auto flex gap-4 text-[12px]"><li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: MAJ }} />{it ? 'Maggioranza' : 'Majority'}</li><li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: MIN }} />{it ? 'Minoranza' : 'Minority'}</li></ul>
      </div>
      <div className="grid grid-cols-[190px_1fr_120px] items-center gap-x-4 border-b border-line pb-2 font-mono text-[11px] uppercase tracking-[0.04em] text-muted">
        <span>{it ? 'Campionato' : 'League'}</span><span>{it ? 'Quota dei club del campionato' : 'Share of the league’s clubs'}</span><span className="text-right">{it ? 'Club' : 'Clubs'}</span>
      </div>
      <ul>
        {rows.map((r) => {
          const pm = (r.maj / r.n) * 100, pn = (r.min / r.n) * 100
          return (
            <li key={r.l} className="grid grid-cols-[190px_1fr_120px] items-center gap-x-4 border-b border-line py-2.5">
              <span className="text-[13px]">{leagueById[r.l]?.name}</span>
              <div className="flex items-center gap-2">
                <div className="flex h-5 flex-1 overflow-hidden rounded-[3px] bg-canvas" style={{ backgroundImage: 'linear-gradient(to right, transparent calc(25% - 1px), #fff calc(25% - 1px) 25%, transparent 25% calc(50% - 1px), #fff calc(50% - 1px) 50%, transparent 50% calc(75% - 1px), #fff calc(75% - 1px) 75%, transparent 75%)' }}>
                  <span title={`${it ? 'Maggioranza' : 'Majority'}: ${r.maj}/${r.n}`} className="h-full" style={{ width: `${pm}%`, background: MAJ }} />
                  <span title={`${it ? 'Minoranza' : 'Minority'}: ${r.min}/${r.n}`} className="h-full" style={{ width: `${pn}%`, background: MIN }} />
                </div>
                <span className="num w-10 text-right text-[13px] font-medium">{Math.round(pm + pn)}%</span>
              </div>
              <span className="num text-right text-[12px] text-muted">{r.maj + r.min} / {r.n}{r.min ? <span className="ml-1 text-[11px]">({r.maj}+{r.min})</span> : null}</span>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-[11px] text-muted">{it ? `Per ogni campionato estero: club in cui c’è capitale con proprietario finale in ${country(origin, lang)}, sul totale dei club del campionato nella stagione 2026-27. Maggioranza = quel capitale controlla il club (direttamente o tramite società controllate); minoranza = quote senza controllo. Partecipazioni dirette e indirette; ogni club conta una volta.` : `For each foreign league: clubs with capital whose ultimate owner is in ${country(origin, lang)}, out of all the league’s clubs in 2026-27. Majority = that capital controls the club (directly or through controlled companies); minority = stakes without control. Direct and indirect holdings; each club counts once.`}</p>
    </div>
  )
}

/** For one origin country: foreign clubs it controlled at the end of each year (clubs in today's tracked leagues). */
function ControlOverTime({ origin }: { origin: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const years = useMemo(() => {
    const out: { y: number; n: number }[] = []
    const now = new Date().getFullYear()
    for (let y = 2000; y <= now; y++) {
      const set = new Set<string>()
      stakes.forEach((s) => {
        const c = clubById[s.target]
        if (s.target_type !== 'club' || !s.control || !c || !ownerById[s.owner] || c.league === 'outside' || nation(c.country) === origin) return
        const sy = startYear(s)
        if (sy == null || sy > y || (s.end && Number(s.end.slice(0, 4)) <= y)) return
        if (ultimate(s.owner).ubo_country === origin) set.add(c.id)
      })
      out.push({ y, n: set.size })
    }
    return out
  }, [origin])
  const max = Math.max(...years.map((x) => x.n))
  if (!max) return null
  return (
    <div className="px-5 py-5">
      <div className="flex h-[200px] items-end gap-[3px] border-b border-line">
        {years.map((x) => (
          <div key={x.y} className="group relative flex h-full flex-1 flex-col justify-end" title={`${x.y}: ${x.n}`}>
            {(x.y % 5 === 0 || x.y === years[years.length - 1].y) && <span className="num mb-1 text-center text-[11px] text-navy">{x.n}</span>}
            <span className="block rounded-t-[2px]" style={{ height: `${(x.n / max) * 82}%`, background: FLOW_OUT, opacity: x.y === years[years.length - 1].y ? 1 : 0.75 }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[3px]">{years.map((x) => <span key={x.y} className="num flex-1 text-center text-[10px] text-muted">{x.y % 5 === 0 ? x.y : ''}</span>)}</div>
      <p className="mt-3 text-[11px] text-muted">{it ? `Club esteri controllati da capitale con proprietario finale in ${country(origin, lang)}, a fine anno (l’anno in corso alla data dei dati). Conta solo i club che oggi giocano nei campionati monitorati: club scesi di categoria o fuori perimetro non compaiono negli anni passati.` : `Foreign clubs controlled by capital whose ultimate owner is in ${country(origin, lang)}, at year end (current year as of the data date). Only clubs now in the tracked leagues are counted: clubs relegated out of scope do not appear in past years.`}</p>
    </div>
  )
}

export function CountriesPage() {
  const { lang } = useLang()
  const it = lang === 'it'
  const hf = useHolding()
  const { rows } = useCountryStats(hf)
  const [sort, setSort] = useState<{ k: keyof Row | 'net'; dir: 1 | -1 }>({ k: 'out', dir: -1 })
  const val = (r: Row, k: keyof Row | 'net') => (k === 'net' ? r.outEur - r.inEur : r[k])
  const sorted = [...rows].sort((a, b) => { const x = val(a, sort.k), y = val(b, sort.k); return (typeof x === 'string' ? String(x).localeCompare(String(y)) : (x as number) - (y as number)) * sort.dir })
  const Th = ({ k, children, right = false }: { k: keyof Row | 'net'; children: React.ReactNode; right?: boolean }) => (
    <th className={`whitespace-nowrap px-4 py-2.5 font-mono text-[11px] font-normal uppercase tracking-[0.04em] text-muted ${right ? 'text-right' : 'text-left'}`}>
      <button onClick={() => setSort({ k, dir: sort.k === k ? (-sort.dir as 1 | -1) : -1 })} className="inline-flex items-center gap-1 hover:text-navy">{children}<ArrowUpDown size={11} className={sort.k === k ? 'text-navy' : 'opacity-40'} /></button>
    </th>
  )
  return (
    <div>
      <PageHeader title={it ? 'Paesi' : 'Countries'} sub={it ? 'Da dove arriva il capitale che controlla i club, e dove va.' : 'Where the capital that controls clubs comes from, and where it goes.'} />
      <Panel title={it ? 'Chi controlla ogni campionato' : 'Who controls each league'}><LeagueOrigins /></Panel>
      <Panel title={it ? 'Elenco paesi' : 'Country directory'} className="mt-6" action={<HoldingFilterBar />}>
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-[13px]">
            <thead className="sticky top-0 border-b border-line bg-white"><tr>
              <Th k="iso">{it ? 'Paese' : 'Country'}</Th><Th k="out" right>{it ? 'Club partecipati all’estero' : 'Clubs held abroad'}</Th><Th k="inn" right>{it ? 'Club con capitale estero' : 'Clubs with foreign capital'}</Th><Th k="dom" right>{it ? 'In patria' : 'Domestic'}</Th>
              <Th k="outEur" right>{it ? 'Uscita €' : 'Outbound €'}</Th><Th k="inEur" right>{it ? 'Entrata €' : 'Inbound €'}</Th><Th k="net" right>{it ? 'Saldo €' : 'Net €'}</Th><Th k="leagues" right>{it ? 'Campionati' : 'Leagues'}</Th>
            </tr></thead>
            <tbody>
              {sorted.map((r) => {
                const net = r.outEur - r.inEur
                return (
                  <tr key={r.iso} className="border-b border-line hover:bg-canvas">
                    <td className="px-4 py-2.5"><a href={`#/countries/${r.iso}`} className="hover:text-blue"><span className="num mr-2 text-[11px] text-muted">{r.iso}</span>{country(r.iso, lang)}</a></td>
                    <td className="num px-4 py-2.5 text-right">{r.out || '—'}</td><td className="num px-4 py-2.5 text-right">{r.inn || '—'}</td><td className="num px-4 py-2.5 text-right text-muted">{r.dom || '—'}</td>
                    <td className="num px-4 py-2.5 text-right">{r.outEur ? fmtEur(r.outEur) : '—'}</td><td className="num px-4 py-2.5 text-right">{r.inEur ? fmtEur(r.inEur) : '—'}</td>
                    <td className="num px-4 py-2.5 text-right" style={{ color: net > 0 ? FLOW_OUT : net < 0 ? FLOW_IN : undefined }}>{net ? `${net > 0 ? '+' : '−'}${fmtEur(Math.abs(net))}` : '—'}</td>
                    <td className="num px-4 py-2.5 text-right text-muted">{r.leagues || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-4 py-2.5 text-[11px] text-muted">{it ? `Conteggi dei club: ${holdingLabel(hf, true)}; un club con soci di più paesi conta per ognuno, e per ogni paese una sola volta (diretta se un socio di quel paese ha quote direttamente, maggioranza se quel capitale controlla il club), così le somme tra i filtri tornano. Valori in euro: operazioni transfrontaliere con prezzo pubblico, in euro dalle fonti o convertite al cambio medio annuo BCE.` : `Club counts: ${holdingLabel(hf, false)}; a club with owners from several countries counts for each, and once per country (direct if a holder from that country owns shares directly, majority if that capital controls the club), so totals add up across filters. Euro values: cross-border deals with a disclosed price, in euros from sources or converted at the ECB annual average rate.`}</p>
      </Panel>
    </div>
  )
}

export function CountryPage({ iso }: { iso: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const hf = useHolding()
  const { rows, prof } = useCountryStats(hf)
  const r = rows.find((x) => x.iso === iso) ?? { iso, out: 0, inn: 0, dom: 0, outEur: 0, inEur: 0, leagues: 0 }
  const role = r.out && r.inn ? (it ? 'Origine e destinazione' : 'Mixed') : r.out ? (it ? 'Origine del capitale' : 'Capital origin') : r.inn ? (it ? 'Destinazione del capitale' : 'Capital destination') : '—'
  const hostLeagues = leagues.filter((l) => l.country && nation(l.country) === iso && clubs.some((c) => c.league === l.id))
  const linked = prof.filter(({ home, cs }) => cs.includes(iso) || (home === iso && cs.length))
  const share = (xs: typeof prof, f: (x: (typeof prof)[number]) => boolean) => (xs.length ? xs.filter(f).length / xs.length : 0)
  const Bar = ({ v, color }: { v: number; color: string }) => (
    <div className="flex items-center gap-2"><span className="h-1.5 w-24 rounded-full bg-canvas"><span className="block h-1.5 rounded-full" style={{ width: `${v * 100}%`, background: color }} /></span><span className="num w-9 text-right text-[12px]">{Math.round(v * 100)}%</span></div>
  )
  return (
    <div>
      <div className="mb-8 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><Label>{iso} · {role}</Label><HoldingFilterBar /></div>
        <h1 className="mt-2 text-[40px] font-medium leading-none tracking-[-0.04em]">{country(iso, lang)}</h1>
        <dl className="mt-6 grid max-w-3xl grid-cols-3 border border-line">
          {[[it ? 'Uscita' : 'Outbound', r.outEur, FLOW_OUT], [it ? 'Entrata' : 'Inbound', r.inEur, FLOW_IN], [it ? 'Saldo' : 'Net', r.outEur - r.inEur, '#0A0A0A']].map(([l, v, col], i) => (
            <div key={String(l)} className={`px-5 py-4 ${i ? 'border-l border-line' : ''}`}><Label>{l as string}</Label><div className="mt-1 text-[28px] font-medium tracking-[-0.03em]" style={{ color: col as string }}>{v ? `${(v as number) < 0 ? '−' : ''}${fmtEur(Math.abs(v as number))}` : '—'}</div></div>
          ))}
        </dl>
        <p className="mt-2 text-[11px] text-muted">{it ? 'Operazioni transfrontaliere con prezzo pubblico (in euro dalle fonti o convertite al cambio medio annuo BCE).' : 'Cross-border deals with a disclosed price (euros from sources or converted at the ECB annual average rate).'} · {r.out} {it ? 'club partecipati all’estero' : 'clubs held abroad'} · {r.inn} {it ? 'club in patria con capitale estero' : 'home clubs with foreign capital'} ({holdingLabel(hf, it)})</p>
      </div>
      <div className="grid grid-cols-12 gap-6">
        <Panel title={it ? 'Dove va il capitale di questo paese' : 'Where this country’s capital goes'} className="col-span-12"><OriginByLeague origin={iso} /></Panel>
        {r.out > 0 && <Panel title={it ? 'Peso nei campionati esteri: maggioranza e minoranza' : 'Weight in foreign leagues: majority and minority'} className="col-span-12"><ShareByLeague origin={iso} /></Panel>}
        {r.out > 0 && <Panel title={it ? 'Club esteri controllati, anno per anno' : 'Foreign clubs controlled, year by year'} className="col-span-12"><ControlOverTime origin={iso} /></Panel>}
        {hostLeagues.length > 0 && (
          <Panel title={it ? 'Esposizione dei campionati' : 'League exposure'} className="col-span-12">
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-[13px]">
                <thead className="border-b border-line font-mono text-[11px] uppercase tracking-[0.04em] text-muted"><tr>
                  {[it ? 'Campionato' : 'League', 'Clubs', it ? 'Capitale estero' : 'Foreign capital', it ? 'Capitale USA' : 'US capital', it ? 'Fondi' : 'Funds', it ? 'Legati a Stati' : 'State-linked'].map((h) => <th key={h} className="px-4 py-2.5 text-left font-normal">{h}</th>)}
                </tr></thead>
                <tbody>
                  {hostLeagues.map((l) => {
                    const xs = prof.filter(({ c }) => c.league === l.id)
                    return (
                      <tr key={l.id} className="border-b border-line">
                        <td className="px-4 py-3">{l.name}</td><td className="num px-4 py-3">{xs.length}</td>
                        <td className="px-4 py-3"><Bar v={share(xs, (x) => x.fx)} color="#0A0A0A" /></td>
                        <td className="px-4 py-3"><Bar v={share(xs, (x) => x.cs.includes('USA'))} color={TYPE_COLOR.sports_group} /></td>
                        <td className="px-4 py-3"><Bar v={share(xs, (x) => x.p.top?.type === 'private_equity')} color={TYPE_COLOR.private_equity} /></td>
                        <td className="px-4 py-3"><Bar v={share(xs, (x) => x.p.top?.type === 'state_linked')} color={TYPE_COLOR.state_linked} /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
        <Panel title={`${it ? 'Club collegati' : 'Linked clubs'} (${linked.length})`} className="col-span-12">
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-[13px]">
              <thead className="border-b border-line font-mono text-[11px] uppercase tracking-[0.04em] text-muted"><tr>
                {['Club', it ? 'Campionato' : 'League', it ? 'Ruolo del capitale' : 'Capital role', it ? 'Investitori' : 'Investors', it ? 'Partecipazione' : 'Holding', it ? 'Quota' : 'Stake', ''].map((h) => <th key={h} className="px-4 py-2.5 text-left font-normal">{h}</th>)}
              </tr></thead>
              <tbody>
                {linked.flatMap(({ c, home }) => {
                  const exps = exposuresOfClub(c.id).filter((e) => matches(e, hf) && (home === iso ? capitalCountry(e) !== iso : capitalCountry(e) === iso))
                  const shown = exps.length ? exps : exposuresOfClub(c.id).filter((e) => matches(e, hf) && capitalCountry(e) === iso)
                  return shown.map((e, i) => {
                    const from = capitalCountry(e)
                    const roleTxt = from === home ? (it ? 'In patria' : 'Domestic') : from === iso ? (it ? `Investito in ${country(home, lang)}` : `Invested in ${country(home, lang)}`) : (it ? `Da ${country(from ?? '', lang)}` : `From ${country(from ?? '', lang)}`)
                    const o = ownerById[e.owner]
                    return (
                      <tr key={c.id + e.owner} className="border-b border-line hover:bg-canvas">
                        <td className="px-4 py-2.5">{i === 0 && <EntityLink href={`#/club/${c.id}`}>{c.name}</EntityLink>}</td>
                        <td className="px-4 py-2.5 text-muted">{i === 0 && leagueById[c.league]?.name}</td>
                        <td className="px-4 py-2.5" style={{ color: from === iso && home !== iso ? FLOW_OUT : home === iso && from !== iso ? FLOW_IN : undefined }}>{roleTxt}</td>
                        <td className="max-w-[300px] truncate px-4 py-2.5"><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: TYPE_COLOR[o?.type ?? 'other'] }} /><EntityLink href={`#/owner/${e.owner}`}>{o?.name.split(' (')[0]}</EntityLink>{e.via.length > 0 && <span className="ml-1 text-[11px] text-muted">via {e.via.map((v) => ownerById[v]?.name.split(' (')[0]).join(' → ')}</span>}</td>
                        <td className="px-4 py-2.5"><HoldingTags e={e} /></td>
                        <td className="num px-4 py-2.5">{e.mode === 'direct' ? fmtPct(e.pct) : e.effPct != null ? `≈${fmtPct(e.effPct)}` : fmtPct(null)}</td>
                        <td className="px-4 py-2.5"><Provenance title={c.name} sources={e.stake.sources} confidence={e.stake.confidence} verification={e.stake.verification} /></td>
                      </tr>
                    )
                  })
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  )
}
