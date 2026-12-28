/* GET /api/prijzen?land=NL&sleutels=mppt-100/30,smartshunt-500
   Actuele bol-prijzen voor producten uit de catalogus. Andere producten kun je hier niet opvragen. */
import { getStore } from "@netlify/blobs";
import { haalPrijzen, bolInstellingen } from "../lib/bol-prijzen.mjs";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default async (req) => {
  if (req.method !== "GET") return json({ fout: "methode niet toegestaan" }, 405);
  const q = new URL(req.url).searchParams;
  const land = q.get("land");
  if (land !== "NL" && land !== "BE") return json({ fout: "land moet NL of BE zijn" }, 400);
  const sleutels = (q.get("sleutels") || "").split(",").filter(Boolean).slice(0, 40);
  const uit = await haalPrijzen(sleutels, { store: getStore("bol-prijzen"), land, ...bolInstellingen() });
  /* Bezoekers krijgen alleen wat ze nodig hebben; de afgekeurde titel is voor /beheer/. */
  for (const p of Object.values(uit.prijzen)) if (p.status !== "ok") delete p.titel;
  return json(uit);
};

export const config = { path: "/api/prijzen" };
