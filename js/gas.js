/* ============================================================
   Gasflessen-planner — verbruik per dag → hoe lang een fles meegaat
   en welk flessysteem bij je reis past.
   Koken: pit van 1,6 kW, 12,8 kWh per kg propaan.
   Absorptiekoelkast: ± 300 g per etmaal (aanname, zie koelkast-tool).
   Gaskachel: uit de standkachel-tool (kg per nacht), anders 0,6 kg/nacht.
   ============================================================ */
var GAS_KOOK_G = { geen: 0, weinig: 31, normaal: 63, veel: 125 }; /* 1,6 kW × 0,25/0,5/1 u ÷ 12,8 */
function gasPerDag(a) {
  var kachel = 0;
  if (a.kachel === "ja") { var k = typeof bpData === "function" && bpData("standkachel"); kachel = k && k.gasKgNacht ? k.gasKgNacht * 1000 : 600; }
  return GAS_KOOK_G[a.koken] + (a.koelkast === "ja" ? 300 : 0) + kachel;
}
function gasFlesDagen(gram, kg) { return gram > 0 ? Math.floor(kg * 1000 / gram) : Infinity; }

var KH_GAS = {
  id: "gas", kernLabel: t("Gassysteem", "Gas system"),
  vragen: [
    { id: "koken", label: t("Koken op gas", "Cooking on gas"), standaard: function () {
        var k = typeof bpData === "function" && bpData("koken"); if (!k) return "normaal"; if (k.soort !== "gas") return "geen";
        return ({ weinig: "weinig", normaal: "normaal", veel: "veel" })[k.antw && k.antw.hoeveel] || "normaal"; },
      opties: [{ waarde: "geen", label: t("Nee", "No") }, { waarde: "weinig", label: t("Koffie en een eitje", "Coffee and an egg") }, { waarde: "normaal", label: t("Eén maaltijd", "One meal") }, { waarde: "veel", label: t("Uitgebreid", "Proper cooking") }] },
    { id: "koelkast", label: t("Absorptiekoelkast op gas", "Absorption fridge on gas"), standaard: function () { var k = typeof bpData === "function" && bpData("koelkast"); return k && k.soort === "absorptie" ? "ja" : "nee"; },
      opties: [{ waarde: "nee", label: t("Nee", "No") }, { waarde: "ja", label: t("Ja", "Yes") }] },
    { id: "kachel", label: t("Verwarming op gas", "Heating on gas"), standaard: function () { var k = typeof bpData === "function" && bpData("standkachel"); return k && k.soort === "gas" ? "ja" : "nee"; },
      opties: [{ waarde: "nee", label: t("Nee", "No") }, { waarde: "ja", label: t("Ja", "Yes") }] },
    { id: "dagen", label: t("Hoe lang wil je vooruit zonder te vullen of te ruilen?", "How long do you want to go without refilling or swapping?"), standaard: "14",
      opties: [{ waarde: "7", label: t("1 week", "1 week") }, { waarde: "14", label: t("2 weken", "2 weeks") }, { waarde: "30", label: t("Een maand", "A month") }] },
    { id: "landen", label: t("Waar reis je?", "Where do you travel?"), standaard: "europa",
      opties: [{ waarde: "thuis", label: t("Vooral in eigen land", "Mostly at home") }, { waarde: "europa", label: t("Door heel Europa", "All over Europe") }] },
  ],
  uitkomst: function (a) {
    var g = gasPerDag(a);
    if (!g) return { html: melding("is-info", t("Zonder gasverbruikers heb je geen gasfles nodig. Kies hieronder 'geen gas'.", "Without gas appliances you don't need a bottle. Pick 'no gas' below.")), kern: [], data: { gramPerDag: 0, vullingKg: 0 } };
    var nodigKg = g * Number(a.dagen) / 1000;
    return {
      html: '<div class="spec-rij">' + specChip(t("Verbruik", "Use"), formatGetal(g) + " g/" + t("dag", "day")) + specChip(t("Nodig voor " + a.dagen + " dagen", "Needed for " + a.dagen + " days"), formatGetal(nodigKg, 1) + " kg") +
        specChip(t("Fles 5 kg", "5 kg bottle"), formatGetal(gasFlesDagen(g, 5)) + t(" dagen", " days")) + specChip(t("Fles 11 kg", "11 kg bottle"), formatGetal(gasFlesDagen(g, 11)) + t(" dagen", " days")) + "</div>" +
        '<p class="veld-hint">' + t("Koken: een pit van 1,6 kW gebruikt ± 125 g propaan per uur (1,6 kW ÷ 12,8 kWh/kg). Neem altijd twee flessen mee: één in gebruik, één reserve.", "Cooking: a 1.6 kW burner uses about 125 g of propane per hour (1.6 kW ÷ 12.8 kWh/kg). Always carry two bottles: one in use, one spare.") + "</p>",
      kern: [{ label: t("Verbruik", "Use"), waarde: formatGetal(g) + " g/" + t("dag", "day") }],
      data: { gramPerDag: g, nodigKg: Math.round(nodigKg * 10) / 10 },
    };
  },
  opties: [
    { id: "ruil", naam: t("Ruilflessen (staal)", "Exchange bottles (steel)"), kort: t("Twee stalen propaanflessen die je bij een verkooppunt omruilt.", "Two steel propane bottles you swap at a dealer."),
      pro: [t("Goedkoopste begin", "Cheapest to start"), t("In eigen land overal te ruilen", "Easy to swap at home")],
      con: [t("Over de grens past je fles vaak niet op het ruilsysteem: andere aansluiting, ander merk", "Across borders your bottle often doesn't fit the local exchange: different connector, different brand"), t("Een volle stalen fles van 11 kg weegt ± 2× zijn inhoud", "A full 11 kg steel bottle weighs about twice its contents")],
      score: function (a) { var p = 8, r = []; if (a.landen === "europa") { p -= 12; r.push(t("Door heel Europa wordt ruilen lastig.", "Across Europe, swapping gets awkward.")); } else p += 8; return { punten: gasPerDag(a) ? p : -60, redenen: r }; },
      items: function () { return [{ naam: t("2× propaanfles (staal)", "2× propane bottle (steel)"), spec: t("5 of 10,5/11 kg, statiegeld bij je gasleverancier", "5 or 10.5/11 kg, deposit at your gas dealer"), prijs: 0, kg: 22, zoek: t("propaan gasfles", "propane gas bottle") },
        { naam: t("Gasdrukregelaar 30 mbar + slang", "30 mbar gas regulator + hose"), spec: t("30 mbar is de Europese norm voor campers", "30 mbar is the European standard for campers"), prijs: 30, kg: 0.5, zoek: t("gasdrukregelaar 30 mbar camper", "30 mbar gas regulator campervan") }]; },
      data: function () { return { vullingKg: 21, systeem: "ruil" }; },
    },
    { id: "tankfles", naam: t("Bijvulbare tankfles (LPG)", "Refillable LPG bottle"), kort: t("Een vaste fles die je aan de autogas-pomp bijtankt.", "A fixed bottle you refill at an autogas (LPG) pump."),
      pro: [t("Bijvullen bij LPG-tankstations door heel Europa", "Refill at LPG stations across Europe"), t("Goedkoper per kilo dan ruilflessen", "Cheaper per kilo than exchange bottles"), t("Tankt maar 80% vol: met een overvulbeveiliging", "Only fills to 80%: with an overfill stop")],
      con: [t("Duurder in aanschaf, met een vulpunt naar buiten", "More expensive to buy, with a filler point to the outside"), t("Je hebt per land een vuladapter nodig", "You need a filling adapter per country"), t("Autogas is een mengsel van propaan en butaan; in de winter is het butaandeel lastig", "Autogas is a propane/butane mix; the butane part is awkward in winter")],
      score: function (a) { var p = 10, r = []; if (a.landen === "europa") { p += 12; r.push(t("Door heel Europa is bijtanken het handigst.", "Across Europe, refilling is the easiest.")); } if (Number(a.dagen) >= 14) p += 4; return { punten: gasPerDag(a) ? p : -60, redenen: r }; },
      items: function () { return [{ naam: t("Bijvulbare gastankfles 11 kg + vulset", "Refillable gas bottle 11 kg + filling kit"), spec: t("met 80%-stop en vulpunt naar buiten", "with 80% stop and external filler"), prijs: 0, kg: 12, zoek: t("bijvulbare gastankfles camper 11 kg", "refillable LPG bottle campervan 11 kg") },
        { naam: t("Set vuladapters Europa", "Europe LPG filling adapter set"), spec: t("bajonet, ACME, Euronozzle, dish", "bayonet, ACME, Euronozzle, dish"), prijs: 30, kg: 0.5, zoek: t("LPG vuladapter set Europa", "LPG filling adapter set Europe") }]; },
      data: function () { return { vullingKg: 9, systeem: "tankfles" }; },
    },
    { id: "geen", naam: t("Geen gas", "No gas"), kort: t("Alles elektrisch of op diesel.", "Everything electric or on diesel."),
      pro: [t("Geen gasbak, geen keuring, geen flessen", "No gas locker, no inspection, no bottles")],
      con: [t("Koken op inductie vraagt een grote accu", "Induction cooking needs a big battery")],
      score: function (a) { return { punten: gasPerDag(a) ? -40 : 50, redenen: gasPerDag(a) ? [] : [t("Je hebt geen gasverbruikers gekozen.", "You chose no gas appliances.")] }; },
      items: function () { return []; },
      data: function () { return { vullingKg: 0, systeem: "geen" }; },
    },
  ],
};

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", function () { khStart(KH_GAS); });
if (typeof module !== "undefined" && module.exports) module.exports = { gasPerDag: gasPerDag, gasFlesDagen: gasFlesDagen };
