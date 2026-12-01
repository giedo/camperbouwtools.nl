/* ============================================================
   Feedback en reviews — de logica, los van Netlify zodat hij te testen is.
   Opslag (Netlify Blobs, store "reviews"), één blob per bericht:
     wacht/<id>       review die op goedkeuring wacht
     goed/<id>        goedgekeurde review (zichtbaar op de site)
     stem/<tool>/<id> anonieme "nuttig ja/nee"-stem
   ============================================================ */
export const TOOLS = ["gewicht", "fietsendrager", "isolatie", "standkachel", "koelkast", "koken", "elektra", "kabels", "gas", "water", "dakindeling", "aslast"];
const MAX_TEKST = 1000, MAX_NAAM = 40;

const schoon = (s, max) => String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
export const nieuwId = () => new Date().toISOString().replace(/[-:.TZ]/g, "") + "-" + Math.random().toString(36).slice(2, 8);

/* Leest JSON of een gewoon formulier (werkt ook zonder JavaScript). */
export async function leesBody(req) {
  const type = req.headers.get("content-type") || "";
  if (type.includes("application/json")) return await req.json();
  const tekst = await req.text();
  return Object.fromEntries(new URLSearchParams(tekst));
}

/* Verwerkt één inzending. Geeft { ok, opgeslagen: [...] } of { fout }. */
export async function verwerkFeedback(store, body, nu = new Date()) {
  if (body["bot-field"]) return { ok: true, opgeslagen: [] };            /* honeypot: stil negeren */
  const tool = schoon(body.tool, 30);
  if (!TOOLS.includes(tool)) return { fout: "onbekende tool" };
  const taal = body.taal === "en" ? "en" : "nl";
  const nuttig = body.nuttig === "ja" ? "ja" : body.nuttig === "nee" ? "nee" : "";
  const tekst = schoon(body.opmerking, MAX_TEKST);
  const naam = schoon(body.naam, MAX_NAAM);
  const toestemming = body.toestemming === "ja" || body.toestemming === "on" || body.toestemming === true;
  const datum = nu.toISOString().slice(0, 10);
  const opgeslagen = [];
  if (nuttig && body.alleenStem !== "nee") {
    const id = nieuwId();
    await store.setJSON(`stem/${tool}/${id}`, { tool, taal, nuttig, datum });
    opgeslagen.push("stem");
  }
  if (tekst) {
    const id = nieuwId();
    await store.setJSON(`wacht/${id}`, { id, tool, taal, nuttig, tekst, naam, openbaar: toestemming, datum });
    opgeslagen.push("wacht");
  }
  return { ok: true, opgeslagen };
}

async function alle(store, prefix) {
  const { blobs } = await store.list({ prefix });
  const items = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })));
  return items.filter(Boolean);
}

/* Openbaar: goedgekeurde reviews met toestemming, nieuwste eerst. */
export async function openbareReviews(store, tool) {
  const goed = await alle(store, "goed/");
  return goed.filter((r) => r.openbaar && (!tool || r.tool === tool))
    .sort((a, b) => (b.datum + b.id).localeCompare(a.datum + a.id))
    .slice(0, 20)
    .map(({ tekst, naam, nuttig, tool, taal, datum }) => ({ tekst, naam, nuttig, tool, taal, datum }));
}

/* Beheer: alles zien, goedkeuren, intrekken, verwijderen. */
export async function beheerOverzicht(store) {
  const [wacht, goed, stemmen] = await Promise.all([alle(store, "wacht/"), alle(store, "goed/"), alle(store, "stem/")]);
  const telling = {};
  for (const s of stemmen) { telling[s.tool] ??= { ja: 0, nee: 0 }; telling[s.tool][s.nuttig] = (telling[s.tool][s.nuttig] || 0) + 1; }
  const sorteer = (l) => l.sort((a, b) => b.id.localeCompare(a.id));
  return { wacht: sorteer(wacht), goed: sorteer(goed), telling };
}
export async function beheerActie(store, actie, id) {
  if (!/^[\w-]{6,40}$/.test(String(id))) return { fout: "ongeldig id" };
  if (actie === "goedkeuren") {
    const r = await store.get(`wacht/${id}`, { type: "json" });
    if (!r) return { fout: "niet gevonden" };
    await store.setJSON(`goed/${id}`, { ...r, goedgekeurd: new Date().toISOString().slice(0, 10) });
    await store.delete(`wacht/${id}`);
    return { ok: true };
  }
  if (actie === "intrekken") {
    const r = await store.get(`goed/${id}`, { type: "json" });
    if (!r) return { fout: "niet gevonden" };
    await store.setJSON(`wacht/${id}`, r);
    await store.delete(`goed/${id}`);
    return { ok: true };
  }
  if (actie === "verwijderen") {
    await store.delete(`wacht/${id}`);
    await store.delete(`goed/${id}`);
    return { ok: true };
  }
  return { fout: "onbekende actie" };
}

/* Wachtwoordvergelijking in constante tijd. */
export function wachtwoordKlopt(gegeven, verwacht) {
  if (!verwacht || typeof gegeven !== "string") return false;
  const a = new TextEncoder().encode(gegeven), b = new TextEncoder().encode(verwacht);
  let verschil = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) verschil |= (a[i] || 0) ^ (b[i] || 0);
  return verschil === 0;
}
