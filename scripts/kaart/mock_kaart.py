"""Iteratie A — De uitvouwkaart van Europa (eerste scherm, desktop + mobiel)."""
import io, json, math, os, sys

ROOT = sys.argv[1]
OUT = os.path.join(ROOT, ".impeccable", "mocks", "iteratie")
os.makedirs(OUT, exist_ok=True)
d = json.load(io.open(os.path.join(ROOT, "assets", "kaart", "europa.json"), encoding="utf-8"))

LAT0, LON0, R = math.radians(52), math.radians(10), 6371.0
X_MIN, Y_MAX, S = -2650, 2450, 1000 / 5200


def p(lon, lat):
    l, f = math.radians(lon), math.radians(lat)
    k = math.sqrt(2 / (1 + math.sin(LAT0) * math.sin(f) + math.cos(LAT0) * math.cos(f) * math.cos(l - LON0)))
    x = R * k * math.cos(f) * math.sin(l - LON0)
    y = R * k * (math.cos(LAT0) * math.sin(f) - math.sin(LAT0) * math.cos(f) * math.cos(l - LON0))
    return (x - X_MIN) * S, (Y_MAX - y) * S


NOORD = {"NO", "SE", "FI", "DK", "GB", "IE", "IS", "EE", "LV", "LT", "FO", "AX", "IM", "GG", "JE"}
MIDDEN = {"NL", "BE", "DE", "PL", "CZ", "AT", "CH", "LU", "LI", "SK", "BY", "UA", "MD", "RU"}
WARM = {"FR", "SI", "HR", "HU", "RO", "BG", "RS", "BA", "ME", "XK", "MK", "AL", "SM", "MC", "AD"}
ZUID = {"ES", "PT", "IT", "GR", "MT", "CY", "TR", "GI"}
TINT = {"n": "#dce8d3", "m": "#e9ecc6", "w": "#f1e0ae", "z": "#f2c98d", "x": "#ece9e0"}


def klasse(iso):
    if iso in NOORD: return "n"
    if iso in MIDDEN: return "m"
    if iso in WARM: return "w"
    if iso in ZUID: return "z"
    return "x"


land = "".join(f'<path d="{l["d"]}" class="l-{klasse(l["iso"])}"/>' for l in d["landen"])

steden = [("Utrecht", 5.12, 52.09), ("Parijs", 2.35, 48.86), ("Bordeaux", -0.58, 44.84), ("Madrid", -3.70, 40.42), ("Lagos", -8.67, 37.10)]
pts = [p(lo, la) for _, lo, la in steden]
route = "M" + " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
stip = "".join(f'<rect x="{x-4:.1f}" y="{y-4:.1f}" width="8" height="8" class="stad"/><text x="{x+9:.1f}" y="{y+4:.1f}" class="stadnaam">{n}</text>' for (n, _, _), (x, y) in zip(steden, pts))
extra = [("Oslo", 10.75, 59.91), ("Stockholm", 18.07, 59.33), ("Berlijn", 13.4, 52.52), ("Wenen", 16.37, 48.21), ("Rome", 12.5, 41.9), ("München", 11.58, 48.14), ("Kopenhagen", 12.57, 55.68), ("Lyon", 4.84, 45.76)]
for n, lo, la in extra:
    x, y = p(lo, la)
    stip += f'<rect x="{x-3:.1f}" y="{y-3:.1f}" width="6" height="6" class="stad stad--klein"/><text x="{x+7:.1f}" y="{y+4:.1f}" class="stadnaam stadnaam--klein">{n}</text>'
zee = [("Atlantische Oceaan", -18, 47), ("Middellandse Zee", 6, 38.5), ("Noordzee", 3, 56.3), ("Oostzee", 19, 56.6)]
for n, lo, la in zee:
    x, y = p(lo, la)
    stip += f'<text x="{x:.1f}" y="{y:.1f}" class="zeenaam">{n}</text>'
ex, ey = pts[-1]
schild = f'<g class="schild" transform="translate({ex-96:.1f},{ey-52:.1f})"><rect width="76" height="34"/><text x="38" y="24">6,3 u</text></g>'
ux, uy = pts[0]
schild += f'<g class="schild schild--start" transform="translate({ux+10:.1f},{uy-46:.1f})"><rect width="76" height="34"/><text x="38" y="24">4,2 u</text></g>'

grid_top = "".join(f'<span>{c}</span>' for c in "ABCDEFGH")
grid_side = "".join(f'<span>{i}</span>' for i in range(1, 7))

