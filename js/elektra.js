/* ============================================================
   Elektra & Accu Adviseur — 5 stappen:
   Profiel → Apparaten → Reizen & laden → Budget → Advies.
   ------------------------------------------------------------
   Review nov 2026:
   - Zonuren waren 2,5× te laag (NL zomer 1,7 → 4,2). Nu: piek-
     zonuren op een vlak paneel, halfjaargemiddelden uit KNMI/PVGIS.
   - Koelkast stond op 45 W × 24 u (1080 Wh); een compressor-
     koelkast draait ± 40% van de tijd → 45 W × 9 u ≈ 400 Wh.
   - Accu-Ah rekent met de nominale spanning per type (LiFePO4 12,8 V).
   ============================================================ */
if (typeof t !== "function") { var t = function (nl) { return nl; }; }

var PRESETS = [
  { naam: t("Koelkast (compressor, ± 40% looptijd)", "Fridge (compressor, ~40% duty)"), watt: 45, uren: 9, voltage: 12 },
  { naam: t("LED-verlichting (set)", "LED lighting (set)"), watt: 20, uren: 4, voltage: 12 },
  { naam: "Laptop", watt: 65, uren: 3, voltage: 230 },
  { naam: t("Telefoon opladen", "Phone charging"), watt: 20, uren: 2, voltage: 230 },
  { naam: t("Waterpomp", "Water pump"), watt: 60, uren: 0.5, voltage: 12 },
  { naam: t("Dakventilator", "Roof fan"), watt: 25, uren: 3, voltage: 12 },
  { naam: t("Inductiekookplaat", "Induction hob"), watt: 1400, uren: 0.5, voltage: 230 },
  { naam: t("Koffiezetapparaat", "Coffee maker"), watt: 900, uren: 0.2, voltage: 230 },
  { naam: t("Diesel-standkachel (gemiddeld)", "Diesel heater (average)"), watt: 15, uren: 6, voltage: 12 },
  { naam: t("Tv / monitor", "TV / monitor"), watt: 40, uren: 2, voltage: 230 },
  { naam: t("CPAP-apparaat", "CPAP machine"), watt: 30, uren: 8, voltage: 230 },
  { naam: t("4G/5G-router", "4G/5G router"), watt: 10, uren: 8, voltage: 12 },
];

/* Piekzonuren (kWh/m² per dag op een plat dak) per bestemming, uit PVGIS-SARAH3
   2015–2020 (assets/kaart/zonuren.json → js/zonuren-data.js). Dezelfde data als de kaart. */
var ZON_DATA = (typeof ZONUREN !== "undefined") ? ZONUREN
  : (typeof require === "function" ? require("../assets/kaart/zonuren.json").bestemmingen : []);
var REGIOS = {};
ZON_DATA.forEach(function (b) {
  var jaar = b.maand ? b.maand.reduce(function (s, v) { return s + v; }, 0) / 12 : (b.zomer + b.winter) / 2;
  REGIOS[b.id] = { naam: t(b.nl, b.en), zomer: b.zomer, winter: b.winter, jaarrond: Math.round(jaar * 100) / 100 };
});

var PROFIELEN = {
  weekend:  { naam: t("Weekendkampeerder", "Weekend camper"), apparaten: [0, 1, 3, 4], regio: "utrecht", seizoen: "zomer", accutype: "lithium", buffer: 1, opladenRijden: true },
  nomad:    { naam: t("Digital nomad", "Digital nomad"), apparaten: [0, 1, 2, 3, 9, 11, 4], regio: "utrecht", seizoen: "jaarrond", accutype: "lithium", buffer: 1, opladenRijden: true },
  fulltime: { naam: t("Fulltimer off-grid", "Full-time off-grid"), apparaten: [0, 1, 2, 3, 4, 8, 6], regio: "utrecht", seizoen: "jaarrond", accutype: "lithium", buffer: 2, opladenRijden: true },
  zelf:     { naam: t("Zelf samengesteld", "Custom"), apparaten: [0], regio: "utrecht", seizoen: "zomer", accutype: "lithium", buffer: 0, opladenRijden: false },
};

