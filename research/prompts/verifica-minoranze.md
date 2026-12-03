# Football Atlas – Prompt per la verifica delle quote di minoranza

**Perché serve.** Le istruzioni di ricerca usate finora chiedevano solo i soci sopra il 10%. Molte partecipazioni americane sono più piccole, oppure stanno dentro la società che controlla il club (un socio di BlueCo, di V Sports, di Fenway Sports Group). Per questo il database ne registra poche: 7 in Premier League e 3 in Serie A.

**Come usarlo.**
1. Incolla il blocco "Prompt" in Grok / ChatGPT / Gemini con la ricerca web attiva.
2. Sostituisci `SCOPE` con il campionato.
3. In `RECORDED` incolla il blocco del campionato preso dall'appendice in fondo. È quello che il database contiene oggi.
4. Fai un campionato per sessione. Se la risposta viene tagliata, dividi le squadre in due sessioni (1-10 e 11-fine).
5. Salva la risposta come `research/external/minority-<lega>-<n>.json` e dimmelo: la faccio verificare e la carico.

**Ordine consigliato per il pezzo sugli USA:** Premier League, Serie A, Ligue 1, Championship, Scottish Premiership. Poi gli altri campionati.

---

## Prompt

```
SCOPE: <league and season, e.g. "Premier League 2026-27"> — all clubs currently in this league.
RECORDED (what the database holds today; format: club-id | club | holder [ultimate owner country] % CTRL/min):
<paste the league block from the appendix>

You are a research assistant for Football Atlas, an open database of who owns football clubs. This task checks MINORITY ownership only. Your output is re-checked against its sources before publication, so precision matters far more than coverage. An empty field is always better than a wrong one. Never guess.

## Task, for every club in SCOPE
1. Check every holder in RECORDED. For each one, say whether it is confirmed, wrong (give the right value) or no longer a holder (give the exit date).
2. Find every current minority holder that is missing, at two levels:
   a. Club level: anyone holding shares in the club, or in the club's direct parent company, without control. Include every holder with 1% or more, and any named investor whose stake a grade A or B source reports, even if the % is not disclosed.
   b. Vehicle level: investors inside the company or fund that controls the club (e.g. partners of a consortium, co-owners of a holding, minority investors in a multi-club group or in a US sports group that owns the club). Include those with 5% or more of the vehicle, or named by a grade A/B source.
3. For each holder give the ultimate beneficial owner's country. Investment funds: the country of the fund manager. Joint holders from different countries: list each one separately.
4. Pay special attention to: US private equity and credit funds (e.g. Arctos, Ares, Sixth Street, Oaktree, Clearlake, Silver Lake, RedBird, Elliott, Apollo, Dynasty Equity), US individuals and family offices, US sports groups and NFL/NBA/MLB/NHL owners, athletes and celebrities with disclosed stakes, minority stakes sold in the last three years, and stakes held through holding companies.
5. Loans, convertibles or options are not shares. Report them only in `note`, never as a holding, unless they have been converted.

## Source rules
- Grade A (official): club or league statements, owners' registers (e.g. Premier League, EFL), stock-exchange filings, company registers (Companies House, Registro Imprese, Infogreffe, KvK, CVR, etc.), annual reports, regulators, court records.
- Grade B: Reuters, Bloomberg, FT, The Athletic, AP, AFP, Sportico, Forbes, SportBusiness, Off The Pitch, Swiss Ramble, Calcio e Finanza, Il Sole 24 Ore, Gazzetta, L'Équipe, Marca, Expansión, Kicker, BBC, national quality press.
- Grade C: a single weaker article, tabloid, blog, aggregator.
- Wikipedia, Transfermarkt and fan sites are pointers only: follow their footnotes and cite the original.
- Cite only URLs you actually opened in this session, and only for facts that page states. Do not invent URLs.
- If you cannot browse, say so at the top and leave every `sources` array empty.
- When sources disagree, keep the better-graded or more recent one and describe the disagreement in `note`.

## Data rules
- `pct`: as reported, never rounded or estimated; null if not disclosed. If the stake is in a vehicle, `pct` is the % of that vehicle, not of the club.
- Dates: `YYYY-MM-DD` if the source gives the day, else `YYYY-MM`, else `YYYY`. Use completion dates; mention the announcement date in `note`.
- Countries: ISO 3166 alpha-3. `hq_country` = where the holder is registered; `ubo_country` = country of the ultimate controlling person, family, fund manager or state.
- Owner types: state_linked, private_equity, us_sports_group, mco_holding, family, individual, corporate, members.
- Write notes in English, short and factual.

## Output
Return ONLY one JSON object in this exact shape, no text before it. After the JSON, add a summary of at most 5 lines.

{
  "scope": "",
  "researched_on": "YYYY-MM-DD",
  "researched_by": "<model name>",
  "browsing": true,
  "clubs": [
    {
      "id": "<club-id from RECORDED>",
      "name": "",
      "holders": [
        {
          "status": "confirmed | corrected | new | ended | not_found",
          "recorded_as": "<the RECORDED text for this holder, or null if new>",
          "owner_name": "", "owner_type": "", "hq_country": "", "ubo_country": "",
          "level": "club | vehicle",
          "held_entity": "<club id if level=club; name of the vehicle if level=vehicle>",
          "pct": null, "control": false,
          "start": null, "end": null,
          "sources": [], "confidence": "A | B | C", "note": ""
        }
      ]
    }
  ],
  "open_questions": []
}

Status meanings: confirmed = RECORDED is right; corrected = RECORDED holder exists but a field is wrong (give the right values); new = missing from RECORDED; ended = no longer a holder (fill `end`); not_found = you could not confirm the RECORDED holder either way.
List controlling holders too, but only with status confirmed / corrected / ended, so we know they were checked.

Summary lines: clubs checked; new minority holders found (how many with US capital); corrections; ended stakes; anything you could not source.
```

