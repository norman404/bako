# Edit and void a sale

An administrator can correct the quantities or payment of a saved sale, or void it, from the shift history.

## Sub-features

- `sale-edit` changes quantities and payment.
- `sale-void` cancels the sale and keeps its record.

## How to get to it (user POV)

- Open **Administración → Turnos**, choose the shift, then **Ventas** and the sale.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Prepare a sale:** Order 1 is saved in an open shift.
  ```bash
  features on 'Sistema de turnos'
  open_shift 500
  bako press AXButton 'Agregar Taco al pastor'
  charge 45.00 1
  ```
- **Edit:** Three tacos and $200.00 give $65.00 of change, and the query returns `13500|3|cash|13500|20000`.
  ```bash
  admin Turnos
  bako press AXButton '*Turno activo*'
  bako press AXCheckBox 'Ventas*'
  bako press AXButton '#1*'
  bako press AXButton Editar --in 'Acciones del pedido'
  bako press AXButton 'Aumentar Taco al pastor'
  bako press AXButton 'Aumentar Taco al pastor'
  bako fill 'Efectivo recibido' 200
  bako wait '$65.00' --in 'Editar pedido #1'
  bako press AXButton 'Guardar cambios'
  bako wait 'Editar pedido #1' --gone
  bako query 'SELECT o.total,i.quantity,p.method,p.amount,p.cash_received FROM orders o JOIN order_items i ON i.order_id=o.id JOIN payments p ON p.order_id=o.id'
  ```
- **Void:** The sale stays in the database and the query returns `13500|1`.
  ```bash
  bako press AXButton 'Anular pedido' --in 'Acciones del pedido'
  bako press AXButton 'Anular pedido' --in '¿Anular pedido #1?'
  bako wait Anulado
  bako query 'SELECT total,voided_at IS NOT NULL FROM orders'
  ```

## Gotchas

- The order row joins number, time, name, products, payment and total. Match it with `#1*`.
- After saving an edit the sale stays open and its actions remain visible.
