"""Iteratie B — De gereedschapswinkel (eerste scherm, desktop)."""
import io, os, sys

ROOT = sys.argv[1]
OUT = os.path.join(ROOT, ".impeccable", "mocks", "iteratie")
os.makedirs(OUT, exist_ok=True)

ICOON = {
    "accu": '<rect x="6" y="14" width="44" height="28"/><path d="M14 14v-5h8v5M34 14v-5h8v5M15 28h8M38 24v8M34 28h8"/>',
    "kabel": '<circle cx="28" cy="28" r="18"/><circle cx="28" cy="28" r="6"/><path d="M46 28c6 0 6 14 0 18"/>',
    "water": '<path d="M12 10h22l10 10v26H12z"/><path d="M34 10v10h10M18 30c4 4 12 4 16 0"/>',
    "gewicht": '<path d="M14 44h28l-4-24H18z"/><circle cx="28" cy="14" r="6"/>',
    "isolatie": '<path d="M8 16h40M8 26h40M8 36h40M8 46h40"/><path d="M8 16v30M48 16v30"/>',
    "kachel": '<path d="M28 8c8 10 12 16 12 24a12 12 0 0 1-24 0c0-6 4-10 6-14 2 6 6 8 6 8"/>',
    "gas": '<path d="M18 16h20v28a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z"/><path d="M24 16v-6h8v6"/>',
    "as": '<circle cx="14" cy="38" r="8"/><circle cx="42" cy="38" r="8"/><path d="M14 38h28M28 38V14"/>',
}

DOZEN = [
    ("Elektra", "Accu · zon · omvormer", ["100", "150", "200", "280"], 2, "AH", "accu", True, False),
    ("Kabels", "mm² · zekering", ["4", "6", "10", "16"], 2, "MM²", "kabel", False, False),
    ("Water", "Tank · pomp · filter", ["40", "60", "80", "100"], 1, "L", "water", False, False),
    ("Gewicht", "Laadvermogen", ["2800", "3000", "3500"], 2, "KG", "gewicht", False, False),
    ("Isolatie", "R-waarde wand · dak · vloer", ["1,0", "1,5", "2,5"], 1, "R", "isolatie", False, False),
    ("Standkachel", "2 of 4 kW · diesel per nacht", ["2", "4"], -1, "KW", "kachel", False, True),
    ("Gas", "Flessen per week", ["5", "11"], -1, "KG", "gas", False, True),
    ("Aslast", "Voor- en achteras", ["1850", "2000"], -1, "KG", "as", False, True),
]


def doos(naam, spec, maten, keuze, eenheid, icoon, uit, binnenkort):
    reeks = " ".join(f"<b>{m}</b>" if i == keuze else f"<span>{m}</span>" for i, m in enumerate(maten))
    klasse = "doos" + (" doos--uit" if uit else "") + (" doos--leeg" if binnenkort else "")
    tape = '<span class="tape">Nog niet binnen</span>' if binnenkort else ""
    chips = "" if binnenkort else '<span class="chips"><i style="background:#5f7a54"></i><i style="background:#43649a"></i><i style="background:#b23b2c"></i></span>'
    return f"""<a class="{klasse}" href="#"><span class="etiket"><span class="naam">{naam}</span><span class="spec">{spec}</span>
<span class="reeks">{reeks} <em>{eenheid}</em></span></span>
<svg class="icoon" viewBox="0 0 56 56" aria-hidden="true">{ICOON[icoon]}</svg>{chips}{tape}</a>"""


rek = "".join(doos(*x) for x in DOZEN)

