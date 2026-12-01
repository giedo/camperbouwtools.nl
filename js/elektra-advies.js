/* ============================================================
   Aanbevelingsmotor — Elektra-adviseur
   Zet de berekende behoefte om in componenten in drie niveaus:
   Goed (instap) / Beter (degelijk) / Best (premium).
   DOM-onafhankelijk en in Node te testen.
   Prijzen zijn INDICATIEF (NL/BE, prijspeil 2026).
   ============================================================ */
if (typeof t !== "function") { var t = function (nl) { return nl; }; }
if (typeof winkelPrijs !== "function") { var winkelPrijs = function (s, fallback) { return fallback; }; }

function afrondPrijs(n) { return Math.round(n / 10) * 10; }

/* Accu-pakketgrootte: rond af op een bouwbare maat. */
function pakketAh(ah) {
  var maten = [100, 150, 200, 280, 300, 400, 460, 600];
  for (var i = 0; i < maten.length; i++) { if (maten[i] >= ah) return maten[i]; }
  return Math.ceil(ah / 100) * 100;
}

/* Victron SmartSolar MPPT op laadstroom (A) bij 12 V. */
function kiesMppt(zonWp) {
  var stroomA = (zonWp * 0.85) / 13.2;
  var opties = [
    { A: 15, model: "75/15", prijs: 64, blue: true },
    { A: 30, model: "100/30", prijs: 128, blue: true },
    { A: 50, model: "100/50", prijs: 179, blue: true },
    { A: 60, model: "150/60", prijs: 345 },
    { A: 85, model: "150/85", prijs: 462 },
    { A: 100, model: "150/100", prijs: 525 },
  ];
  for (var i = 0; i < opties.length; i++) { if (opties[i].A >= stroomA) return opties[i]; }
  return opties[opties.length - 1];
}

/* Victron Phoenix omvormer (VA) op piekvermogen. */
function kiesOmvormer(piekW) {
  if (!piekW) return null;
  var opties = [
    { va: 375, prijs: 109 }, { va: 500, prijs: 139 }, { va: 800, prijs: 231 }, { va: 1200, prijs: 256 },
    { va: 1600, prijs: 505, smart: true }, { va: 2000, prijs: 605, smart: true }, { va: 3000, prijs: 775, smart: true },
  ];
  for (var i = 0; i < opties.length; i++) { if (opties[i].va >= piekW) return opties[i]; }
  return opties[opties.length - 1];
}

/* Victron Orion-Tr Smart DC-DC op accugrootte. */
function kiesDcdc(pakAh) { return pakAh > 150 ? { A: 30, prijs: 231 } : { A: 18, prijs: 160 }; }

/* Aantal zonnepanelen + modulegrootte. */
function kiesPanelen(zonWp) {
  if (zonWp <= 115) return { n: 1, moduleWp: 115, totaalWp: 115 };
  if (zonWp <= 175) return { n: 1, moduleWp: 175, totaalWp: 175 };
  var n = Math.ceil(zonWp / 200);
  return { n: n, moduleWp: 200, totaalWp: n * 200 };
}

