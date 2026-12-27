/* Beheer van reviews: lijst ophalen, goedkeuren, intrekken, verwijderen. Praat met /api/beheer. */
(function () {
  var KEY = "cbt-beheer";
  var ww = null;
  try { ww = sessionStorage.getItem(KEY); } catch (e) { /* niets */ }
  var vak, form;

  function api(methode, body, vraag) {
    return fetch("/api/beheer" + (vraag || ""), { method: methode, headers: { "Authorization": "Bearer " + ww, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.fout || r.status); return d; }); });
  }
  function el(tag, klasse, tekst) { var e = document.createElement(tag); if (klasse) e.className = klasse; if (tekst != null) e.textContent = tekst; return e; }
  function knop(label, klasse, actie, id) {
    var b = el("button", klasse, label); b.type = "button";
    b.addEventListener("click", function () {
      if (actie === "verwijderen" && !window.confirm(t("Definitief verwijderen?", "Delete permanently?"))) return;
      b.disabled = true; api("POST", { actie: actie, id: id }).then(laad, function (e) { alert(e.message); b.disabled = false; });
    });
    return b;
  }
  function lijst(titel, items, acties) {
    var s = el("section", "mb-sectie"); s.appendChild(el("h2", null, titel + " (" + items.length + ")"));
    if (!items.length) { s.appendChild(el("p", "mb-leeg", t("Niets.", "Nothing."))); return s; }
    var ul = el("ul", "rv-lijst");
    items.forEach(function (r) {
      var li = el("li", "rv-item");
      var q = el("blockquote", null, r.tekst); li.appendChild(q);
      li.appendChild(el("p", "rv-wie", [r.tool, r.taal, r.datum, r.naam || "—", r.nuttig ? "nuttig: " + r.nuttig : "", r.openbaar ? t("✓ mag openbaar", "✓ may be public") : t("✗ niet openbaar (alleen voor jou)", "✗ not public (only for you)")].filter(Boolean).join(" · ")));
      var k = el("p", "route-poort-knoppen"); acties.forEach(function (a) { k.appendChild(knop(a[0], a[1], a[2], r.id)); }); li.appendChild(k);
      ul.appendChild(li);
    });
    s.appendChild(ul); return s;
  }
  /* Controle van alle bol-producten: klopt het product nog en is het te koop? */
  var STATUS = { "ok": "✓ klopt", "niet-te-koop": "Nu niet te koop: link zoekt op bol", "klopt-niet": "Ander product! Pas src/winkels/producten.mjs aan", "onbekend": "bol gaf geen antwoord, probeer het later" };
  function productControle() {
    var s = el("section", "mb-sectie"); s.appendChild(el("h2", null, "Producten en prijzen op bol"));
    var uit = el("div"); var k = el("p", "route-poort-knoppen");
    [["NL", "Controleer Nederland"], ["BE", "Controleer België"]].forEach(function (x) {
      var b = el("button", "btn-secundair", x[1]); b.type = "button";
      b.addEventListener("click", function () {
        uit.textContent = "Bezig, dit duurt ongeveer 10 seconden…"; b.disabled = true;
        api("GET", null, "?producten=" + x[0]).then(function (d) {
          b.disabled = false; uit.textContent = "";
          if (!d.actief) { uit.appendChild(el("p", "mb-leeg", "De prijskoppeling staat uit: BOL_CLIENT_ID en BOL_CLIENT_SECRET zijn niet ingesteld in Netlify.")); return; }
          var tab = el("table", "cookie-tabel"), kop = el("tr");
          ["Product", "Status", "Prijs", "Titel op bol"].forEach(function (h) { kop.appendChild(el("th", null, h)); }); tab.appendChild(kop);
          Object.keys(d.prijzen).sort(function (a, c) { return (d.prijzen[a].status === "ok") - (d.prijzen[c].status === "ok") || a.localeCompare(c); }).forEach(function (key) {
            var p = d.prijzen[key], tr = el("tr");
            [key, STATUS[p.status] || p.status, p.status === "ok" ? formatPrijs(p.prijs) : "", p.titel || ""].forEach(function (v) { tr.appendChild(el("td", null, v)); });
            tab.appendChild(tr);
          });
          uit.appendChild(tab);
        }, function (e) { b.disabled = false; uit.textContent = "Mislukt: " + e.message; });
      });
      k.appendChild(b);
    });
    s.appendChild(k); s.appendChild(uit); return s;
  }
  function laad() {
    vak.textContent = t("Laden…", "Loading…");
    api("GET").then(function (d) {
      form.hidden = true; vak.innerHTML = "";
      vak.appendChild(lijst(t("Wacht op goedkeuring", "Awaiting approval"), d.wacht, [[t("Goedkeuren", "Approve"), "btn-primary", "goedkeuren"], [t("Verwijderen", "Delete"), "btn-secundair", "verwijderen"]]));
      vak.appendChild(lijst(t("Op de site", "On the site"), d.goed, [[t("Intrekken", "Withdraw"), "btn-secundair", "intrekken"], [t("Verwijderen", "Delete"), "btn-secundair", "verwijderen"]]));
      var s = el("section", "mb-sectie"); s.appendChild(el("h2", null, t("Nuttig-stemmen per tool", "Useful votes per tool")));
      var tab = el("table", "cookie-tabel"); tab.innerHTML = "<tr><th>Tool</th><th>" + t("Ja", "Yes") + "</th><th>" + t("Nee", "No") + "</th></tr>";
      Object.keys(d.telling).sort().forEach(function (tool) { var tr = el("tr"); [tool, d.telling[tool].ja || 0, d.telling[tool].nee || 0].forEach(function (x) { tr.appendChild(el("td", null, String(x))); }); tab.appendChild(tr); });
      s.appendChild(tab); vak.appendChild(s);
      vak.appendChild(productControle());
    }, function (e) {
      vak.textContent = t("Mislukt: ", "Failed: ") + e.message; form.hidden = false;
      try { sessionStorage.removeItem(KEY); } catch (x) { /* niets */ }
    });
  }
  document.addEventListener("DOMContentLoaded", function () {
    vak = document.getElementById("beheer"); form = document.getElementById("beheer-login");
    form.addEventListener("submit", function (e) {
      e.preventDefault(); ww = document.getElementById("beheer-ww").value;
      try { sessionStorage.setItem(KEY, ww); } catch (x) { /* niets */ }
      laad();
    });
    if (ww) laad();
  });
})();
