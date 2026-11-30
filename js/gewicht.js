/* ============================================================
   Gewicht & Laadvermogen — 4 stappen:
   Voertuig → Opbouw → Reizigers → Uitslag.
   Review nov 2026: invoer is nu "massa rijklaar" (kentekenbewijs,
   veld G: incl. 75 kg bestuurder en 90% brandstof). De bestuurder
   gaat daarom niet nog eens van het laadvermogen af.
   ============================================================ */
if (typeof t !== "function") { var t = function (nl) { return nl; }; }

var P = {
  vloer:   { naam: t("Vloer (multiplex 18 mm, per m²)", "Floor (18 mm plywood, per m²)"), kg: 12 },
  wand:    { naam: t("Wandbekleding (per m²)", "Wall lining (per m²)"), kg: 3 },
  iso:     { naam: t("Isolatie (PIR, per m²)", "Insulation (PIR, per m²)"), kg: 1.2 },
  accu100: { naam: t("Huishoudaccu 100 Ah LiFePO4", "Leisure battery 100 Ah LiFePO4"), kg: 12 },
  accu200: { naam: t("Huishoudaccu 200 Ah LiFePO4", "Leisure battery 200 Ah LiFePO4"), kg: 22 },
  omv:     { naam: t("Omvormer 2000 W", "Inverter 2000 W"), kg: 8 },
  zon200:  { naam: t("Zonnepaneel 200 Wp (rigide)", "Solar panel 200 Wp (rigid)"), kg: 11 },
  zon400:  { naam: t("Zonnepaneel 400 Wp (rigide)", "Solar panel 400 Wp (rigid)"), kg: 21 },
  water40: { naam: t("Watertank 40 L (gevuld)", "Water tank 40 L (full)"), kg: 44 },
  water80: { naam: t("Watertank 80 L (gevuld)", "Water tank 80 L (full)"), kg: 87 },
  bed:     { naam: t("Bed + matras (2 pers.)", "Bed + mattress (double)"), kg: 35 },
  keuken:  { naam: t("Keukenblok (hout, compact)", "Kitchen unit (wood, compact)"), kg: 40 },
  kachel:  { naam: t("Diesel-standkachel", "Diesel heater"), kg: 8 },
  dak:     { naam: t("Dakluik + dakisolatie", "Roof vent + roof insulation"), kg: 15 },
};
function regel(k, aantal) { return { naam: P[k].naam, kg: P[k].kg, aantal: aantal }; }

var VOERTUIGEN = {
  compact: { naam: t("Compacte bus (L1H1)", "Compact van (L1H1)"), mtm: 3000, leeg: 1950,
    bouw: [regel("vloer", 4.5), regel("iso", 14), regel("wand", 9), regel("accu100", 1), regel("zon200", 1), regel("water40", 1), regel("bed", 1), regel("keuken", 1)] },
  middel: { naam: t("Middelgrote bus (L2H2)", "Mid-size van (L2H2)"), mtm: 3500, leeg: 2100,
    bouw: [regel("vloer", 6.5), regel("iso", 20), regel("wand", 13), regel("accu200", 1), regel("omv", 1), regel("zon200", 1), regel("water80", 1), regel("bed", 1), regel("keuken", 1), regel("kachel", 1)] },
  groot: { naam: t("Grote bus (L3H3)", "Large van (L3H3)"), mtm: 3500, leeg: 2350,
    bouw: [regel("vloer", 8.5), regel("iso", 26), regel("wand", 17), regel("accu200", 1), regel("omv", 1), regel("zon200", 2), regel("water80", 1), regel("bed", 1), regel("keuken", 1), regel("kachel", 1), regel("dak", 1)] },
  anders: { naam: t("Anders / zelf invullen", "Other / enter myself"), mtm: null, leeg: null, bouw: [regel("accu100", 1)] },
};
var GEWICHT_PRESETS = Object.keys(P).map(function (k) { return P[k]; });

