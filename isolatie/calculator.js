/* ============================================================
   Isolatie & R-waarde Adviseur — camperbouwtools.nl
   5-staps wizard: Seizoen → Busgrootte → Opbouw → Budget → Advies.
   Rekenlogica (R/U) ongewijzigd; advies in drie niveaus.
   Prijzen zijn INDICATIEF (prijspeil 2026).
   ============================================================ */

var ISOLATIE_MATERIALEN = [
  { naam: "PIR / PUR (Polyisocyanurate)", lambda: 0.022 },
  { naam: "Rockwool / steenwol",          lambda: 0.035 },
  { naam: "Glaswol",                      lambda: 0.038 },
  { naam: "XPS (Styrodur)",               lambda: 0.030 },
  { naam: "EPS (Tempex)",                 lambda: 0.038 },
  { naam: "Armaflex / elastomeer",        lambda: 0.034 },
  { naam: "Multiplex / hout",             lambda: 0.130 },
  { naam: "Stalen carrosserie",           lambda: 50.0 },
  { naam: "Luchtlaag (stilstaand)",       lambda: 0.025 },
  { naam: "Zelfgedefinieerd",             lambda: null },
];

var DELEN = ["wand", "dak", "vloer"];
var DEEL_LABEL = { wand: "Wand", dak: "Dak", vloer: "Vloer" };

/* Seizoensprofielen: R-doel + passende startopbouw (materiaalIndex, dikte mm). */
var SEIZOENEN = {
  zomer: {
    naam: "Zomerkamperen", doelR: 1.0,
    lagen: {
      wand:  [{ materiaalIndex: 5, dikte: 19 }],
      dak:   [{ materiaalIndex: 5, dikte: 19 }],
      vloer: [{ materiaalIndex: 3, dikte: 20 }],
    },
  },
  drieseizoenen: {
    naam: "Drie seizoenen", doelR: 1.5,
    lagen: {
      wand:  [{ materiaalIndex: 0, dikte: 30 }],
      dak:   [{ materiaalIndex: 0, dikte: 40 }],
      vloer: [{ materiaalIndex: 3, dikte: 30 }],
    },
  },
  winter: {
    naam: "Winterkamperen", doelR: 2.5,
    lagen: {
      wand:  [{ materiaalIndex: 0, dikte: 50 }],
      dak:   [{ materiaalIndex: 0, dikte: 60 }],
      vloer: [{ materiaalIndex: 3, dikte: 40 }],
    },
  },
};

/* Busgroottes: te isoleren oppervlak per deel (m², schatting). */
var BUSGROOTTES = {
  compact: { naam: "Compacte bus (L1H1)",    m2: { wand: 8,  dak: 4.5, vloer: 4.5 } },
  middel:  { naam: "Middelgrote bus (L2H2)", m2: { wand: 12, dak: 6.5, vloer: 6.5 } },
  groot:   { naam: "Grote bus (L3H3)",       m2: { wand: 16, dak: 8.5, vloer: 8.5 } },
};

/* ---------- Rekenlogica (uit spec, ongewijzigd) ---------- */

function laagR(dikte_mm, lambda) {
  return (dikte_mm / 1000) / lambda;
}
function totaalR(lagen) {
  return lagen.reduce(function (sum, l) { return sum + laagR(l.dikte, l.lambda); }, 0);
}
function uWaarde(R_totaal) {
  return 1 / (0.13 + R_totaal + 0.04); // Rsi + Rse oppervlakteweerstand
}

function rKwaliteit(R) {
  if (R < 0.8) return { klasse: "is-danger", label: "Onvoldoende" };
  if (R < 1.5) return { klasse: "is-warning", label: "Matig" };
  if (R < 2.5) return { klasse: "is-success", label: "Goed" };
  return { klasse: "is-excellent", label: "Uitstekend" };
}

/* ---------- Adviesmotor ---------- */

