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
   Winkels, affiliatelinks en prijzen — ÉÉN plek om te beheren.
   ------------------------------------------------------------
   Nederland en België gaan naar bol, alle andere landen naar Amazon.
   Partner-ID's en producten komen uit js/winkel-data.js, dat build.mjs
   maakt uit src/winkels/ en de Netlify-instellingen.
   Elke product-CTA loopt via productLink().

   Prijzen: we tonen alleen een prijs die net bij bol is opgehaald
   (/api/prijzen). Nooit een vaste prijs, en bij Amazon helemaal geen:
   beide programma's verbieden verouderde prijzen.
   ============================================================ */
var WINKEL_DATA = (typeof CBT_WINKEL !== "undefined") ? CBT_WINKEL : { bolSiteId: "", amazon: {}, producten: {} };

/* Landen zonder eigen Amazon krijgen amazon.de; buiten Europa wordt het amazon.com. */
var AMAZON_PER_LAND = { DE: "amazon.de", FR: "amazon.fr", ES: "amazon.es", PT: "amazon.es", IT: "amazon.it", SE: "amazon.se", PL: "amazon.pl", IE: "amazon.ie", GB: "amazon.co.uk", US: "amazon.com" };
var TIJDZONE_LAND = {
  "Europe/Amsterdam": "NL", "Europe/Brussels": "BE", "Europe/Paris": "FR", "Europe/Madrid": "ES", "Atlantic/Canary": "ES", "Africa/Ceuta": "ES",
  "Europe/Lisbon": "PT", "Atlantic/Madeira": "PT", "Atlantic/Azores": "PT", "Europe/Rome": "IT", "Europe/Stockholm": "SE", "Europe/Warsaw": "PL",
  "Europe/Dublin": "IE", "Europe/London": "GB",
};

/* Bepaalt { winkel, land } zonder iets op te vragen of te bewaren: Nederlandstaligen (ook op reis) naar bol,
   verder telt de tijdzone van het apparaat, omdat veel browsers standaard op en-US staan. */
function kiesWinkel(browserTaal, tijdzone) {
  var taal = String(browserTaal || "").toLowerCase(), zone = String(tijdzone || "");
  var regio = (taal.split("-").filter(function (d, i) { return i > 0 && d.length === 2; })[0] || "").toUpperCase();
  var land = TIJDZONE_LAND[zone] || "";
  if (/^nl\b/.test(taal)) return { winkel: "bol", land: regio === "BE" || (regio !== "NL" && land === "BE") ? "BE" : "NL" };
  if (!land && !/^(Europe|Atlantic)\//.test(zone)) land = zone && zone !== "UTC" ? "US" : regio;
  if (land === "NL" || land === "BE") return { winkel: "bol", land: land };
  return { winkel: AMAZON_PER_LAND[land] || "amazon.de", land: land };
}

var WINKEL_KEUZE = (function () {
  var taal = "nl-NL", zone = "";
  if (typeof navigator !== "undefined" && navigator.language) taal = navigator.language;
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* oude browser */ }
  return kiesWinkel(taal, zone);
})();

function bolProduct(sleutel) {
  return WINKEL_KEUZE.winkel === "bol" && sleutel && Object.prototype.hasOwnProperty.call(WINKEL_DATA.producten, sleutel) ? WINKEL_DATA.producten[sleutel] : null;
}

/* Affiliatelink volgens https://affiliate.bol.com/nl/handleiding/tracking-url/ */
function bolPartnerLink(url) {
  if (!WINKEL_DATA.bolSiteId) return url;
  var tool = (typeof document !== "undefined" && document.body && document.body.getAttribute("data-tool")) || "site";
  return "https://partner.bol.com/click/click?p=1&t=url&s=" + WINKEL_DATA.bolSiteId + "&url=" + encodeURIComponent(url) + "&f=txl&name=" + encodeURIComponent(tool);
}
function zoekLink(zoekterm) {
  if (WINKEL_KEUZE.winkel === "bol") {
    return bolPartnerLink("https://www.bol.com/" + WINKEL_KEUZE.land.toLowerCase() + "/nl/s/?searchtext=" + encodeURIComponent(zoekterm));
  }
  var tag = WINKEL_DATA.amazon[WINKEL_KEUZE.winkel];
  return "https://www." + WINKEL_KEUZE.winkel + "/s?k=" + encodeURIComponent(zoekterm) + (tag ? "&tag=" + encodeURIComponent(tag) : "");
}

/* URL voor een product: directe bol-pagina waar bekend, anders een zoekopdracht. */
function winkelLink(zoekterm, sleutel) {
  var p = bolProduct(sleutel);
  return p ? bolPartnerLink("https://www.bol.com/" + WINKEL_KEUZE.land.toLowerCase() + "/nl/p/" + p.slug + "/" + p.id + "/") : zoekLink(zoekterm);
}
function winkelNaam() { return WINKEL_KEUZE.winkel === "bol" ? "bol" : WINKEL_KEUZE.winkel.charAt(0).toUpperCase() + WINKEL_KEUZE.winkel.slice(1); }

/* Alleen op Nederlandse pagina's: de API-voorwaarden van bol (art. 3.5) staan andere talen niet toe. */
function toontPrijzen() { return WINKEL_KEUZE.winkel === "bol" && LANG === "nl"; }

