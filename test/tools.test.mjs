import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
/* De site-scripts zijn gewone browserscripts (geen ES-modules): laad ze als script met een module-shim. */
globalThis.t = (nl) => nl; globalThis.LANG = "nl";
function require(pad) {
  const module = { exports: {} };
  new Function("module", fs.readFileSync(new URL(pad, import.meta.url), "utf8"))(module);
  return module.exports;
}
const { busVariant, rdwVerwerk, rdwWielbasisMm } = require("../js/bussen.js");
const { aslastVerdeel } = require("../js/aslast.js");
const { indControleer, indXVoorAs } = require("../js/indeling.js");

test("busvariant: Ducato L2H2", () => {
  const v = busVariant("ducato:L2H2");
  assert.equal(v.wielbasis, 3450); assert.equal(v.laad.l, 3120); assert.equal(v.klasse, "middel");
  assert.equal(busVariant("bestaat:niet"), null);
});

test("RDW-record verwerken, ook met ontbrekende velden", () => {
  const r = rdwVerwerk([{ kenteken: "AB123C", merk: "FIAT", handelsbenaming: "DUCATO", massa_rijklaar: "2120", toegestane_maximum_massa_voertuig: "3500", wielbasis: "345" }],
    /* Vorm zoals de RDW hem levert (gecontroleerd 1 dec 2026). */
    [{ as_nummer: "2", plaatscode_as: "A", wettelijk_toegestane_maximum_aslast: "2000", technisch_toegestane_maximum_aslast: "2100" }, { as_nummer: "1", plaatscode_as: "V", technisch_toegestane_maximum_aslast: "1850" }]);
  assert.equal(r.rijklaar, 2120); assert.equal(r.mtm, 3500); assert.equal(r.wielbasis, 3450);
  assert.deepEqual(r.assen.map((a) => a.max), [1850, 2000]);
  assert.equal(rdwVerwerk([], []), null);
  assert.equal(rdwWielbasisMm(3450), 3450);
});

test("aslast: hefboomregel", () => {
  const L = 3.45;
  let d = aslastVerdeel(L, 1, [{ kg: 100, zone: "achteras" }]);
  assert.ok(Math.abs(d.achter - 100) < 1e-9 && Math.abs(d.voor) < 1e-9);
  d = aslastVerdeel(L, 1, [{ kg: 100, zone: "exact", xm: 4.45 }]);   /* 1 m achter de achteras */
  assert.ok(d.achter > 100 && d.voor < 0);
});

test("indeling: overlap, buiten de bus en positie", () => {
  const r = { L: 312, B: 187, kastDiep: 22, asX: 227, wbCm: 345 };
  const a = { naam: "A", type: "kast", x: 0, y: 60, w: 50, h: 50, wielkast: true };
  const b = { naam: "B", type: "kast", x: 40, y: 60, w: 50, h: 50, wielkast: true };
  const c = indControleer(r, [a, b]);
  assert.equal(c.status[0], "fout"); assert.ok(c.meld.some((m) => /overlappen/.test(m.t)));
  assert.equal(indControleer(r, [{ ...a, x: 300 }]).status[0], "fout");
  /* blokmidden op de achteras → precies de wielbasis achter de vooras */
  assert.equal(indXVoorAs(r, { x: 227 - 25, w: 50 }), 3.45);
});
