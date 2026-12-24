# Administration and sales statistics

The operator opens a separate workspace for sales statistics and returns to the cash register without closing Bako.

## Sub-features

- `admin-open` switches from the POS to the summary.
- `admin-empty` shows a period without sales.
- `admin-sales` adds up the sales of the period.
- `admin-period` changes the period.
- `admin-range` reads a custom date range.
- `admin-return` switches back to the POS.

## How to get to it (user POV)

- Choose **Administración** in the POS sidebar. **Resumen** is the default view.
- Choose **Hoy**, **Semana** or **Mes**, and **Actualizar** to refresh.
- Choose **Caja** to return to the catalog.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Open without sales:** **Resumen** opens on **Semana**, and `Actualizar` shows no sales, not an error.
  ```bash
  bako press AXButton Administración
  bako wait Resumen
  bako press AXButton Actualizar
  bako wait 'No hay ventas en este periodo'
  bako press AXButton Caja
  ```
- **Sell by cash and card:** Two sales are saved.
  ```bash
  bako press AXButton 'Agregar Taco al pastor'
  charge 45.00 1
  bako press AXButton 'Agregar Taco de asada'
  open_payment
  bako press AXCheckBox Tarjeta
  collect 50.00 2
  ```
- **Read the statistics:** Sales add up to $95.00. In the snapshot, **Efectivo** has 47% and $45.00, **Tarjeta** 53% and $50.00, and each product 1 unit.
  ```bash
  bako press AXButton Administración
  bako press AXCheckBox Hoy
  bako wait '$95.00'
  bako wait '47%'
  bako wait '53%'
  bako snapshot
  ```
- **Custom range:** The same days of 2025 have no sales.
  ```bash
  bako press AXCheckBox Personalizado
  bako fill year 2025 --nth 1
  bako fill year 2025 --nth 2
  bako wait 'No hay ventas en este periodo'
  ```
- **Return:** The seeded catalog is visible again.
  ```bash
  bako press AXButton Caja
  bako doctor
  ```

## Gotchas

- **Productos más vendidos** leaves delivery orders out by design.
- While Administration is visible, the doctor does not find the POS catalog.
