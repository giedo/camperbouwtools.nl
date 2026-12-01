/* Keuzehulp koken — vaste gaskookplaat, gascassette, inductie op de accu of diesel.
   Gasverbruik: g/u = vermogen (kW) × 1000 ÷ 12,8 kWh/kg (stookwaarde propaan, onderwaarde ± 46 MJ/kg). */
var PROPAAN_KWH_PER_KG = 12.8;
var KOOKUREN = { weinig: 0.25, normaal: 0.5, veel: 1 };
var KH_KOKEN = {
  id: "koken", kernLabel: t("Koken", "Cooking"),
  vragen: [
    { id: "hoeveel", label: t("Hoeveel kook je per dag?", "How much do you cook per day?"), standaard: "normaal",
      opties: [{ waarde: "weinig", label: t("Koffie en een eitje", "Coffee and an egg") }, { waarde: "normaal", label: t("Eén warme maaltijd", "One hot meal") }, { waarde: "veel", label: t("Uitgebreid, elke dag", "Proper cooking, every day") }] },
    { id: "plek", label: t("Waar sta je meestal?", "Where do you usually stay?"), standaard: "mix",
      opties: [{ waarde: "camping", label: t("Campings met stroom", "Campsites with power") }, { waarde: "mix", label: t("Mix", "Mix") }, { waarde: "offgrid", label: t("Vrijstaan, off-grid", "Off-grid") }] },
    { id: "gas", label: t("Wil je gas aan boord?", "Do you want gas on board?"), standaard: "maakt-niet-uit",
      opties: [{ waarde: "ja", label: t("Ja, prima", "Yes, fine") }, { waarde: "maakt-niet-uit", label: t("Maakt niet uit", "Don't mind") }, { waarde: "nee", label: t("Liever niet", "Rather not") }] },
    { id: "accu", label: t("Plan je een grote accu (± 200 Ah of meer) met een omvormer van 2000 W?", "Are you planning a big battery (± 200 Ah or more) with a 2000 W inverter?"), standaard: "weet-niet",
      opties: [{ waarde: "ja", label: t("Ja", "Yes") }, { waarde: "weet-niet", label: t("Weet ik nog niet", "Not sure yet") }, { waarde: "nee", label: t("Nee", "No") }] },
    { id: "koud", label: t("Kook je ook bij vorst?", "Do you also cook in freezing weather?"), standaard: "nee",
      opties: [{ waarde: "ja", label: t("Ja, ook in de winter", "Yes, in winter too") }, { waarde: "nee", label: t("Nee", "No") }] },
  ],
  uitkomst: function (a) {
    var u = KOOKUREN[a.hoeveel];
    var gram = Math.round(1.6 * 1000 / PROPAAN_KWH_PER_KG * u);
    var wh = Math.round(1500 * u / 0.9);
    return {
      html: '<div class="spec-rij">' + specChip(t("Kooktijd", "Cooking time"), formatGetal(u * 60) + " min/" + t("dag", "day")) +
        specChip(t("Op gas", "On gas"), "± " + gram + " g/" + t("dag", "day")) + specChip(t("Op inductie", "On induction"), "± " + formatGetal(wh) + " Wh/" + t("dag", "day")) + "</div>" +
        '<p class="veld-hint">' + t("Gas: één pit van 1,6 kW, 12,8 kWh per kilo propaan. Inductie: 1500 W via een omvormer met 90% rendement. Zo zie je meteen wat koken met je accu doet.", "Gas: one 1.6 kW burner, 12.8 kWh per kilo of propane. Induction: 1500 W through an inverter at 90% efficiency. So you see straight away what cooking does to your battery.") + "</p>",
      kern: [{ label: t("Kooktijd", "Cooking time"), waarde: formatGetal(u * 60) + " min/" + t("dag", "day") }],
    };
  },
  opties: [
    { id: "gas", naam: t("Vaste gaskookplaat", "Fixed gas hob"), kort: t("Twee pitten op een gasfles in een eigen, geventileerde gasbak.", "Two burners on a gas bottle in its own ventilated locker."),
      pro: [t("Krachtig en vertrouwd", "Powerful and familiar"), t("Kost je accu niets", "Costs your battery nothing"), t("Een fles van 5–11 kg gaat weken mee", "A 5–11 kg bottle lasts for weeks")],
      con: [t("Vraagt een gasbak met ventilatie naar buiten en vakwerk bij de leidingen", "Needs a gas locker vented to the outside and proper work on the lines"), t("Flesaansluitingen verschillen per land", "Bottle connectors differ per country"), t("Verbranding en vocht in de bus: ventileer en hang een CO-melder op", "Combustion and moisture inside: ventilate and fit a CO alarm")],
      feiten: t("Laat de installatie door een erkend gasinstallateur aanleggen of keuren.", "Have the system installed or checked by a qualified gas fitter."),
      score: function (a) {
        var p = 10, r = [];
        if (a.gas === "nee") { p -= 60; r.push(t("Je wilt geen gas aan boord.", "You don't want gas on board.")); }
        if (a.gas === "ja") p += 8;
        if (a.plek === "offgrid") { p += 8; r.push(t("Off-grid kost gas je accu niets.", "Off-grid, gas costs your battery nothing.")); }
        if (a.hoeveel === "veel") p += 6;
        return { punten: p, redenen: r };
      },
      items: function () {
        return [{ naam: "Dometic CE00 (2 pits + spoelbak)", spec: t("1,6 + 1,0 kW · 30 mbar · inbouw", "1.6 + 1.0 kW · 30 mbar · built-in"), prijs: 342, kg: 7, zoek: "Dometic CE00 kookplaat spoelbak", sleutel: "dometic-ce00" }];
      },
      data: function (a) { return { soort: "gas", gasGramPerDag: Math.round(1.6 * 1000 / PROPAAN_KWH_PER_KG * KOOKUREN[a.hoeveel]), apparaten: [] }; },
    },
    { id: "cassette", naam: t("Losse gascassette-brander", "Portable gas cartridge stove"), kort: t("Eén pit op butaancassettes, los neer te zetten.", "One burner on butane cartridges, loose."),
      pro: [t("Goedkoop en zonder inbouw", "Cheap, no installation"), t("Ook buiten te gebruiken", "Use it outside too")],
      con: [t("Butaan verdampt slecht rond en onder 0 °C", "Butane vaporises poorly around and below 0 °C"), t("Per kilo gas veel duurder dan een fles", "Much more expensive per kilo of gas than a bottle"), t("Lege cassettes als afval", "Empty cartridges as waste")],
      score: function (a) {
        var p = 5, r = [];
        if (a.koud === "ja") { p -= 25; r.push(t("Bij vorst laat butaan je in de steek.", "In frost, butane lets you down.")); }
        if (a.hoeveel === "weinig") { p += 12; r.push(t("Voor koffie en een eitje is dit genoeg.", "For coffee and an egg this is enough.")); }
        if (a.hoeveel === "veel") p -= 10;
        if (a.gas === "nee") p -= 10;
        return { punten: p, redenen: r };
      },
      items: function () { return [{ naam: t("Gascassette-kooktoestel (butaan)", "Gas cartridge stove (butane)"), spec: t("1 pit · los", "1 burner · loose"), prijs: 30, kg: 2, zoek: t("gascassette kooktoestel camping", "butane cartridge camping stove") }]; },
      data: function (a) { return { soort: "cassette", apparaten: [] }; },
    },
    { id: "inductie", naam: t("Inductie op de accu", "Induction on the battery"), kort: t("Een inductieplaat op 230 V via de omvormer.", "An induction hob on 230 V through the inverter."),
      pro: [t("Geen gas aan boord: geen gasbak, geen keuring", "No gas on board: no locker, no inspection"), t("Geen verbrandingsgassen en minder vocht", "No combustion fumes and less moisture"), t("Snel en goed te regelen", "Fast and easy to control")],
      con: [t("Vraagt een omvormer van ± 2000 W en dikke kabels", "Needs a ± 2000 W inverter and thick cables"), t("Trekt je accu hard leeg: reken op een grote LiFePO4-accu en veel zon", "Drains your battery hard: plan for a big LiFePO4 battery and lots of solar"), t("In de winter off-grid lastig bij te laden", "Hard to recharge off-grid in winter")],
      feiten: t("Kies een plaat die je op ± 1500 W kunt begrenzen; dan volstaat een omvormer van 2000 W.", "Pick a hob you can limit to about 1500 W; a 2000 W inverter will then do."),
      score: function (a) {
        var p = 4, r = [];
        if (a.accu === "ja") { p += 15; r.push(t("Met jouw accuplan kan dit.", "Your battery plan can handle this.")); }
        if (a.accu === "nee") { p -= 25; r.push(t("Zonder grote accu en omvormer gaat dit niet.", "Without a big battery and inverter this won't work.")); }
        if (a.gas === "nee") { p += 15; r.push(t("Past bij je wens om zonder gas te reizen.", "Fits your wish to travel without gas.")); }
        if (a.plek === "camping") { p += 8; r.push(t("Op de camping kook je op walstroom.", "On campsites you cook on shore power.")); }
        if (a.koud === "ja" && a.plek === "offgrid") p -= 10;
        if (a.hoeveel === "veel" && a.plek === "offgrid") p -= 6;
        return { punten: p, redenen: r };
      },
      items: function () { return [{ naam: t("Inductiekookplaat 1 zone (vermogen instelbaar)", "Induction hob, 1 zone (adjustable power)"), spec: t("230 V · begrens op ± 1500 W", "230 V · limit to ± 1500 W"), prijs: 70, kg: 3, zoek: t("inductiekookplaat 1 zone instelbaar vermogen", "single induction hob adjustable power") }]; },
      data: function (a) { return { soort: "inductie", apparaten: [{ naam: t("Inductiekookplaat", "Induction hob"), watt: 1500, uren: KOOKUREN[a.hoeveel], voltage: 230 }] }; },
    },
    { id: "diesel", naam: t("Diesel-kooktoestel", "Diesel cooker"), kort: t("Kookt op diesel uit de tank van je bus.", "Cooks on diesel from your van's tank."),
      pro: [t("Geen gas en weinig stroom", "No gas and little power"), t("Eén brandstof voor kachel én koken", "One fuel for heater and cooker")],
      con: [t("Duur in aanschaf", "Expensive to buy"), t("Traag op temperatuur", "Slow to heat up"), t("Vraagt een uitlaat door de bodem en een brandstofaftakking", "Needs an exhaust through the floor and a fuel tap")],
      score: function (a) {
        var p = -2, r = [];
        if (a.gas === "nee") { p += 10; r.push(t("Een gasvrij alternatief dat je accu spaart.", "A gas-free option that spares your battery.")); }
        if (a.accu === "nee" && a.gas === "nee") p += 10;
        if (a.hoeveel === "weinig") p -= 10;
        return { punten: p, redenen: r };
      },
      items: function () { return [{ naam: t("Diesel-kooktoestel", "Diesel cooker"), spec: t("bijv. met keramische kookplaat · 12 V", "e.g. with ceramic hob · 12 V"), prijs: 0, kg: 8, zoek: t("diesel kooktoestel camper", "diesel cooker campervan") }]; },
      data: function () { return { soort: "diesel", apparaten: [] }; },
    },
  ],
};

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", function () { khStart(KH_KOKEN); });
if (typeof module !== "undefined" && module.exports) module.exports = { KH_KOKEN: KH_KOKEN };
