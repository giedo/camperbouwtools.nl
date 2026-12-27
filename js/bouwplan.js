/* ============================================================
   camperbouwtools.nl — Mijn bouw (bouwplan)
   ------------------------------------------------------------
   Eén plek in de browser (localStorage) waar elke tool zijn
   uitkomst en gekozen onderdelen neerlegt. Daarmee:
     - kleurt de routebalk mee (wat heb je al gedaan?),
     - geven tools elkaar waarden door (water-liters → gewicht,
       isolatie → standkachel, elektra → kabels en dak …),
     - vult de boodschappenlijst op /mijn-bouw/ zich vanzelf.
   Er gaat niets naar een server.
   Vereist: shared.js (t, formatGetal, productLink) en route-data.js (CBT_ROUTE).
   ============================================================ */
var BP_KEY = "cbt-bouwplan";
var BP_LEEG = function () { return { v: 1, tools: {}, lijst: {}, gekocht: {} }; };

function bpLees() {
  try {
    var p = JSON.parse(localStorage.getItem(BP_KEY) || "null");
    if (p && p.v === 1) { p.tools = p.tools || {}; p.lijst = p.lijst || {}; p.gekocht = p.gekocht || {}; bpWisOudePrijzen(p); return p; }
  } catch (e) { /* privémodus of kapotte data */ }
  return BP_LEEG();
}
/* Bouwplannen van vóór december 2026 bevatten vaste bedragen; die kloppen niet meer. */
function bpWisOudePrijzen(p) {
  Object.keys(p.lijst).forEach(function (id) { p.lijst[id].forEach(function (it) { delete it.prijs; }); });
  Object.keys(p.tools).forEach(function (id) { (p.tools[id].kern || []).forEach(function (k) { k.waarde = String(k.waarde).replace(/ · ≈ € .*$/, ""); }); });
}
function bpBewaar(p) {
  try { localStorage.setItem(BP_KEY, JSON.stringify(p)); } catch (e) { /* vol of geblokkeerd: tool werkt gewoon door */ }
  if (typeof document !== "undefined") document.dispatchEvent(new CustomEvent("bouwplan"));
}

/* Een tool legt zijn uitkomst vast.
   kern:  [{ label, waarde }]  — korte samenvatting voor Mijn bouw
   data:  {}                  — waarden die andere tools overnemen
   items: [{ naam, spec, kg, zoek, sleutel, groep }] — vervangt de vorige items van deze tool */
function bpZetTool(id, info) {
  var p = bpLees();
  p.tools[id] = { klaar: true, datum: new Date().toISOString().slice(0, 10), kern: info.kern || [], data: info.data || {} };
  if (info.items) p.lijst[id] = info.items.filter(function (i) { return i && i.naam && i.naam !== "—"; });
  bpBewaar(p);
}
/* De bus staat los van de tools: elke tool mag hem lezen.
   { id, naam, wielbasis (mm), laad: { l, b, h, tussen } (mm), klasse, mtm, rijklaar, assen: [{nr, max}], bron: "model" | "rdw" } */
function bpZetBus(bus) { var p = bpLees(); p.bus = Object.assign({}, p.bus || {}, bus); bpBewaar(p); }
function bpBus() { return bpLees().bus || null; }
function bpTool(id) { var p = bpLees(); return p.tools[id] || null; }
function bpData(id) { var x = bpTool(id); return x ? x.data : null; }
function bpWis() { try { localStorage.removeItem(BP_KEY); } catch (e) { /* niets */ } bpBewaar(BP_LEEG()); }
function bpAlleItems(p) {
  p = p || bpLees();
  var uit = [];
  bpToolVolgorde().forEach(function (id) { (p.lijst[id] || []).forEach(function (it, i) { uit.push(Object.assign({ tool: id, key: id + ":" + i + ":" + it.naam }, it)); }); });
  return uit;
}
function bpToolVolgorde() {
  if (typeof CBT_ROUTE === "undefined") return [];
  return CBT_ROUTE.etappes.reduce(function (a, e) { return a.concat(e.tools); }, []);
}
function bpToolNaam(id) { return CBT_ROUTE && CBT_ROUTE.tools[id] ? CBT_ROUTE.tools[id][LANG] : id; }
function bpPad(id) { return CBT_ROUTE && CBT_ROUTE.paden[id] ? CBT_ROUTE.paden[id] : "/"; }