function bolZoek(tekst, sleutel) {
  // Centrale affiliate-hook uit shared.js (winkelLink), zodat je partner-id op één plek staat.
  // Met sleutel wordt het een directe productlink uit de catalogus (PRODUCTEN).
  if (typeof winkelLink === "function") return winkelLink(tekst, sleutel);
  return "https://www.bol.com/nl/nl/s/?searchtext=" + encodeURIComponent(tekst);
}
function afrondPrijs(n) { return Math.round(n / 5) * 5; }

/* Benodigde dikte (mm) om doelR te halen met materiaal-lambda, in stappen van 10. */
function dikteVoorDoel(doelR, lambda) {
  return Math.ceil((doelR * lambda * 1000) / 10) * 10;
}

/* Armaflex-maten: enkele laag waar mogelijk, anders gestapeld. */
function armaflexKeuze(doelR) {
  var benodigd = doelR * 0.034 * 1000;
  var maten = [19, 25, 32, 50];
  for (var i = 0; i < maten.length; i++) {
    if (maten[i] >= benodigd) return { mm: maten[i], spec: maten[i] + " mm · zelfklevend" };
  }
  var rest = benodigd - 50;
  for (var j = 0; j < maten.length; j++) {
    if (maten[j] >= rest) return { mm: 50 + maten[j], spec: "50 + " + maten[j] + " mm · 2 lagen · zelfklevend" };
  }
  return { mm: 100, spec: "2× 50 mm · 2 lagen · zelfklevend" };
}

