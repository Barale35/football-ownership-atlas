import { useMemo, useState } from 'react'
import { ArrowUpDown } from 'lucide-react'
import { SankeyChart, SankeyLink, SankeyNode, SankeyTooltip, SankeyValueSuffix } from '@/components/charts/sankey'
import { clubs, deals, leagues, leagueById, clubById, ownerById, ultimate, nation, clubProfile, fmtEur, fmtPct } from '@/lib/atlas'
import { useLang, country, TYPE, TYPE_COLOR, FLOW_OUT, FLOW_IN } from '@/lib/i18n'
import { PageHeader, Panel, Label, EntityLink, Provenance } from '@/ui'

type Row = { iso: string; out: number; inn: number; dom: number; outEur: number; inEur: number; leagues: number }

function useCountryStats() {
  return useMemo(() => {
    const prof = clubs.map((c) => ({ c, p: clubProfile(c), home: nation(c.country) }))
    const m = new Map<string, Row>()
    const get = (iso: string) => { if (!m.has(iso)) m.set(iso, { iso, out: 0, inn: 0, dom: 0, outEur: 0, inEur: 0, leagues: 0 }); return m.get(iso)! }
    const lg = new Map<string, Set<string>>()
    prof.forEach(({ c, p, home }) => {
      if (!p.origin) return
      if (p.origin === home) get(home).dom++
      else { get(p.origin).out++; get(home).inn++ }
      if (!lg.has(p.origin)) lg.set(p.origin, new Set()); lg.get(p.origin)!.add(c.league)
    })
    deals.forEach((d) => {
      if (!d.price_eur || !d.buyer[0] || !ownerById[d.buyer[0]] || !clubById[d.club]) return
      const from = ultimate(d.buyer[0]).ubo_country, to = nation(clubById[d.club].country)
      if (!from || from === to) return
      get(from).outEur += d.price_eur; get(to).inEur += d.price_eur
    })
    m.forEach((r) => { r.leagues = lg.get(r.iso)?.size ?? 0 })
    return { rows: [...m.values()], prof }
  }, [])
}

function Flows({ origin }: { origin?: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const { sankey, n } = useMemo(() => {
    const counts = new Map<string, number>()
    let n = 0
    clubs.forEach((c) => {
      const o = clubProfile(c).origin
      if (!o || c.league === 'outside' || (origin && o !== origin)) return
      n++; counts.set(`${o}|${c.league}`, (counts.get(`${o}|${c.league}`) ?? 0) + 1)
    })
    const byO = new Map<string, number>(); counts.forEach((v, k) => byO.set(k.split('|')[0], (byO.get(k.split('|')[0]) ?? 0) + v))
    const merged = new Map<string, number>()
    counts.forEach((v, k) => { const [o, l] = k.split('|'); const key = `${origin || (byO.get(o) ?? 0) > 1 ? o : 'OTHER'}|${l}`; merged.set(key, (merged.get(key) ?? 0) + v) })
    const tot = new Map<string, number>(); const lt = new Map<string, number>()
    merged.forEach((v, k) => { const [o, l] = k.split('|'); tot.set(o, (tot.get(o) ?? 0) + v); lt.set(l, (lt.get(l) ?? 0) + v) })
    const os = [...tot.keys()].sort((a, b) => (a === 'OTHER' ? 1 : b === 'OTHER' ? -1 : (tot.get(b) ?? 0) - (tot.get(a) ?? 0)))
    const ls = [...lt.keys()].sort((a, b) => (lt.get(b) ?? 0) - (lt.get(a) ?? 0))
    const nodes = [...os.map((o) => ({ name: `${o === 'OTHER' ? (it ? 'Altri paesi' : 'Other countries') : country(o, lang)} (${tot.get(o)})` })), ...ls.map((l) => ({ name: `${leagueById[l]?.name} (${lt.get(l)})` }))]
    const links = [...merged.entries()].map(([k, v]) => { const [o, l] = k.split('|'); return { source: os.indexOf(o), target: os.length + ls.indexOf(l), value: v } })
    return { sankey: { nodes, links }, n }
  }, [lang, origin])
  if (!sankey.links.length) return <p className="px-5 py-8 text-sm text-muted">{it ? 'Nessun club controllato da questo paese.' : 'No clubs controlled from this country.'}</p>
  return (
    <div className="px-5 py-4">
      <SankeyValueSuffix.Provider value={it ? ' club' : ' clubs'}>
        <SankeyChart key={lang + (origin ?? '')} data={sankey} aspectRatio={origin ? '16 / 6' : '16 / 9'} nodePadding={16}>
          <SankeyLink /><SankeyNode showValueLabels={false} /><SankeyTooltip />
        </SankeyChart>
      </SankeyValueSuffix.Provider>
      <p className="mt-2 text-[11px] text-muted">{it ? `Club controllati, dal paese del proprietario finale al campionato. ${n} club. I paesi con un solo club sono in “Altri paesi”.` : `Clubs controlled, from the ultimate owner's country to the league. ${n} clubs. Countries with a single club are grouped as "Other countries".`}</p>
    </div>
  )
}

export function CountriesPage() {
  const { lang } = useLang()
  const it = lang === 'it'
  const { rows } = useCountryStats()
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
      <Panel title={it ? 'Flussi di controllo' : 'Control flows'}><Flows /></Panel>
      <Panel title={it ? 'Elenco paesi' : 'Country directory'} className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-[13px]">
            <thead className="sticky top-0 border-b border-line bg-white"><tr>
              <Th k="iso">{it ? 'Paese' : 'Country'}</Th><Th k="out" right>{it ? 'Club controllati all’estero' : 'Clubs controlled abroad'}</Th><Th k="inn" right>{it ? 'Club controllati da esteri' : 'Clubs controlled from abroad'}</Th><Th k="dom" right>{it ? 'In patria' : 'Domestic'}</Th>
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
        <p className="border-t border-line px-4 py-2.5 text-[11px] text-muted">{it ? 'I valori in euro includono solo le operazioni transfrontaliere con prezzo in euro riportato dalle fonti.' : 'Euro values only include cross-border deals with a euro price reported by sources.'}</p>
      </Panel>
    </div>
  )
}