---

## Appendice: cosa c'è oggi nel database (al 3 dicembre 2026)

### Premier League 2026-27
```
mancity | Manchester City | Abu Dhabi United Group [ARE] 81.84% CTRL; Silver Lake [USA] 18.16% min
arsenal | Arsenal | Kroenke Sports & Entertainment [USA] 100% CTRL
astonvilla | Aston Villa | V Sports [EGY] 100% CTRL
bournemouth | Bournemouth | Black Knight Football [USA] 100% CTRL
brentford | Brentford | Matthew Benham [GBR] n.d. CTRL
brighton | Brighton & Hove Albion | Tony Bloom [GBR] 75.61% CTRL
chelsea | Chelsea | BlueCo [USA] n.d. CTRL
coventry | Coventry City | Doug King [GBR] 100% CTRL
palace | Crystal Palace | Woody Johnson [USA] 43% CTRL; Josh Harris [USA] 18% min; David Blitzer [USA] 18% min; Steve Parish [GBR] 10% min
everton | Everton | The Friedkin Group [USA] 99.7% CTRL
fulham | Fulham | Shahid Khan [USA] 100% CTRL
hull | Hull City | Acun Ilicali [TUR] 100% CTRL
ipswich | Ipswich Town | Gamechanger 20 Ltd [USA] n.d. CTRL
leeds | Leeds United | 49ers Enterprises [USA] 100% CTRL
liverpool | Liverpool | Fenway Sports Group [USA] n.d. CTRL
manutd | Manchester United | Glazer family [USA] n.d. CTRL; Sir Jim Ratcliffe [GBR] 27.7% min
newcastle | Newcastle United | Public Investment Fund [SAU] 85% CTRL; RB Sports & Media [GBR] 15% min
forest | Nottingham Forest | Evangelos Marinakis [GRC] 80% CTRL
sunderland | Sunderland | Kyril Louis-Dreyfus [CHE] 64% CTRL; Juan Sartori [URY] 36% min
tottenham | Tottenham Hotspur | ENIC [GBR] 89.06% CTRL
```

### Serie A 2026-27
```
atalanta | Atalanta | Stephen Pagliuca [USA] 62% CTRL; Percassi family [ITA] 38% min
bologna | Bologna | Joey Saputo [CAN] n.d. CTRL
cagliari | Cagliari | Tommaso Giulini [ITA] 100% CTRL
como | Como | Hartono family [IDN] n.d. CTRL
fiorentina | Fiorentina | Commisso family [USA] n.d. CTRL
frosinone | Frosinone | Clara Vista Investment Partners [USA] 80% CTRL; Maurizio Stirpe [ITA] 20% min
genoa | Genoa | Dan Șucu [ROU] 77% CTRL
inter | Inter | Oaktree Capital Management [USA] 99.6% CTRL
juventus | Juventus | Agnelli family [ITA] 65.375% CTRL; Tether [?] 11.527% min
lazio | Lazio | Claudio Lotito [ITA] 67% CTRL
lecce | Lecce | Saverio Sticchi Damiani [ITA] n.d. CTRL
milan | AC Milan | RedBird Capital Partners [USA] 99.93% CTRL
monza | Monza | Beckett Layne Ventures [USA] 80% CTRL
napoli | Napoli | Aurelio De Laurentiis [ITA] 100% CTRL
parma | Parma | Krause Group [USA] 99% CTRL
roma | Roma | The Friedkin Group [USA] 100% CTRL
sassuolo | Sassuolo | Squinzi family [ITA] n.d. CTRL
torino | Torino | Urbano Cairo [ITA] n.d. CTRL
udinese | Udinese | Pozzo family [ITA] 100% CTRL
venezia | Venezia | VFC Newco 2020 LLC [USA] 100% CTRL
```

