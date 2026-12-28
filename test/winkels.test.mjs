import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PRODUCTEN } from "../src/winkels/producten.mjs";
import { leesPartners } from "../src/winkels/partners.mjs";
import { haalPrijzen, titelKlopt, vergeetToken, PRIJS_MS } from "../netlify/lib/bol-prijzen.mjs";

/* shared.js is een browserscript: laad het met een eigen taal, tijdzone en partner-ID's. */
function laad({ taal = "nl-NL", zone = "Europe/Amsterdam", lang = "nl", partners = {} } = {}) {
  const src = fs.readFileSync(new URL("../js/shared.js", import.meta.url), "utf8");
  const IntlNep = Object.create(Intl); IntlNep.DateTimeFormat = () => ({ resolvedOptions: () => ({ timeZone: zone }) });
  return new Function("navigator", "Intl", "document", "CBT_WINKEL",
    src + "\nreturn { kiesWinkel, winkelLink, productLink, WINKEL_KEUZE, prijsIsVers };")(
    { language: taal }, IntlNep, { documentElement: { lang, classList: { add() {} } }, addEventListener() {}, body: { getAttribute: () => "elektra" }, querySelectorAll: () => [] },
    { bolSiteId: "", amazon: {}, producten: PRODUCTEN, ...partners });
}

test("winkelkeuze: NL en BE naar bol, de rest naar Amazon", () => {
  const { kiesWinkel } = laad();
  const w = (taal, zone) => { const k = kiesWinkel(taal, zone); return k.winkel + " " + k.land; };
  assert.equal(w("nl-NL", "Europe/Amsterdam"), "bol NL");
  assert.equal(w("nl", "Europe/Brussels"), "bol BE");
  assert.equal(w("nl-BE", "Europe/Brussels"), "bol BE");
  assert.equal(w("fr-BE", "Europe/Brussels"), "bol BE");
  assert.equal(w("nl-NL", "Europe/Madrid"), "bol NL");       /* op reis */
  assert.equal(w("en-US", "Europe/Amsterdam"), "bol NL");    /* Engelstalige browser */
  assert.equal(w("de-DE", "Europe/Berlin").split(" ")[0], "amazon.de");
  assert.equal(w("de-AT", "Europe/Vienna").split(" ")[0], "amazon.de");
  assert.equal(w("nb-NO", "Europe/Oslo").split(" ")[0], "amazon.de");
  assert.equal(w("sv-SE", "Europe/Stockholm"), "amazon.se SE");
  assert.equal(w("en-GB", "Europe/London"), "amazon.co.uk GB");
  assert.equal(w("en-US", "America/New_York"), "amazon.com US");
});

test("links: met en zonder partner-ID", () => {
  assert.equal(laad().winkelLink("x", "mppt-100/30"), "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-100-30/9200000090864638/");
  const u = new URL(laad({ partners: { bolSiteId: "1234567" } }).winkelLink("x", "mppt-100/30"));
  assert.equal(u.origin + u.pathname, "https://partner.bol.com/click/click");
  assert.equal(u.searchParams.get("s"), "1234567"); assert.equal(u.searchParams.get("t"), "url"); assert.equal(u.searchParams.get("f"), "txl");
  assert.equal(u.searchParams.get("url"), "https://www.bol.com/nl/nl/p/victron-smartsolar-mppt-100-30/9200000090864638/");
  const de = laad({ taal: "de-DE", zone: "Europe/Berlin", lang: "en", partners: { amazon: { "amazon.de": "test-21" } } });
  assert.equal(de.winkelLink("Victron MPPT 100/30", "mppt-100/30"), "https://www.amazon.de/s?k=Victron%20MPPT%20100%2F30&tag=test-21");
});

test("prijsplek: alleen bij bol op Nederlandse pagina's", () => {
  assert.match(laad().productLink("x", "mppt-100/30"), /data-prijs-sleutel/);
  assert.doesNotMatch(laad({ lang: "en" }).productLink("x", "mppt-100/30"), /data-prijs-sleutel/);
  assert.doesNotMatch(laad({ taal: "de-DE", zone: "Europe/Berlin" }).productLink("x", "mppt-100/30"), /data-prijs-sleutel/);
});

test("partner-ID's: typefouten vallen op", () => {
  assert.deepEqual(leesPartners({}), { bolSiteId: "", amazon: {} });
  assert.deepEqual(leesPartners({ BOL_SITE_ID: "123", AMAZON_TAG_DE: "bus-21" }), { bolSiteId: "123", amazon: { "amazon.de": "bus-21" } });
  assert.throws(() => leesPartners({ BOL_SITE_ID: "abc" })); assert.throws(() => leesPartners({ AMAZON_TAG_DE: "bus" }));
});

