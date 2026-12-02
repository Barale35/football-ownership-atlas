import { useMemo, useState } from 'react'
import { feature } from 'topojson-client'
import type { FeatureCollection, Geometry } from 'geojson'
import world from 'world-atlas/countries-110m.json'
import { ChoroplethChart, ChoroplethFeatureComponent, ChoroplethTooltip } from '@/components/charts/choropleth'
import { clubs, clubProfile, leagueById, nation, type Club } from '@/lib/atlas'
import { NUM_ISO } from '@/lib/iso'
import { useLang, country } from '@/lib/i18n'

type Row = { c: Club; owner: string; origin: string }

export default function WorldMap() {
  const { lang } = useLang()
  const it = lang === 'it'
  const rows: Row[] = useMemo(() => clubs.map((c) => { const p = clubProfile(c); return { c, owner: p.top?.name ?? '—', origin: p.origin ?? '' } }).filter((r) => r.origin), [])
  const outbound = (iso: string) => rows.filter((r) => r.origin === iso && nation(r.c.country) !== iso)
  const domestic = (iso: string) => rows.filter((r) => r.origin === iso && nation(r.c.country) === iso)
  const inbound = (iso: string) => rows.filter((r) => nation(r.c.country) === iso && r.origin !== iso)

  const [sel, setSel] = useState<string>('USA')

  const data = useMemo(() => {
    const fc = feature(world as never, (world as never as { objects: { countries: never } }).objects.countries) as unknown as FeatureCollection<Geometry, { name?: string; id?: string }>
    fc.features = fc.features.filter((f) => f.properties?.name !== 'Antarctica').map((f) => {
      const iso = NUM_ISO[String(f.id).padStart(3, '0')]
      const out = iso ? outbound(iso).length : 0
      return { ...f, properties: { ...f.properties, iso, name: iso ? country(iso, lang) : f.properties?.name, value: out } }
    })
    return fc
  }, [lang, rows])

  const max = Math.max(1, ...data.features.map((f) => Number(f.properties?.value ?? 0)))
  const color = (v: number, iso?: string) => {
    if (iso && iso === sel) return 'var(--color-ink)'
    if (!v) return iso && (inbound(iso).length || domestic(iso).length) ? '#d9d4c7' : '#e7e3d9'
    const t = 0.25 + 0.75 * (v / max)
    return `color-mix(in oklab, var(--color-accent) ${Math.round(t * 100)}%, #e7e3d9)`
  }

  const out = outbound(sel), dom = domestic(sel), inn = inbound(sel)
  const group = (xs: Row[], key: (r: Row) => string) => [...xs.reduce((m, r) => m.set(key(r), [...(m.get(key(r)) ?? []), r]), new Map<string, Row[]>())]

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div>
        <div className="rounded-sm border border-line bg-[#efece4]">
          <ChoroplethChart data={data} aspectRatio="2 / 1" zoomEnabled>
            <ChoroplethFeatureComponent
              stroke="#f5f3ee" strokeWidth={0.5} fadedOpacity={0.85}
              getFeatureColor={(f) => color(Number(f.properties?.value ?? 0), f.properties?.iso as string | undefined)}
              onSelect={(f) => { const iso = f.properties?.iso as string | undefined; if (iso) setSel(iso) }}
            />
            <ChoroplethTooltip />
          </ChoroplethChart>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
          <span className="flex items-center gap-2"><span className="h-3 w-8" style={{ background: 'linear-gradient(90deg, color-mix(in oklab, var(--color-accent) 25%, #e7e3d9), var(--color-accent))' }} />{it ? 'più club controllati all’estero' : 'more clubs controlled abroad'}</span>
          <span className="flex items-center gap-2"><span className="h-3 w-3 bg-[#d9d4c7]" />{it ? 'paese con club tracciati, nessun investimento all’estero' : 'tracked clubs, no investment abroad'}</span>
          <span>{it ? 'Clicca un paese. Scorri per zoomare.' : 'Click a country. Scroll to zoom.'}</span>
        </div>
      </div>
      <aside className="text-sm lg:max-h-[34rem] lg:overflow-y-auto lg:pr-2">
        <h3 className="font-serif text-2xl text-ink">{country(sel, lang)}</h3>
        <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-line py-3 font-mono tabular-nums">
          <div><dt className="font-sans text-xs text-muted">{it ? 'all’estero' : 'abroad'}</dt><dd className="mt-1 text-xl text-ink">{out.length}</dd></div>
          <div><dt className="font-sans text-xs text-muted">{it ? 'in patria' : 'at home'}</dt><dd className="mt-1 text-xl text-ink">{dom.length}</dd></div>
          <div><dt className="font-sans text-xs text-muted">{it ? 'dall’estero' : 'from abroad'}</dt><dd className="mt-1 text-xl text-ink">{inn.length}</dd></div>
        </dl>
        {out.length > 0 && (
          <section className="mt-5">
            <h4 className="text-muted">{it ? `Club controllati con capitale ${country(sel, lang)} fuori dal paese` : `Clubs controlled with ${country(sel, lang)} capital outside the country`}</h4>
            {group(out, (r) => r.c.league).map(([lg, xs]) => (
              <div key={lg} className="mt-3">
                <div className="text-xs text-muted">{leagueById[lg].name}</div>
                <ul className="mt-1 space-y-1">{xs.map((r) => <li key={r.c.id}><a className="underline decoration-line underline-offset-4 hover:decoration-accent" href={`#/club/${r.c.id}`}>{r.c.name}</a> <span className="text-muted">· {r.owner.split(' (')[0]}</span></li>)}</ul>
              </div>
            ))}
          </section>
        )}
        {inn.length > 0 && (
          <section className="mt-6">
            <h4 className="text-muted">{it ? 'Club del paese controllati dall’estero' : 'Clubs here controlled from abroad'}</h4>
            {group(inn, (r) => r.origin).map(([o, xs]) => (
              <div key={o} className="mt-3">
                <div className="text-xs text-muted">{it ? 'da' : 'from'} {country(o, lang)}</div>
                <ul className="mt-1 space-y-1">{xs.map((r) => <li key={r.c.id}><a className="underline decoration-line underline-offset-4 hover:decoration-accent" href={`#/club/${r.c.id}`}>{r.c.name}</a></li>)}</ul>
              </div>
            ))}
          </section>
        )}
        {!out.length && !inn.length && !dom.length && <p className="mt-5 text-muted">{it ? 'Nessun club tracciato per questo paese, per ora.' : 'No tracked clubs for this country yet.'}</p>}
      </aside>
    </div>
  )
}
