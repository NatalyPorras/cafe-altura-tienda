# Proyectos de portafolio: especificación para Claude Code

Documento en línea (versión editable): https://claude.ai/artifact/KZigCeLzEf2WZhBmt514Pi

## Cómo usar este documento

Cada proyecto tiene su objetivo, funcionalidades, modelo de datos, pantallas y criterios de terminado, para que Claude Code lo construya sin preguntar lo básico. Haz un proyecto por sesión y en un repositorio propio. El sistema para colegios sigue en su propio archivo: `sistema-colegios-plan.md`.

Pega este mensaje en Claude Code y cambia el número del proyecto:

```markdown
Lee el archivo "portafolio-proyectos-especificacion.md".
Construye el PROYECTO 1 siguiendo las "Reglas comunes" y la especificación de ese proyecto.
Antes de programar, muéstrame un plan corto con la estructura de carpetas y los pasos.
Trabaja por partes, haz un commit al terminar cada una y dime qué sigue.
Al final, revisa los "Criterios de terminado" y dime cuáles faltan.
```

Consejo: copia este archivo dentro de cada repo como `docs/especificacion.md` para que Claude Code lo tenga a mano.

## Reglas comunes

Todos los proyectos usan TypeScript, se publican funcionando y llevan un README que los venda. Estas reglas valen para los 5.

### Stack base

| Parte                     | Elección                                                      |
| ------------------------- | ------------------------------------------------------------- |
| Frontend                  | Next.js (App Router), TypeScript, Tailwind CSS                |
| Componentes               | shadcn/ui; íconos con lucide-react                            |
| Formularios               | react-hook-form + zod                                         |
| Backend (proyectos 3 y 4) | NestJS + PostgreSQL + Prisma                                  |
| Autenticación             | JWT con roles en NestJS                                       |
| Correo                    | Resend o Nodemailer (SMTP de prueba)                          |
| Despliegue                | Vercel (frontend); Railway o Render (backend y base de datos) |

### Calidad

- Diseño responsive, pensado primero para el celular.
- Textos e imágenes realistas en español; nada de "lorem ipsum". Fotos libres de Unsplash o Pexels.
- Negocios y marcas inventados, nunca nombres o logos de negocios reales.
- ESLint y Prettier configurados; sin errores en consola.
- SEO básico: título, descripción y Open Graph en cada página.
- Variables secretas en `.env`, con un `.env.example` en el repo.
- Datos de ejemplo con un script de seed para que la demo nunca esté vacía.
- Commits pequeños y con mensajes claros.

### README de cada repositorio

1. Nombre y una línea de qué problema resuelve
2. Enlace a la demo en vivo y, si hay panel, usuario y contraseña de prueba
3. 2–3 capturas (escritorio y celular)
4. Funcionalidades principales
5. Tecnologías usadas
6. Cómo correrlo en local

### Monorepo (proyectos con backend)

```text
proyecto/
  apps/
    web/   (Next.js)
    api/   (NestJS + Prisma)
  README.md
  .env.example
```

## Proyecto 1: web para un negocio local

Una web de una sola página para un restaurante inventado, "Sazón de Casa", que muestra a los clientes que puedes hacer webs de negocios rápidas y que convierten. Tiempo estimado: 3–4 días. Solo frontend, sin backend.

### Secciones

1. **Inicio:** foto grande, nombre, frase y botones "Ver carta" y "Pedir por WhatsApp"
2. **Carta:** platos por categoría (entradas, fondos, bebidas, postres) con foto, descripción y precio en soles; filtro por categoría
3. **Nosotros:** historia corta y 3 fotos
4. **Reseñas:** 3 testimonios marcados como ejemplo de demostración
5. **Horario y ubicación:** horario por día, dirección inventada y mapa embebido de Google Maps
6. **Contacto:** formulario de reservas (nombre, teléfono, fecha, hora, personas) que arma un mensaje de WhatsApp con esos datos
7. **Pie:** redes sociales y botón flotante de WhatsApp en toda la página

### Datos

La carta vive en un archivo `data/menu.ts` (arreglo de platos con id, nombre, categoría, descripción, precio e imagen), para que cambiarla sea fácil.

### Detalles que la hacen vender

- Indicador "Abierto ahora" o "Cerrado" según el horario
- Animaciones suaves al hacer scroll (Framer Motion)
- Carga rápida: imágenes con `next/image`; Lighthouse de 90 o más en rendimiento y SEO
- Datos estructurados de restaurante (schema.org) para Google

### Criterios de terminado

- [ ] Las 7 secciones funcionan en celular y escritorio
- [ ] El formulario abre WhatsApp con el mensaje completo
- [ ] Lighthouse de 90 o más en rendimiento, accesibilidad y SEO
- [ ] Publicada en Vercel y con README

## Proyecto 2: página personal de portafolio

Tu página es la que envías en cada propuesta: debe decir en 5 segundos qué haces y llevar al contacto. Tiempo estimado: 2–3 días. Solo frontend.

### Secciones

