/* ============================================================
   Aanbevelingsmotor — camperbouwtools.nl / Elektra-adviseur
   Zet berekende behoefte om in concrete componenten in drie
   niveaus: Goed (instap) / Beter (degelijk) / Best (premium).
   DOM-onafhankelijk, zodat het los te testen is (Node).

   Prijzen zijn INDICATIEF (NL/BE, prijspeil 2026) en alleen
   bedoeld om grootteordes te tonen — geen actuele winkelprijs.
   ============================================================ */

/* ---------- Helpers ---------- */
function afrondPrijs(n) { return Math.round(n / 10) * 10; }

function bolZoek(tekst, sleutel) {
  // Centrale affiliate-hook uit shared.js (winkelLink); Node-fallback voor tests.
  // Met sleutel wordt het een directe productlink uit de catalogus (PRODUCTEN).
  if (typeof winkelLink === "function") return winkelLink(tekst, sleutel);
  return "https://www.bol.com/nl/nl/s/?searchtext=" + encodeURIComponent(tekst);
}

function bolPrijs(sleutel, fallback) {
  // Waargenomen winkelprijs uit de catalogus (shared.js); Node-fallback voor tests.
  if (typeof winkelPrijs === "function") return winkelPrijs(sleutel, fallback);
  return fallback;
}

/* Accu-pakketgrootte: rond op een bouwbare maat af. */
function pakketAh(ah) {
  var maten = [100, 150, 200, 280, 300, 400, 460, 600];
  for (var i = 0; i < maten.length; i++) { if (maten[i] >= ah) return maten[i]; }
  return Math.ceil(ah / 100) * 100;
}

/* Victron SmartSolar MPPT keuze op basis van laadstroom (A) bij 12V. */
function kiesMppt(zonWp) {
  var stroomA = (zonWp * 0.85) / 13.2; // ruwe laadstroom
  var opties = [
    { A: 15, model: "75/15",  prijs: 64 },
    { A: 30, model: "100/30", prijs: 128 },
    { A: 50, model: "100/50", prijs: 179 },
    { A: 60, model: "150/60", prijs: 345 },
    { A: 85, model: "150/85", prijs: 462 },
    { A: 100, model: "150/100", prijs: 525 },
  ];
  for (var i = 0; i < opties.length; i++) { if (opties[i].A >= stroomA) return opties[i]; }
  return opties[opties.length - 1];
}

/* Victron Phoenix omvormer keuze (VA) op basis van piekvermogen. */
function kiesOmvormer(piekW) {
  if (!piekW) return null;
  var opties = [
    { va: 375,  prijs: 109 },
    { va: 500,  prijs: 139 },
    { va: 800,  prijs: 231 },
    { va: 1200, prijs: 256 },
    { va: 1600, prijs: 505, smart: true },
    { va: 2000, prijs: 605, smart: true },
    { va: 3000, prijs: 775, smart: true },
  ];
  for (var i = 0; i < opties.length; i++) { if (opties[i].va >= piekW) return opties[i]; }
  return opties[opties.length - 1];
}

/* Victron Orion-Tr Smart DC-DC keuze op basis van accugrootte. */
function kiesDcdc(pakAh) {
  if (pakAh > 150) return { A: 30, prijs: 231 };
  return { A: 18, prijs: 160 };
}

/* Aantal zonnepanelen + modulegrootte. */
function kiesPanelen(zonWp) {
  if (zonWp <= 120) return { n: 1, moduleWp: 100, totaalWp: 100 };
  if (zonWp <= 175) return { n: 1, moduleWp: 175, totaalWp: 175 };
  var n = Math.ceil(zonWp / 200);
  return { n: n, moduleWp: 200, totaalWp: n * 200 };
}

/* ---------- Hoofdfunctie ---------- */
/* behoefte = { accuAh, accuWh, zonWp, omvormerW (of null), opladenRijden,
               budgetVoorkeur: 'prijs'|'balans'|'kwaliteit' } */