var OMVORMER_VERLIES = 1.10;              /* 230 V via omvormer: ± 10% verlies */
var DOD = { lithium: 0.90, agm: 0.50, loodzuur: 0.50 };
var NOMINAAL_V = { lithium: 12.8, agm: 12, loodzuur: 12 };
var PERFORMANCE_RATIO = 0.85 * 0.82;      /* vuil/schaduw/temperatuur × regelaar/kabels ≈ 0,70 */

/* ---------- Rekenlogica ---------- */
function berekenDagverbruik(apparaten) {
  return apparaten.reduce(function (s, a) { return s + a.watt * a.uren * (a.voltage === 230 ? OMVORMER_VERLIES : 1); }, 0);
}
function berekenAccu(dagWh, type, bufferDagen) {
  var wh = (dagWh * (1 + bufferDagen)) / DOD[type];
  return { wh: Math.ceil(wh), ah: Math.ceil(wh / NOMINAAL_V[type]) };
}
function berekenZonnepanelen(dagWh, zonuren) {
  var nodig = dagWh / (zonuren * PERFORMANCE_RATIO);
  var stappen = [100, 175, 200, 250, 300, 400];
  var aanbevolen = stappen.find(function (w) { return w >= nodig; }) || Math.ceil(nodig / 50) * 50;
  return { berekend: Math.ceil(nodig), aanbevolen: aanbevolen };
}
function berekenOmvormer(apparaten) {
  var a230 = apparaten.filter(function (a) { return a.voltage === 230; });
  if (!a230.length) return null;
  var piek = Math.max.apply(null, a230.map(function (a) { return a.watt; })) * 1.25;
  var stappen = [300, 600, 1000, 1500, 2000, 3000];
  return { piekvermogen: Math.ceil(piek), aanbevolen: stappen.find(function (w) { return w >= piek; }) || Math.ceil(piek / 500) * 500, aantal230: a230.length };
}
function profielKwh(sleutel) {
  return berekenDagverbruik(PROFIELEN[sleutel].apparaten.map(function (i) { return PRESETS[i]; })) / 1000;
}

/* ---------- Apparaatrijen ---------- */
var rijTeller = 0;
function maakApparaatRij(preset) {
  rijTeller += 1;
  var groep = "volt-" + rijTeller;
  var rij = document.createElement("div");
  rij.className = "rij rij--elektra";
  rij.innerHTML =
    '<input type="text" class="rij-naam" placeholder="' + t("Apparaat", "Appliance") + '" aria-label="' + t("Apparaatnaam", "Appliance name") + '">' +
    '<input type="number" class="rij-watt" min="0" step="1" inputmode="numeric" placeholder="W" aria-label="' + t("Vermogen in watt", "Power in watts") + '">' +
    '<input type="number" class="rij-uren" min="0" step="0.5" inputmode="decimal" placeholder="' + t("uur", "hrs") + '" aria-label="' + t("Uren per dag", "Hours per day") + '">' +
    '<div class="rij-voltage segmented" role="radiogroup" aria-label="' + t("Spanning", "Voltage") + '">' +
      '<input type="radio" name="' + groep + '" id="' + groep + '-12" value="12" checked><label for="' + groep + '-12">12 V</label>' +
      '<input type="radio" name="' + groep + '" id="' + groep + '-230" value="230"><label for="' + groep + '-230">230 V</label>' +
    "</div>" +
    '<button type="button" class="btn-verwijder" aria-label="' + t("Verwijder apparaat", "Remove appliance") + '"><svg class="kruis" aria-hidden="true" focusable="false"><use href="#kruis"/></svg></button>';
  rij.querySelector(".btn-verwijder").addEventListener("click", function () { rij.remove(); });
  if (preset) {
    rij.querySelector(".rij-naam").value = preset.naam;
    rij.querySelector(".rij-watt").value = preset.watt;
    rij.querySelector(".rij-uren").value = preset.uren;
    if (preset.voltage === 230) rij.querySelector("#" + groep + "-230").checked = true;
  }
  return rij;
}
function leesApparaten() {
  var lijst = [];
  document.querySelectorAll("#apparaat-lijst .rij").forEach(function (rij) {
    var watt = parseGetal(rij.querySelector(".rij-watt").value);
    var uren = parseGetal(rij.querySelector(".rij-uren").value);
    var v = rij.querySelector(".rij-voltage input:checked");
    if (watt !== null && watt > 0 && uren !== null && uren >= 0) {
      lijst.push({ naam: rij.querySelector(".rij-naam").value.trim() || t("Apparaat", "Appliance"), watt: watt, uren: uren, voltage: v ? Number(v.value) : 12 });
    }
  });
  return lijst;
}

