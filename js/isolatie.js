/* ============================================================
   Isolatie & R-waarde Adviseur — 5 stappen:
   Seizoen → Busgrootte → Opbouw → Budget → Advies.
   Review nov 2026:
   - Luchtlaag werd als materiaal met λ 0,025 gerekend (50 mm → R 2,0).
     Een stilstaande luchtspouw heeft volgens EN ISO 6946 een vaste
     R die bij ≥ 25 mm niet verder stijgt (± 0,18). Nu via tabel.
   - Overgangsweerstanden per deel (dak 0,10 / wand 0,13 / vloer 0,17).
   - Vergelijking nieuwbouwwoning bijgewerkt naar Rc 4,7 (gevel).
   ============================================================ */
if (typeof t !== "function") { var t = function (nl) { return nl; }; }
if (typeof formatGetal !== "function") { var formatGetal = function (n, d) { return Number(n).toFixed(d || 0); }; }

var ISOLATIE_MATERIALEN = [
  { naam: "PIR / PUR", lambda: 0.022 },
  { naam: t("Steenwol", "Rock wool"), lambda: 0.035 },
  { naam: t("Glaswol", "Glass wool"), lambda: 0.036 },
  { naam: "XPS (Styrodur)", lambda: 0.033 },
  { naam: "EPS", lambda: 0.036 },
  { naam: t("Armaflex / elastomeer", "Armaflex / elastomeric foam"), lambda: 0.034 },
  { naam: t("Multiplex / hout", "Plywood / wood"), lambda: 0.13 },
  { naam: t("Stalen carrosserie", "Steel body panel"), lambda: 50.0 },
  { naam: t("Luchtspouw (stilstaand)", "Air gap (still)"), lucht: true },
  { naam: t("Schapenwol", "Sheep's wool"), lambda: 0.038 },
  { naam: t("Zelf invullen (λ)", "Custom (λ)"), lambda: null },
];
var IDX_LUCHT = 8;

var DELEN = ["wand", "dak", "vloer"];
var DEEL_LABEL = { wand: t("Wand", "Wall"), dak: t("Dak", "Roof"), vloer: t("Vloer", "Floor") };
/* Rsi + Rse (EN ISO 6946): warmtestroom omhoog, horizontaal, omlaag. */
var OVERGANG = { dak: 0.10 + 0.04, wand: 0.13 + 0.04, vloer: 0.17 + 0.04 };

var SEIZOENEN = {
  zomer:         { naam: t("Zomerkamperen", "Summer camping"), doelR: 1.0, lagen: { wand: [{ materiaalIndex: 5, dikte: 19 }], dak: [{ materiaalIndex: 5, dikte: 19 }], vloer: [{ materiaalIndex: 3, dikte: 20 }] } },
  drieseizoenen: { naam: t("Drie seizoenen", "Three seasons"), doelR: 1.5, lagen: { wand: [{ materiaalIndex: 0, dikte: 30 }], dak: [{ materiaalIndex: 0, dikte: 40 }], vloer: [{ materiaalIndex: 3, dikte: 30 }] } },
  winter:        { naam: t("Winterkamperen", "Winter camping"), doelR: 2.5, lagen: { wand: [{ materiaalIndex: 0, dikte: 50 }], dak: [{ materiaalIndex: 0, dikte: 60 }], vloer: [{ materiaalIndex: 3, dikte: 50 }] } },
};
var BUSGROOTTES = {
  compact: { naam: t("Compacte bus (L1H1)", "Compact van (L1H1)"), m2: { wand: 8, dak: 4.5, vloer: 4.5 } },
  middel:  { naam: t("Middelgrote bus (L2H2)", "Mid-size van (L2H2)"), m2: { wand: 12, dak: 6.5, vloer: 6.5 } },
  groot:   { naam: t("Grote bus (L3H3)", "Large van (L3H3)"), m2: { wand: 16, dak: 8.5, vloer: 8.5 } },
};

