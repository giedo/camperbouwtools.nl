/* ============================================================
   Aslast-check — verdeling van je bouw over voor- en achteras.
   Hefboomregel: een massa m op afstand x achter de vooras
   (wielbasis L) drukt m·x/L op de achteras en m·(1 − x/L) op de
   vooras. Achter de achteras (x > L) wordt de vooras dus lichter.
   Lege aslasten: liefst gewogen op een weegbrug; anders een
   schatting (57% voor) die je zelf moet controleren.
   ============================================================ */
var ASLAST_ZONES = {
  cabine:   { nl: "Cabine (voorstoelen)", en: "Cab (front seats)", x: function (L, o) { return 0.4; } },
  voor:     { nl: "Achter de stoelen", en: "Behind the seats", x: function (L, o) { return 1.0; } },
  verdeeld: { nl: "Over de hele laadruimte", en: "Spread over the load area", x: function (L, o) { return (0.6 + L + o) / 2; } },
  midden:   { nl: "Midden, tussen de assen", en: "Middle, between the axles", x: function (L, o) { return L * 0.55; } },
  achteras: { nl: "Boven de achteras", en: "Above the rear axle", x: function (L, o) { return L; } },
  achterin: { nl: "Achterin, achter de as", en: "At the back, behind the axle", x: function (L, o) { return L + o / 2; } },
  deur:     { nl: "Op de achterdeuren", en: "On the rear doors", x: function (L, o) { return L + o + 0.3; } },
  trekhaak: { nl: "Op de trekhaak", en: "On the tow bar", x: function (L, o) { return L + o + 0.6; } },
};
function aslastVerdeel(L, o, posten) {
  var voor = 0, achter = 0;
  posten.forEach(function (p) {
    var x = aslastX(p, L, o);
    achter += p.kg * x / L; voor += p.kg * (1 - x / L);
  });
  return { voor: voor, achter: achter };
}
/* Positie in meters achter de vooras: exact uit de indeling, anders uit de zone. */
function aslastX(p, L, o) { return p.zone === "exact" && p.xm != null ? p.xm : ASLAST_ZONES[p.zone === "exact" ? "midden" : p.zone].x(L, o); }
function aslastZoneVoor(naam) {
  if (/fiets|bike/i.test(naam)) return "achterin";
  if (/bed|matras|mattress|grijs|grey|garage/i.test(naam)) return "achterin";
  if (/vloer|floor|isolatie|insulation|wand|wall|lining/i.test(naam)) return "verdeeld";
  if (/zonnepaneel|solar|dak|roof|imperiaal|maxxfan|heki|airco/i.test(naam)) return "verdeeld";
  if (/keuken|kitchen|koelkast|fridge|kook|hob/i.test(naam)) return "voor";
  return "midden";
}

