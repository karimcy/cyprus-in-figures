"""Do the extracted parts add up to the totals CYSTAT printed? A misread digit or a shifted row fails here."""
import json, sys
from pathlib import Path
D = json.loads((Path(__file__).resolve().parent.parent / "data.js").read_text("utf-8")[len("window.CY="):-2])
R = D["rows"]; fails = n = 0
def G(p, g): return [r for r in R if r["p"] == p and r["group"] == g]
def L(p, l, g=None):
    m = [r for r in R if r["p"] == p and r["label"] == l and (g is None or r["group"] == g)]
    assert len(m) == 1, (p, l, len(m)); return m[0]["v"]
def eq(name, parts, total, tol):
    global fails, n
    for i, t in enumerate(total):
        col = [x[i] for x in parts]
        if t is None or None in col: continue
        n += 1; d = sum(col) - t
        if abs(d) > tol + 1e-9: fails += 1; print(f"  OFF  {name} [col {i}]: parts {sum(col):.2f}, printed {t}, diff {d:+.2f}")
V = lambda rs: [r["v"] for r in rs]
neg = lambda v: [None if x is None else -x for x in v]
H = [100] * 4
eq("population by sex", [L(6,"Males"), L(6,"Females")], L(6,"Total"), .15)
eq("population by age", V(G(6,"Population by age")), H, .15)
eq("population by district", V(G(6,"Population by district")), L(6,"Total"), .25)
eq("households by district", V(G(6,"Households by district")), L(6,"All households"), .25)
eq("convicted by age", [L(10,"Adults"), L(10,"Juveniles")], L(10,"All persons convicted"), 0)
eq("convicted by sex", [L(10,"Males"), L(10,"Females")], L(10,"All persons convicted"), 0)
eq("health spending", [L(11,"Public sector"), L(11,"Private sector")], L(11,"Total expenditure on health services"), .15)
eq("attainment", V(G(13,"Educational attainment, ages 20+")), H, 1)
eq("jobs by sector", V(G(14,"Employed people by economic activity")), H, .8)
eq("jobs by nationality", V(G(14,"Employed people by nationality")), H, .15)
eq("labour force", [L(14,"Employed people"), L(15,"Unemployed people")], L(14,"Labour force"), .15)
gva = G(16,"Gross value added by activity"); eq("value added", V(gva[:-1]), gva[-1]["v"], .6)
GDP = L(16,"GDP at current prices")
eq("GDP, output side", [L(16,"Total gross value added"), L(16,"Taxes on products"), neg(L(16,"Subsidies on products"))], GDP, .15)
ex = G(17,"GDP by expenditure"); eq("GDP, spending side", V(ex[:-1]) + [neg(ex[-1]["v"])], GDP, .35)
eq("GNI", [GDP, L(17,"Net factor income from the rest of the world")], L(17,"GNI at current prices"), .15)
eq("national income", [L(17,"GNI at current prices"), neg(L(17,"Consumption of fixed capital"))], L(17,"National income"), .15)
eq("fiscal balance", [L(18,"Total revenue"), neg(L(18,"Total expenditure"))], L(18,"Fiscal balance"), .15)
eq("revenue", [L(18,"Current resources"), L(18,"Capital transfers received")], L(18,"Total revenue"), .15)
eq("expenditure", V(G(18,"Government expenditure")[1:]), L(18,"Total expenditure"), .2)
eq("debt ratio", [[round(a / b * 100, 1) for a, b in zip(L(18,"Gross debt"), GDP)]], L(18,"Gross debt as % of GDP"), .11)
eq("balance ratio", [[round(a / b * 100, 1) for a, b in zip(L(18,"Fiscal balance"), GDP)]], L(18,"Fiscal balance as % of GDP"), .11)
eq("current account", [L(19,x) for x in ("Goods","Services","Primary income","Secondary income")], L(19,"Current account"), .25)
eq("goods", [L(19,x) for x in ("General merchandise","Net exports of goods under merchanting","Non-monetary gold")], L(19,"Goods"), .25)
bop = [r["label"] for r in G(19,"Balance of payments")]; sv = bop[bop.index("Services")+1:bop.index("Primary income")]
eq("services", [L(19,x) for x in sv], L(19,"Services"), .7)
eq("payments identity", [L(19,"Current account"), L(19,"Capital account"), L(19,"Net errors and omissions")], L(19,"Financial account"), .25)
eq("imports by category", V(G(24,"Imports by category")), H, .25)
eq("home-use imports by category", V(G(24,"Imports for home use by category")), H, .25)
eq("exports", [L(24,"Foreign-produced goods (re-exports)"), L(24,"Domestically produced goods")], L(24,"Total exports"), .15)
eq("domestic exports by category", V(G(24,"Domestic exports by category")), H, .25)
T = D["trade"]; U = [k for k in T if k.startswith("Countries and")][0]
for k, tot in (("im", L(24,"Total imports")), ("ex", L(24,"Total exports"))):
    eq(f"partners {k}: total row", [T["Total"][k]], tot, .01)
    eq(f"partners {k}: EU + non-EU + other", [T[x][k] for x in ("EU countries","Non-EU countries",U,"Stores and provisions")], tot, .25)
