/* ============================================================
   Water & Tank Adviseur — camperbouwtools.nl
   5-staps wizard: Gezelschap → Verbruik → Autonomie → Budget → Advies.
   Rekenlogica ongewijzigd; advies in drie niveaus (Goed/Beter/Best).
   Prijzen zijn INDICATIEF (prijspeil 2026).
   ============================================================ */

var AUTONOMIE_STAPPEN = [2, 3, 5, 7];
var PERIODE_AUTONOMIE = { dag: 0, weekend: 1, weken: 2, fulltime: 3 }; // index in AUTONOMIE_STAPPEN

/* ---------- Rekenlogica (ongewijzigd) ---------- */

function berekenLiterPerDag(personen, items) {
  return items.reduce(function (totaal, it) {
    return totaal + (it.perPersoon ? it.liter * personen : it.liter);
  }, 0);
}

function berekenTank(literPerDag, autonomieDagen) {
  var ruw = literPerDag * autonomieDagen;
  var metMarge = ruw * 1.10;            // ~10% marge
  return Math.ceil(metMarge / 10) * 10; // afronden op 10 L
}

function berekenAfvoer(drinkwaterTank) {
  return Math.ceil((drinkwaterTank * 0.80) / 10) * 10; // ~80% van drinkwater
}

/* ---------- Adviesmotor ---------- */

function bolZoek(tekst, sleutel) {
  // Centrale affiliate-hook uit shared.js (winkelLink), zodat je partner-id op één plek staat.
  // Met sleutel wordt het een directe productlink uit de catalogus (PRODUCTEN).
  if (typeof winkelLink === "function") return winkelLink(tekst, sleutel);
  return "https://www.bol.com/nl/nl/s/?searchtext=" + encodeURIComponent(tekst);
}
function afrondPrijs(n) { return Math.round(n / 5) * 5; }

/* Vaste-tankmaat: rond op een gangbare maat af. */
function tankMaat(liters) {
  var maten = [40, 60, 80, 100, 120, 150, 200];
  for (var i = 0; i < maten.length; i++) { if (maten[i] >= liters) return maten[i]; }
  return Math.ceil(liters / 50) * 50;
}

