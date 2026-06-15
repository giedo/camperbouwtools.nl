/* ============================================================
   camperbouwtools.nl — gedeelde utilities
   Pure vanilla JS, geen dependencies. Geen storage/cookies.
   ============================================================ */

/* Getalnotatie NL: duizendtal-punt, decimaal-komma. */
function formatGetal(n, decimalen) {
  if (n === null || n === undefined || isNaN(n)) return "–";
  return new Intl.NumberFormat("nl-NL", {
    minimumFractionDigits: decimalen || 0,
    maximumFractionDigits: decimalen || 0,
  }).format(n);
}

/* Veilige parse: geeft null terug bij lege of ongeldige invoer.
   Accepteert zowel "12,5" als "12.5". Basis voor NaN-preventie. */
function parseGetal(waarde) {
  if (waarde === null || waarde === undefined) return null;
  var s = String(waarde).trim().replace(",", ".");
  if (s === "") return null;
  var n = Number(s);
  return isNaN(n) ? null : n;
}

/* Vult elk element met class .js-year met het huidige jaar. */
function zetJaartal() {
  var jaar = new Date().getFullYear();
  document.querySelectorAll(".js-year").forEach(function (el) {
    el.textContent = jaar;
  });
}

/* Kopieert tekst naar het klembord met fallback voor oudere browsers.
   Roept onKlaar(true/false) aan. */
function kopieerNaarKlembord(tekst, onKlaar) {
  function gelukt() { if (onKlaar) onKlaar(true); }
  function mislukt() { if (onKlaar) onKlaar(false); }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(tekst).then(gelukt, function () {
      legacyKopieer(tekst) ? gelukt() : mislukt();
    });
  } else {
    legacyKopieer(tekst) ? gelukt() : mislukt();
  }
}

