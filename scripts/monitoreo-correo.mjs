import { randomUUID } from "node:crypto";

const recipient = "jesus9124.code@gmail.com";
const maxPdfBytes = 18 * 1024 * 1024;
const officialHosts = new Set([
  "busquedas.elperuano.pe",
  "diariooficial.elperuano.pe",
  "epdoc2.elperuano.pe",
  "elperuano.pe",
]);

export function emailConfig() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.MONITOREO_FROM?.trim() || "Monitoreo UFEC <alertas@avisos.jtalledo.com>";
  if (!key) throw new Error("Configura RESEND_API_KEY para enviar el correo.");
  if (/@resend\.dev\b/i.test(from)) {
    throw new Error("Usa un remitente de tu dominio verificado en MONITOREO_FROM.");
  }
  return { key, from };
}

function officialUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && officialHosts.has(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}

async function downloadPdf(value, limit) {
  let url = officialUrl(value);
  for (let redirects = 0; url && redirects < 4; redirects++) {
    const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel();
      const location = response.headers.get("location");
      url = location && officialUrl(new URL(location, url).href);
      continue;
    }
    if (!response.ok || !response.body || Number(response.headers.get("content-length")) > limit) {
      await response.body?.cancel();
      return null;
    }
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    while (true) {
      const { value: chunk, done } = await reader.read();
      if (done) break;
      size += chunk.length;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(chunk);
    }
    const file = Buffer.concat(chunks);
    return file.subarray(0, 5).toString("ascii") === "%PDF-" ? file : null;
  }
  return null;
}

function escapeHtml(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, (character) => entities[character]);
}

function detailHtml(sections) {
  if (!sections?.length) return "";
  const paragraphs = (lines) => lines.map((line) =>
    `<p style="margin:4px 0 8px;">${escapeHtml(line)}</p>`,
  ).join("");
  return `<h3 style="margin:16px 0 8px;">Detalle por disposición</h3>${sections.map((section) => `
    <div style="border-top:1px solid #cbd5e1;margin:12px 0;padding-top:8px;">
      <p style="margin:0 0 6px;"><strong>${escapeHtml(section.encabezado)}</strong></p>
      ${paragraphs(section.parrafos)}
      ${section.articulos.map((article) => `
        <div style="border-left:2px solid #cbd5e1;padding-left:10px;margin:10px 0;">
          <p style="margin:0;"><strong>${escapeHtml(article.encabezado)}</strong></p>
          ${paragraphs(article.parrafos)}
        </div>`).join("")}
    </div>`).join("")}`;
}

function publicationCard(finding, pdfUrl, hasAttachment) {
  const source = officialUrl(finding.url);
  const articles = finding.articulos_afectados_detectados?.join(", ");
  return `
    <div style="border:1px solid #cbd5e1;border-radius:12px;padding:18px;margin-bottom:16px;">
      <p style="margin:0 0 8px;font-size:13px;color:#475569;">${escapeHtml(finding.category)} · ${escapeHtml(finding.published)}</p>
      <h2 style="margin:0 0 6px;font-size:19px;line-height:1.35;">${escapeHtml(finding.heading)}</h2>
      <p style="margin:0 0 12px;font-size:13px;color:#475569;">${escapeHtml(finding.issuer)}</p>
      <p style="margin:0 0 12px;font-weight:bold;">${escapeHtml(finding.title)}</p>
      <p style="margin:0 0 12px;">${escapeHtml(finding.resumen || finding.evidence)}</p>
      ${articles ? `<p style="margin:0 0 8px;"><strong>Artículos detectados</strong> · ${escapeHtml(articles)}</p>` : ""}
      <p style="margin:0 0 14px;"><strong>Vigencia</strong> · ${escapeHtml(finding.vigencia || "Por verificar en el documento oficial")}</p>
      ${source ? `<a href="${escapeHtml(source)}" style="display:inline-block;padding:8px 12px;margin:0 8px 8px 0;background:#1d4ed8;color:#ffffff;border-radius:6px;text-decoration:none;">Ver publicación oficial</a>` : ""}
      ${pdfUrl ? `<a href="${escapeHtml(pdfUrl)}" style="display:inline-block;padding:8px 0;color:#1d4ed8;">Abrir PDF oficial${hasAttachment ? " (también adjunto)" : ""}</a>` : ""}
      ${detailHtml(finding.disposiciones)}
    </div>`;
}

