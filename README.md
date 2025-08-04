# Droguería – Inventario (Frontend sin backend)

Aplicación web **simple y amigable** para gestionar inventario de una droguería, enfocada en **lotes y fechas de vencimiento (FEFO)**, **descargues/ventas**, **pendientes por entregar** y **reporte de próximos a vencer**. Funciona **100% en el navegador** usando **LocalStorage**: no requiere servidor ni base de datos.

## ✨ Características
- **Inventario (solo lectura):** stock total por producto, cantidad de lotes y el **próximo vencimiento**.
- **Entradas (compras):** crea productos “al vuelo” o selecciona uno existente y registra **lote, vencimiento y cantidad**.
- **Descargue (ventas):** descuento por **FEFO** (vence primero). Si el stock no alcanza, crea **pendientes** automáticamente.
- **Pendientes:** entregar total o parcialmente según disponibilidad (también por FEFO).
- **Próximos a vencer:** lista por lote; filtro de días (30/60/90/180) o “solo vencidos”.
- **Respaldo:** **Exportar/Importar** JSON con todos los datos.
- **UI amigable:** pestañas con estado activo, badges de vencimiento y resaltado de bajo stock.

> **FEFO (First-Expire, First-Out)**: al descargar o entregar pendientes, se consume primero el lote con **menor fecha de vencimiento**.

## 🗂 Estructura del proyecto
```
/carpeta-del-proyecto
├─ index.html     # Maquetado y secciones (tabs)
├─ style.css      # Estilos (tema, badges, tablas, botones)
├─ app.js         # Lógica (inventario, entradas, descargues, pendientes, reportes)
└─ README.md
```

## 🧠 Modelo de datos (LocalStorage)
Se guardan tres claves principales:
- `inv_products`: lista de productos con lotes
  ```json
  {
    "id": "uuid",
    "code": "COD-001",
    "name": "Acetaminofén 500 mg",
    "unit": "caja",
    "minStock": 5,
    "price": 2500,
    "batches": [
      { "id": "uuid", "lot": "L-123", "expiry": "2026-03-31", "qty": 12 }
    ]
  }
  ```
- `inv_sales`: historial de descargas/ventas
  ```json
  {
    "id": "uuid",
    "date": "2025-08-01",
    "customer": "Juan Pérez",
    "items": [
      { "productId": "uuid", "name": "Acetaminofén 500 mg", "qty": 5, "fulfilled": 5 }
    ]
  }
  ```
- `inv_pendings`: pendientes por entregar (backorders)
  ```json
  {
    "id": "uuid",
    "date": "2025-08-01",
    "customer": "Juan Pérez",
    "productId": "uuid",
    "productName": "Acetaminofén 500 mg",
    "qtyPending": 2
  }
  ```

## 🚀 Uso rápido
1. Abre `index.html` en tu navegador.
2. Ve a **Entradas** para **crear** un producto (si no existe) y **cargar** su primer lote.
3. En **Inventario** confirma el stock total y el próximo vencimiento.
4. Ve a **Descargue** para registrar una venta. Si no hay suficiente stock, el sistema creará un **pendiente**.
5. En **Pendientes**, entrega total o parcialmente cuando llegue inventario.
6. En **Próximos a vencer**, revisa lotes por fecha (rojo = vencido; ámbar = dentro del rango).

## 🧮 Lógica FEFO simplificada
- Cada producto guarda sus **lotes** con `expiry` y `qty`.
- Para descargar/entregar, la app **ordena** los lotes por `expiry` ascendente y **consume** hasta cubrir la cantidad solicitada.
- Los lotes que quedan en `qty = 0` se **eliminan** automáticamente.

## 🛟 Respaldo de datos
- **Exportar JSON:** Genera un archivo `inventario_drogueria.json` con `products`, `sales`, `pendings` y `exportedAt`.
- **Importar JSON:** Restaura desde un archivo previamente exportado.
- **Borrar todo:** Limpia todas las claves del LocalStorage para empezar desde cero.

## 🎨 Personalización de UI
- Cambia colores en `:root` dentro de `style.css`.
- Las **pestañas activas** usan la clase `.active` (se maneja en `app.js`).
- Los **badges** de vencimiento usan `.badge`, `.badge-ok`, `.badge-warn`, `.badge-red`.
- Filas de **bajo stock** usan la clase `.low` (si `stock ≤ minStock`).

## 🔒 Buenas prácticas
- Mantén separada la creación de productos (desde **Entradas**, “Crear nuevo producto”) del movimiento de stock (también en **Entradas**, “Producto existente”).
- Registra **lote y fecha** en todas las entradas para una correcta trazabilidad y control FEFO.
- Exporta el JSON con regularidad si usarás la app en múltiples equipos/browsers.

## ⚠️ Limitaciones
- Funciona en el **navegador** con LocalStorage (no hay multiusuario ni sincronización en vivo).
- No hay control de usuarios/roles (opcional agregar pin/clave en futuras versiones).
- No imprime facturas ni integra POS (se puede extender).

## 🧩 Extensiones sugeridas
- Campos **Proveedor** y **#Documento** en Entradas (para auditoría).
- **CSV** descargable en “Próximos a vencer”.
- Soporte para **lector de códigos de barras** (evento `input`).
- **Roles/clave** para bloquear edición/eliminación.

## 🛠 Desarrollo
- **Vanilla JS** (sin frameworks), **HTML** y **CSS** puros.
- Compatible con navegadores modernos.
- No usa librerías externas ni requiere compilación.

---

© 2025 — Uso libre para propósitos internos.
