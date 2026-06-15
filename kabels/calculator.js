/* ============================================================
   Kabeldikte & Zekering Calculator — camperbouwtools.nl
   Bepaalt de veilige kabeldoorsnede (mm²) en zekeringwaarde
   voor een 12/24/48V gelijkstroomcircuit, op basis van stroom
   en kabellengte. Rekenlogica is DOM-onafhankelijk zodat het
   los te testen is (Node).

   Twee criteria bepalen de doorsnede:
     1. Spanningsval — mag niet boven de gekozen grens komen.
     2. Stroomdraagvermogen (ampacity) — de ader mag niet
        oververhitten.
   De dikste van beide wint. De zekering beschermt de kabel:
   hij ligt boven de werkstroom en onder het draagvermogen.
   ============================================================ */

/* ---------- Constanten ---------- */

/* Geleidbaarheid koper, EU-conventie: κ ≈ 56 m/(Ω·mm²). */
var KOPER_KAPPA = 56;

/* Gangbare EU-kabelmaten (mm²) met een veilig stroomdraagvermogen (A).
   Conservatief gekozen voor gebundelde camperbekabeling; isolatietype,
   temperatuur en bundeling kunnen dit verlagen — daarom een marge. */
var KABEL_MATEN = [
  { mm2: 0.75, ampacity: 9,   awg: "18 AWG" },
  { mm2: 1.0,  ampacity: 13,  awg: "17 AWG" },
  { mm2: 1.5,  ampacity: 16,  awg: "16 AWG" },
  { mm2: 2.5,  ampacity: 25,  awg: "14 AWG" },
  { mm2: 4,    ampacity: 32,  awg: "12 AWG" },
  { mm2: 6,    ampacity: 41,  awg: "10 AWG" },
  { mm2: 10,   ampacity: 57,  awg: "8 AWG"  },
  { mm2: 16,   ampacity: 76,  awg: "6 AWG"  },
  { mm2: 25,   ampacity: 101, awg: "4 AWG"  },
  { mm2: 35,   ampacity: 125, awg: "2 AWG"  },
  { mm2: 50,   ampacity: 160, awg: "1 AWG"  },
  { mm2: 70,   ampacity: 200, awg: "2/0 AWG" },
  { mm2: 95,   ampacity: 240, awg: "3/0 AWG" },
  { mm2: 120,  ampacity: 280, awg: "4/0 AWG" },
];

/* Gangbare zekeringwaarden (A) — blade/MIDI/MEGA/ANL door elkaar. */
var ZEKERING_MATEN = [1, 2, 3, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 100, 125, 150, 175, 200, 250, 300];

/* Voorbeeldcircuits: vullen het formulier met realistische startwaarden. */
var KABEL_PRESETS = {
  omvormer:     { label: "Accu → omvormer (zwaar)",        voltage: 12, mode: "vermogen", waarde: 1000, lengte: 1.5, drop: 3 },
  paneel:       { label: "Zonnepaneel → laadregelaar",     voltage: 12, mode: "stroom",   waarde: 10,   lengte: 4,   drop: 3 },
  regelaaraccu: { label: "Laadregelaar → accu",            voltage: 12, mode: "stroom",   waarde: 20,   lengte: 1,   drop: 3 },
  dcdc:         { label: "DC-DC (B2B) lader",              voltage: 12, mode: "stroom",   waarde: 30,   lengte: 3,   drop: 3 },
  koelkast:     { label: "Compressorkoelkast (12V)",       voltage: 12, mode: "stroom",   waarde: 6,    lengte: 3,   drop: 3 },
  verlichting:  { label: "LED-verlichting",                voltage: 12, mode: "stroom",   waarde: 5,    lengte: 4,   drop: 3 },
  waterpomp:    { label: "Waterpomp",                      voltage: 12, mode: "stroom",   waarde: 8,    lengte: 3,   drop: 5 },
};
var PRESET_VOLGORDE = ["omvormer", "paneel", "regelaaraccu", "dcdc", "koelkast", "verlichting", "waterpomp"];

/* ---------- Rekenlogica ---------- */

/* Stroom (A) uit invoer; bij vermogen geldt I = P / U. */
function bepaalStroom(invoer) {
  if (invoer.mode === "vermogen") {
    return invoer.waarde / invoer.voltage;
  }
  return invoer.waarde;
}

