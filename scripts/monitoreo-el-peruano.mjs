import { parseArgs } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import {
  getPendingDays, latestReportWithFindings, listReports, markEmailSent,
  openHistory, pendingEmails, saveReport,
} from "./monitoreo-neon.mjs";
import { emailConfig, sendReport } from "./monitoreo-correo.mjs";

const INDEX = "https://diariooficial.elperuano.pe/Normas/Filtro";
const GAZETTE = "https://busquedas.elperuano.pe";
const fiscalOffice = /\bufec\b|\b(?:unidad fiscal|fiscalias?|despachos? fiscales?|coordinacion(?: nacional)?)\b[^.;]{0,180}\b(?:ciber\s*delincuencia|delitos informaticos)\b/;
const fiscalAction = /\b(?:nombr\w+|design\w+|destac\w+|conclu\w+|ces[ea]\w*|crea\w+|prorrog\w+|conver\w+|modific\w+|competencia|asign\w+|encarg\w+|traslad\w+|incorpor\w+|adscri\w+|aprueb\w+|aproba\w+|reorganiz\w+|implement\w+|conform\w+)\b/;
const fiscalIssuer = /\b(?:ministerio publico|fiscalia de la nacion)\b/;
const cybercrime = /\b(?:ciberdelincuencia|ciberseguridad|delitos? informaticos?|evidencia digital|informatica forense|convenio de budapest|ley (?:n\W*\s*)?30096)\b/;
const criminalLaw = /\b(?:codigo (?:procesal penal|penal|de ejecucion penal)|legislacion penal|ley penal|investigacion penal|cooperacion judicial internacional|medidas limitativas de derechos|levantamiento del secreto (?:bancario|de las comunicaciones))\b/;
const draft = /\b(?:proyecto de ley|proyecto de decreto|proyecto de reglamento|anteproyecto|propuesta normativa)\b/;
const dayMs = 86_400_000;

function plain(html) {
  const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ordm: "º", deg: "°", ndash: "–", mdash: "—" };
  return html
    .replace(/<br\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
      if (!code.startsWith("#")) return entities[code] ?? entity;
      const point = code[1]?.toLowerCase() === "x"
        ? Number.parseInt(code.slice(2), 16)
        : Number(code.slice(1));
      return point <= 0x10ffff ? String.fromCodePoint(point) : entity;
    })
    .replace(/\s+/g, " ")
    .trim();
}

