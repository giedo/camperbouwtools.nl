/* ============================================================
   Actuele prijzen van bol, met productcontrole.
   Bron: bol Marketing Catalog API (https://api.bol.com/marketing/docs/).
   ------------------------------------------------------------
   Regel: liever geen prijs dan een foute prijs. Status per product:
     ok             titel klopt, nieuw, te koop; prijs erbij
     niet-te-koop   bol heeft nu geen (nieuw) aanbod
     klopt-niet     bol geeft een ander product terug dan wij bedoelen
     onbekend       bol niet bereikbaar of limiet bereikt
   Voorwaarden: prijzen moeten overeenkomen met bol (art. 3.6 / API 3.7),
   dus een prijs wordt hooguit PRIJS_MS hergebruikt. Dat houdt ons ook onder
   bols maximum van 1200 aanvragen per uur.
   ============================================================ */
import { PRODUCTEN } from "../../src/winkels/producten.mjs";

const API = "https://api.bol.com/marketing/catalog/v1/products/";
const TOKEN_URL = "https://login.bol.com/token?grant_type=client_credentials";
export const PRIJS_MS = 10 * 60 * 1000;
const PRODUCT_MS = 24 * 60 * 60 * 1000;
const TUSSEN_MS = 110; /* bol staat 10 aanvragen per seconde per endpoint toe */

export const plat = (s) => String(s ?? "").normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
export function titelKlopt(product, titel) {
  const p = plat(titel);
  return !!p && product.eis.every((w) => p.includes(w)) && !(product.niet || []).some((w) => p.includes(w));
}

let token = null; /* { waarde, tot } — hergebruiken, bol blokkeert wie er steeds een nieuwe vraagt */
export function vergeetToken() { token = null; }
async function haalToken(o) {
  if (token && token.tot > o.nu()) return token.waarde;
  const r = await o.fetch(TOKEN_URL, { method: "POST", headers: {
    authorization: "Basic " + Buffer.from(o.clientId + ":" + o.clientSecret).toString("base64"), accept: "application/json", "content-length": "0" }, signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error("bol-login " + r.status);
  const d = await r.json();
  token = { waarde: d.access_token, tot: o.nu() + (d.expires_in - 30) * 1000 };
  return token.waarde;
}

/* Geeft de JSON, of null bij 404. Al het andere is een fout, dus "onbekend". */
async function vraag(o, pad) {
  const r = await o.fetch(API + pad, { headers: { authorization: "Bearer " + o.token, accept: "application/json", "accept-language": "nl" }, signal: AbortSignal.timeout(5000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("bol " + r.status);
  return r.json();
}

/* Naam en EAN veranderen zelden: een dag bewaren. */
async function haalProduct(o, sleutel) {
  const p = PRODUCTEN[sleutel], key = `product/${o.land}/${p.id}`;
  const oud = await o.store.get(key, { type: "json" });
  if (oud && o.nu() - oud.tijd < PRODUCT_MS) return oud;
  const ean = (await vraag(o, `${p.id}/to-ean`))?.ean;
  const d = ean ? await vraag(o, `${ean}?country-code=${o.land}`) : null;
  const uit = { tijd: o.nu(), ean: ean || null, titel: d?.title || null, id: d ? String(d.bolProductId) : null };
  await o.store.setJSON(key, uit);
  return uit;
}

async function haalAanbod(o, sleutel) {
  const p = PRODUCTEN[sleutel], tijd = o.nu();
  const product = await haalProduct(o, sleutel);
  if (!product.ean || !product.titel) return { status: "niet-te-koop", tijd };
  if (product.id !== p.id || !titelKlopt(p, product.titel)) return { status: "klopt-niet", titel: product.titel, tijd };
  const a = await vraag(o, `${product.ean}/offers/best?country-code=${o.land}`);
  if (!a || a.condition !== "NEW" || a.isPreOrder || !(a.price > 0)) return { status: "niet-te-koop", titel: product.titel, tijd };
  return { status: "ok", titel: product.titel, prijs: a.price, tijd };
}

const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

/* opties: { store, land: "NL"|"BE", clientId, clientSecret, fetch?, nu? } */
export async function haalPrijzen(sleutels, opties) {
  const o = { fetch: globalThis.fetch, nu: Date.now, ...opties };
  if (!o.clientId || !o.clientSecret) return { actief: false, prijzen: {} };
  const prijzen = {}, nodig = [];
  await Promise.all([...new Set(sleutels)].filter((s) => Object.hasOwn(PRODUCTEN, s)).map(async (s) => {
    const oud = await o.store.get(`aanbod/${o.land}/${PRODUCTEN[s].id}`, { type: "json" });
    if (oud && o.nu() - oud.tijd < PRIJS_MS) prijzen[s] = oud; else nodig.push(s);
  }));
  if (nodig.length) {
    try { o.token = await haalToken(o); }
    catch (e) { console.error(e.message); nodig.forEach((s) => { prijzen[s] = { status: "onbekend" }; }); return { actief: true, prijzen }; }
    let stop = false;
    await Promise.all(nodig.map(async (s, i) => {
      await wacht(i * TUSSEN_MS);
      if (stop) { prijzen[s] = { status: "onbekend" }; return; }
      try {
        prijzen[s] = await haalAanbod(o, s);
        await o.store.setJSON(`aanbod/${o.land}/${PRODUCTEN[s].id}`, prijzen[s]);
      } catch (e) {
        if (/ (401|403|429)$/.test(e.message)) stop = true; /* niet doorhameren */
        if (/ 401$/.test(e.message)) token = null;
        console.error(s, e.message);
        prijzen[s] = { status: "onbekend" };
      }
    }));
  }
  return { actief: true, prijzen };
}

export function bolInstellingen() {
  const lees = (n) => globalThis.Netlify?.env?.get(n) || process.env[n] || "";
  return { clientId: lees("BOL_CLIENT_ID"), clientSecret: lees("BOL_CLIENT_SECRET") };
}