/* behoefte = { doelR, m2: {wand,dak,vloer}, budgetVoorkeur } */
function bouwIsolatieAdvies(behoefte) {
  var m2wd = behoefte.m2.wand + behoefte.m2.dak;
  var m2vloer = behoefte.m2.vloer;
  var epsDikte = dikteVoorDoel(behoefte.doelR, 0.038);
  var pirDikte = dikteVoorDoel(behoefte.doelR, 0.022);
  var arma = armaflexKeuze(behoefte.doelR);
  var componenten = [];

  componenten.push({
    sleutel: "wanddak", icoon: "lagen", label: "Wand- & dakisolatie",
    waarom: "Gedimensioneerd op jouw doel van R ≥ " + formatGetal(behoefte.doelR, 1) + " voor ± " +
            formatGetal(m2wd, 1) + " m² wand en dak. PIR geeft de meeste isolatie per centimeter; Armaflex volgt elke ronding en is meteen dampdicht.",
    tiers: {
      goed: { naam: "EPS (tempex) platen " + epsDikte + "mm", spec: formatGetal(m2wd, 1) + " m² · λ 0,038 · let op condens",
              prijs: afrondPrijs(m2wd * (epsDikte / 10) * 2.0), url: bolZoek("EPS isolatieplaat " + epsDikte + "mm") },
      beter: { naam: "PIR isolatieplaten " + pirDikte + "mm", spec: formatGetal(m2wd, 1) + " m² · λ 0,022 · alu-cachering",
              prijs: afrondPrijs(m2wd * (pirDikte / 10) * 3.5), url: bolZoek("PIR isolatieplaat " + pirDikte + "mm") },
      best: { naam: "Armaflex AF/XG " + arma.spec.split(" ·")[0], spec: formatGetal(m2wd, 1) + " m² · " + arma.spec,
              prijs: afrondPrijs(m2wd * arma.mm * 0.65),
              url: bolZoek("Armaflex " + Math.min(arma.mm, 50) + "mm zelfklevend rol",
                           arma.mm === 19 ? "armaflex-19-rol" : null) },
    },
  });

  componenten.push({
    sleutel: "vloer", icoon: "vloer", label: "Vloerisolatie (drukvast)",
    waarom: "De vloer vraagt drukvast materiaal — XPS draagt je vloerplaat zonder in te zakken. Voor ± " +
            formatGetal(m2vloer, 1) + " m².",
    tiers: {
      goed: { naam: "XPS platen 20mm", spec: formatGetal(m2vloer, 1) + " m² · drukvast",
              prijs: afrondPrijs(m2vloer * 2 * 3.0), url: bolZoek("XPS isolatieplaat 20mm") },
      beter: { naam: "XPS platen 30mm", spec: formatGetal(m2vloer, 1) + " m² · drukvast",
              prijs: afrondPrijs(m2vloer * 3 * 3.0), url: bolZoek("XPS isolatieplaat 30mm") },
      best: { naam: "XPS platen 40mm", spec: formatGetal(m2vloer, 1) + " m² · drukvast",
              prijs: afrondPrijs(m2vloer * 4 * 3.0), url: bolZoek("XPS isolatieplaat 40mm") },
    },
  });

  componenten.push({
    sleutel: "bevestiging", icoon: "tape", label: "Lijm & tape",
    waarom: "Naden en kieren zijn warmtelekken: goed afplakken telt bijna net zo zwaar als de platen zelf.",
    tiers: {
      goed: { naam: "Contactlijm (spuitbus)", spec: "voor EPS/XPS-platen",
              prijs: 15, url: bolZoek("contactlijm spuitbus isolatie") },
      beter: { naam: "Contactlijm + alu-tape", spec: "naden dampdicht afplakken",
              prijs: 35, url: bolZoek("aluminium tape isolatie 50mm") },
      best: { naam: "Armaflex ACE tape 50mm + reiniger", spec: "naadloos & dampdicht afwerken",
              prijs: 40, url: bolZoek("Armaflex ACE tape 50mm zelfklevend", "armaflex-tape") },
    },
  });

  componenten.push({
    sleutel: "afwerking", icoon: "schild", label: "Koudebrug & cabine",
    waarom: "Het grootste warmtelek zit vaak vóórin: de cabineramen. Thermomatten schelen 's winters merkbaar — bij Best meegerekend, bij de rest optioneel.",
    optioneel: true,
    tiers: {
      goed: { naam: "—", spec: "optioneel", prijs: 0, url: null },
      beter: { naam: "Dampremmende folie (optioneel)", spec: "tegen condens achter de bekleding", prijs: 0, url: bolZoek("dampremmende folie camper") },
      best: { naam: "Thermomatten cabine (set)", spec: "isolerende raammatten · maatwerk", prijs: 85, url: bolZoek("thermomatten camper cabine") },
    },
  });

  function totaal(niveau) {
    return componenten.reduce(function (s, c) { return s + (c.tiers[niveau] ? c.tiers[niveau].prijs : 0); }, 0);
  }
  var tiers = {
    goed: { naam: "Goed", tagline: "Instap — goedkoop, maar let op condens", totaal: totaal("goed") },
    beter: { naam: "Beter", tagline: "Degelijk — PIR: meeste R per cm & euro", totaal: totaal("beter") },
    best: { naam: "Best", tagline: "Premium — Armaflex: naadloos & dampdicht", totaal: totaal("best") },
  };
  var aanbevolen = { prijs: "goed", balans: "beter", kwaliteit: "best" }[behoefte.budgetVoorkeur] || "beter";

  return { componenten: componenten, tiers: tiers, aanbevolen: aanbevolen };
}

/* ---------- SVG-iconen (statische strings) ---------- */

var ICONEN = {
  lagen:  '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="vul" d="m12 2 9 5-9 5-9-5z"/><path d="m12 2 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/></svg>',
  vloer:  '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="vul" x="3" y="14" width="18" height="6" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/><path d="M3 10h18M3 6h18"/></svg>',
  tape:   '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle class="vul" cx="10" cy="12" r="7"/><circle cx="10" cy="12" r="7"/><circle cx="10" cy="12" r="2.5"/><path class="accent" d="M17 14h5"/></svg>',
  schild: '<svg class="icon icon-sm product-icoon" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="vul" d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path class="accent" d="m9 12 2 2 4-4.5"/></svg>',
};

/* ---------- Laagrijen (UI, ongewijzigd patroon) ---------- */

