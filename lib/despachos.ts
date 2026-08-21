export const DESPACHO_OPTIONS = [
  { id: "primera-fiscalia-1", label: "1er Despacho de la Primera Fiscalía Corporativa Especializada en Ciberdelincuencia de Lima Centro" },
  { id: "primera-fiscalia-2", label: "2do Despacho de la Primera Fiscalía Corporativa Especializada en Ciberdelincuencia de Lima Centro" },
  { id: "primera-fiscalia-3", label: "3er Despacho de la Primera Fiscalía Corporativa Especializada en Ciberdelincuencia de Lima Centro" },
  { id: "primera-fiscalia-4", label: "4to Despacho de la Primera Fiscalía Corporativa Especializada en Ciberdelincuencia de Lima Centro" },
  { id: "primera-fiscalia-5", label: "5to Despacho de la Primera Fiscalía Corporativa Especializada en Ciberdelincuencia de Lima Centro" },
  { id: "unidad-fiscal-nacional", label: "Unidad Fiscal Especializada en Ciberdelincuencia del Ministerio Público con competencia nacional" },
  { id: "segunda-fiscalia-1", label: "1er Despacho de la Segunda Fiscalía Corporativa Especializada en Ciberdelincuencia de Lima Centro" },
  { id: "segunda-fiscalia-2", label: "2do Despacho de la Segunda Fiscalía Corporativa Especializada en Ciberdelincuencia de Lima Centro" },
  { id: "segunda-fiscalia-3", label: "3er Despacho de la Segunda Fiscalía Corporativa Especializada en Ciberdelincuencia de Lima Centro" },
  { id: "segunda-fiscalia-4", label: "4to Despacho de la Segunda Fiscalía Corporativa Especializada en Ciberdelincuencia de Lima Centro" },
  { id: "segunda-fiscalia-5", label: "5to Despacho de la Segunda Fiscalía Corporativa Especializada en Ciberdelincuencia de Lima Centro" },
] as const;

export const DESPACHOS = DESPACHO_OPTIONS.map((despacho) => despacho.label);

export function getDespachoId(label?: string): string | undefined {
  return DESPACHO_OPTIONS.find((despacho) => despacho.label === label)?.id;
}

export function isDespachoId(id: string): boolean {
  return DESPACHO_OPTIONS.some((despacho) => despacho.id === id);
}
