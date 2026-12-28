/* ============================================================
   Partner-ID's. Je vult ze in bij Netlify, niet in de code:
   Site configuration → Environment variables, daarna opnieuw deployen.

     BOL_SITE_ID        het SiteId van camperbouwtools.nl in je bol-affiliateaccount
     AMAZON_TAG_DE      tracking-ID voor amazon.de, bijv. "voorbeeld-21"
     AMAZON_TAG_FR / _ES / _IT / _SE / _PL / _IE / _UK / _US   idem per land

   Zonder ID zijn het gewone links zonder commissie.
   ============================================================ */
export const AMAZON_LANDEN = {
  DE: "amazon.de", FR: "amazon.fr", ES: "amazon.es", IT: "amazon.it", SE: "amazon.se",
  PL: "amazon.pl", IE: "amazon.ie", UK: "amazon.co.uk", US: "amazon.com",
};

export function leesPartners(env) {
  const bolSiteId = String(env.BOL_SITE_ID || "").trim();
  /* Een typefout kost ongemerkt commissie: dan liever een mislukte deploy (de oude site blijft staan). */
  if (bolSiteId && !/^\d+$/.test(bolSiteId)) throw new Error("BOL_SITE_ID hoort alleen uit cijfers te bestaan");
  const amazon = {};
  for (const [land, winkel] of Object.entries(AMAZON_LANDEN)) {
    const tag = String(env["AMAZON_TAG_" + land] || "").trim();
    if (!tag) continue;
    if (!/^[A-Za-z0-9-]+-\d{2}$/.test(tag)) throw new Error(`AMAZON_TAG_${land} heeft niet de vorm "naam-21"`);
    amazon[winkel] = tag;
  }
  return { bolSiteId, amazon };
}
