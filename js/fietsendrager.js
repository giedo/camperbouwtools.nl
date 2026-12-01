/* Keuzehulp fietsendrager — achterdeuren, trekhaak, binnen (garage) of dak.
   Fietsgewicht: ± 14 kg gewoon, ± 25 kg e-bike (gangbare range 22–28 kg). Alles achter de achteras
   drukt de achteras extra in en lift de vooras: dat rekent de aslast-tool door. */
var FIETS_KG = { gewoon: 14, ebike: 25 };
function fietsenKg(a) { return Number(a.aantal) * (a.ebike === "ja" ? FIETS_KG.ebike : FIETS_KG.gewoon); }
var KH_FIETS = {
  id: "fietsendrager", kernLabel: t("Fietsen", "Bikes"),
  vragen: [
    { id: "aantal", label: t("Hoeveel fietsen gaan er mee?", "How many bikes come along?"), standaard: "2",
      opties: [{ waarde: "0", label: t("Geen", "None") }, { waarde: "1", label: "1" }, { waarde: "2", label: "2" }, { waarde: "3", label: "3–4" }] },
    { id: "ebike", label: t("Zijn het e-bikes?", "Are they e-bikes?"), standaard: "nee",
      opties: [{ waarde: "ja", label: t("Ja", "Yes") }, { waarde: "nee", label: t("Nee", "No") }] },
    { id: "trekhaak", label: t("Heeft je bus een trekhaak?", "Does your van have a tow bar?"), standaard: "nee",
      opties: [{ waarde: "ja", label: t("Ja", "Yes") }, { waarde: "nee", label: t("Nee", "No") }] },
    { id: "garage", label: t("Komt er een hoog bed met ruimte (garage) eronder?", "Will there be a high bed with space (a garage) underneath?"), standaard: "nee",
      opties: [{ waarde: "ja", label: t("Ja", "Yes") }, { waarde: "nee", label: t("Nee", "No") }] },
    { id: "deuren", label: t("Gebruik je de achterdeuren vaak?", "Do you use the rear doors a lot?"), standaard: "ja",
      opties: [{ waarde: "ja", label: t("Ja, dagelijks", "Yes, daily") }, { waarde: "nee", label: t("Af en toe", "Now and then") }] },
    { id: "bus", label: t("Welke bus?", "Which van?"), standaard: "ducato",
      opties: [{ waarde: "ducato", label: "Ducato / Boxer / Jumper" }, { waarde: "anders", label: t("Andere bus", "Other van") }] },
  ],
  uitkomst: function (a) {
    if (a.aantal === "0") return { html: melding("is-info", t("Geen fietsen mee: dan hoef je hier niets te kiezen. De keuze 'binnen' bewaart 0 kg.", "No bikes: nothing to choose here. The 'inside' option saves 0 kg.")), kern: [], data: { fietsenKg: 0 } };
    var kg = fietsenKg(a);
    return {
      html: '<div class="spec-rij">' + specChip(t("Fietsen", "Bikes"), (a.aantal === "3" ? "3–4" : a.aantal) + (a.ebike === "ja" ? " e-bike" : "")) + specChip(t("Gewicht fietsen", "Bike weight"), "± " + kg + " kg") + "</div>" +
        '<p class="veld-hint">' + t("Ik reken met ± 14 kg per gewone fiets en ± 25 kg per e-bike. Haal de accu's van e-bikes eraf tijdens het rijden: dat scheelt een paar kilo op de drager.", "I assume ± 14 kg per regular bike and ± 25 kg per e-bike. Take the e-bike batteries off while driving: that saves a few kilos on the rack.") + "</p>",
      kern: [{ label: t("Gewicht fietsen", "Bike weight"), waarde: "± " + kg + " kg" }],
      data: { fietsenKg: kg },
    };
  },
  opties: [
    { id: "deur", naam: t("Drager op de achterdeuren", "Rear-door rack"), kort: t("Vast op de deur(en), fietsen hangen achter de bus.", "Fixed to the door(s), bikes hang behind the van."),
      pro: [t("Geen trekhaak nodig", "No tow bar needed"), t("Blijft gewoon zitten", "Stays on")],
      con: [t("Deuren worden zwaar en lastig open te zetten", "Doors get heavy and awkward to open"), t("Vaak een lage maximale belasting: check het model voor e-bikes", "Often a low maximum load: check the model for e-bikes"), t("Gewicht hangt ver achter de achteras", "Weight hangs far behind the rear axle")],
      score: function (a) {
        var p = 8, r = [];
        if (a.ebike === "ja") { p -= 12; r.push(t("Met e-bikes zit je snel aan de maximale belasting van een deurdrager.", "With e-bikes you quickly hit a door rack's load limit.")); }
        if (a.deuren === "ja") { p -= 10; r.push(t("Jij gebruikt de achterdeuren dagelijks.", "You use the rear doors daily.")); }
        if (a.trekhaak === "nee") p += 6;
        if (a.aantal === "3") p -= 8;
        return { punten: p, redenen: r };
      },
      items: function (a) {
        return a.bus === "ducato"
          ? [{ naam: "Fiamma Carry-Bike 200 DJ (Ducato > 2006)", spec: t("2 fietsen · op de rechter achterdeur · check de maximale belasting", "2 bikes · on the right rear door · check the maximum load"), prijs: 640, kg: 9, zoek: "Fiamma Carry-Bike 200 DJ Ducato", sleutel: "fiamma-200dj" }]
          : [{ naam: t("Achterdeurdrager voor jouw bus", "Rear-door rack for your van"), spec: t("bijv. Thule Elite Van XT of Fiamma Carry-Bike", "e.g. Thule Elite Van XT or Fiamma Carry-Bike"), prijs: 0, kg: 9, zoek: "Thule Elite Van XT" }];
      },
      data: function (a) { return { positie: "deur", dragerKg: 9, overbouwExtra: 0.3 }; },
    },
    { id: "trekhaak", naam: t("Trekhaakdrager", "Tow-bar rack"), kort: t("Kantelbare drager op de trekhaak.", "Tilting rack on the tow bar."),
      pro: [t("Laag, makkelijk inladen, ook met e-bikes", "Low, easy loading, e-bikes too"), t("Kantelt weg: achterdeuren kunnen open", "Tilts away: rear doors can open"), t("Er snel weer af", "Quick to take off")],
      con: [t("Vraagt een trekhaak (kosten en gewicht)", "Needs a tow bar (cost and weight)"), t("Bus wordt langer: let op bij veerboot en parkeren", "Van gets longer: mind ferries and parking"), t("Zit het verst achter de as: grootste effect op je aslasten", "Sits furthest behind the axle: biggest effect on axle loads")],
      feiten: t("Check de kogeldruk van je trekhaak: drager plus fietsen mogen daar niet boven komen.", "Check your tow bar's nose weight: rack plus bikes must stay under it."),
      score: function (a) {
        var p = 8, r = [];
        if (a.trekhaak === "ja") { p += 15; r.push(t("Je hebt al een trekhaak.", "You already have a tow bar.")); } else { p -= 6; r.push(t("Je hebt nog geen trekhaak.", "You don't have a tow bar yet.")); }
        if (a.ebike === "ja") { p += 10; r.push(t("Het makkelijkst met zware e-bikes.", "The easiest with heavy e-bikes.")); }
        if (a.deuren === "ja") p += 5;
        return { punten: p, redenen: r };
      },
      items: function (a) {
        return [{ naam: "Thule EasyFold XT 2 (933)", spec: t("2 fietsen · max. 60 kg, 30 kg per fiets · kantelbaar · 13-polig", "2 bikes · max 60 kg, 30 kg per bike · tilting · 13-pin"), prijs: 599, kg: 18, zoek: "Thule EasyFold XT 2 933", sleutel: "thule-easyfold-xt2" }];
      },
      data: function () { return { positie: "trekhaak", dragerKg: 18, overbouwExtra: 0.6 }; },
    },
    { id: "garage", naam: t("Binnen, in de garage", "Inside, in the garage"), kort: t("Fietsen onder een hoog bed, achterin.", "Bikes under a high bed, at the back."),
      pro: [t("Veilig tegen diefstal en weer", "Safe from theft and weather"), t("Bus wordt niet langer", "Van doesn't get longer"), t("Gewicht zit binnen de wielbasis of net erachter", "Weight sits within the wheelbase or just behind it")],
      con: [t("Kost je woonruimte en een lager plafond boven het bed", "Costs living space and headroom above the bed"), t("Vieze, natte fietsen binnen", "Dirty, wet bikes inside"), t("Vraagt een hoge bus (H2/H3)", "Needs a tall van (H2/H3)")],
      score: function (a) {
        var p = 6, r = [];
        if (a.aantal === "0") { p += 40; }
        if (a.garage === "ja") { p += 18; r.push(t("Je plant al een garage onder het bed.", "You're already planning a garage under the bed.")); } else { p -= 25; r.push(t("Zonder garage onder het bed is hier geen plek.", "Without a garage under the bed there's no room.")); }
        if (a.aantal === "3") p -= 10;
        return { punten: p, redenen: r };
      },
      items: function () { return [{ naam: t("Fietsrails of wielklemmen voor in de bus", "Bike rails or wheel clamps for inside"), spec: t("vastzetten aan sjorogen in de vloer", "secure to lashing points in the floor"), prijs: 60, kg: 4, zoek: t("fietsrail vloer bus wielklem", "bike floor rail van wheel clamp") }]; },
      data: function () { return { positie: "garage", dragerKg: 4, overbouwExtra: 0 }; },
    },
    { id: "dak", naam: t("Op het dak", "On the roof"), kort: t("Fietsen op een imperiaal of dakdragers.", "Bikes on a roof rack."),
      pro: [t("Achterkant en deuren blijven vrij", "Rear and doors stay free")],
      con: [t("Een hoge bus is ± 2,5–2,8 m: fietsen erop tillen is zwaar en riskant", "A tall van is ± 2.5–2.8 m: lifting bikes up there is hard and risky"), t("Kost dakruimte voor zonnepanelen", "Takes roof space from solar"), t("Hoger zwaartepunt en meer luchtweerstand", "Higher centre of gravity and more drag")],
      score: function (a) {
        var p = -20, r = [t("Bij een hoge bus raad ik het dak af.", "On a tall van I don't recommend the roof.")];
        if (a.ebike === "ja") p -= 40;
        return { punten: p, redenen: r };
      },
      items: function () { return []; },
      data: function () { return { positie: "dak", dragerKg: 6, overbouwExtra: 0 }; },
    },
  ],
};

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", function () { khStart(KH_FIETS); });
if (typeof module !== "undefined" && module.exports) module.exports = { KH_FIETS: KH_FIETS, fietsenKg: fietsenKg };
