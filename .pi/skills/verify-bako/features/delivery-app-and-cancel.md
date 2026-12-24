# Delivery orders paid in the app or canceled

A pending delivery can be confirmed as paid in the app, without register cash, or canceled.

## Sub-features

- `delivery-platform` confirms an order paid in the app.
- `delivery-cancel` voids a pending order.

## How to get to it (user POV)

- Open **Delivery** in the POS sidebar with at least one pending order.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Save two orders:** Both orders are saved and the sidebar shows `Delivery (2)`.
  ```bash
  bako press AXButton 'Agregar Coca Cola'
  bako press AXCheckBox 'DiDi'
  bako press AXButton 'Guardar e imprimir'
  bako wait 'Pedido #1 guardado'
  bako press AXButton 'Agregar Coca Cola'
  bako press AXCheckBox 'Uber Eats'
  bako press AXButton 'Guardar e imprimir'
  bako wait 'Pedido #2 guardado'
  ```
- **Cancel one:** Bako asks for confirmation and the order leaves the list.
  ```bash
  bako press AXButton 'Delivery (2)'
  bako press AXButton 'Uber Eats #2*'
  bako press AXButton Anular --in 'Delivery pendientes'
  bako press AXButton 'Anular pedido' --in '¿Anular pedido #2?'
  bako wait 'Pedido #2 anulado'
  ```
- **Confirm the other:** No amount is requested for an app payment.
  ```bash
  bako press AXCheckBox 'Pagado en app'
  bako press AXButton 'Confirmar cobro' --in 'Delivery pendientes'
  bako wait 'Cobro del pedido #1 confirmado'
  ```
- **Prove persistence:** Expect `1|didi|2500|platform|0|0` and `2|uber|0|||1`.
  ```bash
  bako query 'SELECT o.ticket_number,o.channel,o.total,p.method,p.amount,o.voided_at IS NOT NULL FROM orders o LEFT JOIN payments p ON p.order_id=o.id ORDER BY 1'
  ```

## Gotchas

- An app payment records the catalog total on the sale and 0 on the payment, so it never counts as register cash.
- The oldest order starts selected. Choose another one in the list before confirming or canceling it.
