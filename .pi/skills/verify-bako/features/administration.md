# Administration and sales statistics

The operator opens a separate workspace for sales statistics and returns to the cash register without closing Bako.

## Sub-features

- `admin-open` switches from the POS to the dashboard.
- `admin-empty` shows a period without sales.
- `admin-sales` adds up the sales of the period.
- `admin-period` changes the period.
- `admin-return` switches back to the POS.

## How to get to it (user POV)

- Choose **Administración** in the POS sidebar. **Resumen** is the default view.
- Choose **Hoy**, **Semana** or **Mes**, and **Actualizar** to refresh.
- Choose **POS** to return to the catalog.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Open without sales:** The dashboard opens on **Semana**, and `Actualizar` shows no sales, not an error.
  ```bash
  bako press AXButton Administración
  bako wait 'Estadísticas de ventas'
  bako press AXButton Actualizar
  bako wait 'No hay ventas en este periodo.'
  bako press AXButton POS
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
- **Read the statistics:** Sales add up to $95.00, split by payment method and by product.
  ```bash
  bako press AXButton Administración
  bako press AXCheckBox Hoy
  bako wait '$95.00' --in Resumen
  bako wait '$45.00 · 47%' --in Resumen
  bako wait '$50.00 · 53%' --in Resumen
  bako snapshot --in Resumen
  ```
- **Return:** The seeded catalog is visible again.
  ```bash
  bako press AXButton POS
  bako doctor
  ```

## Gotchas

- Do not type dates in **Personalizado**: it can crash the page and leave Bako on its splash screen with the database locked. Use `bako restart` to recover.
- **Productos más vendidos** leaves delivery orders out by design.
- While Administration is visible, the doctor does not find the POS catalog.