CSS = """
@font-face{font-family:SX;src:url(../../../assets/fonts/sofia-sans-xcond-latin.woff2);font-weight:600 900}
@font-face{font-family:SS;src:url(../../../assets/fonts/sofia-sans-latin.woff2);font-weight:400 700}
*{box-sizing:border-box}
:root{--zee:#a6cbe0;--papier:#fbfaf5;--inkt:#161616;--snelweg:#d7301f;--eweg:#18734a;--rand:30px}
body{margin:0;background:var(--papier);font-family:SS,system-ui,sans-serif;color:var(--inkt);min-height:100vh}
.vel{position:relative;margin:var(--rand);height:calc(100vh - 2*var(--rand));min-height:760px;background:var(--zee);outline:2px solid var(--inkt)}
.kaartvlak{position:absolute;inset:0;overflow:hidden}
.kaart{position:absolute;left:18%;top:-14%;height:122%;width:auto}
.l-n{fill:#dce8d3}.l-m{fill:#e9ecc6}.l-w{fill:#f1e0ae}.l-z{fill:#f2c98d}.l-x{fill:#ece9e0}
.kaart .land path{stroke:#7b7768;stroke-width:.55;stroke-linejoin:round}
.route-casing{fill:none;stroke:var(--inkt);stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
.route{fill:none;stroke:var(--snelweg);stroke-width:4.4;stroke-linecap:round;stroke-linejoin:round}
.route-midden{fill:none;stroke:#ffd34d;stroke-width:1.1;stroke-dasharray:6 7}
.stad{fill:var(--inkt)}.stadnaam{font:700 15px SX,sans-serif;letter-spacing:.02em;fill:var(--inkt);paint-order:stroke;stroke:#fbfaf5;stroke-width:3px}
.stadnaam--klein{font-size:12px;font-weight:600}
.zeenaam{font:italic 600 14px SS,sans-serif;fill:#2c6b8f;letter-spacing:.18em;text-anchor:middle}
.schild rect{fill:var(--eweg);stroke:#fff;stroke-width:3}.schild text{font:800 21px SX,sans-serif;fill:#fff;text-anchor:middle}
.vouw{position:absolute;top:0;bottom:0;width:0;border-left:1px solid rgba(40,40,30,.16);box-shadow:-10px 0 22px rgba(255,255,255,.22),8px 0 24px rgba(0,0,0,.06)}
.vouw--h{left:0;right:0;top:50%;bottom:auto;height:0;width:auto;border-left:0;border-top:1px solid rgba(40,40,30,.14);box-shadow:0 -10px 22px rgba(255,255,255,.2),0 8px 24px rgba(0,0,0,.05)}
.rasterboven,.rasterzij{position:absolute;display:flex;font:700 13px SX,sans-serif;color:var(--inkt)}
.rasterboven{left:0;right:0;top:-24px;height:20px;justify-content:space-around;align-items:center}
.rasterzij{left:-24px;top:0;bottom:0;width:20px;flex-direction:column;justify-content:space-around;align-items:center}
.titel{position:absolute;left:36px;top:36px;width:min(520px,40vw);background:var(--papier);outline:3px solid var(--inkt);padding:24px 28px 26px}
.merk{display:flex;align-items:center;gap:10px;font:800 20px SX,sans-serif;letter-spacing:.02em;text-transform:uppercase}
.merk i{display:inline-block;width:26px;height:16px;background:var(--snelweg);outline:2px solid var(--inkt);outline-offset:-1px}
h1{font:900 clamp(56px,6.2vw,96px)/.84 SX,sans-serif;letter-spacing:-.01em;text-transform:uppercase;margin:18px 0 0}
.lead{font-size:19px;line-height:1.4;margin:16px 0 0;max-width:40ch}
nav{position:absolute;right:28px;top:28px;display:flex;gap:6px;background:var(--papier);outline:3px solid var(--inkt);padding:6px}
nav a{font:800 17px SX,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:var(--inkt);text-decoration:none;padding:8px 12px}
nav a.taal{background:var(--inkt);color:var(--papier)}
.legenda{position:absolute;right:28px;bottom:28px;width:430px;background:var(--papier);outline:3px solid var(--inkt);padding:20px 22px}
.legenda h2{font:900 30px/.9 SX,sans-serif;text-transform:uppercase;margin:0 0 14px}
.velden{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.veld{border:2px solid var(--inkt);padding:6px 10px;font-size:15px}.veld b{display:block;font:800 20px SX,sans-serif;text-transform:uppercase}
.seg{display:flex;grid-column:1/-1}.seg span{flex:1;text-align:center;border:2px solid var(--inkt);padding:8px;font:800 17px SX,sans-serif;text-transform:uppercase}.seg span+span{border-left:0}.seg .aan{background:var(--inkt);color:var(--papier)}
.leg{display:grid;grid-template-columns:38px 1fr auto;align-items:center;gap:10px;padding:7px 0;border-top:1px solid #cfcab9;font-size:16px}
.leg i{width:30px;height:16px;display:block}.leg b{font:900 30px/1 SX,sans-serif;font-variant-numeric:tabular-nums}
.knop{display:flex;justify-content:space-between;align-items:center;margin-top:14px;background:var(--snelweg);color:#fff;font:800 22px SX,sans-serif;text-transform:uppercase;letter-spacing:.03em;padding:14px 18px;outline:3px solid var(--inkt)}
.schaal{position:absolute;left:36px;bottom:28px;background:var(--papier);outline:2px solid var(--inkt);padding:8px 12px;font:700 13px SX,sans-serif;display:flex;gap:16px;align-items:center}
.schaal .balk{width:96px;height:8px;background:linear-gradient(90deg,var(--inkt) 50%,var(--papier) 50%);outline:2px solid var(--inkt)}
.zonband{display:flex;gap:0;align-items:center}.zonband i{width:30px;height:12px;display:block;outline:1px solid #7b7768}
@media (max-width:700px){
 .vel{height:auto;min-height:0;display:flex;flex-direction:column;background:var(--papier)}
 .kaartvlak{position:relative;height:340px;background:var(--zee);overflow:hidden;order:2}
 .kaart{inset:-12% -40% -20% -8%;height:150%}
 .titel{position:relative;left:auto;top:auto;width:auto;outline:0;padding:20px 18px 18px;order:1}
 h1{font-size:58px}
 nav{display:none}
 .legenda{position:relative;right:auto;bottom:auto;width:auto;outline:0;border-top:3px solid var(--inkt);order:3}
 .schaal,.rasterboven,.rasterzij,.vouw{display:none}
}
"""