### Ligue 1 2026-27
```
troyes | Troyes | City Football Group [ARE] n.d. CTRL; Maxime Ray [FRA] n.d. min
psg | Paris Saint-Germain | Qatar Sports Investments [QAT] 87.5% CTRL; Arctos Partners [USA] 12.5% min
marseille | Olympique de Marseille | Frank McCourt [USA] n.d. CTRL
monaco | AS Monaco | Dmitry Rybolovlev [RUS] 66.67% CTRL; AS Monaco Football Club association [MCO] 33.33% min
lyon | Olympique Lyonnais | Michele Kang [USA] 87.78% CTRL; Ares Management [USA] n.d. min
lille | LOSC Lille | Merlyn Partners [LUX] n.d. CTRL
lens | RC Lens | Joseph Oughourlian [LUX] 69.1% CTRL; Entrepreneur Equity Partners [USA] 13.93% min
nice | OGC Nice | INEOS [GBR] n.d. CTRL
strasbourg | RC Strasbourg Alsace | BlueCo [USA] n.d. CTRL
toulouse | Toulouse FC | RedBird Capital Partners [USA] 85% CTRL; Olivier Sadran [FRA] 15% min
rennes | Stade Rennais FC | Pinault family [FRA] n.d. CTRL
brest | Stade Brestois 29 | Le Saint family [FRA] n.d. CTRL
lorient | FC Lorient | Black Knight Football [USA] 100% CTRL
le-mans | Le Mans FC | OutField [BRA] n.d. CTRL
le-havre | Le Havre AC | Blue Crow Sports Group [USA] 96.21% CTRL
paris-fc | Paris FC | Agache Sport [FRA] 52.4% CTRL; Alter Paris [FRA] 29.8% min; Red Bull GmbH [AUT] 10.6% min
angers | Angers SCO | Saïd Chabane [FRA] n.d. CTRL
auxerre | AJ Auxerre | James Zhou [CHN] n.d. CTRL
```

### LaLiga 2026-27
```
real-madrid | Real Madrid CF | Members [ESP] 100% CTRL
barcelona | FC Barcelona | Members [ESP] 100% CTRL
athletic-club | Athletic Club | Members [ESP] 100% CTRL
osasuna | CA Osasuna | Members [ESP] 100% CTRL
atletico-madrid | Club Atletico de Madrid | Apollo Sports Capital [USA] 55% CTRL; Quantum Pacific Group [ISR] n.d. min; Ares Management funds [USA] n.d. min
real-sociedad | Real Sociedad de Futbol | Dispersed shareholders [ESP] n.d. CTRL
villarreal | Villarreal CF | Fernando Roig [ESP] n.d. CTRL
real-betis | Real Betis Balompie | Court-appointed administrators of Lopera's shares [ESP] n.d. CTRL; Touzi Soccer, S.L. [ESP] 11.22% min; LC Balompie, S.L. [ESP] 11.1% min
sevilla | Sevilla FC | Jose Maria del Nido Benavente [ESP] 28% min; 777 Partners [USA] 16% min; No single controlling shareholder [ESP] n.d. min
valencia | Valencia CF | Meriton Holdings [SGP] n.d. CTRL
espanyol | RCD Espanyol de Barcelona | Velocity Sports Partners [USA] n.d. CTRL; Rastar Group [CHN] 16.45% min
getafe | Getafe CF | Angel Torres [ESP] n.d. CTRL
rayo-vallecano | Rayo Vallecano de Madrid | Raul Martin Presa [ESP] 98.6% CTRL
elche | Elche CF | Christian Bragarnik [ARG] n.d. CTRL
alaves | Deportivo Alaves | Grupo Baskonia-Alaves [ESP] n.d. CTRL
celta | RC Celta de Vigo | Carlos Mourino / Mourino family [MEX] n.d. CTRL
levante | Levante UD | Jose Danvila [ESP] 70% CTRL; Fundacion Levante UD [ESP] 15% min
deportivo | RC Deportivo de La Coruna | Abanca [VEN] n.d. CTRL
racing-santander | Real Racing Club de Santander | Sebman Sports International [ARG] n.d. CTRL
malaga | Malaga CF | Abdullah Bin Nasser Al-Thani [QAT] n.d. CTRL; BlueBay [ESP] n.d. min
```

