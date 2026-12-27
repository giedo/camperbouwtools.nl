/* ============================================================
   camperbouwtools.nl — statische build (NL + EN)
   ------------------------------------------------------------
   Bron:   src/layout.html + src/pages/*.html
   Uitvoer: dist/  (dit is wat Netlify publiceert)

   Tweetalige tekst schrijf je naast elkaar in de templates:
       {{ Nederlandse tekst || English text }}
   Interne links:   {{link:elektra}}   → /elektra/ of /en/electrics/
   Paginavariabelen: {{=title}} {{=description}} {{=lang}} …
   FAQ-blok:        {{faq}}  (zichtbare accordion + JSON-LD uit één bron)

   Gebruik:  node build.mjs
   ============================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PRODUCTEN } from "./src/winkels/producten.mjs";
import { leesPartners } from "./src/winkels/partners.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, "dist");
const SITE = "https://camperbouwtools.nl";
const LANGS = ["nl", "en"];
const STATIC = ["css", "js", "assets", "favicon.svg"];
const BUILD_DATE = new Date().toISOString().slice(0, 10);
const ROUTE = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "route.json"), "utf8"));
const ROUTE_VOLGORDE = ROUTE.etappes.flatMap((e) => e.tools);

/* ---------- winkels: partner-ID's en de eerlijke tekst die daarbij hoort ---------- */
const PARTNERS = leesPartners(process.env);
const HEEFT_BOL = !!PARTNERS.bolSiteId, HEEFT_AMAZON = Object.keys(PARTNERS.amazon).length > 0;
/* Pas "affiliate-links" zeggen als ze het zijn; bol (art. 3.8 v) en Amazon (art. 5) eisen dat het er dan ook staat. */
const COMMISSIE = {
  nl: " Koop je via zo'n link, dan krijg ik mogelijk een kleine commissie van de winkel. Jij betaalt niets extra en het heeft geen invloed op de berekening.",
  en: " If you buy through one, the shop may pay me a small commission. You pay nothing extra and it has no influence on the calculation.",
};
const WINKELNOOT = HEEFT_BOL && HEEFT_AMAZON
  ? `{{Productlinks naar bol (Nederland en België) en Amazon (andere landen) zijn affiliate-links.${COMMISSIE.nl}||Product links to bol (the Netherlands and Belgium) and Amazon (other countries) are affiliate links.${COMMISSIE.en}}}`
  : HEEFT_BOL || HEEFT_AMAZON
    ? `{{Productlinks gaan naar bol (Nederland en België) of Amazon (andere landen). De links naar ${HEEFT_BOL ? "bol" : "Amazon"} zijn affiliate-links.${COMMISSIE.nl}||Product links go to bol (the Netherlands and Belgium) or Amazon (other countries). The links to ${HEEFT_BOL ? "bol" : "Amazon"} are affiliate links.${COMMISSIE.en}}}`
    : "{{Productlinks gaan naar bol (Nederland en België) of Amazon (andere landen). Ik krijg daar nu geen commissie voor.||Product links go to bol (the Netherlands and Belgium) or Amazon (other countries). I don't earn a commission on them at the moment.}}";
const NOTEN = {
  winkelnoot: WINKELNOOT,
  productnoot: "{{Maten en gewichten zijn indicatief. De actuele prijs zie je in de winkel.||Sizes and weights are indicative. You see the current price in the shop.}} " + WINKELNOOT,
  amazonnoot: HEEFT_AMAZON ? "<p>{{Als Amazon-partner verdien ik aan kwalificerende aankopen.||As an Amazon Associate I earn from qualifying purchases.}}</p>" : "",
};

/* ---------- helpers ---------- */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const stripTags = (s) => String(s).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

function bilingual(html, lang) {
  // {{ nl || en }} — niet-gretig, zodat meerdere blokken per regel kunnen.
  return html.replace(/\{\{(?!=|link:|nav:|faq\}\}|kaart|opties:|routebalk|volgende|etappes)([\s\S]*?)\|\|([\s\S]*?)\}\}/g, (_, nl, en) =>
    (lang === "nl" ? nl : en).trim()
  );
}

