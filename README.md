This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Monitoreo de El Peruano

```powershell
npm run monitoreo:detectar -- --desde 2026-08-22 --hasta 2026-08-22
```

Con una sola fecha se consulta ese día. Sin fechas se consulta hoy y ayer en
hora de Perú. El intervalo máximo por ejecución es de siete días.

El JSON incluye el conteo por edición, las candidatas, los hallazgos con
evidencia y enlaces oficiales y las fichas o documentos pendientes. Si hay
pendientes, el proceso devuelve el estado `parcial` y el código de salida 1.
Se puede repetir la consulta con las mismas fechas.

El filtro inicial aplica reglas a los metadatos y examina el texto del visor
oficial para las candidatas, incluidas las publicaciones del Ministerio
Público con títulos genéricos. Los candidatos sin HTML verificable quedan
pendientes de revisión.

Para guardar un reporte y el historial en Neon, configura `DATABASE_URL`
en `.env.local` o en el entorno y ejecuta:

```powershell
npm run monitoreo:reporte -- --desde 2026-08-22
npm run monitoreo:reporte -- --historial
```

La primera ejecución crea las tablas del monitoreo. El reporte guarda solo
los hallazgos nuevos por identificador oficial e indica cuántos ya estaban
registrados. Cada ejecución también reintenta hasta siete fechas pendientes,
además del intervalo solicitado. `--historial` muestra los últimos diez
reportes guardados. El resumen toma su evidencia del texto oficial. Cuando se
detecta una cláusula expresa de vigencia se muestra su texto. En los demás
casos se marca para verificación. La detección de artículos es orientativa.

### Correo de prueba y revisiones programadas

El remitente predeterminado es `Monitoreo UFEC <alertas@avisos.jtalledo.com>`.
El subdominio de envío se verifica en Resend con el DNS de `jtalledo.com`.
El envío de prueba se ejecuta desde la terminal local y solo requiere
conexión a Neon, El Peruano y Resend.

1. Agrega el subdominio en **Resend → Domains**. Usa **Sign in to Cloudflare**
   o copia los registros de envío que muestra Resend en el panel **DNS** de la
   zona correspondiente. Deja los CNAME en **DNS only**.
2. Pulsa **Verify DNS Records** en Resend y espera el estado **Verified**.
3. Guarda una clave de envío de Resend y el remitente verificado en `.env.local`:

```dotenv
RESEND_API_KEY=
MONITOREO_FROM="Monitoreo UFEC <alertas@avisos.jtalledo.com>"
```

```powershell
npm run monitoreo:correo:prueba
npm run monitoreo:correo:prueba -- --desde 2026-11-08
```

Se envía el último reporte con hallazgos guardado en Neon a
`jesus9124.code@gmail.com`, con asunto marcado como prueba. Este comando no cambia
el estado del reporte histórico.

El workflow de GitHub Actions programa las revisiones a las 06:10 y 18:10
en `America/Lima`. Después de confirmar la prueba, configura los secretos
`DATABASE_URL` y `RESEND_API_KEY` y la variable `MONITOREO_FROM` en el repositorio.
El workflow debe estar en la rama predeterminada. Con `MONITOREO_AUTOMATICO=true`
el trabajo queda habilitado. GitHub puede retrasar una ejecución programada.

Las revisiones con hallazgos nuevos dejan el correo pendiente en Neon hasta
que Resend lo acepta. El correo adjunta un PDF del reporte con las disposiciones
pertinentes y las negritas del visor oficial. Para generar el PDF localmente,
instala ReportLab (`python -m pip install reportlab==4.4.4`). Si tu ejecutable
de Python tiene otra ruta, configura `MONITOREO_PYTHON` en `.env.local`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
