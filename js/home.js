/* ============================================================
   Homepage: de rekenkaart. Kies van/naar (of klik een bestemming),
   seizoen, personen en dagen; de route volgt het wegennet en de
   legenda rekent. Zonuren: PVGIS-SARAH3 (assets/kaart/zonuren.json),
   wegen: assets/kaart/wegen.json — beide door build.mjs inline gezet.
   ============================================================ */
if (typeof t !== "function") { var t = function (nl) { return nl; }; }

var WH_PER_DAG = 1000;          /* standaard: 1 kWh per dag */
var PERFORMANCE_RATIO = 0.70;   /* zelfde als de elektra-tool */
var WATER_PP = 8.5;             /* liter per persoon per dag, zonder douche */
var KOUDE_BESTEMMINGEN = ["lofoten", "oslo", "stockholm", "edinburgh", "dolomieten", "alpen", "zurich", "munchen", "wenen"];
var KNOOP_NAMEN = {
  hamburg: ["Hamburg", "Hamburg"], hannover: ["Hannover", "Hanover"], frankfurt: ["Frankfurt", "Frankfurt"], basel: ["Bazel", "Basel"],
  lille: ["Rijsel", "Lille"], calais: ["Calais", "Calais"], folkestone: ["Folkestone", "Folkestone"], londen: ["Londen", "London"], york: ["York", "York"],
  rennes: ["Rennes", "Rennes"], lyon: ["Lyon", "Lyon"], bordeaux: ["Bordeaux", "Bordeaux"], toulouse: ["Toulouse", "Toulouse"], irun: ["Irun", "Irun"],
  burgos: ["Burgos", "Burgos"], salamanca: ["Salamanca", "Salamanca"], lissabon: ["Lissabon", "Lisbon"], huelva: ["Huelva", "Huelva"], barcelona: ["Barcelona", "Barcelona"],
  milaan: ["Milaan", "Milan"], bologna: ["Bologna", "Bologna"], rome: ["Rome", "Rome"], napels: ["Napels", "Naples"], reggio: ["Reggio", "Reggio"], messina: ["Messina", "Messina"],
  innsbruck: ["Innsbruck", "Innsbruck"], salzburg: ["Salzburg", "Salzburg"], villach: ["Villach", "Villach"], ljubljana: ["Ljubljana", "Ljubljana"], zagreb: ["Zagreb", "Zagreb"],
  budapest: ["Boedapest", "Budapest"], belgrado: ["Belgrado", "Belgrade"], skopje: ["Skopje", "Skopje"], thessaloniki: ["Thessaloniki", "Thessaloniki"], athene: ["Athene", "Athens"],
  flensburg: ["Flensburg", "Flensburg"], odense: ["Odense", "Odense"], malmo: ["Malmö", "Malmö"], goteborg: ["Göteborg", "Gothenburg"], jonkoping: ["Jönköping", "Jönköping"],
  sundsvall: ["Sundsvall", "Sundsvall"], ostersund: ["Östersund", "Östersund"], narvik: ["Narvik", "Narvik"], svolvaer: ["Svolvær", "Svolvær"], trondheim: ["Trondheim", "Trondheim"],
};

function rekenReis(doel, seizoen, dagen, personen) {
  var zon = seizoen === "winter" ? doel.winter : doel.zomer;
  var koud = KOUDE_BESTEMMINGEN.indexOf(doel.id) !== -1 || doel.lat >= 55;
  return {
    zon: zon,
    wp: Math.ceil(WH_PER_DAG / (zon * PERFORMANCE_RATIO) / 10) * 10,
    ah: Math.ceil((WH_PER_DAG * dagen) / 0.9 / 12.8 / 10) * 10,
    water: Math.ceil((personen * WATER_PP * dagen * 1.1) / 10) * 10,
    r: seizoen === "winter" ? (koud ? 2.5 : 1.5) : (koud ? 1.5 : 1.0),
  };
}