var BESPAARTIPS = [
  { zoek: /water/i, tip: t("Water is de snelste winst: rijd met een halfvolle tank en vul bij op je bestemming.", "Water is the quickest win: drive with a half-full tank and refill at your destination.") },
  { zoek: /vloer|multiplex|floor|plywood/i, tip: t("12 mm populieren-multiplex of een composietplaat scheelt 40 tot 50% ten opzichte van 18 mm berken.", "12 mm poplar plywood or a composite board saves 40 to 50% over 18 mm birch.") },
  { zoek: /accu|battery/i, tip: t("LiFePO4 weegt minder dan de helft van AGM. Neem niet meer capaciteit dan de elektra-tool adviseert.", "LiFePO4 weighs less than half of AGM. Don't fit more capacity than the electrics advisor suggests.") },
  { zoek: /bed|matras|keuken|kast|mattress|kitchen|cabinet/i, tip: t("Meubels van populieren-multiplex, of een aluminium frame met dunne panelen, schelen tientallen kilo's.", "Furniture in poplar plywood, or an aluminium frame with thin panels, saves dozens of kilos.") },
  { zoek: /zonnepaneel|solar/i, tip: t("Semi-flexibele panelen wegen 2 tot 4 kg in plaats van 11; ze worden wel warmer en gaan korter mee.", "Semi-flexible panels weigh 2 to 4 kg instead of 11; they do run hotter and wear out sooner.") },
  { zoek: /isolatie|insulation/i, tip: t("Isolatie is al licht: hier valt weinig te winnen.", "Insulation is already light: little to gain here.") },
];

/* ---------- Rekenlogica ---------- */
function berekenBalans(mtm, rijklaar, posten, personenKg) {
  var bouw = posten.reduce(function (s, p) { return s + p.kg; }, 0);
  var beschikbaar = mtm - rijklaar;
  var gebruikt = bouw + personenKg;
  return { bouw: bouw, beschikbaar: beschikbaar, gebruikt: gebruikt, rest: beschikbaar - gebruikt };
}
/* Reizigers + bagage; de bestuurder (75 kg) zit al in de massa rijklaar. */
function personenReservering(n) { return Math.max(0, n * 150 - 75); }

/* ---------- Rijen ---------- */
function updateSubtotaal(rij) {
  var kg = parseGetal(rij.querySelector(".rij-kg").value), n = parseGetal(rij.querySelector(".rij-aantal").value);
  rij.querySelector(".rij-subtotaal").textContent = "= " + formatGetal(kg !== null && n !== null ? kg * n : 0, 1) + " kg";
}
function maakMateriaalRij(preset) {
  var rij = document.createElement("div");
  rij.className = "rij rij--gewicht";
  rij.innerHTML =
    '<input type="text" class="rij-naam" placeholder="' + t("Onderdeel", "Item") + '" aria-label="' + t("Omschrijving", "Description") + '">' +
    '<input type="number" class="rij-kg" min="0" step="0.1" inputmode="decimal" placeholder="kg" aria-label="' + t("Gewicht per stuk of m² in kg", "Weight per item or m² in kg") + '">' +
    '<input type="number" class="rij-aantal" min="0" step="0.5" inputmode="decimal" value="1" aria-label="' + t("Aantal of m²", "Quantity or m²") + '">' +
    '<span class="rij-subtotaal">= 0 kg</span>' +
    '<button type="button" class="btn-verwijder" aria-label="' + t("Verwijder onderdeel", "Remove item") + '"><svg class="kruis" aria-hidden="true" focusable="false"><use href="#kruis"/></svg></button>';
  rij.querySelector(".btn-verwijder").addEventListener("click", function () { rij.remove(); });
  rij.querySelector(".rij-kg").addEventListener("input", function () { updateSubtotaal(rij); });
  rij.querySelector(".rij-aantal").addEventListener("input", function () { updateSubtotaal(rij); });
  if (preset) {
    rij.querySelector(".rij-naam").value = preset.naam;
    rij.querySelector(".rij-kg").value = preset.kg;
    if (preset.aantal != null) rij.querySelector(".rij-aantal").value = preset.aantal;
  }
  updateSubtotaal(rij);
  return rij;
}
function leesMaterialen() {
  var posten = [];
  document.querySelectorAll("#materiaal-lijst .rij").forEach(function (rij) {
    var kg = parseGetal(rij.querySelector(".rij-kg").value), n = parseGetal(rij.querySelector(".rij-aantal").value);
    if (kg !== null && kg > 0 && n !== null && n > 0) posten.push({ naam: rij.querySelector(".rij-naam").value.trim() || t("Onderdeel", "Item"), kg: kg * n });
  });
  return posten;
}