/* Theoretisch benodigde doorsnede (mm²) om binnen de spanningsval te blijven.
   A = (2 × L × I) / (κ × U_val), waarbij 2×L de heen-en-terugweg is. */
function doorsnedeVoorSpanningsval(stroomA, lengteM, voltage, dropPct) {
  var toegestaneVal = voltage * (dropPct / 100);
  return (2 * lengteM * stroomA) / (KOPER_KAPPA * toegestaneVal);
}

/* Werkelijke spanningsval (V) bij een gekozen doorsnede. */
function spanningsval(stroomA, lengteM, mm2) {
  return (2 * lengteM * stroomA) / (KOPER_KAPPA * mm2);
}

/* Kleinste zekering die de werkstroom doorlaat én onder het draagvermogen blijft. */
function kiesZekering(stroomA, ampacity) {
  for (var i = 0; i < ZEKERING_MATEN.length; i++) {
    if (ZEKERING_MATEN[i] >= stroomA && ZEKERING_MATEN[i] <= ampacity) return ZEKERING_MATEN[i];
  }
  return null;
}

/* Hoofdfunctie: geeft een compleet advies terug.
   invoer = { voltage, mode:'stroom'|'vermogen', waarde, lengte, drop } */
function bouwKabelAdvies(invoer) {
  var stroom = bepaalStroom(invoer);
  var benodigdVd = doorsnedeVoorSpanningsval(stroom, invoer.lengte, invoer.voltage, invoer.drop);

  /* Index van de minimaal benodigde maat op spanningsval alléén. */
  var vdIndex = KABEL_MATEN.length;
  for (var i = 0; i < KABEL_MATEN.length; i++) {
    if (KABEL_MATEN[i].mm2 >= benodigdVd) { vdIndex = i; break; }
  }
  /* Index op stroomdraagvermogen alléén. */
  var ampIndex = KABEL_MATEN.length;
  for (var j = 0; j < KABEL_MATEN.length; j++) {
    if (KABEL_MATEN[j].ampacity >= stroom) { ampIndex = j; break; }
  }

  var teZwaar = (vdIndex >= KABEL_MATEN.length || ampIndex >= KABEL_MATEN.length);
  var index = Math.min(Math.max(vdIndex, ampIndex), KABEL_MATEN.length - 1);

  /* Zekering moet bestaan binnen [stroom, draagvermogen]; zo niet, kabel een maat dikker. */
  var zekering = kiesZekering(stroom, KABEL_MATEN[index].ampacity);
  while (zekering === null && index < KABEL_MATEN.length - 1) {
    index += 1;
    zekering = kiesZekering(stroom, KABEL_MATEN[index].ampacity);
  }

  var kabel = KABEL_MATEN[index];
  var werkelijkeVal = spanningsval(stroom, invoer.lengte, kabel.mm2);
  var werkelijkePct = (werkelijkeVal / invoer.voltage) * 100;
  var verliesW = stroom * werkelijkeVal;

  /* Wat bepaalde de dikte? */
  var bepalend = (vdIndex > ampIndex) ? "spanningsval" : (ampIndex > vdIndex ? "stroom" : "beide");

  return {
    stroom: stroom,
    benodigdVd: benodigdVd,
    kabel: kabel,
    zekering: zekering,
    werkelijkeVal: werkelijkeVal,
    werkelijkePct: werkelijkePct,
    verliesW: verliesW,
    bepalend: bepalend,
    teZwaar: teZwaar,
  };
}

/* ---------- Formattering ---------- */

function maatTekst(mm2) {
  return (Math.round(mm2) === mm2) ? String(mm2) : String(mm2).replace(".", ",");
}

/* ---------- Iconen (statische strings) ---------- */

var ICONEN = {
  kabel: '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="accent" d="M2 8c3 0 3 8 6 8s3-8 6-8"/><path d="M14 8c3 0 4 0 6 .5"/><circle class="vul-vol" cx="20" cy="8.5" r="1.4"/><path d="M2 16c2 0 4 0 6-.4"/></svg>',
  zekering: '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="vul" x="4" y="9" width="16" height="6" rx="3"/><rect x="4" y="9" width="16" height="6" rx="3"/><path class="accent" d="M8 12h8"/><path d="M2 12h2M20 12h2"/></svg>',
};

/* ---------- DOM-helpers ---------- */

