# Cash checkout

A cashier adds a product to the ticket, sees the total and pays in cash. A successful payment clears the ticket and persists a matching receipt.

## Sub-features

- `checkout-add` adds one seeded product to an empty ticket.
- `checkout-review` shows the item, the total and the exact cash received.
- `checkout-save` stores the order and its payment and clears the ticket.

## How to get to it (user POV)

- Choose a product in the POS catalog.
- In a wide window use **Pagar** on the right. In a narrow window open **Abrir cuenta** first.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, empty ticket, no orders and no printers.

- **Baseline:** The query returns `0|0`.
  ```bash
  bako query 'SELECT (SELECT count(*) FROM orders),(SELECT count(*) FROM printers)'
  ```
- **Add:** The ticket has one taco and totals $45.00.
  ```bash
  bako press AXButton 'Agregar Taco al pastor'
  open_ticket
  bako wait 'Aumentar Taco al pastor'
  bako wait '$45.00'
  ```
- **Review:** The dialog shows $45.00 of total and cash received, $0.00 of change and `Cobrar $45.00`.
  ```bash
  bako press AXButton Pagar
  bako snapshot --in 'Confirmar cobro'
  bako screenshot cash-review.png
  ```
- **Collect:** The sale is saved and the ticket is empty.
  ```bash
  bako press AXButton 'Cobrar $45.00'
  bako wait 'Pedido #1 guardado'
  bako wait 'Aumentar Taco al pastor' --gone
  ```
- **Prove persistence:** Expect exactly `1|local|4500|cash|4500|4500|1|4500`.
  ```bash
  bako query 'SELECT o.ticket_number,o.channel,o.total,p.method,p.amount,p.cash_received,i.quantity,i.unit_price FROM orders o JOIN payments p ON p.order_id=o.id JOIN order_items i ON i.order_id=o.id'
  ```

## Gotchas

- The screen shows $45.00; SQLite stores cents.
- The saved toast is temporary. The row is the durable proof.
- Use a fresh run instead of charging twice if an action was repeated by accident.
