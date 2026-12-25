import { parseArgs } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import {
  getPendingDays, latestReportWithFindings, listReports, markEmailSent,
  openHistory, pendingEmails, saveReport, lastCompleteDay,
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

function plain(html, trim = true) {
  const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ordm: "º", deg: "°", ndash: "–", mdash: "—" };
  const value = html
    .replace(/<br\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
      if (!code.startsWith("#")) return entities[code] ?? entity;
      const point = code[1]?.toLowerCase() === "x"
        ? Number.parseInt(code.slice(2), 16)
        : Number(code.slice(1));
      return point <= 0x10ffff ? String.fromCodePoint(point) : entity;
    })
    .replace(/\s+/g, " ");
  return trim ? value.trim() : value;
}

const normalize = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const amendment = /\b(?:modificacion|incorporacion|derogacion|sustitucion|supresion|adicion)\s+(?:de\b|del\b|al\b)|\b(?:modifican?|incorporan?|derogan?|sustituyen?|suprimen?|adicionan?)\s+(?:(?:el|la|los|las|un|una)\s+)?(?:articulos?|numerales?|literales?|parrafos?|incisos?|disposiciones?|capitulos?|titulos?)\b/;

function boldStyles(html) {
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)];
  return new Set(styles.flatMap(([, css]) =>
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selector, declarations]) =>
      /font-weight\s*:\s*(?:bold|[6-9]00)\b/i.test(declarations)
        ? selector.split(",").flatMap((part) => {
          const name = part.trim().match(/^(?:span|p|li|h[1-6])?\.([\w-]+)$/i)?.[1];
          return name ? [name] : [];
        })
        : [],
    ),
  ));
}

function textRuns(markup, styles, initialBold) {
  const stack = [];
  const runs = [];
  let space = false;
  for (const token of markup.match(/<[^>]+>|[^<]+/g) ?? []) {
    if (/^<br\b/i.test(token)) {
      space = true;
    } else if (token.startsWith("</")) {
      const tag = token.match(/^<\/([\w-]+)/)?.[1]?.toLowerCase();
      const index = stack.findLastIndex((entry) => entry.tag === tag);
      if (index >= 0) stack.length = index;
    } else if (token.startsWith("<")) {
      const tag = token.match(/^<([\w-]+)/)?.[1]?.toLowerCase();
      if (tag && !/\/>$/.test(token) && !["img", "hr", "wbr"].includes(tag)) {
        stack.push({ tag, bold: isBold(token, styles) });
      }
    } else {
      const text = plain(token, false);
      if (text.trim()) {
        const bold = initialBold || stack.some((entry) => entry.bold);
        const value = (runs.length && (space || text.startsWith(" ")) ? " " : "") + text.trim();
        const last = runs.at(-1);
        if (last?.bold === bold) last.text += value;
        else runs.push({ text: value, bold });
      }
      space = text.endsWith(" ");
    }
  }
  return runs;
}

