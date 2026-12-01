/* ============================================================
   Kabeldikte & Zekering — live calculator (12/24/48 V DC).
   Twee criteria bepalen de doorsnede; de dikste wint:
     1. spanningsval binnen de gekozen grens;
     2. stroomdraagvermogen (de ader mag niet te warm worden).
   De zekering beschermt de kabel: ≥ 1,25 × continue stroom
   (een zekering belast je continu tot ± 80%) en ≤ draagvermogen.
   Review nov 2026: zekeringregel 1,25×, 50 mm² = 1/0 AWG,
   omvormer-rendement (90%) bij vermogen-invoer.
   ============================================================ */
if (typeof t !== "function") { var t = function (nl) { return nl; }; }

var KOPER_KAPPA = 56;          /* m/(Ω·mm²) bij 20 °C */
var ZEKERING_MARGE = 1.25;
var OMVORMER_RENDEMENT = 0.90;

/* Conservatief stroomdraagvermogen voor gebundelde bekabeling in een bus. */
var KABEL_MATEN = [
  { mm2: 0.75, ampacity: 9,   awg: "18 AWG" },
  { mm2: 1.0,  ampacity: 13,  awg: "17 AWG" },
  { mm2: 1.5,  ampacity: 16,  awg: "16 AWG" },
  { mm2: 2.5,  ampacity: 25,  awg: "14 AWG" },
  { mm2: 4,    ampacity: 32,  awg: "12 AWG" },
  { mm2: 6,    ampacity: 41,  awg: "10 AWG" },
  { mm2: 10,   ampacity: 57,  awg: "8 AWG" },
  { mm2: 16,   ampacity: 76,  awg: "6 AWG" },
  { mm2: 25,   ampacity: 101, awg: "4 AWG" },
  { mm2: 35,   ampacity: 125, awg: "2 AWG" },
  { mm2: 50,   ampacity: 160, awg: "1/0 AWG" },
  { mm2: 70,   ampacity: 200, awg: "2/0 AWG" },
  { mm2: 95,   ampacity: 240, awg: "3/0 AWG" },
  { mm2: 120,  ampacity: 280, awg: "4/0 AWG" },
];
var ZEKERING_MATEN = [1, 2, 3, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 100, 125, 150, 175, 200, 250, 300, 350];

var KABEL_PRESETS = {
  omvormer:     { label: t("Accu → omvormer 1000 W", "Battery → 1000 W inverter"), voltage: 12, mode: "vermogen", waarde: 1000, lengte: 1.5, drop: 3, omvormer: true },
  paneel:       { label: t("Zonnepaneel → laadregelaar", "Solar panel → charge controller"), voltage: 12, mode: "stroom", waarde: 10, lengte: 4, drop: 3 },
  regelaaraccu: { label: t("Laadregelaar → accu", "Charge controller → battery"), voltage: 12, mode: "stroom", waarde: 20, lengte: 1, drop: 3 },
  dcdc:         { label: t("DC-DC-lader (B2B) 30 A", "DC-DC charger (B2B) 30 A"), voltage: 12, mode: "stroom", waarde: 30, lengte: 3, drop: 3 },
  koelkast:     { label: t("Compressorkoelkast (12 V)", "Compressor fridge (12 V)"), voltage: 12, mode: "stroom", waarde: 6, lengte: 3, drop: 3 },
  verlichting:  { label: t("LED-verlichting", "LED lighting"), voltage: 12, mode: "stroom", waarde: 5, lengte: 4, drop: 3 },
  waterpomp:    { label: t("Waterpomp", "Water pump"), voltage: 12, mode: "stroom", waarde: 8, lengte: 3, drop: 5 },
};