def pagina(mobiel=False):
    kaart = f'<svg class="kaart" viewBox="{d["viewBox"]}" role="img" aria-label="Kaart van Europa met de route Utrecht naar Lagos"><g class="land">{land}</g><path d="{route}" class="route-casing"/><path d="{route}" class="route"/><path d="{route}" class="route-midden"/>{stip}{schild}</svg>'
    return f"""<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Iteratie A — uitvouwkaart</title><style>{CSS}</style></head><body>
<div class="vel">
  <div class="kaartvlak">{kaart}</div>
  <div class="vouw" style="left:25%"></div><div class="vouw" style="left:50%"></div><div class="vouw" style="left:75%"></div><div class="vouw vouw--h"></div>
  <div class="rasterboven">{grid_top}</div><div class="rasterzij">{grid_side}</div>
  <header class="titel">
    <div class="merk"><i></i>camperbouwtools</div>
    <h1>Waar rijd je heen?</h1>
    <p class="lead">Je bestemming bepaalt je zonnepanelen, je accu en je isolatie. Gratis rekentools voor wie zelf een bus ombouwt, voor heel Europa.</p>
  </header>
  <nav aria-label="Rekentools"><a href="#">Elektra</a><a href="#">Kabels</a><a href="#">Water</a><a href="#">Gewicht</a><a href="#">Isolatie</a><a href="#" class="taal">NL · EN · DE</a></nav>
  <section class="legenda" aria-label="Snelcheck">
    <h2>Legenda van jouw reis</h2>
    <div class="velden">
      <div class="veld">Van<b>Utrecht</b></div><div class="veld">Naar<b>Algarve</b></div>
      <div class="seg"><span class="aan">Zomer</span><span>Winter</span><span>2 pers.</span><span>3 dagen</span></div>
    </div>
    <div class="leg"><i style="background:#f2c98d;outline:1px solid #7b7768"></i><span>Zon op de bestemming</span><b>6,3 u</b></div>
    <div class="leg"><i style="background:var(--snelweg)"></i><span>Zonnepanelen nodig</span><b>140 Wp</b></div>
    <div class="leg"><i style="background:var(--inkt)"></i><span>Accu (LiFePO4)</span><b>260 Ah</b></div>
    <div class="leg"><i style="background:#2c6b8f"></i><span>Drinkwater, 3 dagen</span><b>60 L</b></div>
    <div class="knop"><span>Maak mijn bouwplan</span><span>→</span></div>
  </section>
  <div class="schaal"><span class="balk"></span><span>500 km</span><span class="zonband"><i class="l-n" style="background:#dce8d3"></i><i style="background:#e9ecc6"></i><i style="background:#f1e0ae"></i><i style="background:#f2c98d"></i></span><span>zonuren apr–sep: 4,0 → 6,3</span></div>
</div></body></html>"""


io.open(os.path.join(OUT, "kaart.html"), "w", encoding="utf-8").write(pagina())
print("kaart.html ok")
