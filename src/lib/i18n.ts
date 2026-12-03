import { createContext, useContext } from 'react'

export type Lang = 'en' | 'it'
export const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} })
export const useLang = () => useContext(LangCtx)

const D = {
  brand: { en: 'Football Atlas', it: 'Football Atlas' },
  nav_home: { en: 'Overview', it: 'Panoramica' },
  nav_clubs: { en: 'Clubs', it: 'Club' },
  nav_owners: { en: 'Owners', it: 'Proprietari' },
  nav_countries: { en: 'Capital origin', it: 'Origine del capitale' },
  nav_method: { en: 'Methodology', it: 'Metodo' },
  lead: {
    en: 'Who controls football clubs, where the capital comes from and how it moves. Every figure carries its source and a confidence grade.',
    it: 'Chi controlla i club di calcio, da dove arriva il capitale e come si muove. Ogni dato ha la sua fonte e un livello di affidabilità.',
  },
  coverage_note: {
    en: 'Coverage today: Serie A 2026-27 in full, plus the City Football Group network. Europe’s top two divisions, the other European top flights and MLS are being added league by league.',
    it: 'Copertura oggi: Serie A 2026-27 completa, più la rete di City Football Group. Le prime due divisioni dei grandi campionati, le prime leghe degli altri paesi europei e la MLS si aggiungono un campionato alla volta.',
  },
  kpi_foreign: { en: 'Serie A clubs controlled from abroad', it: 'Club di Serie A controllati dall’estero' },
  kpi_us: { en: 'Serie A clubs with US controlling owners', it: 'Club di Serie A con proprietà di controllo USA' },
  kpi_funds: { en: 'Serie A clubs controlled by investment funds', it: 'Club di Serie A controllati da fondi' },
  of20: { en: 'of 20', it: 'su 20' },
  flows_title: { en: 'Where the controlling capital comes from', it: 'Da dove arriva il capitale di controllo' },
  flows_sub: { en: 'Clubs tracked, by country of the ultimate owner → league. Hover a band for detail.', it: 'Club tracciati, per paese del proprietario finale → campionato. Passa sopra una banda per il dettaglio.' },
  recent_title: { en: 'Latest changes of control', it: 'Ultimi cambi di controllo' },
  club: { en: 'Club', it: 'Club' },
  league: { en: 'League', it: 'Campionato' },
  owner: { en: 'Controlling owner', it: 'Proprietario di controllo' },
  origin: { en: 'Capital origin', it: 'Origine del capitale' },
  type: { en: 'Owner type', it: 'Tipo di proprietario' },
  stadium_owned: { en: 'Stadium owned', it: 'Stadio di proprietà' },
  coverage: { en: 'Coverage', it: 'Copertura' },
  all: { en: 'All', it: 'Tutti' },
  search: { en: 'Search club or owner', it: 'Cerca club o proprietario' },
  stadium: { en: 'Stadium', it: 'Stadio' },
  capacity: { en: 'Capacity', it: 'Capienza' },
  opened: { en: 'Opened', it: 'Inaugurato' },
  chain_title: { en: 'Chain of control today', it: 'Catena di controllo oggi' },
  history_title: { en: 'Ownership history', it: 'Storia della proprietà' },
  deals_title: { en: 'Transactions', it: 'Operazioni' },
  shareholders: { en: 'Current shareholders', it: 'Soci attuali' },
  present: { en: 'today', it: 'oggi' },
  stake: { en: 'Stake', it: 'Quota' },
  vehicle: { en: 'Vehicle', it: 'Veicolo' },
  sources: { en: 'Sources', it: 'Fonti' },
  to_verify: { en: 'to verify', it: 'da verificare' },
  verified: { en: 'verified', it: 'verificato' },
  portfolio: { en: 'Portfolio', it: 'Portafoglio' },
  owned_by: { en: 'Owned by', it: 'Posseduto da' },
  price: { en: 'Price', it: 'Prezzo' },
  implied: { en: 'Implied club value', it: 'Valore implicito del club' },
  clubs_n: { en: 'clubs', it: 'club' },
  financials_soon: { en: 'Financial and balance-sheet data: coming in v1.', it: 'Dati economici, finanziari e patrimoniali: in arrivo con la v1.' },
  base_note: { en: 'Base profile: owner and capital origin only. Full profile coming.', it: 'Profilo base: solo proprietario e origine del capitale. Profilo completo in arrivo.' },
  footer: { en: 'Built and maintained by Gianmarco, author of Expected Money, with a network of AI agents; every change is reviewed by hand.', it: 'Costruito e curato da Gianmarco, autore di Expected Money, con una rete di agenti AI; ogni modifica è controllata a mano.' },
  newsletter: { en: 'Analysis in Expected Money (Italian newsletter)', it: 'Le analisi su Expected Money, la newsletter' },
} satisfies Record<string, { en: string; it: string }>

export type Key = keyof typeof D
export const tr = (k: Key, lang: Lang) => D[k][lang]

