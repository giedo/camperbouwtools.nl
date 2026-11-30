/* ============================================================
   Water & Tank Adviseur — 5 stappen:
   Gezelschap → Verbruik → Autonomie → Budget → Advies.
   Review nov 2026: "drinken" (2 L p.p.) ontbrak in de verbruikslijst.
   Prijzen INDICATIEF (prijspeil 2026).
   ============================================================ */
if (typeof t !== "function") { var t = function (nl) { return nl; }; }

var AUTONOMIE_STAPPEN = [2, 3, 5, 7];
var PERIODE_AUTONOMIE = { dag: 0, weekend: 1, weken: 2, fulltime: 3 };

function berekenLiterPerDag(personen, items) {
  return items.reduce(function (s, it) { return s + (it.perPersoon ? it.liter * personen : it.liter); }, 0);
}
function berekenTank(literPerDag, dagen) { return Math.ceil((literPerDag * dagen * 1.10) / 10) * 10; }
function berekenAfvoer(tank) { return Math.ceil((tank * 0.80) / 10) * 10; }
function afrondPrijsW(n) { return Math.round(n / 5) * 5; }
function tankMaat(l) {
  var maten = [40, 60, 80, 100, 120, 150, 200];
  for (var i = 0; i < maten.length; i++) { if (maten[i] >= l) return maten[i]; }
  return Math.ceil(l / 50) * 50;
}
function prijsW(sleutel, fallback) { return typeof winkelPrijs === "function" ? winkelPrijs(sleutel, fallback) : fallback; }

