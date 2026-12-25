import { neon } from "@neondatabase/serverless";

export async function openHistory() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Configura DATABASE_URL para guardar el historial del monitoreo.");
  }
  const sql = neon(process.env.DATABASE_URL);

  await sql.transaction([
    sql`
      CREATE TABLE IF NOT EXISTS monitoreo_el_peruano_publicaciones (
        id text PRIMARY KEY,
        datos jsonb NOT NULL,
        registrada_en timestamptz NOT NULL DEFAULT now()
      )
    `,
    sql`
      CREATE TABLE IF NOT EXISTS monitoreo_el_peruano_dias (
        fecha date PRIMARY KEY,
        revision_iniciada_en timestamptz NOT NULL,
        pendientes jsonb NOT NULL
      )
    `,
    sql`
      CREATE TABLE IF NOT EXISTS monitoreo_el_peruano_reportes (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        creado_en timestamptz NOT NULL DEFAULT now(),
        datos jsonb NOT NULL
      )
    `,
  ]);

  return sql;
}

export async function lastCompleteDay(sql) {
  const [row] = await sql`
    SELECT max(datos->>'hasta') AS fecha FROM monitoreo_el_peruano_reportes
    WHERE datos->>'estado' = 'completo' AND datos ? 'correo_pendiente'
  `;
  return row.fecha;
}

export function getPendingDays(sql) {
  return sql`
    SELECT fecha::text AS fecha, pendientes FROM monitoreo_el_peruano_dias
    WHERE jsonb_array_length(pendientes) > 0
    ORDER BY revision_iniciada_en, fecha
    LIMIT 7
  `;
}

export function listReports(sql) {
  return sql`
    SELECT id::text AS id, creado_en, datos
    FROM monitoreo_el_peruano_reportes ORDER BY id DESC LIMIT 10
  `;
}

export async function latestReportWithFindings(sql) {
  const [row] = await sql`
    SELECT id::text AS id, datos FROM monitoreo_el_peruano_reportes
    WHERE jsonb_array_length(datos->'hallazgos') > 0
    ORDER BY id DESC LIMIT 1
  `;
  return row;
}

export function pendingEmails(sql) {
  return sql`
    SELECT id::text AS id, datos FROM monitoreo_el_peruano_reportes
    WHERE datos @> '{"correo_pendiente":true}'::jsonb
      AND jsonb_array_length(datos->'hallazgos') > 0
    ORDER BY id LIMIT 10
  `;
}

export function markEmailSent(sql, id, messageId) {
  return sql`
    UPDATE monitoreo_el_peruano_reportes
    SET datos = datos || jsonb_build_object(
      'correo_pendiente', false, 'correo_id', ${messageId}::text, 'correo_enviado_en', now()
    )
    WHERE id = ${id}::bigint AND datos @> '{"correo_pendiente":true}'::jsonb
  `;
}

export async function saveReport(sql, startedAt, days, report) {
  const { hallazgos, ...metadata } = report;
  const [saved] = await sql`
    WITH nuevas AS (
      INSERT INTO monitoreo_el_peruano_publicaciones (id, datos)
      SELECT item->>'id', item
      FROM jsonb_array_elements(${JSON.stringify(hallazgos)}::jsonb) AS entry(item)
      ORDER BY item->>'id'
      ON CONFLICT (id) DO NOTHING
      RETURNING datos
    ), dias AS (
      INSERT INTO monitoreo_el_peruano_dias (fecha, revision_iniciada_en, pendientes)
      SELECT fecha, ${startedAt}::timestamptz, pendientes
      FROM jsonb_to_recordset(${JSON.stringify(days)}::jsonb)
        AS revision(fecha date, pendientes jsonb)
      ORDER BY fecha
      ON CONFLICT (fecha) DO UPDATE
        SET revision_iniciada_en = excluded.revision_iniciada_en,
            pendientes = excluded.pendientes
        WHERE monitoreo_el_peruano_dias.revision_iniciada_en <= excluded.revision_iniciada_en
    )
    INSERT INTO monitoreo_el_peruano_reportes (datos)
    SELECT ${JSON.stringify(metadata)}::jsonb || jsonb_build_object(
      'hallazgos', COALESCE(jsonb_agg(datos ORDER BY datos->>'id'), '[]'::jsonb),
      'ya_registradas', ${hallazgos.length}::int - count(*)
    )
    FROM nuevas
    RETURNING id::text AS id, datos
  `;
  return { id_reporte: saved.id, ...saved.datos };
}
