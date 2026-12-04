# Historial de avance — GestorPyme v1

El repositorio en `main` concentra el desarrollo incremental del MVP. A continuación, hitos significativos (mensaje de commit → significado).

## Fundación

| Commit | Avance |
|--------|--------|
| `58877cd` | Inicializa SvelteKit, Prisma, Clerk y `adapter-node` para Render |
| `b4eddfc` … `ce90f6b` | Endurece deploy en Render y SSO de Google con Clerk |
| `5d54ab4` | Módulo de **clientes** (CRUD, Zod, perfil con KPIs) |
| `4746f92` | Módulo de **cotizaciones** (conceptos, pagos, estados, Resend) |
| `4e9166d` | Módulo de **cobranza** y recordatorios |
| `3bffaae` | **Dashboard** con KPIs y Chart.js |

## Producto v1.1

| Commit | Avance |
|--------|--------|
| `09c6b5c` | PDF de cotización, correo de aprobación, reporte mensual |
| `da35214` / `fd3a389` | Branding Norte Macha (logo PDF + UI) |
| `5c2c20b` / `2f80bcb` | Correos con layout de marca y logo CID |
| `5f3077c` | Enlaces de cotización desde el origen real de la app |
| `5242fd6` | Estado **FACTURADA** al liquidar pagos al 100% |
| `6a70365` | Perfil de cliente con CTA de nueva cotización |
| `2b0f426` / `e5c20d2` | Eliminación individual y masiva de clientes |
| `5ebd345` | Sign-up Clerk dentro de la app + redirects al dashboard |
| `6ce7e34` | Export mensual en **CSV** (formato preferido) |

## Cómo ver el historial completo

```bash
git log --oneline
```

Más de 40 commits documentan el paso de scaffold → módulos de negocio → polish de producción.
