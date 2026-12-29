# Reopen a paid sale

A customer who already paid wants to add or return something. The cashier reopens the sale, charges or returns only the difference, and the sale keeps its number and its history.

## Sub-features

- `reopen-charge` adds products and collects the difference.
- `reopen-refund` removes products and returns the difference with a reason.
- `reopen-swap` changes a product for another of the same price without a payment.
- `sale-history` shows every change of the sale.

## How to get to it (user POV)

- Press **Ventas** in the POS sidebar, choose the sale and press **Reabrir**.
- The history also appears in **Administración → Turnos**, inside the sale.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Prepare a sale and an account in progress:** Order 1 is paid and another account has one drink.
  ```bash
  features on 'Sistema de turnos'
  open_shift 500
  bako press AXButton 'Agregar Taco al pastor'
  charge 45.00 1
  bako press AXButton 'Agregar Coca Cola'
  ```
- **Reopen and charge:** Only $50.00 is collected, the account with the drink comes back, and the query returns `9500|card|5000` and `9500|cash|4500`.
  ```bash
  bako press AXButton Ventas
  bako press AXButton Reabrir --in Ventas
  bako wait 'Ya pagado'
  bako press AXButton 'Agregar Taco de asada'
  bako wait 'Por cobrar'
  bako press AXButton Cobrar
  bako press AXCheckBox Tarjeta --in 'Pedido #1'
  bako press AXButton Cobrar --in 'Pedido #1'
  bako wait 'Pedido #1 actualizado'
  bako wait Vaciar
  bako query 'SELECT o.total,p.method,p.amount FROM orders o JOIN payments p ON p.order_id=o.id ORDER BY p.method'
  ```
- **Return:** **Devolver** stays disabled until there is a reason, and the query returns `5000|card|5000`.
  ```bash
  bako press AXButton Ventas
  bako press AXButton Reabrir --in Ventas
  bako press AXButton '*Taco al pastor*' --in 'Pedido #1'
  bako press AXButton 'Eliminar Taco al pastor'
  bako wait 'Por devolver'
  bako press AXButton Devolver
  bako wait 'Devolver en efectivo'
  bako fill Motivo 'Pidió uno de más'
  bako press AXButton Devolver --in 'Pedido #1'
  bako wait 'Por devolver' --gone
  bako query 'SELECT o.total,p.method,p.amount FROM orders o JOIN payments p ON p.order_id=o.id'
  ```
- **Swap for the same price:** **Guardar cambios** saves without asking for a payment.
  ```bash
  bako press AXButton Ventas
  bako press AXButton Reabrir --in Ventas
  bako press AXButton '*Taco de asada*' --in 'Pedido #1'
  bako press AXButton 'Eliminar Taco de asada'
  bako press AXButton 'Agregar Flan napolitano'
  bako press AXButton 'Guardar cambios'
  bako wait 'Guardar cambios' --gone
  ```
- **History:** The query returns `4500|9500|0|5000|`, `9500|5000|-4500|0|Pidió uno de más` and `5000|5000|0|0|`.
  ```bash
  bako press AXButton Ventas
  bako wait Historial --in Ventas
  bako wait 'Pidió uno de más' --in Ventas
  bako screenshot reopen-history.png
  bako press AXButton Cerrar --in Ventas
  bako query 'SELECT total_before,total_after,cash_change,card_change,reason FROM order_changes ORDER BY created_at'
  ```

## Gotchas

- The product rows of the catalog are named `Agregar …`. Limit the rows of the sale with `--in 'Pedido #1'`.
- **Ventas** is disabled while a sale is reopened. **Cancelar** or **Descartar cambios** leaves the sale as it was.
- Only local sales of the open shift are listed; with shifts off, those of today.
- **Editar** in Administración also writes to the history, but does not ask for a reason.