function maakLaagRij(preset) {
  var rij = document.createElement("div");
  rij.className = "rij rij--isolatie";

  var materiaal = document.createElement("select");
  materiaal.className = "rij-materiaal";
  materiaal.setAttribute("aria-label", "Materiaal");
  ISOLATIE_MATERIALEN.forEach(function (m, i) {
    var opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = m.naam;
    materiaal.appendChild(opt);
  });

  var dikte = document.createElement("input");
  dikte.type = "number";
  dikte.className = "rij-dikte";
  dikte.min = "0";
  dikte.step = "1";
  dikte.placeholder = "mm";
  dikte.setAttribute("inputmode", "numeric");
  dikte.setAttribute("aria-label", "Dikte in mm");

  var lambda = document.createElement("input");
  lambda.type = "number";
  lambda.className = "rij-lambda";
  lambda.min = "0";
  lambda.step = "0.001";
  lambda.setAttribute("aria-label", "Lambda W/(m·K)");

  function syncLambda() {
    var m = ISOLATIE_MATERIALEN[Number(materiaal.value)];
    if (m.lambda === null) {
      lambda.readOnly = false;
      lambda.placeholder = "λ";
      lambda.value = "";
    } else {
      lambda.readOnly = true;
      lambda.value = m.lambda;
    }
  }
  materiaal.addEventListener("change", syncLambda);

  var verwijder = document.createElement("button");
  verwijder.type = "button";
  verwijder.className = "btn-verwijder";
  verwijder.setAttribute("aria-label", "Verwijder laag");
  verwijder.textContent = "×";
  verwijder.addEventListener("click", function () { rij.remove(); });

  rij.appendChild(materiaal);
  rij.appendChild(dikte);
  rij.appendChild(lambda);
  rij.appendChild(verwijder);

  if (preset) {
    materiaal.value = String(preset.materiaalIndex != null ? preset.materiaalIndex : 0);
    if (preset.dikte != null) dikte.value = preset.dikte;
  }
  syncLambda();
  return rij;
}

function leesLagen(deel) {
  var lagen = [];
  var bevatStaal = false;
  document.querySelectorAll('[data-lijst="' + deel + '"] .rij').forEach(function (rij) {
    var idx = Number(rij.querySelector(".rij-materiaal").value);
    var m = ISOLATIE_MATERIALEN[idx];
    var lambda = m.lambda !== null ? m.lambda : parseGetal(rij.querySelector(".rij-lambda").value);
    var dikte = parseGetal(rij.querySelector(".rij-dikte").value);
    if (lambda !== null && lambda > 0 && dikte !== null && dikte > 0) {
      lagen.push({ lambda: lambda, dikte: dikte });
      if (m.lambda === 50.0) bevatStaal = true;
    }
  });
  return { lagen: lagen, bevatStaal: bevatStaal };
}

/* ---------- Seizoen-prefill ---------- */

var laatstToegepastSeizoen = null;

function gekozenSeizoen() {
  var sel = document.querySelector('input[name="seizoen"]:checked');
  return sel ? sel.value : null;
}

function pasSeizoenToe(sleutel) {
  var s = SEIZOENEN[sleutel];
  if (!s) return;
  DELEN.forEach(function (deel) {
    var lijst = document.querySelector('[data-lijst="' + deel + '"]');
    lijst.innerHTML = "";
    s.lagen[deel].forEach(function (laag) { lijst.appendChild(maakLaagRij(laag)); });
  });
  laatstToegepastSeizoen = sleutel;
}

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

