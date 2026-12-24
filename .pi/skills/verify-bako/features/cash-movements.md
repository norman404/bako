# Cash movements

During a shift the cashier records money that enters or leaves the register without a sale.

## Sub-features

- `movement-add` records cash in or out.
- `movement-delete` removes a record.
- `movement-edit` corrects its type, amount or reason.
- `movement-expected` changes the cash expected at closing.

## How to get to it (user POV)

- Open a shift and choose **Movimientos** in the POS sidebar.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Add and delete:** The record appears, then the query returns `0`.
  ```bash
  features on 'Sistema de turnos'
  open_shift 500
  bako press AXButton Movimientos
  bako press AXCheckBox Entrada
  bako fill Monto 200
  bako fill Motivo Cambio
  bako press AXButton Agregar --in 'Movimientos de caja'
  bako press AXButton 'Eliminar Cambio'
  bako press AXButton Eliminar --in '¿Eliminar este movimiento?'
  bako wait 'Movimiento eliminado'
  bako query 'SELECT count(*) FROM cash_movements'
  ```
- **Add and edit:** A movement recorded as cash in by mistake becomes cash out. The query returns `expense|7000|Hielo`.
  ```bash
  bako press AXCheckBox Entrada
  bako fill Monto 80
  bako fill Motivo Hielo
  bako press AXButton Agregar --in 'Movimientos de caja'
  bako press AXButton 'Editar Hielo'
  bako press AXCheckBox Salida
  bako fill Monto 70
  bako press AXButton Guardar
  bako wait 'Cancelar edición' --gone
  bako query 'SELECT type,amount,reason FROM cash_movements'
  bako press AXButton Cerrar --in 'Movimientos de caja'
  ```
- **Check the expected cash:** The active shift expects $430.00: $500.00 minus $70.00.
  ```bash
  admin Turnos
  bako press AXButton '*Turno activo*'
  bako wait '$430.00'
  ```

## Gotchas

- The edit and delete buttons are named after the reason: `Editar Hielo`, `Eliminar Hielo`.
- The reason also sits in the text field while typing. Prove a saved movement with the query, not by waiting for its reason.