function leesInvoer() {
  var voltage = Number(document.querySelector('input[name="voltage"]:checked').value);
  var mode = document.querySelector('input[name="mode"]:checked').value;
  var drop = Number(document.querySelector('input[name="drop"]:checked').value);
  var lengte = parseGetal(document.getElementById("in-lengte").value);
  var waarde = mode === "vermogen"
    ? parseGetal(document.getElementById("in-vermogen").value)
    : parseGetal(document.getElementById("in-stroom").value);
  return { voltage: voltage, mode: mode, drop: drop, lengte: lengte, waarde: waarde };
}

function specChip(label, waarde) {
  return '<div class="spec-chip"><span class="spec-label">' + label +
    '</span><span class="spec-waarde">' + waarde + "</span></div>";
}

function resultaatBlok(klasse, label, getal, eenheid, noot) {
  return '<div class="resultaat-blok ' + klasse + '">' +
    '<p class="resultaat-label">' + label + "</p>" +
    '<p class="resultaat-getal">' + getal + ' <span class="resultaat-eenheid">' + eenheid + "</span></p>" +
    '<p class="resultaat-noot">' + noot + "</p></div>";
}

function letOp(klasse, tekst) {
  return '<div class="let-op ' + klasse + '">' + tekst + "</div>";
}

/* CTA voor een product (zoeklink via shared.js). */
function productItem(icoon, naam, spec, zoekterm) {
  var url = (typeof winkelLink === "function")
    ? winkelLink(zoekterm)
    : "https://www.bol.com/nl/nl/s/?searchtext=" + encodeURIComponent(zoekterm);
  return '<li class="product-item">' + (ICONEN[icoon] || ICONEN.kabel) + "<div>" +
    '<div class="product-naam">' + naam + "</div>" +
    '<div class="product-spec">' + spec + "</div>" +
    '<a class="product-cta" href="' + url + '" rel="nofollow sponsored" target="_blank">Bekijk aanbod →</a>' +
    "</div></li>";
}

/* ---------- Rendering ---------- */

var laatsteSamenvatting = "";

