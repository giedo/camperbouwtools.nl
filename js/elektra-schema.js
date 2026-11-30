/* ============================================================
   Elektra-schema — tekent het systeem uit het elektra-advies
   als blokschema: zon → MPPT → accu, dynamo → DC-DC → accu,
   (walstroom → lader → accu), accu → 12V-verdeler en omvormer.
   Bij elke verbinding: kabeldikte en zekering via bouwKabelAdvies
   (kabels.js), met aangenomen kabellengtes voor een middelgrote bus.
   ============================================================ */
function tekenElektraSchema(vak, d) {
  if (!vak || typeof bouwKabelAdvies !== "function") return;
  var mm = function (x) { return String(x).replace(".", LANG === "en" ? "." : ","); };
  function kabel(inv) {
    var a = bouwKabelAdvies(Object.assign({ voltage: 12, drop: 3 }, inv));
    return mm(a.kabel.mm2) + " mm²" + (a.zekering ? " · " + a.zekering + " A" : "");
  }
  var W = 210, H = 86, K2 = 400; /* kolom 2 begint op x = 400 */
  function blok(x, y, naam, spec, klasse, streep) {
    return '<g class="blok ' + (klasse || "") + '"><rect x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '"' + (streep ? ' stroke-dasharray="10 7"' : "") + "/>" +
      '<text class="blok-naam" x="' + (x + 14) + '" y="' + (y + 34) + '">' + naam + "</text>" +
      '<text class="blok-spec" x="' + (x + 14) + '" y="' + (y + 62) + '">' + spec + "</text></g>";
  }
  function lijn(x1, y1, x2, y2, klasse, label, streep) {
    var mx = (x1 + x2) / 2;
    var pad = "M" + x1 + " " + y1 + " H" + mx + " V" + y2 + " H" + x2;
    return '<path class="kabel ' + klasse + '" d="' + pad + '"' + (streep ? ' stroke-dasharray="10 7"' : "") + "/>" +
      (label ? '<text class="kabel-label" x="' + (x1 + 26) + '" y="' + (y1 - 10) + '">' + label + "</text>" : "");
  }
  function zekering(x, y) { return '<g class="zekering"><rect x="' + (x - 9) + '" y="' + (y - 6) + '" width="18" height="12"/></g>'; }

  var svg = "", ax = 790, ay = 160, AW = 230, AH = 150;
  /* Bronnen links */
  svg += blok(30, 30, t("Zonnepanelen", "Solar panels"), d.panelen.n + "× " + d.panelen.moduleWp + " Wp = " + d.zonWp + " Wp", "is-bron");
  svg += blok(K2, 30, "MPPT " + d.mppt.model, d.mppt.A + t(" A laadstroom", " A charge current"));
  svg += lijn(30 + W, 73, K2, 73, "kabel-pv", kabel({ mode: "stroom", waarde: Math.ceil(d.zonWp / 18 * 10) / 10, lengte: 5 }).split(" · ")[0]);
  svg += lijn(K2 + W, 73, ax, ay + 30, "kabel-dc", kabel({ mode: "stroom", waarde: d.mppt.A, lengte: 1 }));

  if (d.dcdcA) {
    svg += blok(30, 190, t("Startaccu", "Starter battery"), t("dynamo laadt tijdens het rijden", "charged by the alternator"), "is-bron");
    svg += blok(K2, 190, "DC-DC " + d.dcdcA + " A", "Orion-Tr Smart 12/12");
    svg += lijn(30 + W, 233, K2, 233, "kabel-dc", kabel({ mode: "stroom", waarde: Math.ceil(d.dcdcA * 1.15), lengte: 5 }));
    svg += zekering(30 + W + 14, 233);
    svg += lijn(K2 + W, 233, ax, ay + 75, "kabel-dc", kabel({ mode: "stroom", waarde: d.dcdcA, lengte: 1 }));
  } else {
    svg += blok(K2, 190, t("DC-DC-lader", "DC-DC charger"), t("optioneel: laden tijdens rijden", "optional: charge while driving"), "", true);
  }
  svg += blok(30, 350, t("Walstroom", "Shore power"), t("230 V camping", "230 V hook-up"), "is-230", true);
  svg += blok(K2, 350, t("Acculader", "Battery charger"), t("optioneel · 15–30 A", "optional · 15–30 A"), "", true);
  svg += lijn(30 + W, 393, K2, 393, "kabel-ac", null, true);
  svg += lijn(K2 + W, 393, ax, ay + 120, "kabel-dc", null, true);

  /* Accu in het midden */
  svg += '<g class="blok is-accu"><rect x="' + ax + '" y="' + ay + '" width="' + AW + '" height="' + AH + '"/>' +
    '<text class="blok-naam" x="' + (ax + 16) + '" y="' + (ay + 42) + '">' + t("Accu", "Battery") + " " + d.accuAh + " Ah</text>" +
    '<text class="blok-spec" x="' + (ax + 16) + '" y="' + (ay + 70) + '">LiFePO4 · 12,8 V</text>' +
    '<text class="blok-spec" x="' + (ax + 16) + '" y="' + (ay + 98) + '">' + t("hoofdzekering op de plus", "main fuse on the positive") + "</text>" +
    '<text class="blok-spec" x="' + (ax + 16) + '" y="' + (ay + 124) + '">' + t("shunt in de min", "shunt in the negative") + "</text></g>";

  /* Verbruikers rechts */
  var rx = 1190;
  svg += blok(rx, 60, t("12V-verdeler", "12 V fuse box"), t("licht · koelkast · pomp · USB", "lights · fridge · pump · USB"));
  svg += lijn(ax + AW, ay + 40, rx, 103, "kabel-dc", kabel({ mode: "stroom", waarde: 30, lengte: 1.5 }) + t(" (± 30 A)", " (± 30 A)"));
  svg += zekering(ax + AW + 14, ay + 40);
  if (d.omvormerVa) {
    svg += blok(rx, 260, t("Omvormer", "Inverter") + " " + d.omvormerVa + " VA", t("zuivere sinus", "pure sine"), "");
    svg += lijn(ax + AW, ay + 110, rx, 303, "kabel-dc", kabel({ mode: "vermogen", waarde: d.omvormerVa, lengte: 1.5, omvormer: true }));
    svg += zekering(ax + AW + 14, ay + 110);
    svg += blok(rx, 400, t("230V-stopcontacten", "230 V sockets"), t("alleen via de omvormer", "only via the inverter"), "is-230");
    svg += lijn(rx + W / 2, 346, rx + W / 2, 400, "kabel-ac", null);
  }
  var hoogte = d.omvormerVa ? 500 : 460;
  vak.innerHTML = '<div class="schema-wrap"><svg class="schema" viewBox="0 0 1430 ' + hoogte + '" role="img" aria-labelledby="schema-titel schema-desc">' +
    '<title id="schema-titel">' + t("Schema van je elektrische systeem", "Diagram of your electrical system") + "</title>" +
    '<desc id="schema-desc">' + t("Zonnepanelen via MPPT, startaccu via DC-DC-lader en eventueel walstroom via een acculader laden de accu; de accu voedt de 12V-verdeler", "Solar via MPPT, starter battery via DC-DC charger and optionally shore power via a charger feed the battery; the battery feeds the 12 V fuse box") +
    (d.omvormerVa ? t(" en de omvormer naar 230 volt.", " and the inverter to 230 volts.") : ".") + "</desc>" + svg + "</svg></div>" +
    '<p class="schema-legenda"><span style="--c:var(--snelweg)">' + t("12 V gelijkstroom", "12 V DC") + '</span><span style="--c:var(--water-tekst)">' + t("zonnepaneel (PV)", "solar (PV)") +
    '</span><span style="--c:var(--eweg)">230 V</span><span style="--c:var(--middenstreep)">' + t("zekering, zo dicht mogelijk bij de bron", "fuse, as close to the source as possible") + "</span><span style=\"--c:repeating-linear-gradient(90deg,var(--inkt) 0 6px,transparent 6px 10px)\">" + t("optioneel", "optional") + "</span></p>" +
    '<p class="veld-hint">' + t("Aangenomen lengtes (enkele richting): paneel 5 m, MPPT 1 m, startaccu 5 m, omvormer 1,5 m. Liggen jouw kabels langer, reken ze na in de ", "Assumed lengths (one way): panel 5 m, MPPT 1 m, starter battery 5 m, inverter 1.5 m. If your runs are longer, check them in the ") +
    '<a href="' + (typeof bpPad === "function" ? bpPad("kabels") : "/kabels/") + '">' + t("kabeltool", "cable calculator") + "</a>.</p>";
}
if (typeof module !== "undefined" && module.exports) module.exports = { tekenElektraSchema: tekenElektraSchema };