function bouwWaterAdvies(b) {
  var vast = tankMaat(b.tankL), grijs = tankMaat(b.afvoerL);
  var jc = Math.max(1, Math.ceil(b.tankL / 20)), gjc = Math.max(1, Math.ceil(b.afvoerL / 20));
  var c = [];
  c.push({
    sleutel: "drinkwater", label: t("Drinkwatertank", "Fresh water tank"),
    waarom: t("Gedimensioneerd op ", "Sized at ") + b.tankL + t(" liter: je dagverbruik × ", " litres: your daily use × ") + b.autonomie +
            t(" dagen, plus 10% marge, afgerond op gangbare tankmaten.", " days, plus a 10% margin, rounded to common tank sizes."),
    tiers: {
      goed: { naam: jc + t("× jerrycan 20 L met kraan", "× 20 L jerrycan with tap"), spec: (jc * 20) + t(" L totaal · draagbaar", " L total · portable"),
              prijs: afrondPrijsW(jc * 18), zoek: t("jerrycan 20 liter kraan drinkwater", "20 litre water jerrycan with tap"), sleutel: "jerrycan-20" },
      beter: { naam: t("Vaste watertank ", "Fixed water tank ") + vast + " L", spec: vast + t(" L · kunststof · met vulopening", " L · plastic · with filler"),
              prijs: afrondPrijsW(vast * 1.5), zoek: t("watertank camper ", "campervan water tank ") + vast + t(" liter", " litre") },
      best: { naam: t("Onderbouwtank ", "Underslung tank ") + vast + t(" L + niveaumeter", " L + level gauge"), spec: vast + t(" L · onder de vloer · met sensor", " L · under the floor · with sensor"),
              prijs: afrondPrijsW(vast * 2.2 + 60), zoek: t("onderbouw watertank camper ", "underslung water tank ") + vast + "L" },
    },
  });
  c.push({
    sleutel: "grijswater", label: t("Grijswatertank", "Grey water tank"),
    waarom: t("± 80% van je drinkwater (", "About 80% of your fresh water (") + b.afvoerL + t(" L). Wat je drinkt komt er niet in, maar een te kleine afvoertank loopt vol vóór je drinkwater op is.", " L). What you drink doesn't end up there, but a grey tank that is too small fills up before your fresh water runs out."),
    tiers: {
      goed: { naam: gjc + t("× Fiamma Roll Tank 23 W (afvalwater)", "× Fiamma Roll Tank 23 W (waste water)"), spec: formatGetal(gjc * 22.5, 1) + t(" L totaal · verrijdbaar", " L total · on wheels"),
              prijs: afrondPrijsW(gjc * 70), zoek: "Fiamma Roll Tank 23 W", sleutel: "fiamma-rolltank-23" },
      beter: { naam: t("Vaste grijswatertank ", "Fixed grey water tank ") + grijs + " L", spec: grijs + t(" L · met aftapkraan", " L · with drain valve"),
              prijs: afrondPrijsW(grijs * 1.4), zoek: t("grijswatertank camper ", "grey water tank campervan ") + grijs + "L" },
      best: { naam: t("Onderbouw-grijswatertank ", "Underslung grey tank ") + grijs + t(" L + niveaumeter", " L + level gauge"), spec: grijs + t(" L · onder de vloer · met sensor", " L · under the floor · with sensor"),
              prijs: afrondPrijsW(grijs * 2 + 50), zoek: t("onderbouw grijswatertank camper ", "underslung grey water tank ") + grijs + "L" },
    },
  });
  c.push({
    sleutel: "pomp", label: t("Waterpomp", "Water pump"),
    waarom: t("Van een voetpomp zonder stroom tot een drukpomp die aanslaat zodra je de kraan opendraait.", "From a foot pump that needs no power to a pressure pump that starts as soon as you open the tap."),
    tiers: {
      goed: { naam: "Whale Babyfoot GP4618", spec: t("voetpomp · mechanisch · geen stroom nodig", "foot pump · mechanical · no power needed"), prijs: 45, zoek: "Whale Babyfoot GP4618 voetpomp", sleutel: "whale-babyfoot" },
      beter: { naam: t("Shurflo-drukpomp 12 V", "Shurflo pressure pump 12 V"), spec: t("± 7 L/min · zelfaanzuigend · drukschakelaar", "± 7 L/min · self-priming · pressure switch"),
               prijs: prijsW("shurflo-12v", 95), zoek: "Shurflo 12V", sleutel: "shurflo-12v" },
      best: { naam: t("Shurflo-drukpomp + SeaFlo-druktank 0,75 L", "Shurflo pressure pump + SeaFlo 0.75 L accumulator"), spec: t("stiller · pomp slaat minder vaak aan (link: de druktank; de pomp staat bij Beter)", "quieter · pump cycles less (link: the accumulator; the pump is under Better)"),
              prijs: prijsW("shurflo-12v", 95) + 45, zoek: "SeaFlo druktank 0,75 liter", sleutel: "seaflo-druktank" },
    },
  });
  if (b.douche) {
    c.push({
      sleutel: "warmwater", label: t("Warm water (douche)", "Hot water (shower)"),
      waarom: t("Je wilt aan boord douchen, dus ook warm water kunnen maken.", "You want to shower on board, so you also need to heat water."),
      tiers: {
        goed: { naam: "Easy Camp Solar Shower 20 L", spec: t("opwarmen in de zon · ophangen", "heats in the sun · hang it up"), prijs: 20, zoek: "Easy Camp Solar Shower 20L", sleutel: "easycamp-douche-20" },
        beter: { naam: t("Boiler 6 L (12 V/230 V)", "6 L water heater (12 V/230 V)"), spec: t("6 L · vast gemonteerd", "6 L · fixed install"), prijs: 230, zoek: t("boiler camper 12V 6 liter", "campervan water heater 6 litre") },
        best: { naam: "Truma Therme 2 (5 L)", spec: t("5 L · 230 V · geïntegreerd", "5 L · 230 V · integrated"), prijs: prijsW("truma-therme", 375), zoek: "Truma Therme", sleutel: "truma-therme" },
      },
    });
  }
  c.push({
    sleutel: "filter", label: t("Waterfilter", "Water filter"), optioneel: true,
    waarom: t("Met een goed filter vul je onderweg vaker en veiliger bij, waardoor een kleinere, lichtere tank volstaat.", "A good filter lets you refill more often and more safely, so a smaller, lighter tank will do."),
    tiers: {
      goed: { naam: "—", spec: "", prijs: 0 },
      beter: { naam: t("Inline-koolfilter (optioneel)", "Inline carbon filter (optional)"), spec: t("smaak en geur", "taste and smell"), prijs: 0, zoek: t("inline waterfilter camper", "inline water filter campervan") },
      best: { naam: "AQUA Logic Inline C-Ultra", spec: t("inbouw-drinkwaterfilter", "built-in drinking water filter"), prijs: prijsW("aqualogic-inline", 110), zoek: "Aqua Logic Inline C-Ultra", sleutel: "aqualogic-inline" },
    },
  });
  function totaal(n) { return c.reduce(function (s, x) { return s + (x.tiers[n] ? x.tiers[n].prijs : 0); }, 0); }
  return {
    componenten: c,
    tiers: {
      goed: { naam: t("Goed", "Good"), tagline: t("Instap: licht, draagbaar, goedkoop", "Entry: light, portable, cheap"), totaal: totaal("goed") },
      beter: { naam: t("Beter", "Better"), tagline: t("Degelijk: vast systeem met drukpomp", "Solid: fixed system with pressure pump"), totaal: totaal("beter") },
      best: { naam: "Best", tagline: t("Premium: comfort, sensoren en filter", "Premium: comfort, sensors and filter"), totaal: totaal("best") },
    },
    aanbevolen: { prijs: "goed", balans: "beter", kwaliteit: "best" }[b.budgetVoorkeur] || "beter",
    vasteMaat: vast, grijsMaat: grijs,
  };
}

