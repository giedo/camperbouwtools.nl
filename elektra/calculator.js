/* ============================================================
   Elektra & Accu Adviseur — camperbouwtools.nl
   5-staps wizard: Profiel → Apparaten → Reizen → Budget → Advies.
   Rekenlogica ongewijzigd; advies komt uit products.js (bouwAdvies).
   ============================================================ */

var PRESETS = [
  { naam: "Koelkast (compressor)",  watt: 45,   uren: 24, voltage: 12  },
  { naam: "LED verlichting (set)",  watt: 20,   uren: 4,  voltage: 12  },
  { naam: "Laptop",                 watt: 65,   uren: 3,  voltage: 230 },
  { naam: "Smartphone opladen",     watt: 20,   uren: 2,  voltage: 230 },
  { naam: "Waterpomp",              watt: 60,   uren: 0.5, voltage: 12 },
  { naam: "Verwarmingsventilator",  watt: 25,   uren: 3,  voltage: 12  },
  { naam: "Inductiekookplaat",      watt: 1400, uren: 0.5, voltage: 230 },
  { naam: "Koffiezetapparaat",      watt: 900,  uren: 0.2, voltage: 230 },
  { naam: "Diesel standkachel",     watt: 10,   uren: 6,  voltage: 12  },
  { naam: "TV / monitor",           watt: 40,   uren: 2,  voltage: 230 },
  { naam: "CPAP apparaat",          watt: 30,   uren: 8,  voltage: 230 },
];

var REGIOS = {
  nl:       { naam: "Nederland / België",        zomer: 1.7, winter: 0.8 },
  noord:    { naam: "Duitsland / Noord-Europa",  zomer: 2.0, winter: 1.0 },
  zuid:     { naam: "Zuid-Frankrijk / Spanje",   zomer: 5.5, winter: 2.5 },
  jaarrond: { naam: "Jaar-rond gemiddelde",      zomer: 3.0, winter: 3.0 },
};

/* Profielen vullen stap 2 en 3 vooraf in (apparaten = indexen in PRESETS). */
var PROFIELEN = {
  weekend: {
    naam: "Weekendkampeerder",
    apparaten: [0, 1, 3, 4],
    regio: "nl", accutype: "lithium", buffer: 1, opladenRijden: true,
  },
  nomad: {
    naam: "Digital nomad",
    apparaten: [0, 1, 2, 3, 9, 4],
    regio: "jaarrond", accutype: "lithium", buffer: 2, opladenRijden: true,
  },
  fulltime: {
    naam: "Fulltimer off-grid",
    apparaten: [0, 1, 2, 3, 4, 8, 6],
    regio: "jaarrond", accutype: "lithium", buffer: 2, opladenRijden: true,
  },
  zelf: {
    naam: "Zelf samengesteld",
    apparaten: [0],
    regio: "nl", accutype: "lithium", buffer: 0, opladenRijden: false,
  },
};

/* SVG-iconen voor componenten (statische strings, geen gebruikersinvoer). */
var ICONEN = {
  accu:     '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="vul" x="2" y="7" width="16" height="10" rx="2"/><rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2"/><path class="accent" d="M7 10.5v3M10.5 10.5v3"/></svg>',
  mppt:     '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/><circle class="vul-vol" cx="12" cy="12" r="1.5"/></svg>',
  zon:      '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle class="vul" cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  omvormer: '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="vul" d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8h12z"/><path d="M12 22v-5M9 8V2M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8h12z"/></svg>',
  dcdc:     '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="accent" d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path class="accent" d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/></svg>',
};

/* ---------- Rekenlogica (ongewijzigd) ---------- */

function berekenDagverbruik(apparaten) {
  return apparaten.reduce(function (totaal, app) {
    var wh = app.watt * app.uren;
    if (app.voltage === 230) wh *= 1.10; // omvormerverlies
    return totaal + wh;
  }, 0);
}

function berekenAccu(dagverbruikWh, accuType, bufferDagen) {
  var DOD = { lithium: 0.90, agm: 0.50, loodzuur: 0.40 };
  var dod = DOD[accuType];
  var energieBehoefte = dagverbruikWh * (1 + bufferDagen);
  var capaciteitWh = energieBehoefte / dod;
  var capaciteitAh = capaciteitWh / 12;
  return { wh: Math.ceil(capaciteitWh), ah: Math.ceil(capaciteitAh) };
}