/* ---------- Voertuig ---------- */
var laatstToegepastVoertuig = null, laatsteSamenvatting = "", wizard;
function gekozenVoertuig() { var s = document.querySelector('input[name="voertuig"]:checked'); return s ? s.value : null; }
function pasVoertuigToe(k) {
  var lijst = document.getElementById("materiaal-lijst");
  lijst.innerHTML = "";
  VOERTUIGEN[k].bouw.forEach(function (p) { lijst.appendChild(maakMateriaalRij(p)); });
  laatstToegepastVoertuig = k;
}

function toonUitslag() {
  var mtm = parseGetal(document.getElementById("mtm").value);
  var rijklaar = parseGetal(document.getElementById("leeg").value);
  var personen = parseGetal(document.getElementById("personen-payload").value) || 0;
  var posten = leesMaterialen();
  var b = berekenBalans(mtm, rijklaar, posten, personen);
  var pct = Math.max(0, Math.min(100, (b.gebruikt / b.beschikbaar) * 100));
  var status = b.rest < 0 ? "is-danger" : (b.rest < 75 ? "is-warning" : "is-success");
  var vNaam = VOERTUIGEN[laatstToegepastVoertuig] ? kleineBeginletter(VOERTUIGEN[laatstToegepastVoertuig].naam) : t("jouw bus", "your van");

  document.getElementById("advies-intro").textContent = t("Voor een ", "For a ") + vNaam + " (MTM " + formatGetal(mtm) + " kg), " +
    posten.length + t(" bouwposten en ", " build items and ") + formatGetal(personen) + t(" kg voor reizigers en bagage.", " kg for travellers and luggage.");
  document.getElementById("spec-rij").innerHTML =
    specChip(t("Bouwgewicht", "Build weight"), formatGetal(b.bouw) + " kg") + specChip(t("Laadvermogen", "Payload"), formatGetal(b.beschikbaar) + " kg") +
    specChip(t("Gebruikt", "Used"), formatGetal(b.gebruikt) + " kg") + specChip(t("Speling", "Margin"), formatGetal(b.rest) + " kg");
  document.getElementById("uitslag-blok").innerHTML =
    '<div class="resultaat-blok ' + status + '"><p class="resultaat-label">' + t("Over na bouw, reizigers en bagage", "Left after build, travellers and luggage") + "</p>" +
    '<p class="resultaat-getal">' + formatGetal(b.rest) + ' <span class="resultaat-eenheid">kg</span></p>' +
    '<div class="balk-wrap"><div class="balk" role="img" aria-label="' + formatGetal(pct) + t("% van het laadvermogen gebruikt", "% of payload used") + '"><div class="balk-vol ' + (status === "is-success" ? "" : status) + '" style="width:' + pct.toFixed(0) + '%"></div></div>' +
    '<div class="balk-labels"><span>' + formatGetal(b.gebruikt) + t(" kg gebruikt", " kg used") + "</span><span>" + formatGetal(b.beschikbaar) + t(" kg beschikbaar", " kg available") + "</span></div></div></div>";

  if (typeof bpZetTool === "function") bpZetTool("gewicht", {
    kern: [{ label: t("Speling", "Margin"), waarde: formatGetal(b.rest) + " kg" }, { label: t("Bouwgewicht", "Build weight"), waarde: formatGetal(b.bouw) + " kg" }, { label: "MTM", waarde: formatGetal(mtm) + " kg" }],
    data: { voertuig: laatstToegepastVoertuig, mtm: mtm, rijklaar: rijklaar, bouwKg: b.bouw, personenKg: personen, rest: b.rest,
            posten: posten.map(function (p) { return { naam: p.naam, kg: p.kg }; }) },
  });

  var m = b.rest < 0
    ? melding("is-danger", "<strong>" + t("Te zwaar.", "Too heavy.") + "</strong> " + t("Je zit ", "You are ") + formatGetal(Math.abs(b.rest)) + t(" kg boven je laadvermogen. Kies lichtere materialen, schrap onderdelen of kijk naar een bus met een hogere MTM.", " kg over your payload. Choose lighter materials, drop items or look at a van with a higher maximum mass."))
    : b.rest < 75
      ? melding("is-warning", "<strong>" + t("Weinig speling", "Little margin") + "</strong> (" + formatGetal(b.rest) + " kg). " + t("Een volle watertank of een fietsendrager tikt zo aan. Hieronder zie je waar je kunt besparen.", "A full water tank or a bike rack adds up fast. See below where you can save."))
      : melding("is-success", "<strong>" + t("Ruim binnen de marge.", "Comfortably within limits.") + "</strong> " + t("Je hebt ", "You have ") + formatGetal(b.rest) + t(" kg speling voor verrassingen onderweg.", " kg spare for surprises on the road."));
  m += melding("is-info", "<strong>" + t("Aslast en rijbewijs.", "Axle loads and licence.") + "</strong> " +
    t("Dit is het totaalgewicht, niet de verdeling over voor- en achteras; die mag je apart niet overschrijden. Laat je beladen camper wegen op een openbare weegbrug. Met rijbewijs B mag je tot 3500 kg MTM; voor elektrische bussen gelden in Nederland sinds 2025 aparte regels tot 4250 kg.",
      "This is the total weight, not how it is spread over the front and rear axle, which each have their own limit. Weigh your loaded camper on a public weighbridge. A category B licence covers up to 3,500 kg maximum mass; some countries now allow up to 4,250 kg for electric vans under conditions."));
  document.getElementById("advies-meldingen").innerHTML = m;

  var lijst = document.getElementById("zwaarste-lijst"), sectie = document.getElementById("zwaarste-sectie");
  lijst.innerHTML = "";
  var top = posten.slice().sort(function (a, c) { return c.kg - a.kg; }).slice(0, 3);
  sectie.hidden = !top.length;
  top.forEach(function (p) {
    var li = document.createElement("li"), s = document.createElement("strong");
    s.textContent = p.naam + " — " + formatGetal(p.kg) + " kg. ";
    li.appendChild(s);
    var tip = BESPAARTIPS.find(function (x) { return x.zoek.test(p.naam); });
    li.appendChild(document.createTextNode(tip ? tip.tip : t("Bestaat er een lichter alternatief? Elke kilo telt zodra je op de weegbrug staat.", "Is there a lighter alternative? Every kilo counts on the weighbridge.")));
    lijst.appendChild(li);
  });

  var r = [t("CAMPER-GEWICHTSBALANS — camperbouwtools.nl", "CAMPER WEIGHT BALANCE — camperbouwtools.nl"), "",
    t("Voertuig:         ", "Vehicle:          ") + vNaam + " (MTM " + formatGetal(mtm) + t(" kg, rijklaar ", " kg, in running order ") + formatGetal(rijklaar) + " kg)",
    t("Laadvermogen:     ", "Payload:          ") + formatGetal(b.beschikbaar) + " kg", "", t("Bouwposten:", "Build items:")];
  posten.forEach(function (p) { r.push("  - " + p.naam + ": " + formatGetal(p.kg, 1) + " kg"); });
  r.push("", t("Bouwgewicht:      ", "Build weight:     ") + formatGetal(b.bouw) + " kg", t("Reizigers/bagage: ", "People/luggage:   ") + formatGetal(personen) + " kg",
    t("Speling:          ", "Margin:           ") + formatGetal(b.rest) + " kg" + (b.rest < 0 ? t(" — TE ZWAAR", " — TOO HEAVY") : ""), "",
    t("Indicatief. Laat je afgebouwde camper wegen (ook per as).", "Indicative. Weigh your finished camper (per axle too)."));
  laatsteSamenvatting = r.join("\n");
}