/* ---------- Rekenlogica ---------- */
function bepaalStroom(invoer) {
  if (invoer.mode !== "vermogen") return invoer.waarde;
  return invoer.waarde / (invoer.voltage * (invoer.omvormer ? OMVORMER_RENDEMENT : 1));
}
function doorsnedeVoorSpanningsval(I, L, U, dropPct) { return (2 * L * I) / (KOPER_KAPPA * U * dropPct / 100); }
function spanningsval(I, L, mm2) { return (2 * L * I) / (KOPER_KAPPA * mm2); }
function kiesZekering(I, ampacity) {
  var minimum = I * ZEKERING_MARGE;
  for (var i = 0; i < ZEKERING_MATEN.length; i++) {
    if (ZEKERING_MATEN[i] >= minimum && ZEKERING_MATEN[i] <= ampacity) return ZEKERING_MATEN[i];
  }
  return null;
}

function bouwKabelAdvies(invoer) {
  var I = bepaalStroom(invoer);
  var nodigVd = doorsnedeVoorSpanningsval(I, invoer.lengte, invoer.voltage, invoer.drop);
  var n = KABEL_MATEN.length, vdIndex = n, ampIndex = n;
  for (var i = 0; i < n; i++) { if (KABEL_MATEN[i].mm2 >= nodigVd) { vdIndex = i; break; } }
  for (var j = 0; j < n; j++) { if (KABEL_MATEN[j].ampacity >= I * ZEKERING_MARGE) { ampIndex = j; break; } }
  var teZwaar = vdIndex >= n || ampIndex >= n;
  var index = Math.min(Math.max(vdIndex, ampIndex), n - 1);
  var zekering = kiesZekering(I, KABEL_MATEN[index].ampacity);
  while (zekering === null && index < n - 1) { index++; zekering = kiesZekering(I, KABEL_MATEN[index].ampacity); }
  var kabel = KABEL_MATEN[index];
  var val = spanningsval(I, invoer.lengte, kabel.mm2);
  return {
    stroom: I, benodigdVd: nodigVd, kabel: kabel, zekering: zekering,
    werkelijkeVal: val, werkelijkePct: (val / invoer.voltage) * 100, verliesW: I * val,
    bepalend: vdIndex > ampIndex ? "spanningsval" : (ampIndex > vdIndex ? "stroom" : "beide"),
    teZwaar: teZwaar,
  };
}

function maatTekst(mm2) { return LANG_KABEL() === "en" ? String(mm2) : String(mm2).replace(".", ","); }
function LANG_KABEL() { return typeof LANG === "string" ? LANG : "nl"; }
function dec(n) { return formatGetal(n, n % 1 ? 1 : 0); }

/* ---------- DOM ---------- */
function leesInvoer() {
  var mode = document.querySelector('input[name="mode"]:checked').value;
  return {
    voltage: Number(document.querySelector('input[name="voltage"]:checked').value),
    mode: mode,
    drop: Number(document.querySelector('input[name="drop"]:checked').value),
    lengte: parseGetal(document.getElementById("in-lengte").value),
    waarde: parseGetal(document.getElementById(mode === "vermogen" ? "in-vermogen" : "in-stroom").value),
    omvormer: mode === "vermogen" && document.getElementById("in-omvormer").checked,
  };
}

function resultaatBlok(klasse, label, getal, eenheid, noot) {
  return '<div class="resultaat-blok ' + klasse + '"><p class="resultaat-label">' + label + '</p><p class="resultaat-getal">' + getal +
    ' <span class="resultaat-eenheid">' + eenheid + '</span></p><p class="resultaat-noot">' + noot + "</p></div>";
}
function productItem(naam, spec, zoekterm) {
  return '<li class="product-item"><div class="product-naam">' + naam + '</div><div class="product-spec">' + spec + "</div>" + productLink(zoekterm) + "</li>";
}

var laatsteSamenvatting = "";

