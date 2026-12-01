/* ============================================================
   Dakindeling — past alles op je dak?
   Zonnepanelen uit je elektra-advies, plus dakluik, dakraam en
   airco. Plaatsen in rijen van voor naar achter (shelf-packing),
   met 5 cm tussenruimte en 5 cm vrij van de rand.
   Maten van producten komen uit de bol.com-listings of zijn
   aannames; alle maten zijn aan te passen.
   ============================================================ */
var DAK_RAND = 5, DAK_TUSSEN = 5;
var DAK_STANDAARD = { compact: 250, middel: 300, groot: 350 };
var DAK_PANEEL = { 115: [101.5, 66.8, 8], 175: [148.5, 66.8, 12], 200: [150, 68, 12] }; /* l × b (cm), kg; 200 Wp = aanname */
var DAK_ITEMS = {
  maxxfan: { naam: "MaxxFan Deluxe", l: 58.5, b: 41.7, kg: 6, soort: "gat", sleutel: "maxxfan-wit", prijs: 375, spec: t("ventilator · past in een uitsparing van 40 × 40 cm", "fan · fits a 40 × 40 cm cut-out") },
  heki: { naam: "Dometic Midi Heki Style", l: 90, b: 70, kg: 11, soort: "gat", sleutel: "midi-heki", prijs: 909, spec: t("dakraam · uitsparing 70 × 50 cm (maat op het dak is een aanname)", "roof window · 70 × 50 cm cut-out (footprint is an assumption)") },
  airco: { naam: t("Dakairco", "Roof air conditioner"), l: 100, b: 70, kg: 30, soort: "airco", prijs: 0, spec: t("maat en gewicht verschillen per model: check de handleiding", "size and weight differ per model: check the manual") },
};

/* Rijen vullen van voor naar achter; elk item mag 90° draaien. Geeft posities en wat niet past. */
function dakPlaats(dakL, dakB, items) {
  var W = dakB - 2 * DAK_RAND, y = DAK_RAND, rijH = 0, x = DAK_RAND, geplaatst = [], pastNiet = [];
  items.forEach(function (it) {
    var opties = [[it.b, it.l], [it.l, it.b]].filter(function (o) { return o[0] <= W; }) /* [breedte, lengte] */
      .sort(function (p, q) { return p[1] - q[1]; });
    if (!opties.length) { pastNiet.push(it); return; }
    var o = opties[0];
    if (x > DAK_RAND && x + o[0] > DAK_RAND + W) { y += rijH + DAK_TUSSEN; x = DAK_RAND; rijH = 0; }
    if (y + o[1] > dakL - DAK_RAND) { pastNiet.push(it); return; }
    geplaatst.push({ it: it, x: x, y: y, w: o[0], h: o[1] });
    x += o[0] + DAK_TUSSEN; rijH = Math.max(rijH, o[1]);
  });
  var gebruikt = geplaatst.reduce(function (m, g) { return Math.max(m, g.y + g.h); }, 0);
  return { geplaatst: geplaatst, pastNiet: pastNiet, vrijeLengte: Math.max(0, dakL - DAK_RAND - gebruikt) };
}