/* ---------- Rekenlogica ---------- */
/* Luchtspouw, niet geventileerd (EN ISO 6946, tabel 8, horizontale stroom). */
function rLuchtspouw(mm) {
  var tabel = [[0, 0], [5, 0.11], [7, 0.13], [10, 0.15], [15, 0.17], [25, 0.18]];
  if (mm >= 25) return 0.18;
  for (var i = 1; i < tabel.length; i++) {
    if (mm <= tabel[i][0]) {
      var a = tabel[i - 1], b = tabel[i];
      return a[1] + (b[1] - a[1]) * (mm - a[0]) / (b[0] - a[0]);
    }
  }
  return 0.18;
}
function laagR(laag) { return laag.lucht ? rLuchtspouw(laag.dikte) : (laag.dikte / 1000) / laag.lambda; }
function totaalR(lagen) { return lagen.reduce(function (s, l) { return s + laagR(l); }, 0); }
function uWaarde(R, deel) { return 1 / ((OVERGANG[deel] || OVERGANG.wand) + R); }
function rKwaliteit(R) {
  if (R < 0.8) return { klasse: "is-danger", label: t("Onvoldoende", "Poor") };
  if (R < 1.5) return { klasse: "is-warning", label: t("Matig", "Fair") };
  if (R < 2.5) return { klasse: "is-success", label: t("Goed", "Good") };
  return { klasse: "is-excellent", label: t("Uitstekend", "Excellent") };
}
function dikteVoorDoel(doelR, lambda) { return Math.ceil((doelR * lambda * 1000) / 10) * 10; }
function armaflexKeuze(doelR) {
  var nodig = doelR * 0.034 * 1000, maten = [19, 25, 32, 50];
  for (var i = 0; i < maten.length; i++) if (maten[i] >= nodig) return { mm: maten[i], spec: maten[i] + t(" mm · zelfklevend", " mm · self-adhesive") };
  for (var j = 0; j < maten.length; j++) if (maten[j] >= nodig - 50) return { mm: 50 + maten[j], spec: "50 + " + maten[j] + t(" mm · 2 lagen · zelfklevend", " mm · 2 layers · self-adhesive") };
  return { mm: 100, spec: t("2× 50 mm · 2 lagen", "2× 50 mm · 2 layers") };
}
function afrondPrijsI(n) { return Math.round(n / 5) * 5; }