function readPages() {
  const dir = path.join(ROOT, "src", "pages");
  return fs.readdirSync(dir).filter((f) => f.endsWith(".html")).map((f) => {
    const raw = fs.readFileSync(path.join(dir, f), "utf8");
    const m = raw.match(/^<!--meta\s*([\s\S]*?)-->\s*/);
    if (!m) throw new Error(`${f}: meta-blok ontbreekt`);
    return { file: f, meta: JSON.parse(m[1]), body: raw.slice(m[0].length) };
  });
}

/* ---------- FAQ: zichtbaar én als structured data ---------- */
function faqHtml(faq, lang) {
  return faq.map((item, i) =>
    `<details class="faq-item" name="faq"${i === 0 ? " open" : ""}>` +
    `<summary>${item.q[lang]}<span class="faq-plus" aria-hidden="true"></span></summary>` +
    `<div class="faq-antwoord"><p>${item.a[lang]}</p></div></details>`
  ).join("\n");
}

function faqJsonLd(faq, lang) {
  return {
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: stripTags(item.q[lang]),
      acceptedAnswer: { "@type": "Answer", text: stripTags(item.a[lang]) },
    })),
  };
}

/* ---------- JSON-LD per paginatype ---------- */
function jsonLd(page, lang, routes) {
  const m = page.meta, L = m[lang];
  const url = SITE + L.path;
  const graph = [];
  const org = { "@type": "Organization", "@id": SITE + "/#org", name: "Camperbouwtools.nl", url: SITE + "/", logo: SITE + "/assets/logo/logo-512.png" };

  if (m.type === "home") {
    graph.push(org, {
      "@type": "WebSite", "@id": SITE + "/#website", url: SITE + routes.home[lang], name: "Camperbouwtools.nl",
      inLanguage: lang, publisher: { "@id": SITE + "/#org" },
      description: L.description,
    });
  }
  if (m.type === "tool") {
    graph.push({
      "@type": "WebApplication", name: L.h1 || L.title, url, inLanguage: lang,
      applicationCategory: "UtilitiesApplication", operatingSystem: "Any (web browser)",
      isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      description: L.description, publisher: { "@id": SITE + "/#org" },
      dateModified: BUILD_DATE,
    });
  }
  if (m.type !== "home") {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Camperbouwtools", item: SITE + routes.home[lang] },
        { "@type": "ListItem", position: 2, name: L.h1 || L.title, item: url },
      ],
    });
  }
  if (m.faq) graph.push(faqJsonLd(m.faq, lang));
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>`;
}


/* ---------- kaart van Europa (ETRS89-LAEA, gelijk aan scripts/kaart/projecteer.py) ---------- */
const KAART = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "kaart", "europa.json"), "utf8"));
const ZON = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "kaart", "zonuren.json"), "utf8"));
function laea(lon, lat) {
  const R = 6371, L0 = (10 * Math.PI) / 180, P0 = (52 * Math.PI) / 180, S = 1000 / 5200;
  const l = (lon * Math.PI) / 180, p = (lat * Math.PI) / 180;
  const k = Math.sqrt(2 / (1 + Math.sin(P0) * Math.sin(p) + Math.cos(P0) * Math.cos(p) * Math.cos(l - L0)));
  const x = R * k * Math.cos(p) * Math.sin(l - L0);
  const y = R * k * (Math.cos(P0) * Math.sin(p) - Math.sin(P0) * Math.cos(p) * Math.cos(l - L0));
  return [Math.round((x + 2650) * S * 10) / 10, Math.round((2450 - y) * S * 10) / 10];
}
function zonKlasse(iso) {
  const z = ZON.landen[iso];
  if (!z) return "z0";
  return z.zomer < 4.6 ? "z1" : z.zomer < 4.95 ? "z2" : z.zomer < 5.8 ? "z3" : "z4";
}
const ZEEEN = [["Atlantische Oceaan", "Atlantic Ocean", -17, 47], ["Middellandse Zee", "Mediterranean Sea", 6, 38.6], ["Noordzee", "North Sea", 3.5, 55.3], ["Oostzee", "Baltic Sea", 19.5, 56.6], ["Noorse Zee", "Norwegian Sea", 2, 66.5]];
const WEGEN = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "kaart", "wegen.json"), "utf8"));
/* Alle knooppunten (bestemmingen + kruispunten) als xy in kaarteenheden. */
const KNOPEN = Object.fromEntries([
  ...Object.entries(WEGEN.knopen).map(([id, [lo, la]]) => [id, { xy: laea(lo, la), lon: lo, lat: la }]),
  ...ZON.bestemmingen.map((b) => [b.id, { xy: laea(b.lon, b.lat), lon: b.lon, lat: b.lat }]),
]);
for (const [a, b] of WEGEN.wegen) if (!KNOPEN[a] || !KNOPEN[b]) throw new Error(`wegen.json: onbekend knooppunt ${a} of ${b}`);
function kmTussen(a, b) {
  const r = Math.PI / 180, A = KNOPEN[a], B = KNOPEN[b];
  const h = Math.sin(((B.lat - A.lat) * r) / 2) ** 2 + Math.cos(A.lat * r) * Math.cos(B.lat * r) * Math.sin(((B.lon - A.lon) * r) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 1.12); /* × 1,12: de stukken volgen al de hoofdwegen */
}
/* Hoofdkaart: uitsnede van 69,5°N (Lofoten) tot Noord-Afrika; 'slice' vult elk scherm zonder lege randen. */
const KAART_VIEW = "-330 70 1400 790";
function kaartSvg(lang, { klein = false } = {}) {
  const land = KAART.landen.map((l) => `<path d="${l.d}" class="${zonKlasse(l.iso)}"/>`).join("");
  if (klein) return `<svg class="kaart-klein" viewBox="${KAART.viewBox}" aria-hidden="true" focusable="false"><g class="land">${land}</g></svg>`;
  const zee = ZEEEN.map(([nl, en, lo, la]) => { const [x, y] = laea(lo, la); return `<text class="zeenaam" x="${x}" y="${y}">${lang === "nl" ? nl : en}</text>`; }).join("");
  const net = WEGEN.wegen.map(([a, b, type]) => {
    const [x1, y1] = KNOPEN[a].xy, [x2, y2] = KNOPEN[b].xy;
    return `<line class="net-${type || "weg"}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  }).join("");
  const punten = ZON.bestemmingen.map((b) => {
    const [x, y] = KNOPEN[b.id].xy, naam = lang === "nl" ? b.nl : b.en;
    /* Naam rechts van het vierkantje, tenzij daar een buur of de route staat. Algarve onder: links staat
       het zonschild, rechts Andalusië. */
    const plek = { brussel: "links", porto: "links", lofoten: "links", edinburgh: "links", zurich: "links", alpen: "links", algarve: "onder" }[b.id];
    const tekst = plek === "links" ? `x="${x - 9}" y="${y + 4}" text-anchor="end"`
      : plek === "onder" ? `x="${x - 5}" y="${y + 20}"`
      : `x="${x + 9}" y="${y + 4}"`;
    return `<g class="bestemming" data-id="${b.id}" tabindex="0" role="button" aria-label="${naam}"><rect x="${x - 4}" y="${y - 4}" width="8" height="8"/><text ${tekst}>${naam}</text></g>`;
  }).join("");
  return `<svg class="kaart" id="kaart" viewBox="${KAART_VIEW}" preserveAspectRatio="xMidYMid slice" role="group" aria-label="${lang === "nl" ? "Kaart van Europa, landen getint naar zonuren; kies een bestemming" : "Map of Europe tinted by sun hours; pick a destination"}">` +
    `<rect x="-2000" y="-2000" width="5000" height="5000" class="zeevlak"/><g class="land">${land}</g>${zee}<g class="wegennet" aria-hidden="true">${net}</g>` +
    `<g id="route"><path class="route-mantel" d=""/><path class="route-weg" d=""/><path class="route-streep" d=""/><path class="route-veer" d=""/></g><g id="route-knopen" aria-hidden="true"></g>${punten}` +
    `<g class="kaart-schild" id="schild-start"><rect width="76" height="34"/><text x="38" y="24"></text></g><g class="kaart-schild" id="schild-doel"><rect width="76" height="34"/><text x="38" y="24"></text></g></svg>`;
}
function kaartData(lang) {
  return JSON.stringify({
    bestemmingen: ZON.bestemmingen.map((b) => ({ id: b.id, naam: lang === "nl" ? b.nl : b.en, lat: b.lat, lon: b.lon, xy: KNOPEN[b.id].xy, zomer: b.zomer, winter: b.winter })),
    knopen: Object.fromEntries(Object.entries(KNOPEN).map(([id, k]) => [id, k.xy])),
    wegen: WEGEN.wegen.map(([a, b, type]) => [a, b, type || "weg", kmTussen(a, b)]),
  });
}
function bestemmingOpties(lang, gekozen) {
  return ZON.bestemmingen.map((b) => `<option value="${b.id}"${b.id === gekozen ? " selected" : ""}>${lang === "nl" ? b.nl : b.en}</option>`).join("");
}