/* Items uit een Goed/Beter/Best-advies (shared.js rendeerPakketten) omzetten. */
function bpItemsUitAdvies(advies, niveau, kgVan) {
  var items = [];
  advies.componenten.forEach(function (c) {
    var it = c.tiers[niveau];
    if (!it || !it.naam || it.naam === "—") return;
    items.push({ naam: it.naam, spec: it.spec || "", kg: (kgVan && kgVan(c, it)) || it.kg || 0, zoek: it.zoek || "", sleutel: it.sleutel || "", groep: c.label });
  });
  return items;
}

/* Na het tonen van de drie pakketten: keuzeknoppen koppelen en de aanbevolen keuze meteen bewaren.
   opties: { kern, data, extraItems, kgVan } */
function bpKoppelPakketten(toolId, advies, opties) {
  opties = opties || {};
  var grid = document.getElementById("tier-grid");
  var vorige = bpTool(toolId);
  var niveau = (vorige && vorige.data && vorige.data._pakket && advies.tiers[vorige.data._pakket]) ? vorige.data._pakket : advies.aanbevolen;
  function bewaar(n) {
    niveau = n;
    var data = Object.assign({}, opties.data || {}, { _pakket: n });
    bpZetTool(toolId, { kern: (opties.kern || []).concat([{ label: t("Pakket", "Kit"), waarde: advies.tiers[n].naam }]),
      data: data, items: bpItemsUitAdvies(advies, n, opties.kgVan).concat(opties.extraItems || []) });
    if (!grid) return;
    grid.querySelectorAll("[data-kies-tier]").forEach(function (k) {
      var gekozen = k.getAttribute("data-kies-tier") === n;
      k.setAttribute("aria-pressed", String(gekozen));
      k.textContent = gekozen ? t("✓ In mijn bouwplan", "✓ In my build plan") : t("Kies dit pakket", "Choose this kit");
      k.closest(".tier-kaart").classList.toggle("is-gekozen", gekozen);
    });
  }
  if (grid) grid.querySelectorAll("[data-kies-tier]").forEach(function (k) {
    k.addEventListener("click", function () { bewaar(k.getAttribute("data-kies-tier")); });
  });
  bewaar(niveau);
}

/* ---------- Routebalk, poortje en volgende stap ---------- */
function bpVerwerkRoute() {
  var p = bpLees();
  document.querySelectorAll("[data-route-tool]").forEach(function (el) {
    el.classList.toggle("is-klaar", !!p.tools[el.getAttribute("data-route-tool")]);
  });
  document.querySelectorAll("[data-route-etappe]").forEach(function (el) {
    var tools = CBT_ROUTE.etappes.filter(function (e) { return e.id === el.getAttribute("data-route-etappe"); })[0].tools;
    var n = tools.filter(function (id) { return p.tools[id]; }).length;
    el.classList.toggle("is-klaar", n === tools.length);
    el.classList.toggle("is-bezig", n > 0 && n < tools.length);
    var tel = el.querySelector("[data-route-tel]");
    if (tel) tel.textContent = n + "/" + tools.length;
  });
  var aantal = bpAlleItems(p).length;
  document.querySelectorAll("[data-bouwplan-aantal]").forEach(function (el) { el.textContent = aantal; el.hidden = aantal === 0; });
  var gedaan = Object.keys(p.tools).length, totaal = bpToolVolgorde().length;
  document.querySelectorAll("[data-route-voortgang]").forEach(function (el) {
    el.textContent = gedaan === 0 ? t("Nog niets gedaan: begin bij etappe 1.", "Nothing done yet: start at stage 1.")
      : gedaan + t(" van ", " of ") + totaal + t(" stappen gedaan", " steps done");
  });
}

