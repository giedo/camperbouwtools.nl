/* POST /api/feedback — stem ("nuttig ja/nee") en/of review insturen.
   GET  /api/reviews?tool=elektra — goedgekeurde reviews voor op de site. */
import { getStore } from "@netlify/blobs";
import { leesBody, verwerkFeedback, openbareReviews } from "../lib/reviews-kern.mjs";

const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", ...extra } });

export default async (req) => {
  const store = getStore({ name: "reviews", consistency: "strong" });
  const url = new URL(req.url);
  if (req.method === "GET") {
    const tool = url.searchParams.get("tool") || "";
    return json(await openbareReviews(store, tool), 200, { "cache-control": "public, max-age=60" });
  }
  if (req.method !== "POST") return json({ fout: "methode niet toegestaan" }, 405);
  const lengte = Number(req.headers.get("content-length") || 0);
  if (lengte > 8000) return json({ fout: "te groot" }, 413);
  let body;
  try { body = await leesBody(req); } catch { return json({ fout: "onleesbaar" }, 400); }
  const uit = await verwerkFeedback(store, body);
  if (uit.fout) return json(uit, 400);
  /* Zonder JavaScript (gewoon formulier): terug naar de pagina. */
  if (!(req.headers.get("content-type") || "").includes("application/json")) {
    const terug = req.headers.get("referer") || "/";
    return new Response(null, { status: 303, headers: { location: terug.split("#")[0] + "#fb-kop" } });
  }
  return json(uit);
};

export const config = { path: ["/api/feedback", "/api/reviews"] };