export function CountryPage({ iso }: { iso: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const { rows, prof } = useCountryStats()
  const r = rows.find((x) => x.iso === iso) ?? { iso, out: 0, inn: 0, dom: 0, outEur: 0, inEur: 0, leagues: 0 }
  const role = r.out && r.inn ? (it ? 'Origine e destinazione' : 'Mixed') : r.out ? (it ? 'Origine del capitale' : 'Capital origin') : r.inn ? (it ? 'Destinazione del capitale' : 'Capital destination') : '—'
  const hostLeagues = leagues.filter((l) => l.country && nation(l.country) === iso && clubs.some((c) => c.league === l.id))
  const linked = prof.filter(({ p, home }) => p.origin === iso || home === iso)
  const share = (xs: typeof prof, f: (x: (typeof prof)[number]) => boolean) => (xs.length ? xs.filter(f).length / xs.length : 0)
  const Bar = ({ v, color }: { v: number; color: string }) => (
    <div className="flex items-center gap-2"><span className="h-1.5 w-24 rounded-full bg-canvas"><span className="block h-1.5 rounded-full" style={{ width: `${v * 100}%`, background: color }} /></span><span className="num w-9 text-right text-[12px]">{Math.round(v * 100)}%</span></div>
  )
  return (
    <div>
      <div className="mb-8 border-b border-line pb-6">
        <Label>{iso} · {role}</Label>
        <h1 className="mt-2 text-[40px] font-medium leading-none tracking-[-0.04em]">{country(iso, lang)}</h1>
        <dl className="mt-6 grid max-w-3xl grid-cols-3 border border-line">
          {[[it ? 'Uscita' : 'Outbound', r.outEur, FLOW_OUT], [it ? 'Entrata' : 'Inbound', r.inEur, FLOW_IN], [it ? 'Saldo' : 'Net', r.outEur - r.inEur, '#0A0A0A']].map(([l, v, col], i) => (
            <div key={String(l)} className={`px-5 py-4 ${i ? 'border-l border-line' : ''}`}><Label>{l as string}</Label><div className="mt-1 text-[28px] font-medium tracking-[-0.03em]" style={{ color: col as string }}>{v ? `${(v as number) < 0 ? '−' : ''}${fmtEur(Math.abs(v as number))}` : '—'}</div></div>
          ))}
        </dl>
        <p className="mt-2 text-[11px] text-muted">{it ? 'Operazioni transfrontaliere con prezzo in euro riportato dalle fonti.' : 'Cross-border deals with a euro price reported by sources.'} · {r.out} {it ? 'club controllati all’estero' : 'clubs controlled abroad'} · {r.inn} {it ? 'club controllati da esteri' : 'clubs controlled from abroad'}</p>
      </div>
      <div className="grid grid-cols-12 gap-6">
        <Panel title={it ? 'Dove va il capitale di questo paese' : 'Where this country’s capital goes'} className="col-span-12"><Flows origin={iso} /></Panel>
        {hostLeagues.length > 0 && (
          <Panel title={it ? 'Esposizione dei campionati' : 'League exposure'} className="col-span-12">
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-[13px]">
                <thead className="border-b border-line font-mono text-[11px] uppercase tracking-[0.04em] text-muted"><tr>
                  {[it ? 'Campionato' : 'League', 'Clubs', it ? 'Controllo estero' : 'Foreign-controlled', it ? 'Capitale USA' : 'US capital', it ? 'Fondi' : 'Funds', it ? 'Legati a Stati' : 'State-linked'].map((h) => <th key={h} className="px-4 py-2.5 text-left font-normal">{h}</th>)}
                </tr></thead>
                <tbody>
                  {hostLeagues.map((l) => {
                    const xs = prof.filter(({ c }) => c.league === l.id)
                    return (
                      <tr key={l.id} className="border-b border-line">
                        <td className="px-4 py-3">{l.name}</td><td className="num px-4 py-3">{xs.length}</td>
                        <td className="px-4 py-3"><Bar v={share(xs, (x) => x.p.foreign)} color="#0A0A0A" /></td>
                        <td className="px-4 py-3"><Bar v={share(xs, (x) => x.p.origin === 'USA')} color={TYPE_COLOR.us_sports_group} /></td>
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
                {['Club', it ? 'Campionato' : 'League', it ? 'Ruolo del capitale' : 'Capital role', it ? 'Controllante' : 'Controller', it ? 'Tipo' : 'Type', it ? 'Quota' : 'Stake', ''].map((h) => <th key={h} className="px-4 py-2.5 text-left font-normal">{h}</th>)}
              </tr></thead>
              <tbody>
                {linked.map(({ c, p, home }) => {
                  const roleTxt = p.origin === iso && home === iso ? (it ? 'In patria' : 'Domestic') : p.origin === iso ? (it ? `Investito in ${country(home, lang)}` : `Invested in ${country(home, lang)}`) : (it ? `Da ${country(p.origin, lang)}` : `From ${country(p.origin, lang)}`)
                  return (
                    <tr key={c.id} className="border-b border-line hover:bg-canvas">
                      <td className="px-4 py-2.5"><EntityLink href={`#/club/${c.id}`}>{c.name}</EntityLink></td>
                      <td className="px-4 py-2.5 text-muted">{leagueById[c.league]?.name}</td>
                      <td className="px-4 py-2.5" style={{ color: p.origin === iso && home !== iso ? FLOW_OUT : home === iso && p.origin !== iso ? FLOW_IN : undefined }}>{roleTxt}</td>
                      <td className="px-4 py-2.5">{p.direct ? <EntityLink href={`#/owner/${p.direct.id}`}>{p.direct.name.split(' (')[0]}</EntityLink> : '—'}</td>
                      <td className="px-4 py-2.5"><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: TYPE_COLOR[p.top?.type ?? 'other'] }} />{p.top ? TYPE[p.top.type]?.[lang] : '—'}</td>
                      <td className="num px-4 py-2.5">{p.stake ? fmtPct(p.stake.pct) : '—'}</td>
                      <td className="px-4 py-2.5">{p.stake && <Provenance title={c.name} sources={p.stake.sources} confidence={p.stake.confidence} verification={p.stake.verification} />}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  )
}