### Bundesliga 2026-27
```
bayern | FC Bayern München | FC Bayern München e.V. [DEU] 70% CTRL; adidas AG [DEU] 7.8% min; Audi AG [DEU] 7.8% min; Allianz SE [DEU] 7.8% min; Viessmann Generations Group [DEU] 6.7% min
dortmund | Borussia Dortmund | Ballspielverein Borussia 09 e.V. Dortmund [DEU] 5.9% CTRL; Bernd Geske [DEU] 8.65% min; Evonik Industries AG [DEU] 8.2% min; SIGNAL IDUNA [DEU] 5.98% min; PUMA SE [DEU] 5.32% min; Ralph Dommermuth [DEU] 5.03% min
leipzig | RB Leipzig | Red Bull GmbH [AUT] 99% CTRL; RasenBallsport Leipzig e.V. [DEU] 1% min
leverkusen | Bayer 04 Leverkusen | Bayer AG [DEU] 100% CTRL; Parent club e.V. [DEU] 0% min
gladbach | Borussia Mönchengladbach | Borussia Verein für Leibesübungen 1900 e.V. [DEU] 100% CTRL
frankfurt | Eintracht Frankfurt | Eintracht Frankfurt e.V. [DEU] 67.89% CTRL; Freunde des Adlers GmbH [DEU] 16.81% min; Freunde der Eintracht Frankfurt AG [DEU] 7.3% min; Herzschlag Eintracht GmbH [DEU] 5% min; Wolfgang Steubing [DEU] 3% min; Gude Eintracht GmbH [DEU] n.d. min
augsburg | FC Augsburg | FC Augsburg 1907 e.V. [DEU] n.d. CTRL; Hofmann Investoren GmbH [DEU] n.d. min; David Blitzer [USA] n.d. min
koln | 1. FC Köln | 1. FC Köln e.V. [DEU] 100% CTRL
mainz | 1. FSV Mainz 05 | 1. Fußball- und Sportverein Mainz 05 e.V. [DEU] 100% CTRL
hamburg | Hamburger SV | Hamburger Sport-Verein e.V. [DEU] 75.1% CTRL; Kühne Holding AG [CHE] 9% min; Sparda-Bank Hamburg eG [DEU] 7.5% min; Calejo GmbH [DEU] 5.11% min; Hanse & Raute GmbH [DEU] 4.5% min; HanseMerkur [DEU] n.d. min
freiburg | SC Freiburg | Sport-Club Freiburg e.V. [DEU] 100% CTRL
paderborn | SC Paderborn 07 | SC Paderborn 07 e.V. [DEU] n.d. CTRL
schalke | FC Schalke 04 | Fußballclub Gelsenkirchen-Schalke 04 e.V. [DEU] 100% CTRL
elversberg | SV 07 Elversberg | Sportvereinigung 07 Elversberg e.V. [DEU] 100% CTRL
hoffenheim | TSG Hoffenheim | TSG 1899 Hoffenheim e.V. [DEU] n.d. CTRL; Dietmar Hopp [DEU] n.d. min
union-berlin | 1. FC Union Berlin | 1. Fußballclub Union Berlin e.V. [DEU] 100% CTRL
stuttgart | VfB Stuttgart | VfB Stuttgart 1893 e.V. [DEU] 78.2% CTRL; Mercedes-Benz Group AG [DEU] 10.4% min; Dr. Ing. h.c. F. Porsche AG [DEU] 10.4% min; Jako AG [DEU] 1% min
werder | SV Werder Bremen | Sport-Verein „Werder“ von 1899 e.V. [DEU] 80.61% CTRL; WF12 GbR [DEU] 19.39% min
```

### EFL Championship 2026-27
```
birmingham | Birmingham City | Tom Wagner [USA] n.d. CTRL
blackburn | Blackburn Rovers | Venky's [IND] n.d. CTRL
bristolcity | Bristol City | Stephen Lansdown [GBR] n.d. CTRL
burnley | Burnley | Alan Pace [USA] 50.38% CTRL
charlton | Charlton Athletic | Charlton consortium [GBR] n.d. CTRL
derby | Derby County | David Clowes [GBR] n.d. CTRL
leicester | Leicester City | Srivaddhanaprabha family [THA] n.d. CTRL
middlesbrough | Middlesbrough | Steve Gibson [GBR] n.d. CTRL
millwall | Millwall | Berylson family [USA] n.d. CTRL
norwich | Norwich City | Mark Attanasio [USA] n.d. CTRL
oxford | Oxford United | Erick Thohir [IDN] n.d. CTRL
portsmouth | Portsmouth | Michael Eisner [USA] n.d. CTRL
preston | Preston North End | Hemmings family [GBR] 51.4% CTRL
qpr | Queens Park Rangers | QPR shareholders [IND] n.d. CTRL
sheffwed | Sheffield Wednesday | Arise Capital Partners [USA] n.d. CTRL
sheffutd | Sheffield United | COH Sports Group [USA] n.d. CTRL
southampton | Southampton | Sport Republic [GBR] 80% CTRL
stoke | Stoke City | Coates family [GBR] n.d. CTRL
swansea | Swansea City | Swansea Football LLC [USA] 77.41% CTRL; Nigel Morris [GBR] 14.04% min; Swansea City Supporters Society Ltd [GBR] 7.59% min
watford | Watford | Pozzo family [ITA] n.d. CTRL
wba | West Bromwich Albion | Bilkul Football WBA [USA] n.d. CTRL
wolves | Wolverhampton Wanderers | Fosun International [CHN] n.d. CTRL
wrexham | Wrexham | Ryan Reynolds & Rob McElhenney [USA] n.d. CTRL
westham | West Ham United | Daniel Křetínský [CZE] 46% min; David Sullivan [GBR] 40% min
```

### Scottish Premiership 2026-27
```
aberdeen | Aberdeen FC | Deeside 2008 Family Trust [USA] 50.37% CTRL
celtic | Celtic FC | Dermot Desmond [IRL] 34.6% min; Bank of New York [?] 16.14% min; Telstar Holdings SA / Depfyffer and Associates [?] 12.67% min; Christopher D. Trainer [?] 10.98% min
dundee | Dundee FC | Football Partners Scotland L.P. [USA] 74% CTRL
dundee-united | Dundee United FC | Mark Ogren [USA] 85.61% CTRL
falkirk | Falkirk FC | Falkirk Supporters Society Limited [GBR] 25% min
hearts | Heart of Midlothian FC | Foundation of Hearts Limited [GBR] 75.5% CTRL; Tony Bloom [GBR] 29% min; Bidco [GBR] 17.4% min
hibernian | Hibernian FC | Bydand Sports LLC [USA] 85% CTRL
kilmarnock | Kilmarnock FC | Bowie Ventures Limited [GBR] n.d. CTRL
motherwell | Motherwell FC | The Well Society [GBR] n.d. CTRL
rangers | Rangers FC | Andrew Cavenagh [USA] n.d. CTRL; 49ers Enterprises [USA] n.d. min
st-johnstone | St Johnstone FC | Saints in America LLC [USA] 76% CTRL
st-mirren | St Mirren FC | St Mirren Independent Supporters Association [GBR] 51% CTRL; Kibble [GBR] 27% min
```

