/* ============================================================
   Standkachel — warmteverlies van je bus → vermogen en verbruik.
   Warmteverlies (W) = (Σ U·A + U_glas·A_glas + H_vent) × ΔT
     U per deel uit de isolatie-tool (of uit het gekozen seizoen),
     A uit de busgrootte, ventilatie H = 0,34 × n × V (Wh/m³K).
   Diesel: 8 kWh warmte per liter, afgeleid uit de Webasto Air Top
   2000 STC-datasheet (2,0 kW bij 0,24 l/u; 0,9 kW bij 0,12 l/u).
   Propaan: 12,8 kWh/kg, aangenomen kachelrendement 90%.
   ============================================================ */
var KACHEL = {
  DIESEL_KWH_PER_L: 8,
  PROPAAN_KWH_PER_KG: 12.8,
  GAS_RENDEMENT: 0.9,
  VENT_N: 1.0,               /* luchtwisselingen per uur, dakluik op een kier (aanname) */
  BINNEN_DAG: 20, BINNEN_NACHT: 17,
  /* m² gelijk aan de isolatie-tool; volume en glas zijn aannames */
  BUS: {
    compact: { m2: { wand: 8, dak: 4.5, vloer: 4.5 }, volume: 6, glas: 2.0 },
    middel:  { m2: { wand: 12, dak: 6.5, vloer: 6.5 }, volume: 10, glas: 2.2 },
    groot:   { m2: { wand: 16, dak: 8.5, vloer: 8.5 }, volume: 13, glas: 2.4 },
  },
  R_SEIZOEN: { zomer: 1.0, drieseizoenen: 1.5, winter: 2.5 },
  OVERGANG: { wand: 0.17, dak: 0.14, vloer: 0.21 },
  U_GLAS: 5.8, U_GLAS_MATTEN: 2.5,
};

/* HT in W/K: transmissie + ventilatie. */
function kachelVerliesPerK(a, iso) {
  var bus = KACHEL.BUS[a.bus] || KACHEL.BUS.middel;
  var som = 0;
  ["wand", "dak", "vloer"].forEach(function (d) {
    var U = iso && iso.U && iso.U[d] ? iso.U[d] : 1 / (KACHEL.OVERGANG[d] + KACHEL.R_SEIZOEN[a.isolatie === "plan" ? "drieseizoenen" : a.isolatie]);
    som += U * bus.m2[d];
  });
  som += bus.glas * (a.matten === "ja" ? KACHEL.U_GLAS_MATTEN : KACHEL.U_GLAS);
  var vent = 0.34 * KACHEL.VENT_N * bus.volume;
  return { transmissie: som, ventilatie: vent, totaal: som + vent };
}
function kachelBereken(a, iso) {
  var h = kachelVerliesPerK(a, iso);
  var buiten = Number(a.buiten), uren = Number(a.uren);
  var piekW = h.totaal * (KACHEL.BINNEN_DAG - buiten);
  var nachtW = h.totaal * Math.max(0, KACHEL.BINNEN_NACHT - buiten);
  var nachtKwh = nachtW * uren / 1000;
  return {
    hPerK: h, piekW: piekW, nachtW: nachtW, nachtKwh: nachtKwh,
    klasseKw: piekW * 1.2 <= 2000 ? 2 : 4,
    dieselL: nachtKwh / KACHEL.DIESEL_KWH_PER_L,
    gasKg: nachtKwh / KACHEL.PROPAAN_KWH_PER_KG / KACHEL.GAS_RENDEMENT,
  };
}