function toonResultaat() {
  var inv = leesInvoer();
  var fout = document.getElementById("fout");
  if (inv.waarde === null || inv.waarde <= 0) {
    toonFout(fout, inv.mode === "vermogen" ? t("Vul een vermogen in groter dan 0 watt.", "Enter a power above 0 watts.") : t("Vul een stroom in groter dan 0 ampère.", "Enter a current above 0 amps."));
    return;
  }
  if (inv.lengte === null || inv.lengte <= 0) { toonFout(fout, t("Vul een kabellengte in groter dan 0 meter.", "Enter a cable length above 0 metres.")); return; }
  toonFout(fout, null);

  var a = bouwKabelAdvies(inv);
  var bron = inv.mode === "vermogen" ? formatGetal(inv.waarde) + " W" + (inv.omvormer ? t(" via omvormer", " through an inverter") : "") : dec(inv.waarde) + " A";
  document.getElementById("advies-intro").textContent =
    t("Voor ", "For ") + bron + t(" bij ", " at ") + inv.voltage + " V" + t(" over ", " over ") + dec(inv.lengte) +
    t(" m (enkele richting), met hoogstens ", " m (one way), with at most ") + inv.drop + t("% spanningsval.", "% voltage drop.");

  document.getElementById("spec-rij").innerHTML =
    specChip(t("Stroom", "Current"), dec(a.stroom) + " A") +
    specChip(t("Kabeldikte", "Wire size"), maatTekst(a.kabel.mm2) + " mm²") +
    specChip(t("Zekering", "Fuse"), a.zekering ? formatGetal(a.zekering) + " A" : "—") +
    specChip(t("Spanningsval", "Voltage drop"), formatGetal(a.werkelijkePct, 1) + " %");

  var kabelNoot = a.teZwaar
    ? t("Deze stroom past niet in één kabel tot 120 mm². Verdeel over meerdere kabels of ga naar 24 of 48 volt.", "This current does not fit a single cable up to 120 mm². Split it over several cables or move to 24 or 48 volts.")
    : a.kabel.awg + t("-equivalent. Werkelijke spanningsval ", " equivalent. Actual voltage drop ") + formatGetal(a.werkelijkeVal, 2) + " V (" + formatGetal(a.werkelijkePct, 1) +
      "%), " + t("oftewel ", "or ") + formatGetal(a.verliesW, 1) + t(" W verlies in de kabel. ", " W lost in the cable. ") +
      (a.bepalend === "spanningsval" ? t("De lengte bepaalt hier de dikte: korter leggen scheelt koper.", "Length decides the size here: a shorter run saves copper.")
        : a.bepalend === "stroom" ? t("De stroom bepaalt hier de dikte.", "Current decides the size here.") : t("Stroom én lengte vragen om deze dikte.", "Both current and length call for this size."));
  var zekeringNoot = a.zekering
    ? t("Minstens 1,25 × de stroom (", "At least 1.25 × the current (") + dec(a.stroom * ZEKERING_MARGE) +
      t(" A) en niet hoger dan wat de kabel aankan. Plaats hem binnen ± 15 cm van de pluspool van de accu of bron; voor motoren en compressoren een trage zekering.",
        " A) and no higher than the cable can carry. Fit it within about 15 cm of the battery or source positive; use a slow-blow fuse for motors and compressors.")
    : t("Geen passende standaardzekering gevonden. Controleer je invoer.", "No standard fuse fits. Check your input.");

  document.getElementById("resultaat-grid").innerHTML =
    resultaatBlok(a.teZwaar ? "is-danger" : "is-success", t("Kabeldoorsnede", "Wire cross-section"), maatTekst(a.kabel.mm2), "mm²", kabelNoot) +
    resultaatBlok("is-info", t("Zekering", "Fuse"), a.zekering ? formatGetal(a.zekering) : "—", "A", zekeringNoot);

  var m = "";
  if (!a.teZwaar && a.werkelijkePct > inv.drop) m += '<div class="let-op is-danger">' + t("Zelfs deze kabel blijft net boven je doel. Kies een maat dikker of een kortere route.", "Even this cable stays just above your target. Go one size up or shorten the run.") + "</div>";
  if (a.bepalend === "spanningsval" && a.kabel.mm2 >= 25) m += '<div class="let-op">' + t("Lange, zware kabel: op 24 volt loopt de helft van de stroom, wat de benodigde dikte fors verlaagt.", "Long, heavy run: at 24 volts half the current flows, which cuts the required size a lot.") + "</div>";
  if (inv.voltage === 12 && a.stroom > 100) m += '<div class="let-op">' + t("Hoge stroom op 12 volt: gebruik vertinde accukabel, gecrimpte kabelschoenen en een MEGA- of ANL-zekering in een houder.", "High current at 12 volts: use tinned battery cable, crimped lugs and a MEGA or ANL fuse in a holder.") + "</div>";
  document.getElementById("advies-meldingen").innerHTML = m;

  var dik = a.kabel.mm2 >= 10;
  var kabelTerm = dik ? t("accukabel ", "battery cable ") + maatTekst(a.kabel.mm2) + t(" mm2 vertind", " mm2 tinned") : t("montagekabel ", "automotive wire ") + maatTekst(a.kabel.mm2) + " mm2 12V";
  var zekeringTerm = !a.zekering ? t("zekeringhouder 12V", "fuse holder 12V")
    : a.zekering >= 100 ? t("ANL zekering ", "ANL fuse ") + a.zekering + t("A met houder", "A with holder")
    : a.zekering >= 40 ? t("MEGA zekering ", "MEGA fuse ") + a.zekering + t("A met houder", "A with holder")
    : t("steekzekering houder ", "blade fuse holder ") + a.zekering + "A";
  document.getElementById("product-lijst").innerHTML =
    productItem(maatTekst(a.kabel.mm2) + t(" mm² kabel", " mm² cable") + (dik ? t(" (vertind, rood + zwart)", " (tinned, red + black)") : ""),
      dik ? t("Accukabel: koop plus (rood) én min (zwart)", "Battery cable: buy positive (red) and negative (black)") : t("Soepele montagekabel voor 12V-circuits", "Flexible wire for 12 V circuits"), kabelTerm) +
    (a.zekering ? productItem(a.zekering + t(" A zekering + houder", " A fuse + holder"), a.zekering >= 40 ? t("MEGA/ANL-type voor hoge stroom", "MEGA/ANL type for high current") : t("Steekzekering met inline houder", "Blade fuse with inline holder"), zekeringTerm) : "");

  laatsteSamenvatting = [
    t("CAMPER KABEL- & ZEKERINGADVIES — camperbouwtools.nl", "CAMPER CABLE & FUSE PLAN — camperbouwtools.nl"), "",
    t("Spanning:         ", "Voltage:          ") + inv.voltage + " V",
    t("Stroom:           ", "Current:          ") + dec(a.stroom) + " A" + (inv.mode === "vermogen" ? " (" + formatGetal(inv.waarde) + " W" + (inv.omvormer ? t(", omvormer 90%", ", inverter 90%") : "") + ")" : ""),
    t("Lengte:           ", "Length:           ") + dec(inv.lengte) + t(" m (enkele richting)", " m (one way)"),
    t("Max. spanningsval:", "Max. voltage drop:") + " " + inv.drop + " %", "",
    t("Kabel:            ", "Cable:            ") + maatTekst(a.kabel.mm2) + " mm² (" + a.kabel.awg + ")",
    t("Zekering:         ", "Fuse:             ") + (a.zekering ? a.zekering + " A" : "—"),
    t("Spanningsval:     ", "Voltage drop:     ") + formatGetal(a.werkelijkeVal, 2) + " V (" + formatGetal(a.werkelijkePct, 1) + " %)", "",
    t("Zekering binnen ± 15 cm van de pluspool. Controleer de specificatie van je eigen kabel.", "Fuse within ~15 cm of the positive terminal. Check your own cable's specification."),
  ].join("\n");

  laatsteCircuit = { inv: inv, a: a, label: huidigLabel() };
  var res = document.getElementById("resultaten");
  if (res.hidden) toonResultaten(res);
}

