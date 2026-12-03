import { useMemo, useState } from 'react'
import { ArrowUpDown, X, ExternalLink, Columns3 } from 'lucide-react'
import { clubs, clubById, ownerById, stadiumById, leagueById, deals, clubProfile, history, chain, currentStakes, stakesOf, fmtPct, sourceHost, clubCountries, exposuresOfClub, matches, capitalCountry, nation, type Club, type Stake, type Deal } from '@/lib/atlas'
import { useHolding, HoldingFilterBar, HoldingTags, holdingLabel } from '@/lib/holding'
import { useLang, country, TYPE, STADIUM, TYPE_COLOR } from '@/lib/i18n'
import { PageHeader, Panel, Label, Provenance, EntityLink, Status, Confidence, useSourceDrawer } from '@/ui'
import { priceText } from '@/pages/Overview'

const MODEL: Record<string, { en: string; it: string }> = {
  private: { en: 'Private', it: 'Privato' }, listed: { en: 'Listed', it: 'Quotato' }, members: { en: 'Member-owned', it: 'Dei soci' }, single_entity: { en: 'Single entity (MLS)', it: 'Entità unica (MLS)' },
}
const verOf = (s?: { verification?: string }) => s?.verification ?? 'verified'

/* ============================ Directory ============================ */
type ColKey = 'league' | 'country' | 'controller' | 'ubo' | 'capital' | 'model' | 'stadium' | 'conf'
export function ClubsPage() {
  const { lang } = useLang()
  const it = lang === 'it'
  const [q, setQ] = useState('')
  const [f, setF] = useState({ league: '', origin: '', type: '', conf: '', toverify: false })
  const [sort, setSort] = useState<{ k: string; dir: 1 | -1 }>({ k: 'name', dir: 1 })
  const [compact, setCompact] = useState(false)
  const [hidden, setHidden] = useState<Set<ColKey>>(new Set())
  const [showCols, setShowCols] = useState(false)
  const [sel, setSel] = useState<string | null>(null)
  const hf = useHolding()

  const rows = useMemo(() => clubs.map((c) => {
    const p = clubProfile(c)
    const cs = clubCountries(c.id, hf)
    const foreign = cs.filter((o) => o !== nation(c.country))
    return { c, p, cs, capital: foreign.join(' '), name: c.name, league: leagueById[c.league]?.name ?? '', country: country(c.country, lang), controller: p.direct?.name ?? '', ubo: p.origin ? country(p.origin, lang) : '', model: MODEL[c.ownership_model]?.[lang] ?? c.ownership_model, stadium: c.stadium ? (STADIUM[stadiumById[c.stadium]?.club_owned]?.[lang] ?? '') : '', conf: p.stake?.confidence ?? '' }
  }), [lang, hf])
  const shown = rows.filter((r) => (!q || `${r.name} ${r.controller}`.toLowerCase().includes(q.toLowerCase()))
    && (!f.league || r.c.league === f.league) && (!f.origin || r.cs.includes(f.origin)) && (!f.type || r.p.top?.type === f.type)
    && (!f.conf || r.conf === f.conf) && (!f.toverify || verOf(r.p.stake) !== 'verified'))
    .sort((a, b) => String((a as never)[sort.k]).localeCompare(String((b as never)[sort.k])) * sort.dir)
  const tokens = Object.entries(f).filter(([, v]) => v)
  const cols: [ColKey, string][] = [['league', it ? 'Campionato' : 'League'], ['country', it ? 'Paese' : 'Country'], ['controller', it ? 'Controllante' : 'Controller'], ['ubo', it ? 'Paese UBO' : 'UBO country'], ['capital', it ? 'Capitale estero' : 'Foreign capital'], ['model', it ? 'Modello' : 'Ownership model'], ['stadium', it ? 'Stadio di proprietà' : 'Stadium owned'], ['conf', it ? 'Affidabilità' : 'Confidence']]
  const sel_ = 'h-8 w-auto max-w-[200px] rounded-md border border-line bg-surface px-2 text-[13px] text-navy'
  const py = compact ? 'py-1.5' : 'py-2.5'
  const Th = ({ k, children, sticky = false }: { k: string; children: React.ReactNode; sticky?: boolean }) => (
    <th className={`whitespace-nowrap bg-white px-3 py-2.5 text-left font-mono text-[11px] uppercase tracking-[0.04em] text-muted ${sticky ? 'sticky left-0 z-10' : ''}`}>
      <button onClick={() => setSort({ k, dir: sort.k === k ? (-sort.dir as 1 | -1) : 1 })} className="inline-flex items-center gap-1 hover:text-navy">{children}<ArrowUpDown size={11} className={sort.k === k ? 'text-blue' : 'opacity-40'} /></button>
    </th>
  )
  const selected = sel ? rows.find((r) => r.c.id === sel) : null
  return (
    <div>
      <PageHeader title="Clubs" sub={it ? 'Tabella di lavoro: filtra, ordina, apri l’anteprima o la scheda completa.' : 'Working table: filter, sort, open a preview or the full profile.'} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={it ? 'Cerca club o controllante' : 'Search club or controller'} className={`${sel_} w-60`} />
        <select className={sel_} value={f.league} onChange={(e) => setF({ ...f, league: e.target.value })}><option value="">{it ? 'Campionato' : 'League'}</option>{[...new Set(clubs.map((c) => c.league))].map((l) => <option key={l} value={l}>{leagueById[l]?.name}</option>)}</select>
        <select className={sel_} value={f.origin} onChange={(e) => setF({ ...f, origin: e.target.value })}><option value="">{it ? 'Origine capitale' : 'Capital origin'}</option>{[...new Set(rows.flatMap((r) => r.cs))].sort().map((o) => <option key={o} value={o}>{country(o, lang)}</option>)}</select>
        <select className={sel_} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="">{it ? 'Tipo investitore' : 'Investor type'}</option>{Object.keys(TYPE).map((t) => <option key={t} value={t}>{TYPE[t][lang]}</option>)}</select>
        <select className={sel_} value={f.conf} onChange={(e) => setF({ ...f, conf: e.target.value })}><option value="">{it ? 'Affidabilità' : 'Confidence'}</option>{['A', 'B', 'C'].map((c) => <option key={c}>{c}</option>)}</select>
        <label className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[13px]"><input type="checkbox" checked={f.toverify} onChange={(e) => setF({ ...f, toverify: e.target.checked })} />{it ? 'Da verificare' : 'To verify'}</label>
        <HoldingFilterBar />
        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <button onClick={() => setShowCols(!showCols)} className={`${sel_} inline-flex items-center gap-1.5`}><Columns3 size={14} />{it ? 'Colonne' : 'Columns'}</button>
            {showCols && <div className="absolute right-0 z-20 mt-1 w-52 rounded-md border border-line bg-surface p-2 shadow-lg">{cols.map(([k, l]) => <label key={k} className="flex items-center gap-2 px-1 py-1 text-[13px]"><input type="checkbox" checked={!hidden.has(k)} onChange={() => { const h = new Set(hidden); h.has(k) ? h.delete(k) : h.add(k); setHidden(h) }} />{l}</label>)}</div>}
          </div>
          <div className="flex overflow-hidden rounded-md border border-line text-[12px]">
            <button onClick={() => setCompact(false)} className={`px-2.5 py-1.5 ${!compact ? 'bg-navy text-white' : 'bg-surface text-muted'}`}>{it ? 'Comodo' : 'Comfortable'}</button>
            <button onClick={() => setCompact(true)} className={`px-2.5 py-1.5 ${compact ? 'bg-navy text-white' : 'bg-surface text-muted'}`}>{it ? 'Compatto' : 'Compact'}</button>
          </div>
        </div>
      </div>
      {tokens.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {tokens.map(([k, v]) => <button key={k} onClick={() => setF({ ...f, [k]: k === 'toverify' ? false : '' })} className="inline-flex items-center gap-1 rounded border border-line bg-surface px-2 py-0.5 text-[12px] text-navy">{k === 'toverify' ? (it ? 'Da verificare' : 'To verify') : k === 'league' ? leagueById[String(v)]?.name : k === 'origin' ? country(String(v), lang) : k === 'type' ? TYPE[String(v)]?.[lang] : String(v)}<X size={11} /></button>)}
          <button onClick={() => setF({ league: '', origin: '', type: '', conf: '', toverify: false })} className="text-[12px] text-blue hover:underline">{it ? 'Azzera' : 'Clear all'}</button>
        </div>
      )}
      <div className="flex gap-5">
        <div className="min-w-0 flex-1 overflow-auto rounded-md border border-line bg-surface" style={{ maxHeight: 'calc(100vh - 230px)' }}>
          <table className="w-full border-collapse whitespace-nowrap text-[13px]">
            <thead className="sticky top-0 z-10 border-b border-line">
              <tr><Th k="name" sticky>Club</Th>{cols.filter(([k]) => !hidden.has(k)).map(([k, l]) => <Th key={k} k={k}>{l}</Th>)}</tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.c.id} onClick={() => setSel(r.c.id)} className={`cursor-pointer border-b border-line ${sel === r.c.id ? 'bg-canvas' : 'hover:bg-canvas'}`}>
                  <td className={`sticky left-0 bg-inherit px-3 ${py} font-medium`}><EntityLink href={`#/club/${r.c.id}`}>{r.name}</EntityLink></td>
                  {!hidden.has('league') && <td className={`px-3 ${py} text-muted`}>{r.league}</td>}
                  {!hidden.has('country') && <td className={`px-3 ${py}`}><span className="num mr-1.5 text-[11px] text-muted">{r.c.country}</span>{r.country}</td>}
                  {!hidden.has('controller') && <td className={`max-w-[280px] truncate px-3 ${py}`}>{r.p.top && <span className="mr-2 inline-block h-2 w-2 rounded-full align-middle" style={{ background: TYPE_COLOR[r.p.top.type] }} title={TYPE[r.p.top.type]?.[lang]} />}{r.p.direct ? <EntityLink href={`#/owner/${r.p.direct.id}`}>{r.controller}</EntityLink> : <span className="text-muted">—</span>}</td>}
                  {!hidden.has('ubo') && <td className={`px-3 ${py}`}>{r.p.origin ? <><span className="num mr-1.5 text-[11px] text-muted">{r.p.origin}</span>{r.ubo}</> : <span className="text-muted">{it ? 'non stabilito' : 'not established'}</span>}</td>}
                  {!hidden.has('capital') && <td className={`px-3 ${py}`}>{r.capital ? r.capital.split(' ').map((o) => <span key={o} className="num mr-1 rounded bg-canvas px-1 text-[11px]">{o}</span>) : <span className="text-muted">—</span>}</td>}
                  {!hidden.has('model') && <td className={`px-3 ${py} text-muted`}>{r.model}</td>}
                  {!hidden.has('stadium') && <td className={`px-3 ${py} text-muted`}>{r.stadium || '—'}</td>}
                  {!hidden.has('conf') && <td className={`px-3 ${py}`}>{r.p.stake ? <Provenance title={`${r.name}: ${it ? 'controllo' : 'control'}`} sources={r.p.stake.sources} confidence={r.p.stake.confidence} verification={verOf(r.p.stake)} /> : '—'}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {selected && <ClubPreview r={selected} onClose={() => setSel(null)} />}
      </div>
      <div className="mt-2 text-[12px] text-muted">{shown.length} / {rows.length} clubs · {it ? 'Origine e capitale estero' : 'Origin and foreign capital'}: {holdingLabel(hf, it)}</div>
    </div>
  )
}

