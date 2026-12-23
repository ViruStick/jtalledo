import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderReportPdf, sendReport } from "./monitoreo-correo.mjs";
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
assert.equal(decree.disposiciones.length, 6);
assert.ok(!decree.disposiciones.some(({ encabezado }) => /Financiamiento|Refrendo|Objeto/.test(encabezado)));
const aggravating = affected[2].articulos.find(({ encabezado }) => encabezado.includes("11.-"));
for (const numeral of [1, 6, 7]) {
  const line = aggravating.parrafos.find((paragraph) => paragraph.startsWith(numeral + "."));
  assert.ok(decree.negritas[line].some(({ bold }) => bold));
}
assert.ok(!decree.negritas[aggravating.parrafos.find((line) => line.startsWith("2."))]);
assert.equal(renderReportPdf(report).subarray(0, 5).toString(), "%PDF-");
globalThis.fetch = async (url, options) => {
  assert.equal(url, "https://api.resend.com/emails");
  const payload = JSON.parse(options.body);
  const escape = (text) => text.replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );
  const highlighted = (text) =>
    `<strong style="font-weight:700;"><u style="text-decoration:underline;">${escape(text)}</u></strong>`;
  for (const finding of report.hallazgos) {
    for (const section of finding.disposiciones) {
      const lines = [...section.parrafos, ...section.articulos.flatMap(({ parrafos }) => parrafos)];
      for (const line of lines) {
        const runs = finding.negritas?.[line] ?? [{ text: line }];
        const expected = runs.map(({ bold, text }) => bold ? highlighted(text) : escape(text)).join("");
        assert.ok(payload.html.includes(`<p style="margin:4px 0 8px;">${expected}</p>`));
      }
    }
  }
  assert.match(decree.resumen, /^El presente decreto legislativo tiene por objeto/i);
  assert.match(payload.html, /El presente decreto legislativo tiene por objeto modificar los artículos 52/i);
  assert.match(payload.html, /Ver publicación oficial/);
  assert.match(payload.html, /Abrir PDF oficial/);
  assert.equal(payload.attachments[0].filename, "Monitoreo-UFEC-2026-11-08.pdf");
  assert.equal(Buffer.from(payload.attachments[0].content, "base64").subarray(0, 5).toString(), "%PDF-");
  return Response.json({ id: "prueba" });
};
assert.equal(await sendReport({}, { id: "prueba", datos: report }, { test: true }), "prueba");
console.log("D. Leg. 1744: 17 artículos afectados, con su texto de respaldo.");

const [query] = pendingEmails((strings) => strings);
assert.match(query, /jsonb_array_length\(datos->'hallazgos'\) > 0/);
globalThis.fetch = () => assert.fail("El reporte vacío no debe solicitar un envío.");
assert.equal(await sendReport({}, { datos: { hallazgos: [] } }), null);
console.log("Un reporte vacío queda fuera de la cola y no llama a Resend.");
