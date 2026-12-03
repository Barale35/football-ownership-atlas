import { useMemo, useState } from 'react'
import { ArrowUpDown } from 'lucide-react'
import { clubs, owners, stakes, deals, clubById, ownerById, leagueById, ultimate, chain, currentStakes, portfolio, indirectClubs, fmtPct, exposuresOfOwner, matches, startYear, isMultiClub, ownerTags, type Owner } from '@/lib/atlas'
import { useHolding, HoldingFilterBar, HoldingTags, holdingLabel } from '@/lib/holding'
import { useLang, country, TYPE, TYPE_COLOR, TAG } from '@/lib/i18n'
import { PageHeader, Panel, Label, EntityLink, Provenance } from '@/ui'
import { priceText } from '@/pages/Overview'

const YEARS = Array.from({ length: 2026 - 2000 + 1 }, (_, i) => 2000 + i)
const TYPES = ['entrepreneur', 'corporate', 'private_equity', 'sports_group', 'state_linked', 'members', 'vehicle', 'other']

/** For each year, the type of the controlling owner of every club with a dated control period covering that year. */
function useMix() {
  return useMemo(() => YEARS.map((y) => {
    const counts: Record<string, number> = {}
    clubs.forEach((c) => {
      const s = stakes.find((x) => x.target_type === 'club' && x.target === c.id && (x.control || x.lead) && (startYear(x) ?? 9999) <= y && (!x.end || Number(x.end.slice(0, 4)) > y))
      if (!s || !ownerById[s.owner]) return
      const t = ultimate(s.owner).type
      counts[t] = (counts[t] ?? 0) + 1
    })
    const total = Object.values(counts).reduce((a, b) => a + b, 0)
    // Clubs in the database (outside MLS, whose clubs were mostly founded later) with no documented controller that year
    const scope = clubs.filter((c) => c.league !== 'usa-1').length + clubs.filter((c) => c.league === 'usa-1' && stakes.some((x) => x.target === c.id && (x.control || x.lead) && (startYear(x) ?? 9999) <= y)).length
    return { y, counts, total, missing: Math.max(0, scope - total) }
  }), [])
}