function ClubPreview({ r, onClose }: { r: { c: Club; p: ReturnType<typeof clubProfile> }; onClose: () => void }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const h = history(r.c.id)
  return (
    <aside className="w-[340px] shrink-0 self-start rounded-md border border-line bg-surface">
      <div className="flex items-start justify-between border-b border-line px-4 py-3">
        <div><Label>{leagueById[r.c.league]?.name}</Label><div className="mt-0.5 text-[15px] font-semibold">{r.c.name}</div></div>
        <button onClick={onClose} className="rounded p-1 text-muted hover:bg-canvas"><X size={15} /></button>
      </div>
      <dl className="space-y-2.5 px-4 py-3 text-[13px]">
        <div><dt className="text-[11px] text-muted">{it ? 'Controllante' : 'Controller'}</dt><dd>{r.p.direct?.name ?? '—'} {r.p.stake && <span className="num text-muted">· {fmtPct(r.p.stake.pct)}</span>}</dd></div>
        <div><dt className="text-[11px] text-muted">{it ? 'Proprietario finale' : 'Ultimate owner'}</dt><dd>{r.p.top?.name ?? (it ? 'non stabilito' : 'not established')}</dd></div>
        <div><dt className="text-[11px] text-muted">{it ? 'Cambi di controllo registrati' : 'Control changes recorded'}</dt><dd className="num">{h.filter((x) => x.control).length}</dd></div>
      </dl>
      <div className="border-t border-line px-4 py-3"><a href={`#/club/${r.c.id}`} className="inline-flex items-center gap-1.5 rounded-md bg-navy px-3 py-1.5 text-[13px] text-white hover:bg-navy/85">{it ? 'Apri scheda' : 'Open profile'} <ExternalLink size={13} /></a></div>
    </aside>
  )
}