function bpPoortje() {
  var hier = document.body.getAttribute("data-tool");
  var vak = document.getElementById("route-poort");
  if (!hier || !vak || !CBT_ROUTE.nodig[hier]) return;
  var p = bpLees();
  if (p.tools[hier]) return; /* al eens gedaan: niet zeuren */
  var mist = CBT_ROUTE.nodig[hier].filter(function (n) { return !p.tools[n.id]; });
  try { if (sessionStorage.getItem("cbt-poort-" + hier)) return; } catch (e) { /* niets */ }
  if (!mist.length) return;
  vak.innerHTML = '<div class="route-poort kader"><p><strong>' + t("Op de route komt hier eerst: ", "On the route, this comes first: ") + "</strong>" +
    mist.map(function (n) { return '<a href="' + bpPad(n.id) + '">' + bpToolNaam(n.id) + "</a> (" + n[LANG] + ")"; }).join(t(" en ", " and ")) +
    t(". Je kunt ook gewoon doorgaan; je vult de waarden dan zelf in.", ". You can carry on anyway; you then fill in the values yourself.") + "</p>" +
    '<div class="route-poort-knoppen"><a class="btn-primary" href="' + bpPad(mist[0].id) + '">' + t("Eerst ", "First ") + bpToolNaam(mist[0].id) + "</a>" +
    '<button type="button" class="btn-secundair" data-poort-door>' + t("Toch doorgaan", "Carry on anyway") + "</button></div></div>";
  vak.querySelector("[data-poort-door]").addEventListener("click", function () {
    try { sessionStorage.setItem("cbt-poort-" + hier, "1"); } catch (e) { /* niets */ }
    vak.innerHTML = "";
  });
}

/* Klein hulpje voor tools die een waarde uit het plan willen aanbieden. */
function bpOverneemKnop(doelEl, tekst, actie) {
  if (!doelEl) return;
  var knop = document.createElement("button");
  knop.type = "button"; knop.className = "btn-overnemen";
  knop.innerHTML = '<span aria-hidden="true">↳</span> ' + tekst;
  knop.addEventListener("click", function () { actie(); knop.textContent = t("✓ Overgenomen", "✓ Copied over"); knop.disabled = true; });
  doelEl.appendChild(knop);
  return knop;
}

