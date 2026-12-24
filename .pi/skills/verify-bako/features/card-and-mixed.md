# Card, mixed and change

A cashier can charge by card, split a sale between cash and card, or receive more cash than the total and return change.

## Sub-features

- `pay-card` charges the exact total to the terminal.
- `pay-mixed` applies cash and sends the rest to the card.
- `pay-change` computes change for cash above the total.
- `pay-short` blocks a cash amount below the total.

## How to get to it (user POV)

- Add a product and choose **Pagar**.
- Choose **Efectivo**, **Tarjeta** or **Mixto** in the payment dialog.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, no orders in the isolated database.

- **Card:** The dialog asks to charge the total on the terminal and saves order 1.
  ```bash
  bako press AXButton 'Agregar Taco al pastor'
  open_payment
  bako press AXCheckBox Tarjeta
  bako wait 'Cobra en la terminal'
  collect 45.00 1
  ```
- **Mixed:** With $35.00 in cash, $50.00 remains for the card.
  ```bash
  bako press AXButton 'Agregar Torta al pastor'
  open_payment
  bako press AXCheckBox Mixto
  bako fill 'Efectivo aplicado' 35
  bako wait '$50.00' --in Cobro
  collect 85.00 2
  ```
- **Change:** Receiving $100.00 for a $25.00 sale shows $75.00 of change.
  ```bash
  bako press AXButton 'Agregar Coca Cola'
  open_payment
  bako fill 'Efectivo recibido' 100
  bako wait '$75.00' --in Cobro
  collect 25.00 3
  ```
- **Short cash:** The dialog says that $15.00 is missing and the `Cobrar` row ends in `disabled`. The query returns `1|card|4500|`, `2|card|5000|`, `2|cash|3500|3500` and `3|cash|2500|10000`, with no fourth order.
  ```bash
  bako press AXButton 'Agregar Coca Cola'
  open_payment
  bako fill 'Efectivo recibido' 10
  bako wait Faltan --in Cobro
  bako wait '$15.00' --in Cobro
  bako snapshot --in Cobro
  bako press AXButton Cancelar
  bako query 'SELECT o.ticket_number,p.method,p.amount,p.cash_received FROM orders o JOIN payments p ON p.order_id=o.id ORDER BY 1,2'
  ```

## Gotchas

- Mixed payments start with half of the total in cash. Set the amount explicitly.
- `Efectivo recibido` exists for cash and `Efectivo aplicado` for mixed payments.
