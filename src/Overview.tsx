import { useEffect, useMemo, useRef, useState } from 'react'
import WorldMap from '@/WorldMap'
import { clubs, owners, deals, leagues, clubById, ownerById, clubProfile, fmtEur, type Deal } from '@/lib/atlas'
import { useLang, country, COUNTRY } from '@/lib/i18n'

/** Counts up once when visible; jumps straight to the value with reduced motion. */
function useCountUp(target: number) {
  const [v, setV] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setV(target); return }
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now(), dur = 900
      const step = (t: number) => { const p = Math.min(1, (t - t0) / dur); setV(Math.round(target * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step) }
      raf = requestAnimationFrame(step)
    })
    if (ref.current) io.observe(ref.current)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [target])
  return { v, ref }
}

function Kpi({ n, label }: { n: number; label: string }) {
  const { v, ref } = useCountUp(n)
  return (
    <div ref={ref} className="border-l border-line pl-5 first:border-l-0 first:pl-0">
      <div className="font-display text-5xl font-semibold tracking-tight tabular-nums text-ink md:text-6xl">{v.toLocaleString('en')}</div>
      <div className="mt-2 text-sm text-muted">{label}</div>
    </div>
  )
}

type Hit = { kind: string; label: string; sub: string; href: string }

function Search() {
  const { lang } = useLang()
  const it = lang === 'it'
  const [q, setQ] = useState('')
  const index: Hit[] = useMemo(() => [
    ...clubs.map((c) => ({ kind: it ? 'Club' : 'Club', label: c.name, sub: `${leagues.find((l) => l.id === c.league)?.name ?? ''} · ${clubProfile(c).direct?.name ?? '—'}`, href: `#/club/${c.id}` })),
    ...owners.map((o) => ({ kind: it ? 'Investitore' : 'Investor', label: o.name, sub: country(o.ubo_country, lang), href: `#/owner/${o.id}` })),
    ...Object.keys(COUNTRY).map((k) => ({ kind: it ? 'Paese' : 'Country', label: country(k, lang), sub: k, href: `#/countries` })),
  ], [lang])
  const hits = q.trim().length < 2 ? [] : index.filter((h) => h.label.toLowerCase().includes(q.toLowerCase())).slice(0, 8)
  return (
    <div className="relative max-w-2xl">
      <div className="flex items-center rounded-md border border-ink/80 bg-white shadow-[0_1px_0_rgba(0,0,0,0.04)] focus-within:ring-2 focus-within:ring-lime">
        <input
          value={q} onChange={(e) => setQ(e.target.value)}
          placeholder={it ? 'Cerca un club, un investitore o un paese — es. Milan, PIF, Stati Uniti' : 'Search a club, investor or country — e.g. Milan, PIF, United States'}
          className="w-full bg-transparent px-4 py-3.5 text-base text-ink outline-none placeholder:text-muted/80"
          aria-label="Search"
        />
        <span className="m-1.5 rounded bg-lime px-3 py-2 font-mono text-xs text-ink">{it ? 'CERCA' : 'SEARCH'}</span>
      </div>
      {hits.length > 0 && (
        <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-md border border-line bg-white shadow-lg">
          {hits.map((h) => (
            <li key={h.href + h.label}>
              <a href={h.href} className="flex items-baseline justify-between gap-4 px-4 py-2.5 hover:bg-paper">
                <span className="text-ink">{h.label} <span className="text-sm text-muted">· {h.sub}</span></span>
                <span className="font-mono text-[11px] uppercase text-muted">{h.kind}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const Eyebrow = ({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) =>
  <div className={`font-mono text-xs tracking-wide ${dark ? 'text-lime' : 'text-petrol'}`}>{children}</div>

function priceLabel(d: Deal) {
  if (d.price_eur) return fmtEur(d.price_eur)
  const po = (d as Deal & { price_original?: { amount: number | null; currency: string | null } }).price_original
  if (po?.amount && po.currency) return `${po.currency} ${(po.amount / 1e6).toLocaleString('en', { maximumFractionDigits: 1 })}m`
  return 'n.d.'
}

export default function Overview() {
  const { lang } = useLang()
  const it = lang === 'it'
  const leaguesCovered = new Set(clubs.filter((c) => c.league !== 'outside').map((c) => c.league)).size
  const origins = new Set(clubs.map((c) => clubProfile(c).origin).filter(Boolean)).size
  const latest = [...deals].filter((d) => d.date && d.buyer.length).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 8)

  return (
    <div>
      {/* Hero */}
      <section className="pb-16 pt-6 md:pb-20 md:pt-12">
        <Eyebrow>FOOTBALL OWNERSHIP · {it ? 'STAGIONE' : 'SEASON'} 2026-27</Eyebrow>
        <h1 className="mt-4 max-w-4xl font-display text-5xl font-semibold leading-[1.02] tracking-tight text-ink md:text-7xl">
          {it ? 'Chi possiede davvero il calcio.' : 'Who really owns football.'}
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">
          {it
            ? 'Proprietari, catene di controllo e operazioni dei club, risaliti fino al capitale che c’è dietro. Ogni dato ha una fonte e un livello di affidabilità.'
            : 'Owners, chains of control and deals for football clubs, traced back to the capital behind them. Every figure carries a source and a confidence grade.'}
        </p>
        <div className="mt-8"><Search /></div>
        <div className="mt-14 grid grid-cols-2 gap-y-8 md:grid-cols-5">
          <Kpi n={leaguesCovered} label={it ? 'campionati' : 'leagues'} />
          <Kpi n={clubs.length} label={it ? 'club' : 'clubs'} />
          <Kpi n={deals.length} label={it ? 'operazioni' : 'deals'} />
          <Kpi n={owners.length} label={it ? 'investitori' : 'investors'} />
          <Kpi n={origins} label={it ? 'paesi d’origine del capitale' : 'countries of capital origin'} />
        </div>
      </section>

      {/* Dark band: capital balance */}
      <section className="relative left-1/2 right-1/2 -mx-[50vw] w-screen bg-band py-16 text-white md:py-20">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <Eyebrow dark>CAPITAL BALANCE</Eyebrow>
          <h2 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight md:text-5xl">
            {it ? 'Chi esporta capitale nel calcio, e chi lo importa.' : 'Who exports capital into football, and who imports it.'}
          </h2>
          <p className="mt-4 max-w-2xl text-white/70">
            {it
              ? 'Quanto ogni paese ha speso per comprare club all’estero, meno quanto investitori stranieri hanno speso per i suoi. Clicca un paese per le singole operazioni.'
              : 'What each country has spent buying clubs abroad, minus what foreign investors have spent on its own. Click a country for the individual deals.'}
          </p>
          <div className="mt-10"><WorldMap dark /></div>
        </div>
      </section>

      {/* Latest deals register */}
      <section className="py-16 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>LATEST DEALS</Eyebrow>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink md:text-4xl">{it ? 'Le ultime operazioni' : 'The latest deals'}</h2>
          </div>
          <a href="#/clubs" className="text-sm text-petrol underline underline-offset-4">{it ? 'Tutti i club →' : 'All clubs →'}</a>
        </div>
        <div className="mt-8 overflow-x-auto rounded-md border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line font-mono text-[11px] uppercase tracking-wide text-muted">
              <tr>{(it ? ['Data', 'Club', 'Compratore', 'Origine', 'Quota', 'Prezzo'] : ['Date', 'Club', 'Buyer', 'Origin', 'Stake', 'Price']).map((h, i) =>
                <th key={h} className={`px-4 py-3 font-normal ${i >= 4 ? 'text-right' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {latest.map((d) => {
                const b = ownerById[d.buyer[0]]
                return (
                  <tr key={d.id} className="hover:bg-paper">
                    <td className="px-4 py-3 font-mono text-muted">{String(d.date).slice(0, 7).replace('-', '/')}</td>
                    <td className="px-4 py-3"><a className="text-ink underline decoration-line underline-offset-4 hover:decoration-petrol" href={`#/club/${d.club}`}>{clubById[d.club]?.name}</a></td>
                    <td className="px-4 py-3 text-ink">{b ? <a className="hover:underline" href={`#/owner/${b.id}`}>{b.name.split(' (')[0]}</a> : '—'}</td>
                    <td className="px-4 py-3 text-muted">{b ? country(b.ubo_country, lang) : '—'}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{d.stake_pct != null ? `${d.stake_pct}%` : 'n.d.'}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{priceLabel(d)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