eq("farm output", V(G(25,"Agricultural output")[2:]), L(25,"Gross output at current prices"), .25)
eq("farm land", V(G(25,"Agricultural land")[1:]), L(25,"Agricultural land"), .25)
it = [x for x in G(26,"Industrial turnover by activity")]
eq("industry turnover", [L(26,x) for x in ("Mining and quarrying","Manufacturing","Electricity supply","Water supply, sewerage and waste")], L(26,"Turnover"), .25)
eq("manufacturing turnover", V(it[2:11]), L(26,"Manufacturing"), .4)
eq("industrial exports", V(G(26,"Industrial exports by destination")), H, .15)
eq("new construction", [L(27,x) for x in ("New residential buildings","New non-residential buildings","Civil engineering projects")], L(27,"New construction"), .15)
eq("petroleum use", V(G(28,"Consumption of petroleum products")[1:]), L(28,"All petroleum products"), 3)
eq("renewable electricity", [L(28,x) for x in ("Solar photovoltaic","Wind","Biomass")], L(28,"From renewable sources"), 2)
eq("electricity use", V(G(28,"Electricity consumption")[1:6]), L(28,"Total consumption"), 3)
eq("petroleum share of imports", [[round(a / b * 100, 1) for a, b in zip(L(28,"Imports of petroleum products"), L(24,"Total imports"))]], L(28,"Petroleum as % of total imports"), .11)
eq("waste treated", [L(29,x) for x in ("Sent to landfill","Recycled","Composted","Used for energy recovery")], L(29,"Waste treated"), .03)
eq("vehicles", [L(30,x) for x in ("Passenger cars (saloon)","Motor coaches and buses","Goods conveyance vehicles","Mechanised cycles")] + [G(30,"Tractors")[0]["v"], G(30,"Other vehicles")[0]["v"]], L(30,"All vehicles"), 0)
eq("cars", V(G(30,"Passenger cars")[1:]), L(30,"Passenger cars (saloon)"), 0)
for g in ("R&D spending by sector","R&D spending by field","R&D spending by source of funds"): eq(g, V(G(32,g)), L(32,"R&D expenditure"), 3)
for g in ("sector","gender","occupation","qualification","field"): eq("R&D staff by " + g, V(G(33,"R&D personnel by " + g)), L(33,"Full-time equivalent"), 3)
nat = [b - d for b, d in zip(L(8,"Live births"), L(8,"Deaths"))]
chg = (L(6,"Total")[3] - L(6,"Total")[2]) * 1000
print(f"2025 population change: births-deaths {nat[3]:.0f} + migration {L(7,'Net migration')[3]:.0f} = {nat[3]+L(7,'Net migration')[3]:.0f}; headcount change {chg:.0f}")
print(f"{n} sums checked, {fails} off")
