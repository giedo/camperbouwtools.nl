/* /api/beheer — alleen voor de eigenaar. Wachtwoord staat in de Netlify-omgevingsvariabele
   BEHEER_WACHTWOORD en gaat mee als header "Authorization: Bearer <wachtwoord>".
   GET: overzicht (wachtend, goedgekeurd, stemmen per tool). POST {actie, id}: goedkeuren | intrekken | verwijderen. */
import { getStore } from "@netlify/blobs";
import { beheerOverzicht, beheerActie, wachtwoordKlopt } from "../lib/reviews-kern.mjs";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default async (req) => {
  const verwacht = (globalThis.Netlify?.env?.get("BEHEER_WACHTWOORD")) || process.env.BEHEER_WACHTWOORD;
  if (!verwacht) return json({ fout: "BEHEER_WACHTWOORD is niet ingesteld in Netlify" }, 503);
  const gegeven = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!wachtwoordKlopt(gegeven, verwacht)) return json({ fout: "geen toegang" }, 401);
  const store = getStore({ name: "reviews", consistency: "strong" });
  if (req.method === "GET") return json(await beheerOverzicht(store));
  if (req.method === "POST") {
    let body; try { body = await req.json(); } catch { return json({ fout: "onleesbaar" }, 400); }
    const uit = await beheerActie(store, body.actie, body.id);
    return json(uit, uit.fout ? 400 : 200);
  }
  return json({ fout: "methode niet toegestaan" }, 405);
};

export const config = { path: "/api/beheer" };
