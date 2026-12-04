# GestorPyme v1

Sistema web para **gestión de clientes, cotizaciones, cobranza y reportes** de un despacho de servicios profesionales (modo monousuario: un deploy = un despacho).

Marca de referencia del proyecto: **Norte Macha**.

[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)
[![Stack](https://img.shields.io/badge/SvelteKit-5-ff3e00)](https://kit.svelte.dev/)
[![DB](https://img.shields.io/badge/PostgreSQL-Supabase-3ecf8e)](https://supabase.com/)

> Repositorio público esperado: [github.com/AdryBIS/gestorpyme-v1](https://github.com/AdryBIS/gestorpyme-v1)

---

## Descripción

GestorPyme cubre el flujo real de un despacho mexicano de consultoría / servicios:

1. Alta y seguimiento de **clientes**
2. Emisión de **cotizaciones** con conceptos, IVA 16% y estados
3. Envío por **correo** (Resend) y vista pública para el cliente
4. Registro de **pagos** y cartera de **cobranza**
5. **Dashboard** financiero y **reporte mensual** exportable a CSV
6. **PDF** profesional con branding del despacho

No incluye inventario de productos ni multi-tenant: el foco es ventas de servicios, clientes y cobranza.

---

## Capturas (mockups)

| Dashboard | Clientes | Cotizaciones |
|-----------|----------|--------------|
| ![Dashboard](docs/screenshots/dashboard.svg) | ![Clientes](docs/screenshots/clientes.svg) | ![Cotizaciones](docs/screenshots/cotizaciones.svg) |

---

## Funcionalidades

### Clientes
- Alta, edición, búsqueda y paginación
- Perfil con historial de cotizaciones y KPIs (facturado / cobrado / pendiente)
- Desactivar / reactivar sin perder historial
- **Eliminar solo si no hay ventas**; con ventas (APROBADA / FACTURADA / PAGADA) solo desactivar

### Cotizaciones / ventas
- Folio `COT-AAAA-NNN`, conceptos dinámicos, IVA 16%
- Estados: BORRADOR → ENVIADA → APROBADA → FACTURADA (al liquidar)
- Edición solo en borrador; PDF; correos de envío y aprobación
- Vista pública `/ver-cotizacion/[id]`

### Cobranza y pagos
- Pagos parciales o totales sobre cotizaciones aprobadas
- Vista de cartera por antigüedad y recordatorios por correo
- Al llegar al 100% cobrado → estado FACTURADA

### Dashboard y reportes
- KPIs: cotizado del mes, cobrado, pendiente por cobrar, activas
- Gráficas Chart.js
- Reporte por mes/cliente + **export CSV**

### Autenticación
- Google OAuth vía **Clerk** (`/sign-in`, `/sign-up`)
- Rutas del panel protegidas

---

## Tecnologías

| Área | Stack |
|------|--------|
| Frontend / fullstack | SvelteKit 5, Svelte 5, Tailwind CSS 4 |
| Backend runtime | Node (`@sveltejs/adapter-node`) |
| ORM / DB | Prisma 6, PostgreSQL (Supabase) |
| Auth | Clerk (`svelte-clerk`) + Google OAuth |
| Correo | Resend (HTML + logo CID) |
| PDF | pdfkit |
| Validación | Zod |
| Gráficas | Chart.js |
| Deploy | Render.com |

---

## Estructura del repositorio

```text
gestorpyme-v1/
├── docs/                      Documentación (requerimientos, arquitectura, manual)
│   ├── screenshots/           Mockups del sistema
│   ├── ARQUITECTURA.md
│   ├── REQUERIMIENTOS.md
│   ├── MANUAL_USUARIO.md
│   └── HISTORIAL.md
├── prisma/                    schema.prisma y migraciones
├── src/
│   ├── lib/                   Dominio (clientes, cotización, correos, PDF, UI)
│   └── routes/                Páginas y API (dashboard, clientes, cotizaciones…)
├── static/                    Logo y assets públicos
├── .env.example               Variables de entorno documentadas
├── LICENSE                    MIT
└── README.md
```

Código fuente funcional del MVP (no es un repositorio vacío). Historial de avance: [docs/HISTORIAL.md](docs/HISTORIAL.md).

---

## Requisitos previos

- Node.js 20+ y npm
- Proyecto en [Supabase](https://supabase.com/) (PostgreSQL) o Postgres compatible
- App en [Clerk](https://clerk.com/) (Google OAuth)
- Cuenta [Resend](https://resend.com/) para correos (opcional en local)

---

## Instalación y ejecución

### 1. Clonar

```bash
git clone https://github.com/AdryBIS/gestorpyme-v1.git
cd gestorpyme-v1
npm install
```

### 2. Variables de entorno

```bash
cp .env.example .env
```

Completa al menos:

- `DATABASE_URL` — pooler Supabase (puerto 6543 + `?pgbouncer=true`)
- `DIRECT_URL` — conexión directa para migraciones
- `PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY`
- `RESEND_API_KEY` / `FROM_EMAIL` (si probarás correos)
- `PUBLIC_APP_URL` — URL pública en producción
- Datos del despacho (`DESPACHO_*`)

### 3. Base de datos

```bash
npx prisma migrate deploy
# o en desarrollo:
npx prisma db push
```

### 4. Desarrollo

```bash
npm run dev
```

Abre `http://localhost:5173`.

### 5. Build de producción

```bash
npm run build
npm run preview
```

En Render: Web Service con build `npm install && npx prisma migrate deploy && npm run build` y start `node build` (según configuración del adapter-node del proyecto).

---

## Documentación adicional

| Documento | Contenido |
|-----------|-----------|
| [docs/REQUERIMIENTOS.md](docs/REQUERIMIENTOS.md) | Visión, alcance e historias US-001 … US-021 |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Diagramas, módulos y modelo de datos |
| [docs/MANUAL_USUARIO.md](docs/MANUAL_USUARIO.md) | Guía operativa del despacho |
| [docs/HISTORIAL.md](docs/HISTORIAL.md) | Commits significativos del avance |
| [LICENSE](LICENSE) | Licencia MIT |

---

## Licencia

Distribuido bajo licencia [MIT](LICENSE).
