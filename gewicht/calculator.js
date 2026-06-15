/* ============================================================
   Gewicht & Payload Adviseur — camperbouwtools.nl
   4-staps wizard: Voertuig → Opbouw → Reizigers → Uitslag.
   Rekenlogica ongewijzigd; uitslag met gerichte bespaartips.
   ============================================================ */

var VOERTUIGEN = {
  compact: {
    naam: "Compacte bus (L1H1)", mtm: 3000, leeg: 1900,
    bouw: [
      { naam: "Vloer (multiplex 18mm, per m²)", kg: 14, aantal: 4.5 },
      { naam: "Isolatie (PIR, per m²)", kg: 1.5, aantal: 14 },
      { naam: "Wandbekleding (per m²)", kg: 3, aantal: 9 },
      { naam: "Huishoudaccu 100Ah LiFePO4", kg: 13, aantal: 1 },
      { naam: "Zonnepaneel 200Wp", kg: 11, aantal: 1 },
      { naam: "Watertank 40L (gevuld)", kg: 41, aantal: 1 },
      { naam: "Bed + matras (2-pers)", kg: 35, aantal: 1 },
      { naam: "Keukenblok (hout, compact)", kg: 40, aantal: 1 },
    ],
  },
  middel: {
    naam: "Middelgrote bus (L2H2)", mtm: 3500, leeg: 2050,
    bouw: [
      { naam: "Vloer (multiplex 18mm, per m²)", kg: 14, aantal: 6.5 },
      { naam: "Isolatie (PIR, per m²)", kg: 1.5, aantal: 20 },
      { naam: "Wandbekleding (per m²)", kg: 3, aantal: 13 },
      { naam: "Huishoudaccu 200Ah LiFePO4", kg: 24, aantal: 1 },
      { naam: "Omvormer 2000W", kg: 8, aantal: 1 },
      { naam: "Zonnepaneel 200Wp", kg: 11, aantal: 1 },
      { naam: "Watertank 80L (gevuld)", kg: 82, aantal: 1 },
      { naam: "Bed + matras (2-pers)", kg: 35, aantal: 1 },
      { naam: "Keukenblok (hout, compact)", kg: 40, aantal: 1 },
      { naam: "Diesel standkachel", kg: 8, aantal: 1 },
    ],
  },
  groot: {
    naam: "Grote bus (L3H3)", mtm: 3500, leeg: 2350,
    bouw: [
      { naam: "Vloer (multiplex 18mm, per m²)", kg: 14, aantal: 8.5 },
      { naam: "Isolatie (PIR, per m²)", kg: 1.5, aantal: 26 },
      { naam: "Wandbekleding (per m²)", kg: 3, aantal: 17 },
      { naam: "Huishoudaccu 200Ah LiFePO4", kg: 24, aantal: 1 },
      { naam: "Omvormer 2000W", kg: 8, aantal: 1 },
      { naam: "Zonnepaneel 200Wp", kg: 11, aantal: 2 },
      { naam: "Watertank 80L (gevuld)", kg: 82, aantal: 1 },
      { naam: "Bed + matras (2-pers)", kg: 35, aantal: 1 },
      { naam: "Keukenblok (hout, compact)", kg: 40, aantal: 1 },
      { naam: "Diesel standkachel", kg: 8, aantal: 1 },
      { naam: "Dakisolatie + dakluik", kg: 15, aantal: 1 },
    ],
  },
  anders: {
    naam: "Anders / zelf invullen", mtm: null, leeg: null,
    bouw: [{ naam: "Huishoudaccu 100Ah LiFePO4", kg: 13, aantal: 1 }],
  },
};

var GEWICHT_PRESETS = [
  { naam: "Vloer (multiplex 18mm, per m²)", kg: 14 },
  { naam: "Wandbekleding (per m²)",          kg: 3  },
  { naam: "Isolatie (PIR, per m²)",          kg: 1.5 },
  { naam: "Huishoudaccu 100Ah LiFePO4",      kg: 13 },
  { naam: "Huishoudaccu 200Ah LiFePO4",      kg: 24 },
  { naam: "Omvormer 2000W",                  kg: 8  },
  { naam: "Zonnepaneel 200Wp",               kg: 11 },
  { naam: "Zonnepaneel 400Wp",               kg: 21 },
  { naam: "Watertank 40L (gevuld)",          kg: 41 },
  { naam: "Watertank 80L (gevuld)",          kg: 82 },
  { naam: "Bed + matras (2-pers)",           kg: 35 },
  { naam: "Keukenblok (hout, compact)",      kg: 40 },
  { naam: "Diesel standkachel",              kg: 8  },
  { naam: "Dakisolatie + dakluik",           kg: 15 },
];

