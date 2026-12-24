# Printing a sale

With printers configured, a sale prints a ticket for the customer and a comanda for the kitchen.

## Sub-features

- `printer-create` saves a network printer and its role.
- `printer-test` sends a test page.
- `comanda-header` changes the title of every comanda.
- `sale-print` prints the ticket and one comanda per unit.

## How to get to it (user POV)

- **Ticket de venta** is on by default. Turn on **Comandas** in **Configuración → Funciones**.
- Maintain printers in **Configuración → Impresoras**.
- Choose the comanda printer of each category in **Administración → Categorías**.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Create printers:** The query returns `Caja|receipt|1` and `Cocina|comanda|0`.
  ```bash
  features on Categorías Comandas
  ADDRESS=$(bako printer)
  settings Impresoras
  add_printer Caja Ticket "$ADDRESS"
  add_printer Cocina Comanda "$ADDRESS"
  bako query 'SELECT name,role,is_default FROM printers ORDER BY 1'
  ```
- **Test and set the header:** The loopback printer receives the test page and Bako confirms the header.
  ```bash
  bako press AXButton 'Caja*' --in "$CFG"
  bako press AXButton Probar --in "$CFG"
  bako printed 'Conexión correcta'
  bako fill 'Texto de la comanda' 'COCINA CENTRAL' --in "$CFG"
  bako press AXButton 'Guardar texto de la comanda' --in "$CFG"
  bako wait 'Texto de la comanda guardado'
  bako close "$CFG"
  ```
- **Assign the kitchen:** Tacos print in Cocina; the other categories print no comanda.
  ```bash
  assign_comanda Tacos Cocina
  ```
- **Sell:** One ticket shows $115.00, and two comandas name `Taco al pastor`, never `Coca Cola`.
  ```bash
  bako press AXButton 'Agregar Taco al pastor'
  bako press AXButton 'Agregar Taco al pastor'
  bako press AXButton 'Agregar Coca Cola'
  charge 115.00 1
  bako printed 'Ticket #0001'
  bako printed 'COCINA CENTRAL' 2
  ```

## Gotchas

- **Impresoras** is listed while **Ticket de venta** or **Comandas** is on.
- Printed text follows the language of the app: `Nombre`, `Pago: Efectivo`, `Cambio`.
- `bako printer` starts a loopback TCP sink owned by the run. Never use the address of a real printer.
- The sink proves text and line breaks, not paper width, cut, or characters as a printer renders them.
- USB and label printers cannot be verified here.