/* ============================ Profile ============================ */
function OwnershipTree({ c }: { c: Club }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const holders = currentStakes('club', c.id).sort((a, b) => Number(b.control) - Number(a.control) || (b.pct ?? 0) - (a.pct ?? 0))
  const Node = ({ name, sub, href, tone = 'default', color }: { name: string; sub?: string; href?: string; tone?: 'club' | 'default' | 'missing'; color?: string }) => (
    <div className={`min-w-[170px] max-w-[230px] rounded-md border px-3 py-2 ${tone === 'club' ? 'border-navy bg-navy text-white' : tone === 'missing' ? 'border-dashed border-line-strong bg-canvas text-muted' : 'border-line bg-surface'}`} style={color ? { boxShadow: `inset 3px 0 0 ${color}` } : undefined}>
      {href ? <a href={href} className="block text-[13px] font-medium leading-tight hover:text-blue">{name}</a> : <div className="text-[13px] font-medium leading-tight">{name}</div>}
      {sub && <div className={`mt-0.5 text-[11px] ${tone === 'club' ? 'text-white/60' : 'text-muted'}`}>{sub}</div>}
    </div>
  )
  const Edge = ({ s }: { s?: Stake }) => (
    <div className="flex w-24 shrink-0 flex-col items-center justify-center">
      <span className="num text-[11px] text-navy">{s?.pct != null ? fmtPct(s.pct) : (it ? 'n.d.' : 'not disclosed')}</span>
      <span className="my-1 h-px w-full bg-line-strong" />
      {s && <Provenance title={`${ownerById[s.owner]?.name} → ${s.target}`} sources={s.sources} confidence={s.confidence} verification={verOf(s)} />}
    </div>
  )
  if (!holders.length) return <p className="px-4 py-6 text-sm text-muted">{it ? 'Nessun proprietario documentato.' : 'No documented owner.'}</p>
  return (
    <div className="overflow-x-auto px-4 py-4">
      <div className="flex items-start">
        <div className="pt-1"><Node name={c.name} sub={`${leagueById[c.league]?.name}`} tone="club" /></div>
        <div className="flex flex-col gap-3 border-l border-line-strong pl-0">
          {holders.map((h) => {
            const o = ownerById[h.owner]
            const up = chain(h.owner).slice(1)
            let prev = h.owner
            return (
              <div key={h.id} className="flex items-start">
                <Edge s={h} />
                <Node name={o?.name ?? h.owner} sub={`${TYPE[o?.type]?.[lang] ?? o?.type} · ${country(o?.ubo_country, lang)}${h.control ? ` · ${it ? 'controllo' : 'control'}` : ''}`} href={`#/owner/${h.owner}`} color={TYPE_COLOR[o?.type]} />
                {up.map((u) => {
                  const link = currentStakes('owner', prev).find((x) => x.control); prev = u.id
                  return <div key={u.id} className="flex items-start"><Edge s={link} /><Node name={u.name} sub={`${TYPE[u.type]?.[lang] ?? u.type} · ${country(u.ubo_country, lang)}`} href={`#/owner/${u.id}`} color={TYPE_COLOR[u.type]} /></div>
                })}
                {h.control && up.length === 0 && !o?.ubo_country && <div className="flex items-start"><Edge /><Node name={it ? 'UBO non stabilito' : 'UBO not established'} tone="missing" /></div>}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Timeline({ c, onPick }: { c: Club; onPick: (from: string, to: string) => void }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const periods = stakesOf('club', c.id).filter((s) => (s.control || s.lead) && (s.start || s.pre2000)).sort((a, b) => String(a.start ?? '1999').localeCompare(String(b.start ?? '1999')))
  if (!periods.length) return <p className="px-4 py-6 text-sm text-muted">{it ? 'Nessun periodo di controllo datato.' : 'No dated control periods.'}</p>
  const y = (d: string | null) => (d ? Number(d.slice(0, 4)) + (d.length >= 7 ? (Number(d.slice(5, 7)) - 1) / 12 : 0) : 2026.95)
  const min = Math.max(2000, Math.floor(Math.min(...periods.map((p) => (p.start ? y(p.start) : 1999))))), max = 2027
  const pos = (v: number) => ((Math.max(v, min) - min) / (max - min)) * 100
  const shades = ['#0A0A0A', '#5A5A5A', '#0060F0', '#8A8A8A', '#2F2F2F', '#A3A3A3']
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i).filter((t) => (t - min) % (max - min > 14 ? 4 : 2) === 0)
  return (
    <div className="px-4 py-4">
      <div className="relative h-9">
        {periods.map((p, i) => {
          const a = p.start ? pos(y(p.start)) : 0, b = pos(y(p.end))
          return (
            <button key={p.id} onClick={() => onPick(p.start ?? '', p.end ?? '9999')} title={`${ownerById[p.owner]?.name}: ${p.start ?? (it ? 'prima del 2000' : 'before 2000')} – ${p.end ?? (it ? 'oggi' : 'today')}`}
              className="absolute top-0 h-9 overflow-hidden rounded-[3px] border border-white px-2 text-left text-[11px] text-white hover:brightness-110" style={{ left: `${a}%`, width: `${Math.max(b - a, 0.8)}%`, background: TYPE_COLOR[ownerById[p.owner]?.type] ?? shades[i % shades.length] }}>
              <span className="block truncate leading-9">{ownerById[p.owner]?.name.split(' (')[0]}</span>
            </button>
          )
        })}
      </div>
      <div className="relative mt-1 h-4 border-t border-line">
        {ticks.map((t) => <span key={t} className="num absolute top-1 -translate-x-1/2 text-[10px] text-muted" style={{ left: `${pos(t)}%` }}>{t}</span>)}
      </div>
      <p className="mt-2 text-[11px] text-muted">{it ? 'Ogni segmento è un periodo di controllo. Clicca per filtrare le operazioni.' : 'Each segment is a control period. Click to filter deals.'}</p>
    </div>
  )
}

/** Every owner whose capital reaches the club today, directly or through other companies. */
function CapitalBehind({ c }: { c: Club }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const hf = useHolding()
  const all = exposuresOfClub(c.id)
  const xs = all.filter((e) => matches(e, hf)).sort((a, b) => Number(a.mode === 'indirect') - Number(b.mode === 'indirect') || Number(a.level === 'minority') - Number(b.level === 'minority') || (b.effPct ?? 0) - (a.effPct ?? 0))
  return (
    <Panel title={`${it ? 'Capitale dietro il club' : 'Capital behind the club'} (${xs.length}/${all.length})`} action={<HoldingFilterBar />}>
      {xs.length === 0 ? <p className="px-4 py-5 text-sm text-muted">{it ? 'Nessuna partecipazione con questo filtro.' : 'No holdings with this filter.'}</p> : (
        <table className="w-full whitespace-nowrap text-[13px]"><tbody>
          {xs.map((e) => {
            const o = ownerById[e.owner], from = capitalCountry(e)
            return (
              <tr key={e.owner} className="border-b border-line last:border-0">
                <td className="max-w-[320px] truncate px-4 py-2.5"><span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: TYPE_COLOR[o?.type ?? 'other'] }} /><EntityLink href={`#/owner/${e.owner}`}>{o?.name.split(' (')[0]}</EntityLink>{e.via.length > 0 && <div className="pl-4 text-[11px] text-muted">via {e.via.map((v) => ownerById[v]?.name.split(' (')[0]).join(' → ')}</div>}</td>
                <td className="px-4 py-2.5"><span className="num text-[12px]" style={{ color: from && from !== nation(c.country) ? '#0A0A0A' : '#8A8A8A' }}>{from ?? '—'}</span></td>
                <td className="px-4 py-2.5"><HoldingTags e={e} /></td>
                <td className="num px-4 py-2.5 text-right">{e.mode === 'direct' ? fmtPct(e.pct) : e.effPct != null ? `≈${fmtPct(e.effPct)}` : fmtPct(null)}</td>
              </tr>
            )
          })}
        </tbody></table>
      )}
      <p className="border-t border-line px-4 py-2 text-[11px] text-muted">{it ? 'Indiretta: il socio arriva al club attraverso altre società. Maggioranza: controllo del club e di ogni passaggio della catena. Per le indirette la quota è quella effettiva (prodotto delle quote lungo la catena), quando tutte sono note.' : 'Indirect: the owner reaches the club through other companies. Majority: control of the club and of every link in the chain. For indirect holdings the stake is the effective one (product of the stakes along the chain), when all are known.'}</p>
    </Panel>
  )
}

export function ClubPage({ id }: { id: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const open = useSourceDrawer()
  const [range, setRange] = useState<[string, string] | null>(null)
  const c = clubById[id]
  if (!c) return <p>Not found.</p>
  const p = clubProfile(c)
  const s = c.stadium ? stadiumById[c.stadium] : null
  const all = stakesOf('club', c.id)
  const cd = deals.filter((d) => d.club === c.id).filter((d) => !range || (String(d.date) >= range[0].slice(0, 4) && String(d.date) <= range[1])).sort((a, b) => String(b.date).localeCompare(String(a.date)))
  const sources = [...new Set([...all.flatMap((x) => x.sources), ...deals.filter((d) => d.club === c.id).flatMap((d) => d.sources)])]
  const grades = ['A', 'B', 'C'].map((g) => [g, all.filter((x) => x.confidence === g).length] as const)
  const toVerify = all.filter((x) => verOf(x) !== 'verified').length
  const related = [...new Set(all.map((x) => x.owner))].map((o) => ownerById[o]).filter(Boolean)
  const missing = [!s && (it ? 'Stadio' : 'Stadium'), s && !s.capacity && (it ? 'Capienza stadio' : 'Stadium capacity'), p.stake?.pct == null && (it ? 'Quota del controllante' : 'Controller stake'), !p.origin && 'UBO', (it ? 'Dati di bilancio (v1)' : 'Financials (v1)')].filter(Boolean) as string[]
  return (
    <div>
      {/* Entity header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <Label>{leagueById[c.league]?.name} · {c.city} · {country(c.country, lang)}</Label>
          <h1 className="mt-2 text-[40px] font-medium leading-none tracking-[-0.04em]">{c.name}</h1>
          <div className="mt-1 text-[13px] text-muted">{it ? 'Controllo attuale' : 'Current control'}: {p.direct ? <EntityLink href={`#/owner/${p.direct.id}`}>{p.direct.name}</EntityLink> : '—'}{p.top && p.top.id !== p.direct?.id && <> → <EntityLink href={`#/owner/${p.top.id}`}>{p.top.name}</EntityLink></>}</div>
        </div>
        <div className="text-right text-[12px] text-muted">{it ? 'Ultimo controllo dati' : 'Last checked'} <span className="num text-navy">{p.stake?.last_checked ?? '—'}</span></div>
      </div>
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 space-y-5 xl:col-span-8">
          <Panel title={it ? 'Albero della proprietà' : 'Ownership tree'}><OwnershipTree c={c} /></Panel>
          <CapitalBehind c={c} />
          <Panel title={it ? 'Periodi di controllo' : 'Ownership timeline'} action={range && <button onClick={() => setRange(null)} className="text-[12px] text-blue hover:underline">{it ? 'Rimuovi filtro' : 'Clear filter'}</button>}><Timeline c={c} onPick={(a, b) => setRange([a, b])} /></Panel>
          <Panel title={it ? 'Operazioni' : 'Deals'}>
            {cd.length === 0 ? <p className="px-4 py-6 text-sm text-muted">{it ? 'Nessuna operazione registrata.' : 'No deals recorded.'}</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead className="border-b border-line text-left font-mono text-[11px] uppercase tracking-[0.04em] text-muted">
                    <tr>{(it ? ['Chiusura', 'Compratore', 'Venditore', 'Quota', 'Prezzo originale', 'Prezzo EUR', 'Debito', 'Fonte'] : ['Closing', 'Buyer', 'Seller', 'Stake', 'Original price', 'EUR price', 'Debt', 'Source']).map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {cd.map((d: Deal) => {
                      const po = (d as Deal & { price_original?: { amount: number | null; currency: string | null }; includes_debt?: boolean | null }).price_original
                      const debt = (d as Deal & { includes_debt?: boolean | null }).includes_debt
                      return (
                        <tr key={d.id} className="border-b border-line align-top">
                          <td className="num whitespace-nowrap px-3 py-2.5 text-muted">{d.date}</td>
                          <td className="px-3 py-2.5">{d.buyer[0] ? <EntityLink href={`#/owner/${d.buyer[0]}`}>{ownerById[d.buyer[0]]?.name ?? d.buyer[0]}</EntityLink> : '—'}</td>
                          <td className="px-3 py-2.5 text-muted">{d.seller[0] ? (ownerById[d.seller[0]]?.name ?? d.seller[0]) : '—'}</td>
                          <td className="num px-3 py-2.5">{d.stake_pct != null ? `${d.stake_pct}%` : <span className="text-muted">n.d.</span>}</td>
                          <td className="num px-3 py-2.5">{po?.amount ? `${po.currency} ${(po.amount / 1e6).toLocaleString('en', { maximumFractionDigits: 1 })}m` : <span className="text-muted">{it ? 'non divulgato' : 'undisclosed'}</span>}</td>
                          <td className="num px-3 py-2.5">{d.price_eur ? priceText(d) : <span className="text-muted">—</span>}</td>
                          <td className="px-3 py-2.5 text-muted">{debt == null ? '—' : debt ? (it ? 'incluso' : 'included') : (it ? 'escluso' : 'excluded')}</td>
                          <td className="px-3 py-2.5"><Provenance title={`${c.name} · ${d.date}`} sources={d.sources} confidence={d.confidence} verification={verOf(d as never)} note={d.note?.en || (d as Deal & { structure?: string }).structure || ''} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
          <Panel title={it ? 'Stadio' : 'Stadium'}>
            {s ? (
              <dl className="grid grid-cols-2 gap-4 px-4 py-4 text-[13px] md:grid-cols-5">
                <div className="md:col-span-2"><dt className="text-[11px] text-muted">{it ? 'Nome' : 'Name'}</dt><dd className="mt-0.5 font-medium">{s.name}</dd></div>
                <div><dt className="text-[11px] text-muted">{it ? 'Capienza' : 'Capacity'}</dt><dd className="num mt-0.5">{s.capacity ? s.capacity.toLocaleString('en') : '—'}</dd></div>
                <div><dt className="text-[11px] text-muted">{it ? 'Apertura' : 'Opened'}</dt><dd className="num mt-0.5">{s.opened ?? '—'}</dd></div>
                <div><dt className="text-[11px] text-muted">{it ? 'Proprietà' : 'Ownership'}</dt><dd className="mt-0.5">{STADIUM[s.club_owned]?.[lang] ?? '—'} <span className="text-muted">· {s.owner_type}</span></dd></div>
                <div className="col-span-full flex items-center gap-3 text-[12px] text-muted"><Status v={s.verification} />{(s as { capacity_source?: string | null }).capacity_source && <button onClick={() => open({ title: s.name, sources: [(s as { capacity_source?: string }).capacity_source!], verification: s.verification })} className="text-blue hover:underline">{it ? 'Fonte' : 'Source'}</button>}</div>
              </dl>
            ) : <p className="px-4 py-6 text-sm text-muted">{it ? 'Stadio non ancora documentato.' : 'Stadium not yet documented.'}</p>}
          </Panel>
        </div>
        {/* Context rail */}
        <div className="col-span-12 space-y-5 xl:col-span-4">
          <Panel title={it ? 'Qualità del dato' : 'Data quality'}>
            <div className="grid grid-cols-4 divide-x divide-line border-b border-line text-center">
              {grades.map(([g, n]) => <div key={g} className="py-3"><Confidence c={g} plain /><div className="num mt-1 text-[15px]">{n}</div></div>)}
              <div className="py-3"><span className="text-[11px] text-amber">●</span><div className="num mt-1 text-[15px]">{toVerify}</div></div>
            </div>
            <p className="px-4 py-2.5 text-[11px] text-muted">{it ? `Record di proprietà per livello di affidabilità; ${toVerify} su ${all.length} da verificare.` : `Ownership records by confidence grade; ${toVerify} of ${all.length} to verify.`}</p>
          </Panel>
          <Panel title={`${it ? 'Fonti' : 'Sources'} (${sources.length})`}>
            <ul className="max-h-72 overflow-y-auto px-4 py-2">
              {sources.map((u) => <li key={u} className="truncate py-1 text-[12px]"><a href={u} target="_blank" rel="noreferrer" className="text-blue hover:underline">{sourceHost(u)}</a> <span className="text-muted">{u.replace(/^https?:\/\/(www\.)?[^/]+/, '').slice(0, 48)}</span></li>)}
            </ul>
          </Panel>
          <Panel title={it ? 'Investitori collegati' : 'Related investors'}>
            <ul className="px-4 py-2">{related.map((o) => <li key={o.id} className="flex items-center justify-between py-1.5 text-[13px]"><EntityLink href={`#/owner/${o.id}`}>{o.name.split(' (')[0]}</EntityLink><span className="num text-[11px] text-muted">{o.ubo_country ?? '—'}</span></li>)}</ul>
          </Panel>
          <Panel title={it ? 'Campi mancanti' : 'Missing fields'}>
            <ul className="px-4 py-2">{missing.map((m) => <li key={m} className="py-1 text-[13px] text-muted">— {m}</li>)}</ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}
