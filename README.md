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

El seed crea el usuario `admin@cafealtura.pe` con la contraseña de `SEED_PASSWORD` (por defecto `altura-demo-2026`).

## Comandos

| Comando             | Qué hace                                                   |
| ------------------- | ---------------------------------------------------------- |
| `npm run dev`       | API y web en modo desarrollo                               |
| `npm test`          | Tests unitarios                                            |
| `npm run test:e2e`  | Tests contra la base local (recargan los datos de ejemplo) |
| `npm run lint`      | ESLint en la web y la API                                  |
| `npm run typecheck` | Revisa los tipos de TypeScript                             |
| `npm run db:reset`  | Borra la base local y vuelve a cargar los datos            |