function berekenZonnepanelen(dagverbruikWh, zonuren) {
  var SYSTEEMVERLIES = 0.18;
  var ORIENTATIE = 0.15;
  var effectieveZonuren = zonuren * (1 - ORIENTATIE);
  var benodigdVermogen = dagverbruikWh / (effectieveZonuren * (1 - SYSTEEMVERLIES));
  var stappen = [100, 175, 200, 250, 300, 400];
  var aanbevolen = stappen.find(function (w) { return w >= benodigdVermogen; });
  if (!aanbevolen) aanbevolen = Math.ceil(benodigdVermogen / 50) * 50;
  return { berekend: Math.ceil(benodigdVermogen), aanbevolen: aanbevolen };
}

function berekenOmvormer(apparaten) {
  var apparaten230 = apparaten.filter(function (a) { return a.voltage === 230; });
  if (apparaten230.length === 0) return null;
  var max = Math.max.apply(null, apparaten230.map(function (a) { return a.watt; }));
  var piek = max * 1.25;
  var stappen = [300, 600, 1000, 1500, 2000, 3000];
  var aanbevolen = stappen.find(function (w) { return w >= piek; });
  if (!aanbevolen) aanbevolen = Math.ceil(piek / 500) * 500;
  return { piekvermogen: Math.ceil(piek), aanbevolen: aanbevolen, aantal230: apparaten230.length };
}

/* ---------- Apparaatrijen (UI) ---------- */

var rijTeller = 0;

function maakApparaatRij(preset) {
  rijTeller += 1;
  var groep = "volt-" + rijTeller;
  var rij = document.createElement("div");
  rij.className = "rij rij--elektra";

  var naam = document.createElement("input");
  naam.type = "text";
  naam.className = "rij-naam";
  naam.placeholder = "Apparaat";
  naam.setAttribute("aria-label", "Apparaatnaam");

  var watt = document.createElement("input");
  watt.type = "number";
  watt.className = "rij-watt";
  watt.min = "0";
  watt.step = "1";
  watt.placeholder = "Watt";
  watt.setAttribute("inputmode", "numeric");
  watt.setAttribute("aria-label", "Vermogen in watt");

  var uren = document.createElement("input");
  uren.type = "number";
  uren.className = "rij-uren";
  uren.min = "0";
  uren.step = "0.5";
  uren.placeholder = "Uur/dag";
  uren.setAttribute("inputmode", "decimal");
  uren.setAttribute("aria-label", "Uur per dag");

  var voltage = document.createElement("div");
  voltage.className = "rij-voltage segmented";
  voltage.setAttribute("role", "radiogroup");
  voltage.setAttribute("aria-label", "Voltage");
  [12, 230].forEach(function (v, i) {
    var input = document.createElement("input");
    input.type = "radio";
    input.name = groep;
    input.id = groep + "-" + v;
    input.value = String(v);
    if (i === 0) input.checked = true;
    var label = document.createElement("label");
    label.setAttribute("for", input.id);
    label.textContent = v + "V";
    voltage.appendChild(input);
    voltage.appendChild(label);
  });

  var verwijder = document.createElement("button");
  verwijder.type = "button";
  verwijder.className = "btn-verwijder";
  verwijder.setAttribute("aria-label", "Verwijder apparaat");
  verwijder.textContent = "×";
  verwijder.addEventListener("click", function () { rij.remove(); });

  if (preset) {
    naam.value = preset.naam;
    if (preset.watt != null) watt.value = preset.watt;
    if (preset.uren != null) uren.value = preset.uren;
    if (preset.voltage === 230) {
      voltage.querySelector("#" + groep + "-230").checked = true;
    }
  }

  rij.appendChild(naam);
  rij.appendChild(watt);
  rij.appendChild(uren);
  rij.appendChild(voltage);
  rij.appendChild(verwijder);
  return rij;
}

function leesApparaten() {
  var apparaten = [];
  document.querySelectorAll("#apparaat-lijst .rij").forEach(function (rij) {
    var watt = parseGetal(rij.querySelector(".rij-watt").value);
    var uren = parseGetal(rij.querySelector(".rij-uren").value);
    var voltSel = rij.querySelector(".rij-voltage input:checked");
    var voltage = voltSel ? Number(voltSel.value) : 12;
    var naam = rij.querySelector(".rij-naam").value.trim() || "Apparaat";
    if (watt !== null && watt > 0 && uren !== null && uren >= 0) {
      apparaten.push({ naam: naam, watt: watt, uren: uren, voltage: voltage });
    }
  });
  return apparaten;
}

/* ---------- Profiel-prefill ---------- */

var laatstToegepastProfiel = null;

function gekozenProfiel() {
  var sel = document.querySelector('input[name="profiel"]:checked');
  return sel ? sel.value : null;
}