/* behoefte = { tankL, afvoerL, douche, autonomie, budgetVoorkeur } */
function bouwWaterAdvies(behoefte) {
  var vasteMaat = tankMaat(behoefte.tankL);
  var grijsMaat = tankMaat(behoefte.afvoerL);
  var jerrycans = Math.max(1, Math.ceil(behoefte.tankL / 20));
  var grijsJerrycans = Math.max(1, Math.ceil(behoefte.afvoerL / 20));
  var componenten = [];

  componenten.push({
    sleutel: "drinkwater", icoon: "tank", label: "Drinkwatertank",
    waarom: "Gedimensioneerd op " + behoefte.tankL + " liter: jouw dagverbruik × " + behoefte.autonomie +
            " dagen autonomie, plus marge en afgerond op tankmaten.",
    tiers: {
      goed: { naam: jerrycans + "× 20L jerrycan met kraan", spec: (jerrycans * 20) + " L totaal · draagbaar",
              prijs: afrondPrijs(jerrycans * 18), url: bolZoek("jerrycan 20 liter kraan drinkwater", "jerrycan-20") },
      beter: { naam: "Vaste watertank " + vasteMaat + "L", spec: vasteMaat + " L · kunststof · met vulopening",
              prijs: afrondPrijs(vasteMaat * 1.5), url: bolZoek("watertank camper " + vasteMaat + " liter") },
      best: { naam: "Onderbouw-watertank " + vasteMaat + "L + niveaumeter", spec: vasteMaat + " L · onder de vloer · met sensor",
              prijs: afrondPrijs(vasteMaat * 2.2 + 60), url: bolZoek("onderbouw watertank camper " + vasteMaat + " liter") },
    },
  });

  componenten.push({
    sleutel: "grijswater", icoon: "afvoer", label: "Grijswatertank",
    waarom: "± 80% van je drinkwater (" + behoefte.afvoerL + " L) — een te kleine afvoertank loopt vol vóór je drinkwater op is.",
    tiers: {
      goed: { naam: grijsJerrycans + "× opvouwbare vuilwatertank 20L", spec: (grijsJerrycans * 20) + " L totaal · opvouwbaar",
              prijs: afrondPrijs(grijsJerrycans * 15), url: bolZoek("vuilwatertank opvouwbaar 20 liter") },
      beter: { naam: "Vaste grijswatertank " + grijsMaat + "L", spec: grijsMaat + " L · kunststof · met aftapkraan",
              prijs: afrondPrijs(grijsMaat * 1.4), url: bolZoek("grijswatertank camper " + grijsMaat + " liter") },
      best: { naam: "Onderbouw-grijswatertank " + grijsMaat + "L + niveaumeter", spec: grijsMaat + " L · onder de vloer · met sensor",
              prijs: afrondPrijs(grijsMaat * 2 + 50), url: bolZoek("onderbouw vuilwatertank camper " + grijsMaat + " liter") },
    },
  });

  componenten.push({
    sleutel: "pomp", icoon: "pomp", label: "Waterpomp",
    waarom: "Zonder pomp geen kraan: van een simpele voetpomp tot een drukpomp die aanslaat zodra je de kraan opendraait.",
    tiers: {
      goed: { naam: "Voetpomp / handpomp", spec: "mechanisch · geen stroom nodig",
              prijs: 30, url: bolZoek("voetpomp water camper") },
      beter: { naam: "Shurflo drukpomp 12V", spec: "± 7 L/min · zelfaanzuigend · drukschakelaar",
              prijs: typeof winkelPrijs === "function" ? winkelPrijs("shurflo-12v", 95) : 95,
              url: bolZoek("Shurflo drukpomp 12V camper", "shurflo-12v") },
      best: { naam: "Drukpomp 12V + expansievat", spec: "± 10 L/min · stiller · langere pomplevensduur",
              prijs: 150, url: bolZoek("drukpomp expansievat camper 12V") },
    },
  });

  if (behoefte.douche) {
    componenten.push({
      sleutel: "warmwater", icoon: "boiler", label: "Warm water (douche)",
      waarom: "Je gaf aan dat je aan boord wilt douchen — dan wil je ook warm water kunnen maken.",
      tiers: {
        goed: { naam: "Zonnedouche 20L", spec: "opwarmen in de zon · ophangen en klaar",
                prijs: 25, url: bolZoek("zonnedouche 20 liter camping") },
        beter: { naam: "12V boiler 6L (Elgena-type)", spec: "6 L · 12V/230V · vast gemonteerd",
                prijs: 230, url: bolZoek("boiler camper 12V 6 liter") },
        best: { naam: "Truma Therme 2 boiler (5L)", spec: "5 L · 230V · geïntegreerd warmwatersysteem",
                prijs: typeof winkelPrijs === "function" ? winkelPrijs("truma-therme", 375) : 375,
                url: bolZoek("Truma Therme boiler camper", "truma-therme") },
      },
    });
  }

  componenten.push({
    sleutel: "filter", icoon: "filter", label: "Waterfilter",
    waarom: "Met een filter vul je onderweg overal veilig bij — zo kom je met een kleinere (lichtere) tank toe. Bij Best meegerekend, bij de rest optioneel.",
    optioneel: true,
    tiers: {
      goed: { naam: "—", spec: "optioneel", prijs: 0, url: null },
      beter: { naam: "Inline actiefkoolfilter (optioneel)", spec: "smaak & geur · eenvoudige montage", prijs: 0, url: bolZoek("waterfilter inline camper") },
      best: { naam: "AQUA Logic Inline C-Ultra filter", spec: "inbouw-drinkwaterfilter · camper/boot",
              prijs: typeof winkelPrijs === "function" ? winkelPrijs("aqualogic-inline", 110) : 110,
              url: bolZoek("inbouw drinkwaterfilter camper inline", "aqualogic-inline") },
    },
  });

  function totaal(niveau) {
    return componenten.reduce(function (s, c) { return s + (c.tiers[niveau] ? c.tiers[niveau].prijs : 0); }, 0);
  }
  var tiers = {
    goed: { naam: "Goed", tagline: "Instap — licht, draagbaar en goedkoop", totaal: totaal("goed") },
    beter: { naam: "Beter", tagline: "Degelijk — vast systeem met drukpomp", totaal: totaal("beter") },
    best: { naam: "Best", tagline: "Premium — comfort, sensoren & filter", totaal: totaal("best") },
  };
  var aanbevolen = { prijs: "goed", balans: "beter", kwaliteit: "best" }[behoefte.budgetVoorkeur] || "beter";

  return { componenten: componenten, tiers: tiers, aanbevolen: aanbevolen, vasteMaat: vasteMaat, grijsMaat: grijsMaat };
}