/* ---------- Bestemming en seizoen (ook vanaf de kaart op de homepage) ---------- */
var URL_KEUZE = (function () {
  if (typeof location === "undefined") return {};
  var q = new URLSearchParams(location.search);
  var regio = q.get("bestemming"), seizoen = q.get("seizoen");
  return { regio: REGIOS[regio] ? regio : null, seizoen: (seizoen === "winter" || seizoen === "zomer") ? seizoen : null };
})();
function zetSeizoen(s) { var el = document.querySelector('input[name="seizoen"][value="' + s + '"]'); if (el) el.checked = true; }
function gekozenSeizoen() { var el = document.querySelector('input[name="seizoen"]:checked'); return el ? el.value : "zomer"; }
var SEIZOEN_NAAM = { zomer: t("april–september", "April–September"), jaarrond: t("jaarrond", "year-round"), winter: t("oktober–maart", "October–March") };

/* ---------- Profiel ---------- */
var laatstToegepastProfiel = null;
function gekozenProfiel() { var s = document.querySelector('input[name="profiel"]:checked'); return s ? s.value : null; }
function pasProfielToe(sleutel) {
  var p = PROFIELEN[sleutel];
  var lijst = document.getElementById("apparaat-lijst");
  lijst.innerHTML = "";
  p.apparaten.forEach(function (i) { lijst.appendChild(maakApparaatRij(PRESETS[i])); });
  document.getElementById("regio-select").value = URL_KEUZE.regio || p.regio;
  zetSeizoen(URL_KEUZE.seizoen || p.seizoen);
  document.querySelector('input[name="accutype"][value="' + p.accutype + '"]').checked = true;
  document.querySelector('input[name="buffer"][value="' + p.buffer + '"]').checked = true;
  document.getElementById("opladen-rijden").checked = p.opladenRijden;
  laatstToegepastProfiel = sleutel;
}

/* ---------- Advies ---------- */
var laatsteSamenvatting = "";