function bouwIsolatieAdvies(b) {
  var m2wd = b.m2.wand + b.m2.dak, m2v = b.m2.vloer;
  var eps = dikteVoorDoel(b.doelR, 0.036), pir = dikteVoorDoel(b.doelR, 0.022), arma = armaflexKeuze(b.doelR);
  var xps = Math.min(60, dikteVoorDoel(Math.min(b.doelR, 1.6), 0.033));
  var c = [];
  c.push({
    sleutel: "wanddak", label: t("Wand- en dakisolatie", "Wall and roof insulation"),
    waarom: t("Gedimensioneerd op jouw doel van R ≥ ", "Sized for your target of R ≥ ") + formatGetal(b.doelR, 1) + t(" voor ± ", " for about ") + formatGetal(m2wd, 1) +
            t(" m² wand en dak. PIR geeft de meeste isolatie per centimeter; Armaflex volgt elke ronding en is meteen dampdicht.", " m² of wall and roof. PIR gives the most insulation per centimetre; Armaflex follows every curve and is vapour-tight straight away."),
    tiers: {
      goed: { naam: t("EPS-platen ", "EPS boards ") + eps + " mm", spec: formatGetal(m2wd, 1) + t(" m² · λ 0,036 · dampscherm nodig", " m² · λ 0.036 · needs a vapour barrier"),
              prijs: afrondPrijsI(m2wd * (eps / 10) * 2.0), zoek: t("EPS isolatieplaat ", "EPS insulation board ") + eps + "mm" },
      beter: { naam: t("PIR-platen ", "PIR boards ") + pir + " mm", spec: formatGetal(m2wd, 1) + t(" m² · λ 0,022 · aluminium toplaag", " m² · λ 0.022 · foil faced"),
              prijs: afrondPrijsI(m2wd * (pir / 10) * 3.5), zoek: t("PIR isolatieplaat ", "PIR insulation board ") + pir + "mm" },
      best: { naam: "Armaflex AF/XG " + arma.spec.split(" ·")[0], spec: formatGetal(m2wd, 1) + " m² · " + arma.spec,
              prijs: afrondPrijsI(m2wd * arma.mm * 0.65), zoek: "Armaflex " + Math.min(arma.mm, 50) + "mm", sleutel: arma.mm === 19 ? "armaflex-19-rol" : arma.mm === 32 ? "armaflex-32" : null },
    },
  });
  c.push({
    sleutel: "vloer", label: t("Vloerisolatie (drukvast)", "Floor insulation (load-bearing)"),
    waarom: t("De vloer vraagt drukvast materiaal: XPS draagt je vloerplaat zonder in te zakken. Voor ± ", "The floor needs load-bearing material: XPS carries your floor board without compressing. For about ") + formatGetal(m2v, 1) + " m².",
    tiers: {
      goed: { naam: t("XPS-platen 20 mm", "XPS boards 20 mm"), spec: formatGetal(m2v, 1) + t(" m² · drukvast", " m² · load-bearing"), prijs: afrondPrijsI(m2v * 6), zoek: t("XPS isolatieplaat 20mm", "XPS insulation board 20mm") },
      beter: { naam: t("XPS-platen ", "XPS boards ") + Math.max(30, xps - 10) + " mm", spec: formatGetal(m2v, 1) + t(" m² · drukvast", " m² · load-bearing"), prijs: afrondPrijsI(m2v * Math.max(30, xps - 10) / 10 * 3), zoek: t("XPS isolatieplaat ", "XPS insulation board ") + Math.max(30, xps - 10) + "mm" },
      best: { naam: t("XPS-platen ", "XPS boards ") + Math.max(40, xps) + " mm", spec: formatGetal(m2v, 1) + t(" m² · drukvast", " m² · load-bearing"), prijs: afrondPrijsI(m2v * Math.max(40, xps) / 10 * 3), zoek: t("XPS isolatieplaat ", "XPS insulation board ") + Math.max(40, xps) + "mm" },
    },
  });
  c.push({
    sleutel: "bevestiging", label: t("Lijm en tape", "Adhesive and tape"),
    waarom: t("Naden en kieren zijn warmtelekken en condensplekken: goed afplakken telt bijna net zo zwaar als de platen zelf.", "Seams and gaps leak heat and collect condensation: taping them properly matters almost as much as the boards."),
    tiers: {
      goed: { naam: t("Contactlijm (spuitbus)", "Contact adhesive (spray)"), spec: t("voor EPS- en XPS-platen", "for EPS and XPS boards"), prijs: 15, zoek: t("contactlijm spuitbus isolatie", "spray contact adhesive insulation") },
      beter: { naam: t("Contactlijm + tesa-aluminiumtape 50 mm", "Contact adhesive + tesa aluminium tape 50 mm"), spec: t("naden dampdicht afplakken (link: de tape)", "seal seams vapour-tight (link: the tape)"), prijs: 35, zoek: "tesa aluminiumtape 50mm", sleutel: "tesa-alutape-50" },
      best: { naam: t("Armaflex-tape 50 mm + reiniger", "Armaflex tape 50 mm + cleaner"), spec: t("dampdicht, zonder naden", "vapour-tight, no gaps"), prijs: 40, zoek: "Armaflex tape 50mm", sleutel: "armaflex-tape" },
    },
  });
  c.push({
    sleutel: "afwerking", label: t("Cabine en koudebruggen", "Cab and thermal bridges"), optioneel: true,
    waarom: t("Het grootste warmtelek zit voorin: de cabineramen. Thermomatten schelen 's winters merkbaar.", "The biggest heat leak is up front: the cab windows. Thermal screens make a noticeable difference in winter."),
    tiers: {
      goed: { naam: "—", spec: "", prijs: 0 },
      beter: { naam: t("Dampremmende folie (optioneel)", "Vapour barrier film (optional)"), spec: t("tegen condens achter de bekleding", "against condensation behind the lining"), prijs: 0, zoek: t("dampremmende folie", "vapour barrier film") },
      best: { naam: t("Thermomatten cabine (set)", "Cab thermal screens (set)"), spec: t("isolerende raammatten op maat", "insulated window covers to size"), prijs: 85, zoek: t("thermomatten camper cabine", "thermal screens campervan cab") },
    },
  });
  function totaal(n) { return c.reduce(function (s, x) { return s + (x.tiers[n] ? x.tiers[n].prijs : 0); }, 0); }
  return {
    componenten: c,
    tiers: {
      goed: { naam: t("Goed", "Good"), tagline: t("Instap: goedkoop, let op condens", "Entry: cheap, watch for condensation"), totaal: totaal("goed") },
      beter: { naam: t("Beter", "Better"), tagline: t("Degelijk: PIR, meeste R per cm", "Solid: PIR, most R per cm"), totaal: totaal("beter") },
      best: { naam: "Best", tagline: t("Premium: Armaflex, dampdicht zonder naden", "Premium: Armaflex, vapour-tight without gaps"), totaal: totaal("best") },
    },
    aanbevolen: { prijs: "goed", balans: "beter", kwaliteit: "best" }[b.budgetVoorkeur] || "beter",
  };
}

