/* ============================================================
   camperbouwtools.nl — gedeelde utilities (vanilla JS)
   Taal, getallen, winkellinks, cookietoestemming, feedback, beweging.
   ============================================================ */

/* ---------- Taal ---------- */
var LANG = (typeof document !== "undefined" && document.documentElement.lang === "en") ? "en" : "nl";

/* Tweetalige tekst inline: t("Dagverbruik", "Daily use"). */
function t(nl, en) { return LANG === "en" ? en : nl; }

/* "Middelgrote bus (L2H2)" → "middelgrote bus (L2H2)" — afkortingen blijven intact. */
function kleineBeginletter(s) { return s.charAt(0).toLowerCase() + s.slice(1); }

/* Getalnotatie: NL 1.234,5 — EN 1,234.5 */
function formatGetal(n, decimalen) {
  if (n === null || n === undefined || isNaN(n)) return "–";
  return new Intl.NumberFormat(LANG === "en" ? "en-GB" : "nl-NL", {
    minimumFractionDigits: decimalen || 0,
    maximumFractionDigits: decimalen || 0,
  }).format(n);
}

/* Veilige parse: accepteert "12,5" en "12.5"; null bij lege/ongeldige invoer. */
function parseGetal(waarde) {
  if (waarde === null || waarde === undefined) return null;
  var s = String(waarde).trim().replace(",", ".");
  if (s === "") return null;
  var n = Number(s);
  return isNaN(n) ? null : n;
}

function zetJaartal() {
  var jaar = new Date().getFullYear();
  document.querySelectorAll(".js-year").forEach(function (el) { el.textContent = jaar; });
}