function isBold(tag, styles) {
  const classes = tag.match(/\bclass\s*=\s*["']([^"']*)/i)?.[1].split(/\s+/) ?? [];
  return /^<(?:b|strong)(?:\s|>)/i.test(tag) ||
    /\bstyle\s*=\s*["'][^"']*font-weight\s*:\s*(?:bold|[6-9]00)\b/i.test(tag) ||
    classes.some((name) => styles.has(name));
}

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

const telecom = /\b(?:trazabilidad|numeracion|identificador|conservacion de datos|registro de comunicaciones)\b.*\b(?:llamadas|mensajes de texto|telecomunicaciones|comunicaciones)|\b(?:llamadas|mensajes de texto|telecomunicaciones)\b.*\b(?:trazabilidad|numeracion|identificador|conservacion de datos)\b/;

function candidate({ issuer, heading, title }) {
  const subject = normalize(title);
  return !draft.test(subject) && (
    fiscalIssuer.test(normalize(issuer)) || /-mp-fn\b/.test(normalize(heading)) ||
    /^(?:ley|decreto legislativo|resolucion legislativa|fe de erratas)\b/.test(normalize(heading)) ||
    fiscalOffice.test(subject) || cybercrime.test(subject) || criminalLaw.test(subject) || telecom.test(subject)
  );
}

function classify(publication, html) {
  const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1];
  if (!body?.includes(`id="x${publication.id}"`)) {
    throw new Error("El visor no devolvió el cuerpo oficial de esta publicación");
  }
  const styles = boldStyles(html);
  const formatting = new Map();
  const paragraphs = [...body.matchAll(/(<(p|li|h[1-6])\b[^>]*>)([\s\S]*?)<\/\2>/gi)]
    .map(([, tag, , content]) => {
      const runs = textRuns(content, styles, isBold(tag, styles));
      const text = runs.map((run) => run.text).join("");
      if (runs.some((run) => run.bold)) formatting.set(text, runs);
      return text;
    }).filter(Boolean);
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
      negritas: sectionFormatting(relevantSections, formatting),
    };
  }

  if (telecom.test(topic) && /\baprueba el reglamento\b/.test(topic)) {
    const start = paragraphs.findIndex((line) => /^articulo 1[.:\-– ]+objeto\b/.test(normalize(line)));
    if (start < 0) throw new Error("Reglamento pendiente de revisión en el PDF oficial");
    const rules = extractSections(paragraphs.slice(start)).filter(({ encabezado }) =>
      /^articulo \d+[.:\-– ]+.*(?:numeracion|identificador|bloqueo|reporte de informacion|conservacion de la informacion|trazabilidad)/.test(normalize(encabezado)),
    );
    if (!rules.length) throw new Error("No se identificaron los artículos del reglamento");
    return {
      ...publication, category: "Telecomunicaciones · Nuevo reglamento",
      evidence: rules[0].encabezado, disposiciones: rules,
      negritas: sectionFormatting(rules, formatting),
      resumen: rules.map(({ encabezado }) => encabezado).join("\n"),
    };
  }
  const changes = disposiciones.filter(({ encabezado, parrafos }) => {
    const heading = normalize(encabezado);
    return /^disposicion(?:es)? complementaria(?:s)? (?:modificatoria|derogatoria|incorporatoria)\w*/.test(heading) ||
      amendment.test(heading) || parrafos.some((line) => /^(?:se\s+)?(?:modific|incorpor|derog|sustitu|suprim|adicion)/.test(normalize(line)) && amendment.test(normalize(line)));
  });
  if (!changes.length) return null;
  for (const [pattern, category] of [[cybercrime, "Ciberdelincuencia"], [criminalLaw, "Normativa penal y procesal penal"], [telecom, "Telecomunicaciones"]]) {
    if (pattern.test(topic) || pattern.test(relevantText)) {
      const object = disposiciones.find(({ encabezado }) =>
        /^articulo\s+(?:1|unico)\s*[.°º:–-]+\s*objeto\b/.test(normalize(encabezado)),
      );
      const resumen = object?.parrafos.join(" ");
      return { ...publication, category, evidence: changes[0].encabezado, vigencia, resumen,
        disposiciones: changes, negritas: sectionFormatting(changes, formatting) };
    }
  }
  return null;
}

function sectionFormatting(sections, formatting) {
  const lines = sections.flatMap(({ encabezado, parrafos, articulos }) => [
    encabezado, ...parrafos, ...articulos.flatMap((article) => [article.encabezado, ...article.parrafos]),
  ]);
  return Object.fromEntries(lines.filter((line) => formatting.has(line))
    .map((line) => [line, formatting.get(line)]));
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
  return {
    ...finding,
    resumen: finding.resumen || finding.disposiciones.map(({ encabezado }) => encabezado).join("\n"),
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
  let start = values.desde ? parseDate(values.desde) : values.hasta ? end : end - dayMs;
  if (end < start || end - start >= 7 * dayMs) throw new Error("Indica un intervalo de hasta siete días.");

  const datedTest = testEmail && (values.desde || values.hasta);
  const sql = !datedTest && (values.guardar || values.historial || mail) ? await openHistory() : null;
  if (testEmail && !datedTest) {
    const report = await latestReportWithFindings(sql);
    if (!report) throw new Error("Todavía no hay un reporte con hallazgos en Neon.");
    const findings = await Promise.all(report.datos.hallazgos.map(async (item) => {
      const html = await requestHtml(`${GAZETTE}/api/visor_html/${item.id}`);
      const finding = classify(item, html);
      return finding && reportFinding(finding);
    }));
    report.datos.hallazgos = findings.filter(Boolean);
    if (!report.datos.hallazgos.length) throw new Error("El reporte histórico no tiene disposiciones pertinentes con el filtro actual.");
    const messageId = await sendReport(mail, report, { test: true });
    console.log(JSON.stringify({ id_reporte: report.id, correo_prueba_id: messageId }));
    return;
  }
  if (values.historial) {
    console.log(JSON.stringify(await listReports(sql), null, 2));
    return;
  }

  const retryDays = sql && !values.desde && !values.hasta ? await getPendingDays(sql) : [];
  const lastComplete = autoEmail && !values.desde && !values.hasta ? await lastCompleteDay(sql) : null;
  if (lastComplete) start = Math.min(start, parseDate(lastComplete));
  else if (autoEmail && retryDays.length) {
    start = Math.min(start, ...retryDays.map(({ fecha }) => parseDate(fecha)));
  }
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
  if (datedTest) {
    if (!report.hallazgos.length) throw new Error("No hay hallazgos para enviar en la fecha indicada.");
    const messageId = await sendReport(mail, { id: "prueba-fecha", datos: report }, { test: true });
    console.log(JSON.stringify({ fecha: report.hasta, correo_prueba_id: messageId }));
    return;
  }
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
