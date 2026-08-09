import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/require-auth";
import {
  crearRegistroDirectorio,
  listarDirectorio,
  TIPOS_PROVEEDOR,
  type NuevoDirectorioRegistro,
} from "@/lib/directorio";
import { NeonNotConfiguredError } from "@/lib/neon";

function unauthorized() {
  return NextResponse.json({ error: "No autorizado" }, { status: 401 });
}

function databaseError(error: unknown) {
  if (error instanceof NeonNotConfiguredError) {
    return NextResponse.json(
      { error: "El Directorio aún no está conectado a Neon" },
      { status: 503 },
    );
  }

  console.error("Error de Neon en el Directorio", error);
  return NextResponse.json(
    { error: "No se pudo acceder al Directorio" },
    { status: 500 },
  );
}

export async function GET(request: NextRequest) {
  try {
    requireAuth(request);
  } catch {
    return unauthorized();
  }

  try {
    return NextResponse.json({ registros: await listarDirectorio() });
  } catch (error) {
    return databaseError(error);
  }
}

export async function POST(request: NextRequest) {
  let user;
  try {
    user = requireAuth(request);
  } catch {
    return unauthorized();
  }

  try {
    const body = await request.json();
    const registro: NuevoDirectorioRegistro = {
      empresa: String(body.empresa ?? "").trim(),
      proveedor: String(body.proveedor ?? "").trim() as NuevoDirectorioRegistro["proveedor"],
      direccionFisica: String(body.direccionFisica ?? "").trim(),
      web: String(body.web ?? "").trim(),
      correoElectronico: String(body.correoElectronico ?? "").trim(),
      numero: String(body.numero ?? "").trim(),
      otros: String(body.otros ?? "").trim(),
    };

    if (!registro.empresa || !TIPOS_PROVEEDOR.includes(registro.proveedor)) {
      return NextResponse.json(
        { error: "Empresa y tipo de proveedor son requeridos" },
        { status: 400 },
      );
    }

    if (registro.empresa.length > 200) {
      return NextResponse.json(
        { error: "El nombre de la empresa es demasiado largo" },
        { status: 400 },
      );
    }

    if (registro.numero && !/^\d{9}$/.test(registro.numero)) {
      return NextResponse.json(
        { error: "El número debe contener exactamente 9 dígitos" },
        { status: 400 },
      );
    }

    if (
      registro.correoElectronico &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registro.correoElectronico)
    ) {
      return NextResponse.json(
        { error: "El correo electrónico no es válido" },
        { status: 400 },
      );
    }

    if (registro.web) {
      try {
        const url = new URL(registro.web);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
      } catch {
        return NextResponse.json(
          { error: "La web debe ser una URL válida (https://...)" },
          { status: 400 },
        );
      }
    }

    const creado = await crearRegistroDirectorio(registro, user.id);
    return NextResponse.json({ registro: creado }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
    }
    return databaseError(error);
  }
}