/* Bespaartips, gematcht op trefwoord in de omschrijving (zwaarste posten). */
var BESPAARTIPS = [
  { zoek: /water/i, tip: "Water is een snelle winst: rijd met een halfvolle tank en vul ter plekke bij — of kies een kleinere tank via de water-tool." },
  { zoek: /vloer|multiplex/i, tip: "Een 12mm populieren-multiplex of composiet vloerplaat scheelt zo'n 30–40% gewicht ten opzichte van 18mm berken." },
  { zoek: /accu/i, tip: "LiFePO4 weegt al de helft van AGM — neem ook niet méér accucapaciteit dan de elektra-tool adviseert." },
  { zoek: /bed|matras|keuken|meubel|kast/i, tip: "Meubels van populieren-multiplex of aluminium frame met dunne panelen schelen tientallen kilo's." },
  { zoek: /zonnepaneel/i, tip: "Flexibele (semi-flex) zonnepanelen wegen 2–3 kg per paneel in plaats van 11+ kg voor glas met frame." },
  { zoek: /isolatie/i, tip: "Isolatie is al licht — hier valt weinig te winnen. Goed bezig." },
];

/* ---------- Rijen (ongewijzigd patroon) ---------- */

function updateSubtotaal(rij) {
  var kg = parseGetal(rij.querySelector(".rij-kg").value);
  var aantal = parseGetal(rij.querySelector(".rij-aantal").value);
  var sub = (kg !== null && aantal !== null) ? kg * aantal : 0;
  rij.querySelector(".rij-subtotaal").textContent = "= " + formatGetal(sub, 1) + " kg";
}

function maakMateriaalRij(preset) {
  var rij = document.createElement("div");
  rij.className = "rij rij--gewicht";

  var naam = document.createElement("input");
  naam.type = "text";
  naam.className = "rij-naam";
  naam.placeholder = "Onderdeel";
  naam.setAttribute("aria-label", "Omschrijving");

  var kg = document.createElement("input");
  kg.type = "number";
  kg.className = "rij-kg";
  kg.min = "0";
  kg.step = "0.1";
  kg.placeholder = "kg";
  kg.setAttribute("inputmode", "decimal");
  kg.setAttribute("aria-label", "Gewicht in kg");

  var aantal = document.createElement("input");
  aantal.type = "number";
  aantal.className = "rij-aantal";
  aantal.min = "0";
  aantal.step = "0.5";
  aantal.value = "1";
  aantal.placeholder = "aantal";
  aantal.setAttribute("inputmode", "decimal");
  aantal.setAttribute("aria-label", "Aantal of m²");

  var subtotaal = document.createElement("span");
  subtotaal.className = "rij-subtotaal";
  subtotaal.textContent = "= 0 kg";

  var verwijder = document.createElement("button");
  verwijder.type = "button";
  verwijder.className = "btn-verwijder";
  verwijder.setAttribute("aria-label", "Verwijder onderdeel");
  verwijder.textContent = "×";
  verwijder.addEventListener("click", function () { rij.remove(); });

  kg.addEventListener("input", function () { updateSubtotaal(rij); });
  aantal.addEventListener("input", function () { updateSubtotaal(rij); });

  if (preset) {
    naam.value = preset.naam;
    kg.value = preset.kg;
    if (preset.aantal != null) aantal.value = preset.aantal;
  }

  rij.appendChild(naam);
  rij.appendChild(kg);
  rij.appendChild(aantal);
  rij.appendChild(subtotaal);
  rij.appendChild(verwijder);
  updateSubtotaal(rij);
  return rij;
}

function leesMaterialen() {
  var posten = [];
  document.querySelectorAll("#materiaal-lijst .rij").forEach(function (rij) {
    var kg = parseGetal(rij.querySelector(".rij-kg").value);
    var aantal = parseGetal(rij.querySelector(".rij-aantal").value);
    var naam = rij.querySelector(".rij-naam").value.trim() || "Onderdeel";
    if (kg !== null && kg > 0 && aantal !== null && aantal > 0) {
      posten.push({ naam: naam, kg: kg * aantal });
    }
  });
  return posten;
}