function beginOpnieuw() {
  document.querySelectorAll('input[name="voertuig"]').forEach(function (i) { i.checked = false; });
  document.getElementById("mtm").value = ""; document.getElementById("leeg").value = "";
  document.getElementById("materiaal-lijst").innerHTML = "";
  document.getElementById("pers-2").checked = true;
  document.getElementById("personen-payload").value = personenReservering(2);
  ["fout-1", "fout-3"].forEach(function (id) { toonFout(document.getElementById(id), null); });
  laatstToegepastVoertuig = null; laatsteSamenvatting = "";
  wizard.ga(1);
}

if (typeof document !== "undefined")
document.addEventListener("DOMContentLoaded", function () {
  var lijst = document.getElementById("materiaal-lijst"), presetSelect = document.getElementById("preset-select");
  GEWICHT_PRESETS.forEach(function (p, i) { var o = document.createElement("option"); o.value = String(i); o.textContent = p.naam + " — " + formatGetal(p.kg, p.kg % 1 ? 1 : 0) + " kg"; presetSelect.appendChild(o); });
  presetSelect.addEventListener("change", function () { if (presetSelect.value === "") return; lijst.appendChild(maakMateriaalRij(GEWICHT_PRESETS[Number(presetSelect.value)])); presetSelect.value = ""; });
  document.getElementById("btn-eigen-materiaal").addEventListener("click", function () { var r = maakMateriaalRij(null); lijst.appendChild(r); r.querySelector(".rij-naam").focus(); });
  document.querySelectorAll('input[name="voertuig"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      var v = VOERTUIGEN[radio.value];
      if (radio.checked && v.mtm !== null) { document.getElementById("mtm").value = v.mtm; document.getElementById("leeg").value = v.leeg; }
    });
  });
  document.querySelectorAll('input[name="personen"]').forEach(function (radio) {
    radio.addEventListener("change", function () { if (radio.checked) document.getElementById("personen-payload").value = personenReservering(Number(radio.value)); });
  });
  document.getElementById("personen-payload").value = personenReservering(2);

  /* Buskiezer: model of RDW-kenteken vult klasse, MTM en massa rijklaar. */
  var bk = document.getElementById("buskiezer");
  if (bk && typeof busKiezerHtml === "function") {
    var bus = typeof bpBus === "function" ? bpBus() : null;
    bk.innerHTML = busKiezerHtml(bus && bus.id);
    var hint = document.getElementById("bus-hint");
    function zetWaarden(klasse, mtm, rijklaar) {
      var r = document.querySelector('input[name="voertuig"][value="' + klasse + '"]');
      if (r) { r.checked = true; if (laatstToegepastVoertuig !== klasse) pasVoertuigToe(klasse); }
      if (mtm) document.getElementById("mtm").value = mtm;
      if (rijklaar) document.getElementById("leeg").value = rijklaar;
    }
    if (bus) { zetWaarden(bus.klasse || "middel", bus.mtm, bus.rijklaar); }
    document.getElementById("bus-model").addEventListener("change", function (e) {
      var v = busVariant(e.target.value); if (!v) return;
      var oud = bpBus() || {};
      var nieuw = Object.assign(v, { bron: oud.bron === "rdw" ? "rdw" : "model" });
      if (oud.bron === "rdw") { nieuw.mtm = oud.mtm || v.mtm; nieuw.rijklaar = oud.rijklaar || v.rijklaar; nieuw.wielbasis = oud.wielbasis || v.wielbasis; nieuw.assen = oud.assen; nieuw.kenteken = oud.kenteken; }
      bpZetBus(nieuw);
      zetWaarden(v.klasse, nieuw.mtm, nieuw.rijklaar);
      hint.textContent = v.naam + ": " + t("laadruimte ", "load space ") + formatGetal(v.laad.l) + " × " + formatGetal(v.laad.b) + " × " + formatGetal(v.laad.h) + " mm, " + t("wielbasis ", "wheelbase ") + formatGetal(v.wielbasis) + " mm. " +
        (oud.bron === "rdw" ? t("Gewichten blijven die van je kenteken.", "Weights stay those from your plate.") : t("MTM en massa rijklaar zijn een schatting: neem de echte getallen over van je kentekenbewijs, of haal ze op met je kenteken.", "Maximum mass and mass in running order are estimates: copy the real numbers from your registration document, or fetch them with your plate."));
    });
    document.getElementById("bus-rdw").addEventListener("click", function () {
      var k = document.getElementById("bus-kenteken").value;
      if (rdwKenteken(k).length < 6) { hint.textContent = t("Vul een volledig kenteken in.", "Enter a full number plate."); return; }
      hint.textContent = t("Ophalen bij de RDW…", "Fetching from the RDW…");
      rdwHaal(k).then(function (r) {
        if (!r) { hint.textContent = t("Dit kenteken vond ik niet bij de RDW. Controleer het, of kies je model hierboven.", "I couldn't find this plate at the RDW. Check it, or pick your model above."); return; }
        var oud = bpBus() || {};
        var klasse = oud.klasse || (r.rijklaar && r.rijklaar < 2000 ? "compact" : "middel");
        bpZetBus({ bron: "rdw", kenteken: rdwKenteken(k), mtm: r.mtm || oud.mtm, rijklaar: r.rijklaar || oud.rijklaar, wielbasis: r.wielbasis || oud.wielbasis, assen: r.assen, klasse: klasse, naam: oud.naam || (r.merk + " " + r.model).trim() });
        zetWaarden(klasse, r.mtm, r.rijklaar);
        var gevonden = [r.merk + " " + r.model];
        if (r.mtm) gevonden.push("MTM " + formatGetal(r.mtm) + " kg");
        if (r.rijklaar) gevonden.push(t("rijklaar ", "running order ") + formatGetal(r.rijklaar) + " kg");
        if (r.wielbasis) gevonden.push(t("wielbasis ", "wheelbase ") + formatGetal(r.wielbasis) + " mm");
        r.assen.forEach(function (a) { if (a.max) gevonden.push(t("as ", "axle ") + a.nr + " max " + formatGetal(a.max) + " kg"); });
        hint.textContent = t("Van de RDW: ", "From the RDW: ") + gevonden.join(" · ") + "." + (!r.mtm || !r.rijklaar ? t(" Niet alles kwam mee: vul wat ontbreekt zelf in.", " Not everything came through: fill in what's missing yourself.") : "") +
          (oud.laad ? "" : t(" Kies ook je model hierboven, dan weet ik de binnenmaten.", " Also pick your model above so I know the interior dimensions."));
      }, function () { hint.textContent = t("De RDW is nu niet bereikbaar. Probeer het later, of vul de waarden van je kentekenbewijs zelf in.", "The RDW can't be reached right now. Try later, or enter the values from your registration document."); });
    });
  }


  /* Kilo's uit het bouwplan overnemen: wat je in andere tools koos, vervangt de schattingen. */
  var posten = planPosten();
  if (posten.length) {
    bpOverneemKnop(document.getElementById("btn-eigen-materiaal").parentNode, t("Neem de kilo's uit mijn bouwplan over (", "Use the kilos from my build plan (") + posten.length + t(" posten)", " items)"), function () {
      lijst.querySelectorAll(".rij").forEach(function (rij) {
        if (/accu|battery|omvormer|inverter|zonnepaneel|solar|water|isolatie|insulation|kachel|heater/i.test(rij.querySelector(".rij-naam").value)) rij.remove();
      });
      posten.forEach(function (p) { lijst.appendChild(maakMateriaalRij({ naam: p.naam, kg: p.kg, aantal: 1 })); });
    });
  }

  wizard = maakWizard({
    totaal: 4, laatsteKnop: t("Toon mijn uitslag", "Show my result"),
    valideer: function (n) {
      var f1 = document.getElementById("fout-1");
      if (n === 1) {
        if (!gekozenVoertuig()) { toonFout(f1, t("Kies eerst je busgrootte, of kies 'Anders' en vul de waarden zelf in.", "Pick your van size first, or choose 'Other' and enter the values yourself.")); return false; }
        var mtm = parseGetal(document.getElementById("mtm").value), rk = parseGetal(document.getElementById("leeg").value);
        if (!mtm || mtm <= 0 || !rk || rk <= 0) { toonFout(f1, t("Vul zowel de maximale massa (MTM) als de massa rijklaar in.", "Enter both the maximum mass and the mass in running order.")); return false; }
        if (rk >= mtm) { toonFout(f1, t("De massa rijklaar is gelijk aan of hoger dan de MTM. Controleer je invoer.", "The mass in running order is equal to or above the maximum mass. Check your input.")); return false; }
        toonFout(f1, null);
      }
      if (n === 3) {
        var pp = parseGetal(document.getElementById("personen-payload").value);
        if (pp === null || pp < 0) { toonFout(document.getElementById("fout-3"), t("Vul een geldig aantal kilo's in (0 mag ook).", "Enter a valid number of kilos (0 is fine).")); return false; }
        toonFout(document.getElementById("fout-3"), null);
      }
      return true;
    },
    voorStap: function (n) {
      if (n === 1 && gekozenVoertuig() !== laatstToegepastVoertuig) pasVoertuigToe(gekozenVoertuig());
      if (n === 3) toonUitslag();
    },
  });
  wizard.init();
  document.getElementById("btn-opnieuw").addEventListener("click", beginOpnieuw);
  koppelKopieerKnop("btn-kopieer", "kopieer-status", function () { return laatsteSamenvatting; });
});

/* Alle onderdelen met een gewicht uit het bouwplan, plus de vulling (water, gas, fietsen). */
function planPosten() {
  if (typeof bpAlleItems !== "function") return [];
  var uit = bpAlleItems().filter(function (it) { return it.kg > 0 && it.tool !== "gewicht"; })
    .map(function (it) { return { naam: it.naam + " (" + bpToolNaam(it.tool).toLowerCase() + ")", kg: Math.round(it.kg * 10) / 10 }; });
  var w = bpData("water"); if (w && w.versL) uit.push({ naam: t("Drinkwater, volle tank (", "Fresh water, full tank (") + w.versL + " L)", kg: w.versL });
  var g = bpData("gas"); if (g && g.vullingKg) uit.push({ naam: t("Gas: vulling flessen", "Gas: bottle contents"), kg: g.vullingKg });
  var f = bpData("fietsendrager"); if (f && f.fietsenKg) uit.push({ naam: t("Fietsen", "Bikes"), kg: f.fietsenKg });
  return uit;
}

if (typeof module !== "undefined" && module.exports) module.exports = { berekenBalans: berekenBalans, personenReservering: personenReservering, VOERTUIGEN: VOERTUIGEN };
