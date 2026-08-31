import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/require-auth";
import { scanTemplatesForContext } from "@/lib/templates";
import { selectOptions } from "@/lib/select-options";
import {
  DATE_FORM_MARKERS,
  HIDDEN_FORM_MARKERS,
  READ_ONLY_INPUT_MARKERS,
} from "@/lib/form-marker-config";
import {
  resolveTemplateContext,
  TemplateAccessError,
} from "@/lib/template-access";

export async function GET(request: NextRequest) {
  let auth;
  try {
    auth = requireAuth(request);
  } catch {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const menuId = request.nextUrl.searchParams.get("menu") || "";
    const submenuId = request.nextUrl.searchParams.get("submenu") || "";
    const buttonId = request.nextUrl.searchParams.get("button") || "";
    const requestedDespachoId =
      request.nextUrl.searchParams.get("despacho") || undefined;
    const context = await resolveTemplateContext(
      auth,
      menuId,
      submenuId,
      buttonId,
      requestedDespachoId,
    );
    const templates = scanTemplatesForContext(
      context.despachoId,
      context.menuId,
      context.submenuId,
      context.buttonId,
    );

    const enriched = templates.map((t) => {
      const markerOptions: Record<
        string,
        { label: string; fill: Record<string, string> }[]
      > = {};
      for (const marker of t.markers) {
        if (selectOptions[marker]) {
          markerOptions[marker] = selectOptions[marker];
        }
      }
      return {
        ...t,
        hiddenMarkers: t.markers.filter((marker) =>
          HIDDEN_FORM_MARKERS.has(marker),
        ),
        readOnlyInputMarkers: t.markers.filter((marker) =>
          READ_ONLY_INPUT_MARKERS.has(marker),
        ),
        dateMarkers: t.markers.filter((marker) =>
          DATE_FORM_MARKERS.has(marker),
        ),
        markerOptions:
          Object.keys(markerOptions).length > 0 ? markerOptions : undefined,
      };
    });

    return NextResponse.json({ templates: enriched });
  } catch (error) {
    if (error instanceof TemplateAccessError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Error al cargar las plantillas" },
      { status: 500 },
    );
  }
}