function aslastStart() {
  var vak = document.getElementById("aslast-tool");
  if (!vak) return;
  var gw = typeof bpData === "function" ? bpData("gewicht") : null;
  var fd = typeof bpData === "function" ? bpData("fietsendrager") : null;
  var bb = typeof bpBus === "function" ? bpBus() : null;
  var rk = gw && gw.rijklaar ? gw.rijklaar : bb && bb.rijklaar ? bb.rijklaar : null;
  var wb = bb && bb.wielbasis ? bb.wielbasis : 3450;
  var maxV = bb && bb.assen && bb.assen[0] && bb.assen[0].max ? bb.assen[0].max : "";
  var maxA = bb && bb.assen && bb.assen[1] && bb.assen[1].max ? bb.assen[1].max : "";

  /* Posten: bouw uit de gewichtstool (of het bouwplan), reizigers, fietsen. */
  var posten = [];
  var ind = typeof bpData === "function" ? bpData("indeling") : null;
  var binnen = /bed|matras|mattress|keuken|kitchen|kast|cupboard|koelkast|fridge|koelbox|cool box|water|accu|battery|toilet|douche|shower|zitbank|bench|kachel|heater/i;
  if (ind && ind.posten) ind.posten.forEach(function (p) { if (p.kg > 0) posten.push({ naam: p.naam, kg: Math.round(p.kg), zone: "exact", xm: p.xm }); });
  if (gw && gw.posten && gw.posten.length) gw.posten.forEach(function (p) { if (p.kg > 0 && !(fd && /fiets|bike/i.test(p.naam)) && !(ind && ind.posten && ind.posten.length && binnen.test(p.naam))) posten.push({ naam: p.naam, kg: Math.round(p.kg), zone: aslastZoneVoor(p.naam) }); });
  else if (typeof bpAlleItems === "function") bpAlleItems().filter(function (i) { return i.kg > 0; }).forEach(function (i) { posten.push({ naam: i.naam, kg: Math.round(i.kg), zone: aslastZoneVoor(i.naam + " " + (i.groep || "")) }); });
  posten.push({ naam: t("Bijrijder", "Passenger"), kg: 75, zone: "cabine" });
  posten.push({ naam: t("Bagage en eten", "Luggage and food"), kg: 60, zone: "achterin" });
  if (fd && fd.fietsenKg) posten.push({ naam: t("Fietsen + drager", "Bikes + rack"), kg: fd.fietsenKg + (fd.dragerKg || 0), zone: fd.positie === "trekhaak" ? "trekhaak" : fd.positie === "deur" ? "deur" : "achterin" });

  var zoneOpties = function (z, xm) {
    return (xm != null ? '<option value="exact"' + (z === "exact" ? " selected" : "") + ">" + t("Plek uit je indeling (", "Position from your layout (") + formatGetal(xm, 2) + t(" m achter de vooras)", " m behind the front axle)") + "</option>" : "") +
      Object.keys(ASLAST_ZONES).map(function (k) { return '<option value="' + k + '"' + (k === z ? " selected" : "") + ">" + ASLAST_ZONES[k][LANG] + "</option>"; }).join(""); };
  vak.innerHTML =
    '<h2 class="wizard-stap-titel">' + t("Je bus", "Your van") + "</h2>" +
    '<div class="veld-rij2"><div class="veld-groep"><label for="as-L"><span class="label-tekst">' + t("Wielbasis (mm)", "Wheelbase (mm)") + '</span></label><input type="number" id="as-L" inputmode="numeric" value="' + wb + '"></div>' +
    '<div class="veld-groep"><label for="as-o"><span class="label-tekst">' + t("Achteroverbouw (mm)", "Rear overhang (mm)") + '</span></label><input type="number" id="as-o" inputmode="numeric" value="1000"></div></div>' +
    '<p class="veld-hint">' + t("Wielbasis en overbouw (achteras tot achterbumper) staan in de brochure of op het typegoedkeuringsblad. Voorbeeld: een Ducato L2 heeft 3450 mm wielbasis; de overbouw van 1000 mm is een ruwe aanname.", "Wheelbase and rear overhang (rear axle to rear bumper) are in the brochure or type-approval sheet. Example: a Ducato L2 has a 3,450 mm wheelbase; the 1,000 mm overhang is a rough assumption.") + "</p>" +
    '<div class="veld-rij2"><div class="veld-groep"><label for="as-lv"><span class="label-tekst">' + t("Leeg op de vooras (kg)", "Empty on the front axle (kg)") + '</span></label><input type="number" id="as-lv" inputmode="numeric" value="' + (rk ? Math.round(rk * 0.57) : "") + '"></div>' +
    '<div class="veld-groep"><label for="as-la"><span class="label-tekst">' + t("Leeg op de achteras (kg)", "Empty on the rear axle (kg)") + '</span></label><input type="number" id="as-la" inputmode="numeric" value="' + (rk ? Math.round(rk * 0.43) : "") + '"></div></div>' +
    '<p class="veld-hint">' + (rk ? t("Voorgevuld als 57/43% van je massa rijklaar (", "Prefilled as 57/43% of your mass in running order (") + formatGetal(rk) + t(" kg) uit de gewichtstool. Dat is een schatting: weeg je bus per as op een openbare weegbrug voor het echte getal.", " kg) from the weight tool. That's an estimate: weigh your van per axle on a public weighbridge for the real number.")
      : t("Weeg je lege bus per as op een openbare weegbrug, of doe eerst de gewichtstool: dan vul ik een schatting voor.", "Weigh your empty van per axle on a public weighbridge, or do the weight tool first: then I prefill an estimate.")) + "</p>" +
    '<div class="veld-rij2"><div class="veld-groep"><label for="as-mv"><span class="label-tekst">' + t("Max. vooras (kg)", "Max. front axle (kg)") + '</span></label><input type="number" id="as-mv" inputmode="numeric" value="' + maxV + '" placeholder="' + t("van je typeplaatje", "from your type plate") + '"></div>' +
    '<div class="veld-groep"><label for="as-ma"><span class="label-tekst">' + t("Max. achteras (kg)", "Max. rear axle (kg)") + '</span></label><input type="number" id="as-ma" inputmode="numeric" value="' + maxA + '" placeholder="' + t("van je typeplaatje", "from your type plate") + '"></div></div>' +
    '<p class="veld-hint">' + t("De maximale aslasten staan op het typeplaatje van de fabrikant, meestal in de deurstijl of onder de motorkap.", "The maximum axle loads are on the manufacturer's type plate, usually in the door pillar or under the bonnet.") + "</p>" +
    '<h2 class="wizard-stap-titel" style="margin-top:28px">' + t("Waar zit het gewicht?", "Where does the weight sit?") + "</h2>" +
    '<div class="rij-lijst" id="as-posten">' + posten.map(function (p, i) {
      return '<div class="rij rij--aslast"' + (p.xm != null ? ' data-xm="' + p.xm + '"' : "") + '><input type="text" class="as-naam" value="' + escAttr(p.naam) + '" aria-label="' + t("Omschrijving", "Description") + '"><input type="number" class="as-kg" value="' + p.kg + '" aria-label="kg"><select class="as-zone" aria-label="' + t("Plek in de bus", "Position in the van") + '">' + zoneOpties(p.zone, p.xm) + "</select></div>";
    }).join("") + "</div>" +
    '<button type="button" class="btn-toevoegen" id="as-plus">+ ' + t("Post toevoegen", "Add item") + "</button>" +
    '<div id="as-uit" aria-live="polite" style="margin-top:28px"></div>';
  document.getElementById("as-plus").addEventListener("click", function () {
    var d = document.createElement("div"); d.className = "rij rij--aslast";
    d.innerHTML = '<input type="text" class="as-naam" placeholder="' + t("Onderdeel", "Item") + '"><input type="number" class="as-kg" placeholder="kg"><select class="as-zone">' + zoneOpties("midden") + "</select>";
    document.getElementById("as-posten").appendChild(d); d.querySelector("input").focus();
  });
  vak.addEventListener("input", reken); vak.addEventListener("change", reken);
  reken();

  function reken() {
    var L = (parseGetal(document.getElementById("as-L").value) || 0) / 1000, o = (parseGetal(document.getElementById("as-o").value) || 0) / 1000;
    var lv = parseGetal(document.getElementById("as-lv").value), la = parseGetal(document.getElementById("as-la").value);
    var mv = parseGetal(document.getElementById("as-mv").value), ma = parseGetal(document.getElementById("as-ma").value);
    var uit = document.getElementById("as-uit");
    if (!L || lv === null || la === null) { uit.innerHTML = melding("is-info", t("Vul wielbasis en de lege aslasten in om te rekenen.", "Enter the wheelbase and empty axle loads to calculate.")); return; }
    var ps = [];
    document.querySelectorAll("#as-posten .rij").forEach(function (r) { var kg = parseGetal(r.querySelector(".as-kg").value); if (kg) ps.push({ naam: r.querySelector(".as-naam").value, kg: kg, zone: r.querySelector(".as-zone").value, xm: r.hasAttribute("data-xm") ? Number(r.getAttribute("data-xm")) : null }); });
    var d = aslastVerdeel(L, o, ps);
    var voor = lv + d.voor, achter = la + d.achter, totaal = voor + achter;
    function balk(label, kg, max) {
      if (!max) return '<div class="resultaat-blok is-info"><p class="resultaat-label">' + label + '</p><p class="resultaat-getal">' + formatGetal(kg) + ' <span class="resultaat-eenheid">kg</span></p><p class="resultaat-noot">' + t("Vul het maximum van je typeplaatje in om te vergelijken.", "Enter the maximum from your type plate to compare.") + "</p></div>";
      var pct = kg / max * 100, klasse = pct > 100 ? "is-danger" : pct > 92 ? "is-warning" : "is-success";
      return '<div class="resultaat-blok ' + klasse + '"><p class="resultaat-label">' + label + '</p><p class="resultaat-getal">' + formatGetal(kg) + ' <span class="resultaat-eenheid">/ ' + formatGetal(max) + " kg</span></p>" +
        '<div class="balk-wrap"><div class="balk" role="img" aria-label="' + formatGetal(pct) + '%"><div class="balk-vol ' + (klasse === "is-success" ? "" : klasse) + '" style="width:' + Math.min(100, pct).toFixed(0) + '%"></div></div></div>' +
        '<p class="resultaat-noot">' + (pct > 100 ? t("Over het maximum: ", "Over the limit: ") + formatGetal(kg - max) + t(" kg te veel.", " kg too much.") : formatGetal(max - kg) + t(" kg speling.", " kg to spare.")) + "</p></div>";
    }
    var m = "";
    var voorDeel = voor / totaal * 100, leegDeel = lv / (lv + la) * 100;
    if (voorDeel < leegDeel - 10) m += melding("is-warning", t("Je bouw trekt veel gewicht naar achteren: de vooras draagt nog ", "Your build pulls a lot of weight to the rear: the front axle now carries ") + formatGetal(voorDeel) + t("% (leeg ", "% (empty ") + formatGetal(leegDeel) + t("%). Bij voorwielaandrijving en sturen merk je dat, zeker op nat gras. Leg zware dingen (water, accu) tussen de assen.", "%). With front-wheel drive and steering you'll notice, especially on wet grass. Put heavy things (water, battery) between the axles."));
    var achterste = ps.filter(function (p) { return aslastX(p, L, o) > L; });
    if (achterste.length) m += melding("is-info", t("Achter de achteras: ", "Behind the rear axle: ") + achterste.map(function (p) { return p.naam; }).join(", ") + t(". Elke kilo daar weegt zwaarder dan 1 kg op de achteras en maakt de vooras lichter.", ". Every kilo there weighs more than 1 kg on the rear axle and lightens the front axle."));
    uit.innerHTML = '<div class="resultaat-grid">' + balk(t("Vooras", "Front axle"), voor, mv) + balk(t("Achteras", "Rear axle"), achter, ma) + "</div>" + m +
      '<p class="veld-hint">' + t("Totaal ", "Total ") + formatGetal(totaal) + t(" kg. De som van de maximale aslasten is meestal hoger dan de MTM: let dus op beide.", " kg. The sum of the axle limits is usually higher than the maximum mass: watch both.") + "</p>";
    if (typeof bpZetTool === "function") bpZetTool("aslast", {
      kern: [{ label: t("Vooras", "Front"), waarde: formatGetal(voor) + (mv ? " / " + formatGetal(mv) : "") + " kg" }, { label: t("Achteras", "Rear"), waarde: formatGetal(achter) + (ma ? " / " + formatGetal(ma) : "") + " kg" }],
      data: { voor: Math.round(voor), achter: Math.round(achter) }, items: [] });
  }
}

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", aslastStart);
if (typeof module !== "undefined" && module.exports) module.exports = { aslastVerdeel: aslastVerdeel, aslastX: aslastX, ASLAST_ZONES: ASLAST_ZONES };
