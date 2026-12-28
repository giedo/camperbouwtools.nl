/* /api/beheer — alleen voor de eigenaar. Wachtwoord staat in de Netlify-omgevingsvariabele
   BEHEER_WACHTWOORD en gaat mee als header "Authorization: Bearer <wachtwoord>".
   GET ?producten=NL|BE: controle van alle bol-producten.
   GET: overzicht (wachtend, goedgekeurd, stemmen per tool). POST {actie, id}: goedkeuren | intrekken | verwijderen. */
import { getStore } from "@netlify/blobs";
import { haalPrijzen, bolInstellingen } from "../lib/bol-prijzen.mjs";
import { PRODUCTEN } from "../../src/winkels/producten.mjs";
import { beheerOverzicht, beheerActie, wachtwoordKlopt } from "../lib/reviews-kern.mjs";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default async (req) => {
  const verwacht = (globalThis.Netlify?.env?.get("BEHEER_WACHTWOORD")) || process.env.BEHEER_WACHTWOORD;
  if (!verwacht) return json({ fout: "BEHEER_WACHTWOORD is niet ingesteld in Netlify" }, 503);
  const gegeven = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!wachtwoordKlopt(gegeven, verwacht)) return json({ fout: "geen toegang" }, 401);
  /* Productcontrole: GET /api/beheer?producten=NL (of BE) */
  const land = new URL(req.url).searchParams.get("producten");
  if (req.method === "GET" && land) {
    if (land !== "NL" && land !== "BE") return json({ fout: "land moet NL of BE zijn" }, 400);
    return json(await haalPrijzen(Object.keys(PRODUCTEN), { store: getStore("bol-prijzen"), land, ...bolInstellingen() }));
  }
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
