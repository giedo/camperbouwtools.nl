/* ============================================================
   Indelingsplanner — bovenaanzicht van je laadruimte op schaal.
   Sleep bed, keuken, kasten, tanks en accu op hun plek (raster
   5 cm, draaien kan). De planner waarschuwt bij overlap, te
   smalle gangpaden, de schuifdeur en wielkasten, en geeft elk
   blok een positie mee aan de aslast-tool.
   Maten in cm. x = vanaf het schot achter de cabine naar achteren,
   y = vanaf de schuifdeurkant (rechts) naar de bestuurderskant.
   ============================================================ */
var IND_RASTER = 5;
var IND_DEUR = { x: 10, b: 110, diep: 40 };       /* schuifdeuropening: aanname, meet je eigen bus */
var IND_WIELKAST_L = 90;                          /* lengte van een wielkast: aanname */
var IND_ACHTER = { compact: 75, middel: 85, groot: 110 }; /* achterdeur tot hart achteras: aanname */
var IND_GANGPAD_MIN = 50;                         /* vuistregel */

function indCatalogus() {
  var d = function (id) { return typeof bpData === "function" ? bpData(id) : null; };
  var kk = d("koelkast"), w = d("water"), e = d("elektra");
  var tankL = w && w.versL ? w.versL : 60;
  var ah = e && e.accuAh ? e.accuAh : 100;
  return [
    { type: "bed2", naam: t("Bed 2 pers. (in de lengte)", "Double bed (lengthways)"), w: 200, h: 140, kg: 35, wielkast: true },
    { type: "beddwars", naam: t("Dwarsbed 2 pers.", "Transverse double bed"), w: 140, h: 195, kg: 35, wielkast: true },
    { type: "bed1", naam: t("Eenpersoonsbed", "Single bed"), w: 195, h: 75, kg: 20, wielkast: true },
    { type: "keuken", naam: t("Keukenblok", "Kitchen unit"), w: 120, h: 60, kg: 40, wielkast: false },
    { type: "koelkast", naam: kk && kk.soort === "compressor" && kk.keuze === "koelbox" ? t("Koelbox", "Cool box") : t("Koelkast", "Fridge"), w: 55, h: 50, kg: kk && kk.keuze === "koelbox" ? 18 : 19, wielkast: false },
    { type: "kast", naam: t("Kast", "Cupboard"), w: 50, h: 50, kg: 15, wielkast: true },
    { type: "zitbank", naam: t("Zitbank", "Bench seat"), w: 100, h: 50, kg: 25, wielkast: true },
    { type: "water", naam: t("Watertank ", "Water tank ") + tankL + " L", w: 60, h: Math.max(20, Math.ceil(tankL * 1000 / (30 * 60) / 5) * 5), kg: tankL + 5, wielkast: false },
    { type: "accu", naam: t("Accu ", "Battery ") + ah + " Ah", w: 35 * Math.max(1, Math.ceil(ah / 100)), h: 20, kg: Math.round(2 + ah * 0.1), wielkast: false },
    { type: "toilet", naam: t("Toilet", "Toilet"), w: 40, h: 40, kg: 6, wielkast: false },
    { type: "douche", naam: t("Douche", "Shower"), w: 70, h: 70, kg: 15, wielkast: false },
    { type: "kachel", naam: t("Standkachel", "Heater"), w: 40, h: 15, kg: 4, wielkast: true },
    { type: "eigen", naam: t("Eigen blok", "Own block"), w: 50, h: 50, kg: 10, wielkast: true },
  ];
}

/* Ruimte uit de gekozen bus, anders een middelgrote bus (Ducato L2H2). */
function indRuimte() {
  var b = typeof bpBus === "function" ? bpBus() : null;
  var l = b && b.laad ? b.laad : { l: 3120, b: 1870, tussen: 1422 };
  var klasse = (b && b.klasse) || "middel";
  var L = Math.round(l.l / 10), B = Math.round(l.b / 10);
  var kast = l.tussen ? Math.round((l.b - l.tussen) / 20) : 20;
  var achter = IND_ACHTER[klasse] || 85;
  return { L: L, B: B, kastDiep: kast, asX: L - achter, wbCm: b && b.wielbasis ? b.wielbasis / 10 : 345, naam: b && b.naam ? b.naam : null, tussenOnbekend: !l.tussen };
}