function legacyKopieer(tekst) {
  try {
    var ta = document.createElement("textarea");
    ta.value = tekst;
    ta.setAttribute("readonly", "");
    ta.style.position = "absolute";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    var ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch (e) {
    return false;
  }
}

/* Maakt een resultatensectie zichtbaar en scrollt hem in beeld. */
function toonResultaten(el) {
  if (!el) return;
  el.hidden = false;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* Toont/verbergt een foutmelding-element met tekst. */
function toonFout(el, bericht) {
  if (!el) return;
  if (bericht) {
    el.textContent = bericht;
    el.hidden = false;
  } else {
    el.hidden = true;
  }
}

/* Kloont een <template> en geeft het eerste element-kind terug. */
function kloonTemplate(templateEl) {
  var fragment = templateEl.content.cloneNode(true);
  return fragment.firstElementChild;
}

/* ============================================================
   Winkel- / affiliatelinks — ÉÉN plek om te beheren.
   ------------------------------------------------------------
   Zolang je geen affiliate-account hebt, zijn dit gewone,
   altijd-werkende zoeklinks naar het exacte product.

   Heb je een Bol.com Partner- of netwerk-account (TradeTracker,
   Daisycon, Awin, Amazon)? Zet dan WINKEL.deeplink op een functie
   die een URL omzet naar jouw tracking-deeplink. Voorbeeld:

     WINKEL.deeplink = function (url) {
       return "https://tc.tradetracker.net/?c=12345&u=" + encodeURIComponent(url);
     };

   Alle product-CTA's op de site lopen via winkelLink() en pikken
   die instelling automatisch op — je hoeft niets anders te wijzigen.
   ============================================================ */
var WINKEL = {
  basis: "https://www.bol.com/nl/nl/s/",
  deeplink: null, // function(url){ return "<jouw-deeplink-wrapper>" + encodeURIComponent(url); }
};

/* ------------------------------------------------------------
   Productcatalogus: geverifieerde, directe Bol.com-productpagina's
   (gecontroleerd juni 2026). De adviesmotoren geven naast een
   zoekterm een sleutel mee; staat die hier, dan linkt de CTA
   rechtstreeks naar het product i.p.v. naar een zoekresultaat.
   `prijs` is de waargenomen winkelprijs en overschrijft waar
   beschikbaar de indicatieve formuleprijs.
   Verdwijnt een product bij Bol? Verwijder dan alleen de regel —
   de link valt automatisch terug op de zoekopdracht.
   ------------------------------------------------------------ */
var PRODUCTEN = {
  /* Elektra — accu's */
  "accu-budget-100":    { url: "https://www.bol.com/nl/nl/p/lifepo4-accu-12-8v-100ah-lithium-accu-met-bms-1280wh-deep-cycle-lifepo4-12v-accu-tot-12000-cycli-lifepo4-lader-lifepo4-acculader-geschikt-voor-camper-solar-power-station-back-up-systeem-veilige-en-duurzame-accu/9300000232584417/", prijs: 220 },
  "accu-beter-100":     { url: "https://www.bol.com/nl/nl/p/aqua-marina-lifepo4-accu-12v-100ah-met-bluetooth-krachtige-lithiumbatterij/9300000230832730/", prijs: 329 },
  "accu-beter-150":     { url: "https://www.bol.com/nl/nl/p/humsienk-12v-150ah-lifepo4-lithiumaccu-bci-groep-31-bluetooth-ingebouwde-110a-bms-deep-cycle-accu-voor-zonne-energie-campers-maritiem-gebruik-en-off-grid-toepassingen-15-000-levenscycli-veilig-en-lichtgewicht-150ah-basismodel/9300000271521855/", prijs: 305 },
  "accu-victron-200":   { url: "https://www.bol.com/nl/nl/p/victron-lifepo4-accu-12-8v-200ah-ng-bat512120620/9300000225009049/", prijs: 985 },
  /* Elektra — Victron SmartSolar MPPT laadregelaars */
  "mppt-75/15":         { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-75-15-laadregelaar/9200000083566244/", prijs: 64 },
  "mppt-100/30":        { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-100-30/9200000090864638/", prijs: 128 },
  "mppt-100/50":        { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-100-50/9200000090864642/", prijs: 179 },
  "mppt-150/60":        { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-150-60-mc4/9300000027760900/", prijs: 345 },
  "mppt-150/85":        { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-150-85-tr-ve-can/9300000015070584/", prijs: 462 },
  "mppt-150/100":       { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-150-100-tr/9300000019491825/", prijs: 525 },
  /* Elektra — Victron Phoenix omvormers (230V) */
  "phoenix-375":        { url: "https://www.bol.com/nl/nl/p/victron-phoenix-omvormer-12-375-schuko/9200000123494052/", prijs: 109 },
  "phoenix-500":        { url: "https://www.bol.com/nl/nl/p/victron-phoenix-ve-direct-12-500-omvormer/9200000122842854/", prijs: 139 },
  "phoenix-800":        { url: "https://www.bol.com/nl/nl/p/phoenix-inverter-12-800-ve-direct-schuko/9300000017348749/", prijs: 231 },
  "phoenix-1200":       { url: "https://www.bol.com/nl/nl/p/victron-omvormer-phoenix-12-1200-ve-direct-schuko-outlet/9200000104520133/", prijs: 256 },
  "phoenix-smart-1600": { url: "https://www.bol.com/nl/nl/p/victron-omvormer-phoenix-12-1600-smart/9300000124989425/", prijs: 505 },
  "phoenix-smart-2000": { url: "https://www.bol.com/nl/nl/p/phoenix-inverter-smart-12-2000-230v/9300000148645369/", prijs: 605 },
  "phoenix-smart-3000": { url: "https://www.bol.com/nl/nl/p/victron-phoenix-inverter-12-3000-230v-smart/9200000122904918/", prijs: 775 },
  /* Elektra — DC-DC laders & monitor */
  "orion-18":           { url: "https://www.bol.com/nl/nl/p/victron-orion-tr-smart-12-12-18a-acculader/9200000131119867/", prijs: 160 },
  "orion-30":           { url: "https://www.bol.com/nl/nl/p/victron-orion-tr-smart-12-12-30a-niet-geisoleerd/9300000000216946/", prijs: 231 },
  "orion-30-isolated":  { url: "https://www.bol.com/nl/nl/p/victron-orion-tr-smart-12-12-30a-isolated/9200000122650089/", prijs: 221 },
  "smartshunt-500":     { url: "https://www.bol.com/nl/nl/p/victron-smartshunt-500a-50mv-accumonitor/9300000000270387/", prijs: 101 },
  /* Water */
  "jerrycan-20":        { url: "https://www.bol.com/nl/nl/p/watertank-jerrycan-20-liter-voor-de-camping-picknick-waterjerrycans/9200000115911468/" },
  "shurflo-12v":        { url: "https://www.bol.com/nl/nl/p/waterpomp-shurflo-zelfaanzuigend/9200000110953877/", prijs: 89 },
  "truma-therme":       { url: "https://www.bol.com/nl/nl/p/therme-2-truma-boiler/9300000043692019/", prijs: 374 },
  "aqualogic-inline":   { url: "https://www.bol.com/nl/nl/p/aqua-logic-inline-c-ultra-5-inch-camper-caravan-boot/9300000110655111/", prijs: 110 },
  /* Isolatie */
  "armaflex-19-rol":    { url: "https://www.bol.com/nl/nl/p/armaflex-19mm-plaat-op-rol-zelfklevend/9200000129136025/", prijs: 118 },
  "armaflex-tape":      { url: "https://www.bol.com/nl/nl/p/armaflex-ace-tape-50mm-zelfklevend/9200000091448606/" },
};

/* Geeft de link voor een product-CTA. Met een catalogus-sleutel wordt
   het een directe productpagina, anders een zoekopdracht. De optionele
   deeplink-wrapper (affiliate) wordt in beide gevallen toegepast. */
function winkelLink(zoekterm, sleutel) {
  var p = sleutel && PRODUCTEN[sleutel] ? PRODUCTEN[sleutel] : null;
  var url = p ? p.url : WINKEL.basis + "?searchtext=" + encodeURIComponent(zoekterm);
  return (WINKEL && typeof WINKEL.deeplink === "function") ? WINKEL.deeplink(url) : url;
}

/* Waargenomen winkelprijs uit de catalogus, of de fallback (formuleprijs). */
function winkelPrijs(sleutel, fallback) {
  var p = sleutel && PRODUCTEN[sleutel] ? PRODUCTEN[sleutel] : null;
  return p && p.prijs ? p.prijs : fallback;
}

/* True als een CTA-url naar een directe productpagina wijst (ook via deeplink-wrapper). */
function isDirecteProductLink(url) {
  return /\/p\/|%2Fp%2F/.test(url || "");
}

/* Init op elke pagina. */
document.addEventListener("DOMContentLoaded", zetJaartal);