function toonResultaat() {
  var invoer = leesInvoer();
  var fout = document.getElementById("fout");

  if (invoer.waarde === null || invoer.waarde <= 0) {
    toonFout(fout, invoer.mode === "vermogen"
      ? "Vul een vermogen in groter dan 0 watt."
      : "Vul een stroom in groter dan 0 ampère.");
    return;
  }
  if (invoer.lengte === null || invoer.lengte <= 0) {
    toonFout(fout, "Vul een kabellengte in groter dan 0 meter.");
    return;
  }
  toonFout(fout, null);

  var a = bouwKabelAdvies(invoer);

  /* Intro */
  var bron = invoer.mode === "vermogen"
    ? formatGetal(invoer.waarde) + " W bij " + invoer.voltage + " V"
    : formatGetal(invoer.waarde, invoer.waarde % 1 ? 1 : 0) + " A bij " + invoer.voltage + " V";
  document.getElementById("advies-intro").textContent =
    "Voor " + bron + " over " + formatGetal(invoer.lengte, invoer.lengte % 1 ? 1 : 0) +
    " m (enkele richting), met maximaal " + invoer.drop + "% spanningsval.";

  /* Spec-chips */
  document.getElementById("spec-rij").innerHTML =
    specChip("Stroom", formatGetal(a.stroom, a.stroom % 1 ? 1 : 0) + " A") +
    specChip("Kabeldikte", maatTekst(a.kabel.mm2) + " mm²") +
    specChip("Zekering", a.zekering ? formatGetal(a.zekering) + " A" : "—") +
    specChip("Spanningsval", formatGetal(a.werkelijkePct, 1) + " %");

  /* Resultaatblokken */
  var kabelKlasse = a.teZwaar ? "is-danger" : "is-success";
  var kabelNoot = a.teZwaar
    ? "Deze stroom valt buiten het bereik van losse kabels tot 120 mm². Gebruik meerdere kabels parallel of raadpleeg een specialist."
    : a.kabel.awg + "-equivalent. Werkelijke spanningsval: " + formatGetal(a.werkelijkeVal, 2) +
      " V (" + formatGetal(a.werkelijkePct, 1) + "%), oftewel " + formatGetal(a.verliesW, 1) +
      " W verlies in de kabel. " +
      (a.bepalend === "spanningsval"
        ? "De lengte bepaalt hier de dikte: korter leggen scheelt koper."
        : a.bepalend === "stroom"
          ? "De stroom bepaalt hier de dikte."
          : "Stroom én lengte vragen om deze dikte.");

  var zekeringNoot = a.zekering
    ? "Plaats deze zo dicht mogelijk (binnen ~15 cm) bij de pluspool van de accu of bron. Voor continue belasting mag je een maatje ruimer; voor motoren of compressors een traag-smeltend type tegen de aanloopstroom."
    : "Geen passende standaardzekering gevonden — controleer je invoer.";

  document.getElementById("resultaat-grid").innerHTML =
    resultaatBlok(kabelKlasse, "Aanbevolen kabeldoorsnede", maatTekst(a.kabel.mm2), "mm²", kabelNoot) +
    resultaatBlok("is-info", "Aanbevolen zekering", a.zekering ? formatGetal(a.zekering) : "—", "A", zekeringNoot);

  /* Meldingen */
  var meldingen = "";
  if (!a.teZwaar && a.werkelijkePct > invoer.drop) {
    meldingen += letOp("is-danger", "<strong>Let op:</strong> zelfs de gekozen kabel blijft net boven je doel — overweeg een dikkere kabel of een kortere route.");
  }
  if (a.bepalend === "spanningsval" && a.kabel.mm2 >= 25) {
    meldingen += letOp("", "<strong>Lange of zware run:</strong> bij 24 V loopt half zoveel stroom als bij 12 V, wat de benodigde kabeldikte fors verlaagt. Overweeg dat voor lange hoofdkabels.");
  }
  if (invoer.voltage === 12 && a.stroom > 100) {
    meldingen += letOp("", "<strong>Hoge stroom op 12 V:</strong> gebruik vertinde accukabel, stevige kabelschoenen (gecrimpt) en een MEGA/ANL-zekering met houder.");
  }
  document.getElementById("advies-meldingen").innerHTML = meldingen;

  /* Producten */
  var dik = a.kabel.mm2 >= 10;
  var kabelTerm = dik
    ? "accukabel " + maatTekst(a.kabel.mm2) + " mm2 vertind"
    : "montagekabel " + maatTekst(a.kabel.mm2) + " mm2 camper";
  var zekeringTerm;
  if (!a.zekering) {
    zekeringTerm = "zekeringhouder camper 12V";
  } else if (a.zekering >= 100) {
    zekeringTerm = "ANL zekering " + a.zekering + "A met houder";
  } else if (a.zekering >= 40) {
    zekeringTerm = "MEGA zekering " + a.zekering + "A met houder";
  } else {
    zekeringTerm = "steekzekering houder " + a.zekering + "A auto";
  }

  document.getElementById("product-lijst").innerHTML =
    productItem("kabel", maatTekst(a.kabel.mm2) + " mm² kabel" + (dik ? " (vertind, rood + zwart)" : ""),
      dik ? "Accukabel — koop plus (rood) en min (zwart)" : "Soepele montagekabel voor 12V-circuits", kabelTerm) +
    (a.zekering
      ? productItem("zekering", a.zekering + " A zekering + houder",
          a.zekering >= 40 ? "MEGA/ANL-type voor hoge stroom" : "Steekzekering met inline houder", zekeringTerm)
      : "");

  laatsteSamenvatting = bouwSamenvatting(invoer, a);

  var resultaten = document.getElementById("resultaten");
  resultaten.hidden = false;
  resultaten.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- Samenvatting (klembord) ---------- */

function bouwSamenvatting(invoer, a) {
  var r = [];
  r.push("CAMPER KABEL- & ZEKERINGADVIES — camperbouwtools.nl");
  r.push("===================================================");
  r.push("");
  r.push("Systeemspanning:  " + invoer.voltage + " V");
  if (invoer.mode === "vermogen") {
    r.push("Vermogen:         " + formatGetal(invoer.waarde) + " W");
  }
  r.push("Stroom:           " + formatGetal(a.stroom, a.stroom % 1 ? 1 : 0) + " A");
  r.push("Kabellengte:      " + formatGetal(invoer.lengte, invoer.lengte % 1 ? 1 : 0) + " m (enkele richting)");
  r.push("Max spanningsval: " + invoer.drop + " %");
  r.push("");
  r.push("ADVIES:");
  r.push("  - Kabeldoorsnede:  " + maatTekst(a.kabel.mm2) + " mm² (" + a.kabel.awg + ")");
  r.push("  - Zekering:        " + (a.zekering ? a.zekering + " A" : "—"));
  r.push("  - Spanningsval:    " + formatGetal(a.werkelijkeVal, 2) + " V (" + formatGetal(a.werkelijkePct, 1) + "%)");
  r.push("  - Verlies:         " + formatGetal(a.verliesW, 1) + " W");
  r.push("");
  r.push("Plaats de zekering binnen ~15 cm van de pluspool. Controleer altijd de");
  r.push("specificatie van je eigen kabel (isolatie, temperatuur, bundeling).");
  return r.join("\n");
}

/* ---------- Formulier-interactie ---------- */

function wisselInvoerVeld() {
  var mode = document.querySelector('input[name="mode"]:checked').value;
  document.getElementById("veld-stroom").hidden = (mode !== "stroom");
  document.getElementById("veld-vermogen").hidden = (mode !== "vermogen");
}

function pasPresetToe(sleutel) {
  var p = KABEL_PRESETS[sleutel];
  if (!p) return;
  document.querySelector('input[name="voltage"][value="' + p.voltage + '"]').checked = true;
  document.querySelector('input[name="mode"][value="' + p.mode + '"]').checked = true;
  document.querySelector('input[name="drop"][value="' + p.drop + '"]').checked = true;
  wisselInvoerVeld();
  if (p.mode === "vermogen") {
    document.getElementById("in-vermogen").value = p.waarde;
  } else {
    document.getElementById("in-stroom").value = p.waarde;
  }
  document.getElementById("in-lengte").value = p.lengte;
}

function beginOpnieuw() {
  document.getElementById("preset-select").value = "";
  document.querySelector('input[name="voltage"][value="12"]').checked = true;
  document.querySelector('input[name="mode"][value="stroom"]').checked = true;
  document.querySelector('input[name="drop"][value="3"]').checked = true;
  document.getElementById("in-stroom").value = "";
  document.getElementById("in-vermogen").value = "";
  document.getElementById("in-lengte").value = "";
  wisselInvoerVeld();
  toonFout(document.getElementById("fout"), null);
  laatsteSamenvatting = "";
  document.getElementById("resultaten").hidden = true;
  document.querySelector(".tool-inputs").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- Init ---------- */

if (typeof document !== "undefined")
document.addEventListener("DOMContentLoaded", function () {
  /* Preset-dropdown vullen */
  var presetSelect = document.getElementById("preset-select");
  PRESET_VOLGORDE.forEach(function (sleutel) {
    var opt = document.createElement("option");
    opt.value = sleutel;
    opt.textContent = KABEL_PRESETS[sleutel].label;
    presetSelect.appendChild(opt);
  });
  presetSelect.addEventListener("change", function () {
    if (presetSelect.value) pasPresetToe(presetSelect.value);
  });

  /* Stroom/vermogen wisselen */
  document.querySelectorAll('input[name="mode"]').forEach(function (radio) {
    radio.addEventListener("change", wisselInvoerVeld);
  });

  /* Berekenen */
  document.getElementById("btn-bereken").addEventListener("click", toonResultaat);

  /* Live herberekenen zodra er een resultaat staat */
  document.querySelectorAll(".tool-inputs input, .tool-inputs select").forEach(function (el) {
    el.addEventListener("input", function () {
      if (!document.getElementById("resultaten").hidden) toonResultaat();
    });
    el.addEventListener("change", function () {
      if (!document.getElementById("resultaten").hidden) toonResultaat();
    });
  });

  /* Opnieuw + kopieer */
  document.getElementById("btn-opnieuw").addEventListener("click", beginOpnieuw);
  document.getElementById("btn-kopieer").addEventListener("click", function () {
    kopieerNaarKlembord(laatsteSamenvatting, function (ok) {
      var status = document.getElementById("kopieer-status");
      status.textContent = ok ? "Gekopieerd ✓" : "Kopiëren mislukt";
      status.hidden = false;
      setTimeout(function () { status.hidden = true; }, 2500);
    });
  });

  wisselInvoerVeld();
});

/* ---------- Node-export voor tests ---------- */
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    bouwKabelAdvies: bouwKabelAdvies,
    bepaalStroom: bepaalStroom,
    doorsnedeVoorSpanningsval: doorsnedeVoorSpanningsval,
    spanningsval: spanningsval,
    kiesZekering: kiesZekering,
    KABEL_MATEN: KABEL_MATEN,
    ZEKERING_MATEN: ZEKERING_MATEN,
  };
}