function escHtml(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
var PIJL_HTML = ' <svg class="pijl" aria-hidden="true" focusable="false"><use href="#pijl"/></svg>';
function zoekLabel() { return t("Zoek op ", "Search on ") + winkelNaam(); }

/* Complete CTA-link als HTML, met een plek voor de actuele prijs (gevuld door vulPrijzen). */
function productLink(zoekterm, sleutel) {
  var direct = !!bolProduct(sleutel);
  return (direct && toontPrijzen() ? '<p class="winkel-prijs" data-prijs-sleutel="' + escHtml(sleutel) + '" data-zoek="' + escHtml(zoekterm) + '" hidden></p>' : "") +
    '<a class="product-cta" href="' + escHtml(winkelLink(zoekterm, sleutel)) + '" rel="sponsored nofollow noopener" target="_blank">' +
    (direct ? t("Bekijk op ", "View on ") + winkelNaam() : zoekLabel()) + PIJL_HTML + "</a>";
}

/* ---------- Actuele prijzen ---------- */
var PRIJS_GELDIG_MS = 10 * 60 * 1000;
var prijsCache = {};      /* sleutel → { status, prijs, titel, tijd } */
var prijsBezig = {};
var prijsUit = false;     /* de prijskoppeling is niet ingesteld: niet blijven vragen */

function formatPrijs(n) { return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(n); }
function prijsIsVers(p, nu) { return !!p && nu - p.tijd < PRIJS_GELDIG_MS; }

function vulPrijsVak(vak, p, nu) {
  var ok = p && p.status === "ok" && prijsIsVers(p, nu);
  var a = vak.nextElementSibling, zoek = vak.getAttribute("data-zoek");
  if (a && !a.classList.contains("product-cta")) a = null;
  vak.hidden = true; vak.textContent = "";
  if (ok) {
    if (a) { a.href = winkelLink(zoek, vak.getAttribute("data-prijs-sleutel")); a.innerHTML = "Bekijk op bol" + PIJL_HTML; }
    var b = document.createElement("strong"); b.textContent = formatPrijs(p.prijs);
    var uitleg = document.createElement("span");
    uitleg.textContent = "per stuk op bol, opgehaald om " + new Date(p.tijd).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
    var titel = document.createElement("small"); titel.textContent = p.titel;
    vak.appendChild(b); vak.appendChild(uitleg); vak.appendChild(titel);
    vak.hidden = false;
  } else if (p && (p.status === "niet-te-koop" || p.status === "klopt-niet")) {
    /* Niet naar een leeg of verkeerd product sturen: maak er een zoekopdracht van. */
    if (p.status === "niet-te-koop") { vak.textContent = "Dit product is nu niet te koop op bol."; vak.hidden = false; }
    if (a) { a.href = zoekLink(zoek); a.innerHTML = zoekLabel() + PIJL_HTML; }
  }
}
function vulPrijzen() {
  if (prijsUit) return;
  var nu = Date.now(), mist = [];
  document.querySelectorAll("[data-prijs-sleutel]").forEach(function (vak) {
    var s = vak.getAttribute("data-prijs-sleutel"), p = prijsCache[s];
    if (prijsIsVers(p, nu)) { if (vak.getAttribute("data-tijd") !== String(p.tijd)) { vak.setAttribute("data-tijd", p.tijd); vulPrijsVak(vak, p, nu); } return; }
    if (vak.hasAttribute("data-tijd")) { vak.removeAttribute("data-tijd"); vulPrijsVak(vak, null, nu); } /* verlopen prijs meteen weg */
    if (!prijsBezig[s] && mist.indexOf(s) < 0) mist.push(s);
  });
  mist = mist.slice(0, 40);
  if (!mist.length) return;
  mist.forEach(function (s) { prijsBezig[s] = true; });
  fetch("/api/prijzen?land=" + WINKEL_KEUZE.land + "&sleutels=" + encodeURIComponent(mist.join(",")))
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      if (!d.actief) { prijsUit = true; return; }
      mist.forEach(function (s) {
        var p = d.prijzen[s] || { status: "onbekend" };
        if (!p.tijd) p.tijd = Date.now();
        prijsCache[s] = p; delete prijsBezig[s];
      });
      vulPrijzen();
    })
    .catch(function () { prijsUit = true; }); /* geen prijs is beter dan een foute prijs; de links werken gewoon */
}
/* Tools tekenen hun resultaat steeds opnieuw: houd de pagina in de gaten in plaats van elke tool aan te passen. */
function startPrijzen() {
  if (!toontPrijzen() || typeof MutationObserver !== "function") return;
  var gepland = false;
  new MutationObserver(function () {
    if (gepland) return;
    gepland = true;
    setTimeout(function () { gepland = false; if (document.querySelector("[data-prijs-sleutel]:not([data-tijd])")) vulPrijzen(); }, 150);
  }).observe(document.body, { childList: true, subtree: true });
  setInterval(function () { if (!document.hidden) vulPrijzen(); }, 60000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) vulPrijzen(); });
  vulPrijzen();
}
if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", startPrijzen);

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
  html += '<div class="tier-kop"><p class="tier-naam">' + tier.naam + '</p><p class="tier-tagline">' + tier.tagline + "</p></div>";
  html += '<ul class="product-lijst">';
  advies.componenten.forEach(function (c) {
    var item = c.tiers[niveau];
    if (!item || item.naam === "—") return;
    html += '<li class="product-item"><div class="product-naam">' + item.naam + "</div>" +
      (item.spec ? '<div class="product-spec">' + item.spec + "</div>" : "") +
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
  var r = [t("AANBEVOLEN PAKKET: ", "RECOMMENDED KIT: ") + tier.naam.toUpperCase()];
  advies.componenten.forEach(function (c) {
    var item = c.tiers[advies.aanbevolen];
    if (!item || item.naam === "—") return;
    r.push("  - " + c.label + ": " + item.naam);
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