CSS = """
@font-face{font-family:SX;src:url(../../../assets/fonts/sofia-sans-xcond-latin.woff2);font-weight:600 900}
@font-face{font-family:SS;src:url(../../../assets/fonts/sofia-sans-latin.woff2);font-weight:400 700}
*{box-sizing:border-box}
:root{--kraft:#c57d43;--kraft-licht:#d08b51;--kraft-donker:#9f5f2d;--inkt:#121212;--papier:#f7f5ef;--prijs:#d7301f}
body{margin:0;background:var(--kraft);font-family:SS,system-ui,sans-serif;color:var(--inkt);min-height:100vh;
 background-image:repeating-linear-gradient(90deg,rgba(0,0,0,.025) 0 2px,transparent 2px 7px)}
.uithangbord{display:flex;align-items:center;justify-content:space-between;gap:24px;background:var(--inkt);color:var(--papier);padding:16px 40px}
.uithangbord .merk{font:900 44px/1 SX,sans-serif;letter-spacing:.02em;text-transform:uppercase}
.uithangbord .merk small{display:block;font:600 15px SS,sans-serif;letter-spacing:.04em;text-transform:none;color:#d9cdb9;margin-top:4px}
nav{display:flex;gap:4px}nav a{font:800 17px SX,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--papier);text-decoration:none;padding:10px 12px}
nav a.taal{outline:2px solid var(--papier);outline-offset:-2px}
.winkel{position:relative;display:grid;grid-template-columns:5fr 7fr;gap:40px;padding:70px 40px 0}
h1{font:900 clamp(64px,7.4vw,112px)/.82 SX,sans-serif;text-transform:uppercase;margin:0;letter-spacing:-.005em}
.lead{font-size:19px;line-height:1.4;margin:22px 0 0;max-width:38ch}
.bon{margin-top:28px;background:var(--papier);outline:3px solid var(--inkt);padding:18px 20px;max-width:480px}
.bon h2{font:900 24px SX,sans-serif;text-transform:uppercase;margin:0 0 10px;letter-spacing:.02em}
.regel{display:flex;gap:6px;margin-top:8px;align-items:center;font-size:15px}.regel>span:first-child{width:130px;flex:none}
.regel i{font-style:normal;flex:1;min-width:0;text-align:center;border:2px solid var(--inkt);padding:6px 0;font:800 17px SX,sans-serif}
.regel i.aan{background:var(--inkt);color:var(--papier)}
.knop{display:flex;justify-content:space-between;margin-top:16px;background:var(--inkt);color:var(--papier);font:800 22px SX,sans-serif;text-transform:uppercase;letter-spacing:.03em;padding:14px 18px}
.rek{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 14px;align-content:start;position:relative}
.doos{position:relative;display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;background:var(--kraft-licht);color:var(--inkt);text-decoration:none;
 outline:3px solid var(--inkt);outline-offset:-3px;padding:16px 46px 16px 18px;min-height:112px;transition:transform .35s cubic-bezier(.2,.7,.2,1)}
.doos::after{content:"";position:absolute;left:0;right:0;bottom:-10px;height:10px;background:var(--kraft-donker);outline:3px solid var(--inkt);outline-offset:-3px}
.doos--uit{transform:translate(-34px,-8px);background:#dc9a61;z-index:2}
.doos--uit::before{content:"";position:absolute;top:0;bottom:0;right:-34px;width:34px;background:var(--kraft-donker);outline:3px solid var(--inkt);outline-offset:-3px}
.etiket{display:flex;flex-direction:column;gap:2px;background:var(--papier);outline:2px solid var(--inkt);padding:10px 12px}
.naam{font:900 32px/.9 SX,sans-serif;text-transform:uppercase}
.spec{font-size:14px}
.reeks{font:700 17px SX,sans-serif;letter-spacing:.06em;margin-top:6px;font-variant-numeric:tabular-nums}.reeks span{color:#6b5a45}.reeks b{background:var(--inkt);color:var(--papier);padding:0 5px}.reeks em{font-style:normal}
.icoon{width:64px;height:64px;fill:none;stroke:var(--inkt);stroke-width:2.6;stroke-linejoin:round;stroke-linecap:round}
.chips{position:absolute;right:12px;top:14px;bottom:14px;width:14px;display:grid;outline:2px solid var(--inkt)}
.doos--leeg{background:#b97540}.doos--leeg .etiket{opacity:.75}
.tape{position:absolute;left:34%;top:40%;transform:rotate(-6deg);background:#e9d36a;color:var(--inkt);font:900 16px SX,sans-serif;text-transform:uppercase;letter-spacing:.06em;padding:4px 12px;outline:2px solid var(--inkt)}
.kassabon{position:absolute;left:640px;top:560px;width:330px;background:#fff;padding:18px 20px 26px;transform:rotate(2deg);z-index:3;
 font:600 15px/1.55 ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums;
 -webkit-mask:linear-gradient(#000 0 0) top/100% calc(100% - 10px) no-repeat,conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) bottom/20px 10px repeat-x;
 box-shadow:6px 10px 24px rgba(0,0,0,.25)}
.kassabon h3{font:900 22px SX,sans-serif;text-align:center;text-transform:uppercase;margin:0 0 6px}
.kassabon .r{display:flex;justify-content:space-between}.kassabon .tot{border-top:2px dashed var(--inkt);margin-top:8px;padding-top:6px;font-weight:800}
.prijskaart{position:absolute;left:40px;top:16px;z-index:3;background:var(--prijs);color:#fff;font:900 22px SX,sans-serif;text-transform:uppercase;padding:10px 14px 10px 26px;clip-path:polygon(14px 0,100% 0,100% 100%,14px 100%,0 50%)}
"""

html = f"""<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Iteratie B — gereedschapswinkel</title><style>{CSS}</style></head><body>
<header class="uithangbord"><div class="merk">camperbouwtools<small>Onderdelen en rekenwerk voor wie zelf een bus ombouwt</small></div>
<nav aria-label="Rekentools"><a href="#">Elektra</a><a href="#">Kabels</a><a href="#">Water</a><a href="#">Gewicht</a><a href="#">Isolatie</a><a href="#" class="taal">NL · EN · DE</a></nav></header>
<main class="winkel">
  <section>
    <h1>Wat heeft jouw bus nodig?</h1>
    <p class="lead">Vul de bestelbon in. Wij rekenen uit welke maat accu, kabel, tank en isolatie je pakt, en waar je die vindt.</p>
    <div class="bon"><h2>Bestelbon · vrijstaan</h2>
      <div class="regel"><span>Personen</span><i>1</i><i class="aan">2</i><i>3</i><i>4</i></div>
      <div class="regel"><span>Dagen zonder laden</span><i>1</i><i>2</i><i class="aan">3</i><i>5</i><i>7</i></div>
      <div class="regel"><span>Stroom per dag</span><i>0,5 kWh</i><i class="aan">1 kWh</i><i>1,8 kWh</i></div>
      <div class="knop"><span>Reken mijn bus door</span><span>→</span></div></div>
  </section>
  <section class="rek" aria-label="Rekentools">{rek}</section>
  <div class="prijskaart">Gratis · geen account</div>
  <aside class="kassabon" aria-label="Uitkomst"><h3>Kassabon</h3>
    <div class="r"><span>ACCU LIFEPO4</span><span>260 AH</span></div>
    <div class="r"><span>ZONNEPANELEN</span><span>140 WP</span></div>
    <div class="r"><span>DRINKWATER</span><span>60 L</span></div>
    <div class="r"><span>GRIJSWATER</span><span>50 L</span></div>
    <div class="r tot"><span>LAADVERMOGEN</span><span>-90 KG</span></div>
    <div class="r"><span>PAKKET BETER</span><span>± € 940</span></div></aside>
</main></body></html>"""
io.open(os.path.join(OUT, "winkel.html"), "w", encoding="utf-8").write(html)
print("winkel.html ok")
