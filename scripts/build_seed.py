"""Seed data v0 (2 Dec 2026): Serie A 2026-27 + City Football Group network.

Run once to (re)generate data/*.json. After the seed, the JSON files are the
source of truth and are edited directly (by hand or by the weekly agent PR).
"""
import json, os

OUT = os.path.join(os.path.dirname(__file__), "..", "data")
TODAY = "2026-12-02"

S = {  # sources
    "wiki_it_owners": "https://en.wikipedia.org/wiki/List_of_owners_of_Italian_football_clubs",
    "sky_foreign": "https://sport.sky.it/calcio/serie-a/squadre-serie-a-italia-proprietari-stranieri",
    "sportcal_frosinone": "https://www.sportcal.com/newsletters/clara-vistas-deal-for-80-of-frosinone-adds-to-serie-as-us-owners-list",
    "wiki_sa_2627": "https://en.wikipedia.org/wiki/2026%E2%80%9327_Serie_A",
    "wiki_cfg": "https://en.wikipedia.org/wiki/City_Football_Group",
}

leagues = [
    {"id": "ita-1", "name": "Serie A", "country": "ITA", "tier": 1, "coverage": "full"},
    {"id": "ita-2", "name": "Serie B", "country": "ITA", "tier": 2, "coverage": "partial"},
    {"id": "eng-1", "name": "Premier League", "country": "ENG", "tier": 1, "coverage": "partial"},
    {"id": "esp-1", "name": "LaLiga", "country": "ESP", "tier": 1, "coverage": "partial"},
    {"id": "fra-2", "name": "Ligue 2", "country": "FRA", "tier": 2, "coverage": "partial"},
    {"id": "bel-2", "name": "Challenger Pro League", "country": "BEL", "tier": 2, "coverage": "partial"},
    {"id": "usa-1", "name": "MLS", "country": "USA", "tier": 1, "coverage": "partial"},
    {"id": "outside", "name": "Outside scope (CFG network)", "country": None, "tier": None, "coverage": "partial"},
]

# owner types: state_linked | private_equity | us_sports_group | mco_holding | family | individual | corporate | members
def owner(id, name, type, country, ubo_country=None, state_link=None, note_en="", note_it=""):
    return {"id": id, "name": name, "type": type, "hq_country": country,
            "ubo_country": ubo_country or country, "state_link": state_link,
            "note": {"en": note_en, "it": note_it}}

