# Reprints

From the shift history an administrator can print again a ticket, the comanda of chosen products, or the shift report.

## Sub-features

- `reprint-ticket` repeats the customer ticket.
- `reprint-comanda` repeats the comanda of the chosen products.
- `reprint-report` prints the report of the shift.

## How to get to it (user POV)

- Open **Administración → Turnos**, choose the shift, then **Ventas** and the sale.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Prepare a printed sale:** The sale prints one ticket and one comanda.
  ```bash
  features on Categorías Comandas 'Sistema de turnos'
  ADDRESS=$(bako printer)
  settings Impresoras
  add_printer Caja Ticket "$ADDRESS"
  add_printer Cocina Comanda "$ADDRESS"
  bako close "$CFG"
  assign_comanda Tacos Cocina
  open_shift 500
  bako press AXButton 'Agregar Taco al pastor'
  charge 45.00 1
  bako printed 'Ticket #0001'
  bako printed COMANDA
  ```
- **Reprint the ticket:** `printed` shows a second ticket with the same content.
  ```bash
  admin Turnos
  bako press AXButton '*Turno activo*'
  bako press AXCheckBox 'Ventas*'
  bako press AXButton '#1*'
  bako press AXButton 'Reimprimir ticket' --in 'Acciones del pedido'
  bako printed 'Ticket #0001' 2
  ```
- **Reprint the comanda:** Products start selected, and a second comanda arrives.
  ```bash
  bako press AXButton 'Reimprimir comanda' --in 'Acciones del pedido'
  bako press AXButton Imprimir --in 'Reimprimir comanda #1'
  bako wait 'Comanda #1 reenviada a imprimir'
  bako printed COMANDA 2
  ```
- **Reprint the report:** The report shows one order, $45.00 in cash and $545.00 expected.
  ```bash
  bako press AXButton 'Reimprimir reporte'
  bako printed 'REPORTE DE TURNO'
  ```

## Gotchas

- Reprinting the comanda of products whose category has no comanda printer shows an error instead of printing.
- `printed TEXT COUNT` waits for that many jobs, so a missing reprint fails instead of matching the first one.
