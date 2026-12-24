# Card, mixed and change

A cashier can charge by card, split a sale between cash and card, or receive more cash than the total and return change.

## Sub-features

- `pay-card` charges the exact total to the terminal.
- `pay-mixed` applies cash and sends the rest to the card.
- `pay-change` computes change for cash above the total.
- `pay-short` blocks a cash amount below the total.

## How to get to it (user POV)

- Add a product, open **Abrir cuenta** and choose **Pagar**.
- Choose **Efectivo**, **Tarjeta** or **Mixto** in the payment dialog.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, no orders in the isolated database.

- **Card:** The dialog confirms an exact card charge and saves order 1.
  ```bash
  bako press AXButton 'Agregar Taco al pastor'
  open_payment
  bako press AXCheckBox TARJETA
  bako wait 'Cobro exacto con tarjeta'
  collect 45.00 1
  ```
- **Mixed:** With $35.00 in cash, $50.00 remains for the card.
  ```bash
  bako press AXButton 'Agregar Torta al pastor'
  open_payment
  bako press AXCheckBox MIXTO
  bako fill 'EFECTIVO APLICADO' 35
  bako wait '$50.00' --in 'Confirmar cobro'
  collect 85.00 2
  ```
- **Change:** Receiving $100.00 for a $25.00 sale shows $75.00 of change.
  ```bash
  bako press AXButton 'Agregar Coca Cola'
  open_payment
  bako fill 'EFECTIVO RECIBIDO' 100
  bako wait '$75.00' --in 'Confirmar cobro'
  collect 25.00 3
  ```
- **Short cash:** The `COBRAR $25.00` row ends in `disabled`. The query returns `1|card|4500|`, `2|card|5000|`, `2|cash|3500|3500` and `3|cash|2500|10000`, with no fourth order.
  ```bash
  bako press AXButton 'Agregar Coca Cola'
  open_payment
  bako fill 'EFECTIVO RECIBIDO' 10
  bako snapshot --in 'Confirmar cobro'
  bako press AXButton CANCELAR
  bako query 'SELECT o.ticket_number,p.method,p.amount,p.cash_received FROM orders o JOIN payments p ON p.order_id=o.id ORDER BY 1,2'
  ```

## Gotchas

- Mixed payments start with half of the total in cash. Set the amount explicitly.
- `EFECTIVO RECIBIDO` exists for cash and `EFECTIVO APLICADO` for mixed payments.