owners = [
    owner("pagliuca", "Stephen Pagliuca (investor group, via La Dea Srl)", "individual", "USA",
          note_en="Co-chairman of Bain Capital; also part-owner of the Boston Celtics.",
          note_it="Co-chairman di Bain Capital; socio anche dei Boston Celtics."),
    owner("percassi", "Percassi family", "family", "ITA"),
    owner("saputo", "Joey Saputo (Saputo family)", "family", "CAN"),
    owner("giulini", "Tommaso Giulini (Fluorsid)", "corporate", "ITA"),
    owner("hartono", "Hartono family (Djarum, via SENT Entertainment)", "family", "GBR", "IDN",
          note_en="Holding vehicle registered in London; ultimate owners are Indonesian.",
          note_it="Veicolo registrato a Londra; i beneficiari finali sono indonesiani."),
    owner("commisso", "Commisso family", "family", "USA",
          note_en="Rocco Commisso died in January 2026; presidency passed to his son Giuseppe.",
          note_it="Rocco Commisso è morto a gennaio 2026; la presidenza è passata al figlio Giuseppe."),
    owner("sucu", "Dan Șucu", "individual", "ROU",
          note_en="Also majority owner of Rapid Bucharest.", note_it="Proprietario anche del Rapid Bucarest."),
    owner("oaktree", "Oaktree Capital Management", "private_equity", "USA",
          note_en="Took control after the Zhang family defaulted on a loan.",
          note_it="Ha preso il controllo dopo il mancato rimborso di un prestito da parte della famiglia Zhang."),
    owner("exor", "Agnelli family (Exor)", "family", "NLD", "ITA",
          note_en="Exor is Amsterdam-listed; Juventus is listed in Milan.",
          note_it="Exor è quotata ad Amsterdam; la Juventus è quotata a Milano."),
    owner("lotito", "Claudio Lotito", "individual", "ITA"),
    owner("sticchi", "Saverio Sticchi Damiani", "individual", "ITA"),
    owner("redbird", "RedBird Capital Partners (Gerry Cardinale)", "private_equity", "USA"),
    owner("filmauro", "Aurelio De Laurentiis (Filmauro)", "corporate", "ITA"),
    owner("krause", "Krause Group (Kyle Krause)", "family", "USA"),
    owner("friedkin", "The Friedkin Group (Dan Friedkin)", "family", "USA",
          note_en="Also owns Everton (Premier League).", note_it="Possiede anche l'Everton (Premier League)."),
    owner("mapei", "Squinzi family (Mapei)", "corporate", "ITA"),
    owner("cairo", "Urbano Cairo (Cairo Communication)", "corporate", "ITA"),
    owner("pozzo", "Pozzo family (Gesapar)", "family", "ITA"),
    owner("blv", "Beckett Layne Ventures", "private_equity", "USA"),
    owner("vfc", "VFC Newco 2020 LLC (North American investors)", "private_equity", "USA"),
    owner("claravista", "Clara Vista", "private_equity", "USA",
          note_en="Also majority shareholder of Ipswich Town.", note_it="Socio di maggioranza anche dell'Ipswich Town."),
    owner("stirpe", "Maurizio Stirpe", "individual", "ITA"),
    # past owners
    owner("moratti", "Massimo Moratti", "family", "ITA"),
    owner("thohir", "Erick Thohir (International Sports Capital)", "individual", "IDN"),
    owner("suning", "Suning Holdings (Zhang family)", "corporate", "CHN"),
    owner("fininvest", "Fininvest (Berlusconi family)", "corporate", "ITA"),
    owner("li", "Li Yonghong (Rossoneri Sport Investment Lux)", "individual", "CHN"),
    owner("elliott", "Elliott Management", "private_equity", "USA"),
    owner("pallotta", "James Pallotta (US investor group)", "individual", "USA"),
    owner("sensi", "Sensi family", "family", "ITA"),
    owner("dellavalle", "Della Valle family", "family", "ITA"),
    owner("preziosi", "Enrico Preziosi", "individual", "ITA"),
    owner("777", "777 Partners", "private_equity", "USA"),
    owner("tacopina", "Joe Tacopina (US investor group)", "individual", "USA"),
    # CFG chain
    owner("cfg", "City Football Group", "mco_holding", "GBR", "ARE",
          note_en="Holding company of the largest multi-club network.",
          note_it="Holding della più grande rete multi-club."),
    owner("adug", "Abu Dhabi United Group (Sheikh Mansour bin Zayed Al Nahyan)", "state_linked", "ARE",
          state_link="ruling_family",
          note_en="Owned by Sheikh Mansour, member of Abu Dhabi's ruling family and Vice President of the UAE.",
          note_it="Di proprietà dello sceicco Mansour, membro della famiglia regnante di Abu Dhabi e vicepresidente degli Emirati."),
    owner("silverlake", "Silver Lake", "private_equity", "USA"),
    owner("cmc", "China Media Capital & CITIC Capital", "corporate", "CHN"),
    owner("nissan", "Nissan Motor", "corporate", "JPN"),
]

def stad(id, name, city, capacity, opened, club_owned, owner_type, note_en="", note_it="", verified=False):
    return {"id": id, "name": name, "city": city, "capacity": capacity, "opened": opened,
            "club_owned": club_owned, "owner_type": owner_type,
            "note": {"en": note_en, "it": note_it},
            "capacity_source": S["wiki_sa_2627"], "verification": "verified" if verified else "to_verify"}

