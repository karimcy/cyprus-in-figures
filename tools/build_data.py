"""Turn the text layer of CYSTAT's "Cyprus in Figures 2026" PDF into data.js.

    pdftotext -layout CYPRUS_IN_FIGURES-2026-EN-291226.pdf fig26.txt
    python3 build_data.py fig26.txt

Every number is read from the publication by script. SPEC only supplies labels,
groups, units and years, in the order the rows appear on each page.
"""
import json, re, sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data.js"
pages = Path(sys.argv[1]).read_text(encoding="utf-8").split("\f")
page = lambda n: pages[n + 1]            # printed page number -> PDF page

NUM = r"-?\d{1,3}(?:\.\d{3})*(?:,\d+)?"
TOK = rf"(?:{NUM}|\.\.\.|…|C|S)(?: ?(?:p,r|p|r)(?=\s|$))?"
ROW = re.compile(rf"^(?P<label>.*?)(?:^|\s+)(?P<vals>{TOK}(?:\s+{TOK}){{3}})\s*$")

def num(tok):
    """'1.234,5 p' -> (1234.5, 1 decimal, 'p')"""
    m = re.match(rf"({NUM}|\.\.\.|…|C|S)\s*(p,r|p|r)?$", tok.strip())
    raw, flag = m.group(1), m.group(2) or ""
    if raw in ("...", "…"): return None, 0, "na"
    if raw in ("C", "S"): return None, 0, "conf"
    dec = len(raw.split(",")[1]) if "," in raw else 0
    return float(raw.replace(".", "").replace(",", ".")), dec, flag

def rows(n):
    out = []
    for line in page(n).splitlines():
        m = ROW.match(line.strip())
        if m:
            label = re.sub(r"\s+\d(?:,\d)?$", "", m["label"].strip())
            out.append((label, [num(t) for t in re.findall(TOK, m["vals"])]))
    return out