/* ---------- bouwroute: routebalk bovenaan elke tool, volgende stap onderaan ---------- */
const PIJL = '<svg class="pijl" aria-hidden="true" focusable="false"><use href="#pijl"/></svg>';
function routebalk(lang, routes, hier) {
  const etappes = ROUTE.etappes.map((e, i) => {
    const actief = e.tools.includes(hier);
    const tools = e.tools.map((id) =>
      `<li data-route-tool="${id}"><a href="${routes[id][lang]}"${id === hier ? ' aria-current="page"' : ""}>${ROUTE.tools[id][lang]}</a></li>`).join("");
    return `<li class="rb-etappe${actief ? " is-hier" : ""}" data-route-etappe="${e.id}"><span class="rb-nr" aria-hidden="true">${i + 1}</span>` +
      `<span class="rb-naam">${e[lang]} <span class="rb-tel" data-route-tel></span></span><ol class="rb-tools">${tools}</ol></li>`;
  }).join("");
  return `<nav class="routebalk wrap" aria-label="${lang === "nl" ? "Bouwroute" : "Build route"}"><ol class="rb-etappes">${etappes}</ol>` +
    `<p class="rb-voet"><span data-route-voortgang></span> <a href="${routes["mijn-bouw"][lang]}">${lang === "nl" ? "Mijn bouw" : "My build"} ${PIJL}</a></p></nav><div class="wrap" id="route-poort"></div>`;
}
function volgendeStap(lang, routes, hier) {
  const i = ROUTE_VOLGORDE.indexOf(hier);
  if (i < 0) return "";
  const volgende = ROUTE_VOLGORDE[i + 1];
  const etappe = ROUTE.etappes.find((e) => e.tools.includes(volgende || ""));
  const doel = volgende ? routes[volgende][lang] : routes["mijn-bouw"][lang];
  const naam = volgende ? ROUTE.tools[volgende][lang] : (lang === "nl" ? "Mijn bouw" : "My build");
  const uitleg = volgende ? (etappe.tools[0] === volgende ? etappe.uitleg[lang] : "")
    : (lang === "nl" ? "Je hebt de hele route gehad. Je keuzes en je boodschappenlijst staan bij elkaar." : "You have done the whole route. Your choices and shopping list are in one place.");
  return `<section class="volgende-stap wrap" aria-labelledby="vs-kop"><div class="vs-kaart"><p class="vs-label">${lang === "nl" ? "Volgende op je route" : "Next on your route"}</p>` +
    `<h2 id="vs-kop"><a href="${doel}">${naam} ${PIJL}</a></h2>${uitleg ? `<p>${uitleg}</p>` : ""}` +
    `<p class="vs-mijnbouw">${lang === "nl" ? "Je keuzes gaan automatisch mee naar" : "Your choices go automatically to"} <a href="${routes["mijn-bouw"][lang]}">${lang === "nl" ? "Mijn bouw" : "My build"}</a>.</p></div></section>`;
}
function routeData(lang, routes) {
  return "/* GEGENEREERD uit src/route.json */\nvar CBT_ROUTE = " + JSON.stringify({
    etappes: ROUTE.etappes.map((e) => ({ id: e.id, nl: e.nl, en: e.en, tools: e.tools })),
    tools: ROUTE.tools, nodig: ROUTE.nodig,
    paden: Object.fromEntries(Object.entries(routes).map(([id, r]) => [id, r[lang]])),
  }) + ";\n";
}
function etappesHome(lang, routes) {
  return ROUTE.etappes.map((e, i) =>
    `<li class="etappe opkomst" style="--d:${i}"><span class="afrit" aria-hidden="true">${i + 1}</span><h3>${e[lang]}</h3><p>${e.uitleg[lang]}</p>` +
    `<ul class="etappe-tools">${e.tools.map((id) => `<li data-route-tool="${id}"><a href="${routes[id][lang]}">${ROUTE.tools[id][lang]} ${PIJL}</a></li>`).join("")}</ul></li>`).join("\n");
}