1. **Inicio:** tu nombre, la frase "Desarrollo webs y sistemas a medida para negocios con Next.js y NestJS" y botones "Ver proyectos" y "Hablemos"
2. **Servicios:** 3 tarjetas: webs para negocios, sistemas a medida (reservas, inventarios, pagos), mantenimiento y mejoras
3. **Proyectos:** una tarjeta por proyecto con captura, problema que resuelve, tecnologías y enlaces a demo y código; cada uno con su propia página de caso (`/proyectos/[slug]`)
4. **Cómo trabajo:** 4 pasos: conversación, propuesta con precio cerrado, desarrollo con avances, entrega y soporte
5. **Sobre mí:** 3–4 líneas y tecnologías que manejas
6. **Contacto:** botón de WhatsApp, correo y formulario simple; enlaces a LinkedIn y GitHub

### Datos

Los proyectos viven en `data/projects.ts` (slug, título, resumen, problema, solución, tecnologías, imágenes, demoUrl, repoUrl), para sumar uno nuevo sin tocar componentes. Deja marcadores claros donde van tu nombre, foto, número y enlaces.

### Detalles

- Modo claro y oscuro
- Español por defecto, preparado para agregar inglés después (next-intl)
- Dominio propio conectado en Vercel

### Criterios de terminado

- [ ] Se entiende qué ofreces sin hacer scroll
- [ ] Los proyectos 1, 3 y 4 aparecen con demo funcionando
- [ ] El botón de WhatsApp funciona en celular
- [ ] Publicada con dominio propio y con README

## Proyecto 3: sistema de reservas con panel admin

Un sistema de citas para una barbería inventada, "Barbería Filo", donde el cliente reserva en línea y el negocio gestiona todo desde un panel. Es el proyecto que demuestra que haces sistemas a medida. Tiempo estimado: 1–2 semanas. Monorepo Next.js + NestJS + PostgreSQL.

### Funcionalidades

**Cliente (público, sin cuenta):**

1. Elige servicio (corte, barba, corte + barba) con precio y duración
2. Elige profesional o "cualquiera"
3. Ve solo los horarios libres del día elegido
4. Deja nombre, teléfono y correo, y recibe confirmación por correo con enlace para cancelar

**Panel (admin y empleado):**

1. Agenda del día y de la semana por profesional
2. Crear, mover o cancelar citas; marcar como atendida o "no vino"
3. CRUD de servicios, profesionales y horarios de atención (incluye días libres)
4. Resumen: citas de hoy, ingresos estimados de la semana, servicio más pedido

### Modelo de datos

| Tabla        | Campos principales                                                                                                                            |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| User         | nombre, email, contraseña (hash), rol (ADMIN, STAFF)                                                                                          |
| Professional | nombre, foto, activo, userId opcional                                                                                                         |
| Service      | nombre, duración (min), precio, activo                                                                                                        |
| WorkingHours | professionalId, día de la semana, hora inicio, hora fin                                                                                       |
| TimeOff      | professionalId, fecha inicio, fecha fin, motivo                                                                                               |
| Booking      | serviceId, professionalId, cliente (nombre, teléfono, email), inicio, fin, estado (CONFIRMED, CANCELLED, DONE, NO_SHOW), token de cancelación |

### Endpoints

| Módulo        | Endpoints                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| auth          | `POST /auth/login`, `GET /auth/me`                                                                           |
| services      | `GET /services` (público), `POST/PATCH/DELETE /services` (admin)                                             |
| professionals | `GET /professionals` (público), CRUD (admin)                                                                 |
| availability  | `GET /availability?serviceId=&professionalId=&date=` → horarios libres                                       |
| bookings      | `POST /bookings` (público), `GET /bookings?from=&to=`, `PATCH /bookings/:id`, `POST /bookings/cancel/:token` |
| dashboard     | `GET /dashboard/summary`                                                                                     |

### Reglas importantes

- La disponibilidad se calcula con horario de atención, días libres, citas existentes y duración del servicio, en bloques de 15 minutos.
- Dos reservas no pueden chocar: validar en el backend dentro de una transacción.
- Zona horaria America/Lima.
- Seed con 3 profesionales, 4 servicios y citas de la semana para que la demo luzca viva.

### Criterios de terminado

- [ ] Un cliente reserva desde el celular en menos de 1 minuto
- [ ] No se pueden crear dos citas en el mismo horario
- [ ] Llega el correo de confirmación con enlace para cancelar
- [ ] El panel muestra la agenda y el resumen con datos del seed
- [ ] Tests de la lógica de disponibilidad
- [ ] Publicado (web en Vercel, API y base de datos en Railway o Render) con usuario de prueba en el README

## Proyecto 4: tienda con carrito y pagos de prueba

Una tienda en línea de una marca inventada de café peruano, "Café Altura", con carrito, pago en modo prueba y panel de pedidos. Demuestra pagos en línea, lo que más piden los clientes. Tiempo estimado: 1 semana. Monorepo Next.js + NestJS + PostgreSQL.

### Funcionalidades

**Tienda:**

