# Delivery orders paid at the register

Uber Eats and DiDi orders are saved without a payment and confirmed later with the amount received.

## Sub-features

- `delivery-save` stores a pending order with its app reference.
- `delivery-restart` keeps the pending order after closing Bako.
- `delivery-cash` confirms the amount received at the register.

## How to get to it (user POV)

- Choose **Uber Eats** or **DiDi** in the open ticket and save it.
- Open **Delivery** in the POS header to confirm it.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Save:** The query returns `uber|A4582|0|1|0`: pending, with no total and no payment.
  ```bash
  bako press AXButton 'Agregar Coca Cola'
  open_ticket
  bako press AXCheckBox 'Uber Eats'
  bako fill 'Folio de la app (opcional)' A4582
  bako press AXButton 'Guardar pedido e imprimir etiquetas'
  bako wait 'Pedido #1 guardado'
  bako query 'SELECT channel,delivery_reference,total,confirmed_at IS NULL,(SELECT count(*) FROM payments) FROM orders'
  ```
- **Restart:** The pending count survives closing and reopening Bako.
  ```bash
  bako restart
  await_ready
  bako wait 'Delivery (1)'
  ```
- **Confirm:** The typed amount replaces the catalog price and the query returns `15000|cash|15000|1`.
  ```bash
  bako press AXButton 'Delivery (1)'
  bako press AXButton 'Confirmar cobro' --in 'Delivery pendientes'
  bako press AXCheckBox 'Efectivo en caja'
  bako fill 'Importe final' 150
  bako press AXButton 'Confirmar $150.00'
  bako wait 'Cobro del pedido #1 confirmado'
  bako query 'SELECT o.total,p.method,p.amount,o.confirmed_at IS NOT NULL FROM orders o JOIN payments p ON p.order_id=o.id'
  ```

## Gotchas

- The saved toast says one product was charged, but the order is still pending. Trust the query.
- With **Comandas** off Bako warns that labels were not printed.
