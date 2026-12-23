import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sendReport } from "./monitoreo-correo.mjs";
import { pendingEmails } from "./monitoreo-neon.mjs";

const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
const decree = report.hallazgos.find(({ id }) => id === "2572858-2");
assert.ok(decree, "Debe detectarse el Decreto Legislativo 1744.");
const affected = decree.disposiciones.filter(({ articulos }) => articulos.length);
assert.deepEqual(affected.map(({ articulos }) => articulos.length), [9, 2, 2, 1, 1, 2]);
assert.match(affected[2].encabezado, /Ley N.º?\s*30096|Ley Nº 30096/u);
assert.ok(affected.every(({ articulos }) =>
  articulos.every(({ parrafos }) => parrafos.length > 0),
));
console.log("D. Leg. 1744: 17 artículos afectados, con su texto de respaldo.");

const [query] = pendingEmails((strings) => strings);
assert.match(query, /jsonb_array_length\(datos->'hallazgos'\) > 0/);
globalThis.fetch = () => assert.fail("El reporte vacío no debe solicitar un envío.");
assert.equal(await sendReport({}, { datos: { hallazgos: [] } }), null);
console.log("Un reporte vacío queda fuera de la cola y no llama a Resend.");