var KH_KACHEL = {
  id: "standkachel", kernLabel: t("Verwarming", "Heating"),
  vragen: [
    { id: "bus", label: t("Busgrootte", "Van size"), standaard: function () {
        var i = typeof bpData === "function" && (bpData("isolatie") || {}).busgrootte; var g = typeof bpData === "function" && (bpData("gewicht") || {}).voertuig;
        var b = typeof bpBus === "function" && (bpBus() || {}).klasse;
        return i || b || (KACHEL.BUS[g] ? g : "middel"); },
      opties: [{ waarde: "compact", label: "L1H1" }, { waarde: "middel", label: "L2H2" }, { waarde: "groot", label: "L3H3" }] },
    { id: "isolatie", label: t("Isolatie", "Insulation"), standaard: function () { return typeof bpData === "function" && bpData("isolatie") ? "plan" : "drieseizoenen"; },
      hint: t("'Uit mijn bouwplan' gebruikt de U-waarden die je in de isolatie-tool uitrekende.", "'From my build plan' uses the U-values you worked out in the insulation tool."),
      opties: [{ waarde: "plan", label: t("Uit mijn bouwplan", "From my build plan") }, { waarde: "zomer", label: "R 1,0" }, { waarde: "drieseizoenen", label: "R 1,5" }, { waarde: "winter", label: "R 2,5" }] },
    { id: "buiten", label: t("Koudste nacht waar je op rekent", "Coldest night you plan for"), standaard: "0",
      opties: [{ waarde: "10", label: "10 °C" }, { waarde: "0", label: "0 °C" }, { waarde: "-10", label: "−10 °C" }, { waarde: "-20", label: "−20 °C" }] },
    { id: "uren", label: t("Uren stoken per nacht", "Hours of heating per night"), standaard: "10",
      opties: [{ waarde: "6", label: "6" }, { waarde: "10", label: "10" }, { waarde: "14", label: "14" }] },
    { id: "matten", label: t("Thermomatten voor de cabineramen?", "Thermal screens on the cab windows?"), standaard: "ja",
      opties: [{ waarde: "ja", label: t("Ja", "Yes") }, { waarde: "nee", label: t("Nee", "No") }] },
    { id: "gas", label: t("Komt er gas aan boord?", "Will there be gas on board?"), standaard: function () { var k = typeof bpData === "function" && bpData("koken"); return k && k.soort === "gas" ? "ja" : "nee"; },
      opties: [{ waarde: "ja", label: t("Ja", "Yes") }, { waarde: "nee", label: t("Nee", "No") }] },
  ],
  uitkomst: function (a) {
    var iso = a.isolatie === "plan" && typeof bpData === "function" ? bpData("isolatie") : null;
    var r = kachelBereken(a, iso);
    var html = '<div class="spec-rij">' + specChip(t("Warmteverlies", "Heat loss"), formatGetal(r.hPerK.totaal) + " W/K") + specChip(t("Nodig bij " + a.buiten + " °C", "Needed at " + a.buiten + " °C"), formatGetal(r.piekW / 1000, 1) + " kW") +
      specChip(t("Diesel per nacht", "Diesel per night"), formatGetal(r.dieselL, 1) + " L") + specChip(t("Of propaan", "Or propane"), formatGetal(r.gasKg, 1) + " kg") + "</div>";
    if (a.isolatie === "plan" && !iso) html += melding("is-warning", t("Er staat nog geen isolatie in je bouwplan; ik reken met R 1,5. Doe eerst de isolatie-tool voor een preciezere uitkomst.", "There's no insulation in your build plan yet; I use R 1.5. Do the insulation tool first for a more precise result."));
    if (r.nachtW < 900 && r.nachtW > 0) html += melding("is-info", t("'s Nachts heb je gemiddeld maar ± ", "At night you only need about ") + formatGetal(r.nachtW) + t(" W nodig. Een dieselkachel van 2 kW brandt op zijn laagst ± 900 W en slaat dan aan en uit. Lang op de laagste stand stoken laat hem sneller vervuilen (verkolen); laat hem af en toe een half uur op vol vermogen draaien.", " W on average. A 2 kW diesel heater runs at about 900 W at its lowest and will cycle on and off. Long runs on the lowest setting make it soot up faster; run it at full power for half an hour now and then."));
    html += '<p class="veld-hint">' + t("Transmissie ", "Transmission ") + formatGetal(r.hPerK.transmissie) + t(" W/K, ventilatie ", " W/K, ventilation ") + formatGetal(r.hPerK.ventilatie) +
      t(" W/K. Overdag 20 °C, 's nachts 17 °C binnen. Lichaamswarmte en zon tel ik niet mee: dat maakt de uitkomst wat ruim.", " W/K. 20 °C inside by day, 17 °C at night. I don't count body heat or sun: that makes the result a little generous.") + "</p>";
    return { html: html, kern: [{ label: t("Vermogen", "Power"), waarde: formatGetal(r.piekW / 1000, 1) + " kW" }, { label: "Diesel", waarde: formatGetal(r.dieselL, 1) + t(" L/nacht", " L/night") }],
      data: { piekW: Math.round(r.piekW), dieselLNacht: Math.round(r.dieselL * 10) / 10, gasKgNacht: Math.round(r.gasKg * 100) / 100, uren: Number(a.uren) } };
  },
  opties: [
    { id: "diesel2", naam: t("Dieselkachel 2 kW (merk)", "Diesel heater 2 kW (brand)"), kort: t("Luchtverwarming op diesel uit je eigen tank.", "Air heating on diesel from your own tank."),
      pro: [t("Geen gas nodig, tankt mee met je bus", "No gas needed, fills up with your van"), t("Droge warmte: helpt tegen condens", "Dry heat: helps against condensation"), t("Merken als Webasto en Eberspächer hebben dealers in heel Europa", "Brands like Webasto and Eberspächer have dealers across Europe")],
      con: [t("Duur in aanschaf", "Expensive to buy"), t("Uitlaat en brandstofaftakking onder de bus", "Exhaust and fuel tap under the van"), t("Hoorbaar tikken van de doseerpomp", "Audible ticking of the dosing pump")],
      feiten: t("Stroom: ± 15–30 W tijdens het branden, kort meer bij het starten. ", "Power: ± 15–30 W while running, briefly more when starting. ") + khIndicatief(),
      score: function (a) {
        var r = kachelBereken(a, a.isolatie === "plan" && typeof bpData === "function" ? bpData("isolatie") : null), p = 12, why = [];
        if (r.klasseKw === 2) { p += 10; why.push(t("2 kW is genoeg voor jouw bus.", "2 kW is enough for your van.")); } else { p -= 15; why.push(t("Jij hebt meer dan 2 kW nodig.", "You need more than 2 kW.")); }
        if (Number(a.buiten) <= 0) p += 5;
        return { punten: p, redenen: why };
      },
      items: function () {
        return [{ naam: "Webasto Air Top 2000 STC", spec: t("2,0 kW · diesel · 12 V", "2.0 kW · diesel · 12 V"), prijs: 0, kg: 3, zoek: "Webasto Air Top 2000 STC diesel", sleutel: "webasto-at2000" },
          { naam: t("Webasto inbouwkit Air Top 2000 STC", "Webasto installation kit Air Top 2000 STC"), spec: t("leidingen, uitlaat, aanzuig, tankaftakking", "lines, exhaust, intake, tank fitting"), prijs: 228, kg: 3, zoek: "Webasto inbouwkit Air Top 2000 STC", sleutel: "webasto-at2000-kit" },
          { naam: "Webasto MultiControl HD", spec: t("bediening met weekklok", "controller with 7-day timer"), prijs: 120, kg: 0.3, zoek: "Webasto MultiControl HD", sleutel: "webasto-multicontrol" }];
      },
      data: function (a) { return { soort: "diesel", kw: 2, apparaten: [{ naam: t("Standkachel (ventilator)", "Diesel heater (fan)"), watt: 25, uren: Number(a.uren) / 2, voltage: 12 }] }; },
    },
    { id: "diesel2budget", naam: t("Dieselkachel 2 kW (budget)", "Diesel heater 2 kW (budget)"), kort: t("Hetzelfde principe, goedkoper merk.", "Same principle, cheaper brand."),
      pro: [t("Een fractie van de prijs van een Webasto", "A fraction of the price of a Webasto"), t("Werkt in de praktijk vaak prima", "Often works fine in practice")],
      con: [t("Wisselende kwaliteit en lastig aan onderdelen te komen", "Variable quality and parts can be hard to get"), t("Inbouw vraagt net zo veel zorg: uitlaat gasdicht naar buiten", "Install needs the same care: exhaust gas-tight to the outside"), t("Hang altijd een CO-melder op", "Always fit a CO alarm")],
      score: function (a) {
        var r = kachelBereken(a, a.isolatie === "plan" && typeof bpData === "function" ? bpData("isolatie") : null), p = 10;
        if (r.klasseKw === 2) p += 8; else p -= 15;
        return { punten: p, redenen: [] };
      },
      items: function () { return [{ naam: "Autoterm 2D (2 kW)", spec: t("diesel · 12 V · vaak uitverkocht, check de voorraad", "diesel · 12 V · often out of stock, check availability"), prijs: 0, kg: 4, zoek: "Autoterm 2D dieselkachel", sleutel: "autoterm-2d" }]; },
      data: function (a) { return { soort: "diesel", kw: 2, apparaten: [{ naam: t("Standkachel (ventilator)", "Diesel heater (fan)"), watt: 25, uren: Number(a.uren) / 2, voltage: 12 }] }; },
    },
    { id: "diesel4", naam: t("Dieselkachel 4 kW", "Diesel heater 4 kW"), kort: t("Voor grote of slecht geïsoleerde bussen in strenge vorst.", "For large or poorly insulated vans in hard frost."),
      pro: [t("Snel warm, ook bij −20 °C", "Warms up fast, even at −20 °C")],
      con: [t("Brandt in een goed geïsoleerde bus vooral op de laagste stand: meer kans op vervuiling", "In a well-insulated van it mostly runs at its lowest setting: more chance of sooting"), t("Duurder en zwaarder", "More expensive and heavier")],
      score: function (a) {
        var r = kachelBereken(a, a.isolatie === "plan" && typeof bpData === "function" ? bpData("isolatie") : null), p = 0, why = [];
        if (r.klasseKw === 4) { p += 25; why.push(t("Jouw warmteverlies vraagt meer dan 2 kW.", "Your heat loss calls for more than 2 kW.")); } else { p -= 10; why.push(t("Overkill voor jouw bus.", "Overkill for your van.")); }
        return { punten: p, redenen: why };
      },
      items: function () { return [{ naam: t("Dieselkachel 4 kW", "Diesel heater 4 kW"), spec: t("bijv. Webasto Air Top Evo 40", "e.g. Webasto Air Top Evo 40"), prijs: 0, kg: 6, zoek: "Webasto Air Top Evo 40" }]; },
      data: function (a) { return { soort: "diesel", kw: 4, apparaten: [{ naam: t("Standkachel (ventilator)", "Diesel heater (fan)"), watt: 35, uren: Number(a.uren) / 2, voltage: 12 }] }; },
    },
    { id: "gas", naam: t("Gaskachel met boiler (combi)", "Gas heater with boiler (combi)"), kort: t("Verwarmt lucht én maakt warm water, op propaan.", "Heats the air and makes hot water, on propane."),
      pro: [t("Warm water erbij in één toestel", "Hot water included in one unit"), t("Stil", "Quiet")],
      con: [t("Vraagt een gasinstallatie en een schoorsteen door wand of dak", "Needs a gas system and a flue through wall or roof"), t("Gasflessen raken in de winter snel leeg", "Gas bottles run empty fast in winter"), t("Duur en zwaar", "Expensive and heavy")],
      score: function (a) {
        var p = 0, why = [];
        if (a.gas === "ja") { p += 10; why.push(t("Je hebt al gas aan boord.", "You already have gas on board.")); } else { p -= 30; why.push(t("Zonder gas aan boord valt deze af.", "Without gas on board, this drops out.")); }
        return { punten: p, redenen: why };
      },
      items: function () { return [{ naam: t("Gas-combiverwarming (lucht + boiler)", "Gas combi heater (air + boiler)"), spec: t("bijv. Truma Combi 4", "e.g. Truma Combi 4"), prijs: 0, kg: 15, zoek: "Truma Combi 4" }]; },
      data: function (a) { return { soort: "gas", kw: 4, apparaten: [] }; },
    },
    { id: "elektrisch", naam: t("Elektrisch kacheltje op walstroom", "Electric heater on shore power"), kort: t("Alleen op de camping, met een aansluiting.", "Only on campsites, with a hook-up."),
      pro: [t("Goedkoop en zonder inbouw", "Cheap, no installation")],
      con: [t("Werkt niet off-grid: je accu kan dit niet leveren", "Doesn't work off-grid: your battery can't supply this"), t("Campingaansluitingen zijn vaak 4–10 A", "Campsite hook-ups are often 4–10 A")],
      score: function (a) { return { punten: Number(a.buiten) >= 10 ? 5 : -20, redenen: [t("Alleen als je altijd op walstroom staat.", "Only if you're always on shore power.")] }; },
      items: function () { return [{ naam: t("Keramisch kacheltje 230 V met lage stand", "Ceramic heater 230 V with low setting"), spec: t("bijv. 500/1000 W, past op een 4 A-aansluiting", "e.g. 500/1000 W, fits a 4 A hook-up"), prijs: 30, kg: 1.5, zoek: t("keramisch kacheltje 500W", "ceramic heater 500W") }]; },
      data: function () { return { soort: "elektrisch", kw: 1, apparaten: [] }; },
    },
  ],
};

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", function () { khStart(KH_KACHEL); });
if (typeof module !== "undefined" && module.exports) module.exports = { kachelBereken: kachelBereken, kachelVerliesPerK: kachelVerliesPerK, KACHEL: KACHEL };