function kopieerNaarKlembord(tekst, onKlaar) {
  function klaar(ok) { if (onKlaar) onKlaar(ok); }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(tekst).then(function () { klaar(true); }, function () { klaar(legacyKopieer(tekst)); });
  } else {
    klaar(legacyKopieer(tekst));
  }
}
function legacyKopieer(tekst) {
  try {
    var ta = document.createElement("textarea");
    ta.value = tekst; ta.setAttribute("readonly", "");
    ta.style.position = "absolute"; ta.style.left = "-9999px";
    document.body.appendChild(ta); ta.select();
    var ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch (e) { return false; }
}

function toonResultaten(el) {
  if (!el) return;
  el.hidden = false;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}
function toonFout(el, bericht) {
  if (!el) return;
  if (bericht) { el.textContent = bericht; el.hidden = false; } else { el.hidden = true; }
}

/* Koppelt de kopieer-knop van een tool aan een functie die de samenvatting levert. */
function koppelKopieerKnop(knopId, statusId, geefTekst) {
  var knop = document.getElementById(knopId);
  if (!knop) return;
  knop.addEventListener("click", function () {
    kopieerNaarKlembord(geefTekst(), function (ok) {
      var status = document.getElementById(statusId);
      status.textContent = ok ? t("Gekopieerd", "Copied") : t("Kopiëren mislukt", "Copy failed");
      status.hidden = false;
      setTimeout(function () { status.hidden = true; }, 2500);
    });
  });
}

/* ============================================================
   Winkels & affiliatelinks — ÉÉN plek om te beheren.
   ------------------------------------------------------------
   Elke product-CTA loopt via productLink(). Welke winkel een
   bezoeker krijgt, bepaalt kiesWinkel(). Zet je partner-ID's
   hieronder zodra je accounts actief zijn:
     - Bol.com Partnerprogramma → WINKELS.bol.deeplink
     - Amazon PartnerNet / Associates → WINKELS["amazon.xx"].tag
       (elk Amazon-land heeft een eigen tag, bv. "camperbouw-21")
   Zonder ID zijn het gewone, werkende links zonder commissie.
   ============================================================ */
var WINKELS = {
  "bol":           { naam: "Bol.com",       zoek: "https://www.bol.com/nl/nl/s/?searchtext=", deeplink: null },
  "amazon.nl":     { naam: "Amazon.nl",     zoek: "https://www.amazon.nl/s?k=",     tag: null },
  "amazon.com.be": { naam: "Amazon.com.be", zoek: "https://www.amazon.com.be/s?k=", tag: null },
  "amazon.de":     { naam: "Amazon.de",     zoek: "https://www.amazon.de/s?k=",     tag: null },
  "amazon.fr":     { naam: "Amazon.fr",     zoek: "https://www.amazon.fr/s?k=",     tag: null },
  "amazon.es":     { naam: "Amazon.es",     zoek: "https://www.amazon.es/s?k=",     tag: null },
  "amazon.it":     { naam: "Amazon.it",     zoek: "https://www.amazon.it/s?k=",     tag: null },
  "amazon.co.uk":  { naam: "Amazon.co.uk",  zoek: "https://www.amazon.co.uk/s?k=",  tag: null },
  "amazon.com":    { naam: "Amazon.com",    zoek: "https://www.amazon.com/s?k=",    tag: null },
};

/* Bepaalt de winkel voor deze bezoeker. Moet een sleutel uit WINKELS teruggeven.
   Beschikbaar: LANG ("nl" | "en") en browserTaal (bv. "nl-BE", "en-GB", "de-DE"). */
function kiesWinkel(browserTaal) {
  // TODO(human): kies per bezoeker de best passende winkel.
  return "bol";
}

var WINKEL_KEUZE = (function () {
  var browserTaal = (typeof navigator !== "undefined" && navigator.language) ? navigator.language : "nl-NL";
  var keuze = kiesWinkel(browserTaal);
  return WINKELS[keuze] ? keuze : "bol";
})();

/* Geverifieerde directe Bol.com-productpagina's (juni 2026) + waargenomen prijs.
   Alleen gebruikt als de bezoeker naar Bol gaat. Verdwijnt een product,
   verwijder dan de regel: de link valt terug op een zoekopdracht. */
var PRODUCTEN = {
  "accu-budget-100":    { url: "https://www.bol.com/nl/nl/p/lifepo4-accu-12-8v-100ah-lithium-accu-met-bms-1280wh-deep-cycle-lifepo4-12v-accu-tot-12000-cycli-lifepo4-lader-lifepo4-acculader-geschikt-voor-camper-solar-power-station-back-up-systeem-veilige-en-duurzame-accu/9300000232584417/", prijs: 220 },
  "accu-beter-100":     { url: "https://www.bol.com/nl/nl/p/aqua-marina-lifepo4-accu-12v-100ah-met-bluetooth-krachtige-lithiumbatterij/9300000230832730/", prijs: 329 },
  "accu-beter-150":     { url: "https://www.bol.com/nl/nl/p/humsienk-12v-150ah-lifepo4-lithiumaccu-bci-groep-31-bluetooth-ingebouwde-110a-bms-deep-cycle-accu-voor-zonne-energie-campers-maritiem-gebruik-en-off-grid-toepassingen-15-000-levenscycli-veilig-en-lichtgewicht-150ah-basismodel/9300000271521855/", prijs: 305 },
  "accu-victron-200":   { url: "https://www.bol.com/nl/nl/p/victron-lifepo4-accu-12-8v-200ah-ng-bat512120620/9300000225009049/", prijs: 985 },
  "mppt-75/15":         { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-75-15-laadregelaar/9200000083566244/", prijs: 64 },
  "mppt-100/30":        { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-100-30/9200000090864638/", prijs: 128 },
  "mppt-100/50":        { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-100-50/9200000090864642/", prijs: 179 },
  "mppt-150/60":        { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-150-60-mc4/9300000027760900/", prijs: 345 },
  "mppt-150/85":        { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-150-85-tr-ve-can/9300000015070584/", prijs: 462 },
  "mppt-150/100":       { url: "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-150-100-tr/9300000019491825/", prijs: 525 },
  "phoenix-375":        { url: "https://www.bol.com/nl/nl/p/victron-phoenix-omvormer-12-375-schuko/9200000123494052/", prijs: 109 },
  "phoenix-500":        { url: "https://www.bol.com/nl/nl/p/victron-phoenix-ve-direct-12-500-omvormer/9200000122842854/", prijs: 139 },
  "phoenix-800":        { url: "https://www.bol.com/nl/nl/p/phoenix-inverter-12-800-ve-direct-schuko/9300000017348749/", prijs: 231 },
  "phoenix-1200":       { url: "https://www.bol.com/nl/nl/p/victron-omvormer-phoenix-12-1200-ve-direct-schuko-outlet/9200000104520133/", prijs: 256 },
  "phoenix-smart-1600": { url: "https://www.bol.com/nl/nl/p/victron-omvormer-phoenix-12-1600-smart/9300000124989425/", prijs: 505 },
  "phoenix-smart-2000": { url: "https://www.bol.com/nl/nl/p/phoenix-inverter-smart-12-2000-230v/9300000148645369/", prijs: 605 },
  "phoenix-smart-3000": { url: "https://www.bol.com/nl/nl/p/victron-phoenix-inverter-12-3000-230v-smart/9200000122904918/", prijs: 775 },
  "orion-18":           { url: "https://www.bol.com/nl/nl/p/victron-orion-tr-smart-12-12-18a-acculader/9200000131119867/", prijs: 160 },
  "orion-30":           { url: "https://www.bol.com/nl/nl/p/victron-orion-tr-smart-12-12-30a-niet-geisoleerd/9300000000216946/", prijs: 231 },
  "orion-30-isolated":  { url: "https://www.bol.com/nl/nl/p/victron-orion-tr-smart-12-12-30a-isolated/9200000122650089/", prijs: 221 },
  "smartshunt-500":     { url: "https://www.bol.com/nl/nl/p/victron-smartshunt-500a-50mv-accumonitor/9300000000270387/", prijs: 101 },
  "jerrycan-20":        { url: "https://www.bol.com/nl/nl/p/watertank-jerrycan-20-liter-voor-de-camping-picknick-waterjerrycans/9200000115911468/" },
  "shurflo-12v":        { url: "https://www.bol.com/nl/nl/p/waterpomp-shurflo-zelfaanzuigend/9200000110953877/", prijs: 89 },
  "truma-therme":       { url: "https://www.bol.com/nl/nl/p/therme-2-truma-boiler/9300000043692019/", prijs: 374 },
  "aqualogic-inline":   { url: "https://www.bol.com/nl/nl/p/aqua-logic-inline-c-ultra-5-inch-camper-caravan-boot/9300000110655111/", prijs: 110 },
  "armaflex-19-rol":    { url: "https://www.bol.com/nl/nl/p/armaflex-19mm-plaat-op-rol-zelfklevend/9200000129136025/", prijs: 118 },
  /* Toegevoegd 30 nov 2026 (gevonden via bol.com-zoekresultaten; prijzen wisselen per verkoper). */
  "accu-victron-100":   { url: "https://www.bol.com/nl/nl/p/victron-lithium-accu-12-8v-100ah-smart/9200000105706769/", prijs: 1250 },
  "accu-budget-200":    { url: "https://www.bol.com/nl/nl/p/lifepo4-accu-12v-200ah/9300000179757923/" },
  "accu-beter-200":     { url: "https://www.bol.com/nl/nl/p/humsienk-lifepo4-accu-draagbare-energieopslagaccu-buitenlaadstation-12v-200ah-200bms-2560wh-voor-camper-busje-trollen-kamperen-maritiem-vissen-boot-enz-vervanging-van-loodzuuraccu/9300000231734582/" },
  "bluesolar-75/15":    { url: "https://www.bol.com/nl/nl/p/victron-bluesolar-mppt-75-15/9200000061661091/", prijs: 50 },
  "bluesolar-100/30":   { url: "https://www.bol.com/nl/nl/p/victron-bluesolar-mppt-100-30/9200000086587533/" },
  "bluesolar-100/50":   { url: "https://www.bol.com/nl/nl/p/victron-bluesolar-mppt-100-50/9200000086583449/", prijs: 179 },
  "paneel-victron-115": { url: "https://www.bol.com/nl/nl/p/victron-bluesolar-115wp-mono/9200000112729790/" },
  "paneel-victron-175": { url: "https://www.bol.com/nl/nl/p/victron-zonnepaneel-12v-monocrystallijn-12-volt-175-watt/9200000112729788/" },
  "edecoa-1000":        { url: "https://www.bol.com/nl/nl/p/edecoa-12v-230v-zuivere-sinus-omvormer-1000w-2000w-controller-usb-poort/9300000024305118/", prijs: 190 },
  "bmv-712":            { url: "https://www.bol.com/nl/nl/p/victron-batterij-monitor-bmv-712-smart-zwart/9200000130678626/" },
  "fiamma-rolltank-23": { url: "https://www.bol.com/nl/nl/p/fiamma-afvalwatertank-afvalwatertanks-grijs/9200000110953959/" },
  "whale-babyfoot":     { url: "https://www.bol.com/nl/nl/p/whale-voetpomp-babyfoot-galley-gp4618/9300000038403365/" },
  "seaflo-druktank":    { url: "https://www.bol.com/nl/nl/p/seaflo-druktank-accumulatortank-0-75liter/9200000123477459/" },
  "easycamp-douche-20": { url: "https://www.bol.com/nl/nl/p/easy-camp-solar-shower-campingdouche-20l-zwart/9200000026334038/" },
  "armaflex-32":        { url: "https://www.bol.com/nl/nl/p/armacell-armaflex-microban-isolerende-panelen-zelfklevend-32-mm/9300000170758362/" },
  "tesa-alutape-50":    { url: "https://www.bol.com/nl/nl/p/tesa-63652-aluminiumtape-premium-50mm-x-25m/9200000061998352/" },
  /* Voor de keuzehulpen (30 nov 2026). */
  "dometic-crx-50":     { url: "https://www.bol.com/nl/nl/p/dometic-coolmatic-crx-50-compressor-koelkast-50l/9200000105075071/", prijs: 949 },
  "dometic-cfx3-45":    { url: "https://www.bol.com/nl/nl/p/dometic-cfx3-45-compressor-koelbox/9300000038055224/", prijs: 849 },
  "dometic-rm-5310":    { url: "https://www.bol.com/nl/nl/p/koelkast-5000-serie/9200000094695374/" },
  "autoterm-2d":        { url: "https://www.bol.com/nl/nl/p/autoterm-2d-dieselkachel-scheepsverwarming-2kw/9200000105757055/" },
  "webasto-at2000":     { url: "https://www.bol.com/nl/nl/p/webasto-air-top-2000-stc-diesel-12v-standverwarming/9300000010292842/" },
  "webasto-at2000-kit": { url: "https://www.bol.com/nl/p/webasto-inbouwkit-standaard-airtop-2000-stc/9300000010303288/", prijs: 228 },
  "webasto-multicontrol": { url: "https://www.bol.com/nl/p/multicontrol-hd-webasto-air-top-2000stc-air-top-evo-40-55/9300000010308242/", prijs: 120 },
  "fiamma-200dj":       { url: "https://www.bol.com/nl/nl/p/fiamma-carry-bike-200-dj-ducato-2006-model-2020/9300000024724881/", prijs: 640 },
  "thule-easyfold-xt2": { url: "https://www.bol.com/nl/nl/p/thule-easyfold-xt-2-933-black-fietsendrager-2-fietsen-13-polig/9200000127713449/", prijs: 599 },
  "maxxfan-wit":        { url: "https://www.bol.com/nl/nl/p/maxxfan-deluxe-white/9300000070572569/", prijs: 375 },
  "midi-heki":          { url: "https://www.bol.com/nl/nl/p/dometic-dakluik-midi-heki-style-700x500-mm-met-slinger-ventilatie/9300000024331903/", prijs: 909 },
  "dometic-mo9722r":    { url: "https://www.bol.com/be/nl/p/dometic-2-pits-kookplaat-met-spoelbak-rechts-mo9722r/9300000039428489/", prijs: 564 },
  "dometic-ce00":       { url: "https://www.bol.com/be/nl/p/dometic-2-pits-kookplaat-met-spoelbak-afdekplaat-ce00-mini-bo-30mb/9300000037170365/", prijs: 342 },
  "armaflex-tape":      { url: "https://www.bol.com/nl/nl/p/armaflex-ace-tape-50mm-zelfklevend/9200000091448606/" },
};

/* URL voor een product: directe Bol-pagina waar bekend, anders een zoekopdracht. */
function winkelLink(zoekterm, sleutel) {
  var w = WINKELS[WINKEL_KEUZE];
  if (WINKEL_KEUZE === "bol") {
    var p = sleutel && PRODUCTEN[sleutel] ? PRODUCTEN[sleutel] : null;
    var url = p ? p.url : w.zoek + encodeURIComponent(zoekterm);
    return typeof w.deeplink === "function" ? w.deeplink(url) : url;
  }
  return w.zoek + encodeURIComponent(zoekterm) + (w.tag ? "&tag=" + encodeURIComponent(w.tag) : "");
}

/* Waargenomen Bol-prijs uit de catalogus, anders de indicatieve formuleprijs. */
function winkelPrijs(sleutel, fallback) {
  if (WINKEL_KEUZE !== "bol") return fallback;
  var p = sleutel && PRODUCTEN[sleutel] ? PRODUCTEN[sleutel] : null;
  return p && p.prijs ? p.prijs : fallback;
}

function isDirecteProductLink(url) { return /\/p\/|%2Fp%2F/.test(url || ""); }

/* Complete CTA-link als HTML (statische, door ons opgebouwde strings). */
function productLink(zoekterm, sleutel) {
  var url = winkelLink(zoekterm, sleutel);
  var naam = WINKELS[WINKEL_KEUZE].naam;
  var label = isDirecteProductLink(url)
    ? t("Bekijk dit product bij ", "View this product at ") + naam
    : t("Bekijk aanbod bij ", "See options at ") + naam;
  return '<a class="product-cta" href="' + url.replace(/"/g, "&quot;") + '" rel="sponsored nofollow noopener" target="_blank">' + label + ' <svg class="pijl" aria-hidden="true" focusable="false"><use href="#pijl"/></svg></a>';
}

function winkelNaam() { return WINKELS[WINKEL_KEUZE].naam; }

/* ============================================================
   Gedeelde weergave voor de adviseurs (pakketten, meldingen)
   ============================================================ */
function specChip(label, waarde) {
  return '<div class="spec-chip"><span class="spec-label">' + label + '</span><span class="spec-waarde">' + waarde + "</span></div>";
}
function melding(klasse, tekst) {
  return '<div class="resultaat-blok ' + klasse + '"><p class="resultaat-noot" style="margin:0">' + tekst + "</p></div>";
}
function rendeerTierKaart(niveau, advies) {
  var tier = advies.tiers[niveau];
  var aanbevolen = advies.aanbevolen === niveau;
  var html = '<div class="tier-kaart' + (aanbevolen ? " is-aanbevolen" : "") + '">';
  if (aanbevolen) html += '<span class="tier-badge">' + t("Mijn advies", "My pick") + "</span>";
  html += '<div class="tier-kop"><p class="tier-naam">' + tier.naam + '</p><p class="tier-tagline">' + tier.tagline + "</p>" +
    '<p class="tier-prijs">≈ €&nbsp;' + formatGetal(tier.totaal) + "<small>" + t("indicatief totaal", "indicative total") + "</small></p></div>";
  html += '<ul class="product-lijst">';
  advies.componenten.forEach(function (c) {
    var item = c.tiers[niveau];
    if (!item || item.naam === "—") return;
    html += '<li class="product-item"><div class="product-naam">' + item.naam + "</div>" +
      (item.spec ? '<div class="product-spec">' + item.spec + "</div>" : "") +
      (item.prijs > 0 ? '<div class="product-prijs">≈ €&nbsp;' + formatGetal(item.prijs) + "</div>" : "") +
      (item.zoek ? productLink(item.zoek, item.sleutel) : "") + "</li>";
  });
  html += '</ul><button type="button" class="btn-kies-tier" data-kies-tier="' + niveau + '" aria-pressed="false">' + t("Kies dit pakket", "Choose this kit") + "</button>";
  return html + "</div>";
}
function rendeerPakketten(advies) {
  return rendeerTierKaart("goed", advies) + rendeerTierKaart("beter", advies) + rendeerTierKaart("best", advies);
}
function vulWaaromLijst(el, componenten) {
  el.innerHTML = "";
  componenten.forEach(function (c) {
    var li = document.createElement("li");
    var sterk = document.createElement("strong");
    sterk.textContent = c.label + ". ";
    li.appendChild(sterk);
    li.appendChild(document.createTextNode(c.waarom));
    el.appendChild(li);
  });
}
function pakketRegels(advies) {
  var tier = advies.tiers[advies.aanbevolen];
  var r = [t("AANBEVOLEN PAKKET: ", "RECOMMENDED KIT: ") + tier.naam.toUpperCase() + " — " + t("ca. €", "approx. €") + formatGetal(tier.totaal) + t(" (indicatief)", " (indicative)")];
  advies.componenten.forEach(function (c) {
    var item = c.tiers[advies.aanbevolen];
    if (!item || item.naam === "—") return;
    r.push("  - " + c.label + ": " + item.naam + (item.prijs > 0 ? " (≈ €" + formatGetal(item.prijs) + ")" : ""));
  });
  return r;
}

/* Wizard-stepper: toont stap n, werkt knoppen en tekst bij. */
function maakWizard(opties) {
  var w = { stap: 1, totaal: opties.totaal };
  w.ga = function (n) {
    w.stap = n;
    for (var i = 1; i <= w.totaal; i++) document.getElementById("stap-" + i).hidden = (i !== n);
    document.querySelectorAll("#wizard-stappen li").forEach(function (li, idx) {
      var s = idx + 1;
      li.classList.toggle("is-done", s < n);
      li.classList.toggle("is-current", s === n);
      var knop = li.querySelector(".stap-bolletje");
      knop.disabled = s >= n;
      if (s === n) knop.setAttribute("aria-current", "step"); else knop.removeAttribute("aria-current");
    });
    document.getElementById("stap-nummer").textContent = n;
    document.getElementById("stap-naam").textContent = document.getElementById("stap-" + n).getAttribute("data-naam");
    document.getElementById("btn-terug").hidden = (n === 1);
    var verder = document.getElementById("btn-verder");
    verder.hidden = (n === w.totaal);
    verder.textContent = (n === w.totaal - 1) ? opties.laatsteKnop : t("Volgende", "Next");
    document.querySelector(".wizard-progress").scrollIntoView({ behavior: "smooth", block: "start" });
  };
  w.init = function () {
    document.getElementById("btn-verder").addEventListener("click", function () {
      if (opties.valideer && !opties.valideer(w.stap)) return;
      if (opties.voorStap) opties.voorStap(w.stap);
      w.ga(w.stap + 1);
    });
    document.getElementById("btn-terug").addEventListener("click", function () { if (w.stap > 1) w.ga(w.stap - 1); });
    document.querySelectorAll("#wizard-stappen .stap-bolletje").forEach(function (knop) {
      knop.addEventListener("click", function () { var doel = Number(knop.getAttribute("data-stap")); if (doel < w.stap) w.ga(doel); });
    });
    w.stap = 1;
    for (var i = 1; i <= w.totaal; i++) document.getElementById("stap-" + i).hidden = (i !== 1);
    document.querySelectorAll("#wizard-stappen li").forEach(function (li, idx) {
      li.classList.toggle("is-current", idx === 0);
      li.querySelector(".stap-bolletje").disabled = idx > 0;
    });
    document.getElementById("btn-terug").hidden = true;
  };
  return w;
}

/* ============================================================
   Cookietoestemming
   ------------------------------------------------------------
   Zonder "Accepteren" laden we niets dat volgt. Wil je anonieme
   bezoekersstatistiek (bv. Plausible, GoatCounter of GA4 met IP-
   anonimisering), zet dan METING.src. Het script laadt alleen na
   toestemming. De keuze zelf staat in localStorage (noodzakelijk).
   ============================================================ */
var METING = { src: null, attrs: {} };
var TOESTEMMING_KEY = "cbt-toestemming";

function leesToestemming() { try { return localStorage.getItem(TOESTEMMING_KEY); } catch (e) { return null; } }
function bewaarToestemming(w) { try { localStorage.setItem(TOESTEMMING_KEY, w); } catch (e) { /* privémodus */ } }

function laadMeting() {
  if (!METING.src || laadMeting.klaar) return;
  laadMeting.klaar = true;
  var s = document.createElement("script");
  s.src = METING.src; s.defer = true;
  Object.keys(METING.attrs).forEach(function (k) { s.setAttribute(k, METING.attrs[k]); });
  document.head.appendChild(s);
}

function initCookies() {
  var banner = document.getElementById("cookie");
  if (!banner) return;
  function sluit(keuze) {
    bewaarToestemming(keuze);
    banner.hidden = true;
    if (keuze === "alles") laadMeting();
  }
  banner.querySelectorAll("[data-cookie]").forEach(function (knop) {
    knop.addEventListener("click", function () { sluit(knop.getAttribute("data-cookie")); });
  });
  document.querySelectorAll("[data-cookie-open]").forEach(function (knop) {
    knop.addEventListener("click", function () { banner.hidden = false; window.scrollTo({ top: 0, behavior: "smooth" }); banner.querySelector("button").focus({ preventScroll: true }); });
  });
  var keuze = leesToestemming();
  if (!keuze) banner.hidden = false;
  else if (keuze === "alles") laadMeting();
}

/* ============================================================
   Feedback ("Was deze tool nuttig?") via Netlify Forms
   ============================================================ */
function initFeedback() {
  var form = document.querySelector(".js-feedback");
  if (!form) return;
  var meer = form.querySelector("[data-feedback-meer]");
  var dank = form.querySelector("[data-feedback-dank]");

  /* Naar /api/feedback (Netlify Function). alleenStem: de knoppen sturen alleen de stem,
     het formulier daarna alleen de tekst, zodat een stem niet dubbel telt. */
  function verstuur(extra) {
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    Object.keys(extra || {}).forEach(function (k) { data[k] = extra[k]; });
    return fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); });
  }
  function meld(ok, tekst) {
    dank.textContent = ok ? (tekst || t("Dank je wel, genoteerd.", "Thank you, noted."))
                          : t("Versturen lukte niet. Probeer het later nog eens.", "Sending failed. Please try again later.");
    dank.hidden = false;
  }

  form.querySelectorAll("[data-nuttig]").forEach(function (knop) {
    knop.addEventListener("click", function () {
      form.elements.nuttig.value = knop.getAttribute("data-nuttig");
      form.querySelectorAll("[data-nuttig]").forEach(function (k) { k.setAttribute("aria-pressed", String(k === knop)); });
      meer.hidden = false;
      verstuur({ opmerking: "" }).then(function () { meld(true); }, function () { meld(false); });
    });
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.elements.opmerking.value.trim()) { meer.hidden = true; return; }
    verstuur({ alleenStem: "nee" }).then(function () {
      meld(true, form.elements.toestemming.checked ? t("Dank je! Ik lees je review en zet hem daarna op de site.", "Thank you! I'll read your review and then put it on the site.") : t("Dank je wel, genoteerd.", "Thank you, noted."));
      meer.hidden = true; form.reset();
    }, function () { meld(false); });
  });
}

/* Goedgekeurde reviews onder een tool tonen (als ze er zijn). */
function initReviews() {
  var sectie = document.querySelector("[data-reviews]"), tool = document.body.getAttribute("data-tool");
  if (!sectie || !tool || !window.fetch) return;
  fetch("/api/reviews?tool=" + encodeURIComponent(tool)).then(function (r) { return r.ok ? r.json() : []; }).then(function (lijst) {
    if (!lijst || !lijst.length) return;
    var ul = sectie.querySelector("[data-reviews-lijst]");
    lijst.forEach(function (rv) {
      var li = document.createElement("li"); li.className = "rv-item";
      var q = document.createElement("blockquote"); q.textContent = rv.tekst; q.lang = rv.taal;
      var wie = document.createElement("p"); wie.className = "rv-wie";
      wie.textContent = (rv.nuttig === "ja" ? "👍 " : "") + (rv.naam || t("Anonieme bouwer", "Anonymous builder")) + " · " + new Date(rv.datum).toLocaleDateString(LANG === "en" ? "en-GB" : "nl-NL", { month: "long", year: "numeric" });
      li.appendChild(q); li.appendChild(wie); ul.appendChild(li);
    });
    sectie.hidden = false;
  }).catch(function () { /* geen reviews: sectie blijft verborgen */ });
}

/* ============================================================
   Beweging: onderdelen komen op zodra ze in beeld scrollen.
   ============================================================ */
function initOpkomst() {
  var els = document.querySelectorAll(".opkomst");
  if (!("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("is-zichtbaar"); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("is-zichtbaar"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px 12% 0px" });
  els.forEach(function (el) { io.observe(el); });
}

if (typeof document !== "undefined") {
  document.documentElement.classList.add("js-ok");
  document.addEventListener("DOMContentLoaded", function () {
    zetJaartal();
    initCookies();
    initFeedback();
    initReviews();
    initOpkomst();
  });
}
