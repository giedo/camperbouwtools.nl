import { test } from "node:test";
import assert from "node:assert/strict";
import { verwerkFeedback, openbareReviews, beheerOverzicht, beheerActie, wachtwoordKlopt } from "../netlify/lib/reviews-kern.mjs";

/* Nep-store met dezelfde methodes als Netlify Blobs. */
function nepStore() {
  const m = new Map();
  return {
    m,
    async setJSON(k, v) { m.set(k, JSON.stringify(v)); },
    async get(k) { return m.has(k) ? JSON.parse(m.get(k)) : null; },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
  };
}

test("stem en review worden apart opgeslagen; review wacht op goedkeuring", async () => {
  const s = nepStore();
  const uit = await verwerkFeedback(s, { tool: "elektra", taal: "nl", nuttig: "ja", opmerking: "Top tool!", naam: "Sam", toestemming: "ja" });
  assert.deepEqual(uit.opgeslagen, ["stem", "wacht"]);
  assert.equal((await openbareReviews(s, "elektra")).length, 0, "nog niet zichtbaar vóór goedkeuring");
  const o = await beheerOverzicht(s);
  assert.equal(o.wacht.length, 1);
  assert.deepEqual(o.telling.elektra, { ja: 1, nee: 0 });
  assert.deepEqual(await beheerActie(s, "goedkeuren", o.wacht[0].id), { ok: true });
  const pub = await openbareReviews(s, "elektra");
  assert.equal(pub.length, 1);
  assert.equal(pub[0].tekst, "Top tool!");
  assert.equal(pub[0].naam, "Sam");
  assert.equal(pub[0].id, undefined, "id niet openbaar");
});

test("zonder toestemming nooit openbaar, ook niet na goedkeuring", async () => {
  const s = nepStore();
  await verwerkFeedback(s, { tool: "water", nuttig: "nee", opmerking: "mis de boiler" });
  const o = await beheerOverzicht(s);
  await beheerActie(s, "goedkeuren", o.wacht[0].id);
  assert.equal((await openbareReviews(s)).length, 0);
});

test("honeypot, onbekende tool, lengtes en verwijderen", async () => {
  const s = nepStore();
  assert.deepEqual(await verwerkFeedback(s, { tool: "elektra", "bot-field": "x", opmerking: "spam" }), { ok: true, opgeslagen: [] });
  assert.ok((await verwerkFeedback(s, { tool: "../hack" })).fout);
  await verwerkFeedback(s, { tool: "gas", opmerking: "x".repeat(5000), naam: "n".repeat(99), toestemming: "on" });
  const r = (await beheerOverzicht(s)).wacht[0];
  assert.equal(r.tekst.length, 1000); assert.equal(r.naam.length, 40);
  await beheerActie(s, "verwijderen", r.id);
  assert.equal((await beheerOverzicht(s)).wacht.length, 0);
  assert.ok((await beheerActie(s, "goedkeuren", "../../x")).fout);
});

test("wachtwoord", () => {
  assert.equal(wachtwoordKlopt("geheim", "geheim"), true);
  assert.equal(wachtwoordKlopt("geheim2", "geheim"), false);
  assert.equal(wachtwoordKlopt("", ""), false);
});