/* Kortste route over het wegennet (Dijkstra op kilometers). */
function zoekRoute(wegen, van, naar) {
  var buren = {};
  wegen.forEach(function (w) {
    (buren[w[0]] = buren[w[0]] || []).push({ naar: w[1], km: w[3], type: w[2] });
    (buren[w[1]] = buren[w[1]] || []).push({ naar: w[0], km: w[3], type: w[2] });
  });
  var afstand = {}, vorige = {}, open = [van];
  afstand[van] = 0;
  while (open.length) {
    open.sort(function (a, b) { return afstand[a] - afstand[b]; });
    var u = open.shift();
    if (u === naar) break;
    (buren[u] || []).forEach(function (b) {
      var d = afstand[u] + b.km;
      if (afstand[b.naar] === undefined || d < afstand[b.naar]) {
        if (afstand[b.naar] === undefined) open.push(b.naar);
        afstand[b.naar] = d; vorige[b.naar] = { van: u, type: b.type };
      }
    });
  }
  if (afstand[naar] === undefined) return null;
  var stappen = [], k = naar;
  while (k !== van) { stappen.unshift({ van: vorige[k].van, naar: k, type: vorige[k].type }); k = vorige[k].van; }
  return { km: afstand[naar], stappen: stappen };
}

function zonTint(zon) {
  return zon < 4.6 ? "var(--zon-1)" : zon < 4.95 ? "var(--zon-2)" : zon < 5.8 ? "var(--zon-3)" : "var(--zon-4)";
}

