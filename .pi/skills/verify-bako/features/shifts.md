# Shifts

With shifts on, every sale belongs to an open shift, and closing it compares the counted cash with the expected cash.

## Sub-features

- `shift-required` blocks sales while no shift is open.
- `shift-open` records the opening cash.
- `shift-close` shows the report and stores the difference.
- `shift-history` lists the closed shift.

## How to get to it (user POV)

- Turn on **Sistema de turnos** in **Configuración → Características**.
- Choose **Abrir turno** in the POS sidebar. It becomes **Turno activo**, which closes the shift.
- Open **Administración → Turnos** for the history.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Try without a shift:** Bako refuses to charge and asks for an open shift.
  ```bash
  features on 'Sistema de turnos'
  bako press AXButton 'Agregar Taco al pastor'
  open_payment
  bako wait 'Debes abrir un turno'
  ```
- **Open and sell:** The pending ticket survives and is charged.
  ```bash
  open_shift 500
  charge 45.00 1
  ```
- **Close:** The report expects $545.00 and the query returns `closed|50000|54000|-500|1`.
  ```bash
  bako press AXButton 'Turno activo'
  bako fill 'Efectivo contado' 540
  bako press AXButton 'Cerrar turno' --in 'Cerrar turno'
  bako wait '$545.00' --in 'Reporte de turno'
  bako press AXButton Cerrar --in 'Reporte de turno'
  bako wait 'Abrir turno'
  bako query 'SELECT s.status,s.opening_cash,s.counted_cash,s.cash_difference,o.ticket_number FROM shifts s JOIN orders o ON o.shift_id=s.id'
  ```
- **Read the history:** The closed shift shows one order and its total.
  ```bash
  admin Turnos
  bako wait '1 Órdenes'
  bako wait '$45.00'
  ```

## Gotchas

- Expected cash is opening cash plus cash sales and cash in, minus cash out. Card sales do not count.
- Closing does not print. Reprint the report from the history; see [printing](./printing.md).
