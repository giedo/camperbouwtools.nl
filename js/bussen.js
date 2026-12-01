/* ============================================================
   Bussen — maten per model, plus de RDW-kentekencheck.
   ------------------------------------------------------------
   Laadruimte (l × b × h, mm), breedte tussen de wielkasten en
   wielbasis komen uit Nederlandse afmetingenoverzichten van
   bedrijfswagenverkopers (nov 2026; zie de bronnen op /gewicht/).
   Bronnen verschillen onderling een paar centimeter; null = niet
   gevonden, de tools vragen je dan zelf te meten.
   Massa rijklaar verschilt per motor en uitrusting: daarom geen
   vast getal per model, maar een schatting per lengteklasse die
   je overschrijft (of ophaalt via je kenteken).
   ============================================================ */
var BUS_FAMILIES = [
  { id: "ducato", naam: "Fiat Ducato / Peugeot Boxer / Citroën Jumper", jaren: "2006–", tussen: 1422, b: 1870, varianten: [
    { id: "L1H1", wb: 3000, l: 2670, h: 1662 }, { id: "L2H2", wb: 3450, l: 3120, h: 1932 }, { id: "L3H2", wb: 4035, l: 3705, h: 1932 },
    { id: "L3H3", wb: 4035, l: 3705, h: 2170 }, { id: "L4H2", wb: 4035, l: 4070, h: 1932 }, { id: "L4H3", wb: 4035, l: 4070, h: 2170 }] },
  { id: "sprinter", naam: "Mercedes Sprinter (achterwielaandrijving)", jaren: "2018–", tussen: null, b: 1780, varianten: [
    { id: "L2H2", wb: 3665, l: 3270, h: 2000 }, { id: "L3H2", wb: 4325, l: 4300, h: 2000 }] },
  { id: "crafter", naam: "Volkswagen Crafter / MAN TGE", jaren: "2017–", tussen: 1380, b: 1832, varianten: [
    { id: "L3H3", wb: 3640, l: 3450, h: 1961 }, { id: "L4H3", wb: 4490, l: 4300, h: 1961 }] },
  { id: "transit", naam: "Ford Transit (voorwielaandrijving)", jaren: "2014–", tussen: 1392, b: 1784, varianten: [
    { id: "L2H2", wb: 3300, l: 3044, h: 1886 }, { id: "L3H2", wb: 3750, l: 3494, h: 1886 }, { id: "L3H3", wb: 3750, l: 3494, h: 2125 }] },
  { id: "master", naam: "Renault Master / Opel Movano (voorwielaandrijving)", jaren: "2010–2024", tussen: 1380, b: 1760, varianten: [
    { id: "L2H2", wb: 3680, l: 3080, h: 1890 }, { id: "L3H2", wb: 4330, l: 3730, h: 1890 }, { id: "L3H3", wb: 4330, l: 3730, h: 2140 }] },
];
/* Schatting massa rijklaar per lengteklasse (zelfde als de gewichtstool sinds nov 2026). */
var BUS_KLASSE_RIJKLAAR = { compact: 1950, middel: 2100, groot: 2350 };

/* Klasse uit de wielbasis (mm), voor als alleen het kenteken bekend is. */
function busKlasseUitWielbasis(wb) { return !wb ? "middel" : wb < 3200 ? "compact" : wb < 3800 ? "middel" : "groot"; }
function busKlasse(l) { return l < 2900 ? "compact" : l < 3600 ? "middel" : "groot"; }
function busVariant(id) {
  var d = String(id || "").split(":");
  var f = BUS_FAMILIES.filter(function (x) { return x.id === d[0]; })[0];
  var v = f && f.varianten.filter(function (x) { return x.id === d[1]; })[0];
  if (!v) return null;
  var klasse = busKlasse(v.l);
  return { id: f.id + ":" + v.id, naam: f.naam.split(" (")[0].split(" / ")[0] + " " + v.id, familie: f.naam, jaren: f.jaren,
    wielbasis: v.wb, laad: { l: v.l, b: f.b, h: v.h, tussen: f.tussen }, klasse: klasse, mtm: 3500, rijklaar: BUS_KLASSE_RIJKLAAR[klasse] };
}
function busOpties(gekozen) {
  return BUS_FAMILIES.map(function (f) {
    return '<optgroup label="' + f.naam + " (" + f.jaren + ')">' + f.varianten.map(function (v) {
      var id = f.id + ":" + v.id; return '<option value="' + id + '"' + (id === gekozen ? " selected" : "") + ">" + f.naam.split(" (")[0].split(" / ")[0] + " " + v.id + "</option>";
    }).join("") + "</optgroup>";
  }).join("");
}