### Serie B 2026-27
```
palermo | Palermo | City Football Group [ARE] n.d. CTRL; Dario Mirri [ITA] n.d. min
arezzo | SS Arezzo | Gelmax S.r.l. [ITA] 99% CTRL
ascoli | Ascoli Calcio 1898 FC | Passeri Impresa S.r.l. [ITA] 50% CTRL; Alo & Partners S.r.l. [ITA] 50% CTRL
avellino | US Avellino 1912 | Gruppo D'Agostino [ITA] 100% CTRL
benevento | Benevento Calcio | Oreste Vigorito [ITA] n.d. CTRL
carrarese | Carrarese Calcio 1908 | Colonna S.r.l. [ITA] 100% CTRL
catanzaro | US Catanzaro 1929 | Noto family-led business group [ITA] n.d. CTRL
cesena | Cesena FC | JRL Investment Partners LLC [USA] 100% CTRL
cremonese | US Cremonese | USC Holding [ITA] n.d. CTRL
empoli | Empoli FC | Fabrizio Corsi [ITA] n.d. CTRL
hellas-verona | Hellas Verona FC | Presidio Investors [USA] 100% CTRL
juve-stabia | SS Juve Stabia | Domus S.r.l. [ITA] 100% CTRL
mantova | Mantova 1911 | FP73 S.r.l. [ITA] 98.49% CTRL
modena | Modena FC | Rivetex S.r.l. [ITA] 100% CTRL
padova | Calcio Padova | Alessandro Banzato [ITA] 68.25% CTRL; Francesco Peghin [ITA] 25% min
pisa | Pisa Sporting Club | Alexander Knaster [USA] 75% CTRL; Ma.Gi.Co. Holding / Corrado family [ITA] 25% min
sampdoria | UC Sampdoria | Joseph Tey [SGP] n.d. CTRL
sudtirol | FC Südtirol | Hans [ITA] 36% min
vicenza | LR Vicenza | Renzo Rosso [ITA] n.d. CTRL
virtus-entella | Virtus Entella | Duferco Italia Holding S.p.A. [ITA] 70% CTRL
```

### LaLiga Hypermotion 2026-27
```
girona | Girona | City Football Group [ARE] 47.85% CTRL; MC Girona LLC [USA] 35.0395% min; Montilivi Ltd [GBR] 15.8948% min
ad-ceuta | AD Ceuta FC | Luhay Hamido [ESP] n.d. CTRL
albacete-balompie | Albacete Balompié | Skyline Spain 2016 S.L. [VEN] n.d. CTRL
burgos-cf | Burgos CF | Fénix Entertainment [ARG] 99.304% CTRL
cadiz-cf | Cádiz CF | Grupo Septien [MEX] 30.93% min
cd-castellon | CD Castellón | Haralabos Voulgaris [CAN] 96% CTRL
cd-eldense | CD Eldense | El Flautista S.L. [ESP] 100% CTRL
cd-leganes | CD Leganés | 885 Capital [ARE] 99.1% CTRL
cd-tenerife | CD Tenerife | Rayco García Cabrera [ESP] n.d. CTRL
ce-sabadell | CE Sabadell | Adam Rothstein [USA] n.d. CTRL
celta-fortuna | Celta Fortuna | Carlos Mourino / Mourino family [MEX] 67.92% CTRL
cordoba-cf | Córdoba CF | Strive Sports and Entertainment WLL [BHR] 63% CTRL; Park Bench CF LLC [USA] 37% min
fc-andorra | FC Andorra | Kosmos [ESP] 90% CTRL; Grupo Cierco [AND] 10% min
granada-cf | Granada CF | Daxian 2009 S.L. [CHN] 98.13% CTRL
r-sociedad-b | Real Sociedad B | Dispersed shareholders [ESP] n.d. CTRL
rcd-mallorca | RCD Mallorca | Andy Kohlberg-led shareholder group [USA] n.d. CTRL
real-oviedo | Real Oviedo | Grupo Pachuca [MEX] 51% CTRL; Grupo Carso [MEX] 20% min
real-sporting | Real Sporting de Gijón | Orlegi Sports [MEX] 73% CTRL
real-valladolid | Real Valladolid CF | Ignite Sports Spain S.L.U. [MEX] 54.36% CTRL; Ben Oldman Loan Partners SARL [LUX] 33.26% min
sd-eibar | SD Eibar | SD Eibar small shareholders [ESP] n.d. CTRL
ud-almeria | UD Almería | Saudi investment group led by SMC Group [SAU] 75% CTRL; CR7 Sports Investments [PRT] 25% min
ud-las-palmas | UD Las Palmas | Miguel Ángel Ramírez Alonso [ESP] n.d. CTRL
```