function dakStart() {
  var vak = document.getElementById("dak-tool");
  if (!vak) return;
  var e = typeof bpData === "function" ? bpData("elektra") : null;
  var iso = typeof bpData === "function" ? (bpData("isolatie") || bpData("gewicht")) : null;
  var bus = iso && (iso.busgrootte || iso.voertuig);
  var bb = typeof bpBus === "function" ? bpBus() : null;
  var dakL = bb && bb.laad ? Math.round(bb.laad.l / 10) : (DAK_STANDAARD[bus] || 300);
  var dakB = bb && bb.laad ? Math.round((bb.laad.b - 300) / 10) : 160;
  var paneel = e && e.panelen ? e.panelen : { n: 2, moduleWp: 175 };
  var pm = DAK_PANEEL[paneel.moduleWp] || DAK_PANEEL[200];
  vak.innerHTML =
    '<div class="veld-rij2"><div class="veld-groep"><label for="dak-l"><span class="label-tekst">' + t("Bruikbare daklengte (cm)", "Usable roof length (cm)") + '</span></label><input type="number" id="dak-l" inputmode="numeric" value="' + dakL + '"></div>' +
    '<div class="veld-groep"><label for="dak-b"><span class="label-tekst">' + t("Bruikbare dakbreedte (cm)", "Usable roof width (cm)") + '</span></label><input type="number" id="dak-b" inputmode="numeric" value="' + dakB + '"></div></div>' +
    '<p class="veld-hint">' + t((bb && bb.laad ? "Geschat uit de laadruimte van je " + bb.naam + " (lengte gelijk, breedte min 30 cm voor de rondingen). " : "") + "Meet je eigen dak: het vlakke deel achter de cabine tot de achterrand, tussen de ribbels of dakdragers.", (bb && bb.laad ? "Estimated from the load space of your " + bb.naam + " (same length, width minus 30 cm for the curves). " : "") + "Measure your own roof: the flat part from behind the cab to the rear edge, between the ribs or rails.") + "</p>" +
    '<div class="veld-groep"><span class="label-tekst" id="dak-p-l">' + t("Zonnepanelen", "Solar panels") + (e ? t(" (uit je elektra-advies)", " (from your electrics plan)") : "") + '</span>' +
    '<div class="veld-rij3"><label>' + t("Aantal", "Number") + ' <input type="number" id="dak-pn" min="0" value="' + paneel.n + '"></label><label>' + t("Lengte cm", "Length cm") + ' <input type="number" id="dak-pl" value="' + pm[0] + '"></label><label>' + t("Breedte cm", "Width cm") + ' <input type="number" id="dak-pb" value="' + pm[1] + '"></label></div>' +
    '<span class="veld-hint">' + paneel.moduleWp + " Wp " + t("per paneel. Maat 115 en 175 Wp: Victron BlueSolar mono; 200 Wp: aanname, check je paneel.", "per panel. Size 115 and 175 Wp: Victron BlueSolar mono; 200 Wp: assumption, check your panel.") + "</span></div>" +
    '<fieldset class="veld-groep dak-extra"><legend class="label-tekst">' + t("Wat komt er nog meer op het dak?", "What else goes on the roof?") + "</legend>" +
    Object.keys(DAK_ITEMS).map(function (k) { var d = DAK_ITEMS[k]; return '<label class="toggle"><input type="checkbox" data-dak-item="' + k + '"' + (k === "maxxfan" ? " checked" : "") + '><span class="track"></span><span class="label-tekst">' + d.naam + " <small>(" + d.l + " × " + d.b + " cm)</small></span></label>"; }).join("") +
    '<label class="toggle"><input type="checkbox" id="dak-rek"><span class="track"></span><span class="label-tekst">' + t("Imperiaal (dakrek), panelen erop", "Roof rack, panels on top") + "</span></label></fieldset>" +
    '<div id="dak-uit" aria-live="polite"></div>';
  vak.addEventListener("input", teken); vak.addEventListener("change", teken);
  teken();

  function teken() {
    var L = parseGetal(document.getElementById("dak-l").value) || 0, B = parseGetal(document.getElementById("dak-b").value) || 0;
    var n = Math.max(0, Math.round(parseGetal(document.getElementById("dak-pn").value) || 0));
    var pl = parseGetal(document.getElementById("dak-pl").value) || 0, pb = parseGetal(document.getElementById("dak-pb").value) || 0;
    var rek = document.getElementById("dak-rek").checked;
    var items = [];
    vak.querySelectorAll("[data-dak-item]:checked").forEach(function (cb) { var d = DAK_ITEMS[cb.getAttribute("data-dak-item")]; items.push(Object.assign({ id: cb.getAttribute("data-dak-item") }, d)); });
    for (var i = 0; i < n; i++) items.push({ naam: "P" + (i + 1), l: pl, b: pb, kg: (DAK_PANEEL[paneel.moduleWp] || DAK_PANEEL[200])[2], soort: "paneel" });
    var r = dakPlaats(L, B, items);
    var kg = items.reduce(function (s, it) { return s + (it.kg || 0); }, 0) + (rek ? 35 : 0);
    var schaal = 1;
    var svg = '<svg class="dak" viewBox="-20 -90 ' + (B + 40) * schaal + " " + (L + 110) + '" role="img" aria-label="' + t("Bovenaanzicht van je dak", "Top view of your roof") + '">' +
      '<rect class="cabine" x="0" y="-80" width="' + B + '" height="70"/><text x="' + B / 2 + '" y="-35" text-anchor="middle" font-size="22" font-weight="900" fill="#fff">' + t("VOORKANT", "FRONT") + "</text>" +
      '<rect class="dakvlak" x="0" y="0" width="' + B + '" height="' + L + '"/>' + (rek ? '<rect class="rek" x="4" y="4" width="' + (B - 8) + '" height="' + (L - 8) + '"/>' : "") +
      r.geplaatst.map(function (g) {
        var klein = Math.min(g.w, g.h);
        return '<g class="item is-' + g.it.soort + '"><rect x="' + g.x + '" y="' + g.y + '" width="' + g.w + '" height="' + g.h + '"/>' +
          '<text x="' + (g.x + g.w / 2) + '" y="' + (g.y + g.h / 2 + 8) + '" text-anchor="middle" font-size="' + Math.min(28, klein / 3) + '">' + (g.it.soort === "paneel" ? g.it.naam : g.it.naam.split(" ")[0]) + "</text></g>";
      }).join("") + "</svg>";
    var m = r.pastNiet.length
      ? melding("is-danger", "<strong>" + t("Past niet: ", "Doesn't fit: ") + "</strong>" + r.pastNiet.map(function (x) { return x.naam; }).join(", ") + t(". Kies kleinere of minder panelen, draai de volgorde om of overweeg een imperiaal over het dakluik heen.", ". Choose smaller or fewer panels, or consider a roof rack spanning over the vent."))
      : melding("is-success", "<strong>" + t("Past.", "Fits.") + "</strong> " + t("Er blijft ± ", "About ") + formatGetal(r.vrijeLengte) + t(" cm daklengte over.", " cm of roof length is left."));
    if (items.some(function (x) { return x.soort === "gat"; }) && n) m += melding("is-info", t("Zet panelen niet pal achter een hoog dakluik of airco: hun schaduw kost meer opbrengst dan je denkt, omdat één beschaduwde cel een heel paneel afremt.", "Don't put panels right behind a tall vent or air conditioner: their shade costs more than you'd think, as one shaded cell throttles a whole panel."));
    if (rek) m += melding("is-info", t("Een imperiaal weegt al gauw 30 tot 50 kg (ik reken 35 kg) en maakt je bus hoger. Wel: panelen liggen koeler en je boort minder gaten.", "A roof rack easily weighs 30 to 50 kg (I count 35 kg) and makes your van taller. On the plus side: panels run cooler and you drill fewer holes."));
    document.getElementById("dak-uit").innerHTML = '<div class="spec-rij">' + specChip(t("Op het dak", "On the roof"), items.length + t(" items", " items")) +
      specChip(t("Vrije lengte", "Free length"), formatGetal(r.vrijeLengte) + " cm") + specChip(t("Gewicht dak", "Roof weight"), "± " + formatGetal(kg) + " kg") + "</div>" + m + '<div class="dak-wrap">' + svg + "</div>";

    if (typeof bpZetTool === "function") {
      var planItems = items.filter(function (x) { return x.soort !== "paneel"; }).map(function (x) { return { naam: x.naam, spec: x.spec, prijs: x.prijs || 0, kg: x.kg, zoek: x.naam, sleutel: x.sleutel || "" }; });
      if (rek) planItems.push({ naam: t("Imperiaal / dakrek voor jouw bus", "Roof rack for your van"), spec: t("± 35 kg (aanname)", "± 35 kg (assumption)"), prijs: 0, kg: 35, zoek: t("imperiaal camper bus", "roof rack campervan") });
      if (n && !rek) planItems.push({ naam: t("Spoilerset / montagebeugels voor zonnepanelen", "Spoiler set / mounting brackets for solar panels"), spec: t("lijmen of schroeven op het dak", "glue or screw to the roof"), prijs: 40, kg: 2, zoek: t("zonnepaneel spoiler set camper", "solar panel spoiler mounting set campervan") });
      bpZetTool("dakindeling", { kern: [{ label: t("Past", "Fits"), waarde: r.pastNiet.length ? t("nee", "no") : t("ja", "yes") }, { label: t("Vrij", "Free"), waarde: formatGetal(r.vrijeLengte) + " cm" }, { label: t("Gewicht dak", "Roof weight"), waarde: formatGetal(kg) + " kg" }],
        data: { dakKg: kg, rek: rek }, items: planItems });
    }
  }
}

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", dakStart);
if (typeof module !== "undefined" && module.exports) module.exports = { dakPlaats: dakPlaats };
