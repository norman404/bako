# Ticket editing and product search

The cashier finds products, adjusts the open ticket before charging, and can name or empty it.

## Sub-features

- `ticket-search` narrows the catalog and restores it.
- `ticket-quantity` raises, lowers and removes lines while the total follows.
- `ticket-name` stores the name of the order.
- `ticket-empty` discards the open ticket.

## How to get to it (user POV)

- Type in **Buscar productos** above the catalog.
- Open the ticket with **Abrir cuenta** and use the buttons on each line, **Nombre del pedido** or **Vaciar comanda**.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible, empty ticket.

- **Search:** Only the two tortas remain while the search is active, then the full catalog returns.
  ```bash
  bako fill 'Buscar productos' torta
  bako wait 'Agregar Taco al pastor' --gone
  bako press AXButton 'Limpiar búsqueda'
  bako wait 'Agregar Taco al pastor'
  ```
- **Change quantities:** The total goes to $115.00, then $70.00, and the Coca Cola line disappears.
  ```bash
  bako press AXButton 'Agregar Taco al pastor'
  bako press AXButton 'Agregar Coca Cola'
  open_ticket
  bako press AXButton 'Aumentar Taco al pastor'
  bako wait '$115.00'
  bako press AXButton 'Disminuir Taco al pastor'
  bako wait '$70.00'
  bako press AXButton 'Eliminar Coca Cola'
  bako wait 'Aumentar Coca Cola' --gone
  ```
- **Name and charge:** The query returns `Mesa 4|4500|1`.
  ```bash
  bako fill 'Nombre del pedido' 'Mesa 4'
  bako press AXButton Pagar
  collect 45.00 1
  bako query 'SELECT o.order_name,o.total,i.quantity FROM orders o JOIN order_items i ON i.order_id=o.id'
  ```
- **Empty:** The ticket shows its empty state and the query still returns `1`.
  ```bash
  bako press AXButton 'Agregar Taco al pastor'
  open_ticket
  bako press AXButton 'Vaciar comanda'
  bako wait 'AÚN NO HAY PRODUCTOS'
  bako query 'SELECT count(*) FROM orders'
  ```

## Gotchas

- Emptying asks for no confirmation.
- Product toasts mention the same names as the ticket lines. Assert on the line buttons, not on the product name.
