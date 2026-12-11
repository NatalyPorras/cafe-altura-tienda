# Café Altura · Tienda en línea

Tienda de una marca inventada de café peruano de especialidad: catálogo con filtros, carrito, pago en modo prueba con Stripe y panel de pedidos. En construcción.

## Tecnologías

| Parte      | Elección                                         |
| ---------- | ------------------------------------------------ |
| Web        | Next.js (App Router), TypeScript, Tailwind CSS   |
| API        | NestJS, Prisma, PostgreSQL                       |
| Pagos      | Stripe Checkout en modo prueba (no cobra dinero) |
| Validación | zod                                              |
| Tests      | Vitest                                           |
| Monorepo   | npm workspaces: `apps/web` y `apps/api`          |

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

Los pagos usan Stripe en **modo prueba: no se cobra dinero real**. Para comprar, usa la tarjeta de prueba de Stripe:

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
- **Pedidos:** lista con filtro por estado y búsqueda por número, nombre o correo. Un pedido pagado avanza de «Pagado» a «En preparación», «Enviado» y «Entregado»; al marcarlo como enviado, el cliente recibe un correo. Los pedidos sin pagar o cancelados los maneja Stripe y no se pueden cambiar desde el panel.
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

## Comandos

| Comando             | Qué hace                                                   |
| ------------------- | ---------------------------------------------------------- |
| `npm run dev`       | API y web en modo desarrollo                               |
| `npm test`          | Tests unitarios                                            |
| `npm run test:e2e`  | Tests contra la base local (recargan los datos de ejemplo) |
| `npm run lint`      | ESLint en la web y la API                                  |
| `npm run typecheck` | Revisa los tipos de TypeScript                             |
| `npm run db:reset`  | Borra la base local y vuelve a cargar los datos            |