function valideerStap(n) {
  if (n === 1) {
    var fout1 = document.getElementById("fout-1");
    if (!gekozenSeizoen()) {
      toonFout(fout1, "Kies eerst je reisseizoen — dat bepaalt je isolatiedoel.");
      return false;
    }
    toonFout(fout1, null);
    return true;
  }
  if (n === 2) {
    var fout2 = document.getElementById("fout-2");
    if (!document.querySelector('input[name="busgrootte"]:checked')) {
      toonFout(fout2, "Kies je busgrootte, dan weten we hoeveel vierkante meter je isoleert.");
      return false;
    }
    toonFout(fout2, null);
    return true;
  }
  if (n === 3) {
    var fout3 = document.getElementById("fout-3");
    var gevonden = DELEN.some(function (deel) { return leesLagen(deel).lagen.length > 0; });
    if (!gevonden) {
      toonFout(fout3, "Voeg minstens één laag toe (met materiaal en dikte) bij wand, dak of vloer.");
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
    var seizoen = gekozenSeizoen();
    if (seizoen !== laatstToegepastSeizoen) pasSeizoenToe(seizoen);
  }
  if (huidigeStap === 4) {
    toonAdvies();
  }
  gaNaarStap(huidigeStap + 1);
}

/* ---------- Tabs ---------- */

function activeerTab(naam) {
  document.querySelectorAll(".tab-knop").forEach(function (knop) {
    var actief = knop.getAttribute("data-tab") === naam;
    knop.classList.toggle("active", actief);
    knop.setAttribute("aria-selected", actief ? "true" : "false");
  });
  document.querySelectorAll(".tab-paneel").forEach(function (paneel) {
    paneel.hidden = paneel.getAttribute("data-paneel") !== naam;
  });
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
    html += '<li class="product-item">' + (ICONEN[c.icoon] || ICONEN.lagen) + "<div>" +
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
  var seizoen = SEIZOENEN[gekozenSeizoen()];
  var grootte = BUSGROOTTES[document.querySelector('input[name="busgrootte"]:checked').value];
  var budget = document.querySelector('input[name="budget"]:checked').value;
  var doelR = seizoen.doelR;

  /* R/U per deel */
  var delen = {};
  var bevatStaal = false;
  var onderDoel = [];
  DELEN.forEach(function (deel) {
    var data = leesLagen(deel);
    if (data.lagen.length === 0) { delen[deel] = null; return; }
    var R = totaalR(data.lagen);
    delen[deel] = { R: R, U: uWaarde(R), n: data.lagen.length, kw: rKwaliteit(R) };
    if (data.bevatStaal) bevatStaal = true;
    if (R < doelR) onderDoel.push(deel);
  });

  var advies = bouwIsolatieAdvies({ doelR: doelR, m2: grootte.m2, budgetVoorkeur: budget });

  document.getElementById("advies-intro").textContent =
    "Op basis van " + seizoen.naam.toLowerCase() + " (doel R ≥ " + formatGetal(doelR, 1) + ") en een " +
    grootte.naam.toLowerCase() + ". Dit doet jouw opbouw — en dit zou je kunnen kopen.";

  /* Spec-chips */
  var chips = specChip("Doel", "R ≥ " + formatGetal(doelR, 1));
  DELEN.forEach(function (deel) {
    chips += specChip(DEEL_LABEL[deel], delen[deel] ? "R " + formatGetal(delen[deel].R, 2) : "—");
  });
  document.getElementById("spec-rij").innerHTML = chips;

  /* Per-deel resultaatblokken */
  var deelHtml = "";
  DELEN.forEach(function (deel) {
    var d = delen[deel];
    if (!d) return;
    var haaltDoel = d.R >= doelR;
    var noot;
    if (haaltDoel) {
      noot = "Haalt je seizoensdoel (R ≥ " + formatGetal(doelR, 1) + "). U-waarde: " + formatGetal(d.U, 2) + " W/m²K.";
    } else {
      var extraMm = Math.ceil((doelR - d.R) * 22);
      noot = "Onder je doel van R ≥ " + formatGetal(doelR, 1) + " — nog ± " + extraMm +
             " mm PIR extra nodig. U-waarde: " + formatGetal(d.U, 2) + " W/m²K.";
    }
    deelHtml += '<div class="resultaat-blok ' + (haaltDoel ? d.kw.klasse : "is-warning") + '" style="margin-bottom:0.75rem;">' +
      '<p class="resultaat-label">' + DEEL_LABEL[deel] + " — " + d.n + " laag/lagen · " + d.kw.label + "</p>" +
      '<p class="resultaat-getal" style="font-size:var(--text-2xl);">' + formatGetal(d.R, 2) +
      ' <span class="resultaat-eenheid">m²K/W (R)</span></p>' +
      '<p class="resultaat-noot">' + noot + "</p></div>";
  });
  document.getElementById("deel-resultaten").innerHTML = deelHtml;

  /* Meldingen */
  var meldingen = "";
  if (onderDoel.length === 0) {
    meldingen += melding("is-success", "<strong>Mooi:</strong> alle ingevulde delen halen je seizoensdoel. Ter vergelijking: een nieuwbouwwoning zit op Rc ≈ 3,5 — in een camper is jouw doel realistisch en comfortabel.");
  } else {
    meldingen += melding("is-warning", "<strong>Nog niet op doel:</strong> " + onderDoel.map(function (d) { return DEEL_LABEL[d].toLowerCase(); }).join(", ") +
      ". Dikkere isolatie of een materiaal met lagere λ (zoals PIR) brengt je erbovenop — zie de pakketten hieronder.");
  }
  if (bevatStaal) {
    meldingen += melding("is-danger", "<strong>Thermische brug:</strong> je rekent stalen carrosserie mee. De R-waarde is theoretisch — in de praktijk verlies je warmte via de constructie en ontstaat condens. Gebruik isolerende tapes en minimaliseer contact tussen isolatie en metaal.");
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

  laatsteSamenvatting = bouwSamenvatting(seizoen, grootte, doelR, delen, advies);
}

function bouwSamenvatting(seizoen, grootte, doelR, delen, advies) {
  var r = [];
  r.push("CAMPER-ISOLATIE ADVIES — camperbouwtools.nl");
  r.push("============================================");
  r.push("");
  r.push("Seizoen:   " + seizoen.naam + " (doel R >= " + formatGetal(doelR, 1) + ")");
  r.push("Bus:       " + grootte.naam);
  r.push("");
  DELEN.forEach(function (deel) {
    var d = delen[deel];
    if (!d) return;
    r.push(DEEL_LABEL[deel] + ":  R " + formatGetal(d.R, 2) + " m²K/W · U " + formatGetal(d.U, 2) +
      " W/m²K — " + (d.R >= doelR ? "haalt doel" : "ONDER DOEL"));
  });
  r.push("");

  var tier = advies.tiers[advies.aanbevolen];
  r.push("AANBEVOLEN PAKKET: " + tier.naam.toUpperCase() + " — ca. €" + formatGetal(tier.totaal) + " (indicatief)");
  advies.componenten.forEach(function (c) {
    var item = c.tiers[advies.aanbevolen];
    if (!item || item.naam === "—") return;
    r.push("  - " + c.label + ": " + item.naam + (item.prijs > 0 ? " (≈ €" + formatGetal(item.prijs) + ")" : ""));
  });
  r.push("");
  r.push("Prijzen indicatief (prijspeil 2026) — controleer altijd je eigen maten.");
  return r.join("\n");
}

/* ---------- Reset ---------- */

function beginOpnieuw() {
  document.querySelectorAll('input[name="seizoen"]').forEach(function (i) { i.checked = false; });
  document.querySelectorAll('input[name="busgrootte"]').forEach(function (i) { i.checked = false; });
  document.querySelector('input[name="budget"][value="balans"]').checked = true;
  DELEN.forEach(function (deel) {
    document.querySelector('[data-lijst="' + deel + '"]').innerHTML = "";
  });
  activeerTab("wand");
  toonFout(document.getElementById("fout-1"), null);
  toonFout(document.getElementById("fout-2"), null);
  toonFout(document.getElementById("fout-3"), null);
  laatstToegepastSeizoen = null;
  laatsteSamenvatting = "";
  gaNaarStap(1);
}

/* ---------- Init ---------- */

document.addEventListener("DOMContentLoaded", function () {
  // Tabs
  document.querySelectorAll(".tab-knop").forEach(function (knop) {
    knop.addEventListener("click", function () { activeerTab(knop.getAttribute("data-tab")); });
  });

  // Toevoeg-knoppen
  document.querySelectorAll("[data-add]").forEach(function (knop) {
    var deel = knop.getAttribute("data-add");
    knop.addEventListener("click", function () {
      document.querySelector('[data-lijst="' + deel + '"]').appendChild(maakLaagRij(null));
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