stadiums = [
    stad("gewiss", "New Balance Arena", "Bergamo", 23439, 1928, "yes", "club", "Bought from the city in 2017.", "Acquistato dal Comune nel 2017."),
    stad("dallara", "Stadio Renato Dall'Ara", "Bologna", 38279, 1927, "no", "municipality"),
    stad("domus", "Unipol Domus", "Cagliari", 16416, 2017, "partial", "municipality", "Temporary stadium built by the club on municipal land.", "Stadio temporaneo costruito dal club su terreno comunale."),
    stad("sinigaglia", "Stadio Giuseppe Sinigaglia", "Como", 13602, 1927, "no", "municipality"),
    stad("franchi", "Stadio Artemio Franchi", "Florence", 43118, 1931, "no", "municipality"),
    stad("stirpe_st", "Stadio Benito Stirpe", "Frosinone", 16227, 2017, "partial", "municipality", "Built on municipal land; ownership terms not yet confirmed.", "Costruito su terreno comunale; termini non ancora confermati."),
    stad("ferraris", "Stadio Luigi Ferraris", "Genoa", 33205, 1911, "no", "municipality"),
    stad("sansiro", "San Siro (Stadio Giuseppe Meazza)", "Milan", 75710, 1926, "yes", "club",
         "Sold by the City of Milan to AC Milan and Inter jointly (2025).",
         "Venduto dal Comune di Milano a Milan e Inter insieme (2025)."),
    stad("allianz", "Allianz Stadium", "Turin", 41507, 2011, "yes", "club", "Built by the club; land held under a long-term surface right.", "Costruito dal club; terreno in diritto di superficie di lungo periodo."),
    stad("olimpico", "Stadio Olimpico", "Rome", 70634, 1953, "no", "state", "Owned by Sport e Salute (Italian state).", "Di proprietà di Sport e Salute (Stato italiano)."),
    stad("viadelmare", "Stadio Via del Mare", "Lecce", 30354, 1966, "no", "municipality"),
    stad("brianteo", "U-Power Stadium (Brianteo)", "Monza", 17102, 1988, "no", "municipality"),
    stad("maradona", "Stadio Diego Armando Maradona", "Naples", 54732, 1959, "no", "municipality"),
    stad("tardini", "Stadio Ennio Tardini", "Parma", 22352, 1923, "no", "municipality"),
    stad("mapei_st", "Mapei Stadium – Città del Tricolore", "Reggio Emilia", 21515, 1995, "owner_group", "corporate", "Owned by Mapei, the owner's company.", "Di proprietà di Mapei, la società del proprietario."),
    stad("grandetorino", "Stadio Olimpico Grande Torino", "Turin", 28177, 1933, "no", "municipality"),
    stad("friuli", "Bluenergy Stadium", "Udine", 25132, 1976, "partial", "club", "Long-term surface right granted to the club.", "Diritto di superficie di lungo periodo concesso al club."),
    stad("penzo", "Stadio Pier Luigi Penzo", "Venice", 12048, 1913, "no", "municipality"),
]

clubs = []
def club(id, name, league, country, city, stadium=None, model="private", coverage="full"):
    clubs.append({"id": id, "name": name, "league": league, "country": country, "city": city,
                  "stadium": stadium, "ownership_model": model, "coverage": coverage})

for a in [
    ("atalanta", "Atalanta", "Bergamo", "gewiss"), ("bologna", "Bologna", "Bologna", "dallara"),
    ("cagliari", "Cagliari", "Cagliari", "domus"), ("como", "Como", "Como", "sinigaglia"),
    ("fiorentina", "Fiorentina", "Florence", "franchi"), ("frosinone", "Frosinone", "Frosinone", "stirpe_st"),
    ("genoa", "Genoa", "Genoa", "ferraris"), ("inter", "Inter", "Milan", "sansiro"),
    ("juventus", "Juventus", "Turin", "allianz"), ("lazio", "Lazio", "Rome", "olimpico"),
    ("lecce", "Lecce", "Lecce", "viadelmare"), ("milan", "AC Milan", "Milan", "sansiro"),
    ("monza", "Monza", "Monza", "brianteo"), ("napoli", "Napoli", "Naples", "maradona"),
    ("parma", "Parma", "Parma", "tardini"), ("roma", "Roma", "Rome", "olimpico"),
    ("sassuolo", "Sassuolo", "Sassuolo", "mapei_st"), ("torino", "Torino", "Turin", "grandetorino"),
    ("udinese", "Udinese", "Udine", "friuli"), ("venezia", "Venezia", "Venice", "penzo"),
]:
    club(a[0], a[1], "ita-1", "ITA", a[2], a[3], "listed" if a[0] in ("juventus", "lazio") else "private")

club("palermo", "Palermo", "ita-2", "ITA", "Palermo", coverage="base")
club("mancity", "Manchester City", "eng-1", "ENG", "Manchester", coverage="base")
club("girona", "Girona", "esp-1", "ESP", "Girona", coverage="base")
club("troyes", "Troyes", "fra-2", "FRA", "Troyes", coverage="base")
club("lommel", "Lommel SK", "bel-2", "BEL", "Lommel", coverage="base")
club("nycfc", "New York City FC", "usa-1", "USA", "New York", coverage="base")
for i, n, c, city in [("melbourne", "Melbourne City", "AUS", "Melbourne"), ("torque", "Montevideo City Torque", "URY", "Montevideo"),
                      ("shenzhen", "Shenzhen Peng City", "CHN", "Shenzhen"), ("bahia", "Bahia", "BRA", "Salvador"),
                      ("mumbai", "Mumbai City", "IND", "Mumbai"), ("yokohama", "Yokohama F. Marinos", "JPN", "Yokohama")]:
    club(i, n, "outside", c, city, coverage="base")