/* ---------- Voertuig-prefill ---------- */

var laatstToegepastVoertuig = null;

function gekozenVoertuig() {
  var sel = document.querySelector('input[name="voertuig"]:checked');
  return sel ? sel.value : null;
}

/* Bij kaartkeuze: vul direct de kentekenvelden (vóór validatie). */
function vulVoertuigVelden(sleutel) {
  var v = VOERTUIGEN[sleutel];
  if (!v || v.mtm === null) return;
  document.getElementById("mtm").value = v.mtm;
  document.getElementById("leeg").value = v.leeg;
}

/* Bij doorklikken: zet de typische bouwlijst klaar. */
function pasVoertuigToe(sleutel) {
  var v = VOERTUIGEN[sleutel];
  if (!v) return;

  var lijst = document.getElementById("materiaal-lijst");
  lijst.innerHTML = "";
  v.bouw.forEach(function (p) { lijst.appendChild(maakMateriaalRij(p)); });

  laatstToegepastVoertuig = sleutel;
}

/* ---------- Wizard-navigatie ---------- */

var TOTAAL_STAPPEN = 4;
var huidigeStap = 1;

function gaNaarStap(n) {
  huidigeStap = n;

  for (var i = 1; i <= TOTAAL_STAPPEN; i++) {
    document.getElementById("stap-" + i).hidden = (i !== n);
  }

  document.querySelectorAll("#wizard-stappen li").forEach(function (li, idx) {
    var stap = idx + 1;
    li.classList.toggle("is-done", stap < n);
    li.classList.toggle("is-current", stap === n);
    li.querySelector(".stap-bolletje").disabled = stap >= n;
  });

  var paneel = document.getElementById("stap-" + n);
  document.getElementById("stap-nummer").textContent = n;
  document.getElementById("stap-naam").textContent = paneel.dataset.naam;

  document.getElementById("btn-terug").hidden = (n === 1);
  var verder = document.getElementById("btn-verder");
  verder.hidden = (n === TOTAAL_STAPPEN);
  verder.textContent = (n === 3) ? "Toon mijn uitslag" : "Volgende →";

  document.querySelector(".wizard-progress").scrollIntoView({ behavior: "smooth", block: "start" });
}

function valideerStap(n) {
  if (n === 1) {
    var fout1 = document.getElementById("fout-1");
    if (!gekozenVoertuig()) {
      toonFout(fout1, "Kies eerst je busgrootte — of kies 'Anders' en vul de waarden zelf in.");
      return false;
    }
    var mtm = parseGetal(document.getElementById("mtm").value);
    var leeg = parseGetal(document.getElementById("leeg").value);
    if (mtm === null || mtm <= 0 || leeg === null || leeg <= 0) {
      toonFout(fout1, "Vul zowel de maximale massa (MTM) als het eigengewicht van je bus in.");
      return false;
    }
    if (leeg >= mtm) {
      toonFout(fout1, "Het eigengewicht is gelijk aan of hoger dan de MTM — controleer je invoer.");
      return false;
    }
    toonFout(fout1, null);
    return true;
  }
  if (n === 3) {
    var fout3 = document.getElementById("fout-3");
    var pp = parseGetal(document.getElementById("personen-payload").value);
    if (pp === null || pp < 0) {
      toonFout(fout3, "Vul een geldige reservering in kg in voor personen en bagage (0 mag ook).");
      return false;
    }
    toonFout(fout3, null);
    return true;
  }
  return true;
}

function volgendeStap() {
  if (!valideerStap(huidigeStap)) return;

  if (huidigeStap === 1) {
    var voertuig = gekozenVoertuig();
    if (voertuig !== laatstToegepastVoertuig) pasVoertuigToe(voertuig);
  }
  if (huidigeStap === 3) {
    toonUitslag();
  }
  gaNaarStap(huidigeStap + 1);
}

/* ---------- Uitslag ---------- */

var laatsteSamenvatting = "";

function specChip(label, waarde) {
  return '<div class="spec-chip"><span class="spec-label">' + label +
    '</span><span class="spec-waarde">' + waarde + "</span></div>";
}

function melding(klasse, tekst) {
  return '<div class="resultaat-blok ' + klasse + '" style="margin-bottom:0.75rem;">' +
    '<p class="resultaat-noot" style="margin:0;">' + tekst + "</p></div>";
}