/* ---------- SVG-iconen (statische strings) ---------- */

var ICONEN = {
  tank:   '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="vul" d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
  afvoer: '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="vul" x="3" y="10" width="18" height="9" rx="2"/><rect x="3" y="10" width="18" height="9" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/><path class="accent" d="M8 14.5h.01M12 14.5h.01M16 14.5h.01"/></svg>',
  pomp:   '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle class="vul" cx="12" cy="13" r="6"/><circle cx="12" cy="13" r="6"/><path d="M12 7V3M9 3h6"/><path class="accent" d="M12 13l2.5-2.5"/></svg>',
  boiler: '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="vul" d="M12 3.5l4.7 4.7a6.7 6.7 0 1 1-9.4 0z"/><path d="M12 3.5l4.7 4.7a6.7 6.7 0 1 1-9.4 0z"/><path class="accent" d="M19 3c.8.8.8 2 0 2.8M21.2 1.5c1.4 1.4 1.4 3.6 0 5"/></svg>',
  filter: '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="vul" d="M3 4h18l-7 8.5V20l-4-2v-5.5z"/><path d="M3 4h18l-7 8.5V20l-4-2v-5.5z"/></svg>',
};

/* ---------- Wizard-navigatie ---------- */

var TOTAAL_STAPPEN = 5;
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
  verder.textContent = (n === 4) ? "Toon mijn advies" : "Volgende →";

  document.querySelector(".wizard-progress").scrollIntoView({ behavior: "smooth", block: "start" });
}

function leesItems() {
  var items = [];
  document.querySelectorAll('.check-lijst input[type="checkbox"]').forEach(function (cb) {
    if (cb.checked) {
      items.push({
        liter: Number(cb.getAttribute("data-liter")),
        perPersoon: cb.getAttribute("data-perpersoon") === "true",
      });
    }
  });
  if (document.getElementById("huisdier").checked) {
    items.push({ liter: 1, perPersoon: false });
  }
  return items;
}

function valideerStap(n) {
  if (n === 1) {
    var fout1 = document.getElementById("fout-1");
    if (!document.querySelector('input[name="gezelschap"]:checked')) {
      toonFout(fout1, "Kies eerst met hoeveel personen je reist.");
      return false;
    }
    toonFout(fout1, null);
    return true;
  }
  if (n === 2) {
    var fout2 = document.getElementById("fout-2");
    var aangevinkt = document.querySelectorAll('.check-lijst input[type="checkbox"]:checked').length;
    if (aangevinkt === 0 && !document.getElementById("huisdier").checked) {
      toonFout(fout2, "Selecteer minstens één watergebruik (bijvoorbeeld koken of afwassen).");
      return false;
    }
    toonFout(fout2, null);
    return true;
  }
  return true;
}

function volgendeStap() {
  if (!valideerStap(huidigeStap)) return;
  if (huidigeStap === 4) toonAdvies();
  gaNaarStap(huidigeStap + 1);
}

/* ---------- Adviesrapport ---------- */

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
    html += '<li class="product-item">' + (ICONEN[c.icoon] || ICONEN.tank) + "<div>" +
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

function huidigeAutonomie() {
  return AUTONOMIE_STAPPEN[Number(document.getElementById("autonomie").value)];
}