stakes = []
def st(owner_id, target, pct, control, start, end=None, src=None, conf="B", ver="to_verify", vehicle=None, target_type="club"):
    stakes.append({"id": f"{target}-{owner_id}-{start}", "owner": owner_id, "target_type": target_type, "target": target,
                   "pct": pct, "control": control, "start": start, "end": end, "vehicle": vehicle,
                   "sources": [S[x] for x in (src or [])], "confidence": conf, "verification": ver,
                   "last_checked": TODAY})

V = dict(conf="B", ver="verified")
# --- Serie A, current (sourced) ---
st("pagliuca", "atalanta", 55, True, "2022-02", src=["wiki_it_owners", "sky_foreign"], vehicle="La Dea Srl", **V)
st("percassi", "atalanta", 45, False, "2022-02", src=["wiki_it_owners"], vehicle="La Dea Srl", **V)
st("saputo", "bologna", 99.93, True, "2014", src=["wiki_it_owners", "sky_foreign"], vehicle="Saputo Inc.", **V)
st("giulini", "cagliari", 100, True, "2014", src=["wiki_it_owners"], vehicle="Fluorsid", **V)
st("hartono", "como", None, True, "2019-04", src=["wiki_it_owners", "sky_foreign"], vehicle="SENT Entertainment", **V)
st("commisso", "fiorentina", 97, True, "2019-06", src=["wiki_it_owners", "sky_foreign"], **V)
st("claravista", "frosinone", 80, True, "2026-07", src=["sky_foreign", "sportcal_frosinone"], **V)
st("sucu", "genoa", 77, True, "2024-12", src=["wiki_it_owners", "sky_foreign"], **V)
st("oaktree", "inter", 99.6, True, "2024-05", src=["wiki_it_owners", "sky_foreign"], **V)
st("exor", "juventus", 63.77, True, "1923", src=["wiki_it_owners"], vehicle="Exor N.V.", **V)
st("lotito", "lazio", 66.7, True, "2004", src=["wiki_it_owners"], **V)
st("sticchi", "lecce", 54.6, True, None, src=["wiki_it_owners"], conf="C", ver="to_verify")
st("redbird", "milan", 99, True, "2022-08", src=["wiki_it_owners", "sky_foreign"], **V)
st("blv", "monza", 80, True, "2025", src=["wiki_it_owners", "sky_foreign"], **V)
st("filmauro", "napoli", 100, True, "2004", src=["wiki_it_owners"], vehicle="Filmauro", **V)
st("krause", "parma", 99, True, "2020-09", src=["wiki_it_owners", "sky_foreign"], **V)
st("friedkin", "roma", 100, True, "2020-08", src=["wiki_it_owners", "sky_foreign"], **V)
st("mapei", "sassuolo", 100, True, "2002", src=["wiki_it_owners"], vehicle="Mapei", **V)
st("cairo", "torino", 100, True, "2005", src=["wiki_it_owners"], vehicle="Cairo Communication", **V)
st("pozzo", "udinese", 100, True, "1986", src=["wiki_it_owners"], vehicle="Gesapar Holding", **V)
st("vfc", "venezia", None, True, "2020", src=["wiki_it_owners", "sky_foreign"], vehicle="VFC Newco 2020 LLC", **V)
# --- Serie A, past owners (history: to verify) ---
st("stirpe", "frosinone", 100, True, None, "2026-07", src=["wiki_it_owners", "sky_foreign"])
st("moratti", "inter", None, True, "1995", "2013")
st("thohir", "inter", 70, True, "2013", "2016")
st("suning", "inter", None, True, "2016", "2024-05", src=["sky_foreign"])
st("fininvest", "milan", 99.9, True, "1986", "2017")
st("li", "milan", 99.9, True, "2017", "2018")
st("elliott", "milan", 99.9, True, "2018", "2022-08")
st("sensi", "roma", None, True, "1993", "2011")
st("pallotta", "roma", None, True, "2011", "2020-08", src=["sky_foreign"])
st("percassi", "atalanta", None, True, "2010", "2022-02", src=["sky_foreign"])
st("dellavalle", "fiorentina", None, True, "2002", "2019-06", src=["sky_foreign"])
st("preziosi", "genoa", None, True, "2003", "2021")
st("777", "genoa", None, True, "2021", "2024-12")
st("fininvest", "monza", None, True, "2018", "2025", src=["sky_foreign"])
st("tacopina", "venezia", None, True, "2015", "2020")
# --- CFG network ---
st("adug", "cfg", 81, True, "2013", src=["wiki_cfg"], target_type="owner", **V)
st("silverlake", "cfg", 18, False, "2019-11", src=["wiki_cfg"], target_type="owner", **V)
st("cmc", "cfg", 1, False, "2015-12", src=["wiki_cfg"], target_type="owner", **V)
for t, pct, ctrl, start in [("mancity", 100, True, "2008"), ("nycfc", 80, True, "2013"), ("melbourne", 100, True, "2014"),
                            ("torque", 100, True, "2017"), ("girona", 47, False, "2017"), ("shenzhen", 47, False, "2019"),
                            ("lommel", 99, True, "2020"), ("troyes", 100, True, "2020"), ("palermo", 94.94, True, "2022"),
                            ("bahia", 90, True, "2023")]:
    st("cfg", t, pct, ctrl, start, src=["wiki_cfg"], **V)