/* ---------- Laagrijen ---------- */
function maakLaagRij(preset) {
  var rij = document.createElement("div");
  rij.className = "rij rij--isolatie";
  var opties = ISOLATIE_MATERIALEN.map(function (m, i) { return '<option value="' + i + '">' + m.naam + "</option>"; }).join("");
  rij.innerHTML = '<select class="rij-materiaal" aria-label="' + t("Materiaal", "Material") + '">' + opties + "</select>" +
    '<input type="number" class="rij-dikte" min="0" step="1" inputmode="numeric" placeholder="mm" aria-label="' + t("Dikte in mm", "Thickness in mm") + '">' +
    '<input type="number" class="rij-lambda" min="0" step="0.001" aria-label="' + t("Lambda in W/(m·K)", "Lambda in W/(m·K)") + '">' +
    '<button type="button" class="btn-verwijder" aria-label="' + t("Verwijder laag", "Remove layer") + '"><svg class="kruis" aria-hidden="true" focusable="false"><use href="#kruis"/></svg></button>';
  var sel = rij.querySelector(".rij-materiaal"), lambda = rij.querySelector(".rij-lambda");
  function sync() {
    var m = ISOLATIE_MATERIALEN[Number(sel.value)];
    if (m.lucht) { lambda.readOnly = true; lambda.value = ""; lambda.placeholder = "R ≤ 0,18"; }
    else if (m.lambda === null) { lambda.readOnly = false; lambda.value = ""; lambda.placeholder = "λ"; }
    else { lambda.readOnly = true; lambda.value = m.lambda; }
  }
  sel.addEventListener("change", sync);
  rij.querySelector(".btn-verwijder").addEventListener("click", function () { rij.remove(); });
  if (preset) { sel.value = String(preset.materiaalIndex || 0); if (preset.dikte != null) rij.querySelector(".rij-dikte").value = preset.dikte; }
  sync();
  return rij;
}
function leesLagen(deel) {
  var lagen = [], staal = false;
  document.querySelectorAll('[data-lijst="' + deel + '"] .rij').forEach(function (rij) {
    var m = ISOLATIE_MATERIALEN[Number(rij.querySelector(".rij-materiaal").value)];
    var dikte = parseGetal(rij.querySelector(".rij-dikte").value);
    if (dikte === null || dikte <= 0) return;
    if (m.lucht) { lagen.push({ lucht: true, dikte: dikte }); return; }
    var lambda = m.lambda !== null ? m.lambda : parseGetal(rij.querySelector(".rij-lambda").value);
    if (lambda !== null && lambda > 0) { lagen.push({ lambda: lambda, dikte: dikte }); if (m.lambda === 50.0) staal = true; }
  });
  return { lagen: lagen, bevatStaal: staal };
}