function toonUitslag() {
  var mtm = parseGetal(document.getElementById("mtm").value);
  var leeg = parseGetal(document.getElementById("leeg").value);
  var personen = parseGetal(document.getElementById("personen-payload").value) || 0;
  var posten = leesMaterialen();

  var bouwgewicht = posten.reduce(function (s, p) { return s + p.kg; }, 0);
  var beschikbaar = mtm - leeg;
  var gebruikt = bouwgewicht + personen;
  var rest = beschikbaar - gebruikt;
  var fillPct = Math.max(0, Math.min(100, (gebruikt / beschikbaar) * 100));
  var status = rest < 0 ? "is-danger" : (rest < 50 ? "is-warning" : "is-success");

  var voertuigNaam = VOERTUIGEN[laatstToegepastVoertuig] ? VOERTUIGEN[laatstToegepastVoertuig].naam : "jouw bus";
  document.getElementById("advies-intro").textContent =
    "Op basis van " + voertuigNaam.toLowerCase() + " (MTM " + formatGetal(mtm) + " kg), " +
    posten.length + " bouwposten en " + formatGetal(personen) + " kg voor personen en bagage.";

  /* Spec-chips */
  document.getElementById("spec-rij").innerHTML =
    specChip("Bouwgewicht", formatGetal(bouwgewicht, 0) + " kg") +
    specChip("Laadvermogen", formatGetal(beschikbaar, 0) + " kg") +
    specChip("Gebruikt", formatGetal(gebruikt, 0) + " kg") +
    specChip("Speling", formatGetal(rest, 0) + " kg");

  /* Hoofduitslag met balk */
  var uitslag = document.getElementById("uitslag-blok");
  uitslag.innerHTML =
    '<div class="resultaat-blok ' + status + '">' +
      '<p class="resultaat-label">Resterende speling (na bouw + ' + formatGetal(personen) + ' kg personen/bagage)</p>' +
      '<p class="resultaat-getal">' + formatGetal(rest, 0) + ' <span class="resultaat-eenheid">kg</span></p>' +
      '<div class="balk-wrap"><div class="balk"><div class="balk-vol ' +
        (status === "is-danger" ? "is-danger" : status === "is-warning" ? "is-warning" : "") +
        '" style="width:' + fillPct.toFixed(0) + '%;"></div></div>' +
      '<div class="balk-labels"><span>' + formatGetal(gebruikt) + ' kg gebruikt</span><span>' +
        formatGetal(beschikbaar) + ' kg beschikbaar</span></div></div>' +
    "</div>";

  /* Meldingen */
  var meldingen = "";
  if (rest < 0) {
    meldingen += melding("is-danger", "<strong>Te zwaar.</strong> Je bouw overschrijdt het toegestane laadvermogen met " +
      formatGetal(Math.abs(rest)) + " kg. Kies lichtere materialen, schrap onderdelen of overweeg een bus met hogere MTM.");
  } else if (rest < 50) {
    meldingen += melding("is-warning", "<strong>Weinig speling</strong> (" + formatGetal(rest) +
      " kg). Een volle watertank of wat extra bagage tikt zo aan — kijk hieronder waar je kunt besparen.");
  } else {
    meldingen += melding("is-success", "<strong>Ruim binnen de marge.</strong> Je hebt " + formatGetal(rest) +
      " kg speling — genoeg buffer voor verrassingen onderweg.");
  }
  meldingen += melding("is-info", "<strong>Over aslast:</strong> deze berekening kijkt naar het totaalgewicht, niet naar de verdeling " +
    "over je voor- en achteras. Laat je afgebouwde, beladen camper wegen op een weegbrug of bij de RDW vóór je op reis gaat.");
  document.getElementById("advies-meldingen").innerHTML = meldingen;

  /* Zwaarste posten + tips */
  var lijst = document.getElementById("zwaarste-lijst");
  var sectie = document.getElementById("zwaarste-sectie");
  lijst.innerHTML = "";
  var top = posten.slice().sort(function (a, b) { return b.kg - a.kg; }).slice(0, 3);
  if (top.length > 0) {
    sectie.hidden = false;
    top.forEach(function (p) {
      var li = document.createElement("li");
      var sterk = document.createElement("strong");
      sterk.textContent = p.naam + " — " + formatGetal(p.kg, 0) + " kg. ";
      li.appendChild(sterk);
      var match = BESPAARTIPS.find(function (t) { return t.zoek.test(p.naam); });
      li.appendChild(document.createTextNode(match ? match.tip :
        "Check of een lichter alternatief bestaat — elke kilo telt dubbel zodra de weegbrug in zicht komt."));
      lijst.appendChild(li);
    });
  } else {
    sectie.hidden = true;
  }

  laatsteSamenvatting = bouwSamenvatting(voertuigNaam, mtm, leeg, posten, bouwgewicht, beschikbaar, personen, rest);
}