### Ligue 2 2026-27
```
as-saint-etienne | AS Saint-Étienne | Kilmer Sports Ventures [CAN] 100% CTRL
as-nancy-lorraine | AS Nancy-Lorraine | Krishen Sud [USA] n.d. CTRL; Chien Lee [USA] n.d. min
montpellier-hsc | Montpellier HSC | Nicollin family [FRA] n.d. CTRL
stade-reims | Stade de Reims | Jean-Pierre Caillot [FRA] n.d. CTRL
fc-metz | FC Metz | Bernard Serin [FRA] n.d. CTRL
pau-fc | Pau FC | Bernard Laporte-Fray [FRA] 100% CTRL
red-star-fc | Red Star FC | Advantage Capital Holdings [USA] n.d. CTRL
fc-annecy | FC Annecy | Philippe Rey-Gorrez [FRA] 70% CTRL; V Sports [EGY] 30% min
dijon-fco | Dijon FCO | Pierre-Henri Deballon [FRA] n.d. CTRL
usl-dunkerque | USL Dunkerque | Amissos Group [TUR] 85% CTRL
rodez-af | Rodez AF | Pierre-Olivier Murat [FRA] n.d. CTRL
fc-nantes | FC Nantes | Waldemar Kita [POL] n.d. CTRL
ea-guingamp | En Avant Guingamp | Noël Le Graët [FRA] 20% min
us-boulogne | US Boulogne | none
stade-lavallois | Stade Lavallois | Stade Lavallois entrepreneur collective [FRA] 88% CTRL; SAS Tango [FRA] 10% min
clermont-foot-63 | Clermont Foot 63 | Stéphane Tessier [FRA] 94.33% CTRL
fc-sochaux-montbeliard | FC Sochaux-Montbéliard | FCSM 2028 consortium [FRA] n.d. CTRL
grenoble-foot-38 | Grenoble Foot 38 | Stéphane Rosnoblet [FRA] n.d. CTRL
```

### Liga Portugal 2026-27
```
academico-de-viseu | Académico de Viseu FC | Hobra GmbH & Co. KG [DEU] 90% CTRL; Académico de Viseu FC [PRT] 10% min
alverca | Futebol Clube de Alverca | Universo BIG 7 S.L. [ESP] 64% CTRL; Futebol Clube de Alverca [PRT] 20% min; Futebol Clube de Alverca Consulting, Lda [PRT] 16% min
arouca | FC Arouca | FC Arouca [PRT] 100% CTRL
benfica | Sport Lisboa e Benfica | Sport Lisboa e Benfica [PRT] 40% CTRL; Sport Lisboa e Benfica SGPS, SA [PRT] 23.65% min; Unnamed individual [PRT] 13.67% min
braga | Sporting Clube de Braga | Sporting Clube de Braga [PRT] 36.99% CTRL; Qatar Sports Investments [QAT] 29.6% min; Sundown Investments Limited [?] 17.04% min
casa-pia | Casa Pia AC | Krause Group [USA] n.d. CTRL
estoril-praia | GD Estoril Praia | Pitville Three Limited [USA] 92.27% CTRL
estrela-da-amadora | CF Estrela da Amadora | Pastel Bidco S.A. [?] 80% CTRL; Club Football Estrela [PRT] 10% min; Adventure Domain Lda [PRT] 10% min
famalicao | FC Famalicão | Quantum Pacific Group [ISR] 89.88% CTRL; FC Famalicão [PRT] 10% min
gil-vicente | Gil Vicente FC | Gil Vicente FC [PRT] 100% CTRL
maritimo | CS Marítimo | CS Marítimo [PRT] 91.09% CTRL
moreirense | Moreirense FC | Black Knight Football [USA] 66.67% CTRL; Unnamed individual [PRT] 19.85% min; Moreirense FC [PRT] 12.8% min
nacional | CD Nacional | CD Nacional [PRT] 39% CTRL; CD Nacional SGPS, SA [PRT] 60% min
porto | FC Porto | FC Porto [PRT] 74.59% CTRL
rio-ave | Rio Ave FC | RAH Sports Investments Limited [GRC] 80% CTRL; Rio Ave FC [PRT] 20% min
santa-clara | CD Santa Clara | Ikarus Business Inc [BRA] 55.8% CTRL; CD Santa Clara [PRT] 40% min
sporting-cp | Sporting Clube de Portugal | Sporting Clube de Portugal [PRT] 75.64% CTRL; Sporting SGPS, SA [PRT] 12.36% min
vitoria-sc | Vitória Sport Clube | Vitória Sport Clube [PRT] 67.84% CTRL; V Sports [EGY] 29% min
```

