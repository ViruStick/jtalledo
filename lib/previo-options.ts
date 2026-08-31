const FRAUDE_CONTENT = {
  Texto_especifico:
    "No obstante, se advierte que la parte denunciante no ha adjuntado documentación idónea que permita corroborar las operaciones financieras que refiere como no reconocidas, tales como estados de cuenta, reportes de movimientos bancarios, constancias de operaciones, cargos efectuados a tarjetas de crédito o débito, comunicaciones emitidas por las entidades financieras o cualquier otra documentación que permita verificar la existencia, naturaleza y monto de las operaciones cuestionadas. En tal sentido, la información proporcionada resulta insuficiente para orientar adecuadamente los actos de investigación necesarios para el esclarecimiento de los hechos y determinar la eventual configuración del ilícito denunciado.",
  Diligencia_1:
    "Precise la entidad financiera, el número de cuenta y/o cuenta asociada afectada, así como el tipo de tarjeta (débito o crédito, Visa o Mastercard) mediante la cual se habrían efectuado las operaciones no reconocidas.",
  Diligencia_2:
    "De ser el caso, remita los estados de cuenta, reportes de movimientos, constancias de operaciones, cargos efectuados a tarjetas de crédito o débito, comunicaciones emitidas por la entidad financiera u otra documentación en la que consten los montos, fechas, horas y establecimientos donde se registraron las operaciones cuestionadas.",
  Diligencia_3:
    "Precise si las operaciones no reconocidas corresponden a consumos en establecimientos comerciales, retiros de dinero, transferencias, pagos mediante billeteras digitales u otra modalidad, indicando, de ser posible, el nombre del establecimiento o destinatario de cada operación.",
  Diligencia_4:
    "Informe si formuló reclamo o procedimiento de desconocimiento de operaciones ante la entidad financiera correspondiente, precisando el estado del trámite y adjuntando copia de la documentación emitida durante dicho procedimiento, de contar con ella.",
  Diligencia_5:
    "Indique si ha formulado denuncia policial o denuncia fiscal por los mismos hechos, precisando la autoridad competente, la fecha y el número de denuncia o carpeta fiscal, de ser el caso.",
  Diligencia_6:
    "Remita, de ser posible, las constancias de bloqueo de tarjetas o cuentas, así como las comunicaciones efectuadas con la entidad financiera el día de los hechos, indicando la hora aproximada en que solicitó el bloqueo.",
};

const SUPLANTACION_CONTENT = {
  Texto_especifico:
    "No obstante, no se cuenta con información que permita determinar el alcance de la utilización indebida de la cuenta de WhatsApp del denunciante, la identidad de las personas que habrían recibido los mensajes enviados desde dicha cuenta, el contenido íntegro de las comunicaciones remitidas ni las consecuencias concretas derivadas de dicha conducta, incluyendo la eventual existencia de personas que hubieran efectuado depósitos, transferencias o cualquier otra disposición patrimonial inducida por los mensajes enviados desde la cuenta comprometida. Tales circunstancias resultan relevantes para establecer la configuración del ilícito denunciado y determinar si los hechos podrían encontrarse vinculados además a otros delitos de naturaleza patrimonial o informática.",
  Diligencia_1:
    "Precise la identidad, número telefónico y demás datos de contacto de las personas que habrían recibido mensajes enviados desde su cuenta de WhatsApp luego de que terceros tomaran control de la misma, indicando además la fecha aproximada en que recibieron dichos mensajes.",
  Diligencia_2:
    "Indique si alguno de sus contactos efectuó depósitos, transferencias o cualquier entrega de dinero como consecuencia de los mensajes recibidos; de ser así, identifique plenamente a dichas personas (nombres completos, números telefónicos y demás datos de contacto disponibles) y adjunte la documentación correspondiente.",
  Diligencia_3:
    "Remita las capturas de pantalla de las conversaciones, mensajes, solicitudes de dinero, alertas de seguridad de WhatsApp o cualquier otro registro digital relacionado con los hechos denunciados que obren en su poder.",
  Diligencia_4:
    "Precise quién le proporcionó la información relativa a la cuenta BBVA N.° 0011-0827-0200757625 y a la identidad de Ricardo Leonardo Bravo Tarazón, adjuntando las capturas de pantalla, mensajes, comprobantes o cualquier otro medio que sustente dicha información.",
  Diligencia_5:
    "Indique si logró recuperar el acceso a su cuenta de WhatsApp, precisando la fecha y la forma en que ello ocurrió; asimismo, informe si actualmente conserva acceso al historial de conversaciones relacionadas con los hechos denunciados.",
  Diligencia_6:
    "Indique si formuló denuncias, reclamos o comunicaciones ante la empresa operadora de telefonía, WhatsApp, entidades financieras o cualquier otra institución vinculada a los hechos denunciados, adjuntando la documentación correspondiente.",
};

function option(
  number: string,
  delito: string,
  contra: string,
  content = FRAUDE_CONTENT,
) {
  return {
    label: `${number}. ${delito}`,
    fill: { DELITO: delito, Contra: contra, ...content },
  };
}

export const previoDelitoOptions = [
  option("1", "Acceso ilícito", "datos y sistemas informáticos"),
  option(
    "2",
    "Atentado a la integridad de datos informáticos",
    "datos y sistemas informáticos",
  ),
  option(
    "3",
    "Atentado a la integridad de sistemas informáticos",
    "datos y sistemas informáticos",
  ),
  option(
    "4",
    "Proposiciones a niños, niñas y adolescentes con fines sexuales por medios tecnológicos",
    "la indemnidad y libertad sexuales",
  ),
  option(
    "5",
    "Chantaje sexual con materiales elaborados o modificados por medios digitales o tecnológicos",
    "la indemnidad y libertad sexuales",
  ),
  option(
    "6",
    "Interceptación de datos informáticos",
    "la intimidad y el secreto de las comunicaciones",
  ),
  option("7", "Fraude informático", "el patrimonio"),
  option("8", "Préstamos informáticos extorsivos", "el patrimonio"),
  option("9", "Estafa agravada", "el patrimonio"),
  option(
    "10",
    "Suplantación de identidad",
    "la fe pública",
    SUPLANTACION_CONTENT,
  ),
  option(
    "11",
    "Activación de una SIM Card o de una línea de servicio móvil sin consentimiento del titular",
    "la fe pública",
  ),
  option("12", "Abuso de mecanismos y dispositivos informáticos", "XXX"),
  option(
    "13",
    "Adquisición, posesión y tráfico ilícito de datos informáticos",
    "XXX",
  ),
];