/* ---------- Bouwplan: circuits verzamelen ---------- */
var laatsteCircuit = null;
function huidigLabel() {
  var sel = document.getElementById("preset-select");
  return sel && sel.value && KABEL_PRESETS[sel.value] ? KABEL_PRESETS[sel.value].label : t("Eigen circuit", "Own circuit") + " " + (Object.keys(((typeof bpData === "function" && bpData("kabels")) || {}).circuits || {}).length + 1);
}
function kabelItems(label, a) {
  var dik = a.kabel.mm2 >= 10;
  var items = [{ naam: maatTekst(a.kabel.mm2) + t(" mm² kabel", " mm² cable") + (dik ? t(" (rood + zwart)", " (red + black)") : ""), spec: label,
    zoek: dik ? t("accukabel ", "battery cable ") + maatTekst(a.kabel.mm2) + t(" mm2 vertind", " mm2 tinned") : t("montagekabel ", "automotive wire ") + maatTekst(a.kabel.mm2) + " mm2 12V" }];
  if (a.zekering) items.push({ naam: a.zekering + t(" A zekering + houder", " A fuse + holder"), spec: label,
    zoek: a.zekering >= 100 ? t("ANL zekering ", "ANL fuse ") + a.zekering + "A" : a.zekering >= 40 ? t("MEGA zekering ", "MEGA fuse ") + a.zekering + "A" : t("steekzekering houder ", "blade fuse holder ") + a.zekering + "A" });
  return items;
}
function bewaarCircuits(nieuw) {
  var oud = (typeof bpData === "function" && bpData("kabels")) || {};
  var circuits = Object.assign({}, oud.circuits || {});
  nieuw.forEach(function (c) { circuits[c.label] = { mm2: c.a.kabel.mm2, zekering: c.a.zekering, stroom: Math.round(c.a.stroom * 10) / 10 }; });
  var items = [], kern = [];
  var alle = Object.keys(circuits);
  alle.forEach(function (label) {
    var c = circuits[label];
    kern.push({ label: label, waarde: maatTekst(c.mm2) + " mm² · " + (c.zekering || "–") + " A" });
    items = items.concat(kabelItems(label, { kabel: { mm2: c.mm2 }, zekering: c.zekering }));
  });
  bpZetTool("kabels", { kern: kern, data: { circuits: circuits }, items: items });
  var p = document.getElementById("circuits-bewaard");
  if (p) { p.textContent = alle.length + t(" circuit(s) in je bouwplan: ", " circuit(s) in your build plan: ") + alle.join(", ") + "."; p.hidden = false; }
}
/* Circuits die uit het elektra-advies volgen (lengtes zijn aannames voor een middelgrote bus). */
function elektraPresets(e) {
  var p = {};
  if (e.omvormerVa) p["el-omvormer"] = { label: t("Accu → omvormer ", "Battery → inverter ") + e.omvormerVa + " VA", voltage: 12, mode: "vermogen", waarde: e.omvormerVa, lengte: 1.5, drop: 3, omvormer: true };
  if (e.mppt) p["el-mppt"] = { label: t("MPPT ", "MPPT ") + e.mppt.model + t(" → accu", " → battery"), voltage: 12, mode: "stroom", waarde: e.mppt.A, lengte: 1, drop: 3 };
  if (e.zonWp) p["el-paneel"] = { label: t("Zonnepanelen → MPPT (", "Solar panels → MPPT (") + e.zonWp + " Wp)", voltage: 12, mode: "stroom", waarde: Math.ceil(e.zonWp / 18 * 10) / 10, lengte: 5, drop: 3 };
  if (e.dcdcA) p["el-dcdc"] = { label: t("Startaccu → DC-DC ", "Starter battery → DC-DC ") + e.dcdcA + " A", voltage: 12, mode: "stroom", waarde: Math.ceil(e.dcdcA * 1.15), lengte: 5, drop: 3 };
  return p;
}