function indOverlap(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }

/* Alle controles op één indeling. Geeft per blok een status en een lijst meldingen. */
function indControleer(r, blokken) {
  var meld = [], status = {};
  var kasten = [{ x: r.asX - IND_WIELKAST_L / 2, y: 0, w: IND_WIELKAST_L, h: r.kastDiep }, { x: r.asX - IND_WIELKAST_L / 2, y: r.B - r.kastDiep, w: IND_WIELKAST_L, h: r.kastDiep }];
  var deur = { x: IND_DEUR.x, y: 0, w: IND_DEUR.b, h: IND_DEUR.diep };
  blokken.forEach(function (b, i) {
    status[i] = "ok";
    if (b.x < 0 || b.y < 0 || b.x + b.w > r.L || b.y + b.h > r.B) { status[i] = "fout"; meld.push({ k: "is-danger", t: b.naam + t(" steekt buiten de laadruimte.", " sticks out of the load space.") }); }
    blokken.forEach(function (c, j) { if (j > i && indOverlap(b, c)) { status[i] = status[j] = "fout"; meld.push({ k: "is-danger", t: b.naam + t(" en ", " and ") + c.naam + t(" overlappen.", " overlap.") }); } });
    if (!b.wielkast && kasten.some(function (k) { return indOverlap(b, k); })) { if (status[i] === "ok") status[i] = "let"; meld.push({ k: "is-warning", t: b.naam + t(" staat op een wielkast. Dat kan voor een bed of kast, maar niet voor iets dat plat op de vloer moet.", " sits on a wheel arch. Fine for a bed or cupboard, not for something that must stand flat on the floor.") }); }
    if (indOverlap(b, deur) && b.type !== "zitbank") { if (status[i] === "ok") status[i] = "let"; meld.push({ k: "is-warning", t: b.naam + t(" staat in de opening van de schuifdeur.", " is in the sliding door opening.") }); }
    if (/^bed/.test(b.type) && Math.max(b.w, b.h) < 190) meld.push({ k: "is-warning", t: b.naam + t(" is korter dan 190 cm.", " is shorter than 190 cm.") });
  });
  if (blokken.some(function (b) { return b.type === "beddwars"; }) && r.B < 195) meld.push({ k: "is-info", t: t("Je laadruimte is ", "Your load space is ") + r.B + t(" cm breed. Dwars slapen lukt dan alleen als je korter bent, of met uitbouwdelen (flares) in de zijwanden.", " cm wide. Sleeping across only works if you're shorter, or with flares in the side walls.") });
  /* Gangpad: per 5 cm in de lengte de grootste vrije strook in de breedte, waar aan beide kanten iets staat. */
  var smalst = null, waar = null;
  for (var x = 0; x < r.L; x += IND_RASTER) {
    var bezet = blokken.filter(function (b) { return b.x <= x && x < b.x + b.w; }).map(function (b) { return [Math.max(0, b.y), Math.min(r.B, b.y + b.h)]; }).sort(function (p, q) { return p[0] - q[0]; });
    if (bezet.length < 2) continue;
    var y = 0, gat = 0, links = false, rechts = false;
    bezet.forEach(function (s) { if (s[0] > y) { if (y > 0) gat = Math.max(gat, s[0] - y); } y = Math.max(y, s[1]); });
    links = bezet[0][0] <= 1; rechts = y >= r.B - 1;
    if (!links || !rechts || gat === 0) continue;
    if (smalst === null || gat < smalst) { smalst = gat; waar = x; }
  }
  if (smalst !== null && smalst < IND_GANGPAD_MIN) meld.push({ k: "is-warning", t: t("Het gangpad is op ", "The aisle is only ") + (LANG === "en" ? smalst + " cm wide at " + waar + " cm from the front." : waar + " cm van voren maar " + smalst + " cm breed.") + t(" Ik houd zelf minstens 50 cm aan om erlangs te kunnen.", " I keep at least 50 cm so you can get past.") });
  return { status: status, meld: meld, gangpad: smalst, wielkasten: kasten, deur: deur };
}