st("cfg", "mumbai", None, True, "2019", "2025-12", src=["wiki_cfg"], **V)
st("cfg", "yokohama", None, False, "2014", "2026-06", src=["wiki_cfg"], **V)
st("nissan", "yokohama", 100, True, "2026-06", src=["wiki_cfg"], conf="B", ver="to_verify")


# ======================= Premier League 2026-27 + Championship (added 2 Dec 2026) =======================
S["wiki_en_owners"] = "https://en.wikipedia.org/wiki/List_of_owners_of_English_football_clubs"
leagues.append({"id": "eng-2", "name": "EFL Championship", "country": "ENG", "tier": 2, "coverage": "partial"})
for l in leagues:
    if l["id"] == "eng-1": l["coverage"] = "full"
E = ["wiki_en_owners"]
owners += [
    owner("kroenke", "Kroenke Sports & Entertainment (Stan Kroenke)", "us_sports_group", "USA"),
    owner("vsports", "V Sports (Nassef Sawiris, Wes Edens)", "family", "GBR", "EGY",
          note_en="Sawiris (Egypt) is the largest shareholder alongside Wes Edens (USA).", note_it="Sawiris (Egitto) è il primo azionista insieme a Wes Edens (USA)."),
    owner("foley", "Black Knight Football (Bill Foley)", "mco_holding", "USA",
          note_en="Multi-club group: also Lorient, Hibernian (minority), Auckland FC.", note_it="Gruppo multi-club: anche Lorient, Hibernian (minoranza), Auckland FC."),
    owner("benham", "Matthew Benham", "individual", "GBR"),
    owner("bloom", "Tony Bloom", "individual", "GBR", note_en="Also controls Union Saint-Gilloise (Belgium).", note_it="Controlla anche l'Union Saint-Gilloise (Belgio)."),
    owner("blueco", "BlueCo (Clearlake Capital, Todd Boehly)", "private_equity", "GBR", "USA",
          note_en="Multi-club group: also Strasbourg.", note_it="Gruppo multi-club: anche lo Strasburgo."),
    owner("king", "Doug King", "individual", "GBR"),
    owner("johnson", "Woody Johnson", "family", "USA"),
    owner("parish", "Steve Parish", "individual", "GBR"),
    owner("khan", "Shahid Khan", "us_sports_group", "USA"),
    owner("ilicali", "Acun Ilıcalı (Acun Medya)", "corporate", "TUR"),
    owner("gamechanger", "Gamechanger 20 Ltd (US investors)", "private_equity", "GBR", "USA",
          note_en="Sources differ on the current lead investor (ORG / Clara Vista).", note_it="Le fonti divergono sull'investitore principale attuale (ORG / Clara Vista)."),
    owner("49ers", "49ers Enterprises", "us_sports_group", "USA"),
    owner("redbull", "Red Bull", "corporate", "AUT"),
    owner("fsg", "Fenway Sports Group (John W. Henry, Tom Werner)", "us_sports_group", "USA"),
    owner("glazer", "Glazer family", "family", "USA"),
    owner("ineos", "INEOS (Jim Ratcliffe)", "corporate", "GBR", note_en="Also owns OGC Nice.", note_it="Possiede anche l'OGC Nizza."),
    owner("pif", "Public Investment Fund", "state_linked", "SAU", state_link="sovereign_fund",
          note_en="Saudi Arabia's sovereign wealth fund, chaired by the Crown Prince.", note_it="Il fondo sovrano dell'Arabia Saudita, presieduto dal principe ereditario."),
    owner("marinakis", "Evangelos Marinakis", "individual", "GRE", note_en="Also owns Olympiacos and Rio Ave.", note_it="Possiede anche Olympiacos e Rio Ave."),
    owner("kld", "Kyril Louis-Dreyfus", "individual", "CHE"),
    owner("lewis", "Lewis family trust (ENIC)", "family", "GBR"),
    # past PL owners (history)
    owner("abramovich", "Roman Abramovich", "individual", "RUS"),
    owner("moshiri", "Farhad Moshiri", "individual", "GBR", "IRN"),
    owner("ashley", "Mike Ashley", "individual", "GBR"),
    owner("thaksin", "Thaksin Shinawatra", "individual", "THA"),
    owner("hicks", "Tom Hicks & George Gillett", "individual", "USA"),
    owner("xia", "Tony Xia (Recon Group)", "individual", "CHN"),
    owner("hasawi", "Fawaz Al-Hasawi", "individual", "KWT"),
    # Championship (base profile)
    owner("wagner", "Tom Wagner (Knighthead Capital)", "private_equity", "USA"),
    owner("venkys", "Venky's (Rao family)", "corporate", "IND"),
    owner("lansdown", "Stephen Lansdown", "individual", "GBR"),
    owner("pace", "Alan Pace (ALK Capital)", "private_equity", "USA"),
    owner("charlton", "Charlton consortium (Methven, Brener, Friedman)", "individual", "GBR"),
    owner("clowes", "David Clowes", "individual", "GBR"),
    owner("kingpower", "Srivaddhanaprabha family (King Power)", "family", "THA"),
    owner("gibson", "Steve Gibson", "individual", "GBR"),
    owner("berylson", "Berylson family", "family", "USA"),
    owner("attanasio", "Mark Attanasio", "us_sports_group", "USA"),
    owner("eisner", "Michael Eisner (Tornante)", "individual", "USA"),
    owner("hemmings", "Hemmings family", "family", "GBR"),
    owner("qpr", "QPR shareholders (Mittal family et al.)", "family", "GBR", "IND"),
    owner("arise", "Arise Capital Partners", "private_equity", "USA"),
    owner("coh", "COH Sports Group", "private_equity", "USA"),
    owner("sportrepublic", "Sport Republic", "mco_holding", "GBR", note_en="Multi-club group: also Göztepe and Valenciennes.", note_it="Gruppo multi-club: anche Göztepe e Valenciennes."),
    owner("coates", "Coates family (bet365)", "family", "GBR"),
    owner("kaplan", "Jason Levien & Steve Kaplan", "us_sports_group", "USA"),
    owner("patel", "Bilkul Football WBA (Shilen Patel)", "family", "USA"),
    owner("kretinsky", "Daniel Křetínský", "individual", "CZE"),
    owner("sullivan", "David Sullivan", "individual", "GBR"),
    owner("fosun", "Fosun International", "corporate", "CHN"),
    owner("wrexham", "Ryan Reynolds & Rob McElhenney", "individual", "USA"),
]
def pl(id, name, city, owner_id, pct, start, extra=None):
    club(id, name, "eng-1", "ENG", city, coverage="full")
    st(owner_id, id, pct, True, start, src=E, **V)
