export interface TemplateSubMenu {
  id: string;
  label: string;
  buttons: TemplateButton[];
}

export interface TemplateButton {
  id: string;
  label: string;
}

export interface TemplateMenu {
  id: string;
  label: string;
  submenus: TemplateSubMenu[];
}

export const TEMPLATE_MENUS: TemplateMenu[] = [
  {
    id: "disposiciones",
    label: "Disposiciones",
    submenus: [
      {
        id: "apertura",
        label: "Apertura",
        buttons: [{ id: "previo", label: "Previo" }],
      },
      { id: "ampliacion", label: "Ampliación", buttons: [] },
      { id: "formalizacion", label: "Formalización", buttons: [] },
      { id: "conclusion", label: "Conclusión", buttons: [] },
      {
        id: "archivo",
        label: "Archivo",
        buttons: [
          { id: "archivo", label: "Archivo" },
          { id: "archivo-liminar", label: "Archivo liminar" },
          { id: "consentida", label: "Consentida" },
        ],
      },
      {
        id: "elevacion-actuados",
        label: "Elevación de actuados",
        buttons: [],
      },
      { id: "derivacion", label: "Derivación", buttons: [] },
      { id: "acumulacion", label: "Acumulación", buttons: [] },
      { id: "impulso", label: "Impulso", buttons: [] },
    ],
  },
  {
    id: "requerimientos",
    label: "Requerimientos",
    submenus: [
      {
        id: "detencion-preliminar",
        label: "Detención preliminar",
        buttons: [],
      },
      { id: "prision-preventiva", label: "Prisión preventiva", buttons: [] },
      {
        id: "prolongacion-prision-preventiva",
        label: "Prolongación de prisión preventiva",
        buttons: [],
      },
      {
        id: "levantamiento-comunicaciones",
        label: "Levantamiento del secreto de las comunicaciones",
        buttons: [],
      },
      {
        id: "levantamiento-bancario",
        label: "Levantamiento del secreto bancario",
        buttons: [],
      },
      { id: "acusacion", label: "Acusación", buttons: [] },
      { id: "sobreseimiento", label: "Sobreseimiento", buttons: [] },
      {
        id: "terminacion-anticipada",
        label: "Terminación anticipada",
        buttons: [],
      },
      {
        id: "conclusion-anticipada",
        label: "Conclusión anticipada",
        buttons: [],
      },
    ],
  },
  { id: "providencias", label: "Providencias", submenus: [] },
  { id: "actas", label: "Actas", submenus: [] },
  { id: "declaraciones", label: "Declaraciones", submenus: [] },
  {
    id: "oficios",
    label: "Oficios",
    submenus: [
      {
        id: "oficio-lsc",
        label: "Oficio - LSC",
        buttons: [
          {
            id: "carta-autorizacion",
            label: "Oficio LSC + Carta de autorización",
          },
          { id: "resolucion", label: "Oficio LSC + Resolución" },
        ],
      },
    ],
  },
  {
    id: "ufec",
    label: "UFEC",
    submenus: [
      {
        id: "acompanamiento-tecnico",
        label: "Acompañamiento Técnico",
        buttons: [],
      },
    ],
  },
];

export function getTemplateMenu(menuId: string): TemplateMenu | undefined {
  return TEMPLATE_MENUS.find((menu) => menu.id === menuId);
}

export function getTemplateSubMenu(
  menuId: string,
  submenuId: string,
): TemplateSubMenu | undefined {
  return getTemplateMenu(menuId)?.submenus.find(
    (submenu) => submenu.id === submenuId,
  );
}

export function getTemplateButton(
  menuId: string,
  submenuId: string,
  buttonId: string,
): TemplateButton | undefined {
  return getTemplateSubMenu(menuId, submenuId)?.buttons.find(
    (button) => button.id === buttonId,
  );
}