/* behoefte = { accuAh, accuWh, zonWp, omvormerW|null, opladenRijden, budgetVoorkeur } */
function bouwAdvies(behoefte) {
  var pak = pakketAh(behoefte.accuAh);
  var mppt = kiesMppt(behoefte.zonWp);
  var omv = kiesOmvormer(behoefte.omvormerW);
  var pan = kiesPanelen(behoefte.zonWp);
  var c = [];

  c.push({
    sleutel: "accu", label: t("Huishoudaccu", "Leisure battery"),
    waarom: t("Gedimensioneerd op ", "Sized at ") + pak + t(" Ah (12 V), zodat je ", " Ah (12 V), giving you ") +
            formatGetalSafe(behoefte.accuWh) + t(" Wh bruikbare opslag hebt voor je dagverbruik plus buffer.", " Wh of usable storage for your daily use plus buffer."),
    tiers: {
      goed: { naam: t("Budget LiFePO4 ", "Budget LiFePO4 ") + pak + " Ah", spec: pak + t(" Ah · 12 V · basis-BMS", " Ah · 12 V · basic BMS"),
              prijs: winkelPrijs("accu-budget-" + pak, afrondPrijs(pak * 2.4)),
              zoek: t("LiFePO4 accu 12V ", "LiFePO4 battery 12V ") + pak + "Ah", sleutel: "accu-budget-" + pak },
      beter: { naam: t("A-merk LiFePO4 ", "Branded LiFePO4 ") + pak + " Ah (Bluetooth)", spec: pak + " Ah · 12 V · Bluetooth-BMS",
              prijs: winkelPrijs("accu-beter-" + pak, afrondPrijs(pak * 3.3)),
              zoek: t("LiFePO4 accu 12V ", "LiFePO4 battery 12V ") + pak + "Ah Bluetooth", sleutel: "accu-beter-" + pak },
      best: { naam: "Victron LiFePO4 " + pak + " Ah (NG)", spec: pak + t(" Ah · 12,8 V · externe BMS · VE-ecosysteem", " Ah · 12.8 V · external BMS · VE ecosystem"),
              prijs: winkelPrijs("accu-victron-" + pak, afrondPrijs(pak * 5.0)),
              zoek: "Victron LiFePO4 12,8V " + pak + "Ah", sleutel: "accu-victron-" + pak },
    },
  });

  c.push({
    sleutel: "mppt", label: t("Zonnelaadregelaar (MPPT)", "Solar charge controller (MPPT)"),
    waarom: t("Een MPPT-regelaar haalt 10 tot 30% meer uit je panelen dan een PWM-regelaar, vooral bij kou en lage zon. Gekozen op ± ",
              "An MPPT controller gets 10 to 30% more out of your panels than PWM, especially in cold weather and low sun. Chosen for about ") +
            mppt.A + t(" A laadstroom voor ", " A charge current for ") + pan.totaalWp + " Wp.",
    tiers: {
      goed: mppt.blue
        ? { naam: "Victron BlueSolar MPPT " + mppt.model, spec: "MPPT · " + mppt.A + t(" A · zonder Bluetooth", " A · no Bluetooth"),
            prijs: winkelPrijs("bluesolar-" + mppt.model, afrondPrijs(mppt.prijs * 0.8)), zoek: "Victron BlueSolar MPPT " + mppt.model, sleutel: "bluesolar-" + mppt.model }
        : { naam: t("Budget MPPT ", "Budget MPPT ") + mppt.A + " A", spec: "MPPT · " + mppt.A + " A · 12 V",
            prijs: afrondPrijs(mppt.prijs * 0.55), zoek: t("MPPT laadregelaar ", "MPPT charge controller ") + mppt.A + "A" },
      beter: { naam: "Victron SmartSolar " + mppt.model, spec: "MPPT · " + mppt.A + " A · Bluetooth",
              prijs: winkelPrijs("mppt-" + mppt.model, mppt.prijs), zoek: "Victron SmartSolar MPPT " + mppt.model, sleutel: "mppt-" + mppt.model },
      best: { naam: "Victron SmartSolar " + mppt.model, spec: "MPPT · " + mppt.A + " A · Bluetooth",
              prijs: winkelPrijs("mppt-" + mppt.model, mppt.prijs), zoek: "Victron SmartSolar MPPT " + mppt.model, sleutel: "mppt-" + mppt.model },
    },
  });

  c.push({
    sleutel: "panelen", label: t("Zonnepanelen", "Solar panels"),
    waarom: pan.n + "× " + pan.moduleWp + " Wp = " + pan.totaalWp + t(" Wp, op je dagbehoefte in het zonnige halfjaar. Rigide panelen met frame blijven koeler en gaan langer mee dan flexibele.",
            " Wp, sized for your daily need in the sunny half of the year. Rigid framed panels run cooler and last longer than flexible ones."),
    tiers: {
      goed: pan.moduleWp === 200
        ? { naam: pan.n + "× " + pan.moduleWp + t(" Wp monokristallijn (rigide)", " Wp monocrystalline (rigid)"), spec: pan.totaalWp + t(" Wp totaal", " Wp total"),
            prijs: afrondPrijs(pan.totaalWp * 0.9), zoek: t("zonnepaneel ", "solar panel ") + pan.moduleWp + "W 12V mono" }
        : { naam: pan.n + "× Victron BlueSolar " + pan.moduleWp + t(" Wp mono", " Wp mono"), spec: pan.totaalWp + t(" Wp · rigide met frame", " Wp · rigid, framed"),
            prijs: afrondPrijs(pan.totaalWp * 0.9), zoek: "Victron BlueSolar " + pan.moduleWp + "Wp mono", sleutel: "paneel-victron-" + pan.moduleWp },
      beter: { naam: pan.n + "× " + pan.moduleWp + t(" Wp kwaliteitspaneel", " Wp quality panel"), spec: pan.totaalWp + t(" Wp · hoog rendement · rigide", " Wp · high efficiency · rigid"),
              prijs: afrondPrijs(pan.totaalWp * 1.4), zoek: t("zonnepaneel camper ", "campervan solar panel ") + pan.moduleWp + "W" },
      best: { naam: pan.n + "× " + pan.moduleWp + t(" Wp back-contact (rigide)", " Wp back-contact (rigid)"), spec: pan.totaalWp + t(" Wp · ± 23% rendement · beter bij schaduw", " Wp · ± 23% efficiency · better in shade"),
              prijs: afrondPrijs(pan.totaalWp * 1.9), zoek: t("back contact zonnepaneel ", "back contact solar panel ") + pan.moduleWp + "W" },
    },
  });

  if (omv) {
    var naam = omv.smart ? "Victron Phoenix Smart 12/" + omv.va : "Victron Phoenix 12/" + omv.va;
    var sleutel = omv.smart ? "phoenix-smart-" + omv.va : "phoenix-" + omv.va;
    var spec = omv.va + t(" VA · 12 V · zuivere sinus", " VA · 12 V · pure sine") + (omv.smart ? " · Bluetooth" : "");
    c.push({
      sleutel: "omvormer", label: t("Omvormer (zuivere sinus)", "Inverter (pure sine)"),
      waarom: t("Gedimensioneerd op je zwaarste 230V-apparaat plus aanloopstroom (± ", "Sized for your heaviest 230 V appliance plus start-up current (about ") +
              behoefte.omvormerW + t(" W piek).", " W peak)."),
      tiers: {
        goed: omv.va <= 800
          ? { naam: t("Edecoa zuivere sinus 1000 W", "Edecoa pure sine 1000 W"), spec: t("1000 W continu · 2000 W piek · 12 V", "1000 W continuous · 2000 W peak · 12 V"),
              prijs: 190, zoek: "Edecoa zuivere sinus omvormer 1000W 12V", sleutel: "edecoa-1000" }
          : { naam: t("Budget zuivere sinus ", "Budget pure sine ") + omv.va + " VA", spec: omv.va + t(" VA · 12 V · zuivere sinus", " VA · 12 V · pure sine"),
              prijs: afrondPrijs(omv.prijs * 0.5), zoek: t("zuivere sinus omvormer 12V ", "pure sine inverter 12V ") + omv.va + "W" },
        beter: { naam: naam, spec: spec, prijs: winkelPrijs(sleutel, omv.prijs), zoek: naam, sleutel: sleutel },
        best: { naam: naam, spec: spec, prijs: winkelPrijs(sleutel, omv.prijs), zoek: naam, sleutel: sleutel },
      },
    });
  }

  if (behoefte.opladenRijden) {
    var dc = kiesDcdc(pak);
    c.push({
      sleutel: "dcdc", label: t("DC-DC-lader (B2B)", "DC-DC charger (B2B)"),
      waarom: t("Laadt je huishoudaccu tijdens het rijden met ", "Charges your leisure battery while driving at ") + dc.A +
              t(" A vanaf de startaccu. Bij een moderne (slimme) dynamo heb je hem nodig om goed te laden, en in de winter is het je belangrijkste bron.",
                " A from the starter battery. With a modern smart alternator you need one to charge properly, and in winter it is your main source."),
      tiers: {
        goed: { naam: t("Budget B2B-lader ", "Budget B2B charger ") + dc.A + " A", spec: dc.A + " A · 12 V → 12 V",
                prijs: afrondPrijs(dc.prijs * 0.7), zoek: t("DC-DC lader 12V ", "DC-DC charger 12V ") + dc.A + "A" },
        /* De Smart 12/12-18 bestaat alleen geïsoleerd; de 30 A ook niet-geïsoleerd (bol.com-listings, nov 2026). */
        beter: { naam: "Victron Orion-Tr Smart 12/12-" + dc.A + (dc.A === 18 ? t(" (geïsoleerd)", " (isolated)") : ""), spec: dc.A + (dc.A === 18 ? t(" A · Bluetooth · geïsoleerd", " A · Bluetooth · isolated") : t(" A · Bluetooth · niet-geïsoleerd", " A · Bluetooth · non-isolated")),
                prijs: winkelPrijs("orion-" + dc.A, dc.prijs), zoek: "Victron Orion-Tr Smart 12/12-" + dc.A, sleutel: "orion-" + dc.A },
        best: { naam: "Victron Orion-Tr Smart 12/12-" + dc.A + t(" (geïsoleerd)", " (isolated)"), spec: dc.A + t(" A · Bluetooth · geïsoleerd", " A · Bluetooth · isolated"),
                prijs: winkelPrijs("orion-" + dc.A + "-isolated", afrondPrijs(dc.prijs * 1.2)), zoek: "Victron Orion-Tr Smart isolated 12/12-" + dc.A, sleutel: "orion-" + dc.A + "-isolated" },
      },
    });
  }

  c.push({
    sleutel: "monitor", label: t("Accumonitor", "Battery monitor"), optioneel: true,
    waarom: t("Een shunt meet wat er in en uit je accu gaat en toont het echte percentage. Een spanningsmeter zegt bij LiFePO4 weinig, omdat de spanning lang vlak blijft.",
              "A shunt measures what goes in and out of your battery and shows the real state of charge. A voltmeter tells you little with LiFePO4, because its voltage stays flat for a long time."),
    tiers: {
      goed: { naam: "—", spec: "", prijs: 0 },
      beter: { naam: t("Eenvoudige accumeter (optioneel)", "Simple battery meter (optional)"), spec: t("spanning en stroom", "voltage and current"),
               prijs: 0, zoek: t("accumonitor shunt 12V", "battery monitor shunt 12V") },
      best: { naam: "Victron SmartShunt 500 A", spec: t("nauwkeurige %-meting · Bluetooth", "accurate state of charge · Bluetooth"),
              prijs: winkelPrijs("smartshunt-500", 110), zoek: "Victron SmartShunt 500A", sleutel: "smartshunt-500" },
    },
  });

  function totaal(niveau) { return c.reduce(function (s, x) { return s + (x.tiers[niveau] ? x.tiers[niveau].prijs : 0); }, 0); }
  var tiers = {
    goed: { naam: t("Goed", "Good"), tagline: t("Instap: werkt prima, scherpe prijs", "Entry: works fine, sharp price"), totaal: totaal("goed") },
    beter: { naam: t("Beter", "Better"), tagline: t("Degelijk: de gulden middenweg", "Solid: the sweet spot"), totaal: totaal("beter") },
    best: { naam: "Best", tagline: t("Premium: beste kwaliteit en garantie", "Premium: best quality and warranty"), totaal: totaal("best") },
  };
  var aanbevolen = { prijs: "goed", balans: "beter", kwaliteit: "best" }[behoefte.budgetVoorkeur] || "beter";
  return { componenten: c, tiers: tiers, aanbevolen: aanbevolen, pakketAh: pak, panelen: pan };
}

function formatGetalSafe(n) { return typeof formatGetal === "function" ? formatGetal(n) : String(Math.round(n)); }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { bouwAdvies: bouwAdvies, pakketAh: pakketAh, kiesMppt: kiesMppt, kiesOmvormer: kiesOmvormer, kiesDcdc: kiesDcdc, kiesPanelen: kiesPanelen };
}