# "@" years (p/r = whole column provisional/revised) · "=" group|unit
# "*n" keep the printed label for n rows · "-" skip a row · else label|unit
SPEC = {
6: ("People", """@2020 2023 2024 2025p
=Population, end of year|thousand
*3
=Population by age|%
*3
=Dependency ratios|per 100 people aged 15-64
Children (0-14)
Older people (65+)
Children and older people
=Population|%
Share of urban population
=Population by district|thousand
*5
=Households|thousand
All households
=Households by district|thousand
*5
=Households|people
Average household size"""),
7: ("People", """@2020 2023 2024 2025p
-
=Population change|%
Annual mid-year population growth rate
Natural increase|per 1,000 people
Net migration|people"""),
8: ("People", """@2020 2023 2024 2025p
=Fertility|
Live births|births
Crude birth rate|per 1,000 people
Total fertility rate|children per woman
=Mortality|
Deaths|deaths
Crude death rate|per 1,000 people
Infant mortality rate|per 1,000 births
=Marriages and divorces|number
Marriages
Marriages of residents of Cyprus
Divorces"""),
9: ("Living conditions", """@2020 2023 2024 2025
=Risk-of-poverty threshold|€
1 person household
2 adults and 2 children under 14
=At risk of poverty or social exclusion (AROPE)|%
*3
=At risk of poverty|%
*3
=Severe material and social deprivation|%
*3
=Very low work intensity households, ages 0-64|%
*3
=Hardship and inequality|%
In arrears with mortgage, rent, bills or hire purchase
Gini coefficient|0-100"""),
10: ("Crime", """@2020 2023 2024 2025
=Police statistics|
Serious offences reported (true cases)|cases
Serious offences per 100,000 people|cases
Offenders in serious offences|people
Offenders per 100,000 people aged 14+|people
=Convictions by offence|convictions
*5
=Persons convicted by the courts|people
All persons convicted
*4
=Prisons|people
*2
Prison population on 1 September
Prisoners per 100,000 people"""),
11: ("Health", """@2021 2022 2023 2024
=People per|people
Doctor
Dentist
Nurse
Hospital bed
=Hospital beds|beds
Beds per nurse
Hospital beds
=Hospitals contracted with the General Healthcare System|
Inpatient discharges|discharges
Average length of stay|days
Day-case discharges|discharges
=Bed occupancy rate|%
General and rural hospitals (SHSO)
Athalassa Mental Hospital (SHSO)
Private medical institutions
=Health personnel|people
*3
=Spending on health|€ million
Total expenditure on health services
*2
Total health expenditure as % of GDP|% of GDP"""),
12: ("Education", """@2020/21 2022/23 2023/24 2024/25
=Gross enrolment ratios|%
*2
=Net enrolment in tertiary education in Cyprus|%
Ages 20-24
Ages 25-29
=Pupils per teacher|pupils
*3
=Number of schools|schools
*4"""),
13: ("Education", """@2020 2023 2024 2025
=Educational attainment, ages 20+|%
*4
@1992 2001 2011 2021
=Literacy rates at census years, ages 15+|%
*3
@2020 2022 2023 2024p
=Public expenditure on education|€ million
Public expenditure on education
Education spending as % of GDP|% of GDP
Education spending as % of government budget|%"""),
14: ("Work", """@2020 2023 2024 2025
=Labour force|
Labour force|thousand
Labour force as % of household population|%
Employed people|thousand
Men among the employed|%
Women among the employed|%
Part-time employment|%
Self-employed|%
=Employed people by economic activity|%
Agriculture, forestry and fishing
Mining and quarrying
Manufacturing
Electricity, gas, steam and air conditioning
Water supply, sewerage and waste
Construction
Wholesale and retail trade
Transport and storage
Hotels and restaurants
Information and communication
Finance and insurance
Real estate
Professional, scientific and technical
Administrative and support services
Public administration and defence
Education
Health and social work
Arts, entertainment and recreation
Other services
Households as employers
Extra-territorial organisations
=Employed people by nationality|%
*3"""),
15: ("Work", """@2020 2023 2024 2025
=Unemployment|%
Unemployed people|thousand
Unemployment rate
Men
Women
Young people (15-24)
Long-term unemployment
=Growth in earnings|%
In money terms
In real terms"""),
16: ("Economy", """@2020 2023 2024 2025p
=Gross value added by activity|€ million
Agriculture, forestry and fishing
Mining and quarrying
Manufacturing
Electricity, gas, steam and air conditioning
Water supply, sewerage and waste
Construction
Wholesale and retail trade
Transport and storage
Hotels and restaurants
Information and communication
Finance and insurance
Real estate
Professional, scientific and technical
Administrative and support services
Public administration and defence
Education
Health and social work
Arts, entertainment and recreation
Other services
Households as employers
Total gross value added
=Gross domestic product|€ million
Taxes on products
Subsidies on products
GDP at current prices
GDP growth at current prices|%
GDP growth in real terms|%"""),
17: ("Economy", """@2020 2023 2024 2025p
=GDP by expenditure|€ million
Government final consumption
Private final consumption
Gross fixed capital formation
Changes in inventories
Exports of goods and services
Imports of goods and services
-
=National income|€ million
Net factor income from the rest of the world
GNI at current prices
Consumption of fixed capital
National income
@2020 2023 2024 2025
=Per person|€
GNI per person
GNI per person, annual change|%
Private consumption per person"""),
18: ("Public finances", """@2020 2023 2024 2025
=Government revenue|€ million
Total revenue
Current resources
Capital transfers received
=Government expenditure|€ million
Total expenditure
Current expenditure
Gross capital formation
Other capital expenditure, net
=Balance and debt|€ million
Fiscal balance
Gross debt
Fiscal balance as % of GDP|% of GDP
Gross debt as % of GDP|% of GDP"""),
19: ("Trade", """@2020 2023 2024 2025
=Balance of payments|€ million
Current account
Goods
General merchandise
Net exports of goods under merchanting
Non-monetary gold
Services
Manufacturing services on inputs owned by others
Maintenance and repair services
Transport services
Travel
Construction services
Insurance and pension services
Financial services
Charges for the use of intellectual property
Telecoms, computer and information services
Other business services
Personal, cultural and recreational services
Government goods and services
Services not allocated
Primary income
Secondary income
Capital account
Financial account
Net errors and omissions
=Exchange rates, average|per €1
*3"""),
20: ("Prices", """@2020 2023 2024 2025
=Consumer price index|2025 = 100
Rate of inflation|%
All items
Food and non-alcoholic drinks
Alcohol and tobacco
Clothing and footwear
Housing, water, electricity and gas
Furnishings and household equipment
Health
Transport
Information and communication
Recreation, sport and culture
Education
Restaurants and hotels
Insurance and financial services
Miscellaneous goods and services
=Producer prices|2021 = 100
Industrial output prices
Industrial output prices, local market
Industrial output prices, export market
Agricultural output prices|2020 = 100"""),
21: ("Prices", """@2020 2023 2024 2025
=Harmonised index of consumer prices|2025 = 100
All items
Food and non-alcoholic drinks
Alcohol and tobacco
Clothing and footwear
Housing, water, electricity and gas
Furnishings and household equipment
Health
Transport
Information and communication
Recreation, sport and culture
Education
Restaurants and hotels
Insurance and financial services
Miscellaneous goods and services
=Harmonised index, annual change|%
All items
Food and non-alcoholic drinks
Alcohol and tobacco
Clothing and footwear
Housing, water, electricity and gas
Furnishings and household equipment
Health
Transport
Information and communication
Recreation, sport and culture
Education
Restaurants and hotels
Insurance and financial services
Miscellaneous goods and services"""),
24: ("Trade", """@2020 2023r 2024r 2025
=Imports of goods|€ million
Total imports
=Imports by category|%
*6
=Imports for home use|€ million
Total imports for home use
=Imports for home use by category|%
*6
=Exports of goods|€ million
Foreign-produced goods (re-exports)
Domestically produced goods
Domestic exports excluding fuels and ship/aircraft supplies
=Domestic exports by category|%
Agricultural products
Minerals
Industrial products of agricultural origin
Industrial products of mineral origin
Industrial products of manufacturing origin
Unclassified"""),
25: ("Agriculture", """@2020 2023 2024 2025p
=Agricultural output|€ million
Production index|2020 = 100
Gross output at current prices
*3
=Agricultural land|thousand hectares
Agricultural land
*5
=Livestock|thousand
*4
=Agricultural employment|
Employment|thousand
Share of employed population|%
=Main crops|thousand tonnes
*5
=Exports of raw agricultural products|€ million
All raw agricultural products
*4"""),
26: ("Industry", """@2020 2023 2024 2025
=Industry overview|€ million
Production index|2021 = 100
Employment|thousand
Production value
Turnover
=Industrial turnover by activity|€ million
*2
Food products and beverages
Textiles, clothing and leather
Wood and wood products
Paper products and printing
Chemicals, pharmaceuticals, rubber and plastics
Non-metallic mineral products
Basic metals and metal products
Electronics, machinery and transport equipment
Other manufacturing
Electricity supply
Water supply, sewerage and waste
=Domestic industrial exports|€ million
All domestic industrial exports
*7
=Industrial exports by destination|%
*2"""),
27: ("Construction", """@2020 2023 2024 2025
=Construction|€ million
Production value
Turnover
Value added
New construction
New residential buildings
New non-residential buildings
Civil engineering projects
Price index of construction materials|2021 = 100
Local sales of cement|thousand tonnes
=Homes|
Dwelling stock|thousand
New dwellings completed|homes
Average area of a new dwelling|m²
Average cost per m² of a new private dwelling|€
=Building permits|
Permits issued|permits
Value of permits|€ million
Area of permits|thousand m²
Dwelling units permitted|homes"""),
28: ("Energy", """@2020 2023 2024 2025
=Petroleum imports|€ million
Imports of petroleum products
Petroleum as % of total imports|%
=Consumption of petroleum products|tonnes
All petroleum products
*7
=Electricity production|MWh
From conventional fuels
From renewable sources
*3
=Electricity consumption|MWh
Total consumption
*5
Consumption per person|kWh
=Energy indicators|
Average price of electricity|€ cents per kWh
Heat from renewable sources|TJ
Energy intensity of the economy|kgoe per €1,000
Final energy consumption per person|kgoe
Share of energy from renewable sources|%"""),
29: ("Environment", """@2020 2022 2023 2024
=Greenhouse gases|thousand tonnes CO2e
Emissions of greenhouse gases
=Air pollutants|thousand tonnes
Sulphur dioxide (SO2)
Nitrogen oxides (NOx)
Carbon monoxide (CO)
Non-methane volatile organic compounds
Ammonia (NH3)
Particulate matter (PM10)
=Municipal waste|thousand tonnes
Waste generated
Waste generated per person|kg
Waste treated
Sent to landfill
Recycled
Composted
Used for energy recovery
Sewage sludge from wastewater plants
=Sources of water|million m³
*3
=Environmental accounts|
Environmental tax revenue|% of GDP
Circular material use rate|%
Environmental protection spending, industry|€ thousand
Environmental protection spending, public sector|€ thousand"""),
30: ("Transport", """@2020 2023 2024 2025
=Vehicles licensed|vehicles
All vehicles
=Passenger cars|vehicles
*6
=Coaches and buses|vehicles
*3
=Goods vehicles|vehicles
*3
Road tractors (units of trailers)
=Mechanised cycles|vehicles
*5
=Tractors|vehicles
*3
=Other vehicles|vehicles
*5
=Roads and air|
Registrations of motor vehicles|vehicles
People per licensed passenger car|people
Road deaths per 100,000 people|deaths
Aircraft landings|landings"""),
31: ("Tourism", """@2020 2023 2024 2025
=Travellers|thousand
*2
=Tourist arrivals|thousand
All tourist arrivals
*9
Switzerland (incl. Liechtenstein)
*1
=Tourism revenue|€ million
Revenue from tourism
=Residents returning from trips abroad|thousand
All residents returning
*4"""),
32: ("Research", """@2020 2022 2023 2024
=R&D spending|€ thousand
R&D expenditure
R&D as % of GDP|% of GDP
=R&D spending by sector|€ thousand
*4
=R&D spending by field|€ thousand
*6
=R&D spending by source of funds|€ thousand
*6"""),
33: ("Research", """@2020 2022 2023 2024
=R&D personnel|people
Head count
Full-time equivalent|FTE
=R&D personnel by sector|FTE
*4
=R&D personnel by gender|FTE
*2
=R&D personnel by occupation|FTE
*3
=R&D personnel by qualification|FTE
*6
=R&D personnel by field|FTE
*6
-"""),
34: ("Innovation", None), 35: ("Innovation", None),
36: ("Digital life", """@2020 2023 2024 2025
=Telecom subscriptions|per 1,000 people
*2
=Households online|% of households
With internet access
Urban areas
Rural areas
With download speed of 100 Mbit/s or more
=People aged 16-74 online|% of people
*3
Using instant messaging|% of internet users
Calling over the internet|% of internet users
Finding information about goods and services|% of internet users
Using social networks|% of internet users
Taking an online course|% of internet users
Accessing information public authorities store about them|% of internet users
Accessing public databases or registers|% of internet users
Obtaining information from public authorities|% of internet users
Ordering goods or services online|% of internet users
=Businesses with 10+ employees|% of businesses
With download speed of 1 Gbit/s or more
With a website
With web sales
Paying to advertise online
Using social media
Holding remote meetings
Using paid cloud computing
Using AI technologies
Employing ICT specialists
=Employed people|% of employed
Using computers connected to the internet
With portable devices for mobile internet at work"""),
}