export const TYPE: Record<string, { en: string; it: string }> = {
  entrepreneur: { en: 'Entrepreneurs & families', it: 'Imprenditori e famiglie' },
  corporate: { en: 'Companies', it: 'Aziende' },
  private_equity: { en: 'Investment funds', it: 'Fondi d’investimento' },
  sports_group: { en: 'Sports groups', it: 'Gruppi sportivi' },
  state_linked: { en: 'States & sovereign funds', it: 'Stati e fondi sovrani' },
  members: { en: 'Members & foundations', it: 'Soci e fondazioni' },
  vehicle: { en: 'Holding vehicle', it: 'Società veicolo' },
  other: { en: 'Undefined', it: 'Non definito' },
}
export const TAG: Record<'multi' | 'franchise', { en: string; it: string; hint: { en: string; it: string } }> = {
  multi: { en: 'Multi-club', it: 'Multi-club', hint: { en: 'Holds stakes in 2+ clubs, controlling at least one (computed from the data).', it: 'Ha quote in 2 o più club e ne controlla almeno uno (calcolato dai dati).' } },
  franchise: { en: 'US franchise', it: 'Franchigia USA', hint: { en: 'Also owns a team in the NFL, NBA, MLB or NHL.', it: 'Possiede anche una squadra di NFL, NBA, MLB o NHL.' } },
}
export const STADIUM: Record<string, { en: string; it: string }> = {
  yes: { en: 'Yes', it: 'Sì' }, no: { en: 'No', it: 'No' }, partial: { en: 'Partial', it: 'Parziale' },
  owner_group: { en: 'Owner’s group', it: 'Gruppo del proprietario' },
}
export const COUNTRY: Record<string, { en: string; it: string }> = {
  ITA: { en: 'Italy', it: 'Italia' }, USA: { en: 'United States', it: 'Stati Uniti' }, CAN: { en: 'Canada', it: 'Canada' },
  IDN: { en: 'Indonesia', it: 'Indonesia' }, ROU: { en: 'Romania', it: 'Romania' }, ARE: { en: 'UAE', it: 'Emirati Arabi' },
  CHN: { en: 'China', it: 'Cina' }, JPN: { en: 'Japan', it: 'Giappone' }, GBR: { en: 'United Kingdom', it: 'Regno Unito' },
  ENG: { en: 'England', it: 'Inghilterra' }, ESP: { en: 'Spain', it: 'Spagna' }, FRA: { en: 'France', it: 'Francia' },
  BEL: { en: 'Belgium', it: 'Belgio' }, AUS: { en: 'Australia', it: 'Australia' }, URY: { en: 'Uruguay', it: 'Uruguay' },
  BRA: { en: 'Brazil', it: 'Brasile' }, IND: { en: 'India', it: 'India' }, NLD: { en: 'Netherlands', it: 'Paesi Bassi' },
  EGY: { en: 'Egypt', it: 'Egitto' }, SAU: { en: 'Saudi Arabia', it: 'Arabia Saudita' }, GRC: { en: 'Greece', it: 'Grecia' },
  TUR: { en: 'Turkey', it: 'Turchia' }, THA: { en: 'Thailand', it: 'Thailandia' }, SRB: { en: 'Serbia', it: 'Serbia' },
  CZE: { en: 'Czechia', it: 'Repubblica Ceca' }, AUT: { en: 'Austria', it: 'Austria' }, RUS: { en: 'Russia', it: 'Russia' },
  IRN: { en: 'Iran', it: 'Iran' }, KWT: { en: 'Kuwait', it: 'Kuwait' }, MEX: { en: 'Mexico', it: 'Messico' },
  CHE: { en: 'Switzerland', it: 'Svizzera' }, WAL: { en: 'Wales', it: 'Galles' }, DEU: { en: 'Germany', it: 'Germania' },
  PRT: { en: 'Portugal', it: 'Portogallo' }, QAT: { en: 'Qatar', it: 'Qatar' },
  LUX: { en: 'Luxembourg', it: 'Lussemburgo' }, SGP: { en: 'Singapore', it: 'Singapore' }, ISR: { en: 'Israel', it: 'Israele' }, MCO: { en: 'Monaco', it: 'Monaco' }, ARM: { en: 'Armenia', it: 'Armenia' }, AZE: { en: 'Azerbaijan', it: 'Azerbaigian' }, LBN: { en: 'Lebanon', it: 'Libano' }, DZA: { en: 'Algeria', it: 'Algeria' }, KOR: { en: 'South Korea', it: 'Corea del Sud' }, MYS: { en: 'Malaysia', it: 'Malesia' }, NGA: { en: 'Nigeria', it: 'Nigeria' }, ZAF: { en: 'South Africa', it: 'Sudafrica' }, POL: { en: 'Poland', it: 'Polonia' }, SWE: { en: 'Sweden', it: 'Svezia' }, NOR: { en: 'Norway', it: 'Norvegia' }, DNK: { en: 'Denmark', it: 'Danimarca' }, ARG: { en: 'Argentina', it: 'Argentina' }, COL: { en: 'Colombia', it: 'Colombia' }, CYP: { en: 'Cyprus', it: 'Cipro' }, IRL: { en: 'Ireland', it: 'Irlanda' }, SCO: { en: 'Scotland', it: 'Scozia' },
}
export const country = (c: string | null, lang: Lang) => (c ? COUNTRY[c]?.[lang] ?? c : '—')

export const TYPE_COLOR: Record<string, string> = { entrepreneur: '#334155', corporate: '#C2A878', private_equity: '#2563EB', sports_group: '#0EA5A4', state_linked: '#E8932B', members: '#3BA55C', vehicle: '#CBD5E1', other: '#E2E8F0' }
export const FLOW_OUT = '#2563EB'
export const FLOW_IN = '#F06A3A'
