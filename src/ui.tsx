import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { LayoutGrid, Globe2, Shield, Users, BookOpen, Search, X, PanelLeftClose, PanelLeftOpen, ExternalLink } from 'lucide-react'
import { clubs, owners, deals, clubById, ownerById, clubProfile, leagueById, sourceHost } from '@/lib/atlas'
import { useLang, country, COUNTRY, type Lang } from '@/lib/i18n'

export const DATASET_DATE = '2 Dec 2026'

/* ---------- Source drawer (shared by every page) ---------- */
export type SourceInfo = { title: string; sources: string[]; confidence?: string; verification?: string; note?: string }
const DrawerCtx = createContext<(s: SourceInfo | null) => void>(() => {})
export const useSourceDrawer = () => useContext(DrawerCtx)

function SourceDrawer({ info, onClose }: { info: SourceInfo | null; onClose: () => void }) {
  const { lang } = useLang()
  const it = lang === 'it'
  if (!info) return null
  return (
    <div className="fixed inset-0 z-40" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="absolute right-0 top-0 h-full w-[360px] overflow-y-auto border-l border-line bg-surface p-5 shadow-[-12px_0_32px_rgba(16,28,44,0.10)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-muted">{it ? 'Fonte e affidabilità' : 'Source & confidence'}</div>
            <h3 className="mt-1 text-base font-semibold text-navy">{info.title}</h3>
          </div>
          <button onClick={onClose} className="rounded p-1 text-muted hover:bg-canvas hover:text-navy" aria-label="Close"><X size={16} /></button>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-line py-3 text-sm">
          <div><dt className="text-[11px] text-muted">{it ? 'Affidabilità' : 'Confidence'}</dt><dd className="mt-1"><Confidence c={info.confidence} plain /></dd></div>
          <div><dt className="text-[11px] text-muted">{it ? 'Stato' : 'Status'}</dt><dd className="mt-1"><Status v={info.verification} /></dd></div>
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {it ? 'L’affidabilità riguarda la qualità della fonte (A ufficiale, B autorevole, C singola o debole). Lo stato dice se il dato è stato ricontrollato in modo indipendente.'
            : 'Confidence grades the source (A official, B authoritative, C single or limited). Status says whether the figure has been independently re-checked.'}
        </p>
        {info.note && <p className="mt-4 text-sm leading-relaxed text-navy">{info.note.replace('[external AI research] ', '')}</p>}
        <h4 className="mt-5 text-[11px] uppercase tracking-wide text-muted">{it ? 'Fonti' : 'Sources'} ({info.sources.length})</h4>
        <ul className="mt-2 space-y-2">
          {info.sources.length === 0 && <li className="text-sm text-muted">{it ? 'Nessuna fonte registrata.' : 'No source recorded.'}</li>}
          {info.sources.map((u) => (
            <li key={u} className="rounded border border-line p-2.5">
              <a href={u} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-medium text-blue hover:underline">{sourceHost(u)} <ExternalLink size={12} /></a>
              <div className="mt-1 break-all text-[11px] text-muted">{u}</div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}

/* ---------- Confidence (A/B/C) and verification status: two separate signals ---------- */
export function Confidence({ c, plain = false, onClick }: { c?: string; plain?: boolean; onClick?: () => void }) {
  if (!c) return <span className="text-muted">—</span>
  const el = <span className="num inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[3px] border border-line-strong px-1 text-[11px] text-navy/80">{c}</span>
  if (plain || !onClick) return el
  return <button onClick={onClick} className="hover:opacity-70" title="Source">{el}</button>
}
export function Status({ v }: { v?: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const map: Record<string, [string, string]> = {
    verified: [it ? 'Verificato' : 'Verified', 'bg-mint'],
    to_verify: [it ? 'Da verificare' : 'To verify', 'bg-amber'],
    disputed: [it ? 'Contestato' : 'Disputed', 'bg-critical'],
    undisclosed: [it ? 'Non divulgato' : 'Undisclosed', 'bg-muted/50'],
  }
  const [label, dot] = map[v ?? ''] ?? ['—', 'bg-transparent']
  return <span className="inline-flex items-center gap-1.5 text-xs text-muted"><span className={`h-1.5 w-1.5 rounded-full ${dot}`} />{label}</span>
}
/** Compact provenance cue for a row: grade + amber dot when not verified; opens the drawer. */
export function Provenance({ title, sources, confidence, verification, note }: SourceInfo) {
  const open = useSourceDrawer()
  return (
    <button onClick={(e) => { e.stopPropagation(); open({ title, sources, confidence, verification, note }) }} className="inline-flex items-center gap-1.5 align-middle hover:opacity-70" title="Source">
      <Confidence c={confidence} plain />
      {verification !== 'verified' && <span className="h-1.5 w-1.5 rounded-full bg-amber" />}
    </button>
  )
}

/* ---------- Command search (Cmd/Ctrl + K) ---------- */
type Hit = { group: string; label: string; sub: string; href: string }
function CommandSearch({ open, setOpen }: { open: boolean; setOpen: (b: boolean) => void }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const [q, setQ] = useState('')
  const index: Hit[] = useMemo(() => [
    ...clubs.map((c) => ({ group: 'Clubs', label: c.name, sub: `${leagueById[c.league]?.name ?? ''} · ${clubProfile(c).direct?.name ?? '—'}`, href: `#/club/${c.id}` })),
    ...owners.map((o) => ({ group: it ? 'Investitori' : 'Investors', label: o.name, sub: country(o.ubo_country, lang), href: `#/owner/${o.id}` })),
    ...Object.keys(COUNTRY).map((k) => ({ group: it ? 'Paesi' : 'Countries', label: country(k, lang), sub: k, href: `#/countries/${k}` })),
    ...deals.filter((d) => d.buyer[0]).map((d) => ({ group: it ? 'Operazioni' : 'Deals', label: `${clubById[d.club]?.name} ← ${ownerById[d.buyer[0]]?.name.split(' (')[0] ?? ''}`, sub: String(d.date), href: `#/club/${d.club}` })),
  ], [lang])
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true) } if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f)
  }, [setOpen])
  if (!open) return null
  const hits = q.trim().length < 2 ? [] : index.filter((h) => h.label.toLowerCase().includes(q.toLowerCase()))
  const groups = [...new Set(hits.map((h) => h.group))]
  return (
    <div className="fixed inset-0 z-50 bg-ink/30 pt-[12vh]" onClick={() => setOpen(false)}>
      <div onClick={(e) => e.stopPropagation()} className="mx-auto w-[640px] max-w-[92vw] overflow-hidden rounded-lg border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search size={16} className="text-muted" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={it ? 'Cerca club, investitori, paesi, operazioni…' : 'Search clubs, investors, countries, deals…'} className="w-full bg-transparent py-3.5 text-[15px] text-navy outline-none placeholder:text-muted" />
          <kbd className="num rounded border border-line px-1.5 text-[10px] text-muted">ESC</kbd>
        </div>
        <div className="max-h-[52vh] overflow-y-auto py-1">
          {q.trim().length < 2 && <p className="px-4 py-6 text-sm text-muted">{it ? 'Scrivi almeno due lettere. Es. Milan, PIF, Stati Uniti.' : 'Type at least two letters. E.g. Milan, PIF, United States.'}</p>}
          {q.trim().length >= 2 && hits.length === 0 && <p className="px-4 py-6 text-sm text-muted">{it ? 'Nessun risultato.' : 'No results.'}</p>}
          {groups.map((g) => (
            <div key={g} className="py-1">
              <div className="px-4 py-1.5 text-[11px] uppercase tracking-wide text-muted">{g}</div>
              {hits.filter((h) => h.group === g).slice(0, 6).map((h) => (
                <a key={h.href + h.label} href={h.href} onClick={() => setOpen(false)} className="flex items-baseline justify-between gap-4 px-4 py-2 hover:bg-canvas">
                  <span className="truncate text-navy">{h.label}</span><span className="shrink-0 truncate text-xs text-muted">{h.sub}</span>
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------- App shell ---------- */
export function AppShell({ route, children }: { route: string[]; children: React.ReactNode }) {
  const { lang, setLang } = useLang()
  const it = lang === 'it'
  const [collapsed, setCollapsed] = useState(false)
  const [search, setSearch] = useState(false)
  const [drawer, setDrawer] = useState<SourceInfo | null>(null)
  const nav = [
    { to: '/', icon: LayoutGrid, label: it ? 'Panoramica' : 'Overview', match: (r: string[]) => r.length === 0 },
    { to: '/countries', icon: Globe2, label: it ? 'Paesi' : 'Countries', match: (r: string[]) => r[0] === 'countries' },
    { to: '/clubs', icon: Shield, label: 'Clubs', match: (r: string[]) => r[0] === 'clubs' || r[0] === 'club' },
    { to: '/owners', icon: Users, label: it ? 'Investitori' : 'Investors', match: (r: string[]) => r[0] === 'owners' || r[0] === 'owner' },
    { to: '/methodology', icon: BookOpen, label: it ? 'Metodo' : 'Method', match: (r: string[]) => r[0] === 'methodology' },
  ]
  const current = nav.find((n) => n.match(route))
  return (
    <DrawerCtx.Provider value={setDrawer}>
      <div className="flex min-h-screen">
        <aside className={`sticky top-0 flex h-screen shrink-0 flex-col bg-ink text-white/80 ${collapsed ? 'w-[68px]' : 'w-[232px]'}`}>
          <a href="#/" className="flex h-16 items-center gap-2.5 px-5 text-white">
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden><circle cx="10" cy="10" r="8.5" fill="none" stroke="#31B8C6" strokeWidth="1.2" /><path d="M1.5 10h17M10 1.5c3 3 3 14 0 17M10 1.5c-3 3-3 14 0 17" fill="none" stroke="#31B8C6" strokeWidth="1" /></svg>
            {!collapsed && <span className="text-[15px] font-semibold tracking-tight">Football Atlas</span>}
          </a>
          <nav className="mt-2 flex flex-col gap-0.5 px-3">
            {nav.map((n) => {
              const active = n.match(route)
              return (
                <a key={n.to} href={`#${n.to}`} title={n.label} className={`flex items-center gap-3 rounded-md px-2.5 py-2 text-[13px] ${active ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white'}`}>
                  <n.icon size={16} className={active ? 'text-cyan' : ''} />{!collapsed && n.label}
                </a>
              )
            })}
          </nav>
          <div className="mt-auto border-t border-white/10 p-3 text-[11px] text-white/50">
            {!collapsed && <div className="px-2 pb-2">{it ? 'Dataset aggiornato al' : 'Dataset as of'} <span className="num text-white/70">{DATASET_DATE}</span></div>}
            <button onClick={() => setCollapsed(!collapsed)} className="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-white/5 hover:text-white">
              {collapsed ? <PanelLeftOpen size={15} /> : <><PanelLeftClose size={15} />{it ? 'Comprimi' : 'Collapse'}</>}
            </button>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-line bg-surface/95 px-6 backdrop-blur">
            <div className="text-[13px] text-muted">Football Atlas <span className="mx-1.5">/</span><span className="text-navy">{current?.label ?? (route[0] === 'club' ? 'Club' : route[0] === 'owner' ? (it ? 'Investitore' : 'Investor') : '')}</span></div>
            <button onClick={() => setSearch(true)} className="ml-auto flex w-[340px] items-center gap-2 rounded-md border border-line bg-canvas px-3 py-1.5 text-left text-[13px] text-muted hover:border-line-strong">
              <Search size={14} /> {it ? 'Cerca club, investitori, paesi…' : 'Search clubs, investors, countries…'}
              <kbd className="num ml-auto rounded border border-line bg-surface px-1.5 text-[10px]">⌘K</kbd>
            </button>
            <div className="flex overflow-hidden rounded-md border border-line text-[12px]">
              {(['en', 'it'] as Lang[]).map((l) => <button key={l} onClick={() => setLang(l)} className={`px-2.5 py-1 ${lang === l ? 'bg-navy text-white' : 'text-muted hover:text-navy'}`}>{l.toUpperCase()}</button>)}
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1600px] flex-1 px-6 py-6">{children}</main>
          <footer className="flex h-7 items-center gap-4 border-t border-line bg-surface px-6 text-[11px] text-muted">
            <span>{it ? 'Dataset' : 'Dataset'} <span className="num">{DATASET_DATE}</span></span>
            <span>{clubs.length} clubs · {deals.length} {it ? 'operazioni' : 'deals'}</span>
            <span className="ml-auto">{it ? 'Curato da Gianmarco, autore di Expected Money, con una rete di agenti AI' : 'Curated by Gianmarco, author of Expected Money, with a network of AI agents'}</span>
          </footer>
        </div>
      </div>
      <CommandSearch open={search} setOpen={setSearch} />
      <SourceDrawer info={drawer} onClose={() => setDrawer(null)} />
    </DrawerCtx.Provider>
  )
}

/* ---------- Small layout primitives ---------- */
export const PageHeader = ({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
    <div><h1 className="text-[22px] font-semibold tracking-[-0.01em] text-navy">{title}</h1>{sub && <p className="mt-1 max-w-3xl text-[13px] text-muted">{sub}</p>}</div>
    {right}
  </div>
)
export const Label = ({ children }: { children: React.ReactNode }) => <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">{children}</div>
export const Panel = ({ title, action, children, className = '' }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={`rounded-md border border-line bg-surface ${className}`}>
    {title && <div className="flex items-center justify-between border-b border-line px-4 py-2.5"><Label>{title}</Label>{action}</div>}
    {children}
  </section>
)
export const EntityLink = ({ href, children }: { href: string; children: React.ReactNode }) =>
  <a href={href} onClick={(e) => e.stopPropagation()} className="text-navy decoration-line-strong underline-offset-[3px] hover:text-blue hover:underline">{children}</a>