function bouwSamenvatting(voertuigNaam, mtm, leeg, posten, bouwgewicht, beschikbaar, personen, rest) {
  var r = [];
  r.push("CAMPER-GEWICHTSBALANS — camperbouwtools.nl");
  r.push("===========================================");
  r.push("");
  r.push("Voertuig:       " + voertuigNaam + " (MTM " + formatGetal(mtm) + " kg, leeg " + formatGetal(leeg) + " kg)");
  r.push("Laadvermogen:   " + formatGetal(beschikbaar) + " kg");
  r.push("");
  r.push("Bouwposten:");
  posten.forEach(function (p) {
    r.push("  - " + p.naam + ": " + formatGetal(p.kg, 1) + " kg");
  });
  r.push("");
  r.push("Bouwgewicht:    " + formatGetal(bouwgewicht, 0) + " kg");
  r.push("Personen/bagage: " + formatGetal(personen) + " kg");
  r.push("Speling:        " + formatGetal(rest, 0) + " kg " + (rest < 0 ? "— TE ZWAAR" : rest < 50 ? "— krap" : "— ruim voldoende"));
  r.push("");
  r.push("Indicatief — laat je afgebouwde camper wegen op een weegbrug (aslasten!).");
  return r.join("\n");
}

/* ---------- Reset ---------- */

function beginOpnieuw() {
  document.querySelectorAll('input[name="voertuig"]').forEach(function (i) { i.checked = false; });
  document.getElementById("mtm").value = "";
  document.getElementById("leeg").value = "";
  document.getElementById("materiaal-lijst").innerHTML = "";
  document.getElementById("pers-2").checked = true;
  document.getElementById("personen-payload").value = 300;
  toonFout(document.getElementById("fout-1"), null);
  toonFout(document.getElementById("fout-3"), null);
  laatstToegepastVoertuig = null;
  laatsteSamenvatting = "";
  gaNaarStap(1);
}

/* ---------- Init ---------- */

document.addEventListener("DOMContentLoaded", function () {
  var lijst = document.getElementById("materiaal-lijst");

  // Materiaal-preset-dropdown
  var presetSelect = document.getElementById("preset-select");
  GEWICHT_PRESETS.forEach(function (p, i) {
    var opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = p.naam + " — " + p.kg + " kg";
    presetSelect.appendChild(opt);
  });
  presetSelect.addEventListener("change", function () {
    if (presetSelect.value === "") return;
    lijst.appendChild(maakMateriaalRij(GEWICHT_PRESETS[Number(presetSelect.value)]));
    presetSelect.value = "";
  });

  document.getElementById("btn-eigen-materiaal").addEventListener("click", function () {
    lijst.appendChild(maakMateriaalRij(null));
  });

  // Voertuigkaart vult direct de kentekenvelden
  document.querySelectorAll('input[name="voertuig"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      if (radio.checked) vulVoertuigVelden(radio.value);
    });
  });

  // Personen-keuze stelt kg-reservering voor
  document.querySelectorAll('input[name="personen"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      if (radio.checked) {
        document.getElementById("personen-payload").value = Number(radio.value) * 150;
      }
    });
  });

  // Wizard-navigatie
  document.getElementById("btn-verder").addEventListener("click", volgendeStap);
  document.getElementById("btn-terug").addEventListener("click", function () {
    if (huidigeStap > 1) gaNaarStap(huidigeStap - 1);
  });
  document.querySelectorAll("#wizard-stappen .stap-bolletje").forEach(function (knop) {
    knop.addEventListener("click", function () {
      var doel = Number(knop.dataset.stap);
      if (doel < huidigeStap) gaNaarStap(doel);
    });
  });

  document.getElementById("btn-opnieuw").addEventListener("click", beginOpnieuw);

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
