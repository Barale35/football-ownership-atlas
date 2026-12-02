import { stakes, clubById, ownerById, sourceHost } from '@/lib/atlas'
import { useLang } from '@/lib/i18n'
import { PageHeader, Panel, Confidence, Status, Provenance } from '@/ui'

export function MethodPage() {
  const { lang } = useLang()
  const it = lang === 'it'
  const sections: [string, string][] = [['sources', it ? 'Gerarchia delle fonti' : 'Source hierarchy'], ['quality', it ? 'Qualità del dato' : 'Data quality'], ['definitions', it ? 'Definizioni' : 'Definitions'], ['coverage', it ? 'Copertura' : 'Coverage'], ['update', it ? 'Aggiornamento' : 'How it is updated'], ['queue', it ? 'Coda di verifica' : 'Verification queue']]
  const queue = stakes.filter((s) => s.verification !== 'verified' && s.target_type === 'club' && !s.end).sort((a, b) => (b.confidence ?? '').localeCompare(a.confidence ?? '')).slice(0, 40)
  const H = ({ id, children }: { id: string; children: React.ReactNode }) => <h2 id={id} className="scroll-mt-28 pt-10 text-[22px] font-medium tracking-[-0.02em] first:pt-0">{children}</h2>
  const P = ({ children }: { children: React.ReactNode }) => <p className="mt-3 max-w-3xl text-[14px] leading-relaxed text-navy/85">{children}</p>
  const defs: [string, string][] = it ? [
    ['Controllo', 'Chi decide: maggioranza dei voti, o la quota maggiore quando nessuno ha la maggioranza.'], ['Proprietario legale', 'La società che detiene formalmente le azioni del club (spesso un veicolo).'],
    ['UBO', 'Il beneficiario finale: la persona, famiglia o Stato in cima alla catena di controllo.'], ['Quota', 'Percentuale del capitale o dei voti, come riportata dalla fonte. “Non divulgata” se assente, mai stimata.'],
    ['Valore dell’operazione', 'Prezzo pagato per la quota acquistata, nella valuta originale.'], ['Enterprise value', 'Valore dell’intero club incluso il debito; si indica solo se la fonte lo riporta.'],
    ['Debito incluso', 'Se il prezzo riportato comprende il debito del club o il suo rifinanziamento.'], ['Flusso di capitale', 'Denaro pagato da un acquirente di un paese per un club di un altro paese (uscita per il primo, entrata per il secondo).'],
  ] : [
    ['Control', 'Who decides: a majority of votes, or the largest stake when nobody holds a majority.'], ['Legal owner', 'The company that formally holds the club’s shares (often a vehicle).'],
    ['UBO', 'Ultimate beneficial owner: the person, family or state at the top of the chain of control.'], ['Stake', 'Share of capital or votes as reported by the source. “Not disclosed” when absent, never estimated.'],
    ['Deal value', 'Price paid for the stake acquired, in its original currency.'], ['Enterprise value', 'Value of the whole club including debt; shown only when the source reports it.'],
    ['Debt included', 'Whether the reported price covers the club’s debt or its refinancing.'], ['Capital flow', 'Money paid by a buyer from one country for a club in another (outflow for the first, inflow for the second).'],
  ]
  return (
    <div>
      <PageHeader title={it ? 'Metodo' : 'Method'} sub={it ? 'Come raccogliamo, classifichiamo e verifichiamo i dati.' : 'How the data is collected, graded and checked.'} />
      <div className="grid grid-cols-12 gap-10">
        <nav className="col-span-12 lg:col-span-3"><ul className="sticky top-32 space-y-1 border-l border-line">{sections.map(([id, l]) => <li key={id}><a href={`#/methodology`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }} className="-ml-px block border-l border-transparent py-1 pl-4 text-[13px] text-muted hover:border-navy hover:text-navy">{l}</a></li>)}</ul></nav>
        <article className="col-span-12 lg:col-span-9">
          <H id="sources">{sections[0][1]}</H>
          <div className="mt-4 grid max-w-3xl gap-px overflow-hidden rounded-lg border border-line bg-line">
            {[['A', it ? 'Fonti primarie' : 'Primary sources', it ? 'Comunicati di club e leghe, documenti di borsa, registri societari, bilanci, decisioni di regolatori. Possono sostenere proprietà, quote e prezzi.' : 'Club and league statements, stock-exchange filings, company registers, accounts, regulator decisions. Can support ownership, stakes and prices.'],
              ['B', it ? 'Fonti secondarie autorevoli' : 'Authoritative secondary', it ? 'Reuters, Bloomberg, FT, The Athletic, Sportico, stampa nazionale di qualità. Sostengono proprietà e prezzi riportati.' : 'Reuters, Bloomberg, FT, The Athletic, Sportico, quality national press. Support ownership and reported prices.'],
              ['C', it ? 'Fonti limitate o singole' : 'Limited or single', it ? 'Un solo articolo, siti aggregatori, blog. Il dato è mostrato ma va letto con cautela.' : 'A single article, aggregators, blogs. The figure is shown but should be read with care.']].map(([g, t, d]) => (
              <div key={g} className="grid grid-cols-[48px_1fr] gap-4 bg-white px-5 py-4"><Confidence c={g} plain /><div><div className="text-[14px] font-medium">{t}</div><p className="mt-1 text-[13px] text-muted">{d}</p></div></div>
            ))}
          </div>
          <P>{it ? 'Wikipedia e i siti di tifosi non sono fonti: servono solo per arrivare alla fonte originale.' : 'Wikipedia and fan sites are not sources: they are only used to reach the original source.'}</P>

          <H id="quality">{sections[1][1]}</H>
          <P>{it ? 'Ogni dato ha due indicatori separati. L’affidabilità (A/B/C) dice quanto è solida la fonte. Lo stato dice se il dato è stato ricontrollato in modo indipendente.' : 'Every figure carries two separate signals. Confidence (A/B/C) says how strong the source is. Status says whether the figure has been independently re-checked.'}</P>
          <div className="mt-4 flex max-w-3xl flex-wrap gap-6 rounded-lg border border-line px-5 py-4"><Status v="verified" /><Status v="to_verify" /><Status v="disputed" /><Status v="undisclosed" /></div>

          <H id="definitions">{sections[2][1]}</H>
          <dl className="mt-4 max-w-3xl divide-y divide-line border-y border-line">{defs.map(([t, d]) => <div key={t} className="grid grid-cols-[180px_1fr] gap-4 py-3"><dt className="text-[13px] font-medium">{t}</dt><dd className="text-[13px] text-muted">{d}</dd></div>)}</dl>

          <H id="coverage">{sections[3][1]}</H>
          <P>{it ? 'Oggi: Serie A, Premier League, LaLiga, Bundesliga, Ligue 1 e MLS 2026-27 con profilo completo; Championship con profilo base; la rete di City Football Group. Le seconde divisioni e gli altri campionati europei si aggiungono uno alla volta.' : 'Today: Serie A, Premier League, LaLiga, Bundesliga, Ligue 1 and MLS 2026-27 with full profiles; the Championship with base profiles; the City Football Group network. Second divisions and other European leagues are added one at a time.'}</P>

          <H id="update">{sections[4][1]}</H>
          <P>{it ? 'La ricerca è fatta da agenti AI con regole scritte (fonti aperte davvero, nessun prezzo stimato). Un agente separato ricontrolla i dati prima che diventino “verificati”. Nessuna modifica entra nel database senza revisione umana. Segnala un errore aprendo una issue sul repository GitHub.' : 'Research is done by AI agents following written rules (sources actually opened, no estimated prices). A separate agent re-checks figures before they become “verified”. No change enters the database without human review. Report an error by opening an issue on the GitHub repository.'}</P>

          <H id="queue">{sections[5][1]}</H>
          <Panel className="mt-4">
            <table className="w-full whitespace-nowrap text-[13px]">
              <thead className="border-b border-line font-mono text-[11px] uppercase tracking-[0.04em] text-muted"><tr>{(it ? ['Entità', 'Campo', 'Fonte disponibile', 'Affidabilità', 'Prossima azione'] : ['Entity', 'Field', 'Source available', 'Confidence', 'Next action']).map((h) => <th key={h} className="px-4 py-2.5 text-left font-normal">{h}</th>)}</tr></thead>
              <tbody>{queue.map((s) => (
                <tr key={s.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-2.5">{clubById[s.target]?.name}</td>
                  <td className="max-w-[240px] truncate px-4 py-2.5 text-muted">{it ? 'Quota di' : 'Stake of'} {ownerById[s.owner]?.name.split(' (')[0]}</td>
                  <td className="px-4 py-2.5 text-muted">{s.sources[0] ? sourceHost(s.sources[0]) : '—'}</td>
                  <td className="px-4 py-2.5"><Provenance title={clubById[s.target]?.name ?? ''} sources={s.sources} confidence={s.confidence} verification={s.verification} /></td>
                  <td className="px-4 py-2.5 text-muted">{s.confidence === 'C' ? (it ? 'Trovare una fonte A/B' : 'Find an A/B source') : (it ? 'Ricontrollo indipendente' : 'Independent re-check')}</td>
                </tr>
              ))}</tbody>
            </table>
            <p className="border-t border-line px-4 py-2.5 text-[11px] text-muted">{it ? `Prime 40 partecipazioni attuali da verificare, su ${stakes.filter((s) => s.verification !== 'verified').length} record in coda.` : `First 40 current holdings to verify, out of ${stakes.filter((s) => s.verification !== 'verified').length} records in the queue.`}</p>
          </Panel>
        </article>
      </div>
    </div>
  )
}
