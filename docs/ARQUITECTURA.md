# Arquitectura — GestorPyme v1

## Visión

GestorPyme es una aplicación web para un despacho de servicios profesionales (modo monousuario / un despacho por deploy). Cubre el ciclo:

**cliente → cotización → envío → aprobación → cobranza → facturación al liquidar.**

No es un CRM genérico ni un ERP con inventario: el núcleo es cartera, cotizaciones, pagos y reportes.

## Diagrama de alto nivel

```mermaid
flowchart LR
  U[Usuario del despacho] -->|Google OAuth| C[Clerk]
  U --> A[SvelteKit en Render]
  C -->|sesión| A
  A -->|Prisma| DB[(PostgreSQL Supabase)]
  A -->|PDF| PDF[pdfkit]
  A -->|correos| R[Resend]
  CL[Cliente final] -->|link público| V["/ver-cotizacion"]
  R -->|email con CTA| CL
```

## Capas

| Capa | Tecnología | Rol |
|------|------------|-----|
| UI | SvelteKit 5 + Tailwind CSS 4 | Rutas, formularios, dashboard |
| Auth | Clerk (Google OAuth) | Login / sign-up / protección de rutas |
| Datos | Prisma 6 + PostgreSQL (Supabase) | Modelos Cliente, Cotización, Concepto, Pago, Historial |
| Correo | Resend + plantillas HTML + logo CID | Envío, aprobación, recordatorios |
| PDF | pdfkit | Cotización imprimible con branding |
| Deploy | Render (`adapter-node`) | Build + servicio Node |

## Módulos de la aplicación

```text
src/routes/
├── (dashboard)/
│   ├── dashboard/          KPIs, gráficas Chart.js
│   ├── clientes/           CRUD, perfil, activar/desactivar/eliminar
│   ├── cotizaciones/       Alta, edición (borrador), estados, pagos, PDF
│   ├── cobranza/           Cartera pendiente y recordatorios
│   └── reportes/mes/       Resumen mensual + export CSV
├── sign-in / sign-up       Clerk
└── ver-cotizacion/[id]     Vista pública para el cliente
```

## Modelo de datos (resumen)

```mermaid
erDiagram
  Cliente ||--o{ Cotizacion : tiene
  Cotizacion ||--o{ Concepto : incluye
  Cotizacion ||--o{ Pago : recibe
  Cotizacion ||--o{ HistorialCot : registra

  Cliente {
    string nombre
    string correo
    boolean activo
  }
  Cotizacion {
    string numero
    enum estado
    decimal total
  }
  Pago {
    decimal monto
    string metodo
  }
```

### Estados de cotización

`BORRADOR` → `ENVIADA` → `APROBADA` → (`FACTURADA` al liquidar al 100%)  
También: `RECHAZADA`, y `PAGADA` (legacy).

## Reglas de negocio relevantes

- Clientes **con ventas** (cotización APROBADA / FACTURADA / PAGADA) no se eliminan: solo se **desactivan**.
- Los pagos se registran sobre cotizaciones **APROBADAS**; al llegar al 100% pasa a **FACTURADA**.
- Los enlaces de correo usan el origen de la petición o `PUBLIC_APP_URL`.

## Variables de entorno

Ver [`.env.example`](../.env.example): base de datos (pooler + directa), Clerk, Resend, datos del despacho y URLs públicas.