pl("arsenal", "Arsenal", "London", "kroenke", 100, "2018-08")
pl("astonvilla", "Aston Villa", "Birmingham", "vsports", None, "2018-07")
pl("bournemouth", "Bournemouth", "Bournemouth", "foley", None, "2022-12")
pl("brentford", "Brentford", "London", "benham", None, "2012")
pl("brighton", "Brighton & Hove Albion", "Brighton", "bloom", 75.61, "2009")
pl("chelsea", "Chelsea", "London", "blueco", None, "2022-05")
pl("coventry", "Coventry City", "Coventry", "king", None, "2023")
club("palace", "Crystal Palace", "eng-1", "ENG", "London", coverage="full")
st("johnson", "palace", 43, True, "2025", src=E, conf="B", ver="verified")
st("parish", "palace", 10.74, False, "2010", src=E, **V)
pl("everton", "Everton", "Liverpool", "friedkin", None, "2024-12")
pl("fulham", "Fulham", "London", "khan", None, "2013")
pl("hull", "Hull City", "Hull", "ilicali", None, "2022-01")
club("ipswich", "Ipswich Town", "eng-1", "ENG", "Ipswich", coverage="full")
st("gamechanger", "ipswich", None, True, "2021-04", src=E + ["sportcal_frosinone"], conf="C", ver="to_verify")
pl("leeds", "Leeds United", "Leeds", "49ers", None, "2023-07")
st("redbull", "leeds", None, False, "2024", src=E)
pl("liverpool", "Liverpool", "Liverpool", "fsg", None, "2010-10")
pl("manutd", "Manchester United", "Manchester", "glazer", 51.75, "2005-05")
st("ineos", "manutd", 27.7, False, "2024-02", src=E, **V)
pl("newcastle", "Newcastle United", "Newcastle", "pif", 85, "2021-10")
pl("forest", "Nottingham Forest", "Nottingham", "marinakis", None, "2017-05")
pl("sunderland", "Sunderland", "Sunderland", "kld", 64, "2021-02")
pl("tottenham", "Tottenham Hotspur", "London", "lewis", 60, "2001")
for c in clubs:
    if c["id"] == "mancity": c["coverage"] = "full"