/* Positie van een blok voor de aslast-tool: meters achter de vooras. */
function indXVoorAs(r, b) { return ((b.x + b.w / 2) - (r.asX - r.wbCm)) / 100; }

function indVoorbeeld(r, cat) {
  var pak = function (type) { return Object.assign({}, cat.filter(function (c) { return c.type === type; })[0]); };
  var bed = pak("bed2"); bed.x = r.L - bed.w; bed.y = 0;
  var keuken = pak("keuken"); keuken.x = 0; keuken.y = r.B - keuken.h;
  var koel = pak("koelkast"); koel.x = keuken.w; koel.y = r.B - koel.h;
  var kast = pak("kast"); kast.x = IND_DEUR.x + IND_DEUR.b + 5; kast.y = 0;
  var water = pak("water"); water.x = keuken.w + koel.w; water.y = r.B - water.h;
  return [bed, keuken, koel, kast, water].filter(function (b) { return b.x + b.w <= bed.x || b === bed; });
}

function indStart() {
  var vak = document.getElementById("indeling-tool");
  if (!vak) return;
  var r = indRuimte(), cat = indCatalogus();
  var vorige = typeof bpData === "function" ? bpData("indeling") : null;
  var blokken = vorige && vorige.blokken ? vorige.blokken : [];
  var gekozen = null;

  vak.innerHTML =
    '<p class="wizard-stap-uitleg">' + (r.naam ? t("Laadruimte van je ", "Load space of your ") + r.naam + ": " : t("Nog geen bus gekozen; ik teken een Ducato L2H2. Kies je bus in de ", "No van chosen yet; I'm drawing a Ducato L2H2. Pick your van in the ") + '<a href="' + bpPad("gewicht") + '">' + t("gewichtstool", "weight tool") + "</a>: ") +
      r.L + " × " + r.B + " cm." + (r.tussenOnbekend ? t(" De breedte tussen de wielkasten weet ik voor dit model niet; ik neem 20 cm per kant aan.", " I don't know the width between the wheel arches for this model; I assume 20 cm per side.") : "") + "</p>" +
    '<div class="ind-palet" role="group" aria-label="' + t("Blok toevoegen", "Add a block") + '">' + cat.map(function (c, i) { return '<button type="button" class="btn-toevoegen" data-ind-nieuw="' + i + '">+ ' + c.naam + "</button>"; }).join("") + "</div>" +
    '<p class="ind-acties"><button type="button" class="btn-secundair" id="ind-voorbeeld">' + t("Begin met een voorbeeld", "Start from an example") + '</button> <button type="button" class="btn-secundair" id="ind-leeg">' + t("Alles weghalen", "Clear all") + "</button></p>" +
    '<div class="ind-wrap"><svg class="ind" id="ind-svg" viewBox="-30 -40 ' + (r.L + 60) + " " + (r.B + 80) + '" role="application" aria-label="' + t("Plattegrond van je laadruimte. Sleep blokken, of kies een blok en verplaats het met de pijltjestoetsen.", "Floor plan of your load space. Drag blocks, or select one and move it with the arrow keys.") + '" tabindex="0"></svg></div>' +
    '<div class="ind-detail" id="ind-detail" aria-live="polite"></div><div id="ind-meld" aria-live="polite"></div>';
  var svg = document.getElementById("ind-svg");

  function snap(n) { return Math.round(n / IND_RASTER) * IND_RASTER; }
  function vrijePlek(b) {
    for (var x = 0; x + b.w <= r.L; x += IND_RASTER) for (var y = 0; y + b.h <= r.B; y += IND_RASTER) {
      var kand = { x: x, y: y, w: b.w, h: b.h };
      if (!blokken.some(function (c) { return indOverlap(kand, c); })) return kand;
    }
    return { x: 0, y: 0 };
  }
  function teken() {
    var c = indControleer(r, blokken);
    var h = '<rect class="ind-cabine" x="-30" y="-2" width="26" height="' + (r.B + 4) + '"/><text class="ind-label" x="-17" y="' + r.B / 2 + '" transform="rotate(-90 -17 ' + r.B / 2 + ')" text-anchor="middle">' + t("CABINE", "CAB") + "</text>" +
      '<rect class="ind-vloer" x="0" y="0" width="' + r.L + '" height="' + r.B + '"/>';
    for (var x = 50; x < r.L; x += 50) h += '<line class="ind-raster" x1="' + x + '" y1="0" x2="' + x + '" y2="' + r.B + '"/>';
    for (var y = 50; y < r.B; y += 50) h += '<line class="ind-raster" x1="0" y1="' + y + '" x2="' + r.L + '" y2="' + y + '"/>';
    c.wielkasten.forEach(function (k) { h += '<rect class="ind-wielkast" x="' + k.x + '" y="' + k.y + '" width="' + k.w + '" height="' + k.h + '"/>'; });
    h += '<rect class="ind-deur" x="' + IND_DEUR.x + '" y="-8" width="' + IND_DEUR.b + '" height="8"/><text class="ind-label" x="' + (IND_DEUR.x + IND_DEUR.b / 2) + '" y="-14" text-anchor="middle">' + t("schuifdeur", "sliding door") + "</text>";
    h += '<text class="ind-label" x="' + r.L / 2 + '" y="' + (r.B + 26) + '" text-anchor="middle">' + t("bestuurderskant · ", "driver's side · ") + r.L + " × " + r.B + " cm</text>";
    blokken.forEach(function (b, i) {
      var fs = Math.max(8, Math.min(14, Math.min(b.w, b.h) / 4));
      h += '<g class="ind-blok is-' + c.status[i] + (i === gekozen ? " is-gekozen" : "") + '" data-i="' + i + '"><rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '"/>' +
        '<text x="' + (b.x + b.w / 2) + '" y="' + (b.y + b.h / 2 + fs / 3) + '" text-anchor="middle" font-size="' + fs + '">' + escAttr(b.naam.length > b.w / 5 ? b.naam.slice(0, Math.max(3, Math.floor(b.w / 5))) + "…" : b.naam) + "</text></g>";
    });
    svg.innerHTML = h;
    document.getElementById("ind-meld").innerHTML = (c.meld.length ? c.meld.map(function (m) { return melding(m.k, m.t); }).join("")
      : blokken.length ? melding("is-success", t("Alles past, niets overlapt.", "Everything fits, nothing overlaps.") + (c.gangpad !== null ? t(" Smalste gangpad: ", " Narrowest aisle: ") + c.gangpad + " cm." : "")) : "") +
      '<p class="veld-hint">' + t("Schuifdeur (110 cm), wielkastlengte (90 cm) en de plek van de achteras zijn aannames. Meet je eigen bus na voordat je zaagt.", "Sliding door (110 cm), wheel arch length (90 cm) and rear axle position are assumptions. Measure your own van before you cut anything.") + "</p>";
    tekenDetail();
    bewaar(c);
  }
  function tekenDetail() {
    var d = document.getElementById("ind-detail");
    if (gekozen === null || !blokken[gekozen]) { d.innerHTML = blokken.length ? '<p class="veld-hint">' + t("Klik een blok om de maat, het gewicht of de stand te wijzigen.", "Click a block to change its size, weight or orientation.") + "</p>" : ""; return; }
    var b = blokken[gekozen];
    d.innerHTML = '<div class="ind-velden"><label>' + t("Naam", "Name") + ' <input type="text" data-veld="naam" value="' + escAttr(b.naam) + '"></label>' +
      '<label>' + t("Lengte cm", "Length cm") + ' <input type="number" data-veld="w" value="' + b.w + '"></label><label>' + t("Breedte cm", "Width cm") + ' <input type="number" data-veld="h" value="' + b.h + '"></label>' +
      '<label>kg <input type="number" data-veld="kg" value="' + b.kg + '"></label></div>' +
      '<p class="ind-acties"><button type="button" class="btn-secundair" data-ind="draai">' + t("Draai 90°", "Rotate 90°") + '</button> <button type="button" class="btn-secundair" data-ind="weg">' + t("Verwijder", "Remove") + "</button></p>";
    d.querySelectorAll("[data-veld]").forEach(function (inp) {
      inp.addEventListener("change", function () { var k = inp.getAttribute("data-veld"); b[k] = k === "naam" ? inp.value : Math.max(5, parseGetal(inp.value) || 0); teken(); });
    });
    d.querySelector('[data-ind="draai"]').addEventListener("click", function () { var w = b.w; b.w = b.h; b.h = w; teken(); });
    d.querySelector('[data-ind="weg"]').addEventListener("click", function () { blokken.splice(gekozen, 1); gekozen = null; teken(); });
  }
  function bewaar(c) {
    if (typeof bpZetTool !== "function") return;
    var bed = blokken.filter(function (b) { return /^bed/.test(b.type); })[0];
    bpZetTool("indeling", {
      kern: [{ label: t("Blokken", "Blocks"), waarde: blokken.length }].concat(bed ? [{ label: t("Bed", "Bed"), waarde: Math.max(bed.w, bed.h) + " × " + Math.min(bed.w, bed.h) + " cm" }] : [])
        .concat(c.gangpad !== null ? [{ label: t("Gangpad", "Aisle"), waarde: c.gangpad + " cm" }] : []).concat(c.meld.length ? [{ label: t("Let op", "Check"), waarde: c.meld.length }] : []),
      data: { blokken: blokken, ruimte: { L: r.L, B: r.B }, posten: blokken.map(function (b) { return { naam: b.naam, kg: b.kg, xm: Math.round(indXVoorAs(r, b) * 100) / 100 }; }) },
      items: [],
    });
  }

  /* Slepen met pointer events, in SVG-coördinaten. */
  var sleep = null;
  function punt(e) { var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  svg.addEventListener("pointerdown", function (e) {
    var g = e.target.closest(".ind-blok"); if (!g) { gekozen = null; teken(); return; }
    gekozen = Number(g.getAttribute("data-i")); var b = blokken[gekozen], p = punt(e);
    sleep = { dx: p.x - b.x, dy: p.y - b.y }; svg.setPointerCapture(e.pointerId); teken(); e.preventDefault();
  });
  svg.addEventListener("pointermove", function (e) {
    if (!sleep || gekozen === null) return; var b = blokken[gekozen], p = punt(e);
    var nx = snap(p.x - sleep.dx), ny = snap(p.y - sleep.dy);
    if (nx !== b.x || ny !== b.y) { b.x = nx; b.y = ny; teken(); }
  });
  svg.addEventListener("pointerup", function () { sleep = null; });
  svg.addEventListener("keydown", function (e) {
    if (gekozen === null) { if (blokken.length && /^Arrow/.test(e.key)) { gekozen = 0; teken(); } return; }
    var b = blokken[gekozen], s = IND_RASTER, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (m) { b.x += m[0]; b.y += m[1]; teken(); e.preventDefault(); }
    else if (e.key === "r" || e.key === "R") { var w = b.w; b.w = b.h; b.h = w; teken(); }
    else if (e.key === "Tab" && blokken.length > 1 && !e.shiftKey && gekozen < blokken.length - 1) { gekozen++; teken(); e.preventDefault(); }
    else if (e.key === "Delete" || e.key === "Backspace") { blokken.splice(gekozen, 1); gekozen = null; teken(); e.preventDefault(); }
  });
  vak.querySelectorAll("[data-ind-nieuw]").forEach(function (k) {
    k.addEventListener("click", function () {
      var b = Object.assign({}, cat[Number(k.getAttribute("data-ind-nieuw"))]);
      var plek = vrijePlek(b); b.x = plek.x; b.y = plek.y; blokken.push(b); gekozen = blokken.length - 1; teken();
    });
  });
  document.getElementById("ind-voorbeeld").addEventListener("click", function () { blokken = indVoorbeeld(r, cat); gekozen = null; teken(); });
  document.getElementById("ind-leeg").addEventListener("click", function () { blokken = []; gekozen = null; teken(); });
  teken();
}

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", indStart);
if (typeof module !== "undefined" && module.exports) module.exports = { indControleer: indControleer, indOverlap: indOverlap, indXVoorAs: indXVoorAs };