function toonAdvies() {
  var apparaten = leesApparaten();
  var regio = REGIOS[document.getElementById("regio-select").value];
  var accuType = document.querySelector('input[name="accutype"]:checked').value;
  var buffer = Number(document.querySelector('input[name="buffer"]:checked').value);
  var opladen = document.getElementById("opladen-rijden").checked;
  var budget = document.querySelector('input[name="budget"]:checked').value;

  var dag = berekenDagverbruik(apparaten);
  var accu = berekenAccu(dag, accuType, buffer);
  var seizoen = gekozenSeizoen();
  var zonZomer = berekenZonnepanelen(dag, regio[seizoen]);
  var zonWinter = berekenZonnepanelen(dag, regio.winter);
  var omvormer = berekenOmvormer(apparaten);
  /* Productadvies gaat altijd uit van LiFePO4. */
  var accuLi = berekenAccu(dag, "lithium", buffer);

  var advies = bouwAdvies({
    accuAh: accuLi.ah, accuWh: accuLi.wh * DOD.lithium, zonWp: zonZomer.aanbevolen,
    omvormerW: omvormer ? omvormer.piekvermogen : null, opladenRijden: opladen, budgetVoorkeur: budget,
  });

  var profielNaam = PROFIELEN[laatstToegepastProfiel] ? PROFIELEN[laatstToegepastProfiel].naam.toLowerCase() : t("jouw situatie", "your setup");
  document.getElementById("advies-intro").textContent =
    t("Op basis van ", "Based on ") + apparaten.length + t(" apparaten (", " appliances (") + profielNaam + t(") en reizen in ", ") and travelling in ") +
    regio.naam + t(". Dit heb je nodig, en dit zou je kunnen kopen.", ". This is what you need, and what you could buy.");

  document.getElementById("spec-rij").innerHTML =
    specChip(t("Dagverbruik", "Daily use"), formatGetal(dag) + " Wh") +
    specChip(t("Accu (min.)", "Battery (min.)"), formatGetal(accu.ah) + " Ah") +
    specChip(t("Zonnepanelen", "Solar"), formatGetal(zonZomer.aanbevolen) + " Wp") +
    specChip(t("Omvormer", "Inverter"), omvormer ? formatGetal(omvormer.aanbevolen) + " W" : "—");

  var m = "";
  if (dag > 3000) {
    m += melding("is-danger", t("Je dagverbruik is hoog (", "Your daily use is high (") + formatGetal(dag) +
      t(" Wh). Elk bespaard wattuur scheelt accu én panelen: kijk eerst naar koken op stroom en verwarming.", " Wh). Every watt-hour saved shrinks both battery and solar: look at electric cooking and heating first."));
  }
  if (zonZomer.aanbevolen > 600) {
    m += melding("is-warning", t("Meer dan ± 600 Wp past zelden op het dak van een bus. Laad bij met een DC-DC-lader of walstroom, of verlaag je verbruik.",
      "More than about 600 Wp rarely fits on a van roof. Top up with a DC-DC charger or shore power, or reduce your use."));
  }
  if (seizoen !== "winter" && regio.winter < 1.5) {
    m += melding("is-warning", t("In ", "In ") + regio.naam + t(" levert zon tussen oktober en maart weinig op (", " the sun gives little between October and March (") + formatGetal(regio.winter, 1) +
      t(" zonuur per dag): je zou dan ± ", " sun hours a day): you would need about ") +
      formatGetal(zonWinter.aanbevolen) + t(" Wp nodig hebben. Ik dimensioneer op ", " Wp. I size for ") + SEIZOEN_NAAM[seizoen] + t("; reken in de winter op bijladen via ", "; in winter, plan to top up with ") +
      (opladen ? t("je DC-DC-lader of walstroom.", "your DC-DC charger or shore power.") : t("de motor (DC-DC-lader) of walstroom.", "the engine (DC-DC charger) or shore power.")));
  }
  if (omvormer) {
    m += melding("is-info", t("Laat je de omvormer de hele dag aanstaan, reken dan op 150 tot 250 Wh extra per dag voor zijn eigen verbruik. Zet hem uit als je hem niet gebruikt.",
      "If you leave the inverter on all day, add 150 to 250 Wh per day for its own consumption. Switch it off when not in use.") +
      (omvormer.aantal230 > 1 ? t(" Gebruik je zware 230V-apparaten tegelijk, kies dan een maat groter.", " If you run heavy 230 V appliances at the same time, go one size up.") : ""));
  }
  if (accuType !== "lithium") {
    m += melding("is-info", t("Met ", "With ") + accuType.toUpperCase() + t(" heb je ", " you need ") + formatGetal(accu.ah) +
      t(" Ah nodig (maar 50% bruikbaar). De pakketten hieronder gaan uit van LiFePO4: ", " Ah (only 50% usable). The kits below assume LiFePO4: ") + formatGetal(accuLi.ah) +
      t(" Ah, ruim de helft lichter.", " Ah, less than half the weight."));
  }
  document.getElementById("advies-meldingen").innerHTML = m;
  document.getElementById("tier-grid").innerHTML = rendeerPakketten(advies);
  vulWaaromLijst(document.getElementById("waarom-lijst"), advies.componenten);

  /* Bouwplan: uitkomst en gekozen pakket bewaren; schema tekenen. */
  var dcA = opladen ? kiesDcdc(advies.pakketAh).A : null;
  var mpptKeuze = kiesMppt(zonZomer.aanbevolen);
  var schemaData = { accuAh: advies.pakketAh, zonWp: advies.panelen.totaalWp, panelen: advies.panelen, mppt: mpptKeuze,
    omvormerVa: omvormer ? kiesOmvormer(omvormer.piekvermogen).va : null, dcdcA: dcA };
  if (typeof tekenElektraSchema === "function") tekenElektraSchema(document.getElementById("schema"), schemaData);
  if (typeof bpKoppelPakketten === "function") {
    bpKoppelPakketten("elektra", advies, {
      kern: [{ label: t("Dagverbruik", "Daily use"), waarde: formatGetal(dag) + " Wh" }, { label: t("Accu", "Battery"), waarde: advies.pakketAh + " Ah" },
             { label: t("Zon", "Solar"), waarde: advies.panelen.totaalWp + " Wp" }].concat(omvormer ? [{ label: t("Omvormer", "Inverter"), waarde: schemaData.omvormerVa + " VA" }] : []),
      data: Object.assign({ dagWh: dag, regio: regio.naam }, schemaData),
      kgVan: function (c) {
        return { accu: Math.round(2 + advies.pakketAh * 0.1), panelen: Math.round(advies.panelen.totaalWp * 0.055), mppt: 1.3,
                 omvormer: schemaData.omvormerVa ? Math.max(2, Math.round(schemaData.omvormerVa / 250)) : 0, dcdc: 1.4, monitor: 0.3 }[c.sleutel] || 0;
      },
    });
  }

  var r = [t("CAMPER-ELEKTRA-ADVIES — camperbouwtools.nl", "CAMPER ELECTRICS PLAN — camperbouwtools.nl"), "", t("Apparaten:", "Appliances:")];
  apparaten.forEach(function (a) { r.push("  - " + a.naam + ": " + a.watt + " W × " + a.uren + t(" u (", " h (") + a.voltage + " V)"); });
  r.push("", t("Dagverbruik:   ", "Daily use:     ") + formatGetal(dag) + " Wh");
  r.push(t("Accu:          minimaal ", "Battery:       at least ") + formatGetal(accu.ah) + " Ah (" + accuType + (buffer ? t(", incl. ", ", incl. ") + buffer + t(" bufferdag(en)", " buffer day(s)") : "") + ")");
  r.push(t("Zonnepanelen:  ", "Solar:         ") + formatGetal(zonZomer.aanbevolen) + " Wp (" + SEIZOEN_NAAM[seizoen] + ", " + formatGetal(regio[seizoen], 1) + t(" zonuur/dag", " sun h/day") + "), " + regio.naam);
  r.push(t("               winter: ", "               winter: ") + formatGetal(zonWinter.aanbevolen) + " Wp");
  r.push(t("Omvormer:      ", "Inverter:      ") + (omvormer ? formatGetal(omvormer.aanbevolen) + " W" : t("niet nodig", "not needed")), "");
  r = r.concat(pakketRegels(advies));
  r.push("", t("Indicatief advies, prijspeil 2026. Controleer altijd de specificaties van je eigen onderdelen.", "Indicative advice, 2026 prices. Always check the specifications of your own parts."));
  laatsteSamenvatting = r.join("\n");
}