/* ---------- reviews: goedgekeurde ervaringen, geladen via /api/reviews ---------- */
function reviewsBlok(lang) {
  return `<section class="reviews wrap" aria-labelledby="rv-kop" data-reviews hidden><div class="grid12"><div class="kop"><h2 id="rv-kop">${lang === "nl" ? "Wat bouwers zeggen" : "What builders say"}</h2>` +
    `<p class="rv-noot">${lang === "nl" ? "Ervaringen van bezoekers. Ik lees ze voordat ze hier verschijnen." : "Visitors' experiences. I read them before they appear here."}</p></div><ul class="rv-lijst" data-reviews-lijst></ul></div></section>`;
}

/* ---------- render ---------- */
function render(layout, page, lang, routes) {
  const m = page.meta, L = m[lang];
  const other = lang === "nl" ? "en" : "nl";
  const vars = {
    lang,
    title: esc(L.title),
    description: esc(L.description),
    canonical: SITE + L.path,
    url_nl: SITE + m.nl.path,
    url_en: SITE + m.en.path,
    alt_path: m[other].path,
    alt_lang: other,
    og_image: SITE + (m.ogImage || "/assets/img/og-camperbouwtools.jpg"),
    og_locale: lang === "nl" ? "nl_NL" : "en_GB",
    page_id: m.id,
    body_class: m.type === "home" ? "is-home" : "is-" + m.type,
    jsonld: jsonLd(page, lang, routes),
    scripts: (m.scripts || []).map((s) => `<script src="${s}" defer></script>`).join("\n  "),
    feedback: m.type === "tool" ? fs.readFileSync(path.join(ROOT, "src", "feedback.html"), "utf8") : "",
    data_tool: m.type === "tool" ? m.id : "",
    robots: m.noindex ? '<meta name="robots" content="noindex">' : "",
    routebalk: m.type === "tool" ? routebalk(lang, routes, m.id) : "",
    volgende: m.type === "tool" ? volgendeStap(lang, routes, m.id) : "",
  };

  let html = layout.replace("{{content}}", page.body);
  html = html.replace("{{feedback}}", vars.feedback);
  html = html.replace("{{reviews}}", m.type === "tool" ? reviewsBlok(lang) : "");
  html = html.replace("{{routebalk}}", vars.routebalk).replace("{{volgende}}", vars.volgende);
  html = html.replace("{{etappes}}", () => etappesHome(lang, routes));
  html = html.replace(/\{\{faq\}\}/g, m.faq ? faqHtml(m.faq, lang) : "");
  html = html.replace("{{kaart}}", () => kaartSvg(lang));
  html = html.replace(/\{\{kaart-klein\}\}/g, () => kaartSvg(lang, { klein: true }));
  html = html.replace("{{kaartdata}}", () => kaartData(lang));
  html = html.replace(/\{\{opties:([\w-]+)\}\}/g, (_, gekozen) => bestemmingOpties(lang, gekozen));
  html = html.replace(/\{\{=(\w+)\}\}/g, (_, k) => {
    if (!(k in vars)) throw new Error(`${page.file}: onbekende variabele ${k}`);
    return vars[k];
  });
  html = html.replace(/\{\{link:([\w-]+)\}\}/g, (_, id) => {
    if (!routes[id]) throw new Error(`${page.file}: onbekende link ${id}`);
    return routes[id][lang];
  });
  html = html.replace(/\{\{nav:([\w-]+)\}\}/g, (_, id) => (id === m.id || (id === "route" && m.type === "tool") ? ' aria-current="page"' : ""));
  html = html.replace(/\{\{(winkelnoot|productnoot|amazonnoot)\}\}/g, (_, k) => NOTEN[k]);
  html = bilingual(html, lang);

  const rest = html.match(/\{\{[\s\S]{0,40}/);
  if (rest) throw new Error(`${page.file} (${lang}): onverwerkte tag: ${rest[0]}`);
  return "<!-- GEGENEREERD door build.mjs — bewerk src/, niet dit bestand -->\n" + html;
}

/* ---------- sitemap, robots, llms ---------- */
function sitemap(pages) {
  const urls = pages.filter((p) => !p.meta.noindex).flatMap((p) => LANGS.map((lang) =>
    `  <url>\n    <loc>${SITE + p.meta[lang].path}</loc>\n    <lastmod>${BUILD_DATE}</lastmod>\n` +
    LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${SITE + p.meta[l].path}"/>`).join("\n") +
    `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE + p.meta.nl.path}"/>\n  </url>`
  ));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}

function copy(src, dst) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const f of fs.readdirSync(src)) copy(path.join(src, f), path.join(dst, f));
  } else fs.copyFileSync(src, dst);
}

