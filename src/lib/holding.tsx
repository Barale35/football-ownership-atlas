import { useSyncExternalStore } from 'react'
import type { HoldingFilter, Exposure } from '@/lib/atlas'
import { useLang } from '@/lib/i18n'

/* Site-wide filter for direct / indirect and majority / minority holdings. Shared by every page and remembered. */
const KEY = 'holding-filter'
let state: HoldingFilter = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '') as HoldingFilter } catch { return { mode: 'all', level: 'all' } } })()
if (!state?.mode || !state?.level) state = { mode: 'all', level: 'all' }
const subs = new Set<() => void>()
export function setHolding(f: Partial<HoldingFilter>) {
  state = { ...state, ...f }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  subs.forEach((s) => s())
}
export const useHolding = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb) }, () => state)

export function HoldingFilterBar({ className = '' }: { className?: string }) {
  const { lang } = useLang()
  const it = lang === 'it'
  const f = useHolding()
  const Seg = <K extends keyof HoldingFilter>({ k, opts }: { k: K; opts: [HoldingFilter[K], string][] }) => (
    <div className="flex rounded-md border border-line bg-white p-0.5">
      {opts.map(([v, l]) => <button key={String(v)} onClick={() => setHolding({ [k]: v } as Partial<HoldingFilter>)} className={`num rounded px-2 py-1 text-[11px] ${f[k] === v ? 'bg-navy text-white' : 'text-muted hover:text-navy'}`}>{l}</button>)}
    </div>
  )
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="text-[11px] text-muted">{it ? 'Partecipazioni' : 'Holdings'}</span>
      <Seg k="mode" opts={[['all', it ? 'Tutte' : 'All'], ['direct', it ? 'Dirette' : 'Direct'], ['indirect', it ? 'Indirette' : 'Indirect']]} />
      <Seg k="level" opts={[['all', it ? 'Tutte' : 'All'], ['majority', it ? 'Maggioranza' : 'Majority'], ['minority', it ? 'Minoranza' : 'Minority']]} />
    </div>
  )
}

export function holdingLabel(f: HoldingFilter, it: boolean) {
  const m = f.mode === 'all' ? '' : f.mode === 'direct' ? (it ? 'dirette' : 'direct') : (it ? 'indirette' : 'indirect')
  const l = f.level === 'all' ? '' : f.level === 'majority' ? (it ? 'di maggioranza' : 'majority') : (it ? 'di minoranza' : 'minority')
  if (!m && !l) return it ? 'partecipazioni dirette e indirette, di maggioranza e di minoranza' : 'direct and indirect, majority and minority holdings'
  return it ? `solo partecipazioni ${[m, l].filter(Boolean).join(' ')}` : `${[m, l].filter(Boolean).join(' ')} holdings only`
}

/** Small tags shown next to a holding. */
export function HoldingTags({ e }: { e: Pick<Exposure, 'mode' | 'level'> }) {
  const { lang } = useLang()
  const it = lang === 'it'
  return (
    <span className="inline-flex gap-1">
      <span className={`num rounded border px-1 text-[10px] ${e.mode === 'direct' ? 'border-navy text-navy' : 'border-dashed border-line-strong text-muted'}`}>{e.mode === 'direct' ? (it ? 'diretta' : 'direct') : (it ? 'indiretta' : 'indirect')}</span>
      <span className={`num rounded px-1 text-[10px] ${e.level === 'majority' ? 'bg-navy text-white' : 'bg-canvas text-muted'}`}>{e.level === 'majority' ? (it ? 'maggioranza' : 'majority') : (it ? 'minoranza' : 'minority')}</span>
    </span>
  )
}