/* ---------- Reset & init ---------- */
var wizard;

function beginOpnieuw() {
  document.querySelectorAll('input[name="profiel"]').forEach(function (i) { i.checked = false; });
  document.getElementById("apparaat-lijst").innerHTML = "";
  document.getElementById("regio-select").value = "utrecht";
  zetSeizoen("zomer");
  document.getElementById("accu-lithium").checked = true;
  document.getElementById("buffer-0").checked = true;
  document.getElementById("opladen-rijden").checked = false;
  document.querySelector('input[name="budget"][value="balans"]').checked = true;
  toonFout(document.getElementById("fout-1"), null);
  toonFout(document.getElementById("fout-2"), null);
  laatstToegepastProfiel = null;
  laatsteSamenvatting = "";
  wizard.ga(1);
}

if (typeof document !== "undefined")
document.addEventListener("DOMContentLoaded", function () {
  var lijst = document.getElementById("apparaat-lijst");

  /* Regio's en presets vullen (één bron voor beide talen). */
  var regioSelect = document.getElementById("regio-select");
  Object.keys(REGIOS).forEach(function (k) {
    var o = document.createElement("option");
    o.value = k;
    o.textContent = REGIOS[k].naam + " — " + formatGetal(REGIOS[k].zomer, 1) + " / " + formatGetal(REGIOS[k].winter, 1) + t(" zonuur (zomer / winter)", " sun h (summer / winter)");
    regioSelect.appendChild(o);
  });
  var presetSelect = document.getElementById("preset-select");
  PRESETS.forEach(function (p, i) {
    var o = document.createElement("option");
    o.value = String(i);
    o.textContent = p.naam + " — " + p.watt + " W";
    presetSelect.appendChild(o);
  });
  presetSelect.addEventListener("change", function () {
    if (presetSelect.value === "") return;
    lijst.appendChild(maakApparaatRij(PRESETS[Number(presetSelect.value)]));
    presetSelect.value = "";
  });
  document.getElementById("btn-eigen-apparaat").addEventListener("click", function () {
    var rij = maakApparaatRij(null);
    lijst.appendChild(rij);
    rij.querySelector(".rij-naam").focus();
  });
  /* Apparaten uit eerdere keuzes (koelkast, koken) aanbieden. */
  var uitPlan = typeof bpData === "function" ? ["koelkast", "koken"].map(bpData).filter(function (d) { return d && d.apparaten && d.apparaten.length; }) : [];
  if (uitPlan.length) {
    var namen = uitPlan.reduce(function (a, d) { return a.concat(d.apparaten.map(function (x) { return x.naam; })); }, []);
    bpOverneemKnop(document.getElementById("btn-eigen-apparaat").parentNode, t("Voeg toe uit mijn keuzes: ", "Add from my choices: ") + namen.join(", "), function () {
      uitPlan.forEach(function (d) { d.apparaten.forEach(function (a) { lijst.appendChild(maakApparaatRij(a)); }); });
    });
  }
  document.querySelectorAll("[data-profiel-meta]").forEach(function (el) {
    el.textContent = "± " + formatGetal(profielKwh(el.getAttribute("data-profiel-meta")), 1) + t(" kWh per dag", " kWh per day");
  });

  wizard = maakWizard({
    totaal: 5,
    laatsteKnop: t("Toon mijn advies", "Show my plan"),
    valideer: function (n) {
      if (n === 1 && !gekozenProfiel()) {
        toonFout(document.getElementById("fout-1"), t("Kies eerst een profiel, of kies 'Ik stel zelf samen' om leeg te beginnen.", "Pick a profile first, or choose 'I'll build my own' to start empty."));
        return false;
      }
      if (n === 2 && leesApparaten().length === 0) {
        toonFout(document.getElementById("fout-2"), t("Voeg minstens één apparaat toe met een vermogen (watt) en aantal uren per dag.", "Add at least one appliance with a power (watts) and hours per day."));
        return false;
      }
      toonFout(document.getElementById("fout-" + n), null);
      return true;
    },
    voorStap: function (n) {
      if (n === 1 && gekozenProfiel() !== laatstToegepastProfiel) pasProfielToe(gekozenProfiel());
      if (n === 4) toonAdvies();
    },
  });
  wizard.init();

  document.getElementById("btn-opnieuw").addEventListener("click", beginOpnieuw);
  koppelKopieerKnop("btn-kopieer", "kopieer-status", function () { return laatsteSamenvatting; });
});

if (typeof module !== "undefined" && module.exports) {
  module.exports = { berekenDagverbruik: berekenDagverbruik, berekenAccu: berekenAccu, berekenZonnepanelen: berekenZonnepanelen, berekenOmvormer: berekenOmvormer, profielKwh: profielKwh, REGIOS: REGIOS, PRESETS: PRESETS };
}
