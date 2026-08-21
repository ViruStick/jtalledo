import { AuthTokenPayload } from "./require-auth";
import { findUserById } from "./db";
import { getDespachoId, isDespachoId } from "./despachos";
import { getTemplateButton } from "./template-navigation";

export class TemplateAccessError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "TemplateAccessError";
  }
}

export async function resolveTemplateContext(
  auth: AuthTokenPayload,
  menuId: string,
  submenuId: string,
  buttonId: string,
  requestedDespachoId?: string,
) {
  if (!getTemplateButton(menuId, submenuId, buttonId)) {
    throw new TemplateAccessError("Menú, submenú u opción no válida", 400);
  }

  if (auth.role === "admin") {
    if (!requestedDespachoId || !isDespachoId(requestedDespachoId)) {
      throw new TemplateAccessError("Selecciona un despacho fiscal válido", 400);
    }
    return { despachoId: requestedDespachoId, menuId, submenuId, buttonId };
  }

  const user = await findUserById(auth.id);
  const despachoId = getDespachoId(user?.despachoFiscal);
  if (!despachoId) {
    throw new TemplateAccessError(
      "El usuario no tiene un despacho fiscal asignado",
      403,
    );
  }

  return { despachoId, menuId, submenuId, buttonId };
}