1. Catálogo con filtros por categoría (café en grano, molido, accesorios) y búsqueda
2. Página de producto con fotos, variantes (peso de 250 g o 500 g; tipo de molido) y stock
3. Carrito guardado en el navegador (Zustand con persistencia)
4. Checkout con datos de envío y pago con Stripe Checkout en modo prueba (opcional: Mercado Pago en sandbox)
5. Página de confirmación y correo con el resumen del pedido

**Panel admin:**

1. CRUD de productos, variantes y stock, con subida de imágenes
2. Lista de pedidos con estado (pagado, preparando, enviado, entregado) y cambio de estado
3. Resumen: ventas del mes, pedidos pendientes, productos con poco stock

### Modelo de datos

| Tabla     | Campos principales                                                                  |
| --------- | ----------------------------------------------------------------------------------- |
| User      | nombre, email, contraseña (hash), rol (ADMIN)                                       |
| Category  | nombre, slug                                                                        |
| Product   | nombre, slug, descripción, categoryId, imágenes, activo                             |
| Variant   | productId, nombre, precio, stock, SKU                                               |
| Order     | cliente (nombre, email, teléfono, dirección), total, estado, stripeSessionId, fecha |
| OrderItem | orderId, variantId, cantidad, precio unitario                                       |

### Endpoints

| Módulo   | Endpoints                                                                     |
| -------- | ----------------------------------------------------------------------------- |
| catalog  | `GET /products?category=&q=`, `GET /products/:slug`, `GET /categories`        |
| checkout | `POST /checkout` (crea la orden y la sesión de pago), `POST /webhooks/stripe` |
| orders   | `GET /orders`, `PATCH /orders/:id/status` (admin)                             |
| admin    | CRUD de productos, variantes y categorías; `GET /dashboard/summary`           |

### Reglas importantes

- El precio se recalcula siempre en el backend; nunca se confía en el del navegador.
- El pedido pasa a "pagado" solo cuando llega el webhook de Stripe, y el stock baja en ese momento.
- Precios en soles (PEN).
- En el README y en el checkout, indica la tarjeta de prueba de Stripe y que no se cobra dinero real.

### Criterios de terminado

- [ ] Se completa una compra de prueba de punta a punta
- [ ] El webhook marca el pedido como pagado y descuenta stock
- [ ] El admin cambia estados de pedidos y edita productos
- [ ] Funciona bien en celular
- [ ] Publicado con datos de seed y usuario de prueba en el README

## Proyecto 5: chatbot con IA para un negocio

Un asistente que responde preguntas de clientes usando la información del negocio: sirve para vender "un chatbot para tu web" a cualquier pyme. Se monta como widget sobre la web del proyecto 1 ("Sazón de Casa"). Tiempo estimado: 3–5 días.

### Funcionalidades

1. Botón de chat flotante en la web, con respuestas en streaming
2. Responde sobre carta, precios, horario, ubicación y reservas, usando solo un archivo de conocimiento del negocio (`data/knowledge.md` o el mismo `menu.ts`)
3. Si no sabe algo, lo dice y ofrece el botón de WhatsApp
4. Si el cliente quiere reservar, arma el mensaje de WhatsApp con los datos (igual que el formulario)
5. Panel simple protegido con contraseña para editar el conocimiento del negocio sin tocar código
6. Límite de mensajes por visitante para controlar el gasto

### Stack

- Next.js con una Route Handler para el chat y Vercel AI SDK para el streaming
- API de un modelo de lenguaje (por ejemplo, la API de Claude) con la clave en `.env`, nunca en el navegador
- Para empezar basta con meter el conocimiento en el prompt del sistema; más adelante se puede agregar búsqueda con embeddings y pgvector

### Criterios de terminado

- [ ] Responde bien 10 preguntas típicas (horario, precio de un plato, si hay opción vegetariana, cómo reservar)
- [ ] No inventa precios ni platos que no están en el conocimiento
- [ ] La clave de la API no aparece en el navegador
- [ ] Publicado en Vercel, con un video corto en el README

## Orden de trabajo y entrega

Hazlos en este orden: los dos primeros te dan algo que mostrar en una semana, y la página personal se actualiza cada vez que terminas otro.

| Orden | Proyecto               | Tiempo aprox. | Repo sugerido             |
| ----- | ---------------------- | ------------- | ------------------------- |
| 1     | Web para negocio local | 3–4 días      | `sazon-de-casa`           |
| 2     | Página personal        | 2–3 días      | `portafolio`              |
| 3     | Sistema de reservas    | 1–2 semanas   | `barberia-reservas`       |
| 4     | Tienda con pagos       | 1 semana      | `cafe-altura-tienda`      |
| 5     | Chatbot con IA         | 3–5 días      | dentro de `sazon-de-casa` |

Al terminar cada proyecto:

- [ ] Demo publicada y probada en el celular
- [ ] README completo, con capturas y usuario de prueba
- [ ] Video de 1 minuto mostrándolo
- [ ] Agregado a tu página personal (`data/projects.ts`)
- [ ] Repo fijado en tu perfil de GitHub y publicado en LinkedIn