function wisselInvoerVeld() {
  var mode = document.querySelector('input[name="mode"]:checked').value;
  document.getElementById("veld-stroom").hidden = mode !== "stroom";
  document.getElementById("veld-vermogen").hidden = mode !== "vermogen";
}
function pasPresetToe(k) {
  var p = KABEL_PRESETS[k];
  document.querySelector('input[name="voltage"][value="' + p.voltage + '"]').checked = true;
  document.querySelector('input[name="mode"][value="' + p.mode + '"]').checked = true;
  document.querySelector('input[name="drop"][value="' + p.drop + '"]').checked = true;
  wisselInvoerVeld();
  document.getElementById(p.mode === "vermogen" ? "in-vermogen" : "in-stroom").value = p.waarde;
  document.getElementById("in-omvormer").checked = !!p.omvormer;
  document.getElementById("in-lengte").value = p.lengte;
}
function beginOpnieuw() {
  document.getElementById("preset-select").value = "";
  document.querySelector('input[name="voltage"][value="12"]').checked = true;
  document.querySelector('input[name="mode"][value="stroom"]').checked = true;
  document.querySelector('input[name="drop"][value="3"]').checked = true;
  ["in-stroom", "in-vermogen", "in-lengte"].forEach(function (id) { document.getElementById(id).value = ""; });
  document.getElementById("in-omvormer").checked = false;
  wisselInvoerVeld();
  toonFout(document.getElementById("fout"), null);
  laatsteSamenvatting = "";
  document.getElementById("resultaten").hidden = true;
  document.querySelector(".tool-inputs").scrollIntoView({ behavior: "smooth", block: "start" });
}