data, log = [], []
bad = False
for n, (_, spec) in SPEC.items():       # report every page whose row count disagrees with SPEC
    if spec is None: continue
    want = sum(int(s[1:]) if s[0] == "*" else s[0] not in "@=" for s in spec.splitlines()); got = rows(n)
    if want != len(got):
        bad = True; print(f"p{n}: SPEC expects {want}, page has {len(got)}")
        for r in got: print("    ", r[0][:70], [v[0] for v in r[1]])
if bad: sys.exit(1)
for n, (theme, spec) in SPEC.items():
    if spec is None: continue
    found = rows(n); i = 0; group = unit = ""; years = flags = None
    def take(label=None, u=None):
        global i
        raw, vals = found[i]; i += 1
        label = label or raw
        if label != raw: log.append(f"p{n:<2} {raw[-52:]!r:56} -> {label}")
        fl = [(v[2] or f) for v, f in zip(vals, flags)]
        data.append(dict(p=n, theme=theme, group=group, label=label, unit=u or unit, years=years,
                         v=[v[0] for v in vals], dec=max(v[1] for v in vals), f=fl))
    for s in spec.splitlines():
        if s[0] == "@":
            ys = s[1:].split(); years = [y.rstrip("pr") for y in ys]; flags = [y[len(y.rstrip("pr")):] for y in ys]
        elif s[0] == "=": group, unit = s[1:].split("|")
        elif s[0] == "*":
            for _ in range(int(s[1:])): take()
        elif s == "-": log.append(f"p{n:<2} SKIP {found[i]}"); i += 1
        else:
            label, _, u = s.partition("|"); take(label, u)
    if i != len(found): sys.exit(f"p{n}: spec used {i} rows, page has {len(found)}: {[r[0] for r in found[i:i+4]]}")

