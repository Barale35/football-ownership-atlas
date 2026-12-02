import { useEffect, useMemo, useState } from 'react'
import WorldMap from '@/WorldMap'
import { SankeyChart, SankeyLink, SankeyNode, SankeyTooltip, SankeyValueSuffix } from '@/components/charts/sankey'
import {
  clubs, clubById, ownerById, stadiumById, leagueById, deals, clubProfile, history, chain, currentStakes,
  portfolio, recentChanges, sourceHost, fmtYear, fmtPct, fmtEur, owners, type Stake, type Club,
} from '@/lib/atlas'
import { LangCtx, useLang, tr, TYPE, STADIUM, country, type Lang, type Key } from '@/lib/i18n'

function useRoute() {
  const [h, setH] = useState(() => window.location.hash.slice(1) || '/')
  useEffect(() => {
    const f = () => { setH(window.location.hash.slice(1) || '/'); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return h.split('/').filter(Boolean)
}

const T = ({ k }: { k: Key }) => { const { lang } = useLang(); return <>{tr(k, lang)}</> }
const A = ({ to, children, className = '' }: { to: string; children: React.ReactNode; className?: string }) =>
  <a href={`#${to}`} className={`text-ink underline decoration-line underline-offset-4 hover:decoration-accent ${className}`}>{children}</a>

function Grade({ s }: { s: Pick<Stake, 'confidence' | 'verification' | 'sources'> }) {
  const { lang } = useLang()
  const title = `${s.verification === 'verified' ? tr('verified', lang) : tr('to_verify', lang)} · ${s.sources.map(sourceHost).join(', ') || '—'}`
  return (
    <span title={title} className={`ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-sm border px-1 font-mono text-[11px] align-middle ${s.verification === 'verified' ? 'border-ink/30 text-ink' : 'border-dashed border-ink/30 text-muted'}`}>
      {s.confidence}{s.verification !== 'verified' && '?'}
    </span>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  const { lang, setLang } = useLang()
  const route = useRoute()
  const nav: [string, Key][] = [['/', 'nav_home'], ['/clubs', 'nav_clubs'], ['/owners', 'nav_owners'], ['/countries', 'nav_countries'], ['/methodology', 'nav_method']]
  return (
    <div className="mx-auto max-w-6xl px-5 md:px-8">
      <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-ink py-5">
        <a href="#/" className="font-serif text-2xl text-ink">Football Atlas</a>
        <nav className="flex flex-wrap items-center gap-5 text-sm">
          {nav.map(([to, k]) => {
            const active = (to === '/' && route.length === 0) || (to !== '/' && `/${route[0]}`.startsWith(to))
            return <a key={to} href={`#${to}`} className={active ? 'text-ink border-b border-accent pb-0.5' : 'text-muted hover:text-ink'}><T k={k} /></a>
          })}
          <span className="ml-2 flex overflow-hidden rounded-sm border border-line font-mono text-xs">
            {(['en', 'it'] as Lang[]).map((l) => (
              <button key={l} onClick={() => setLang(l)} className={`px-2 py-1 ${lang === l ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}>{l.toUpperCase()}</button>
            ))}
          </span>
        </nav>
      </header>
      <main className="py-10">{children}</main>
      <footer className="border-t border-line py-6 text-sm text-muted flex flex-wrap justify-between gap-3">
        <span><T k="footer" /></span>
        <span><T k="newsletter" /></span>
      </footer>
    </div>
  )
}

function Home() {
  const { lang } = useLang()
  const it = lang === 'it'
  const full = [...new Set(clubs.filter((c) => c.coverage === 'full' && leagueById[c.league].tier === 1).map((c) => c.league))]
  const stats = full.map((l) => {
    const xs = clubs.filter((c) => c.league === l).map((c) => clubProfile(c))
    return { l, n: xs.length, foreign: xs.filter((p) => p.foreign).length, us: xs.filter((p) => p.origin === 'USA').length,
      funds: xs.filter((p) => p.top?.type === 'private_equity').length, state: xs.filter((p) => p.top?.type === 'state_linked').length }
  })
  const { sankey, sankeyN } = useMemo(() => {
    const counts = new Map<string, number>()
    let n = 0
    clubs.forEach((c) => {
      const p = clubProfile(c)
      if (!p.origin || c.league === 'outside') return
      n++
      const k = `${p.origin}|${c.league}`
      counts.set(k, (counts.get(k) ?? 0) + 1)
    })
    // Countries with a single club are grouped as "Other countries" to keep the chart readable
    const byOrigin = new Map<string, number>()
    counts.forEach((v, k) => { const o = k.split('|')[0]; byOrigin.set(o, (byOrigin.get(o) ?? 0) + v) })
    const merged = new Map<string, number>()
    counts.forEach((v, k) => { const [o, l] = k.split('|'); const key = `${(byOrigin.get(o) ?? 0) > 1 ? o : 'OTHER'}|${l}`; merged.set(key, (merged.get(key) ?? 0) + v) })
    const totals = new Map<string, number>()
    merged.forEach((v, k) => { const o = k.split('|')[0]; totals.set(o, (totals.get(o) ?? 0) + v) })
    const origins = [...totals.keys()].sort((a, b) => (a === 'OTHER' ? 1 : b === 'OTHER' ? -1 : (totals.get(b) ?? 0) - (totals.get(a) ?? 0)))
    const lt = new Map<string, number>()
    merged.forEach((v, k) => { const l = k.split('|')[1]; lt.set(l, (lt.get(l) ?? 0) + v) })
    const lgs = [...lt.keys()].sort((a, b) => (lt.get(b) ?? 0) - (lt.get(a) ?? 0))
    const label = (o: string) => (o === 'OTHER' ? (lang === 'it' ? 'Altri paesi' : 'Other countries') : country(o, lang))
    const nodes = [...origins.map((o) => ({ name: `${label(o)} (${totals.get(o)})` })), ...lgs.map((l) => ({ name: `${leagueById[l].name} (${lt.get(l)})` }))]
    const links = [...merged.entries()].map(([k, v]) => { const [o, l] = k.split('|'); return { source: origins.indexOf(o), target: origins.length + lgs.indexOf(l), value: v } })
    return { sankey: { nodes, links }, sankeyN: n }
  }, [lang])
  const cols: [keyof (typeof stats)[number], string][] = [['foreign', it ? 'Controllati dall’estero' : 'Controlled from abroad'], ['us', it ? 'Capitale USA' : 'US capital'], ['funds', it ? 'Fondi d’investimento' : 'Investment funds'], ['state', it ? 'Legati a uno Stato' : 'State-linked']]
  return (
    <div className="space-y-16">
      <section className="max-w-3xl">
        <p className="font-serif text-3xl leading-snug text-ink md:text-4xl"><T k="lead" /></p>
      </section>
      <section>
        <h2 className="font-serif text-2xl text-ink">{it ? 'La bilancia dei capitali' : 'The balance of capital'}</h2>
        <p className="mt-2 max-w-3xl text-muted">{it
          ? 'Quanto ogni paese ha speso per comprare quote di club all’estero, meno quanto investitori stranieri hanno speso per comprare i suoi club. Verde: il paese esporta capitale nel calcio. Ocra: lo importa. Clicca un paese per vedere le singole operazioni.'
          : 'How much each country has spent buying stakes in clubs abroad, minus what foreign investors have spent buying its clubs. Green: the country exports capital into football. Ochre: it imports it. Click a country to see the individual deals.'}</p>
        <div className="mt-6"><WorldMap /></div>
      </section>
      <section>
        <h2 className="font-serif text-2xl text-ink"><T k="flows_title" /></h2>
        <p className="mt-2 max-w-3xl text-muted">{it
          ? `Ogni banda collega il paese del proprietario finale (a sinistra) al campionato del club (a destra). Lo spessore è il numero di club controllati; il numero tra parentesi è il conteggio. I paesi con un solo club sono raggruppati in “Altri paesi”. Costruito su ${sankeyN} club tracciati.`
          : `Each band links the country of the ultimate owner (left) to the club's league (right). Its thickness is the number of clubs controlled; the number in brackets is the count. Countries with a single club are grouped under “Other countries”. Built on ${sankeyN} tracked clubs.`}</p>
        <div className="mt-6 rounded-sm border border-line p-4">
          <SankeyValueSuffix.Provider value={it ? ' club' : ' clubs'}>
            <SankeyChart key={lang} data={sankey} aspectRatio="16 / 10" nodePadding={18}>
              <SankeyLink />
              <SankeyNode showValueLabels={false} />
              <SankeyTooltip formatValue={(v) => `${v} ${it ? 'club' : v === 1 ? 'club' : 'clubs'}`} />
            </SankeyChart>
          </SankeyValueSuffix.Provider>
        </div>
      </section>
      <section>
        <h2 className="font-serif text-2xl text-ink">{it ? 'I campionati in sintesi' : 'Leagues at a glance'}</h2>
        <table className="mt-4 w-full text-left text-sm">
          <thead className="border-b border-ink text-muted"><tr><th className="py-2 pr-4 font-normal"><T k="league" /></th>{cols.map(([k, l]) => <th key={k} className="py-2 pr-4 text-right font-normal">{l}</th>)}</tr></thead>
          <tbody className="divide-y divide-line font-mono tabular-nums">
            {stats.map((x) => (
              <tr key={x.l}><td className="py-2.5 pr-4 font-sans">{leagueById[x.l].name}</td>{cols.map(([k]) => <td key={k} className="pr-4 text-right">{x[k]}<span className="text-muted"> / {x.n}</span></td>)}</tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h2 className="font-serif text-2xl text-ink"><T k="recent_title" /></h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {recentChanges(8).map((s) => {
            const prev = history(s.target).find((h) => h.end && h.end === s.start) ?? history(s.target).find((h) => h.end)
            return (
              <li key={s.id} className="grid grid-cols-[5rem_1fr] gap-4 py-3 text-sm md:grid-cols-[6rem_14rem_1fr]">
                <span className="font-mono text-muted">{fmtYear(s.start)}</span>
                <A to={`/club/${s.target}`}>{clubById[s.target].name}</A>
                <span className="col-span-2 text-ink md:col-span-1">
                  {prev && <><span className="text-muted">{ownerById[prev.owner].name}</span> → </>}
                  <A to={`/owner/${s.owner}`}>{ownerById[s.owner].name}</A>
                  <Grade s={s} />
                </span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

const sel = 'rounded-sm border border-line bg-paper px-2 py-1.5 text-sm text-ink'

function ClubsPage() {
  const { lang } = useLang()
  const [lg, setLg] = useState('all'); const [org, setOrg] = useState('all'); const [q, setQ] = useState('')
  const rows = clubs.map((c) => ({ c, p: clubProfile(c) }))
  const origins = [...new Set(rows.map((r) => r.p.origin).filter(Boolean))] as string[]
  const shown = rows.filter((r) => (lg === 'all' || r.c.league === lg) && (org === 'all' || r.p.origin === org) &&
    (!q || `${r.c.name} ${r.p.direct?.name} ${r.p.top?.name}`.toLowerCase().includes(q.toLowerCase())))
  return (
    <div>
      <h1 className="font-serif text-3xl text-ink"><T k="nav_clubs" /></h1>
      <div className="mt-6 flex flex-wrap gap-3">
        <select className={sel} value={lg} onChange={(e) => setLg(e.target.value)}>
          <option value="all"><T k="league" />: <T k="all" /></option>
          {[...new Set(clubs.map((c) => c.league))].map((l) => <option key={l} value={l}>{leagueById[l].name}</option>)}
        </select>
        <select className={sel} value={org} onChange={(e) => setOrg(e.target.value)}>
          <option value="all"><T k="origin" />: <T k="all" /></option>
          {origins.map((o) => <option key={o} value={o}>{country(o, lang)}</option>)}
        </select>
        <input className={`${sel} min-w-64`} placeholder={tr('search', lang)} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink text-muted">
            <tr>{(['club', 'league', 'owner', 'type', 'origin', 'stadium_owned', 'coverage'] as Key[]).map((k) => <th key={k} className="py-2 pr-4 font-normal"><T k={k} /></th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map(({ c, p }) => (
              <tr key={c.id}>
                <td className="py-2.5 pr-4"><A to={`/club/${c.id}`}>{c.name}</A></td>
                <td className="pr-4 text-muted">{leagueById[c.league].name}</td>
                <td className="pr-4">{p.direct ? <A to={`/owner/${p.direct.id}`}>{p.direct.name}</A> : '—'}{p.stake && <Grade s={p.stake} />}</td>
                <td className="pr-4 text-muted">{p.top ? TYPE[p.top.type]?.[lang] ?? p.top.type : '—'}</td>
                <td className="pr-4">{country(p.origin, lang)}</td>
                <td className="pr-4 text-muted">{c.stadium ? (STADIUM[stadiumById[c.stadium].club_owned]?.[lang] ?? '—') : '—'}</td>
                <td className="font-mono text-xs text-muted">{c.coverage}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Fact({ k, v }: { k: Key; v: React.ReactNode }) {
  return <div><dt className="text-xs text-muted"><T k={k} /></dt><dd className="mt-1 font-mono tabular-nums text-ink">{v}</dd></div>
}

function ClubPage({ id }: { id: string }) {
  const { lang } = useLang()
  const c: Club | undefined = clubById[id]
  if (!c) return <p>Not found.</p>
  const p = clubProfile(c)
  const s = c.stadium ? stadiumById[c.stadium] : null
  const hist = history(c.id)
  const cd = deals.filter((d) => d.club === c.id)
  return (
    <div className="space-y-12">
      <header>
        <p className="text-sm text-muted">{leagueById[c.league].name} · {c.city} · {country(c.country, lang)}</p>
        <h1 className="mt-1 font-serif text-4xl text-ink">{c.name}</h1>
        {c.coverage === 'base' && <p className="mt-3 text-sm text-muted"><T k="base_note" /></p>}
      </header>
      {s && (
        <section>
          <h2 className="font-serif text-xl text-ink"><T k="stadium" />: {s.name}</h2>
          <dl className="mt-4 grid grid-cols-2 gap-6 border-y border-line py-4 md:grid-cols-4">
            <Fact k="stadium_owned" v={STADIUM[s.club_owned]?.[lang] ?? 'n.d.'} />
            <Fact k="capacity" v={s.capacity ? s.capacity.toLocaleString('en') : 'n.d.'} />
            <Fact k="opened" v={s.opened ?? 'n.d.'} />
            <Fact k="owned_by" v={({ club: { en: 'Club', it: 'Club' }, municipality: { en: 'Municipality', it: 'Comune' }, state: { en: 'State', it: 'Stato' }, corporate: { en: 'Owner’s company', it: 'Società del proprietario' }, other: { en: 'Third party', it: 'Terzi' } } as Record<string, { en: string; it: string }>)[s.owner_type]?.[lang] ?? s.owner_type} />
          </dl>
          {(s.note[lang] || s.note.en) && <p className="mt-2 text-sm text-muted">{(s.note[lang] || s.note.en)}{s.verification !== 'verified' && ` (${tr('to_verify', lang)})`}</p>}
        </section>
      )}
      {p.direct && (
        <section>
          <h2 className="font-serif text-xl text-ink"><T k="chain_title" /></h2>
          <ol className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <li className="rounded-sm border border-ink px-3 py-2">{c.name}</li>
            {chain(p.direct.id).map((o, i) => {
              const link = i === 0 ? p.stake : currentStakes('owner', chain(p.direct!.id)[i - 1].id).find((x) => x.control)
              return (
                <li key={o.id} className="flex items-center gap-2">
                  <span className="text-muted">← {link && fmtPct(link.pct)}</span>
                  <A to={`/owner/${o.id}`} className="rounded-sm border border-line px-3 py-2 no-underline">{o.name} <span className="text-muted">· {country(o.ubo_country, lang)}</span></A>
                </li>
              )
            })}
          </ol>
          {(p.top?.note[lang] || p.top?.note.en) && <p className="mt-3 max-w-3xl text-sm text-muted">{(p.top.note[lang] || p.top.note.en)}</p>}
        </section>
      )}
      <section>
        <h2 className="font-serif text-xl text-ink"><T k="history_title" /></h2>
        <ol className="mt-4 border-l border-ink pl-6">
          {hist.map((h) => (
            <li key={h.id} className="relative pb-5">
              <span className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border border-ink ${h.end ? 'bg-paper' : 'bg-accent'}`} />
              <div className="font-mono text-xs text-muted">{fmtYear(h.start)} – {h.end ? fmtYear(h.end) : tr('present', lang)}</div>
              <div className="mt-0.5 text-ink"><A to={`/owner/${h.owner}`}>{ownerById[h.owner].name}</A>
                <span className="ml-2 text-sm text-muted">{fmtPct(h.pct)}{h.vehicle && ` · ${h.vehicle}`}{!h.control && ` · ${lang === 'it' ? 'minoranza' : 'minority'}`}</span><Grade s={h} /></div>
            </li>
          ))}
        </ol>
      </section>
      {cd.length > 0 && (
        <section>
          <h2 className="font-serif text-xl text-ink"><T k="deals_title" /></h2>
          {cd.map((d) => (
            <dl key={d.id} className="mt-4 grid grid-cols-2 gap-6 border-y border-line py-4 md:grid-cols-4">
              <Fact k="opened" v={d.date} />
              <Fact k="stake" v={fmtPct(d.stake_pct)} />
              <Fact k="price" v={fmtEur(d.price_eur)} />
              <Fact k="implied" v={fmtEur(d.implied_value_eur)} />
              <p className="col-span-full text-sm text-muted">{(d.note[lang] || d.note.en)} <Grade s={{ confidence: d.confidence as 'B', verification: ((d as { verification?: string }).verification ?? 'verified') as 'verified', sources: d.sources }} /></p>
            </dl>
          ))}
        </section>
      )}
      <p className="text-sm text-muted"><T k="financials_soon" /></p>
    </div>
  )
}

function OwnersPage() {
  const { lang } = useLang()
  const rows = owners.map((o) => ({ o, cur: portfolio(o.id).filter((s) => !s.end && s.target_type === 'club') })).filter((r) => r.cur.length || currentStakes('owner', r.o.id).length || portfolio(r.o.id).some((s) => s.target_type === 'owner' && !s.end))
  return (
    <div>
      <h1 className="font-serif text-3xl text-ink"><T k="nav_owners" /></h1>
      <table className="mt-6 w-full text-left text-sm">
        <thead className="border-b border-ink text-muted"><tr>{(['owner', 'type', 'origin', 'portfolio'] as Key[]).map((k) => <th key={k} className="py-2 pr-4 font-normal"><T k={k} /></th>)}</tr></thead>
        <tbody className="divide-y divide-line">
          {rows.sort((a, b) => b.cur.length - a.cur.length).map(({ o, cur }) => (
            <tr key={o.id}>
              <td className="py-2.5 pr-4"><A to={`/owner/${o.id}`}>{o.name}</A></td>
              <td className="pr-4 text-muted">{TYPE[o.type]?.[lang] ?? o.type}</td>
              <td className="pr-4">{country(o.ubo_country, lang)}</td>
              <td className="text-muted">{cur.map((s) => clubById[s.target]?.name).join(', ') || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function OwnerPage({ id }: { id: string }) {
  const { lang } = useLang()
  const o = ownerById[id]
  if (!o) return <p>Not found.</p>
  const pf = portfolio(o.id).sort((a, b) => Number(!!a.end) - Number(!!b.end) || (b.start ?? '').localeCompare(a.start ?? ''))
  const holders = currentStakes('owner', o.id)
  return (
    <div className="space-y-10">
      <header>
        <p className="text-sm text-muted">{TYPE[o.type]?.[lang] ?? o.type} · {country(o.hq_country, lang)}{o.ubo_country !== o.hq_country && ` → ${country(o.ubo_country, lang)}`}</p>
        <h1 className="mt-1 font-serif text-4xl text-ink">{o.name}</h1>
        {(o.note[lang] || o.note.en) && <p className="mt-3 max-w-3xl text-muted">{(o.note[lang] || o.note.en)}</p>}
      </header>
      {holders.length > 0 && (
        <section>
          <h2 className="font-serif text-xl text-ink"><T k="shareholders" /></h2>
          <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
            {holders.map((h) => <li key={h.id} className="flex justify-between py-2.5"><A to={`/owner/${h.owner}`}>{ownerById[h.owner].name}</A><span className="font-mono">{fmtPct(h.pct)}<Grade s={h} /></span></li>)}
          </ul>
        </section>
      )}
      <section>
        <h2 className="font-serif text-xl text-ink"><T k="portfolio" /></h2>
        <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
          {pf.map((s) => {
            const name = s.target_type === 'club' ? clubById[s.target]?.name : ownerById[s.target]?.name
            return (
              <li key={s.id} className="grid grid-cols-[1fr_auto] gap-3 py-2.5 md:grid-cols-[1fr_8rem_10rem]">
                <A to={`/${s.target_type}/${s.target}`}>{name}</A>
                <span className="font-mono">{fmtPct(s.pct)}</span>
                <span className="font-mono text-muted">{fmtYear(s.start)} – {s.end ? fmtYear(s.end) : tr('present', lang)}<Grade s={s} /></span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

function CountriesPage() {
  const { lang } = useLang()
  const groups = new Map<string, { c: Club; owner: string }[]>()
  clubs.forEach((c) => { const p = clubProfile(c); if (p.origin) groups.set(p.origin, [...(groups.get(p.origin) ?? []), { c, owner: p.top!.name }]) })
  const sorted = [...groups.entries()].sort((a, b) => b[1].length - a[1].length)
  const max = sorted[0]?.[1].length ?? 1
  return (
    <div>
      <h1 className="font-serif text-3xl text-ink"><T k="nav_countries" /></h1>
      <p className="mt-2 max-w-3xl text-muted">{lang === 'it' ? 'Club tracciati raggruppati per paese del proprietario finale, risalendo la catena di controllo (es. Palermo → City Football Group → Abu Dhabi United Group → Emirati).' : 'Tracked clubs grouped by the country of the ultimate owner, following the chain of control (e.g. Palermo → City Football Group → Abu Dhabi United Group → UAE).'}</p>
      <div className="mt-8 space-y-6">
        {sorted.map(([o, xs]) => (
          <section key={o} className="grid gap-3 border-t border-line pt-4 md:grid-cols-[14rem_1fr]">
            <div>
              <div className="font-serif text-xl text-ink">{country(o, lang)}</div>
              <div className="mt-2 h-1.5 bg-line"><div className="h-full bg-accent" style={{ width: `${(xs.length / max) * 100}%` }} /></div>
              <div className="mt-1 font-mono text-sm text-muted">{xs.length} <T k="clubs_n" /></div>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {xs.map(({ c, owner }) => <li key={c.id}><A to={`/club/${c.id}`}>{c.name}</A> <span className="text-muted">({owner.split(' (')[0]})</span></li>)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

function Method() {
  const { lang } = useLang()
  const it = lang === 'it'
  const P = ({ children }: { children: React.ReactNode }) => <p className="mt-3">{children}</p>
  return (
    <div className="max-w-3xl text-ink leading-relaxed">
      <h1 className="font-serif text-3xl"><T k="nav_method" /></h1>
      <h2 className="mt-8 font-serif text-xl">{it ? 'Cosa tracciamo' : 'What we track'}</h2>
      <P>{it ? 'Per ogni club: chi ne detiene il controllo oggi, con quale quota e attraverso quale veicolo, e chi l’ha controllato in passato. Ogni partecipazione ha una data di inizio e, quando si chiude, una data di fine: così la storia resta nel database e ogni nuovo cambio di proprietà si aggiunge senza cancellare nulla.' : 'For each club: who controls it today, with what stake and through which vehicle, and who controlled it before. Every holding has a start date and, once it ends, an end date, so history stays in the database and each new change of ownership is added without overwriting anything.'}</P>
      <P>{it ? 'L’origine del capitale è il paese del proprietario finale, ricostruito risalendo la catena di controllo, non il paese della società veicolo.' : 'Capital origin is the country of the ultimate owner, found by walking up the chain of control, not the country where the holding vehicle is registered.'}</P>
      <h2 className="mt-8 font-serif text-xl">{it ? 'Livelli di affidabilità' : 'Confidence grades'}</h2>
      <ul className="mt-3 space-y-1">
        <li><span className="font-mono">A</span> — {it ? 'documento ufficiale (bilancio, comunicato, registro).' : 'official document (accounts, filing, registry).'}</li>
        <li><span className="font-mono">B</span> — {it ? 'stampa o fonte di riferimento autorevole.' : 'reputable press or reference source.'}</li>
        <li><span className="font-mono">C</span> — {it ? 'stima o fonte singola.' : 'estimate or single source.'}</li>
        <li><span className="font-mono">?</span> — {it ? 'dato raccolto con fonti dall’agente ricercatore ma non ancora ricontrollato in modo indipendente: viene mostrato, ma va preso con cautela.' : 'gathered with sources by the research agent but not yet independently re-checked: shown, but handle with care.'}</li>
      </ul>
      <h2 className="mt-8 font-serif text-xl">{it ? 'Come viene aggiornato' : 'How it is updated'}</h2>
      <P>{it ? 'Ogni settimana un agente AI cerca nuove operazioni e propone le modifiche con le fonti. Nessuna modifica entra nel database senza la revisione di una persona. Le etichette come “legato a uno Stato” compaiono solo con una fonte documentata.' : 'Every week an AI agent looks for new transactions and proposes changes with their sources. No change enters the database without human review. Labels such as “state-linked” appear only with a documented source.'}</P>
      <h2 className="mt-8 font-serif text-xl">{it ? 'Note sulla copertura' : 'Coverage notes'}</h2>
      <P>{it ? 'Oggi: Serie A e Premier League 2026-27 con profilo completo, Championship con profilo base, più la rete di City Football Group. Le prime due divisioni dei grandi campionati, le prime leghe degli altri paesi europei e la MLS si aggiungono un campionato alla volta.' : 'Today: Serie A and Premier League 2026-27 with full profiles, the Championship with base profiles, plus the City Football Group network. The top two divisions of the big leagues, the other European top flights and MLS are added league by league.'}</P>
      <P>{it ? 'Profilo completo: proprietario, catena di controllo, storia, stadio. Profilo base: proprietario e origine del capitale.' : 'Full profile: owner, chain of control, history, stadium. Base profile: owner and capital origin.'}</P>
      <h2 className="mt-8 font-serif text-xl">{it ? 'Correzioni' : 'Corrections'}</h2>
      <P>{it ? 'Hai trovato un errore? Apri una segnalazione sul repository GitHub del progetto.' : 'Spotted an error? Open an issue on the project’s GitHub repository.'} <a className="underline underline-offset-4" href="https://github.com/Barale35/football-ownership-atlas/issues" target="_blank" rel="noreferrer">GitHub</a></P>
    </div>
  )
}

export default function App() {
  const [lang, setLangState] = useState<Lang>(() => { try { return (localStorage.getItem('lang') as Lang) || 'en' } catch { return 'en' } })
  const setLang = (l: Lang) => { setLangState(l); try { localStorage.setItem('lang', l) } catch { /* ignore */ } }
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const r = useRoute()
  const page = r[0] === 'clubs' ? <ClubsPage /> : r[0] === 'club' ? <ClubPage id={r[1]} /> : r[0] === 'owners' ? <OwnersPage />
    : r[0] === 'owner' ? <OwnerPage id={r[1]} /> : r[0] === 'countries' ? <CountriesPage /> : r[0] === 'methodology' ? <Method /> : <Home />
  return <LangCtx.Provider value={{ lang, setLang }}><Shell>{page}</Shell></LangCtx.Provider>
}