function bouwAdvies(behoefte) {
  var pak = pakketAh(behoefte.accuAh);
  var mppt = kiesMppt(behoefte.zonWp);
  var omv = kiesOmvormer(behoefte.omvormerW);
  var pan = kiesPanelen(behoefte.zonWp);
  var componenten = [];

  /* --- Accu --- */
  componenten.push({
    sleutel: "accu", icoon: "accu", label: "Huishoudaccu",
    waarom: "Gedimensioneerd op " + pak + "Ah (12V) zodat je " + Math.round(behoefte.accuWh) +
            " Wh opslag hebt voor je dagverbruik plus buffer.",
    tiers: {
      goed: { naam: "Budget LiFePO4 " + pak + "Ah", spec: pak + "Ah · 12V · basis-BMS",
              prijs: bolPrijs("accu-budget-" + pak, afrondPrijs(pak * 2.4)),
              url: bolZoek("LiFePO4 accu 12V " + pak + "Ah camper", "accu-budget-" + pak) },
      beter: { naam: "A-merk LiFePO4 " + pak + "Ah (Bluetooth)", spec: pak + "Ah · 12V · Bluetooth-BMS · IP65",
              prijs: bolPrijs("accu-beter-" + pak, afrondPrijs(pak * 3.3)),
              url: bolZoek("LiFePO4 accu 12V " + pak + "Ah Bluetooth", "accu-beter-" + pak) },
      best: { naam: "Victron LiFePO4 " + pak + "Ah (NG)", spec: pak + "Ah · 12,8V · VE-ecosysteem · externe BMS",
              prijs: bolPrijs("accu-victron-" + pak, afrondPrijs(pak * 5.0)),
              url: bolZoek("Victron LiFePO4 accu 12,8V " + pak + "Ah", "accu-victron-" + pak) },
    },
  });

  /* --- Laadregelaar (MPPT) --- */
  componenten.push({
    sleutel: "mppt", icoon: "mppt", label: "Zonnelaadregelaar (MPPT)",
    waarom: "Een MPPT-regelaar haalt tot ~30% meer uit je panelen dan een simpele PWM. Gekozen op ~" +
            mppt.A + "A laadstroom voor " + pan.totaalWp + " Wp.",
    tiers: {
      goed: { naam: "Budget MPPT " + mppt.A + "A", spec: "MPPT · " + mppt.A + "A · 12V",
              prijs: afrondPrijs(mppt.prijs * 0.55), url: bolZoek("MPPT laadregelaar " + mppt.A + "A") },
      beter: { naam: "Victron SmartSolar " + mppt.model, spec: "MPPT · " + mppt.A + "A · Bluetooth",
              prijs: mppt.prijs, url: bolZoek("Victron SmartSolar MPPT " + mppt.model, "mppt-" + mppt.model) },
      best: { naam: "Victron SmartSolar " + mppt.model, spec: "MPPT · " + mppt.A + "A · Bluetooth",
              prijs: mppt.prijs, url: bolZoek("Victron SmartSolar MPPT " + mppt.model, "mppt-" + mppt.model) },
    },
  });

  /* --- Zonnepanelen --- */
  componenten.push({
    sleutel: "panelen", icoon: "zon", label: "Zonnepanelen",
    waarom: pan.n + "× " + pan.moduleWp + " Wp = " + pan.totaalWp + " Wp, gericht op je zomerse dagbehoefte.",
    tiers: {
      goed: { naam: pan.n + "× " + pan.moduleWp + "Wp monokristal (rigide)", spec: pan.totaalWp + " Wp totaal",
              prijs: afrondPrijs(pan.totaalWp * 0.9), url: bolZoek("zonnepaneel camper " + pan.moduleWp + "Wp monokristal") },
      beter: { naam: pan.n + "× " + pan.moduleWp + "Wp kwaliteitsmono", spec: pan.totaalWp + " Wp · hoog rendement",
              prijs: afrondPrijs(pan.totaalWp * 1.4), url: bolZoek("zonnepaneel camper " + pan.moduleWp + "Wp") },
      best: { naam: pan.n + "× " + pan.moduleWp + "Wp flexibel (licht)", spec: pan.totaalWp + " Wp · flexibel · licht",
              prijs: afrondPrijs(pan.totaalWp * 2.2), url: bolZoek("flexibel zonnepaneel camper " + pan.moduleWp + "Wp") },
    },
  });

  /* --- Omvormer (alleen bij 230V-apparaten) --- */
  if (omv) {
    /* Vanaf 1600VA heet de Victron-lijn "Phoenix Smart"; daaronder bestaat
       geen Smart-variant en is de Phoenix VE.Direct ook de premium keuze. */
    var phoenixNaam = omv.smart ? "Victron Phoenix Smart 12/" + omv.va : "Victron Phoenix 12/" + omv.va;
    var phoenixSleutel = omv.smart ? "phoenix-smart-" + omv.va : "phoenix-" + omv.va;
    var phoenixSpec = omv.va + "VA · 12V · zuivere sinus" + (omv.smart ? " · Bluetooth" : "");
    componenten.push({
      sleutel: "omvormer", icoon: "omvormer", label: "Omvormer (zuivere sinus)",
      waarom: "Gedimensioneerd op je zwaarste 230V-apparaat incl. aanloopstroom (~" + behoefte.omvormerW + " W piek).",
      tiers: {
        goed: { naam: "Budget zuivere-sinus " + omv.va + "VA", spec: omv.va + "VA · 12V · zuivere sinus",
                prijs: afrondPrijs(omv.prijs * 0.5), url: bolZoek("zuivere sinus omvormer 12V " + omv.va + "W") },
        beter: { naam: phoenixNaam, spec: phoenixSpec,
                prijs: omv.prijs, url: bolZoek(phoenixNaam + " omvormer", phoenixSleutel) },
        best: { naam: phoenixNaam, spec: phoenixSpec,
                prijs: omv.prijs, url: bolZoek(phoenixNaam + " omvormer", phoenixSleutel) },
      },
    });
  }

  /* --- DC-DC lader (alleen bij opladen tijdens rijden) --- */
  if (behoefte.opladenRijden) {
    var dc = kiesDcdc(pak);
    componenten.push({
      sleutel: "dcdc", icoon: "dcdc", label: "DC-DC lader (B2B)",
      waarom: "Laadt je huishoudaccu tijdens het rijden bij vanaf de startaccu met " + dc.A + "A — onmisbaar als aanvulling op zon in de winter.",
      tiers: {
        goed: { naam: "Budget B2B lader " + dc.A + "A", spec: dc.A + "A · 12V→12V",
                prijs: afrondPrijs(dc.prijs * 0.7), url: bolZoek("DC-DC lader B2B 12V " + dc.A + "A") },
        beter: { naam: "Victron Orion-Tr Smart 12/12-" + dc.A, spec: dc.A + "A · Bluetooth · non-isolated",
                prijs: bolPrijs("orion-" + dc.A, dc.prijs),
                url: bolZoek("Victron Orion-Tr Smart 12 12 " + dc.A, "orion-" + dc.A) },
        best: { naam: "Victron Orion-Tr Smart 12/12-" + dc.A + " (isolated)", spec: dc.A + "A · Bluetooth · isolated",
                prijs: bolPrijs("orion-" + dc.A + "-isolated", afrondPrijs(dc.prijs * 1.2)),
                url: bolZoek("Victron Orion-Tr Smart isolated 12 12 " + dc.A, "orion-" + dc.A + "-isolated") },
      },
    });
  }

  /* --- Best krijgt extra: accumonitor --- */
  componenten.push({
    sleutel: "monitor", icoon: "mppt", label: "Accumonitor",
    waarom: "Een shunt toont exact hoeveel procent je accu nog heeft — bij Best meegerekend, bij de rest optioneel.",
    optioneel: true,
    tiers: {
      goed: { naam: "—", spec: "optioneel", prijs: 0, url: null },
      beter: { naam: "Simpele accumeter (optioneel)", spec: "spanningsmeter", prijs: 0, url: bolZoek("accu spanningsmeter 12V") },
      best: { naam: "Victron SmartShunt 500A", spec: "nauwkeurige %-meting · Bluetooth",
              prijs: bolPrijs("smartshunt-500", 110), url: bolZoek("Victron SmartShunt 500A", "smartshunt-500") },
    },
  });

  /* --- Totalen per niveau --- */
  function totaal(niveau) {
    return componenten.reduce(function (s, c) { return s + (c.tiers[niveau] ? c.tiers[niveau].prijs : 0); }, 0);
  }
  var tiers = {
    goed: { naam: "Goed", tagline: "Instap — werkt prima, scherpe prijs", totaal: totaal("goed") },
    beter: { naam: "Beter", tagline: "Degelijk — de gulden middenweg", totaal: totaal("beter") },
    best: { naam: "Best", tagline: "Premium — beste kwaliteit & garantie", totaal: totaal("best") },
  };

  var aanbevolen = { prijs: "goed", balans: "beter", kwaliteit: "best" }[behoefte.budgetVoorkeur] || "beter";

  return { componenten: componenten, tiers: tiers, aanbevolen: aanbevolen, pakketAh: pak, panelen: pan };
}

/* Node-export voor tests (in de browser genegeerd). */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { bouwAdvies: bouwAdvies, pakketAh: pakketAh, kiesMppt: kiesMppt, kiesOmvormer: kiesOmvormer, kiesDcdc: kiesDcdc, kiesPanelen: kiesPanelen };
}