function initKaart() {
  var dataEl = document.getElementById("kaartdata");
  var form = document.getElementById("legenda");
  if (!dataEl || !form) return;
  var data = JSON.parse(dataEl.textContent);
  var byId = {}; data.bestemmingen.forEach(function (p) { byId[p.id] = p; });
  var svg = document.getElementById("kaart");
  var routeG = document.getElementById("route");
  var wegPaden = routeG.querySelectorAll(".route-mantel, .route-weg, .route-streep");
  var veerPad = routeG.querySelector(".route-veer");
  var knopenG = document.getElementById("route-knopen");
  var van = document.getElementById("lg-van"), naar = document.getElementById("lg-naar");
  var schildStart = document.getElementById("schild-start"), schildDoel = document.getElementById("schild-doel");
  var NS = "http://www.w3.org/2000/svg";

  function zetSchild(g, xy, zon) {
    g.setAttribute("transform", "translate(" + (xy[0] - 90) + "," + (xy[1] - 17) + ")");
    g.querySelector("text").textContent = formatGetal(zon, 1) + " " + t("u", "h");
  }

  function kader(b, m) { return { x0: b.x - m, y0: b.y - m, x1: b.x + b.width + m, y1: b.y + b.height + m }; }
  function raakt(p, q) { return !(p.x1 <= q.x0 || p.x0 >= q.x1 || p.y1 <= q.y0 || p.y0 >= q.y1); }

  /* Een knooppunt op de route wijkt voor wat er al staat. Valt het vierkantje op een bestemming of een
     zonschild, dan vervalt het hele knooppunt (de lijn loopt er gewoon door); valt alleen de naam erop,
     dan blijft het vierkantje en vervalt de naam. Zo blijven begin- en eindpunt altijd leesbaar. */
  function ontwarKnopen(a, b) {
    var bezet = [];
    try {
      svg.querySelectorAll(".bestemming").forEach(function (g) { bezet.push(kader(g.getBBox(), 3)); });
    } catch (e) { return; } /* kaart (nog) niet getekend */
    [a, b].forEach(function (p) { bezet.push({ x0: p.xy[0] - 92, y0: p.xy[1] - 19, x1: p.xy[0] - 12, y1: p.xy[1] + 19 }); });
    knopenG.querySelectorAll(".knoop").forEach(function (g) {
      var vak = kader(g.querySelector("rect").getBBox(), 1);
      if (bezet.some(function (o) { return raakt(vak, o); })) { g.remove(); return; }
      var tx = g.querySelector("text"), naam = kader(tx.getBBox(), 1);
      if (bezet.some(function (o) { return raakt(naam, o); })) tx.remove(); else bezet.push(naam);
      bezet.push(vak);
    });
  }

  function teken(animeer) {
    var a = byId[van.value], b = byId[naar.value];
    var waarde = function (n) { return form.querySelector('input[name="' + n + '"]:checked').value; };
    var seizoen = waarde("seizoen"), dagen = Number(waarde("dagen")), personen = Number(waarde("personen"));
    if (!a || !b) return;

    var route = a.id === b.id ? { km: 0, stappen: [] } : zoekRoute(data.wegen, a.id, b.id);
    var dWeg = "", dVeer = "";
    knopenG.textContent = "";
    (route ? route.stappen : []).forEach(function (s, i) {
      var p = data.knopen[s.van], q = data.knopen[s.naar];
      var stuk = "M" + p[0] + "," + p[1] + " L" + q[0] + "," + q[1] + " ";
      if (s.type === "weg") dWeg += stuk; else dVeer += stuk;
      if (i > 0 && KNOOP_NAMEN[s.van]) {
        var g = document.createElementNS(NS, "g"); g.setAttribute("class", "knoop");
        var r = document.createElementNS(NS, "rect");
        r.setAttribute("x", p[0] - 3.5); r.setAttribute("y", p[1] - 3.5); r.setAttribute("width", 7); r.setAttribute("height", 7);
        var tx = document.createElementNS(NS, "text");
        tx.setAttribute("x", p[0] + 8); tx.setAttribute("y", p[1] + 4);
        tx.textContent = KNOOP_NAMEN[s.van][LANG === "en" ? 1 : 0];
        g.appendChild(r); g.appendChild(tx); knopenG.appendChild(g);
      }
    });
    wegPaden.forEach(function (p) { p.setAttribute("d", dWeg.trim()); });
    veerPad.setAttribute("d", dVeer.trim());
    if (animeer && dWeg && wegPaden[0].getTotalLength) {
      routeG.style.setProperty("--len", Math.ceil(wegPaden[0].getTotalLength()));
      routeG.classList.remove("route-tekent"); void routeG.getBBox(); routeG.classList.add("route-tekent");
    }

    svg.querySelectorAll(".bestemming").forEach(function (g) {
      g.classList.toggle("is-gekozen", g.getAttribute("data-id") === b.id);
      g.classList.toggle("is-start", g.getAttribute("data-id") === a.id);
    });
    var r = rekenReis(b, seizoen, dagen, personen);
    zetSchild(schildStart, a.xy, seizoen === "winter" ? a.winter : a.zomer);
    zetSchild(schildDoel, b.xy, r.zon);
    ontwarKnopen(a, b);

    document.getElementById("lg-zon").textContent = formatGetal(r.zon, 1);
    document.getElementById("lg-tint").style.background = zonTint(r.zon);
    document.getElementById("lg-wp").textContent = formatGetal(r.wp);
    document.getElementById("lg-ah").textContent = formatGetal(r.ah);
    document.getElementById("lg-water").textContent = formatGetal(r.water);
    document.getElementById("lg-r").textContent = formatGetal(r.r, 1);
    document.getElementById("lg-accu-uitleg").textContent = t("Accu, ", "Battery, ") + dagen + t(" dagen zonder bijladen", " days without charging");
    document.getElementById("lg-water-uitleg").textContent = t("Drinkwater, ", "Fresh water, ") + personen + (personen === 1 ? t(" persoon", " person") : t(" personen", " people"));
    document.getElementById("lg-afstand").textContent = route ? t("Over de weg ± ", "By road about ") + formatGetal(Math.round(route.km / 10) * 10) + " km" : "";
    var noot = document.getElementById("lg-noot");
    noot.hidden = r.wp <= 600;
    noot.textContent = t("Meer dan ± 600 Wp past niet op een busdak. Hier laad je bij met de motor (DC-DC-lader) of walstroom.",
      "More than about 600 Wp won't fit on a van roof. Here you top up with the engine (DC-DC charger) or shore power.");
  }

  form.addEventListener("change", function () { teken(true); });
  svg.querySelectorAll(".bestemming").forEach(function (g) {
    function kies() { naar.value = g.getAttribute("data-id"); teken(true); }
    g.addEventListener("click", kies);
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); kies(); } });
  });
  teken(true);
}

