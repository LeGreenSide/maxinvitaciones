# Max Invitaciones

Sitio de invitaciones digitales animadas para cumpleaños infantiles: catálogo de diseños por personaje, personalización con el nombre y la edad, y entrega en video vertical listo para compartir por WhatsApp.

**Sitio en producción → [www.maxinvitaciones.cl](https://www.maxinvitaciones.cl)**

## Stack

| | |
|---|---|
| **Astro 7** | Sitio estático con islas de React |
| **React 19** | Carruseles y componentes interactivos |
| **Tailwind CSS 4** | Sistema de estilos |
| **Remotion** | Render programático de los videos de muestra |

## Qué incluye

- **Catálogo desacoplado**: los 13 diseños se definen en `src/data/invitations.json`, cada uno con su video vertical (720×1280), su póster y el color de fondo de la tarjeta. Agregar una invitación es agregar una entrada, sin tocar componentes.
- **Islas de React**: solo los carruseles y el botón de WhatsApp se hidratan; el resto del sitio se sirve como HTML estático.
- **SEO técnico**: sitemap generado con `@astrojs/sitemap`, metadatos por página y datos estructurados JSON-LD en el layout base.
- **Pagos**: flujo nacional e internacional, con integración de PayPal para compras desde el extranjero.
- **Responsivo**, diseñado primero para móvil, que es desde donde llega la mayoría del tráfico.

## Desarrollo

```bash
npm install
npm run dev
```

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo en `localhost:4321` |
| `npm run build` | Compila el sitio a `dist/` |
| `npm run preview` | Sirve la build de producción localmente |
| `npm run mockups` | Renderiza los mockups de muestra con Remotion |

## Pagos con PayPal

El Worker `worker/index.js` atiende las rutas `/api/paypal/*` y deja el resto al sitio estático de `dist/`.
El precio de cada pago se calcula en el servidor a partir del id del diseño (`src/data/invitations.json` y `src/data/pricing.js`),
y `/verificar?id=<ID>` consulta un pago directamente en PayPal.

Configura en Cloudflare (Workers & Pages → maxinvitaciones → Settings → Variables and Secrets), marcando **Production** y **Previews**:

| Variable | Valor |
|---|---|
| `PAYPAL_CLIENT_ID` | Client ID de la app REST de PayPal |
| `PAYPAL_CLIENT_SECRET` | Secret de la misma app (siempre como Secret) |
| `PAYPAL_ENV` | `sandbox` para pruebas, `live` para cobrar |

Sin estas variables, el formulario de pedido funciona sin el paso de pago. Las vistas previas toman las variables
al publicarse, así que después de cambiarlas hace falta una nueva publicación para verlas ahí.

## Estructura

```
src/
  components/   Componentes Astro e islas de React
  data/         Catálogo, rubros, precios, contacto y preguntas frecuentes
  layouts/      Layout base con SEO, metadatos y JSON-LD
  pages/        Páginas del sitio
  styles/       Estilos globales
public/         Videos, pósters e imágenes del catálogo
worker/         Worker de Cloudflare con la API de pagos de PayPal
remotion/       Composiciones de Remotion para los videos de muestra
scripts/        Script de render de mockups
```

---

Desarrollado por **Lester Aguilar Venegas** — [LinkedIn](https://www.linkedin.com/in/lester-aguilar)