function toonAdvies() {
  var personen = Number(document.querySelector('input[name="gezelschap"]:checked').value);
  var items = leesItems();
  var autonomie = huidigeAutonomie();
  var douche = document.getElementById("check-douche").checked;
  var budget = document.querySelector('input[name="budget"]:checked').value;

  var literPerDag = berekenLiterPerDag(personen, items);
  var tank = berekenTank(literPerDag, autonomie);
  var afvoer = berekenAfvoer(tank);

  var advies = bouwWaterAdvies({
    tankL: tank, afvoerL: afvoer, douche: douche,
    autonomie: autonomie, budgetVoorkeur: budget,
  });

  document.getElementById("advies-intro").textContent =
    "Op basis van " + personen + (personen === 3 ? "+" : "") + " perso(o)n(en), " +
    (douche ? "met" : "zonder") + " douche aan boord en " + autonomie +
    " dagen autonoom staan. Dit heb je nodig — en dit zou je kunnen kopen.";

  document.getElementById("spec-rij").innerHTML =
    specChip("Verbruik", formatGetal(literPerDag, 1) + " L/dag") +
    specChip("Drinkwater", formatGetal(tank) + " L") +
    specChip("Grijswater", formatGetal(afvoer) + " L") +
    specChip("Autonomie", autonomie + " dagen");

  var meldingen = "";
  if (douche) {
    meldingen += melding("is-warning", "Douchen verdubbelt je waterbehoefte al snel. Een waterbesparende douchekop of een opvouwbare buitendouche scheelt liters — en dus tankvolume én gewicht.");
  }
  meldingen += melding("is-info", "Onthoud: 1 liter water = 1 kg gewicht. Een volle tank van " + formatGetal(tank) +
    " L weegt " + formatGetal(tank) + " kg — check je <a href='/gewicht/'>payload in de gewicht-tool</a>.");
  document.getElementById("advies-meldingen").innerHTML = meldingen;

  document.getElementById("tier-grid").innerHTML =
    rendeerTierKaart("goed", advies) +
    rendeerTierKaart("beter", advies) +
    rendeerTierKaart("best", advies);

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

  laatsteSamenvatting = bouwSamenvatting(personen, literPerDag, tank, afvoer, autonomie, douche, advies);
}

function bouwSamenvatting(personen, literPerDag, tank, afvoer, autonomie, douche, advies) {
  var r = [];
  r.push("CAMPER-WATER ADVIES — camperbouwtools.nl");
  r.push("=========================================");
  r.push("");
  r.push("Personen:      " + personen + (personen === 3 ? "+" : ""));
  r.push("Douche:        " + (douche ? "ja, aan boord" : "nee"));
  r.push("Verbruik:      " + formatGetal(literPerDag, 1) + " L/dag");
  r.push("Autonomie:     " + autonomie + " dagen");
  r.push("Drinkwater:    " + formatGetal(tank) + " L tank");
  r.push("Grijswater:    " + formatGetal(afvoer) + " L tank");
  r.push("");

  var tier = advies.tiers[advies.aanbevolen];
  r.push("AANBEVOLEN PAKKET: " + tier.naam.toUpperCase() + " — ca. €" + formatGetal(tier.totaal) + " (indicatief)");
  advies.componenten.forEach(function (c) {
    var item = c.tiers[advies.aanbevolen];
    if (!item || item.naam === "—") return;
    r.push("  - " + c.label + ": " + item.naam + (item.prijs > 0 ? " (≈ €" + formatGetal(item.prijs) + ")" : ""));
  });
  r.push("");
  r.push("Prijzen indicatief (prijspeil 2026) — tip: 1 liter water = 1 kg gewicht.");
  return r.join("\n");
}

/* ---------- Reset ---------- */

function beginOpnieuw() {
  document.querySelectorAll('input[name="gezelschap"]').forEach(function (i) { i.checked = false; });
  document.getElementById("huisdier").checked = false;
  document.querySelectorAll('.check-lijst input[type="checkbox"]').forEach(function (cb) {
    cb.checked = (cb.getAttribute("data-liter") !== "10"); // douche standaard uit
  });
  document.querySelectorAll('input[name="periode"]').forEach(function (i) { i.checked = false; });
  document.getElementById("autonomie").value = 1;
  document.getElementById("autonomie-waarde").textContent = AUTONOMIE_STAPPEN[1];
  document.querySelector('input[name="budget"][value="balans"]').checked = true;
  toonFout(document.getElementById("fout-1"), null);
  toonFout(document.getElementById("fout-2"), null);
  laatsteSamenvatting = "";
  gaNaarStap(1);
}

/* ---------- Init ---------- */

document.addEventListener("DOMContentLoaded", function () {
  var slider = document.getElementById("autonomie");
  var waarde = document.getElementById("autonomie-waarde");

  function updateSliderLabel() {
    waarde.textContent = AUTONOMIE_STAPPEN[Number(slider.value)];
  }
  slider.addEventListener("input", updateSliderLabel);
  updateSliderLabel();

  // Reispatroon-kaart stelt autonomie-doel voor
  document.querySelectorAll('input[name="periode"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      if (radio.checked && PERIODE_AUTONOMIE[radio.value] !== undefined) {
        slider.value = PERIODE_AUTONOMIE[radio.value];
        updateSliderLabel();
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
