import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { clubs, owners, deals, clubById, ownerById, ultimate, nation, clubProfile, fmtEur, eurValue, dealBuyer, clubCountries, type Deal } from '@/lib/atlas'
import { useHolding, HoldingFilterBar, holdingLabel } from '@/lib/holding'
import { useLang, country, TYPE, TYPE_COLOR, FLOW_OUT, FLOW_IN } from '@/lib/i18n'
import { Panel, Label, Provenance, EntityLink, DATASET_DATE } from '@/ui'

export function priceText(d: Deal) {
  if (d.price_eur) return fmtEur(d.price_eur)
  const po = (d as Deal & { price_original?: { amount: number | null; currency: string | null } }).price_original
  if (po?.amount && po.currency) return `${po.currency} ${(po.amount / 1e6).toLocaleString('en', { maximumFractionDigits: 1 })}m`
  return null
}


function CapitalBalance() {
  const { lang } = useLang()
  const it = lang === 'it'
  // Years with priced deals, for the range pickers
  const years = useMemo(() => {
    const ys = deals.map((d) => parseInt(String(d.date ?? '').slice(0, 4), 10)).filter((y) => !Number.isNaN(y))
    const lo = Math.min(...ys), hi = Math.max(new Date().getFullYear(), ...ys)
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
  }, [])
  const [from, setFrom] = useState(years[0])
  const [to, setTo] = useState(years[years.length - 1])
  const full = from === years[0] && to === years[years.length - 1]
  const [sort, setSort] = useState<'net' | 'out' | 'in'>('net')
  const rows = useMemo(() => {
    const m = new Map<string, { out: number; inn: number; n: number }>()
    let reported = 0, converted = 0, undated = 0
    // Inclusive year range; adjacent ranges add up (e.g. 2010–2014 + 2015–2026 = all years)
    const inPeriod = (y: number) => y >= from && y <= to
    deals.forEach((d) => {
      // Bahia 2023: the BRL figure is a multi-year commitment, not a price paid
      if (d.club === 'bahia') return
      const v = eurValue(d), buyer = dealBuyer(d)
      if (!v || !buyer || !clubById[d.club]) return
      const from = ultimate(buyer).ubo_country, to = nation(clubById[d.club].country)
      if (!from || from === to) return
      const y = parseInt(String(d.date ?? '').slice(0, 4), 10)
      if (Number.isNaN(y)) { if (full) undated++; else return }
      else if (!inPeriod(y)) return
      v.kind === 'reported' ? reported++ : converted++
      const a = m.get(from) ?? { out: 0, inn: 0, n: 0 }; a.out += v.eur; a.n++; m.set(from, a)
      const b = m.get(to) ?? { out: 0, inn: 0, n: 0 }; b.inn += v.eur; b.n++; m.set(to, b)
    })
    const list = [...m.entries()].map(([iso, v]) => ({ iso, ...v, net: v.out - v.inn }))
    list.sort((a, b) => sort === 'net' ? b.net - a.net : sort === 'out' ? b.out - a.out : b.inn - a.inn)
    return { list, used: reported + converted, reported, converted, undated }
  }, [from, to, full, sort])
  const max = Math.max(1, ...rows.list.map((r) => Math.abs(r.net)))
  const Btn = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) =>
    <button onClick={onClick} className={`num rounded px-2 py-1 text-[11px] ${on ? 'bg-navy text-white' : 'text-muted hover:text-navy'}`}>{children}</button>
  return (
    <section className="flex flex-col rounded-lg border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <div className="num text-[11px] uppercase tracking-[0.04em] text-muted">Capital balance</div>
          <h2 className="mt-1 text-[18px] font-medium tracking-[-0.02em]">{it ? 'Chi esporta capitale, chi lo importa' : 'Who exports capital, who imports it'}</h2>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-md border border-line px-2 py-0.5 text-[11px] text-muted">
            <span>{it ? 'Dal' : 'From'}</span>
            <select value={from} onChange={(e) => { const v = +e.target.value; setFrom(v); if (v > to) setTo(v) }} className="num rounded bg-transparent py-1 text-navy">{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
            <span>{it ? 'al' : 'to'}</span>
            <select value={to} onChange={(e) => { const v = +e.target.value; setTo(v); if (v < from) setFrom(v) }} className="num rounded bg-transparent py-1 text-navy">{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
            {!full && <button onClick={() => { setFrom(years[0]); setTo(years[years.length - 1]) }} className="ml-1 text-blue hover:underline">{it ? 'Tutto' : 'All'}</button>}
          </div>
          <div className="flex rounded-md border border-line p-0.5">
            <Btn on={sort === 'net'} onClick={() => setSort('net')}>{it ? 'Saldo' : 'Net'}</Btn>
            <Btn on={sort === 'out'} onClick={() => setSort('out')}>{it ? 'Uscita' : 'Outflow'}</Btn>
            <Btn on={sort === 'in'} onClick={() => setSort('in')}>{it ? 'Entrata' : 'Inflow'}</Btn>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-[150px_1fr_1fr_92px] items-center gap-x-0 px-5 pt-4 text-[11px] text-muted">
        <span>{it ? 'Paese' : 'Country'}</span><span className="pr-2 text-right" style={{ color: FLOW_IN }}>← {it ? 'importa capitale' : 'imports capital'}</span><span className="pl-2" style={{ color: FLOW_OUT }}>{it ? 'esporta capitale' : 'exports capital'} →</span><span className="text-right">{it ? 'Saldo' : 'Net'}</span>
      </div>
      <ul className="px-5 py-2">
        {rows.list.length === 0 && <li className="py-8 text-sm text-muted">{it ? 'Nessuna operazione con prezzo in euro in questo periodo.' : 'No deals with a euro price in this period.'}</li>}
        {rows.list.map((r) => (
          <li key={r.iso}>
            <a href={`#/countries/${r.iso}`} className="grid grid-cols-[150px_1fr_1fr_92px] items-center rounded py-[6px] hover:bg-canvas" title={`${it ? 'Uscita' : 'Out'} ${fmtEur(r.out)} · ${it ? 'Entrata' : 'In'} ${fmtEur(r.inn)}`}>
              <span className="truncate text-[13px] text-navy"><span className="num mr-2 text-[11px] text-muted">{r.iso}</span>{country(r.iso, lang)}</span>
              <span className="flex justify-end border-r border-navy pr-0">{r.net < 0 && <span className="h-2.5 rounded-l-[2px]" style={{ background: FLOW_IN, width: `${(Math.abs(r.net) / max) * 100}%` }} />}</span>
              <span className="flex pl-0">{r.net > 0 && <span className="h-2.5 rounded-r-[2px]" style={{ background: FLOW_OUT, width: `${(r.net / max) * 100}%` }} />}</span>
              <span className="num text-right text-[12px]" style={{ color: r.net >= 0 ? FLOW_OUT : FLOW_IN }}>{r.net >= 0 ? '+' : '−'}{fmtEur(Math.abs(r.net)).replace('€', '€')}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="border-t border-line px-5 py-3 text-[11px] text-muted">
        {it ? `Calcolato su ${rows.used} operazioni transfrontaliere con prezzo pubblico: ${rows.reported} in euro dalle fonti, ${rows.converted} convertite dal prezzo originale al cambio medio annuo BCE dell’anno dell’operazione. Prezzi per la quota acquistata; operazioni senza prezzo escluse. Periodo ${from}–${to}, anni inclusi: periodi adiacenti si sommano${rows.undated ? `; ${rows.undated} operazioni senza data contate solo sull’intero periodo` : ''}.`
          : `Based on ${rows.used} cross-border deals with a disclosed price: ${rows.reported} in euros from sources, ${rows.converted} converted from the original currency at the ECB annual average rate for the deal year. Prices are for the stake bought; deals without a price are excluded. Period ${from}–${to}, years inclusive: adjacent periods add up${rows.undated ? `; ${rows.undated} undated deals counted only over the full period` : ''}.`}
      </div>
    </section>
  )
}

function DealFeed() {
  const { lang } = useLang()
  const it = lang === 'it'
  const latest = [...deals].filter((d) => d.date && d.buyer.length && clubById[d.club]).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6)
  return (
    <Panel title={it ? 'Ultime operazioni' : 'Latest deals'} className="h-full" action={<a href="#/clubs" className="text-[12px] text-blue hover:underline">{it ? 'Tutte' : 'All'}</a>}>
      <ol className="relative px-4 py-2">
        <span className="absolute bottom-3 left-[22px] top-3 w-px bg-line" />
        {latest.map((d) => {
          const b = ownerById[d.buyer[0]]
          const p = priceText(d)
          return (
            <li key={d.id} className="relative py-2 pl-6">
              <span className="absolute left-[3px] top-[13px] h-[7px] w-[7px] rounded-full border-2 bg-white" style={{ borderColor: b ? TYPE_COLOR[b.type] ?? FLOW_OUT : FLOW_OUT }} />
              <div className="flex items-baseline justify-between gap-2">
                <span className="num text-[11px] text-muted">{String(d.date).slice(0, 7)}</span>
                <span className="flex items-center gap-2"><span className="num text-[12px] text-navy">{p ?? (it ? 'n.d.' : 'undisclosed')}</span><Provenance title={`${clubById[d.club].name} · ${d.date}`} sources={d.sources} confidence={d.confidence} verification={(d as Deal & { verification?: string }).verification ?? 'verified'} note={d.note?.en} /></span>
              </div>
              <div className="mt-0.5 text-[13px] leading-snug">
                <EntityLink href={`#/club/${d.club}`}>{clubById[d.club].name}</EntityLink>
                <span className="text-muted"> ← </span>
                {b ? <EntityLink href={`#/owner/${b.id}`}>{b.name.split(' (')[0]}</EntityLink> : '—'}
              </div>
              {d.seller[0] && <div className="truncate text-[11px] text-muted">{it ? 'da' : 'from'} {ownerById[d.seller[0]]?.name ?? d.seller[0]}</div>}
            </li>
          )
        })}
      </ol>
    </Panel>
  )
}

export default function Overview() {
  const { lang } = useLang()
  const it = lang === 'it'
  const profiles = clubs.map((c) => ({ c, p: clubProfile(c) }))
  const leaguesN = new Set(clubs.filter((c) => c.league !== 'outside').map((c) => c.league)).size
  const hf = useHolding()
  const originsMap = new Map<string, number>()
  clubs.forEach((c) => clubCountries(c.id, hf).forEach((o) => originsMap.set(o, (originsMap.get(o) ?? 0) + 1)))
  const origins = [...originsMap.entries()].sort((a, b) => b[1] - a[1])
  const typeMap = new Map<string, number>()
  profiles.forEach(({ p }) => { if (p.top) typeMap.set(p.top.type, (typeMap.get(p.top.type) ?? 0) + 1) })
  const types = [...typeMap.entries()].sort((a, b) => b[1] - a[1])
  const typeTotal = types.reduce((a, [, n]) => a + n, 0)
  const typeColor = TYPE_COLOR

  const metrics: [number, string, string][] = [
    [leaguesN, it ? 'Campionati' : 'Leagues', '#/countries'],
    [clubs.length, 'Clubs', '#/clubs'],
    [deals.length, it ? 'Operazioni' : 'Deals', '#/clubs'],
    [owners.length, it ? 'Investitori' : 'Investors', '#/owners'],
    [origins.length, it ? 'Paesi d’origine' : 'Origin countries', '#/countries'],
  ]
  return (
    <div>
      <section className="mb-10 border-b border-line pb-12 pt-6">
        <div className="flex items-center justify-between"><Label>{it ? 'Ownership intelligence' : 'Ownership intelligence'}</Label><span className="num text-[11px] text-muted">{it ? 'Aggiornato' : 'Updated'} {DATASET_DATE}</span></div>
        <div className="mt-8 grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
          <h1 className="text-[64px] font-medium leading-[0.95] tracking-[-0.05em] text-navy md:text-[84px]">{it ? <>Chi <span style={{ color: FLOW_OUT }}>possiede</span><br />il calcio.</> : <>Who <span style={{ color: FLOW_OUT }}>owns</span><br />football.</>}</h1>
          <div>
            <p className="text-[15px] leading-relaxed text-muted">{it ? 'Club, proprietari e operazioni, risaliti fino al capitale che c’è dietro. Ogni dato ha una fonte e un livello di affidabilità.' : 'Clubs, owners and deals, traced back to the capital behind them. Every figure carries a source and a confidence grade.'}</p>
            <div className="mt-5 flex gap-2">
              <a href="#/clubs" className="rounded-md bg-navy px-4 py-2 text-[13px] text-white hover:bg-navy/85">{it ? 'Esplora i club' : 'Explore the clubs'}</a>
              <a href="#/countries" className="rounded-md border border-line px-4 py-2 text-[13px] text-navy hover:border-line-strong">{it ? 'Flussi di capitale' : 'Capital flows'}</a>
            </div>
          </div>
        </div>
        <div className="mt-12 grid grid-cols-2 border border-line bg-white md:grid-cols-5">
          {metrics.map(([n, label, href], i) => (
            <a key={label} href={href} className={`group px-5 py-5 hover:bg-canvas ${i ? 'md:border-l border-line' : ''}`}>
              <Label>{label}</Label>
              <div className="mt-2 flex items-baseline justify-between"><span className="text-[44px] font-medium leading-none tracking-[-0.04em] text-navy">{n}</span><ArrowRight size={14} className="text-muted opacity-0 group-hover:opacity-100" /></div>
            </a>
          ))}
        </div>
      </section>
      {/* Main canvas + side rail */}
      <div className="grid grid-cols-12 items-start gap-6">
        <div className="col-span-12 xl:col-span-8"><CapitalBalance /></div>
        <div className="col-span-12 xl:col-span-4"><DealFeed /></div>
      </div>
      {/* Lower workspace */}
      <div className="mt-6 grid grid-cols-12 gap-6">
        <Panel title={it ? 'Origine del capitale' : 'Capital origin'} className="col-span-12 lg:col-span-6" action={<HoldingFilterBar />}>
          <ul className="px-4 py-2">
            {origins.slice(0, 10).map(([iso, n]) => (
              <li key={iso}>
                <a href={`#/countries/${iso}`} className="grid grid-cols-[150px_1fr_40px] items-center gap-3 rounded py-1.5 hover:bg-canvas">
                  <span className="truncate text-[13px]"><span className="num mr-2 text-[11px] text-muted">{iso}</span>{country(iso, lang)}</span>
                  <span className="h-1.5 rounded-full bg-canvas"><span className="block h-1.5 rounded-full" style={{ background: TYPE_COLOR.private_equity, width: `${(n / origins[0][1]) * 100}%` }} /></span>
                  <span className="num text-right text-[12px]">{n}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-4 py-2 text-[11px] text-muted">{it ? `Club in cui è presente capitale di ciascun paese (${holdingLabel(hf, true)}). Un club con soci di più paesi conta per ognuno; per ogni paese il club conta una sola volta: diretta se un socio di quel paese ha quote direttamente, maggioranza se il capitale di quel paese controlla il club.` : `Clubs with capital from each country (${holdingLabel(hf, false)}). A club with owners from several countries counts for each; for each country a club counts once: direct if a holder from that country owns shares directly, majority if that country's capital controls the club.`} <a href="#/countries" className="text-blue hover:underline">{it ? 'Esplora tutto' : 'Explore all'}</a></p>
        </Panel>
        <Panel title={it ? 'Proprietà per tipo' : 'Ownership by type'} className="col-span-12 lg:col-span-6" action={<a href="#/owners" className="text-[12px] text-blue hover:underline">{it ? 'Esplora tutto' : 'Explore all'}</a>}>
          <div className="px-4 py-4">
            <div className="flex h-3 overflow-hidden rounded-[3px]">
              {types.map(([t, n]) => <span key={t} style={{ width: `${(n / typeTotal) * 100}%`, background: typeColor[t] ?? '#ccc' }} title={`${TYPE[t]?.[lang] ?? t}: ${n}`} />)}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2">
              {types.map(([t, n]) => (
                <li key={t} className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: typeColor[t] ?? '#ccc' }} />{TYPE[t]?.[lang] ?? t}</span>
                  <span className="num text-[12px] text-muted">{n} · {Math.round((n / typeTotal) * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="border-t border-line px-4 py-2 text-[11px] text-muted">{it ? `Controllo attuale di ${typeTotal} club, per tipo del proprietario finale.` : `Current control of ${typeTotal} clubs, by type of ultimate owner.`}</p>
        </Panel>
      </div>
    </div>
  )
}