### Belgian Pro League 2026-27
```
lommel | Lommel SK | City Football Group [ARE] n.d. CTRL
anderlecht | RSC Anderlecht | Marc Coucke and co-shareholders [BEL] n.d. CTRL
royal-antwerp-fc | Royal Antwerp FC | Consortium of Antwerp-based investors led by Wouter Vandenhaute [BEL] n.d. CTRL
sk-beveren | SK Beveren | Global Football Holdings LP [USA] 97% CTRL
cercle-brugge | Cercle Brugge KSV | AS Monaco FC [RUS] n.d. CTRL
sporting-charleroi | Royal Charleroi Sporting Club | Fabien Debecq and Mehdi Bayat [BEL] n.d. CTRL; David Helmer [USA] n.d. min
club-brugge | Club Brugge KV | Grizzly Sports [BEL] 71.89% CTRL; Orkila Capital [USA] n.d. min
krc-genk | KRC Genk | KRC Genk N.V. shareholders [BEL] n.d. CTRL
kaa-gent | KAA Gent | KrosPoint [BEL] 99% CTRL
kv-kortrijk | KV Kortrijk | Vincent Tan [MYS] n.d. CTRL
raal-la-louviere | RAAL La Louvière | Salvatore Curaba [BEL] 70% CTRL
kv-mechelen | Yellow Red KV Mechelen | Philippe van Esch [NLD] n.d. CTRL
oh-leuven | Oud-Heverlee Leuven | King Power International Co Ltd [THA] 95.43% CTRL
sint-truidense-vv | Sint-Truidense VV (STVV) | DMM.com [JPN] n.d. CTRL
standard-liege | Standard Liège | SDL Holding [ITA] 100% CTRL
union-saint-gilloise | Royale Union Saint-Gilloise | Langford Holdings Limited [GBR] 99.44% CTRL
kvc-westerlo | KVC Westerlo | Oktay Ercan [TUR] n.d. CTRL
sv-zulte-waregem | SV Zulte Waregem | Tony Beeuwsaert [BEL] n.d. CTRL
```

### Eredivisie 2026-27
```
ado-den-haag | ADO Den Haag | Bolt ADO Den Haag LLC [USA] 99.99% CTRL
ajax | AFC Ajax | Vereniging AFC Ajax [NLD] 73% CTRL
az | AZ | AZ Holding B.V. [NLD] 100% CTRL
excelsior-rotterdam | Excelsior Rotterdam | Stichting Betaald Voetbal Excelsior [NLD] n.d. CTRL
fc-groningen | FC Groningen | Stichting Houdstermaatschappij aandelen FC Groningen Beheer [NLD] 100% CTRL
fc-twente | FC Twente | Stichting FC Twente '65 [NLD] 75.73% CTRL; Noabers FC Twente B.V. [NLD] 21.81% min
fc-utrecht | FC Utrecht | Frans van Seumeren Holding B.V. [NLD] 99% CTRL
feyenoord | Feyenoord | Stichting Continuïteit Feyenoord [NLD] 51% CTRL; Stichting Vrienden van Feyenoord [NLD] 49% min
fortuna-sittard | Fortuna Sittard | AGD Sports Management [NLD] n.d. CTRL; Stichting Administratiekantoor Fortuna Sittard [NLD] 5% min; Principion Holding B.V. [NLD] n.d. min; Stichting Fortuna Sittard [NLD] n.d. min; Ron Quaedvlieg [NLD] n.d. min; Jos van de Mortel [NLD] n.d. min
go-ahead-eagles | Go Ahead Eagles | KOWET B.V. [NLD] 89.99% CTRL; De Vroome Beheer B.V. [NLD] 10% min
nec | N.E.C. Nijmegen | Stichting Aandelen N.E.C. Holding [NLD] n.d. CTRL
pec-zwolle | PEC Zwolle | Stichting Aandelenbezit PEC Zwolle [NLD] 92.9% CTRL
psv | PSV | Stichting PSV Voetbal [NLD] n.d. CTRL
sc-cambuur | SC Cambuur | Stichting Beheer SC Cambuur Leeuwarden [NLD] 100% CTRL
sc-heerenveen | sc Heerenveen | S.C. Heerenveen Holding B.V. [NLD] 100% CTRL
sparta-rotterdam | Sparta Rotterdam | Stichting Sparta 1888 [NLD] 85.31% CTRL; Stichting Administratiekantoor RoodWit [NLD] 14.69% min
telstar | Telstar | Stichting Pro Telstar [NLD] n.d. CTRL
willem-ii | Willem II | Willem II Holding B.V. [NLD] 99.5% CTRL
```

### Danish Superliga 2026-27
```
ac-horsens | AC Horsens | Lighthouse Sports Inc. [USA] n.d. CTRL
agf | AGF | Hans Vestergaard [DNK] n.d. min
brondby-if | Brøndby IF | Global Football Holdings LP [USA] 50% CTRL; Jan Bech Andersen [DNK] 11.1% CTRL
fc-kobenhavn | F.C. København | PARKEN Sport & Entertainment A/S [DNK] 100% CTRL
fc-midtjylland | FC Midtjylland | Heartland A/S [DNK] 95.5% CTRL
fc-nordsjaelland | FC Nordsjælland | Pathways Holding DK ApS [EGY] n.d. CTRL
lyngby-boldklub | Lyngby Boldklub | A/S Friends of Lyngby [DNK] 88.57% CTRL; LBK Investor LLC [USA] 10% min
ob | Odense Boldklub (OB) | Odense Sport & Event A/S [DNK] n.d. CTRL
randers-fc | Randers FC | Suzuyo & Co., Ltd. [JPN] 80% CTRL; Randers FC Holding A/S [DNK] 20% min
silkeborg-if | Silkeborg IF | Trivela Group V ApS [USA] 80% CTRL; Papirfabrikken Invest A/S [DNK] 20% min
sonderjyske | Sønderjyske Fodbold | Sønderjyske Ejendomme A/S [DNK] 100% CTRL
viborg-ff | Viborg FF | Better Holding 2012 A/S [DNK] n.d. CTRL; Reedtz Fodbold ApS [DNK] n.d. CTRL
```