/* ---------- DOM ---------- */
function leesItems() {
  var items = [];
  document.querySelectorAll('.check-lijst input[type="checkbox"]:checked').forEach(function (cb) {
    items.push({ liter: Number(cb.getAttribute("data-liter")), perPersoon: cb.getAttribute("data-perpersoon") === "true" });
  });
  if (document.getElementById("huisdier").checked) items.push({ liter: 1, perPersoon: false });
  return items;
}
function huidigeAutonomie() { return AUTONOMIE_STAPPEN[Number(document.getElementById("autonomie").value)]; }

var laatsteSamenvatting = "", wizard;

function toonAdvies() {
  var personen = Number(document.querySelector('input[name="gezelschap"]:checked').value);
  var lpd = berekenLiterPerDag(personen, leesItems());
  var dagen = huidigeAutonomie();
  var douche = document.getElementById("check-douche").checked;
  var tank = berekenTank(lpd, dagen), afvoer = berekenAfvoer(tank);
  var advies = bouwWaterAdvies({ tankL: tank, afvoerL: afvoer, douche: douche, autonomie: dagen, budgetVoorkeur: document.querySelector('input[name="budget"]:checked').value });
  var pTekst = personen === 1 ? t("1 persoon", "1 person") : personen + (personen === 3 ? "+" : "") + t(" personen", " people");

  document.getElementById("advies-intro").textContent = t("Voor ", "For ") + pTekst + ", " + (douche ? t("met", "with") : t("zonder", "without")) +
    t(" douche aan boord en ", " a shower on board and ") + dagen + t(" dagen zonder bijvullen. Dit heb je nodig, en dit zou je kunnen kopen.", " days without refilling. This is what you need, and what you could buy.");
  document.getElementById("spec-rij").innerHTML =
    specChip(t("Verbruik", "Use"), formatGetal(lpd, 1) + t(" L/dag", " L/day")) + specChip(t("Drinkwater", "Fresh water"), formatGetal(tank) + " L") +
    specChip(t("Grijswater", "Grey water"), formatGetal(afvoer) + " L") + specChip(t("Autonomie", "Autonomy"), dagen + t(" dagen", " days"));

  var m = "";
  if (douche) m += melding("is-warning", t("Douchen verdubbelt je waterbehoefte al snel. Een waterbesparende douchekop of een buitendouche scheelt liters, en dus tankvolume én gewicht.", "Showering easily doubles your water need. A water-saving shower head or an outdoor shower saves litres, and so tank volume and weight."));
  m += melding("is-info", t("1 liter water weegt 1 kilo. Een volle tank van ", "1 litre of water weighs 1 kilo. A full ") + formatGetal(tank) + t(" L weegt dus ", " L tank weighs ") + formatGetal(tank) +
    t(" kg. Check je laadvermogen in de ", " kg. Check your payload in the ") + '<a href="' + (LANG === "en" ? "/en/weight/" : "/gewicht/") + '">' + t("gewicht-tool", "weight calculator") + "</a>.");
  document.getElementById("advies-meldingen").innerHTML = m;
  document.getElementById("tier-grid").innerHTML = rendeerPakketten(advies);
  vulWaaromLijst(document.getElementById("waarom-lijst"), advies.componenten);
  if (typeof bpKoppelPakketten === "function") bpKoppelPakketten("water", advies, {
    kern: [{ label: t("Drinkwater", "Fresh water"), waarde: tank + " L" }, { label: t("Grijswater", "Grey water"), waarde: afvoer + " L" }, { label: t("Verbruik", "Use"), waarde: formatGetal(lpd, 1) + t(" L/dag", " L/day") }],
    data: { versL: tank, grijsL: afvoer, personen: personen, douche: douche },
    kgVan: function (c, it) { return { drinkwater: Math.round(tank * 0.06 + 2), grijswater: Math.round(afvoer * 0.06 + 2), pomp: 1.5, warmwater: it.prijs > 100 ? 8 : 0.5, filter: 1 }[c.sleutel] || 0; },
  });

  laatsteSamenvatting = [t("CAMPER-WATERADVIES — camperbouwtools.nl", "CAMPER WATER PLAN — camperbouwtools.nl"), "",
    t("Personen:    ", "People:      ") + personen + (personen === 3 ? "+" : ""),
    t("Douche:      ", "Shower:      ") + (douche ? t("ja", "yes") : t("nee", "no")),
    t("Verbruik:    ", "Use:         ") + formatGetal(lpd, 1) + t(" L/dag", " L/day"),
    t("Autonomie:   ", "Autonomy:    ") + dagen + t(" dagen", " days"),
    t("Drinkwater:  ", "Fresh water: ") + formatGetal(tank) + " L",
    t("Grijswater:  ", "Grey water:  ") + formatGetal(afvoer) + " L", ""].concat(pakketRegels(advies))
    .concat(["", t("Indicatief, prijspeil 2026. 1 liter water = 1 kg gewicht.", "Indicative, 2026 prices. 1 litre of water = 1 kg.")]).join("\n");
}

