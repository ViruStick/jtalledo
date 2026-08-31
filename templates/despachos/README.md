# Plantillas por despacho

Cada despacho usa su identificador de `lib/despachos.ts` como carpeta. Dentro se
repite la ruta del menú, submenú y botón definida en
`lib/template-navigation.ts`.

Ejemplos:

```text
despachos/primera-fiscalia-1/disposiciones/archivo/archivo/Mi plantilla.docx
despachos/primera-fiscalia-1/disposiciones/archivo/archivo-liminar/Mi plantilla.docx
despachos/primera-fiscalia-1/disposiciones/archivo/consentida/Mi plantilla.docx
despachos/primera-fiscalia-1/oficios/oficio-lsc/carta-autorizacion/Mi oficio.docx
despachos/segunda-fiscalia-2/oficios/oficio-lsc/resolucion/Otro oficio.docx
```

Distribución actual:

```text
despachos/
├── unidad-fiscal-nacional/
│   └── disposiciones/
│       └── archivo/
│           └── archivo/
│               └── 8591-2024 ARCHIVO SUPLANTACION SI DECLARO NO HAY PERJUICIO - INCONCURRENCIA.docx
└── primera-fiscalia-5/
    ├── disposiciones/
    │   └── apertura/
    │       └── previo/
    │           └── CF 1605-2026 Previo.docx
    └── oficios/
        └── oficio-lsc/
            ├── carta-autorizacion/
            │   └── OFICIO LSC + CARTA DE AUTORIZACIÓN.docx
            └── resolucion/
                └── OFICIO LSC + RESOLUCION.docx
```

El botón se registra una sola vez en `lib/template-navigation.ts`. El nombre del
archivo Word puede ser diferente para cada despacho, porque la relación se hace
mediante la carpeta del botón.

Para crear un nuevo submenú o botón, primero se agrega una entrada a
`lib/template-navigation.ts` y después se crea la carpeta usando los mismos
identificadores dentro de cada despacho que tenga esa plantilla.