/* ---------- Wizard ---------- */
var laatstToegepastSeizoen = null, laatsteSamenvatting = "", wizard;
function gekozenSeizoen() { var s = document.querySelector('input[name="seizoen"]:checked'); return s ? s.value : null; }
function pasSeizoenToe(k) {
  DELEN.forEach(function (deel) {
    var lijst = document.querySelector('[data-lijst="' + deel + '"]');
    lijst.innerHTML = "";
    SEIZOENEN[k].lagen[deel].forEach(function (l) { lijst.appendChild(maakLaagRij(l)); });
  });
  laatstToegepastSeizoen = k;
}
function activeerTab(naam) {
  document.querySelectorAll(".tab-knop").forEach(function (k) { var a = k.getAttribute("data-tab") === naam; k.classList.toggle("active", a); k.setAttribute("aria-selected", String(a)); k.tabIndex = a ? 0 : -1; });
  document.querySelectorAll(".tab-paneel").forEach(function (p) { p.hidden = p.getAttribute("data-paneel") !== naam; });
}

function toonAdvies() {
  var s = SEIZOENEN[gekozenSeizoen()];
  var g = BUSGROOTTES[document.querySelector('input[name="busgrootte"]:checked').value];
  var doelR = s.doelR, delen = {}, staal = false, onder = [];
  DELEN.forEach(function (deel) {
    var d = leesLagen(deel);
    if (!d.lagen.length) { delen[deel] = null; return; }
    var R = totaalR(d.lagen);
    delen[deel] = { R: R, U: uWaarde(R, deel), n: d.lagen.length, kw: rKwaliteit(R) };
    if (d.bevatStaal) staal = true;
    if (R < doelR) onder.push(deel);
  });
  var advies = bouwIsolatieAdvies({ doelR: doelR, m2: g.m2, budgetVoorkeur: document.querySelector('input[name="budget"]:checked').value });

  document.getElementById("advies-intro").textContent = t("Voor ", "For ") + s.naam.toLowerCase() + t(" (doel R ≥ ", " (target R ≥ ") + formatGetal(doelR, 1) + t(") in een ", ") in a ") +
    kleineBeginletter(g.naam) + t(". Dit doet jouw opbouw, en dit zou je kunnen kopen.", ". This is how your build performs, and what you could buy.");
  var chips = specChip(t("Doel", "Target"), "R ≥ " + formatGetal(doelR, 1));
  DELEN.forEach(function (deel) { chips += specChip(DEEL_LABEL[deel], delen[deel] ? "R " + formatGetal(delen[deel].R, 2) : "—"); });
  document.getElementById("spec-rij").innerHTML = chips;

  var html = "";
  DELEN.forEach(function (deel) {
    var d = delen[deel]; if (!d) return;
    var ok = d.R >= doelR;
    var noot = ok ? t("Haalt je doel. U-waarde: ", "Meets your target. U-value: ") + formatGetal(d.U, 2) + " W/m²K."
      : t("Onder je doel: nog ± ", "Below target: about ") + Math.ceil((doelR - d.R) * 22) + t(" mm PIR extra nodig. U-waarde: ", " mm more PIR needed. U-value: ") + formatGetal(d.U, 2) + " W/m²K.";
    html += '<div class="resultaat-blok ' + (ok ? d.kw.klasse : "is-warning") + '"><p class="resultaat-label">' + DEEL_LABEL[deel] + " · " + d.n + t(" laag/lagen · ", " layer(s) · ") + d.kw.label + "</p>" +
      '<p class="resultaat-getal">' + formatGetal(d.R, 2) + ' <span class="resultaat-eenheid">m²K/W</span></p><p class="resultaat-noot">' + noot + "</p></div>";
  });
  document.getElementById("deel-resultaten").innerHTML = html;

  var m = onder.length === 0
    ? melding("is-success", "<strong>" + t("Mooi:", "Nice:") + "</strong> " + t("alle ingevulde delen halen je doel. Ter vergelijking: een nieuwbouwgevel moet in Nederland Rc 4,7 halen; in een bus is jouw doel realistisch en comfortabel.", "every part you entered meets your target. For comparison: a new-build wall in the Netherlands must reach Rc 4.7; in a van your target is realistic and comfortable."))
    : melding("is-warning", "<strong>" + t("Nog niet op doel:", "Not on target yet:") + "</strong> " + onder.map(function (d) { return DEEL_LABEL[d].toLowerCase(); }).join(", ") +
      t(". Dikkere isolatie of een materiaal met een lagere λ (zoals PIR) brengt je erboven.", ". Thicker insulation or a material with a lower λ (such as PIR) gets you there."));
  if (staal) m += melding("is-danger", "<strong>" + t("Koudebrug:", "Thermal bridge:") + "</strong> " + t("staal telt nauwelijks mee als isolatie, maar de stalen ribben en stijlen lekken warmte en geven condens. Plak ze af met isolatietape.", "steel barely counts as insulation, but the steel ribs and pillars leak heat and cause condensation. Cover them with insulating tape."));
  document.getElementById("advies-meldingen").innerHTML = m;
  document.getElementById("tier-grid").innerHTML = rendeerPakketten(advies);
  vulWaaromLijst(document.getElementById("waarom-lijst"), advies.componenten);
  if (typeof bpKoppelPakketten === "function") {
    var U = {}; DELEN.forEach(function (d) { U[d] = delen[d] ? Math.round(delen[d].U * 100) / 100 : null; });
    bpKoppelPakketten("isolatie", advies, {
      kern: [{ label: t("Seizoen", "Season"), waarde: s.naam }].concat(DELEN.filter(function (d) { return delen[d]; }).map(function (d) { return { label: DEEL_LABEL[d], waarde: "R " + formatGetal(delen[d].R, 2) }; })),
      data: { seizoen: gekozenSeizoen(), busgrootte: document.querySelector('input[name="busgrootte"]:checked').value, m2: g.m2, U: U, doelR: doelR },
      kgVan: function (c) { return { wanddak: Math.round((g.m2.wand + g.m2.dak) * 1.2), vloer: Math.round(g.m2.vloer * 1.0), bevestiging: 1 }[c.sleutel] || 0; },
    });
  }

  var r = [t("CAMPER-ISOLATIEADVIES — camperbouwtools.nl", "CAMPER INSULATION PLAN — camperbouwtools.nl"), "",
    t("Seizoen:  ", "Season:   ") + s.naam + " (R ≥ " + formatGetal(doelR, 1) + ")", "Bus:      ".replace("Bus", t("Bus", "Van")) + g.naam, ""];
  DELEN.forEach(function (deel) { var d = delen[deel]; if (d) r.push(DEEL_LABEL[deel] + ": R " + formatGetal(d.R, 2) + " · U " + formatGetal(d.U, 2) + " — " + (d.R >= doelR ? t("op doel", "on target") : t("ONDER DOEL", "BELOW TARGET"))); });
  laatsteSamenvatting = r.concat([""], pakketRegels(advies), ["", t("Indicatief, prijspeil 2026.", "Indicative, 2026 prices.")]).join("\n");
}