test("catalogus: controlewoorden passen bij het bedoelde product", () => {
  for (const [k, p] of Object.entries(PRODUCTEN)) {
    if (k === "fiamma-rolltank-23") continue; /* de maat staat niet in de URL, alleen in de titel */
    assert.ok(titelKlopt(p, p.slug), k + " past niet bij " + p.slug);
    assert.ok(!("prijs" in p), k + " heeft een vaste prijs");
  }
  assert.ok(titelKlopt(PRODUCTEN["mppt-100/30"], "Victron SmartSolar MPPT 100/30"));
  assert.ok(!titelKlopt(PRODUCTEN["mppt-100/30"], "Victron BlueSolar MPPT 100/30"));
  assert.ok(titelKlopt(PRODUCTEN["orion-30"], "Victron Orion-Tr Smart 12/12-30A niet-geïsoleerd"));
});

test("geen vaste bedragen meer in de tools en pagina's", () => {
  for (const map of ["../js/", "../src/pages/"]) for (const f of fs.readdirSync(new URL(map, import.meta.url))) {
    const s = fs.readFileSync(new URL(map + f, import.meta.url), "utf8");
    assert.doesNotMatch(s, /prijs:\s*\d|€(&nbsp;|\s)*\d/, f);
  }
});

/* ---------- bol nagebootst volgens de OpenAPI-specificatie ---------- */
function nepStore() { const m = new Map(); return { get: async (k) => m.get(k) ?? null, setJSON: async (k, v) => { m.set(k, structuredClone(v)); } }; }
const antw = (d, status = 200) => ({ ok: status < 400, status, json: async () => d });
function nepBol({ titel = "Victron SmartSolar MPPT 100/30", id = "9200000090864638", aanbod = { condition: "NEW", isPreOrder: false, price: 131.5 }, fout } = {}) {
  const log = [];
  const f = async (url) => {
    log.push(url);
    if (url.includes("login.bol.com")) return fout === "login" ? antw({}, 401) : antw({ access_token: "T", expires_in: 299 });
    if (url.includes("to-ean")) return antw({ ean: "8719076042860" });
    if (url.includes("/offers/best")) return fout ? antw({}, fout) : aanbod ? antw(aanbod) : antw({}, 404);
    return antw({ ean: "8719076042860", bolProductId: id, title: titel });
  };
  return { f, log };
}
const vraag = (bol, extra = {}) => haalPrijzen(["mppt-100/30", "bestaat-niet"], { store: nepStore(), land: "NL", clientId: "a", clientSecret: "b", fetch: bol.f, ...extra });
beforeEach(vergeetToken);

test("prijs: actueel, en na 10 minuten opnieuw opgehaald", async () => {
  let nu = 1e12; const store = nepStore(), bol = nepBol(), o = { store, nu: () => nu };
  const a = await vraag(bol, o);
  assert.deepEqual(a.prijzen, { "mppt-100/30": { status: "ok", titel: "Victron SmartSolar MPPT 100/30", prijs: 131.5, tijd: nu } });
  const n = bol.log.length; await vraag(bol, o); assert.equal(bol.log.length, n);
  nu += PRIJS_MS; const nieuw = nepBol({ aanbod: { condition: "NEW", isPreOrder: false, price: 140 } });
  assert.equal((await vraag(nieuw, o)).prijzen["mppt-100/30"].prijs, 140);
});

test("prijs: liever geen dan een foute", async () => {
  const status = async (x) => { vergeetToken(); const p = (await vraag(nepBol(x))).prijzen["mppt-100/30"]; if (p.status !== "ok") assert.equal(p.prijs, undefined); return p.status; };
  assert.equal(await status({ aanbod: null }), "niet-te-koop");
  assert.equal(await status({ aanbod: { condition: "GOOD", isPreOrder: false, price: 80 } }), "niet-te-koop");
  assert.equal(await status({ titel: "Victron SmartSolar MPPT 75/15" }), "klopt-niet");
  assert.equal(await status({ id: "1" }), "klopt-niet");
  for (const fout of ["login", 429, 500]) assert.equal(await status({ fout }), "onbekend");
  assert.deepEqual(await vraag(nepBol(), { clientId: "" }), { actief: false, prijzen: {} });
});

test("verlopen prijs geldt niet meer in de browser", () => {
  const { prijsIsVers } = laad();
  assert.ok(prijsIsVers({ tijd: 1000 }, 1000 + 599999)); assert.ok(!prijsIsVers({ tijd: 1000 }, 1000 + 600000));
});
