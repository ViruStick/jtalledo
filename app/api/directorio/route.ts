import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAdmin, requireAuth } from "@/lib/require-auth";
import {
  actualizarRegistroDirectorio,
  crearRegistroDirectorio,
  eliminarRegistroDirectorio,
  listarDirectorio,
  TIPOS_PROVEEDOR,
  type NuevoDirectorioRegistro,
} from "@/lib/directorio";
import { NeonNotConfiguredError } from "@/lib/neon";

function unauthorized() {
  return NextResponse.json({ error: "No autorizado" }, { status: 401 });
}

function authorizationError(error: unknown) {
  if (error instanceof AuthError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode },
    );
  }
  return unauthorized();
}

function parseRegistro(body: Record<string, unknown>): NuevoDirectorioRegistro {
  return {
    empresa: String(body.empresa ?? "").trim(),
    proveedor: String(body.proveedor ?? "").trim() as NuevoDirectorioRegistro["proveedor"],
    direccionFisica: String(body.direccionFisica ?? "").trim(),
    web: String(body.web ?? "").trim(),
    correoElectronico: String(body.correoElectronico ?? "").trim(),
    numero: String(body.numero ?? "").trim(),
    otros: String(body.otros ?? "").trim(),
  };
}

function validateRegistro(registro: NuevoDirectorioRegistro) {
  if (!registro.empresa || !TIPOS_PROVEEDOR.includes(registro.proveedor)) {
    return "Empresa y tipo de proveedor son requeridos";
  }
  if (registro.empresa.length > 200) {
    return "El nombre de la empresa es demasiado largo";
  }
  if (registro.numero && !/^\d{9}$/.test(registro.numero)) {
    return "El número debe contener exactamente 9 dígitos";
  }
  if (
    registro.correoElectronico &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registro.correoElectronico)
  ) {
    return "El correo electrónico no es válido";
  }
  if (registro.web) {
    try {
      const url = new URL(registro.web);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error();
    } catch {
      return "La web debe ser una URL válida (https://...)";
    }
  }
  return null;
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
    user = requireAdmin(request);
  } catch (error) {
    return authorizationError(error);
  }

  try {
    const body = await request.json();
    const registro = parseRegistro(body);
    const validationError = validateRegistro(registro);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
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

export async function PUT(request: NextRequest) {
  try {
    requireAdmin(request);
  } catch (error) {
    return authorizationError(error);
  }

  try {
    const body = await request.json();
    const id = String(body.id ?? "");
    if (!/^\d+$/.test(id)) {
      return NextResponse.json({ error: "ID no válido" }, { status: 400 });
    }

    const registro = parseRegistro(body);
    const validationError = validateRegistro(registro);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const actualizado = await actualizarRegistroDirectorio(id, registro);
    if (!actualizado) {
      return NextResponse.json(
        { error: "Empresa no encontrada" },
        { status: 404 },
      );
    }

    return NextResponse.json({ registro: actualizado });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
    }
    return databaseError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    requireAdmin(request);
  } catch (error) {
    return authorizationError(error);
  }

  try {
    const body = await request.json();
    const id = String(body.id ?? "");
    if (!/^\d+$/.test(id)) {
      return NextResponse.json({ error: "ID no válido" }, { status: 400 });
    }

    const eliminado = await eliminarRegistroDirectorio(id);
    if (!eliminado) {
      return NextResponse.json(
        { error: "Empresa no encontrada" },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
    }
    return databaseError(error);
  }
}
