/* ============================================================
   Keuzehulp-motor — voor de tools waar het niet om één getal
   gaat maar om een keuze (koelkast, koken, fietsendrager,
   kachel). Een paar vragen, daarna alle opties naast elkaar met
   voor- en nadelen, gesorteerd op hoe goed ze bij jouw antwoorden
   passen. De gekozen optie gaat naar Mijn bouw.

   Een keuzehulp is een object:
   { id, vragen: [{ id, label, hint?, opties: [{ waarde, label }], standaard }],
     uitkomst(antw) → { html, kern: [{label, waarde}], data: {} }   (optioneel: getallen bovenaan)
     opties: [{ id, naam, kort, pro: [], con: [], feiten?,
                score(antw) → { punten, redenen: [] },
                items(antw) → [{ naam, spec, prijs, kg, zoek, sleutel }],
                data(antw) → {} }] }
   ============================================================ */
function khRendeerVragen(kh, vak, antw) {
  vak.innerHTML = kh.vragen.map(function (v) {
    var id = "kh-" + v.id;
    return '<div class="veld-groep"><span class="label-tekst" id="' + id + '-l">' + v.label + "</span>" +
      '<div class="segmented" role="radiogroup" aria-labelledby="' + id + '-l">' +
      v.opties.map(function (o, i) {
        var oid = id + "-" + i;
        return '<input type="radio" name="' + id + '" id="' + oid + '" value="' + o.waarde + '"' + (String(antw[v.id]) === String(o.waarde) ? " checked" : "") + '><label for="' + oid + '">' + o.label + "</label>";
      }).join("") + "</div>" + (v.hint ? '<span class="veld-hint">' + v.hint + "</span>" : "") + "</div>";
  }).join("");
}
function khLeesAntwoorden(kh) {
  var a = {};
  kh.vragen.forEach(function (v) {
    var el = document.querySelector('input[name="kh-' + v.id + '"]:checked');
    a[v.id] = el ? el.value : String(v.standaard);
  });
  return a;
}
function khLijst(klasse, regels) { return regels && regels.length ? '<ul class="' + klasse + '">' + regels.map(function (r) { return "<li>" + r + "</li>"; }).join("") + "</ul>" : ""; }

function khStart(kh) {
  var vragenVak = document.getElementById("kh-vragen"), uitVak = document.getElementById("kh-uitkomst"), optVak = document.getElementById("kh-opties");
  if (!vragenVak) return;
  var vorige = typeof bpData === "function" ? bpData(kh.id) : null;
  var antw = {};
  kh.vragen.forEach(function (v) { antw[v.id] = vorige && vorige.antw && vorige.antw[v.id] != null ? vorige.antw[v.id] : (typeof v.standaard === "function" ? v.standaard() : v.standaard); });
  khRendeerVragen(kh, vragenVak, antw);
  var handmatig = vorige && vorige._handmatig ? vorige.keuze : null;

  function bewaar(optie, a, uit, isHandmatig) {
    if (typeof bpZetTool !== "function") return;
    bpZetTool(kh.id, {
      kern: [{ label: kh.kernLabel || t("Keuze", "Choice"), waarde: optie.naam }].concat(uit.kern || []),
      data: Object.assign({ antw: a, keuze: optie.id, _handmatig: !!isHandmatig }, uit.data || {}, optie.data ? optie.data(a) : {}),
      items: optie.items ? optie.items(a) : [],
    });
  }

  function update() {
    var a = khLeesAntwoorden(kh);
    var uit = kh.uitkomst ? kh.uitkomst(a) : { html: "" };
    uitVak.innerHTML = uit.html || "";
    var gescoord = kh.opties.map(function (o) { var s = o.score(a); return { o: o, punten: s.punten, redenen: s.redenen || [] }; })
      .sort(function (x, y) { return y.punten - x.punten; });
    var beste = gescoord[0].o;
    var gekozen = handmatig && kh.opties.some(function (o) { return o.id === handmatig; }) ? handmatig : beste.id;
    optVak.innerHTML = gescoord.map(function (g, i) {
      var o = g.o, aanbevolen = i === 0, afgeraden = g.punten <= -50;
      var items = o.items ? o.items(a) : [];
      return '<article class="optie-kaart' + (aanbevolen ? " is-aanbevolen" : "") + (afgeraden ? " is-afgeraden" : "") + '">' +
        (aanbevolen ? '<span class="tier-badge">' + t("Past het best bij jou", "Best fit for you") + "</span>" : "") +
        "<h4>" + o.naam + "</h4><p style=\"margin:0\">" + o.kort + "</p>" +
        (g.redenen.length ? '<p class="optie-reden">' + g.redenen.join(" ") + "</p>" : "") +
        khLijst("pro", o.pro) + khLijst("con", o.con) +
        (o.feiten ? '<p class="optie-feiten">' + (typeof o.feiten === "function" ? o.feiten(a) : o.feiten) + "</p>" : "") +
        items.filter(function (it) { return it.zoek || it.sleutel; }).map(function (it) {
          return '<div class="product-item"><div class="product-naam">' + it.naam + "</div>" + (it.spec ? '<div class="product-spec">' + it.spec + "</div>" : "") +
            (it.prijs ? '<div class="product-prijs">≈ €&nbsp;' + formatGetal(it.prijs) + "</div>" : "") + productLink(it.zoek || it.naam, it.sleutel) + "</div>";
        }).join("") +
        '<button type="button" class="btn-kies-tier" data-kies-optie="' + o.id + '" aria-pressed="' + (o.id === gekozen) + '">' +
        (o.id === gekozen ? t("✓ In mijn bouwplan", "✓ In my build plan") : t("Kies deze", "Choose this")) + "</button></article>";
    }).join("");
    optVak.querySelectorAll(".optie-kaart").forEach(function (k) { if (k.querySelector('[aria-pressed="true"]')) k.classList.add("is-gekozen"); });
    optVak.querySelectorAll("[data-kies-optie]").forEach(function (k) {
      k.addEventListener("click", function () { handmatig = k.getAttribute("data-kies-optie"); update(); });
    });
    var keuze = kh.opties.filter(function (o) { return o.id === gekozen; })[0];
    bewaar(keuze, a, uit, !!handmatig);
  }
  vragenVak.addEventListener("change", update);
  update();
}

/* Gedeelde zin voor indicatieve waarden. */
function khIndicatief() { return t("Indicatief: check de datasheet van het model dat je koopt.", "Indicative: check the datasheet of the model you buy."); }

if (typeof module !== "undefined" && module.exports) module.exports = { khLeesAntwoorden: khLeesAntwoorden };