def add(after, **k):
    """Rows the text layer breaks across lines; numbers checked against the page image."""
    at = next(j for j, d in enumerate(data) if (d["p"], d["label"]) == (k["p"], after))
    base = dict(data[at]); base.update(k); data.insert(at, base)
add("Foreign-produced goods (re-exports)", p=24, label="Total exports", v=[2746.6, 4730.2, 5187.5, 5580.3])
assert re.search(r"2\.746,6\s+4\.730,2", page(24)) and re.search(r"5\.187,5\s+5\.580,3", page(24))
add("Road tractors (units of trailers)", p=30, label="Rental vehicles", v=[None, 2458, 2716, 2871], f=["na", "", "", ""])
assert re.search(r"2\.458\s+2\.716\s+2\.871", page(30))

# ---- special tables -------------------------------------------------------
def country_rows(n):
    out = {}
    for line in page(n).replace("4,784,8", "4.784,8").splitlines():   # misprint on p.23
        m = re.match(rf"^\s*(.+?)(?: \d)?\s+({NUM}(?:\s+{NUM}){{3}})\s*$", line)
        if m: out[m[1].strip()] = [num(t)[0] for t in m[2].split()]
    return out
a, b = country_rows(22), country_rows(23)
trade = {k: dict(im=[a[k][0], a[k][2], b[k][0], b[k][2]], ex=[a[k][1], a[k][3], b[k][1], b[k][3]]) for k in a}
assert set(a) == set(b), set(a) ^ set(b)
for k, t in trade.items():
    for key, g in (("im", "Imports by partner"), ("ex", "Exports by partner")):
        data.append(dict(p=23, theme="Trade", group=g, label=k, unit="€ million", years=["2020", "2023", "2024", "2025"],
                         v=t[key], dec=1, f=["", "r", "r", ""]))