function OwnershipMix() {
  const { lang } = useLang()
  const it = lang === 'it'
  const mix = useMix()
  const [abs, setAbs] = useState(false)
  const maxTotal = Math.max(...mix.map((m) => m.total + m.missing))
  return (
    <Panel title={it ? 'Proprietà per tipo, anno per anno' : 'Ownership mix over time'} action={
      <div className="flex rounded-md border border-line p-0.5">{[[false, '%'], [true, it ? 'Numero' : 'Count']].map(([v, l]) => <button key={String(v)} onClick={() => setAbs(v as boolean)} className={`num rounded px-2 py-0.5 text-[11px] ${abs === v ? 'bg-navy text-white' : 'text-muted'}`}>{l as string}</button>)}</div>
    }>
      <div className="px-5 pt-5">
        <div className="flex h-56 items-end gap-[3px]">
          {mix.map((m) => (
            <div key={m.y} className="group relative flex h-full flex-1 flex-col justify-end" title={`${m.y}: ${m.total} ${it ? 'club documentati' : 'documented clubs'}, ${m.missing} ${it ? 'senza proprietario documentato' : 'without a documented owner'}`}>
              {abs && m.missing > 0 && <span className="rounded-t-[2px] border border-dashed border-line-strong bg-canvas" style={{ height: `${(m.missing / maxTotal) * 100}%` }} title={`${m.y} · ${it ? 'Proprietario non documentato' : 'Owner not documented'}: ${m.missing}`} />}
              <div className={`flex flex-col-reverse overflow-hidden ${abs && m.missing ? '' : 'rounded-t-[2px]'}`} style={{ height: abs ? `${(m.total / maxTotal) * 100}%` : m.total ? '100%' : '0%' }}>
                {TYPES.map((t) => m.counts[t] ? <span key={t} style={{ height: `${(m.counts[t] / m.total) * 100}%`, background: TYPE_COLOR[t] }} title={`${m.y} · ${TYPE[t]?.[lang] ?? t}: ${m.counts[t]}`} /> : null)}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-[3px]">{mix.map((m) => <span key={m.y} className="num flex-1 text-center text-[10px] text-muted">{m.y % 5 === 0 ? m.y : ''}</span>)}</div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 pb-4 text-[12px]">
          {TYPES.filter((t) => mix.some((m) => m.counts[t])).map((t) => <li key={t} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: TYPE_COLOR[t] }} />{TYPE[t]?.[lang] ?? t}</li>)}
          {abs && <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px] border border-dashed border-line-strong bg-canvas" />{it ? 'Proprietario non documentato' : 'Owner not documented'}</li>}
        </ul>
      </div>
      <p className="border-t border-line px-5 py-2.5 text-[11px] text-muted">{it ? `Ogni barra conta i club per cui il database ha un controllante con data di inizio che copre quell’anno. Gli altri club esistevano, ma la loro proprietà in quell’anno non è ancora documentata (in “Numero” è la parte tratteggiata; i club MLS sono contati solo dal primo proprietario datato). Nel ${mix[0].y} è documentato il ${Math.round((mix[0].total / (mix[0].total + mix[0].missing)) * 100)}% dei club, nel ${mix[mix.length - 1].y} il ${Math.round((mix[mix.length - 1].total / (mix[mix.length - 1].total + mix[mix.length - 1].missing)) * 100)}%: le percentuali dei primi anni descrivono solo i club documentati.` : `Each bar counts the clubs for which the database has a controller whose start date covers that year. The other clubs existed, but their ownership in that year is not documented yet (dashed in “Count”; MLS clubs only count from their first dated owner). In ${mix[0].y} ${Math.round((mix[0].total / (mix[0].total + mix[0].missing)) * 100)}% of clubs are documented, in ${mix[mix.length - 1].y} ${Math.round((mix[mix.length - 1].total / (mix[mix.length - 1].total + mix[mix.length - 1].missing)) * 100)}%: early-year shares describe documented clubs only.`}</p>
    </Panel>
  )
}

function Network({ root }: { root: Owner }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const hf = useHolding()
  const cur = exposuresOfOwner(root.id).filter((e) => matches(e, hf)).map((e) => ({ s: e.stake, via: e.via }))
  const past = hf.mode === 'all' && hf.level === 'all' ? portfolio(root.id).filter((s) => s.target_type === 'club' && s.end && clubById[s.target] && !cur.some((c) => c.s.target === s.target)).map((s) => ({ s, via: [] as string[] })) : []
  const links = [...cur, ...past]
  const W = 640, H = 360, cx = W / 2, cy = H / 2, R = 140
  if (!links.length) return <p className="px-5 py-6 text-sm text-muted">{it ? 'Nessun club collegato.' : 'No linked clubs.'}</p>
  return (
    <div className="px-5 py-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full [&_text]:[paint-order:stroke] [&_text]:[stroke:#fff] [&_text]:[stroke-width:4px] [&_text]:[stroke-linejoin:round]" role="img" aria-label={`${root.name} network`}>
        {links.map(({ s, via }, i) => {
          const a = (i / links.length) * Math.PI * 2 - Math.PI / 2 + (links.length === 2 ? Math.PI / 2 : 0)
          const x = cx + Math.cos(a) * R * 1.45, y = cy + Math.sin(a) * R
          const w = s.pct != null ? 1 + (s.pct / 100) * 3 : 1
          const c = clubById[s.target]
          return (
            <g key={s.id}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke={s.end ? '#BDBDBD' : TYPE_COLOR[root.type] ?? '#0A0A0A'} strokeWidth={via.length ? 1.2 : w} strokeDasharray={s.end ? '4 4' : via.length ? '1 4' : undefined} strokeLinecap="round" />
              <text x={(cx + x) / 2} y={(cy + y) / 2 - 4} textAnchor="middle" className="num" fontSize="10" fill="#6B6B6B">{via.length ? `via ${via.map((v) => ownerById[v]?.name.split(' (')[0]).join(' → ')}` : s.pct != null ? fmtPct(s.pct) : (it ? 'n.d.' : 'n/d')}</text>
              <a href={`#/club/${c.id}`}>
                <circle cx={x} cy={y} r="6" fill="#fff" stroke={s.end ? '#BDBDBD' : '#0A0A0A'} strokeWidth="1.5" />
                <text x={x} y={y + 20} textAnchor="middle" fontSize="11" fill={s.end ? '#8A8A8A' : '#0A0A0A'}>{c.name}</text>
                <text x={x} y={y + 33} textAnchor="middle" fontSize="10" fill="#8A8A8A">{country(c.country, lang)}{s.end ? ` · ${it ? 'uscito' : 'exited'} ${s.end.slice(0, 4)}` : ''}</text>
              </a>
            </g>
          )
        })}
        <circle cx={cx} cy={cy} r="22" fill={TYPE_COLOR[root.type] ?? '#0A0A0A'} />
        <text x={cx} y={cy + 40} textAnchor="middle" fontSize="12" fontWeight="500" fill="#0A0A0A">{root.name.split(' (')[0]}</text>
      </svg>
      <div className="mt-2 flex gap-5 text-[11px] text-muted"><span>━ {it ? 'quota attuale' : 'current stake'}</span><span>┅ {it ? 'quota passata' : 'former stake'}</span><span>··· {it ? 'tramite altre società' : 'through other companies'}</span><span>{it ? 'spessore = quota, se nota' : 'thickness = stake, when known'}</span></div>
    </div>
  )
}

export function InvestorsPage() {
  const { lang } = useLang()
  const it = lang === 'it'
  const [q, setQ] = useState(''); const [type, setType] = useState(''); const [tag, setTag] = useState(''); const [ubo, setUbo] = useState('')
  const [sort, setSort] = useState<{ k: 'name' | 'cur' | 'past'; dir: 1 | -1 }>({ k: 'cur', dir: -1 })
  const hf = useHolding()
  const rows = useMemo(() => owners.map((o) => {
    const pf = portfolio(o.id).filter((s) => s.target_type === 'club')
    const ex = exposuresOfOwner(o.id).filter((e) => matches(e, hf))
    const cur = ex.map((e) => e.stake), past = pf.filter((s) => s.end)
    const n = { dir: ex.filter((e) => e.mode === 'direct').length, ind: ex.filter((e) => e.mode === 'indirect').length, maj: ex.filter((e) => e.level === 'majority').length, min: ex.filter((e) => e.level === 'minority').length }
    return { o, cur, past, n, leagues: [...new Set(cur.map((s) => clubById[s.target]?.league).filter(Boolean))] }
  }).filter((r) => r.cur.length || (hf.mode === 'all' && hf.level === 'all' && r.past.length)), [hf])
  const shown = rows.filter((r) => (!q || r.o.name.toLowerCase().includes(q.toLowerCase())) && (!type || r.o.type === type) && (!tag || ownerTags(r.o).includes(tag as 'multi')) && (!ubo || r.o.ubo_country === ubo))
    .sort((a, b) => (sort.k === 'name' ? a.o.name.localeCompare(b.o.name) : sort.k === 'cur' ? a.cur.length - b.cur.length : a.past.length - b.past.length) * sort.dir)
  const mco = rows.filter((r) => isMultiClub(r.o.id)).sort((a, b) => b.cur.length - a.cur.length)
  const [net, setNet] = useState<string>(mco[0]?.o.id ?? '')
  const sel_ = 'h-8 max-w-[200px] rounded-md border border-line bg-white px-2 text-[13px]'
  const Th = ({ k, children }: { k: 'name' | 'cur' | 'past'; children: React.ReactNode }) => <th className="px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.04em] text-muted"><button onClick={() => setSort({ k, dir: sort.k === k ? (-sort.dir as 1 | -1) : -1 })} className="inline-flex items-center gap-1 hover:text-navy">{children}<ArrowUpDown size={11} className={sort.k === k ? 'text-navy' : 'opacity-40'} /></button></th>
  return (
    <div>
      <PageHeader title={it ? 'Investitori' : 'Investors'} sub={it ? 'Chi compra i club, con quale profilo, e quali reti multi-club costruisce.' : 'Who buys clubs, what kind of owner they are, and which multi-club networks they build.'} />
      <OwnershipMix />
      <div className="mt-6 grid grid-cols-12 gap-6">
        <Panel title={it ? 'Reti multi-club' : 'Multi-club networks'} className="col-span-12 xl:col-span-8" action={<div className="flex flex-wrap items-center gap-2"><HoldingFilterBar />
          <select className={sel_} value={net} onChange={(e) => setNet(e.target.value)}>{mco.map((r) => <option key={r.o.id} value={r.o.id}>{r.o.name.split(' (')[0]} ({r.cur.length})</option>)}</select></div>
        }>{ownerById[net] && <Network root={ownerById[net]} />}</Panel>
        <Panel title={it ? 'Gruppi con più club' : 'Groups with several clubs'} className="col-span-12 xl:col-span-4">
          <ul className="px-4 py-2">{mco.slice(0, 12).map((r) => (
            <li key={r.o.id}><button onClick={() => setNet(r.o.id)} className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-[13px] hover:bg-canvas ${net === r.o.id ? 'bg-canvas' : ''}`}>
              <span className="flex items-center gap-2 truncate"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: TYPE_COLOR[r.o.type] }} /><span className="truncate">{r.o.name.split(' (')[0]}</span></span><span className="num text-[12px] text-muted">{r.cur.length}{r.past.length ? ` +${r.past.length}` : ''}</span>
            </button></li>
          ))}</ul>
          <p className="border-t border-line px-4 py-2.5 text-[11px] text-muted">{it ? `Club attuali (${holdingLabel(hf, true)}), più quelli passati.` : `Current clubs (${holdingLabel(hf, false)}), plus former ones.`}</p>
        </Panel>
      </div>
      <Panel title={it ? 'Elenco investitori' : 'Investor directory'} className="mt-6" action={<HoldingFilterBar />}>
        <div className="flex flex-wrap gap-2 border-b border-line px-4 py-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={it ? 'Cerca investitore' : 'Search investor'} className={`${sel_} w-56`} />
          <select className={sel_} value={type} onChange={(e) => setType(e.target.value)}><option value="">{it ? 'Tipo' : 'Owner type'}</option>{Object.keys(TYPE).map((t) => <option key={t} value={t}>{TYPE[t][lang]}</option>)}</select>
          <select className={sel_} value={tag} onChange={(e) => setTag(e.target.value)}><option value="">{it ? 'Etichetta' : 'Tag'}</option>{(['multi', 'franchise'] as const).map((k) => <option key={k} value={k}>{TAG[k][lang]}</option>)}</select>
          <select className={sel_} value={ubo} onChange={(e) => setUbo(e.target.value)}><option value="">{it ? 'Paese UBO' : 'UBO country'}</option>{[...new Set(rows.map((r) => r.o.ubo_country).filter(Boolean))].sort().map((c) => <option key={c} value={c}>{country(c, lang)}</option>)}</select>
          <span className="ml-auto self-center text-[12px] text-muted">{shown.length} / {rows.length}</span>
        </div>
        <div className="max-h-[560px] overflow-auto">
          <table className="w-full whitespace-nowrap text-[13px]">
            <thead className="sticky top-0 border-b border-line bg-white"><tr><Th k="name">{it ? 'Investitore' : 'Investor'}</Th><th className="px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.04em] text-muted">{it ? 'Tipo' : 'Owner type'}</th><th className="px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.04em] text-muted">UBO</th><Th k="cur">{it ? 'Club attuali' : 'Current clubs'}</Th><th className="px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.04em] text-muted">{it ? 'Dir. / Ind.' : 'Dir. / Ind.'}</th><th className="px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.04em] text-muted">{it ? 'Magg. / Min.' : 'Maj. / Min.'}</th><Th k="past">{it ? 'Club passati' : 'Former clubs'}</Th><th className="px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.04em] text-muted">{it ? 'Campionati' : 'Leagues'}</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.o.id} className="border-b border-line hover:bg-canvas">
                  <td className="max-w-[320px] truncate px-4 py-2.5"><EntityLink href={`#/owner/${r.o.id}`}>{r.o.name}</EntityLink><OwnerTags o={r.o} /></td>
                  <td className="px-4 py-2.5"><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: TYPE_COLOR[r.o.type] }} />{TYPE[r.o.type]?.[lang] ?? r.o.type}</td>
                  <td className="px-4 py-2.5"><span className="num text-[12px]">{r.o.ubo_country ?? '—'}</span></td>
                  <td className="max-w-[260px] truncate px-4 py-2.5">{r.cur.map((s) => clubById[s.target]?.name).join(', ') || '—'}</td>
                  <td className="num px-4 py-2.5 text-[12px]">{r.n.dir} / {r.n.ind}</td>
                  <td className="num px-4 py-2.5 text-[12px]">{r.n.maj} / {r.n.min}</td>
                  <td className="max-w-[220px] truncate px-4 py-2.5 text-muted">{r.past.map((s) => clubById[s.target]?.name).join(', ') || '—'}</td>
                  <td className="px-4 py-2.5 text-muted">{r.leagues.map((l) => leagueById[l!]?.name).join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

function ClubHoldings({ ownerId }: { ownerId: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const hf = useHolding()
  const all = exposuresOfOwner(ownerId)
  const xs = all.filter((e) => matches(e, hf)).sort((a, b) => Number(a.mode === 'indirect') - Number(b.mode === 'indirect') || Number(a.level === 'minority') - Number(b.level === 'minority'))
  const cnt = (f: (e: (typeof all)[number]) => boolean) => all.filter(f).length
  return (
    <Panel title={`${it ? 'Club in portafoglio' : 'Clubs held'} (${xs.length}/${all.length})`} action={<HoldingFilterBar />}>
      <div className="grid grid-cols-4 border-b border-line text-center">
        {[[it ? 'Dirette' : 'Direct', cnt((e) => e.mode === 'direct')], [it ? 'Indirette' : 'Indirect', cnt((e) => e.mode === 'indirect')], [it ? 'Maggioranza' : 'Majority', cnt((e) => e.level === 'majority')], [it ? 'Minoranza' : 'Minority', cnt((e) => e.level === 'minority')]].map(([l, n], i) => (
          <div key={String(l)} className={`px-3 py-3 ${i ? 'border-l border-line' : ''}`}><div className="text-[11px] text-muted">{l}</div><div className="text-[22px] font-medium">{n}</div></div>
        ))}
      </div>
      {xs.length === 0 ? <p className="px-4 py-5 text-sm text-muted">{it ? 'Nessun club con questo filtro.' : 'No clubs with this filter.'}</p> : (
        <table className="w-full whitespace-nowrap text-[13px]"><tbody>
          {xs.map((e) => (
            <tr key={e.club} className="border-b border-line last:border-0">
              <td className="px-4 py-2.5"><EntityLink href={`#/club/${e.club}`}>{clubById[e.club]?.name}</EntityLink><span className="ml-2 text-[12px] text-muted">{leagueById[clubById[e.club]?.league]?.name}</span>{e.via.length > 0 && <div className="text-[11px] text-muted">via {e.via.map((v) => ownerById[v]?.name.split(' (')[0]).join(' → ')}</div>}</td>
              <td className="px-4 py-2.5"><HoldingTags e={e} /></td>
              <td className="num px-4 py-2.5 text-right">{e.mode === 'direct' ? fmtPct(e.pct) : e.effPct != null ? `≈${fmtPct(e.effPct)}` : fmtPct(null)}</td>
              <td className="px-4 py-2.5 text-right"><Provenance title={clubById[e.club]?.name ?? ''} sources={e.stake.sources} confidence={e.stake.confidence} verification={e.stake.verification} /></td>
            </tr>
          ))}
        </tbody></table>
      )}
    </Panel>
  )
}

export function InvestorPage({ id }: { id: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const o = ownerById[id]
  if (!o) return <p>Not found.</p>
  const pf = portfolio(o.id)
  const cur = pf.filter((s) => !s.end), past = pf.filter((s) => s.end)
  const holders = currentStakes('owner', o.id)
  const up = chain(o.id).slice(1)
  const od = deals.filter((d) => d.buyer.includes(o.id) || d.seller.includes(o.id)).sort((a, b) => String(b.date).localeCompare(String(a.date)))
  const note = (o.note?.[lang] || o.note?.en || '').replace('[external AI research] ', '')
  const name = (s: (typeof pf)[number]) => s.target_type === 'club' ? clubById[s.target]?.name : ownerById[s.target]?.name
  const Table = ({ rows, title }: { rows: typeof pf; title: string }) => (
    <Panel title={`${title} (${rows.length})`}>
      {rows.length === 0 ? <p className="px-4 py-5 text-sm text-muted">—</p> : (
        <table className="w-full whitespace-nowrap text-[13px]"><tbody>
          {rows.map((s) => (
            <tr key={s.id} className="border-b border-line last:border-0">
              <td className="px-4 py-2.5"><EntityLink href={`#/${s.target_type}/${s.target}`}>{name(s)}</EntityLink>{s.target_type === 'club' && <span className="ml-2 text-[12px] text-muted">{leagueById[clubById[s.target]?.league]?.name}</span>}</td>
              <td className="num px-4 py-2.5 text-right">{fmtPct(s.pct)}</td>
              <td className="px-4 py-2.5 text-[12px] text-muted">{s.control ? (it ? 'controllo' : 'control') : s.lead ? (it ? 'primo azionista' : 'largest holder') : (it ? 'minoranza' : 'minority')}</td>
              <td className="num px-4 py-2.5 text-right text-[12px] text-muted">{s.start?.slice(0, 7) ?? (s.pre2000 ? '< 2000' : '—')} – {s.end?.slice(0, 7) ?? (it ? 'oggi' : 'today')}</td>
              <td className="px-4 py-2.5 text-right"><Provenance title={`${o.name} → ${name(s)}`} sources={s.sources} confidence={s.confidence} verification={s.verification} /></td>
            </tr>
          ))}
        </tbody></table>
      )}
    </Panel>
  )
  return (
    <div>
      <div className="mb-8 border-b border-line pb-6">
        <Label><span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: TYPE_COLOR[o.type] }} />{TYPE[o.type]?.[lang] ?? o.type} · {country(o.hq_country, lang)}{o.ubo_country && o.ubo_country !== o.hq_country ? ` → UBO ${country(o.ubo_country, lang)}` : ''}<OwnerTags o={o} /></Label>
        <h1 className="mt-2 text-[40px] font-medium leading-none tracking-[-0.04em]">{o.name}</h1>
        {note && <p className="mt-3 max-w-3xl text-[14px] leading-relaxed text-muted">{note}</p>}
      </div>
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 space-y-6 xl:col-span-8">
          <ClubHoldings ownerId={o.id} />
          <Table rows={cur} title={it ? 'Partecipazioni dirette registrate (club e società)' : 'Recorded direct stakes (clubs and companies)'} />
          <Table rows={past} title={it ? 'Portafoglio passato' : 'Former portfolio'} />
          {cur.filter((s) => s.target_type === 'club').length + past.filter((s) => s.target_type === 'club').length + indirectClubs(o.id).length > 1 && <Panel title={it ? 'Rete' : 'Network'}><Network root={o} /></Panel>}
          <Panel title={`${it ? 'Operazioni' : 'Deals'} (${od.length})`}>
            {od.length === 0 ? <p className="px-4 py-5 text-sm text-muted">{it ? 'Nessuna operazione registrata.' : 'No deals recorded.'}</p> : (
              <table className="w-full whitespace-nowrap text-[13px]"><tbody>
                {od.map((d) => (
                  <tr key={d.id} className="border-b border-line last:border-0">
                    <td className="num px-4 py-2.5 text-muted">{d.date}</td>
                    <td className="px-4 py-2.5"><EntityLink href={`#/club/${d.club}`}>{clubById[d.club]?.name}</EntityLink></td>
                    <td className="px-4 py-2.5 text-[12px] text-muted">{d.buyer.includes(o.id) ? (it ? 'acquisto' : 'buy') : (it ? 'vendita' : 'sale')}</td>
                    <td className="num px-4 py-2.5 text-right">{d.stake_pct != null ? `${d.stake_pct}%` : 'n.d.'}</td>
                    <td className="num px-4 py-2.5 text-right">{priceText(d) ?? (it ? 'non divulgato' : 'undisclosed')}</td>
                    <td className="px-4 py-2.5 text-right"><Provenance title={`${clubById[d.club]?.name} · ${d.date}`} sources={d.sources} confidence={d.confidence} verification={(d as { verification?: string }).verification ?? 'verified'} /></td>
                  </tr>
                ))}
              </tbody></table>
            )}
          </Panel>
        </div>
        <div className="col-span-12 space-y-6 xl:col-span-4">
          <Panel title={it ? 'Catena di controllo' : 'Chain of control'}>
            <ol className="px-4 py-3 text-[13px]">
              <li className="py-1 font-medium">{o.name.split(' (')[0]}</li>
              {up.map((u) => <li key={u.id} className="border-l border-line-strong py-1 pl-3"><span className="text-muted">↑ </span><EntityLink href={`#/owner/${u.id}`}>{u.name.split(' (')[0]}</EntityLink><span className="num ml-1 text-[11px] text-muted">{u.ubo_country}</span></li>)}
              {!up.length && <li className="py-1 text-muted">{o.ubo_country ? (it ? 'Nessun livello superiore documentato.' : 'No higher level documented.') : (it ? 'UBO non stabilito.' : 'UBO not established.')}</li>}
            </ol>
          </Panel>
          {holders.length > 0 && (
            <Panel title={it ? 'Soci' : 'Shareholders'}>
              <ul className="px-4 py-2">{holders.map((h) => <li key={h.id} className="flex items-center justify-between py-1.5 text-[13px]"><EntityLink href={`#/owner/${h.owner}`}>{ownerById[h.owner]?.name.split(' (')[0]}</EntityLink><span className="num">{fmtPct(h.pct)}</span></li>)}</ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}

export function OwnerTags({ o }: { o: Owner }) {
  const { lang } = useLang()
  return <>{ownerTags(o).map((k) => <span key={k} title={TAG[k].hint[lang]} className={`ml-1.5 inline-block rounded px-1.5 py-px align-middle font-mono text-[10px] uppercase tracking-[0.04em] ${k === 'franchise' ? 'bg-[#0EA5A4]/10 text-[#0B7C7B]' : 'bg-navy/5 text-navy'}`}>{TAG[k][lang]}</span>)}</>
}