# history
st("abramovich", "chelsea", None, True, "2003-07", "2022-05")
st("moshiri", "everton", None, True, "2016", "2024-12")
st("ashley", "newcastle", None, True, "2007", "2021-10")
st("thaksin", "mancity", None, True, "2007", "2008")
st("hicks", "liverpool", None, True, "2007", "2010-10")
st("xia", "astonvilla", None, True, "2016", "2018-07")
st("hasawi", "forest", None, True, "2012", "2017-05")
# Championship 2026-27 (base)
for id, name, city, o, pct in [
    ("birmingham", "Birmingham City", "Birmingham", "wagner", None), ("blackburn", "Blackburn Rovers", "Blackburn", "venkys", None),
    ("bristolcity", "Bristol City", "Bristol", "lansdown", None), ("burnley", "Burnley", "Burnley", "pace", 50.38),
    ("charlton", "Charlton Athletic", "London", "charlton", None), ("derby", "Derby County", "Derby", "clowes", None),
    ("leicester", "Leicester City", "Leicester", "kingpower", None), ("middlesbrough", "Middlesbrough", "Middlesbrough", "gibson", None),
    ("millwall", "Millwall", "London", "berylson", None), ("norwich", "Norwich City", "Norwich", "attanasio", None),
    ("oxford", "Oxford United", "Oxford", "thohir", None), ("portsmouth", "Portsmouth", "Portsmouth", "eisner", None),
    ("preston", "Preston North End", "Preston", "hemmings", 51.4), ("qpr", "Queens Park Rangers", "London", "qpr", None),
    ("sheffwed", "Sheffield Wednesday", "Sheffield", "arise", None), ("sheffutd", "Sheffield United", "Sheffield", "coh", None),
    ("southampton", "Southampton", "Southampton", "sportrepublic", 80), ("stoke", "Stoke City", "Stoke-on-Trent", "coates", None),
    ("swansea", "Swansea City", "Swansea", "kaplan", 68), ("watford", "Watford", "Watford", "pozzo", None),
    ("wba", "West Bromwich Albion", "West Bromwich", "patel", None), ("wolves", "Wolverhampton Wanderers", "Wolverhampton", "fosun", None),
    ("wrexham", "Wrexham", "Wrexham", "wrexham", None)]:
    club(id, name, "eng-2", "ENG" if id != "wrexham" and id != "swansea" else "WAL", city, coverage="base")
    st(o, id, pct, True, None, src=E, conf="B", ver="verified")