function reportHtml({ date, test, cards, pendingCount }) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body style="margin:0;background:#f1f5f9;color:#172033;font:15px/1.55 Arial,sans-serif;">
      <div style="max-width:640px;margin:0 auto;padding:16px;">
        <div style="background:#153465;color:#fff;padding:20px;border-radius:12px;margin-bottom:16px;">
          <p style="margin:0 0 6px;font-size:13px;">UFEC · ${test ? "Correo de prueba" : "Reporte de El Peruano"}</p>
          <h1 style="margin:0 0 8px;font-size:24px;line-height:1.25;">Monitoreo normativo penal y ciberdelincuencia</h1>
          <p style="margin:0;">${escapeHtml(date)} · ${cards.length} ${cards.length === 1 ? "publicación verificada" : "publicaciones verificadas"}</p>
        </div>
        <div style="background:#ffffff;border-radius:12px;padding:12px;">
          ${cards.join("")}
          ${pendingCount ? `<p style="margin:0;padding:12px;background:#fff7df;border-radius:8px;color:#713f12;">${pendingCount} documentos o consultas quedaron pendientes de revisión.</p>` : ""}
        </div>
      </div>
    </body></html>`;
}

export async function sendReport(config, report, { test = false } = {}) {
  const { id, datos } = report;
  if (!datos.hallazgos.length) return null;
  const attachments = [];
  let budget = maxPdfBytes;
  const entries = [];
  const cards = [];
  for (const finding of datos.hallazgos) {
    const pdfUrl = officialUrl(finding.pdf);
    const pdf = budget > 0 ? await downloadPdf(pdfUrl, budget).catch(() => null) : null;
    const attached = Boolean(pdf && /^\d+-\d+$/.test(finding.id));
    if (attached) {
      budget -= pdf.length;
      attachments.push({ filename: `El-Peruano-${finding.id}.pdf`, content: pdf.toString("base64") });
    }
    cards.push(publicationCard(finding, pdfUrl, attached));
    entries.push([
      finding.heading,
      `${finding.published} | ${finding.issuer} | ${finding.category}`,
      finding.title,
      finding.resumen || finding.evidence,
      finding.articulos_afectados_detectados?.length
        ? `Artículos detectados: ${finding.articulos_afectados_detectados.join(", ")}` : null,
      `Vigencia: ${finding.vigencia || "Por verificar en el documento oficial"}`,
      `Fuente oficial: ${officialUrl(finding.url)}`,
      pdfUrl && `PDF oficial: ${pdfUrl}${attached ? " (adjunto)" : ""}`,
      ...(finding.disposiciones ?? []).flatMap(({ encabezado, parrafos, articulos }) => [
        encabezado, ...parrafos,
        ...articulos.flatMap((article) => [article.encabezado, ...article.parrafos]),
      ]),
    ].filter(Boolean).join("\n"));
  }
  const message = {
    from: config.from,
    to: [recipient],
    subject: `${test ? "[PRUEBA] " : ""}Monitoreo normativo penal y ciberdelincuencia - ${datos.hasta}`,
    html: reportHtml({ date: datos.hasta, test, cards, pendingCount: datos.pendientes?.length ?? 0 }),
    text: [
      test ? "Correo de prueba con publicaciones de una revisión histórica." : "Novedades verificadas en El Peruano.",
      ...entries,
      ...(datos.pendientes?.length ? [`La revisión dejó ${datos.pendientes.length} publicación(es) o consulta(s) pendientes.`] : []),
    ].join("\n\n"),
    attachments,
  };
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.key}`,
      "Content-Type": "application/json",
      "Idempotency-Key": test ? `monitoreo-prueba/${randomUUID()}` : `monitoreo-el-peruano/${id}`,
    },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) {
    const hint = response.status === 403
      ? " Revisa la verificación del dominio del remitente y el alcance de la clave de envío."
      : "";
    throw new Error(`Resend rechazó el correo del reporte ${id} (HTTP ${response.status}).${hint}`);
  }
  const sent = await response.json();
  if (!sent.id) throw new Error("Resend no devolvió un identificador de envío.");
  return sent.id;
}