/* ------------------------------------------------------------
   Kaartuitsnede. Over de kaart liggen panelen (kartouche, legenda,
   index, schaalbalk). Zoek de grootste schaal waarop elke bestemming,
   vierkantje plus naam, vrij ligt van die panelen. Net als fitBounds
   met padding in een kaartbibliotheek, maar met de echte vormen van de
   panelen in plaats van vier vaste randen.
   W, H en panelen in schermpixels t.o.v. de kaart; doelen in kaart-
   eenheden (viewBox). Geeft {x, y, w, h, s} of null als niets past.
   ------------------------------------------------------------ */
var KAART_GRENS = { x0: -520, y0: 30, x1: 1300, y1: 1000 }; /* zo ver loopt de landdata door (projecteer.py) */
var KAART_MAX_SCHAAL = 1.4;                                   /* verder inzoomen maakt de namen te groot */

function kiesUitsnede(W, H, panelen, doelen, grens) {
  grens = grens || KAART_GRENS;
  var B = doelen.reduce(function (b, d) {
    return { x0: Math.min(b.x0, d.x0), y0: Math.min(b.y0, d.y0), x1: Math.max(b.x1, d.x1), y1: Math.max(b.y1, d.y1) };
  }, { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
  B = { x0: B.x0 - 14, y0: B.y0 - 14, x1: B.x1 + 14, y1: B.y1 + 14 };
  var STAPPEN = 16;
  var sMax = Math.min(W / (B.x1 - B.x0), H / (B.y1 - B.y0), KAART_MAX_SCHAAL);

  function bedekt(x, y, s) {
    return doelen.filter(function (d) {
      var a = { x0: (d.x0 - x) * s, y0: (d.y0 - y) * s, x1: (d.x1 - x) * s, y1: (d.y1 - y) * s };
      return panelen.some(function (p) { return !(a.x1 <= p.x0 || a.x0 >= p.x1 || a.y1 <= p.y0 || a.y0 >= p.y1); });
    }).length;
  }

  /* Past niets helemaal, dan de ligging met de minste bedekte bestemmingen (bij gelijkspel de grootste schaal):
     beter één naam half onder de legenda dan terug naar een vaste uitsnede waar er tien onder liggen. */
  var reserve = null;
  for (var s = sMax; s > sMax * 0.6; s *= 0.97) {
    var w = W / s, h = H / s;
    var xLo = Math.max(B.x1 - w, grens.x0), xHi = Math.min(B.x0, grens.x1 - w);
    var yLo = Math.max(B.y1 - h, grens.y0), yHi = Math.min(B.y0, grens.y1 - h);
    if (xLo > xHi || yLo > yHi) continue;
    var beste = null;
    for (var i = 0; i <= STAPPEN; i++) {
      for (var j = 0; j <= STAPPEN; j++) {
        var x = xLo + (xHi - xLo) * i / STAPPEN, y = yLo + (yHi - yLo) * j / STAPPEN;
        var aantal = bedekt(x, y, s);
        if (aantal > 0) {
          if (!reserve || aantal < reserve.aantal) reserve = { x: x, y: y, w: w, h: h, s: s, aantal: aantal };
          continue;
        }
        var afwijking = Math.abs(i / STAPPEN - 0.5) + Math.abs(j / STAPPEN - 0.5); /* liefst midden in de speelruimte */
        if (!beste || afwijking < beste.afwijking) beste = { x: x, y: y, afwijking: afwijking };
      }
    }
    if (beste) return { x: beste.x, y: beste.y, w: w, h: h, s: s, aantal: 0 };
  }
  return reserve;
}

var KM_PER_EENHEID = 5.2; /* projecteer.py: 5200 km breed op 1000 eenheden */

function pasKaartAan(svg) {
  var vel = svg.closest(".vel");
  var balk = vel && vel.querySelector(".schaalbox .balk");
  if (!svg.hasAttribute("data-standaard")) svg.setAttribute("data-standaard", svg.getAttribute("viewBox"));
  function zetSchaal(s) { if (balk) balk.style.width = Math.round(500 / KM_PER_EENHEID * s) + "px"; }
  function standaard() {
    var vb = svg.getAttribute("data-standaard").split(" ").map(Number);
    svg.setAttribute("viewBox", vb.join(" "));
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    svg.querySelectorAll(".zeenaam").forEach(function (tx) { tx.style.visibility = ""; });
    if (svg.clientWidth) zetSchaal(Math.max(svg.clientWidth / vb[2], svg.clientHeight / vb[3]));
  }
  /* Tot 1100px breed: de panelen staan boven en onder de kaart, niet erop (zie style.css). */
  if (!vel || window.matchMedia("(max-width: 1100px)").matches) return standaard();
  var W = svg.clientWidth || vel.clientWidth, H = svg.clientHeight || vel.clientHeight;
  if (W < 200 || H < 200) return standaard();

  /* offset* in plaats van getBoundingClientRect: de panelen schuiven bij binnenkomst nog even (kader-in). */
  var panelen = [];
  vel.querySelectorAll(".kartouche, .legenda, .index--kaart, .schaalbox").forEach(function (el) {
    if (!el.offsetWidth || el.offsetParent !== vel) return;
    panelen.push({ x0: el.offsetLeft - 10, y0: el.offsetTop - 10, x1: el.offsetLeft + el.offsetWidth + 10, y1: el.offsetTop + el.offsetHeight + 10 });
  });
  var doelen = [];
  svg.querySelectorAll(".bestemming").forEach(function (g) {
    var b = g.getBBox();
    doelen.push({ x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height });
  });

  var u = kiesUitsnede(W, H, panelen, doelen);
  if (!u) return standaard();
  svg.setAttribute("viewBox", [u.x, u.y, u.w, u.h].map(function (n) { return Math.round(n * 10) / 10; }).join(" "));
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  zetSchaal(u.s);
  /* Een zeenaam die onder een paneel valt, verdwijnt liever dan dat hij half leesbaar is. */
  svg.querySelectorAll(".zeenaam").forEach(function (tx) {
    var b = tx.getBBox();
    var a = { x0: (b.x - u.x) * u.s, y0: (b.y - u.y) * u.s, x1: (b.x + b.width - u.x) * u.s, y1: (b.y + b.height - u.y) * u.s };
    var onder = panelen.some(function (p) { return !(a.x1 <= p.x0 || a.x0 >= p.x1 || a.y1 <= p.y0 || a.y0 >= p.y1); });
    tx.style.visibility = onder ? "hidden" : "";
  });
}

function initUitsnede() {
  var svg = document.getElementById("kaart");
  if (!svg || !svg.closest(".vel")) return;
  var gepland = false;
  var pas = function () {
    if (gepland) return;
    gepland = true;
    /* Een timer en geen requestAnimationFrame: die staat stil in een tabblad dat (nog) niet tekent. */
    setTimeout(function () { gepland = false; pasKaartAan(svg); }, 40);
  };
  pas();
  /* Elke maatwijziging telt: venster, de echte letter die binnenkomt (kartouche en namen veranderen
     van maat), de legenda die een regel bijkrijgt. Een ResizeObserver ziet ze allemaal. */
  window.addEventListener("resize", pas);
  if (typeof ResizeObserver === "function") {
    var kijker = new ResizeObserver(pas);
    kijker.observe(svg);
    /* De schaalbox niet: die krijgt zijn breedte juist van de uitsnede (de balk), dat zou een kringloop geven. */
    svg.closest(".vel").querySelectorAll(".kartouche, .legenda, .index--kaart").forEach(function (el) { kijker.observe(el); });
  }
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(pas);
    document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", pas);
  }
}

/* Pakketprijzen op de homepage komen uit dezelfde adviesmotor als de elektra-tool. */
function initPakketten() {
  if (typeof bouwAdvies !== "function") return;
  var a = bouwAdvies({ accuAh: 98, accuWh: 1110, zonWp: 200, omvormerW: 25, opladenRijden: true, budgetVoorkeur: "balans" });
  document.querySelectorAll("[data-pakket-prijs]").forEach(function (el) {
    el.textContent = formatGetal(a.tiers[el.getAttribute("data-pakket-prijs")].totaal);
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", function () { initKaart(); initUitsnede(); initPakketten(); });
}
if (typeof module !== "undefined" && module.exports) module.exports = { rekenReis: rekenReis, zoekRoute: zoekRoute, kiesUitsnede: kiesUitsnede };