function beginOpnieuw() {
  document.querySelectorAll('input[name="gezelschap"], input[name="periode"]').forEach(function (i) { i.checked = false; });
  document.getElementById("huisdier").checked = false;
  document.querySelectorAll('.check-lijst input[type="checkbox"]').forEach(function (cb) { cb.checked = cb.id !== "check-douche"; });
  document.getElementById("autonomie").value = 1;
  document.getElementById("autonomie-waarde").textContent = AUTONOMIE_STAPPEN[1];
  document.querySelector('input[name="budget"][value="balans"]').checked = true;
  toonFout(document.getElementById("fout-1"), null);
  toonFout(document.getElementById("fout-2"), null);
  laatsteSamenvatting = "";
  wizard.ga(1);
}

if (typeof document !== "undefined")
document.addEventListener("DOMContentLoaded", function () {
  var slider = document.getElementById("autonomie"), waarde = document.getElementById("autonomie-waarde");
  function label() { waarde.textContent = AUTONOMIE_STAPPEN[Number(slider.value)]; slider.setAttribute("aria-valuetext", waarde.textContent + t(" dagen", " days")); }
  slider.addEventListener("input", label); label();
  document.querySelectorAll('input[name="periode"]').forEach(function (r) {
    r.addEventListener("change", function () { if (r.checked) { slider.value = PERIODE_AUTONOMIE[r.value]; label(); } });
  });
  wizard = maakWizard({
    totaal: 5, laatsteKnop: t("Toon mijn advies", "Show my plan"),
    valideer: function (n) {
      if (n === 1 && !document.querySelector('input[name="gezelschap"]:checked')) { toonFout(document.getElementById("fout-1"), t("Kies eerst met hoeveel personen je reist.", "First choose how many people travel.")); return false; }
      if (n === 2 && !document.querySelector('.check-lijst input:checked') && !document.getElementById("huisdier").checked) { toonFout(document.getElementById("fout-2"), t("Kies minstens één soort watergebruik.", "Choose at least one kind of water use.")); return false; }
      var f = document.getElementById("fout-" + n); if (f) toonFout(f, null);
      return true;
    },
    voorStap: function (n) { if (n === 4) toonAdvies(); },
  });
  wizard.init();
  document.getElementById("btn-opnieuw").addEventListener("click", beginOpnieuw);
  koppelKopieerKnop("btn-kopieer", "kopieer-status", function () { return laatsteSamenvatting; });
});

if (typeof module !== "undefined" && module.exports) {
  module.exports = { berekenLiterPerDag: berekenLiterPerDag, berekenTank: berekenTank, berekenAfvoer: berekenAfvoer, bouwWaterAdvies: bouwWaterAdvies };
}
