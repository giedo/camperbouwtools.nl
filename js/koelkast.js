/* Keuzehulp koelkast — compressor (inbouw of koelbox), absorptie of passief.
   Verbruik compressor: 45 W × ± 8 u (± 40% looptijd, gelijk aan de elektra-tool); bij hitte ± 11 u. */
var KH_KOELKAST = {
  id: "koelkast", kernLabel: t("Koelkast", "Fridge"),
  vragen: [
    { id: "personen", label: t("Met hoeveel personen reis je?", "How many people travel?"), standaard: "2",
      opties: [{ waarde: "1", label: "1" }, { waarde: "2", label: "2" }, { waarde: "3", label: "3+" }] },
    { id: "dagen", label: t("Hoeveel dagen tussen twee keer boodschappen doen?", "How many days between grocery runs?"), standaard: "3",
      opties: [{ waarde: "1", label: t("1–2 dagen", "1–2 days") }, { waarde: "3", label: t("3–4 dagen", "3–4 days") }, { waarde: "5", label: t("5+ dagen", "5+ days") }] },
    { id: "plek", label: t("Waar sta je meestal?", "Where do you usually stay?"), standaard: "mix",
      opties: [{ waarde: "camping", label: t("Campings met stroom", "Campsites with power") }, { waarde: "mix", label: t("Mix", "Mix") }, { waarde: "offgrid", label: t("Vrijstaan, off-grid", "Off-grid") }] },
    { id: "gas", label: t("Komt er een vaste gasinstallatie in je bus?", "Will your van have a fixed gas system?"), standaard: "nee",
      opties: [{ waarde: "ja", label: t("Ja", "Yes") }, { waarde: "nee", label: t("Nee", "No") }] },
    { id: "warm", label: t("Reis je in de zomer in Zuid-Europa?", "Do you travel in southern Europe in summer?"), standaard: "ja",
      opties: [{ waarde: "ja", label: t("Ja, het wordt heet", "Yes, it gets hot") }, { waarde: "nee", label: t("Nee, vooral gematigd", "No, mostly mild") }] },
    { id: "vast", label: t("Wil je hem vast inbouwen?", "Do you want to build it in?"), standaard: "ja",
      opties: [{ waarde: "ja", label: t("Ja, in de keuken", "Yes, in the kitchen") }, { waarde: "nee", label: t("Nee, los en verplaatsbaar", "No, loose and portable") }] },
  ],
  uitkomst: function (a) {
    var liter = koelkastLiter(a), wh = koelkastWh(a);
    return {
      html: '<div class="spec-rij">' + specChip(t("Inhoud", "Volume"), "± " + liter + " L") + specChip(t("Verbruik compressor", "Compressor use"), "± " + wh + " Wh/" + t("dag", "day")) + "</div>" +
        '<p class="veld-hint">' + t("Inhoud: mijn vuistregel van 15 L basis + 15 L per persoon + 5 L per extra dag tussen de boodschappen. Verbruik: 45 W die ", "Volume: my rule of thumb of 15 L base + 15 L per person + 5 L per extra day between shops. Use: 45 W running ") +
        (a.warm === "ja" ? t("bij hitte ± 11 uur per etmaal aanslaat.", "about 11 hours a day in the heat.") : t("± 8 uur per etmaal aanslaat (± 40% van de tijd).", "about 8 hours a day (about 40% of the time).")) + "</p>",
      kern: [{ label: t("Inhoud", "Volume"), waarde: "± " + liter + " L" }],
      data: { liter: liter },
    };
  },
  opties: [
    { id: "inbouw", naam: t("Compressorkoelkast, inbouw", "Built-in compressor fridge"), kort: t("Een echte koelkast met deur, op 12 V.", "A proper fridge with a door, on 12 V."),
      pro: [t("Koelt ook bij hitte goed", "Cools well in the heat too"), t("Zuinig: ± 300–500 Wh per dag", "Efficient: ± 300–500 Wh a day"), t("Staat niet in de weg, deur aan de voorkant", "Out of the way, front-opening door")],
      con: [t("Duur", "Expensive"), t("Hoorbaar zoemen als hij aanslaat", "Audible hum when running"), t("Vraagt een goede accu en zonnepanelen", "Needs a decent battery and solar")],
      score: function (a) {
        var p = 10, r = [];
        if (a.plek === "offgrid") { p += 10; r.push(t("Off-grid wil je een zuinige 12V-koelkast.", "Off-grid you want an efficient 12 V fridge.")); }
        if (a.warm === "ja") { p += 5; r.push(t("Een compressor koelt ook bij 35 °C door.", "A compressor keeps cooling at 35 °C.")); }
        if (a.vast === "ja") p += 15; else { p -= 15; r.push(t("Jij wilt hem juist los.", "You want it loose.")); }
        return { punten: p, redenen: r };
      },
      items: function (a) { return [{ naam: "Dometic CoolMatic CRX 50", spec: t("50 L · 12/24 V · uitneembaar vriesvak", "50 L · 12/24 V · removable freezer"), prijs: 949, kg: 19, zoek: "Dometic CRX 50", sleutel: "dometic-crx-50" }]; },
      data: function (a) { return { soort: "compressor", apparaten: [{ naam: t("Compressorkoelkast", "Compressor fridge"), watt: 45, uren: a.warm === "ja" ? 11 : 8, voltage: 12 }] }; },
    },
    { id: "koelbox", naam: t("Compressor-koelbox", "Compressor cool box"), kort: t("Dezelfde techniek, maar los en met een deksel bovenop.", "The same technology, but loose with a lid on top."),
      pro: [t("Geen inbouw: zet hem waar je wilt", "No install: put it where you like"), t("Mee naar buiten of naar huis", "Take it outside or home"), t("Kan vaak ook vriezen", "Can often freeze too")],
      con: [t("Pakken van onderuit is onhandig", "Reaching to the bottom is awkward"), t("Kost vloer- of bankruimte", "Takes floor or bench space")],
      score: function (a) {
        var p = 8, r = [];
        if (a.vast === "nee") { p += 15; r.push(t("Past bij je wens om hem los te houden.", "Fits your wish to keep it loose.")); } else p -= 10;
        if (a.plek === "offgrid") p += 8;
        if (a.warm === "ja") p += 5;
        if (a.personen === "3") { p -= 5; r.push(t("Met 3+ personen wordt 46 L krap.", "With 3+ people 46 L gets tight.")); }
        return { punten: p, redenen: r };
      },
      items: function () { return [{ naam: "Dometic CFX3 45", spec: t("46 L · 12/24/230 V · app", "46 L · 12/24/230 V · app"), prijs: 849, kg: 18, zoek: "Dometic CFX3 45", sleutel: "dometic-cfx3-45" }]; },
      data: function (a) { return { soort: "compressor", apparaten: [{ naam: t("Compressor-koelbox", "Compressor cool box"), watt: 45, uren: a.warm === "ja" ? 11 : 8, voltage: 12 }] }; },
    },
    { id: "absorptie", naam: t("Absorptiekoelkast (3-weg)", "Absorption fridge (3-way)"), kort: t("Koelt op gas, 230 V of 12 V tijdens het rijden.", "Cools on gas, 230 V or 12 V while driving."),
      pro: [t("Geruisloos", "Silent"), t("Op gas draait hij zonder je accu leeg te trekken", "On gas it runs without draining your battery")],
      con: [t("Op 12 V alleen tijdens het rijden: hij trekt dan veel stroom", "On 12 V only while driving: it draws a lot of current then"), t("Koelt minder goed bij hitte", "Cools less well in the heat"), t("Vraagt een gasinstallatie en ventilatieroosters naar buiten", "Needs a gas system and vents to the outside"), t("Bus moet redelijk waterpas staan", "The van must stand fairly level")],
      feiten: t("Gasverbruik: ik reken met ± 300 g per etmaal als aanname; dat verschilt per model en buitentemperatuur, dus kijk op het typeplaatje.", "Gas use: I assume ± 300 g per day; it differs per model and outside temperature, so check the rating plate."),
      score: function (a) {
        var p = 0, r = [];
        if (a.gas === "nee") { p -= 60; r.push(t("Zonder gasinstallatie mis je zijn grootste voordeel.", "Without a gas system you lose its main advantage.")); }
        else if (a.plek === "offgrid") { p += 8; r.push(t("Op gas koel je off-grid zonder accu.", "On gas you cool off-grid without the battery.")); }
        if (a.warm === "ja") { p -= 15; r.push(t("Boven ± 30 °C haalt een absorptiekoelkast het vaak niet meer.", "Above about 30 °C an absorption fridge often can't keep up.")); }
        if (a.plek === "camping") p += 5;
        if (a.vast === "nee") p -= 10;
        return { punten: p, redenen: r };
      },
      items: function () { return [{ naam: t("Dometic absorptiekoelkast (RM 5000-serie)", "Dometic absorption fridge (RM 5000 series)"), spec: t("3-weg: gas · 230 V · 12 V", "3-way: gas · 230 V · 12 V"), prijs: 0, kg: 20, zoek: "Dometic RM 5310", sleutel: "dometic-rm-5310" }]; },
      data: function () { return { soort: "absorptie", apparaten: [], gasGramPerDag: 300 }; },
    },
    { id: "passief", naam: t("Passieve koelbox", "Passive cool box"), kort: t("Koelbox met koelelementen of ijs, zonder stroom.", "Cool box with ice packs, no power."),
      pro: [t("Goedkoop en licht", "Cheap and light"), t("Geen stroom, geen techniek", "No power, no tech")],
      con: [t("Houdt het maar 1–2 dagen koel", "Only stays cold for 1–2 days"), t("Je moet steeds ijs of elementen invriezen", "You keep needing ice or frozen packs")],
      score: function (a) {
        var p = -5, r = [];
        if (a.dagen === "1" && a.plek === "camping") { p += 15; r.push(t("Korte tripjes op campings: dan kan dit prima.", "Short trips on campsites: this can be fine.")); }
        if (a.plek === "offgrid") p -= 20;
        if (a.warm === "ja") p -= 10;
        if (a.dagen !== "1") p -= 15;
        return { punten: p, redenen: r };
      },
      items: function () { return []; },
      data: function () { return { soort: "passief", apparaten: [] }; },
    },
  ],
};
function koelkastLiter(a) { return 15 + 15 * Number(a.personen) + ({ "1": 0, "3": 10, "5": 20 }[a.dagen] || 0); }
function koelkastWh(a) { return 45 * (a.warm === "ja" ? 11 : 8); }

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", function () { khStart(KH_KOELKAST); });
if (typeof module !== "undefined" && module.exports) module.exports = { KH_KOELKAST: KH_KOELKAST, koelkastLiter: koelkastLiter };