EU = {38: ["pop", "growth", "popshare"], 39: ["youth", "lifelong", "eduspend"], 40: ["unemp", "emp", "prod"], 41: ["net", "firmnet"]}
eu = {}
for n, keys in EU.items():
    T = rf"(?:{NUM}|\.\.\.)"
    for line in page(n).splitlines():
        m = re.match(rf"^\s*([A-Z][A-Za-z\-]+(?:27)?)\s+({T}(?:\s+{T}){{{len(keys)-1}}})(?:\s+2)?\s*$", line)
        if m:
            for k, t in zip(keys, m[2].split()): eu.setdefault(m[1], {})[k] = num(t)[0]
assert len(eu) == 28 and all(len(v) == 11 for v in eu.values()), {k: len(v) for k, v in eu.items()}

stations = ["Lefkosia (Athalassa)", "Lemesos (Public Garden)", "Larnaka (Airport)", "Pafos (Airport)", "Prodromos"]
temp = {s: dict(max=[], min=[]) for s in stations}; island = dict(max=[], maxN=[], min=[], minN=[])
for line in page(5).splitlines():
    t = re.findall(NUM + r"(?=\s|$)", line)
    if re.match(r"\s*(Jan|Feb|Mar|Apr|May|June|July|Aug|Sep|Oct|Nov|Dec)", line):
        t = [num(x)[0] for x in t]
        if len(t) == 10:
            for j, s in enumerate(stations): temp[s]["max"].append(t[2*j]); temp[s]["min"].append(t[2*j+1])
        elif len(t) == 6:
            for k, x in zip(("max", "maxN", "min", "minN"), (t[0], t[1], t[3], t[4])): island[k].append(x)
            assert abs(t[0]-t[1]-t[2]) < .051 and abs(t[3]-t[4]-t[5]) < .051, line
        else: sys.exit(f"temperature row: {line}")
assert all(len(x) == 12 for s in temp.values() for x in s.values()) and all(len(x) == 12 for x in island.values())

innov = {}
for n, wave in ((34, "2020-2022"), (35, "2022-2024")):
    sect = None
    for line in page(n).splitlines():
        s = line.strip()
        if s in ("Total", "Industry", "Services"): sect = s
        m = re.match(rf"^(Innovation activities|No innovation activities)\s+({NUM}(?:\s+{NUM}){{3}})$", s)
        if m and m[1] == "Innovation activities": innov.setdefault(wave, {})[sect] = [num(t)[0] for t in m[2].split()]
for sect in ("Total", "Industry", "Services"):
    for j, size in enumerate(("10-49 employees", "50-249 employees", "250+ employees", "All sizes")):
        data.append(dict(p=35, theme="Innovation", group=f"Businesses with innovation activities: {sect.lower() if sect!='Total' else 'all sectors'}",
                         label=size, unit="% of businesses", years=["2020-22", "2022-24"], v=[innov[w][sect][j] for w in innov], dec=2, f=["", ""]))

# printed on charts, read by eye from p.8 and p.37
extra = dict(ecommerce=dict(years=[2020, 2021, 2022, 2023, 2024, 2025], web=[15.2, 18.3, 21.2, 22.4, 22.7, 23.0]),
             life=dict(years=[2005, 2025], women=[80.7, 85.9], men=[76.4, 82.1]))

OUT.write_text("window.CY=" + json.dumps(dict(rows=data, eu=eu, trade=trade, temp=temp, island=island, extra=extra),
                                       ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print("\n".join(log)); print(len(data), "indicators,", sum(x is not None for d in data for x in d["v"]), "values,", OUT.stat().st_size, "bytes")