const normalize = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function parseIndex(html, date, pending) {
  const cards = [...html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)];
  if (!cards.length && !/no se encontr[oó] (?:informaci[oó]n|resultados|normas)/i.test(plain(html))) {
    throw new Error("El listado oficial no devolvió un formato reconocible");
  }
  return cards.flatMap(([, card]) => {
    const link = card.match(/<h5\b[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const modern = link?.[1].match(/^https:\/\/busquedas\.elperuano\.pe\/dispositivo\/(NL|EX)\/(\d+-\d+)\/?$/i);
    const reference = link?.[1].match(/^https:\/\/epdoc2\.elperuano\.pe\/EpPo\/Vista(?:NLSE|DE)\.asp\?Referencias=([a-z\d+/=]+)$/i)?.[1];
    const legacyId = reference && Buffer.from(reference, "base64").toString("ascii").match(/^(\d+-\d+)\d{8}$/)?.[1];
    const listedEdition = modern?.[1]?.toUpperCase() ?? card.match(/href="https:\/\/busquedas\.elperuano\.pe\/cuadernillo\/(NL|EX)\//)?.[1];
    const edition = link?.[1].includes("/VistaDE.asp") ? "DE" : listedEdition;
    const id = modern?.[2] ?? legacyId;
    const issuer = plain(card.match(/<h4\b[^>]*>([\s\S]*?)<\/h4>/i)?.[1] ?? "");
    const paragraphs = [...card.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
    const published = plain(paragraphs[0]?.[1] ?? "").match(/Fecha:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1];
    const title = plain(paragraphs[1]?.[1] ?? "");
    if (!link || !id || !edition || !title || published !== date) {
      pending.push({ date, title, reason: "Ficha sin enlace, título o fecha verificable" });
      return [];
    }
    const url = link[1];
    return [{ id, edition, published, issuer, title, heading: plain(link[2]), url, pdf: modern ? `${url}/pdf` : url }];
  });
}

function candidate({ issuer, heading, title }) {
  const subject = normalize(title);
  return !draft.test(subject) && (
    fiscalIssuer.test(normalize(issuer)) || /-mp-fn\b/.test(normalize(heading)) ||
    /^(?:ley|decreto legislativo|resolucion legislativa|fe de erratas)\b/.test(normalize(heading)) ||
    fiscalOffice.test(subject) || cybercrime.test(subject) || criminalLaw.test(subject)
  );
}

function classify(publication, html) {
  const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1];
  if (!body?.includes(`id="x${publication.id}"`)) {
    throw new Error("El visor no devolvió el cuerpo oficial de esta publicación");
  }
  const paragraphs = [...body.matchAll(/<(p|li|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map(([, , content]) => plain(content))
    .filter(Boolean);
  if (!paragraphs.length) throw new Error("El visor no contiene texto verificable");

  const operativeStart = paragraphs.findIndex((line) => /^(?:se resuelve|se decreta)\s*:/i.test(line));
  const articles = paragraphs.slice(operativeStart + 1);
  const substantiveArticles = articles.filter((line) => /^articulo\b|^art[.]?\s+\d/i.test(normalize(line)));
  const topic = normalize(publication.title);
  const vigencia = paragraphs.find((line) =>
    /\b(?:entra(?:ra)? en vigen(?:cia|or)|rige a partir|surte efectos a partir)\b/.test(normalize(line)),
  );
  const relevantText = normalize(substantiveArticles.join(" "));
  if (draft.test(topic)) return null;
  const disposiciones = extractSections(articles);
  const isMinistryResolution = fiscalIssuer.test(normalize(publication.issuer)) ||
    /\bresolucion\b.*-mp-fn\b/.test(normalize(publication.heading));
  if (isMinistryResolution) {
    const relevantSections = disposiciones.filter(({ encabezado, parrafos }) => {
      const decision = normalize([encabezado, ...parrafos].join(" "))
        .replace(/^articulo\s+[^.:\-–]+[.:\-–]+\s*/i, "");
      const notice = /^(?:dispon\w* (?:la notificacion|que se notifique)|hac\w* (?:de conocimiento|conocer)|pon\w* en conocimiento|notifi\w*|comuniqu\w*|comunicar|remitir)\b/;
      return !notice.test(decision) && fiscalOffice.test(decision) && fiscalAction.test(decision);
    });
    if (!relevantSections.length) return null;
    return {
      ...publication,
      category: "UFEC y fiscalías especializadas",
      evidence: relevantSections[0].encabezado,
      disposiciones: relevantSections,
    };
  }

  const evidence = substantiveArticles.find((line) => cybercrime.test(normalize(line)) || criminalLaw.test(normalize(line)));
  for (const [pattern, category] of [[cybercrime, "Ciberdelincuencia"], [criminalLaw, "Normativa penal y procesal penal"]]) {
    if (pattern.test(topic) || pattern.test(relevantText)) {
      return { ...publication, category, evidence: evidence ?? publication.title, vigencia, disposiciones };
    }
  }
  return null;
}

function extractSections(paragraphs) {
  const sections = [];
  let section;
  let quotedArticle;
  for (const paragraph of paragraphs) {
    const line = normalize(paragraph);
    if (/^(?:por tanto\s*:|mando se publique|reg[ií]strese|dado en la casa de gobierno)/i.test(line)) {
      if (section) break;
      continue;
    }
    if (/^articulo (?:\d+[a-z]?(?:-[a-z])?|unico|primer[oa]?|segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|sext[oa]|septim[oa]|octav[oa]|noven[oa]|decim[oa](?:\s+\w+)?)(?:\s*[.°º:–-]|\s|$)|^disposicion(?:es)? complementaria(?:s)?\b/i.test(line)) {
      section = { encabezado: paragraph, parrafos: [], articulos: [] };
      sections.push(section);
      quotedArticle = null;
      continue;
    }
    if (!section) continue;
    if (/^[“"«]\s*articulo\s+\d/i.test(line)) {
      quotedArticle = { encabezado: paragraph, parrafos: [] };
      section.articulos.push(quotedArticle);
      continue;
    }
    (quotedArticle ?? section).parrafos.push(paragraph);
  }
  return sections;
}

async function requestHtml(url, options = {}) {
  const fetchHtml = () => fetch(url, { ...options, signal: AbortSignal.timeout(20_000) });
  let response = await fetchHtml().catch(() => null);
  if (!response || response.status === 429 || response.status >= 500) {
    await response?.body?.cancel();
    await delay(1_000);
    response = await fetchHtml();
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

function parseDate(value) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value) {
    throw new Error(`Fecha inválida: ${value}. Usa AAAA-MM-DD.`);
  }
  return date.getTime();
}

async function listDay(day, pending) {
  const date = new Date(day).toISOString().slice(0, 10).split("-").reverse().join("/");
  const html = await requestHtml(INDEX, {
    method: "POST",
    headers: { "X-Requested-With": "XMLHttpRequest" },
    body: new URLSearchParams({ cddesde: date, cdhasta: date, btnBuscar: "" }),
  });
  return parseIndex(html, date, pending);
}

function reportFinding(finding) {
  const object = finding.disposiciones.find(({ encabezado }) =>
    /^articulo\s+1\s*[.°º:–-]+\s*objeto\b/.test(normalize(encabezado)),
  );
  return {
    ...finding,
    resumen: object?.parrafos.join(" ") || finding.evidence,
    vigencia: finding.vigencia ?? "Por verificar en el documento oficial",
  };
}

async function main() {
  const { values } = parseArgs({ options: {
    desde: { type: "string" },
    hasta: { type: "string" },
    guardar: { type: "boolean" },
    historial: { type: "boolean" },
    "correo-prueba": { type: "boolean" },
    "correo-automatico": { type: "boolean" },
  } });
  const testEmail = values["correo-prueba"];
  const autoEmail = values["correo-automatico"];
  if (testEmail && (autoEmail || values.historial) || autoEmail && values.historial) {
    throw new Error("Selecciona un solo modo de monitoreo.");
  }
  const mail = testEmail || autoEmail ? emailConfig() : null;
  const startedAt = new Date().toISOString();
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Lima" }).format(new Date());
  const end = parseDate(values.hasta ?? values.desde ?? today);
  const start = values.desde ? parseDate(values.desde) : values.hasta ? end : end - dayMs;
  if (end < start || end - start >= 7 * dayMs) throw new Error("Indica un intervalo de hasta siete días.");

  const sql = values.guardar || values.historial || mail ? await openHistory() : null;
  if (testEmail) {
    const report = await latestReportWithFindings(sql);
    if (!report) throw new Error("Todavía no hay un reporte con hallazgos en Neon.");
    const messageId = await sendReport(mail, report, { test: true });
    console.log(JSON.stringify({ id_reporte: report.id, correo_prueba_id: messageId }));
    return;
  }
  if (values.historial) {
    console.log(JSON.stringify(await listReports(sql), null, 2));
    return;
  }

  const retryDays = sql ? await getPendingDays(sql) : [];
  const retryDates = retryDays.map(({ fecha }) => fecha);
  const days = new Set(retryDates.map(parseDate));
  for (let day = start; day <= end; day += dayMs) days.add(day);

  const publications = new Map();
  for (const { pendientes } of retryDays) {
    for (const { publicacion } of pendientes) {
      if (publicacion) publications.set(publicacion.id, publicacion);
    }
  }
  const scans = new Map();
  for (const day of days) {
    const date = new Date(day).toISOString().slice(0, 10);
    const pending = [];
    scans.set(date, pending);
    try {
      for (const item of await listDay(day, pending)) {
        publications.set(item.id, { ...item, fecha: date });
      }
    } catch (error) {
      pending.push({ reason: error.message });
    }
  }

  const candidates = [...publications.values()].filter(candidate);
  const findings = [];
  for (let index = 0; index < candidates.length; index += 4) {
    await Promise.all(candidates.slice(index, index + 4).map(async (item) => {
      try {
        const html = await requestHtml(`${GAZETTE}/api/visor_html/${item.id}`);
        const finding = classify(item, html);
        if (finding) findings.push(reportFinding(finding));
      } catch (error) {
        scans.get(item.fecha).push({ id: item.id, url: item.url, reason: error.message, publicacion: item });
      }
    }));
  }

  const pending = [...scans].flatMap(([fecha, entries]) => entries.map((entry) => ({ fecha, ...entry })));
  const report = {
    ...(autoEmail ? { correo_pendiente: true } : {}),
    desde: new Date(start).toISOString().slice(0, 10),
    hasta: new Date(end).toISOString().slice(0, 10),
    fechas_reintentadas: retryDates,
    estado: pending.length ? "parcial" : "completo",
    listadas: publications.size,
    ordinarias: [...publications.values()].filter(({ edition }) => edition === "NL").length,
    extraordinarias: [...publications.values()].filter(({ edition }) => edition === "EX").length,
    digitales: [...publications.values()].filter(({ edition }) => edition === "DE").length,
    candidatas: candidates.length,
    hallazgos: findings.sort((a, b) => a.id.localeCompare(b.id)),
    pendientes: pending,
  };
  const result = sql
    ? await saveReport(sql, startedAt, [...scans].map(([fecha, pendientes]) => ({ fecha, pendientes })), report)
    : report;
  console.log(JSON.stringify(result, null, 2));
  if (autoEmail) {
    for (const queued of await pendingEmails(sql)) {
      const messageId = await sendReport(mail, queued);
      if (!messageId) continue;
      await markEmailSent(sql, queued.id, messageId);
      console.log(`Correo aceptado por Resend para el reporte ${queued.id}.`);
    }
  }
  if (pending.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