club("westham", "West Ham United", "eng-2", "ENG", "London", coverage="base")
st("kretinsky", "westham", 46, False, None, src=E, **V)
st("sullivan", "westham", 40, False, None, src=E, **V)
# PL stadiums (capacity/opened from general knowledge: to verify)
for cid, sid, name, city, cap, op, own in [
    ("arsenal", "emirates", "Emirates Stadium", "London", 60704, 2006, "yes"), ("astonvilla", "villapark", "Villa Park", "Birmingham", 42640, 1897, "yes"),
    ("bournemouth", "vitality", "Vitality Stadium", "Bournemouth", 11307, 1910, "partial"), ("brentford", "gtech", "Gtech Community Stadium", "London", 17250, 2020, "partial"),
    ("brighton", "amex", "American Express Stadium", "Brighton", 31876, 2011, "yes"), ("chelsea", "stamford", "Stamford Bridge", "London", 40343, 1877, "partial"),
    ("coventry", "cbsarena", "Coventry Building Society Arena", "Coventry", 32609, 2005, "no"), ("palace", "selhurst", "Selhurst Park", "London", 25486, 1924, "partial"),
    ("everton", "hilldickinson", "Hill Dickinson Stadium", "Liverpool", 52888, 2025, "yes"), ("fulham", "craven", "Craven Cottage", "London", 29600, 1896, "yes"),
    ("hull", "mkm", "MKM Stadium", "Hull", 25586, 2002, "no"), ("ipswich", "portman", "Portman Road", "Ipswich", 29673, 1884, "partial"),
    ("leeds", "elland", "Elland Road", "Leeds", 37645, 1897, "yes"), ("liverpool", "anfield", "Anfield", "Liverpool", 61276, 1884, "yes"),
    ("mancity", "etihad", "Etihad Stadium", "Manchester", 61000, 2003, "partial"), ("manutd", "oldtrafford", "Old Trafford", "Manchester", 74031, 1910, "yes"),
    ("newcastle", "stjames", "St James' Park", "Newcastle", 52305, 1892, "partial"), ("forest", "cityground", "City Ground", "Nottingham", 30404, 1898, "no"),
    ("sunderland", "sol", "Stadium of Light", "Sunderland", 49000, 1997, "yes"), ("tottenham", "thfc", "Tottenham Hotspur Stadium", "London", 62850, 2019, "yes")]:
    x = stad(sid, name, city, cap, op, own, "club" if own == "yes" else "other")
    x["capacity_source"] = None
    stadiums.append(x)
    for c in clubs:
        if c["id"] == cid: c["stadium"] = sid

deals = [
    {"id": "frosinone-2026", "date": "2026-07-01", "club": "frosinone", "buyer": ["claravista"], "seller": ["stirpe"],
     "stake_pct": 80, "price_eur": 41_500_000, "implied_value_eur": 51_875_000, "structure": None,
     "sources": [S["sportcal_frosinone"], S["sky_foreign"]], "confidence": "B",
     "note": {"en": "Reported price; implied value = price / stake.", "it": "Prezzo riportato dalla stampa; valore implicito = prezzo / quota."}},
    {"id": "palermo-2022", "date": "2022", "club": "palermo", "buyer": ["cfg"], "seller": [],
     "stake_pct": 80, "price_eur": 13_000_000, "implied_value_eur": 16_250_000, "structure": "plus bonuses",
     "sources": [S["sky_foreign"]], "confidence": "B",
     "note": {"en": "Initial 80% for €13m plus bonuses; stake later raised above 90%.", "it": "80% iniziale per 13 milioni più bonus; quota poi salita oltre il 90%."}},
]

# financials: schema only, filled from v1 (one row per club per season)
financials_schema = {"club": "id", "season": "2025-26", "currency": "EUR", "revenue": None, "matchday": None,
                     "broadcasting": None, "commercial": None, "wages": None, "operating_result": None,
                     "net_result": None, "total_assets": None, "equity": None, "net_debt": None,
                     "source": None, "confidence": None}

os.makedirs(OUT, exist_ok=True)
for name, obj in [("leagues", leagues), ("owners", owners), ("clubs", clubs), ("stadiums", stadiums),
                  ("stakes", stakes), ("deals", deals), ("financials", [])]:
    json.dump(obj, open(os.path.join(OUT, f"{name}.json"), "w"), ensure_ascii=False, indent=1)
json.dump(financials_schema, open(os.path.join(OUT, "financials.schema.json"), "w"), indent=1)
print({k: len(v) for k, v in [("owners", owners), ("clubs", clubs), ("stakes", stakes), ("stadiums", stadiums)]})