/* ---------- main ---------- */
const layout = fs.readFileSync(path.join(ROOT, "src", "layout.html"), "utf8");
const pages = readPages();
const routes = Object.fromEntries(pages.map((p) => [p.meta.id, { nl: p.meta.nl.path, en: p.meta.en.path }]));

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

let n = 0;
for (const page of pages) {
  for (const lang of LANGS) {
    const out = path.join(DIST, page.meta[lang].path, "index.html");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, render(layout, page, lang, routes));
    n++;
  }
}
for (const s of STATIC) copy(path.join(ROOT, s), path.join(DIST, s));
for (const lang of LANGS) fs.writeFileSync(path.join(DIST, "js", `route-data.${lang}.js`), routeData(lang, routes));
for (const f of fs.readdirSync(path.join(ROOT, "src", "root"))) copy(path.join(ROOT, "src", "root", f), path.join(DIST, f));
fs.writeFileSync(path.join(DIST, "sitemap.xml"), sitemap(pages));
fs.writeFileSync(path.join(DIST, "js", "zonuren-data.js"),
  "/* GEGENEREERD uit assets/kaart/zonuren.json (PVGIS-SARAH3, 2015-2020) */\nvar ZONUREN = " +
  JSON.stringify(ZON.bestemmingen.map(({ id, nl, en, lat, zomer, winter, maand }) => ({ id, nl, en, lat, zomer, winter, maand }))) + ";\n");

fs.writeFileSync(path.join(DIST, "js", "winkel-data.js"),
  "/* GEGENEREERD uit src/winkels/ en de Netlify-instellingen */\nvar CBT_WINKEL = " +
  JSON.stringify({ ...PARTNERS, producten: Object.fromEntries(Object.entries(PRODUCTEN).map(([k, { id, slug }]) => [k, { id, slug }])) }) + ";\n");

for (const [naam, aan] of [["bol", HEEFT_BOL], ["Amazon", HEEFT_AMAZON]]) if (!aan) console.log(`let op: geen partner-ID voor ${naam}, links zijn gewone links`);
console.log(`build ok — ${n} pagina's (${pages.length} × ${LANGS.length} talen) → dist/`);
