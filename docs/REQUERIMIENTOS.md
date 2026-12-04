# Requerimientos — GestorPyme v1

Documento derivado de las historias de usuario del proyecto académico (despacho de servicios profesionales / consultoría).

## Visión

Aplicación web privada para que socios y colaboradores de un despacho gestionen clientes, emitan cotizaciones con seguimiento de estado, registren pagos y vean el estado financiero en un dashboard — con login seguro vía Google y notificaciones por correo.

## Alcance

| Incluido | Fuera de alcance (v1) |
|----------|------------------------|
| Clientes, cotizaciones, pagos, cobranza | Inventario / almacén |
| Dashboard y reporte mensual CSV | Multi-tenant (varios despachos) |
| PDF y correos transaccionales | Facturación CFDI / SAT |
| Auth Google (Clerk) | App móvil nativa |

## Historias de usuario

| ID | Historia | Prioridad |
|----|----------|-----------|
| US-001 | Inicializar proyecto (SvelteKit, Prisma, Clerk, Tailwind) | Alta |
| US-002 | Deploy automático en Render desde GitHub | Alta |
| US-003 | Iniciar sesión con Google | Alta |
| US-004 | Listar y buscar clientes (nombre / RFC / empresa) | Alta |
| US-005 | Registrar cliente con datos fiscales y de contacto | Alta |
| US-006 | Editar cliente existente | Alta |
| US-007 | Perfil de cliente con historial, KPIs y CTA de cotización | Alta |
| US-008 | Desactivar / reactivar cliente sin perder historial | Media |
| US-009 | Crear cotización con conceptos, IVA 16% y folio `COT-AAAA-NNN` | Alta |
| US-010 | Transiciones de estado con historial | Alta |
| US-011 | Filtrar cotizaciones por estado, cliente y fechas | Alta |
| US-012 | Editar cotización solo en Borrador | Alta |
| US-013 | Generar / descargar PDF de cotización | Media |
| US-014 | Registrar pagos parciales o totales | Alta |
| US-015 | Vista de cobranza ordenada por antigüedad | Alta |
| US-016 | Eliminar pagos capturados por error | Media |
| US-017 | Correo automático al pasar a Enviada | Alta |
| US-018 | Correo al aprobar cotización | Media |
| US-019 | Recordatorio manual de pago desde cobranza | Media |
| US-020 | Dashboard con KPIs y gráficas | Alta |
| US-021 | Reporte del mes por cliente + export CSV | Media |

## Criterios transversales

- Montos en formato MXN.
- Validación de RFC mexicano (12–13 caracteres) y correo.
- Rutas del dashboard protegidas sin sesión.
- Un deploy = un despacho (no multi-tenant).
- Clientes con ventas: no eliminación definitiva; solo desactivación.

## Fuente

Los JSON de origen del proyecto (`requerimientos-us.json`) se mantienen en la raíz para trazabilidad; este markdown es la versión legible para revisión académica.