### Swiss Super League 2026-27
```
fc-basel | FC Basel 1893 | FC Basel Holding AG [CHE] 75% CTRL
grasshopper-club-zurich | Grasshopper Club Zürich | Bridge Football Group Switzerland AG [CHN] 96.47% CTRL
fc-lausanne-sport | FC Lausanne-Sport | INEOS [GBR] n.d. CTRL
fc-lugano | FC Lugano | Joe Mansueto [USA] n.d. CTRL
fc-luzern | FC Luzern | FCL Holding AG [CHE] 71% CTRL
servette-fc | Servette FC | Fondation 1890 [CHE] 100% CTRL
fc-sion | FC Sion | Christian Constantin [CHE] n.d. CTRL
fc-st-gallen | FC St. Gallen 1879 | Edgar Oehler [CHE] 25% min
fc-thun | FC Thun | Berner Oberland United AG [CHE] 58% CTRL; Pacific Media Group [USA] 8% min
fc-vaduz | FC Vaduz | House of Liechtenstein [LIE] n.d. CTRL
bsc-young-boys | BSC Young Boys | Jöggi Rihs [CHE] n.d. CTRL
fc-zurich | FC Zürich | Ancillo Canepa [CHE] n.d. CTRL
```

### MLS 2026-27
```
nycfc | New York City FC | City Football Group [ARE] 80% CTRL; Yankee Global Enterprises [USA] 10% min; Marcelo Claure [USA] 10% min
atlanta-united | Atlanta United FC | Arthur Blank [USA] n.d. CTRL
austin-fc | Austin FC | Anthony Precourt [USA] n.d. CTRL
charlotte-fc | Charlotte FC | David Tepper [USA] n.d. CTRL
chicago-fire | Chicago Fire FC | Joe Mansueto [USA] 100% CTRL
fc-cincinnati | FC Cincinnati | Carl H. Lindner III and Lindner family [USA] n.d. CTRL
colorado-rapids | Colorado Rapids | Kroenke Sports & Entertainment [USA] n.d. CTRL
columbus-crew | Columbus Crew | Haslam Sports Group [USA] 70% CTRL; Edwards family [USA] 30% min
dc-united | D.C. United | Jason Levien and Stephen Kaplan [USA] n.d. CTRL
fc-dallas | FC Dallas | Hunt Sports Group [USA] n.d. CTRL
houston-dynamo | Houston Dynamo FC | Ted Segal [USA] n.d. CTRL
inter-miami | Inter Miami CF | Jorge Mas, Jose Mas and David Beckham [USA] n.d. CTRL; Ares Management [USA] n.d. min
la-galaxy | LA Galaxy | Anschutz Entertainment Group [USA] n.d. CTRL
lafc | Los Angeles FC | Bennett Rosenthal [USA] n.d. CTRL
minnesota-united | Minnesota United FC | Dr. Bill McGuire [USA] n.d. CTRL
cf-montreal | CF Montréal | Joey Saputo [CAN] n.d. CTRL
nashville-sc | Nashville SC | John R. Ingram [USA] n.d. CTRL
new-england-revolution | New England Revolution | Kraft family [USA] n.d. CTRL
new-york-red-bulls | New York Red Bulls | Red Bull GmbH [AUT] n.d. CTRL
orlando-city | Orlando City SC | Wilf family [USA] n.d. CTRL
philadelphia-union | Philadelphia Union | Jay Sugarman [USA] n.d. CTRL
portland-timbers | Portland Timbers | Merritt Paulson [USA] n.d. CTRL
real-salt-lake | Real Salt Lake | Miller family / Miller Sports + Entertainment [USA] n.d. CTRL
san-diego-fc | San Diego FC | Sir Mohamed Mansour [GBR] n.d. CTRL; Sycuan Band of the Kumeyaay Nation [USA] n.d. min
san-jose-earthquakes | San Jose Earthquakes | Heath Freeman [USA] n.d. CTRL
seattle-sounders | Seattle Sounders FC | Adrian Hanauer [USA] n.d. CTRL
sporting-kansas-city | Sporting Kansas City | Peter Mallouk [USA] 80% CTRL
st-louis-city | St. Louis City SC | Taylor e Kavanaugh families [USA] n.d. CTRL
toronto-fc | Toronto FC | Rogers Communications Inc. [CAN] 100% CTRL
vancouver-whitecaps | Vancouver Whitecaps FC | Greg Kerfoot, Steve Luczo, Jeff Mallett, Steve Nash [CAN] n.d. CTRL
```
