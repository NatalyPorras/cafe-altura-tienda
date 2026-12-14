# Café Altura · Tienda en línea

Tienda en línea de una tostadora de café peruano de especialidad: catálogo con filtros y búsqueda, carrito que se guarda, pagos de prueba (Stripe o simulado) y un panel para manejar pedidos, productos y stock. Café Altura es una marca inventada y **no se cobra dinero real**.

## Demo

- Web: https://cafe-altura-tienda.vercel.app
- Panel: https://cafe-altura-tienda.vercel.app/panel/entrar · el botón de prueba llena el correo y la contraseña
- API: https://cafe-altura-api-production.up.railway.app/health

| Usuario               | Contraseña         | Qué ve                                    |
| --------------------- | ------------------ | ----------------------------------------- |
| `admin@cafealtura.pe` | `altura-demo-2026` | Todo el panel: pedidos, productos, ventas |

**Puedes comprar de principio a fin:** la demo usa un pago simulado que no pide tarjeta. Al confirmarlo, el pedido pasa a «Pagado», baja el stock y aparece en el panel. El panel es público, así que no pongas datos reales: el formulario tiene un botón que lo llena con datos de ejemplo. El pago con Stripe también está en el código, cubierto por tests con Stripe simulado; se activa al poner sus claves. Ver [Pagos de prueba](#pagos-de-prueba).

Los datos vuelven a los de ejemplo cada madrugada (4:00, hora de Lima), así que puedes comprar, cambiar precios y mover pedidos sin miedo. La API corre en un plan gratis: si se durmió, la primera carga puede tardar unos segundos.

Los correos salen por Resend sin dominio propio, así que solo llegan al correo de la cuenta de Resend. A cualquier otro correo, el aviso no llega.

## Video

[![Video de la demo: un pedido confirmado desde el celular](docs/video/portada.jpg)](docs/video/cafe-altura-demo.mp4)

52 segundos, sin sonido, grabados en una copia local con los datos de ejemplo: una compra desde el celular con el pago simulado, el pedido que llega al panel ya pagado y el stock que baja de 5 a 4. Haz clic en la imagen para verlo.

## Capturas

![Portada en escritorio con los productos favoritos](docs/capturas/escritorio-portada.jpg)

| Catálogo en el celular                                                                                       | Resumen del panel                                                                    |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| <img src="docs/capturas/celular-tienda.jpg" alt="Catálogo con filtros y búsqueda en el celular" width="300"> | ![Resumen del panel con ventas, pedidos y stock](docs/capturas/escritorio-panel.jpg) |

## Qué hace

**Para el cliente**, sin crear cuenta:

- Catálogo por categoría (café en grano, café molido, accesorios) con búsqueda que ignora tildes y mayúsculas.
- Cada producto tiene sus variantes (peso y molido, o color y tamaño) con su precio y su stock; avisa cuando quedan pocas unidades.
- Carrito que se guarda en el navegador y se sincroniza entre pestañas, con el envío gratis a la vista desde S/ 150.
- Pago en Stripe Checkout, en soles y en español, o en una página de pago simulado si no hay clave de Stripe. Al volver, la página del pedido espera la confirmación del pago y llega un correo con el resumen.

**Para la tienda**, en `/panel`:

- Resumen: ventas y pedidos del mes, pedidos por preparar, ventas de los últimos 14 días y variantes con poco stock.
- Pedidos: filtro por estado, búsqueda y avance de «Pagado» a «En preparación», «Enviado» y «Entregado». Al enviarlo, el cliente recibe un correo.
- Productos, variantes, stock y fotos. Los cambios se ven en la tienda al momento.

**Reglas que cuida el backend:**

- Los precios y el stock siempre salen de la base de datos, nunca del navegador.
- Con Stripe, el pedido pasa a pagado solo cuando llega su aviso firmado (webhook), y el stock baja en ese momento. Cada aviso se procesa una sola vez, aunque Stripe lo mande dos veces o dos lleguen juntos.
- Si alguien compra las últimas unidades mientras otra persona paga, el stock queda en 0 (nunca negativo) y el panel lo muestra para reponer.
- Límite de peticiones por persona: 5 intentos de inicio de sesión y 10 checkouts por minuto.

## Tecnologías

| Parte      | Elección                                                                       |
| ---------- | ------------------------------------------------------------------------------ |
| Web        | Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, Zustand |
| API        | NestJS 12, Prisma 7, PostgreSQL                                                |
| Pagos      | Stripe Checkout en modo prueba, o pago simulado (no cobran dinero)             |
| Validación | zod, en los formularios y en la API                                            |
| Correo     | Resend o SMTP (Nodemailer)                                                     |
| Tests      | Vitest                                                                         |
| Monorepo   | npm workspaces: `apps/web` y `apps/api`                                        |

## Cómo correrlo en local

Necesitas Node.js 22.18 o más nuevo.

```bash
npm install
cp .env.example .env
npm run db:local      # levanta PostgreSQL sin instalar nada e imprime la URL
```

Pega en `DATABASE_URL` del `.env` la URL que imprimió el comando anterior y luego:

```bash
npm run db:migrate    # crea las tablas
npm run db:seed       # carga productos, variantes, pedidos y el usuario de prueba
npm run dev           # API en http://localhost:4000 y web en http://localhost:3000
```

Las fotos de los productos son de [Pexels](https://www.pexels.com/license/) (uso libre) y están en `apps/api/prisma/fotos`. El seed las carga en la base de datos; para volver a descargarlas: `node apps/api/scripts/descargar-fotos.mjs`.

El seed crea el usuario `admin@cafealtura.pe` con la contraseña de `SEED_PASSWORD` (por defecto `altura-demo-2026`). Con él se entra al panel en `/panel`.

## Pagos de prueba

Hay dos formas de pagar y **ninguna cobra dinero real**. `GET /checkout/mode` dice cuál está activa.

### Pago simulado

Es el que usa la demo. Se activa con `DEMO_PAYMENTS=true` y solo si no hay `STRIPE_SECRET_KEY`: con clave, siempre manda Stripe. En lugar de ir a Stripe, la compra pasa por `/pago-demo`, que muestra el pedido y un botón para confirmarlo, sin pedir tarjeta. Al confirmarlo corre el mismo código que con Stripe: marca el pedido como pagado una sola vez, baja el stock y envía el correo. No sirve para una tienda real.

### Stripe en modo prueba

Para comprar, usa la tarjeta de prueba de Stripe:

| Dato   | Valor                        |
| ------ | ---------------------------- |
| Número | `4242 4242 4242 4242`        |
| Vence  | cualquier fecha futura       |
| CVC    | cualquier número de 3 cifras |

Cómo funciona el pago:

1. `POST /checkout` recalcula los precios con la base de datos (nunca usa los del navegador), revisa el stock, crea el pedido como pendiente y abre una sesión de Stripe Checkout.
2. Stripe avisa a `POST /webhooks/stripe` cuando se paga. La API verifica la firma, marca el pedido como pagado, baja el stock y envía el correo con el resumen.
3. Cada aviso se guarda con su id, así un aviso repetido no baja el stock dos veces. Si la sesión de pago vence sin pagarse, el pedido se cancela.

Para probarlo en local, crea una cuenta de Stripe, copia la clave secreta de prueba (`sk_test_...`) en `STRIPE_SECRET_KEY` y reenvía los avisos con la [CLI de Stripe](https://docs.stripe.com/stripe-cli):

```bash
stripe listen --forward-to localhost:4000/webhooks/stripe
```

El comando imprime un secreto `whsec_...`: va en `STRIPE_WEBHOOK_SECRET`. Sin proveedor de correo configurado, el correo del pedido se muestra en la consola de la API.

## Panel de administración

En `/panel`, con la cuenta de prueba:

- **Resumen:** ventas y pedidos del mes, pedidos por preparar, ventas de los últimos 14 días y variantes con poco stock (5 unidades o menos).
- **Pedidos:** lista con filtro por estado y búsqueda por número, nombre o correo. Un pedido pagado avanza de «Pagado» a «En preparación», «Enviado» y «Entregado»; al marcarlo como enviado, el cliente recibe un correo. Los pedidos sin pagar o cancelados no se pueden cambiar desde el panel.
- **Productos:** crear y editar productos, variantes (precio, stock y SKU) y fotos. Las fotos se achican en el navegador antes de subirse y se guardan en la base de datos. Lo que ya tiene pedidos no se borra: se desactiva para sacarlo de la tienda. Cada cambio actualiza la tienda al momento.

Rutas de la API del panel (todas piden el token de `POST /auth/login`):

| Ruta                                                                                                        | Qué hace                                          |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `GET /orders`, `GET /orders/:id`                                                                            | Pedidos con filtro por estado, búsqueda y páginas |
| `PATCH /orders/:id/status`                                                                                  | Cambia el estado de un pedido pagado              |
| `GET /dashboard/summary`                                                                                    | Resumen del panel                                 |
| `GET/POST /admin/products`, `GET/PATCH/DELETE /admin/products/:id`                                          | Productos, incluidos los inactivos                |
| `POST /admin/products/:id/variants`, `PATCH/DELETE /admin/variants/:id`                                     | Variantes y stock                                 |
| `POST /admin/products/:id/images`, `PUT /admin/products/:id/images/order`, `PATCH/DELETE /admin/images/:id` | Fotos (multipart, JPG, PNG o WebP de hasta 3 MB)  |

## Publicación

**API y base de datos (Railway).** Un proyecto con PostgreSQL y un servicio desde este repositorio, con la variable `RAILWAY_DOCKERFILE_PATH=apps/api/Dockerfile`. La imagen compila la API y, al arrancar, aplica las migraciones pendientes. Variables del servicio:

| Variable                                  | Valor                                                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`                            | La de PostgreSQL en Railway (`${{Postgres.DATABASE_URL}}`)                                                         |
| `JWT_SECRET`                              | Una cadena larga y aleatoria (ver `.env.example`)                                                                  |
| `WEB_URL`                                 | La dirección de la web en Vercel                                                                                   |
| `DEMO_RESET`                              | `true`: carga los datos de ejemplo cada madrugada y al arrancar, si la base está vacía o los datos son de otro día |
| `DEMO_PAYMENTS`                           | `true`: pago simulado mientras no haya clave de Stripe                                                             |
| `STRIPE_SECRET_KEY`                       | La clave secreta de prueba (`sk_test_...`)                                                                         |
| `STRIPE_WEBHOOK_SECRET`                   | El secreto del webhook (`whsec_...`)                                                                               |
| `MAIL_FROM` y `RESEND_API_KEY` o `SMTP_*` | El proveedor de correo                                                                                             |

**Webhook (Stripe).** En el modo de prueba, un destino hacia `https://<tu-api>/webhooks/stripe` con los eventos `checkout.session.completed`, `checkout.session.async_payment_succeeded` y `checkout.session.expired`.

**Web (Vercel).** Importa el repositorio con `apps/web` como carpeta raíz y define `NEXT_PUBLIC_API_URL` (la API). Con un dominio propio, define también `NEXT_PUBLIC_SITE_URL`; si falta, los enlaces y Open Graph usan el dominio de Vercel. Publica primero la API: la web lee el catálogo al compilar.

## Decisiones técnicas

- **Las fotos se guardan en PostgreSQL**, no en un servicio aparte: una tienda pequeña tiene pocas fotos, así no se pierden al volver a desplegar y no hay otra cuenta que mantener. La API las sirve con caché de un año (cada foto nueva tiene otro id) y el panel las achica en el navegador antes de subirlas.
- **El catálogo se guarda en caché en la web** (`"use cache"` con la etiqueta `catalogo`) y el panel la invalida en cada cambio, así la tienda carga rápido y no muestra datos viejos.
- **El pedido guarda el nombre y el precio de cada producto** al momento de la compra: si después cambia el producto, el pedido sigue diciendo lo que se pagó. Por eso lo que ya tiene pedidos no se borra, se desactiva.
- **La sesión del panel** es el token de la API en una cookie `httpOnly`: el navegador no puede leerlo y las páginas del panel llaman a la API desde el servidor de Next.

## Calidad

PageSpeed Insights en modo celular, sobre la demo publicada (13 de diciembre de 2026):

| Página           | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
| ---------------- | ----------- | ------------- | ---------------- | --- |
| `/`              | 100         | 100           | 100              | 100 |
| `/tienda`        | 100         | 100           | 96               | 100 |
| `/producto/jaen` | 100         | 100           | 100              | 100 |

El carrito, el pago, los pedidos y el panel llevan `noindex` a propósito.

## Comandos

| Comando             | Qué hace                                                   |
| ------------------- | ---------------------------------------------------------- |
| `npm run dev`       | API y web en modo desarrollo                               |
| `npm test`          | Tests unitarios                                            |
| `npm run test:e2e`  | Tests contra la base local (recargan los datos de ejemplo) |
| `npm run lint`      | ESLint en la web y la API                                  |
| `npm run typecheck` | Revisa los tipos de TypeScript                             |
| `npm run db:reset`  | Borra la base local y vuelve a cargar los datos            |
