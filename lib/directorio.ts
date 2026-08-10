import { getNeonSql } from "@/lib/neon";

export const TIPOS_PROVEEDOR = ["Nacional", "Internacional"] as const;

export type TipoProveedor = (typeof TIPOS_PROVEEDOR)[number];

export interface DirectorioRegistro {
  id: string;
  empresa: string;
  proveedor: TipoProveedor;
  direccionFisica: string;
  web: string;
  correoElectronico: string;
  numero: string;
  otros: string;
  createdAt: string;
}

export interface NuevoDirectorioRegistro {
  empresa: string;
  proveedor: TipoProveedor;
  direccionFisica: string;
  web: string;
  correoElectronico: string;
  numero: string;
  otros: string;
}

export async function listarDirectorio(): Promise<DirectorioRegistro[]> {
  const sql = getNeonSql();
  const rows = await sql`
    SELECT
      id::text AS id,
      empresa,
      proveedor,
      COALESCE(direccion_fisica, '') AS "direccionFisica",
      COALESCE(web, '') AS web,
      COALESCE(correo_electronico, '') AS "correoElectronico",
      COALESCE(numero, '') AS numero,
      COALESCE(otros, '') AS otros,
      created_at::text AS "createdAt"
    FROM directorio
    ORDER BY created_at DESC
  `;

  return rows as DirectorioRegistro[];
}

export async function crearRegistroDirectorio(
  registro: NuevoDirectorioRegistro,
  createdBy: string,
): Promise<DirectorioRegistro> {
  const sql = getNeonSql();
  const rows = await sql`
    INSERT INTO directorio (
      empresa,
      proveedor,
      direccion_fisica,
      web,
      correo_electronico,
      numero,
      otros,
      created_by
    ) VALUES (
      ${registro.empresa},
      ${registro.proveedor},
      ${registro.direccionFisica || null},
      ${registro.web || null},
      ${registro.correoElectronico || null},
      ${registro.numero || null},
      ${registro.otros || null},
      ${createdBy}
    )
    RETURNING
      id::text AS id,
      empresa,
      proveedor,
      COALESCE(direccion_fisica, '') AS "direccionFisica",
      COALESCE(web, '') AS web,
      COALESCE(correo_electronico, '') AS "correoElectronico",
      COALESCE(numero, '') AS numero,
      COALESCE(otros, '') AS otros,
      created_at::text AS "createdAt"
  `;

  return rows[0] as DirectorioRegistro;
}

export async function actualizarRegistroDirectorio(
  id: string,
  registro: NuevoDirectorioRegistro,
): Promise<DirectorioRegistro | null> {
  const sql = getNeonSql();
  const rows = await sql`
    UPDATE directorio
    SET
      empresa = ${registro.empresa},
      proveedor = ${registro.proveedor},
      direccion_fisica = ${registro.direccionFisica || null},
      web = ${registro.web || null},
      correo_electronico = ${registro.correoElectronico || null},
      numero = ${registro.numero || null},
      otros = ${registro.otros || null}
    WHERE id = ${id}
    RETURNING
      id::text AS id,
      empresa,
      proveedor,
      COALESCE(direccion_fisica, '') AS "direccionFisica",
      COALESCE(web, '') AS web,
      COALESCE(correo_electronico, '') AS "correoElectronico",
      COALESCE(numero, '') AS numero,
      COALESCE(otros, '') AS otros,
      created_at::text AS "createdAt"
  `;

  return (rows[0] as DirectorioRegistro | undefined) ?? null;
}

export async function eliminarRegistroDirectorio(id: string): Promise<boolean> {
  const sql = getNeonSql();
  const rows = await sql`
    DELETE FROM directorio
    WHERE id = ${id}
    RETURNING id
  `;

  return rows.length > 0;
}