function pasProfielToe(sleutel) {
  var p = PROFIELEN[sleutel];
  if (!p) return;

  var lijst = document.getElementById("apparaat-lijst");
  lijst.innerHTML = "";
  p.apparaten.forEach(function (i) { lijst.appendChild(maakApparaatRij(PRESETS[i])); });

  document.getElementById("regio-select").value = p.regio;
  document.querySelector('input[name="accutype"][value="' + p.accutype + '"]').checked = true;
  document.querySelector('input[name="buffer"][value="' + p.buffer + '"]').checked = true;
  document.getElementById("opladen-rijden").checked = p.opladenRijden;

  laatstToegepastProfiel = sleutel;
}

/* ---------- Wizard-navigatie ---------- */

var TOTAAL_STAPPEN = 5;
var huidigeStap = 1;

function gaNaarStap(n) {
  huidigeStap = n;

  for (var i = 1; i <= TOTAAL_STAPPEN; i++) {
    document.getElementById("stap-" + i).hidden = (i !== n);
  }

  var items = document.querySelectorAll("#wizard-stappen li");
  items.forEach(function (li, idx) {
    var stap = idx + 1;
    li.classList.toggle("is-done", stap < n);
    li.classList.toggle("is-current", stap === n);
    li.querySelector(".stap-bolletje").disabled = stap >= n;
  });

  var paneel = document.getElementById("stap-" + n);
  document.getElementById("stap-nummer").textContent = n;
  document.getElementById("stap-naam").textContent = paneel.dataset.naam;

  var terug = document.getElementById("btn-terug");
  var verder = document.getElementById("btn-verder");
  terug.hidden = (n === 1);
  verder.hidden = (n === TOTAAL_STAPPEN);
  verder.textContent = (n === 4) ? "Toon mijn advies" : "Volgende →";

  document.querySelector(".wizard-progress").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* Validatie per stap; geeft true terug als je verder mag. */
function valideerStap(n) {
  if (n === 1) {
    var fout = document.getElementById("fout-1");
    if (!gekozenProfiel()) {
      toonFout(fout, "Kies eerst een profiel — of kies 'Ik stel zelf samen' om blanco te beginnen.");
      return false;
    }
    toonFout(fout, null);
    return true;
  }
  if (n === 2) {
    var fout2 = document.getElementById("fout-2");
    if (leesApparaten().length === 0) {
      toonFout(fout2, "Voeg minstens één apparaat toe met een geldig vermogen (watt) en aantal uren per dag.");
      return false;
    }
    toonFout(fout2, null);
    return true;
  }
  return true;
}

function volgendeStap() {
  if (!valideerStap(huidigeStap)) return;

  if (huidigeStap === 1) {
    var profiel = gekozenProfiel();
    if (profiel !== laatstToegepastProfiel) pasProfielToe(profiel);
  }
  if (huidigeStap === 4) {
    toonAdvies();
  }
  gaNaarStap(huidigeStap + 1);
}

/* ---------- Adviesrapport renderen ---------- */

var laatsteSamenvatting = "";

function specChip(label, waarde) {
  return '<div class="spec-chip"><span class="spec-label">' + label +
    '</span><span class="spec-waarde">' + waarde + "</span></div>";
}

function melding(klasse, tekst) {
  return '<div class="resultaat-blok ' + klasse + '" style="margin-bottom:0.75rem;">' +
    '<p class="resultaat-noot" style="margin:0;">' + tekst + "</p></div>";
}

function rendeerTierKaart(niveau, advies) {
  var tier = advies.tiers[niveau];
  var aanbevolen = (advies.aanbevolen === niveau);

  var html = '<div class="tier-kaart' + (aanbevolen ? " is-aanbevolen" : "") + '">';
  if (aanbevolen) html += '<span class="tier-badge">Ons advies</span>';
  html += '<div class="tier-kop">' +
    '<p class="tier-naam">' + tier.naam + "</p>" +
    '<p class="tier-tagline">' + tier.tagline + "</p>" +
    '<p class="tier-prijs">≈ €' + formatGetal(tier.totaal) + "<small>indicatief totaal</small></p>" +
    "</div>";

  html += '<ul class="product-lijst">';
  advies.componenten.forEach(function (c) {
    var item = c.tiers[niveau];
    if (!item || item.naam === "—") return;
    html += '<li class="product-item">' + (ICONEN[c.icoon] || ICONEN.accu) + "<div>" +
      '<div class="product-naam">' + item.naam + "</div>" +
      '<div class="product-spec">' + item.spec + "</div>";
    if (item.prijs > 0) html += '<div class="product-prijs">≈ €' + formatGetal(item.prijs) + "</div>";
    if (item.url) {
      var directProduct = isDirecteProductLink(item.url);
      html += '<a class="product-cta" href="' + item.url + '" rel="nofollow sponsored" target="_blank">' +
        (directProduct ? "Bekijk dit product →" : "Bekijk aanbod →") + "</a>";
    }
    html += "</div></li>";
  });
  html += "</ul></div>";
  return html;
}

function toonAdvies() {
  var apparaten = leesApparaten();
  var regioKey = document.getElementById("regio-select").value;
  var regio = REGIOS[regioKey];
  var accuType = document.querySelector('input[name="accutype"]:checked').value;
  var buffer = Number(document.querySelector('input[name="buffer"]:checked').value);
  var opladen = document.getElementById("opladen-rijden").checked;
  var budget = document.querySelector('input[name="budget"]:checked').value;

  var dagverbruik = berekenDagverbruik(apparaten);
  var accu = berekenAccu(dagverbruik, accuType, buffer);
  var zonZomer = berekenZonnepanelen(dagverbruik, regio.zomer);
  var zonWinter = berekenZonnepanelen(dagverbruik, regio.winter);
  var omvormer = berekenOmvormer(apparaten);

  var advies = bouwAdvies({
    accuAh: accu.ah,
    accuWh: accu.wh,
    zonWp: zonZomer.aanbevolen,
    omvormerW: omvormer ? omvormer.piekvermogen : null,
    opladenRijden: opladen,
    budgetVoorkeur: budget,
  });

  /* Intro */
  var profielNaam = PROFIELEN[laatstToegepastProfiel] ? PROFIELEN[laatstToegepastProfiel].naam : "jouw situatie";
  document.getElementById("advies-intro").textContent =
    "Op basis van " + apparaten.length + " apparaten (" + profielNaam.toLowerCase() +
    ") en reizen in regio " + regio.naam + ". Dit heb je nodig — en dit zou je kunnen kopen.";

  /* Spec-chips */
  document.getElementById("spec-rij").innerHTML =
    specChip("Dagverbruik", formatGetal(dagverbruik) + " Wh") +
    specChip("Accu (min.)", formatGetal(accu.ah) + " Ah") +
    specChip("Zonnepanelen", formatGetal(zonZomer.aanbevolen) + " Wp") +
    specChip("Omvormer", omvormer ? formatGetal(omvormer.aanbevolen) + " W" : "—");

  /* Meldingen */
  var meldingen = "";
  if (dagverbruik > 3000) {
    meldingen += melding("is-danger", "Je dagverbruik is hoog (" + formatGetal(dagverbruik) +
      " Wh). Overweeg efficiëntere apparaten — elk bespaard wattuur scheelt accu én panelen.");
  }
  if (regio.winter < 1.5) {
    meldingen += melding("is-warning", "In regio " + regio.naam + " levert zon in de winter weinig op (je zou dan ± " +
      formatGetal(zonWinter.aanbevolen) + " Wp nodig hebben). We dimensioneren op de zomer; reken in de winter op bijladen via " +
      (opladen ? "je DC-DC lader of walstroom." : "de motor (DC-DC lader) of walstroom."));
  }
  if (omvormer && omvormer.aantal230 > 1) {
    meldingen += melding("is-info", "Gebruik je meerdere zware 230V-apparaten tegelijk, kies dan een maatje grotere omvormer.");
  }
  document.getElementById("advies-meldingen").innerHTML = meldingen;

  /* Tier-kaarten */
  document.getElementById("tier-grid").innerHTML =
    rendeerTierKaart("goed", advies) +
    rendeerTierKaart("beter", advies) +
    rendeerTierKaart("best", advies);

  /* Waarom-uitleg */
  var waarom = document.getElementById("waarom-lijst");
  waarom.innerHTML = "";
  advies.componenten.forEach(function (c) {
    var li = document.createElement("li");
    var sterk = document.createElement("strong");
    sterk.textContent = c.label + ". ";
    li.appendChild(sterk);
    li.appendChild(document.createTextNode(c.waarom));
    waarom.appendChild(li);
  });

  laatsteSamenvatting = bouwSamenvatting(apparaten, dagverbruik, accu, accuType, zonZomer, zonWinter, regio, omvormer, buffer, advies);
}

/* ---------- Samenvatting (klembord) ---------- */

function bouwSamenvatting(apparaten, dagverbruik, accu, accuType, zonZomer, zonWinter, regio, omvormer, buffer, advies) {
  var r = [];
  r.push("CAMPER-ELEKTRA ADVIES — camperbouwtools.nl");
  r.push("===========================================");
  r.push("");
  r.push("Apparaten:");
  apparaten.forEach(function (a) {
    r.push("  - " + a.naam + ": " + a.watt + "W x " + a.uren + "u (" + a.voltage + "V)");
  });
  r.push("");
  r.push("Dagverbruik:   " + formatGetal(dagverbruik) + " Wh/dag");
  r.push("Accu:          minimaal " + formatGetal(accu.ah) + " Ah (12V) — " + accuType +
    (buffer > 0 ? " incl. " + buffer + " bufferdag(en)" : ""));
  if (regio.zomer === regio.winter) {
    r.push("Zonnepanelen:  " + formatGetal(zonZomer.aanbevolen) + " Wp (" + regio.naam + ")");
  } else {
    r.push("Zonnepanelen:  zomer " + formatGetal(zonZomer.aanbevolen) + " Wp / winter " +
      formatGetal(zonWinter.aanbevolen) + " Wp (" + regio.naam + ")");
  }
  r.push("Omvormer:      " + (omvormer ? formatGetal(omvormer.aanbevolen) + " W" : "niet nodig"));
  r.push("");

  var tier = advies.tiers[advies.aanbevolen];
  r.push("AANBEVOLEN PAKKET: " + tier.naam.toUpperCase() + " — ca. €" + formatGetal(tier.totaal) + " (indicatief)");
  advies.componenten.forEach(function (c) {
    var item = c.tiers[advies.aanbevolen];
    if (!item || item.naam === "—") return;
    r.push("  - " + c.label + ": " + item.naam + (item.prijs > 0 ? " (≈ €" + formatGetal(item.prijs) + ")" : ""));
  });
  r.push("");
  r.push("Prijzen indicatief (prijspeil 2026) — controleer altijd je eigen specificaties.");
  return r.join("\n");
}

/* ---------- Reset ---------- */

function beginOpnieuw() {
  document.querySelectorAll('input[name="profiel"]').forEach(function (i) { i.checked = false; });
  document.getElementById("apparaat-lijst").innerHTML = "";
  document.getElementById("regio-select").value = "nl";
  document.getElementById("accu-lithium").checked = true;
  document.getElementById("buffer-0").checked = true;
  document.getElementById("opladen-rijden").checked = false;
  document.querySelector('input[name="budget"][value="balans"]').checked = true;
  toonFout(document.getElementById("fout-1"), null);
  toonFout(document.getElementById("fout-2"), null);
  laatstToegepastProfiel = null;
  laatsteSamenvatting = "";
  gaNaarStap(1);
}

/* ---------- Init ---------- */

document.addEventListener("DOMContentLoaded", function () {
  var lijst = document.getElementById("apparaat-lijst");

  // Vul preset-dropdown
  var presetSelect = document.getElementById("preset-select");
  PRESETS.forEach(function (p, i) {
    var opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = p.naam + " — " + p.watt + "W";
    presetSelect.appendChild(opt);
  });
  presetSelect.addEventListener("change", function () {
    if (presetSelect.value === "") return;
    lijst.appendChild(maakApparaatRij(PRESETS[Number(presetSelect.value)]));
    presetSelect.value = "";
  });

  // Eigen apparaat
  document.getElementById("btn-eigen-apparaat").addEventListener("click", function () {
    lijst.appendChild(maakApparaatRij(null));
  });

  // Wizard-navigatie
  document.getElementById("btn-verder").addEventListener("click", volgendeStap);
  document.getElementById("btn-terug").addEventListener("click", function () {
    if (huidigeStap > 1) gaNaarStap(huidigeStap - 1);
  });

  // Stepper-bolletjes: terugspringen naar een afgeronde stap
  document.querySelectorAll("#wizard-stappen .stap-bolletje").forEach(function (knop) {
    knop.addEventListener("click", function () {
      var doel = Number(knop.dataset.stap);
      if (doel < huidigeStap) gaNaarStap(doel);
    });
  });

  // Opnieuw beginnen
  document.getElementById("btn-opnieuw").addEventListener("click", beginOpnieuw);

  // Kopieer samenvatting
  document.getElementById("btn-kopieer").addEventListener("click", function () {
    kopieerNaarKlembord(laatsteSamenvatting, function (ok) {
      var status = document.getElementById("kopieer-status");
      status.textContent = ok ? "Gekopieerd ✓" : "Kopiëren mislukt";
      status.hidden = false;
      setTimeout(function () { status.hidden = true; }, 2500);
    });
  });

  gaNaarStap(1);
});
