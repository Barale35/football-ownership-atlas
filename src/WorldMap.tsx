import { useMemo, useState } from 'react'
import { feature } from 'topojson-client'
import type { FeatureCollection, Geometry } from 'geojson'
import world from 'world-atlas/countries-110m.json'
import { ChoroplethChart, ChoroplethFeatureComponent, ChoroplethTooltip } from '@/components/charts/choropleth'
import { deals, clubById, ownerById, ultimate, nation, fmtEur, stakes, type Deal } from '@/lib/atlas'
import { NUM_ISO } from '@/lib/iso'
import { useLang, country } from '@/lib/i18n'

type Flow = { d: Deal; from: string; to: string; eur: number }

/** Capital balance: money paid for club stakes, by country of the buyer's ultimate owner vs country of the club. */
function useFlows() {
  return useMemo(() => {
    const priced: Flow[] = []
    deals.forEach((d) => {
      const c = clubById[d.club]
      const b = d.buyer[0] && ownerById[d.buyer[0]] ? ultimate(d.buyer[0]) : undefined
      if (!c || !b || d.price_eur == null) return
      priced.push({ d, from: b.ubo_country, to: nation(c.country), eur: d.price_eur })
    })
    const changes = stakes.filter((s) => s.target_type === 'club' && s.control && s.start && s.start >= '2000').length
    return { priced, changes }
  }, [])
}

export default function WorldMap({ dark = false }: { dark?: boolean }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const { priced, changes } = useFlows()
  const cross = priced.filter((f) => f.from !== f.to)
  const outE = (iso: string) => cross.filter((f) => f.from === iso)
  const inE = (iso: string) => cross.filter((f) => f.to === iso)
  const sum = (xs: Flow[]) => xs.reduce((a, f) => a + f.eur, 0)
  const net = (iso: string) => sum(outE(iso)) - sum(inE(iso))

  const [sel, setSel] = useState<string>('USA')

  const data = useMemo(() => {
    const fc = feature(world as never, (world as never as { objects: { countries: never } }).objects.countries) as unknown as FeatureCollection<Geometry, { name?: string; iso?: string; value?: number }>
    fc.features = fc.features.filter((f) => f.properties?.name !== 'Antarctica').map((f) => {
      const iso = NUM_ISO[String(f.id).padStart(3, '0')]
      return { ...f, properties: { ...f.properties, iso, name: iso ? country(iso, lang) : f.properties?.name, value: iso ? Math.round(net(iso) / 1e6) : 0 } }
    })
    return fc
  }, [lang, priced])

  const maxAbs = Math.max(1, ...data.features.map((f) => Math.abs(Number(f.properties?.value ?? 0))))
  const color = (v: number, iso?: string) => {
    const base = dark ? '#2a312f' : '#e7e3d9'
    const isSel = iso && iso === sel
    if (!v) return isSel ? (dark ? '#5b6461' : '#b9b3a6') : base
    const t = isSel ? 100 : Math.round((0.25 + 0.6 * Math.sqrt(Math.abs(v) / maxAbs)) * 100)
    const pos = dark ? 'var(--color-lime)' : 'var(--color-petrol)'
    const neg = dark ? 'var(--color-orange)' : '#a8742c'
    return v > 0 ? `color-mix(in oklab, ${pos} ${t}%, ${base})` : `color-mix(in oklab, ${neg} ${t}%, ${base})`
  }

  const o = outE(sel), i = inE(sel)
  const Line = ({ f, dir }: { f: Flow; dir: 'out' | 'in' }) => (
    <li className="flex justify-between gap-3">
      <span><a className="underline decoration-line underline-offset-4 hover:decoration-accent" href={`#/club/${f.d.club}`}>{clubById[f.d.club].name}</a>
        <span className="text-muted"> · {dir === 'out' ? country(f.to, lang) : country(f.from, lang)} · {f.d.date.slice(0, 4)}</span></span>
      <span className="font-mono tabular-nums">{fmtEur(f.eur)}</span>
    </li>
  )

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div>
        <div className={`rounded-md border ${dark ? 'border-white/10 bg-[#1d2322]' : 'border-line bg-[#efece4]'}`}>
          <ChoroplethChart data={data} aspectRatio="2 / 1" zoomEnabled>
            <ChoroplethFeatureComponent
              stroke={dark ? '#151a19' : '#f5f3ee'} strokeWidth={0.5} fadedOpacity={0.85}
              getFeatureColor={(f) => color(Number(f.properties?.value ?? 0), f.properties?.iso as string | undefined)}
              onSelect={(f) => { const iso = f.properties?.iso as string | undefined; if (iso) setSel(iso) }}
            />
            <ChoroplethTooltip />
          </ChoroplethChart>
        </div>
        <div className={`mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs ${dark ? 'text-white/60' : 'text-muted'}`}>
          <span className="flex items-center gap-2"><span className={`h-3 w-3 ${dark ? 'bg-lime' : 'bg-accent'}`} />{it ? 'esporta capitale' : 'capital exporter'}</span>
          <span className="flex items-center gap-2"><span className={`h-3 w-3 ${dark ? 'bg-orange' : 'bg-[#a8742c]'}`} />{it ? 'importa capitale' : 'capital importer'}</span>
          <span>{it ? `Calcolato su ${priced.length} operazioni con prezzo pubblico, su ${changes} cambi di controllo tracciati dal 2000.` : `Based on ${priced.length} deals with a disclosed price, out of ${changes} changes of control tracked since 2000.`}</span>
        </div>
      </div>
      <aside className={`text-sm lg:max-h-[34rem] lg:overflow-y-auto lg:pr-2 ${dark ? 'atlas-dark' : ''}`}>
        <h3 className="font-serif text-2xl text-ink">{country(sel, lang)}</h3>
        <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-line py-3 font-mono tabular-nums">
          <div><dt className="font-sans text-xs text-muted">{it ? 'investito fuori' : 'invested abroad'}</dt><dd className="mt-1 text-lg text-ink">{fmtEur(sum(o))}</dd></div>
          <div><dt className="font-sans text-xs text-muted">{it ? 'ricevuto' : 'received'}</dt><dd className="mt-1 text-lg text-ink">{fmtEur(sum(i))}</dd></div>
          <div><dt className="font-sans text-xs text-muted">{it ? 'saldo' : 'balance'}</dt><dd className="mt-1 text-lg text-ink">{fmtEur(sum(o) - sum(i))}</dd></div>
        </dl>
        {o.length > 0 && <section className="mt-5"><h4 className="text-muted">{it ? 'Acquisti all’estero' : 'Purchases abroad'}</h4><ul className="mt-2 space-y-1.5">{o.map((f) => <Line key={f.d.id} f={f} dir="out" />)}</ul></section>}
        {i.length > 0 && <section className="mt-5"><h4 className="text-muted">{it ? 'Club venduti a investitori esteri' : 'Clubs sold to foreign investors'}</h4><ul className="mt-2 space-y-1.5">{i.map((f) => <Line key={f.d.id} f={f} dir="in" />)}</ul></section>}
        {!o.length && !i.length && <p className="mt-5 text-muted">{it ? 'Nessuna operazione con prezzo pubblico per questo paese, per ora.' : 'No deals with a disclosed price for this country yet.'}</p>}
        <p className="mt-6 text-xs text-muted">{it ? 'Prezzi come riportati dalle fonti, per la quota acquistata (non il valore dell’intero club). Le operazioni senza prezzo pubblico non entrano nel saldo.' : 'Prices as reported by sources, for the stake bought (not the whole club). Deals without a disclosed price are left out of the balance.'}</p>
      </aside>
    </div>
  )
}
