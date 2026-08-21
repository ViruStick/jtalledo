import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/require-auth";
import { generateDocument, scanTemplatesForContext } from "@/lib/templates";
import {
  resolveTemplateContext,
  TemplateAccessError,
} from "@/lib/template-access";

export async function POST(request: NextRequest) {
  let auth;
  try {
    auth = requireAuth(request);
  } catch {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { templateId, menu, submenu, button, despacho, formData } =
      await request.json();

    if (!templateId || !menu || !submenu || !button || !formData) {
      return NextResponse.json(
        { error: "Faltan datos para generar el documento" },
        { status: 400 },
      );
    }

    const context = await resolveTemplateContext(
      auth,
      menu,
      submenu,
      button,
      despacho,
    );
    const template = scanTemplatesForContext(
      context.despachoId,
      context.menuId,
      context.submenuId,
      context.buttonId,
    ).find((item) => item.id === templateId);

    if (!template) {
      return NextResponse.json(
        { error: "Plantilla no encontrada o no autorizada" },
        { status: 404 },
      );
    }

    const buffer = generateDocument(template.path, formData);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(template.name)}.docx"`,
      },
    });
  } catch (error) {
    if (error instanceof TemplateAccessError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Error al generar el documento" },
      { status: 500 },
    );
  }
}