if (typeof document !== "undefined")
document.addEventListener("DOMContentLoaded", function () {
  if (!document.getElementById("in-lengte")) return; /* kabels.js draait ook mee op de elektra-pagina (schema) */
  var presetSelect = document.getElementById("preset-select");
  var e = typeof bpData === "function" ? bpData("elektra") : null;
  if (e) {
    var eigen = elektraPresets(e);
    var groep = document.createElement("optgroup"); groep.label = t("Uit jouw elektra-advies", "From your electrics plan");
    Object.keys(eigen).forEach(function (k) { KABEL_PRESETS[k] = eigen[k]; var o = document.createElement("option"); o.value = k; o.textContent = eigen[k].label; groep.appendChild(o); });
    presetSelect.appendChild(groep);
    bpOverneemKnop(presetSelect.parentNode.insertBefore(document.createElement("div"), presetSelect.nextSibling),
      t("Reken alle circuits uit mijn elektra-advies uit en bewaar ze", "Work out all circuits from my electrics plan and save them"), function () {
        bewaarCircuits(Object.keys(eigen).map(function (k) { return { label: eigen[k].label, a: bouwKabelAdvies(eigen[k]) }; }));
      });
  }
  var algemeen = document.createElement("optgroup"); algemeen.label = t("Voorbeelden", "Examples");
  Object.keys(KABEL_PRESETS).forEach(function (k) {
    if (/^el-/.test(k)) return;
    var o = document.createElement("option"); o.value = k; o.textContent = KABEL_PRESETS[k].label; algemeen.appendChild(o);
  });
  presetSelect.appendChild(algemeen);
  document.getElementById("btn-bewaar-circuit").addEventListener("click", function () { if (laatsteCircuit) bewaarCircuits([laatsteCircuit]); });
  presetSelect.addEventListener("change", function () { if (presetSelect.value) { pasPresetToe(presetSelect.value); toonResultaat(); } });
  document.querySelectorAll('input[name="mode"]').forEach(function (r) { r.addEventListener("change", wisselInvoerVeld); });
  document.getElementById("btn-bereken").addEventListener("click", toonResultaat);
  document.querySelectorAll(".tool-inputs input, .tool-inputs select").forEach(function (el) {
    ["input", "change"].forEach(function (ev) { el.addEventListener(ev, function () { if (!document.getElementById("resultaten").hidden) toonResultaat(); }); });
  });
  document.getElementById("btn-opnieuw").addEventListener("click", beginOpnieuw);
  koppelKopieerKnop("btn-kopieer", "kopieer-status", function () { return laatsteSamenvatting; });
  wisselInvoerVeld();
});

if (typeof module !== "undefined" && module.exports) {
  module.exports = { bouwKabelAdvies: bouwKabelAdvies, bepaalStroom: bepaalStroom, kiesZekering: kiesZekering, spanningsval: spanningsval, KABEL_MATEN: KABEL_MATEN };
}
