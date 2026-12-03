import { useMemo, useState } from 'react'
import { ArrowUpDown } from 'lucide-react'
import { clubs, deals, leagues, leagueById, clubById, ultimate, nation, clubProfile, fmtEur, fmtPct, eurValue, dealBuyer, clubCountries, clubHasForeign, exposuresOfClub, matches, capitalCountry, ownerById, type HoldingFilter } from '@/lib/atlas'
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

const ORIGIN_COLORS = ['#2563EB', '#0EA5A4', '#334155', '#3BA55C', '#E8932B', '#7C5CDB', '#D9468F', '#C2A878']
const OTHER_COLOR = '#CBD5E1'

/** Stacked bar per league: share of clubs by country of the ultimate owner. Replaces the band chart. */
function LeagueOrigins() {
  const { lang } = useLang()
  const it = lang === 'it'
  const [mode, setMode] = useState<'pct' | 'n'>('pct')
  const [hover, setHover] = useState<string | null>(null)
  const data = useMemo(() => {
    const byLeague = new Map<string, Map<string, number>>()
    const totals = new Map<string, number>()
    clubs.forEach((c) => {
      const o = clubProfile(c).origin
      if (!o || c.league === 'outside') return
      if (!byLeague.has(c.league)) byLeague.set(c.league, new Map())
      const m = byLeague.get(c.league)!; m.set(o, (m.get(o) ?? 0) + 1)
      totals.set(o, (totals.get(o) ?? 0) + 1)
    })
    const top = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, ORIGIN_COLORS.length).map(([o]) => o)
    const color = (o: string) => (top.includes(o) ? ORIGIN_COLORS[top.indexOf(o)] : OTHER_COLOR)
    const rows = [...byLeague.entries()].map(([l, m]) => {
      const n = [...m.values()].reduce((a, b) => a + b, 0)
      const segs = [...m.entries()].map(([o, v]) => ({ o: top.includes(o) ? o : 'OTHER', v }))
        .reduce((acc, x) => { const f = acc.find((y) => y.o === x.o); f ? (f.v += x.v) : acc.push({ ...x }); return acc }, [] as { o: string; v: number }[])
        .sort((a, b) => (a.o === 'OTHER' ? 1 : b.o === 'OTHER' ? -1 : top.indexOf(a.o) - top.indexOf(b.o)))
      const home = leagueById[l]?.country ? nation(leagueById[l].country!) : null
      const foreign = [...m.entries()].filter(([o]) => o !== home).reduce((a, [, v]) => a + v, 0)
      return { l, n, segs, home, foreign }
    }).filter((r) => r.n >= 2).sort((a, b) => b.foreign / b.n - a.foreign / a.n)
    const maxN = Math.max(...rows.map((r) => r.n))
    return { rows, top, color, maxN }
  }, [])
  const label = (o: string) => (o === 'OTHER' ? (it ? 'Altri paesi' : 'Other countries') : country(o, lang))
  return (
    <div className="px-5 py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px]">
          {[...data.top, 'OTHER'].map((o) => (
            <li key={o} onMouseEnter={() => setHover(o)} onMouseLeave={() => setHover(null)} className={`flex cursor-default items-center gap-1.5 ${hover && hover !== o ? 'opacity-40' : ''}`}>
              <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: o === 'OTHER' ? OTHER_COLOR : data.color(o) }} />{label(o)}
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
                const isHome = sg.o === r.home
                return (
                  <span key={sg.o} onMouseEnter={() => setHover(sg.o)} onMouseLeave={() => setHover(null)}
                    title={`${label(sg.o)}: ${sg.v} ${it ? 'club' : sg.v === 1 ? 'club' : 'clubs'} (${Math.round((sg.v / r.n) * 100)}%)${isHome ? (it ? ' · capitale nazionale' : ' · domestic capital') : ''}`}
                    className={`relative flex items-center justify-center border-r border-white text-[10px] font-medium text-white last:border-0 ${hover && hover !== sg.o ? 'opacity-25' : ''}`}
                    style={{ width: `${(sg.v / r.n) * 100}%`, background: sg.o === 'OTHER' ? OTHER_COLOR : data.color(sg.o), backgroundImage: isHome ? 'repeating-linear-gradient(135deg, rgba(255,255,255,.28) 0 3px, transparent 3px 7px)' : undefined }}>
                    {sg.v / r.n >= 0.12 && <span className="num">{sg.o === 'OTHER' ? '' : sg.o}</span>}
                  </span>
                )
              })}
            </div>
            <span className="num text-right text-[13px]">{Math.round((r.foreign / r.n) * 100)}%</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-muted">{it ? 'Ogni barra è un campionato; i segmenti sono i club controllati da ciascun paese. Il tratteggio indica il capitale nazionale. Campionati ordinati per quota di club controllati dall’estero. Passa sopra un paese per evidenziarlo in tutti i campionati.' : 'Each bar is a league; segments are clubs controlled from each country. Hatching marks domestic capital. Leagues sorted by share of foreign-controlled clubs. Hover a country to highlight it across leagues.'}</p>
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
                        <td className="px-4 py-3"><Bar v={share(xs, (x) => x.cs.includes('USA'))} color={TYPE_COLOR.us_sports_group} /></td>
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