/* ---------- RDW open data ----------
   Twee datasets (CC0, opendata.rdw.nl): gekentekende voertuigen (m9d7-ebf2) en assen (3huj-srit).
   Veldnamen en CORS (Access-Control-Allow-Origin: *) gecontroleerd op 1 dec 2026. Kenteken zonder
   streepjes, in hoofdletters; een onbekend kenteken geeft een lege lijst. Als as-maximum gebruik ik
   de wettelijk toegestane aslast, anders de technische. */
function rdwKenteken(k) { return String(k || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
function rdwGetal(rec, namen) {
  for (var i = 0; i < namen.length; i++) { var w = rec && rec[namen[i]]; if (w !== undefined && w !== null && w !== "" && !isNaN(Number(w))) return Number(w); }
  return null;
}
function rdwVerwerk(voertuig, assen) {
  var v = voertuig && voertuig[0];
  if (!v) return null;
  var uit = {
    kenteken: v.kenteken, merk: v.merk || "", model: v.handelsbenaming || "",
    rijklaar: rdwGetal(v, ["massa_rijklaar"]),
    leeg: rdwGetal(v, ["massa_ledig_voertuig"]),
    mtm: rdwGetal(v, ["toegestane_maximum_massa_voertuig", "technische_max_massa_voertuig"]),
    wielbasis: rdwWielbasisMm(rdwGetal(v, ["wielbasis"])),
    assen: [],
  };
  (assen || []).slice().sort(function (a, b) { return rdwGetal(a, ["as_nummer"]) - rdwGetal(b, ["as_nummer"]); }).forEach(function (a) {
    uit.assen.push({ nr: rdwGetal(a, ["as_nummer"]), max: rdwGetal(a, ["wettelijk_toegestane_maximum_aslast", "technisch_toegestane_maximum_aslast"]) });
  });
  return uit;
}
/* De RDW geeft de wielbasis in cm (gecontroleerd 1 dec 2026: een Ducato gaf "412"). Voor de zekerheid: een getal boven 1000 is al mm. */
function rdwWielbasisMm(w) { return w === null ? null : w > 1000 ? w : w * 10; }
function rdwHaal(kenteken) {
  var k = rdwKenteken(kenteken);
  var basis = "https://opendata.rdw.nl/resource/";
  return Promise.all([
    fetch(basis + "m9d7-ebf2.json?kenteken=" + encodeURIComponent(k)).then(function (r) { if (!r.ok) throw new Error("RDW " + r.status); return r.json(); }),
    fetch(basis + "3huj-srit.json?kenteken=" + encodeURIComponent(k)).then(function (r) { return r.ok ? r.json() : []; }, function () { return []; }),
  ]).then(function (d) { return rdwVerwerk(d[0], d[1]); });
}

/* ---------- Gedeelde buskiezer (gewichtstool) ---------- */
function busKiezerHtml(gekozen) {
  return '<div class="buskiezer"><div class="veld-rij2">' +
    '<div class="veld-groep"><label for="bus-model"><span class="label-tekst">' + t("Jouw bus", "Your van") + '</span></label>' +
    '<select id="bus-model"><option value="">' + t("Kies merk en uitvoering…", "Pick make and version…") + "</option>" + busOpties(gekozen) + "</select></div>" +
    '<div class="veld-groep"><label for="bus-kenteken"><span class="label-tekst">' + t("Of: Nederlands kenteken", "Or: Dutch number plate") + '</span></label>' +
    '<div class="kenteken-rij"><input type="text" id="bus-kenteken" autocomplete="off" spellcheck="false" placeholder="' + t("bijv. VZ-123-B", "e.g. VZ-123-B") + '" maxlength="10"><button type="button" class="btn-secundair" id="bus-rdw">' + t("Haal op bij RDW", "Look up at RDW") + "</button></div></div></div>" +
    '<p class="veld-hint" id="bus-hint">' + t("Met een model vul ik maten en een geschat gewicht in. Met je kenteken haal ik de officiële gewichten, wielbasis en aslasten op uit de open data van de RDW; je kenteken gaat daarvoor van jouw browser naar de RDW, niet naar mij.", "With a model I fill in dimensions and an estimated weight. With your plate I fetch the official weights, wheelbase and axle loads from the RDW open data; your plate goes from your browser to the RDW, not to me.") + "</p></div>";
}

if (typeof module !== "undefined" && module.exports) module.exports = { BUS_FAMILIES: BUS_FAMILIES, busVariant: busVariant, busKlasse: busKlasse, rdwVerwerk: rdwVerwerk, rdwKenteken: rdwKenteken, rdwWielbasisMm: rdwWielbasisMm };