/* ---------- Mijn bouw-pagina ---------- */
function bpRendeerMijnBouw() {
  var vak = document.getElementById("mijn-bouw");
  if (!vak) return;
  var p = bpLees();
  var items = bpAlleItems(p);
  var html = "";

  /* 1. Route-overzicht met samenvattingen */
  html += '<section class="mb-sectie"><h2>' + t("Je route", "Your route") + '</h2><ol class="mb-etappes">';
  CBT_ROUTE.etappes.forEach(function (e, i) {
    html += '<li class="mb-etappe"><h3><span class="afrit">' + (i + 1) + "</span> " + e[LANG] + "</h3><ul>";
    e.tools.forEach(function (id) {
      var tool = p.tools[id];
      html += '<li class="mb-tool' + (tool ? " is-klaar" : "") + '"><a href="' + bpPad(id) + '">' + bpToolNaam(id) + "</a>" +
        (tool ? '<span class="mb-kern">' + tool.kern.map(function (k) { return k.label + ": <b>" + k.waarde + "</b>"; }).join(" · ") + "</span>"
              : '<span class="mb-kern mb-open">' + t("nog niet gedaan", "not done yet") + "</span>") + "</li>";
    });
    html += "</ul></li>";
  });
  html += "</ol></section>";

  /* 2. Boodschappenlijst */
  html += '<section class="mb-sectie"><h2>' + t("Boodschappenlijst", "Shopping list") + "</h2>";
  if (!items.length) {
    html += '<p class="mb-leeg">' + t("Nog leeg. Zodra je in een tool een pakket of keuze maakt, komen de onderdelen hier te staan.", "Still empty. As soon as you choose a kit or option in a tool, the parts show up here.") +
      ' <a href="' + bpPad(bpToolVolgorde()[0]) + '">' + t("Begin bij etappe 1", "Start at stage 1") + " →</a></p></section>";
    vak.innerHTML = html;
    return;
  }
  var open = 0, kg = 0;
  html += '<div class="mb-lijst">';
  var huidigeTool = null;
  items.forEach(function (it) {
    if (it.tool !== huidigeTool) {
      if (huidigeTool) html += "</ul>";
      huidigeTool = it.tool;
      html += '<h3 class="mb-groep">' + bpToolNaam(it.tool) + ' <a href="' + bpPad(it.tool) + '">' + t("wijzig", "change") + "</a></h3><ul>";
    }
    var gekocht = !!p.gekocht[it.key];
    kg += it.kg || 0;
    if (!gekocht) open++;
    var id = "mb-" + Math.abs(hashTekst(it.key));
    html += '<li class="mb-item' + (gekocht ? " is-gekocht" : "") + '"><input type="checkbox" id="' + id + '" data-gekocht="' + escAttr(it.key) + '"' + (gekocht ? " checked" : "") + ">" +
      '<label for="' + id + '"><span class="product-naam">' + it.naam + "</span>" + (it.spec ? '<span class="product-spec">' + (it.groep ? it.groep + " · " : "") + it.spec + "</span>" : "") + "</label>" +
      '<span class="mb-cijfers">' + (it.kg ? '<small>' + formatGetal(it.kg, it.kg < 10 ? 1 : 0) + " kg</small>" : "") + "</span>" +
      (it.zoek || it.sleutel ? productLink(it.zoek || it.naam, it.sleutel) : "") + "</li>";
  });
  html += "</ul></div>";
  html += '<div class="spec-rij mb-totaal">' +
    specChip(t("Onderdelen", "Parts"), formatGetal(items.length)) +
    specChip(t("Nog te kopen", "Still to buy"), formatGetal(open)) +
    specChip(t("Gewicht onderdelen", "Weight of parts"), formatGetal(kg) + " kg") + "</div>";
  html += '<p class="prijs-disclaimer">' + t("Gewichten zijn indicatief. Je vinkt af wat je al hebt; dat blijft in deze browser bewaard.", "Weights are indicative. Tick off what you already have; it stays saved in this browser.") + (toontPrijzen() ? " Een prijs zie je alleen als ik hem net bij bol heb kunnen ophalen. Reken altijd met de prijs in de winkel." : "") + "</p>";
  html += '<div class="resultaat-acties"><button type="button" class="btn-secundair" data-mb-wis>' + t("Wis mijn bouwplan", "Clear my build plan") + "</button>" +
    '<span><button type="button" class="btn-secundair" data-mb-print>' + t("Afdrukken", "Print") + '</button> <button type="button" class="btn-primary" data-mb-kopieer>' + t("Kopieer lijst", "Copy list") + '</button><span class="kopieer-status" data-mb-status role="status" hidden></span></span></div></section>';
  vak.innerHTML = html;

  vak.querySelectorAll("[data-gekocht]").forEach(function (cb) {
    cb.addEventListener("change", function () {
      var q = bpLees(); if (cb.checked) q.gekocht[cb.getAttribute("data-gekocht")] = true; else delete q.gekocht[cb.getAttribute("data-gekocht")];
      bpBewaar(q); bpRendeerMijnBouw();
      var nieuw = document.getElementById(cb.id); if (nieuw) nieuw.focus();
    });
  });
  vak.querySelector("[data-mb-wis]").addEventListener("click", function () {
    if (window.confirm(t("Alles uit je bouwplan wissen? Dit kan niet terug.", "Clear everything from your build plan? This cannot be undone."))) { bpWis(); bpRendeerMijnBouw(); }
  });
  vak.querySelector("[data-mb-print]").addEventListener("click", function () { window.print(); });
  vak.querySelector("[data-mb-kopieer]").addEventListener("click", function () {
    var r = [t("MIJN CAMPERBOUW — camperbouwtools.nl", "MY CAMPER BUILD — camperbouwtools.nl"), ""];
    var tl = null;
    items.forEach(function (it) {
      if (it.tool !== tl) { tl = it.tool; r.push("", bpToolNaam(tl).toUpperCase()); }
      r.push((p.gekocht[it.key] ? "  [x] " : "  [ ] ") + it.naam + (it.spec ? " (" + it.spec.replace(/<[^>]+>/g, "") + ")" : ""));
    });
    kopieerNaarKlembord(r.join("\n"), function (ok) {
      var s = vak.querySelector("[data-mb-status]"); s.textContent = ok ? t("Gekopieerd", "Copied") : t("Kopiëren mislukt", "Copy failed"); s.hidden = false;
    });
  });
}
function hashTekst(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return h; }
function escAttr(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }

if (typeof document !== "undefined" && typeof CBT_ROUTE !== "undefined") {
  document.addEventListener("DOMContentLoaded", function () {
    bpVerwerkRoute(); bpPoortje(); bpRendeerMijnBouw();
  });
  document.addEventListener("bouwplan", bpVerwerkRoute);
  window.addEventListener("storage", function (e) { if (e.key === BP_KEY) { bpVerwerkRoute(); bpRendeerMijnBouw(); } });
}

if (typeof module !== "undefined" && module.exports) module.exports = { bpItemsUitAdvies: bpItemsUitAdvies };