function beginOpnieuw() {
  document.querySelectorAll('input[name="seizoen"], input[name="busgrootte"]').forEach(function (i) { i.checked = false; });
  document.querySelector('input[name="budget"][value="balans"]').checked = true;
  DELEN.forEach(function (d) { document.querySelector('[data-lijst="' + d + '"]').innerHTML = ""; });
  activeerTab("wand");
  ["fout-1", "fout-2", "fout-3"].forEach(function (id) { toonFout(document.getElementById(id), null); });
  laatstToegepastSeizoen = null; laatsteSamenvatting = "";
  wizard.ga(1);
}

if (typeof document !== "undefined")
document.addEventListener("DOMContentLoaded", function () {
  var knoppen = Array.prototype.slice.call(document.querySelectorAll(".tab-knop"));
  knoppen.forEach(function (k, i) {
    k.addEventListener("click", function () { activeerTab(k.getAttribute("data-tab")); });
    k.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var n = knoppen[(i + (e.key === "ArrowRight" ? 1 : knoppen.length - 1)) % knoppen.length];
      activeerTab(n.getAttribute("data-tab")); n.focus();
    });
  });
  document.querySelectorAll("[data-add]").forEach(function (k) {
    k.addEventListener("click", function () { var r = maakLaagRij(null); document.querySelector('[data-lijst="' + k.getAttribute("data-add") + '"]').appendChild(r); r.querySelector("select").focus(); });
  });
  wizard = maakWizard({
    totaal: 5, laatsteKnop: t("Toon mijn advies", "Show my plan"),
    valideer: function (n) {
      if (n === 1 && !gekozenSeizoen()) { toonFout(document.getElementById("fout-1"), t("Kies eerst je reisseizoen: dat bepaalt je isolatiedoel.", "Pick your travel season first: it sets your insulation target.")); return false; }
      if (n === 2 && !document.querySelector('input[name="busgrootte"]:checked')) { toonFout(document.getElementById("fout-2"), t("Kies je busgrootte, dan weet ik hoeveel vierkante meter je isoleert.", "Pick your van size so I know how many square metres you insulate.")); return false; }
      if (n === 3 && !DELEN.some(function (d) { return leesLagen(d).lagen.length > 0; })) { toonFout(document.getElementById("fout-3"), t("Voeg minstens één laag met materiaal en dikte toe.", "Add at least one layer with material and thickness.")); return false; }
      var f = document.getElementById("fout-" + n); if (f) toonFout(f, null);
      return true;
    },
    voorStap: function (n) {
      if (n === 1 && gekozenSeizoen() !== laatstToegepastSeizoen) pasSeizoenToe(gekozenSeizoen());
      if (n === 4) toonAdvies();
    },
  });
  wizard.init();
  activeerTab("wand");
  var gw = typeof bpData === "function" ? bpData("gewicht") : null;
  var bb = typeof bpBus === "function" ? bpBus() : null;
  if (bb && bb.klasse) gw = { voertuig: bb.klasse };
  if (gw && gw.voertuig && document.querySelector('input[name="busgrootte"][value="' + gw.voertuig + '"]')) document.querySelector('input[name="busgrootte"][value="' + gw.voertuig + '"]').checked = true;
  document.getElementById("btn-opnieuw").addEventListener("click", beginOpnieuw);
  koppelKopieerKnop("btn-kopieer", "kopieer-status", function () { return laatsteSamenvatting; });
});

if (typeof module !== "undefined" && module.exports) {
  module.exports = { rLuchtspouw: rLuchtspouw, laagR: laagR, totaalR: totaalR, uWaarde: uWaarde, bouwIsolatieAdvies: bouwIsolatieAdvies, IDX_LUCHT: IDX_LUCHT };
}
