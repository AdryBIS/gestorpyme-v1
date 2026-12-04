# Manual de usuario — GestorPyme

Guía rápida para el personal del despacho (Norte Macha u otro configurado).

## 1. Acceso

1. Abre la URL de la aplicación (local o Render).
2. Inicia sesión con **Google** (Clerk).
3. Tras autenticarte, entras al **Dashboard**.

Si no tienes cuenta autorizada en Clerk, pide alta al administrador del despacho.

## 2. Dashboard

Al iniciar sesión verás:

- KPIs del periodo (cotizado, cobrado, pendiente por cobrar, cotizaciones activas).
- Gráficas de ingresos y distribución por estado.
- Accesos rápidos a cotizaciones recientes y clientes con saldo.

## 3. Clientes

### Alta y edición

1. Ve a **Clientes** → **Nuevo cliente**.
2. Completa nombre, correo, RFC (opcional), empresa, teléfono, dirección y notas.
3. Usa **Editar** en clientes activos para corregir datos.

### Búsqueda y filtros

- Busca por nombre, RFC o empresa.
- Filtra: **Activos**, **Inactivos** o **Todos**.

### Perfil

En **Ver** encuentras datos, totales facturado/cobrado/pendiente y el listado de cotizaciones del cliente.

### Desactivar vs eliminar

| Situación | Acción |
|-----------|--------|
| Cliente sin ventas (sin cotizaciones aprobadas/facturadas) | Puede **eliminarse** de forma definitiva |
| Cliente con ventas | Solo **Desactivar** (candado de eliminación) |
| Cliente inactivo | **Reactivar** para volver a cotizar |

## 4. Cotizaciones

### Crear

1. **Cotizaciones** → **Nueva** (o desde el perfil del cliente).
2. Elige cliente, fechas, conceptos (descripción, cantidad, precio).
3. El sistema calcula subtotal, IVA 16% y total.
4. Guarda en estado **BORRADOR**.

### Ciclo de vida

1. **BORRADOR** → editar libremente.
2. **ENVIADA** → dispara correo al cliente con enlace a ver la cotización.
3. **APROBADA** / **RECHAZADA** según respuesta.
4. Con pagos al **100%** → **FACTURADA**.

### PDF y correos

- Descarga el PDF con branding del despacho.
- Desde cobranza puedes enviar **recordatorios** de pago.

## 5. Pagos y cobranza

1. En una cotización **APROBADA**, registra pagos (monto, fecha, método, referencia).
2. Puedes capturar pagos parciales; el saldo se actualiza solo.
3. En **Cobranza** ves lo pendiente ordenado por antigüedad (alertas por días).

## 6. Reportes

1. Ve a **Reportes → Mes**.
2. Elige mes/año.
3. Revisa el resumen por cliente y **exporta CSV** si lo necesitas para Excel.

## 7. Buenas prácticas

- No elimines clientes con historial de venta: desactívalos.
- Verifica correo y RFC antes de enviar cotizaciones.
- Usa notas internas para acuerdos que no van en el PDF.
- Si un enlace de correo falla, confirma que `PUBLIC_APP_URL` apunte al servicio activo.

## 8. Soporte técnico (admin)

- Variables: `.env` / panel de Render (ver `.env.example`).
- Base de datos: Supabase (pooler + URL directa para migraciones).
- Auth: panel de Clerk (paths Component, redirects al dashboard).
