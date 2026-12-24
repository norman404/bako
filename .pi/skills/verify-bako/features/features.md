# Optional features

The operator turns optional areas of Bako on or off, and the POS and Administration change at once.

## Sub-features

- `features-on` reveals the controls of each feature.
- `features-restart` keeps the choice after closing Bako.
- `features-off` hides them again.

## How to get to it (user POV)

- Open **Configuración → Características**.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Turn on:** Category buttons, the shift button and the new administration sections appear without restarting.
  ```bash
  features on Categorías 'Múltiples menús' 'Opciones de producto' Promociones 'Sistema de turnos' Comandas 'Ticket de venta'
  bako wait 'Bebidas'
  bako wait 'Abrir turno'
  admin Promociones
  bako wait 'Nueva promoción'
  bako press AXButton Caja
  ```
- **Restart:** All seven features are still on.
  ```bash
  bako restart
  await_ready
  bako wait 'Abrir turno'
  settings Características
  bako wait '7 de 7 activas' --in "$CFG"
  bako close "$CFG"
  ```
- **Turn off:** The controls disappear and both rows return `false`.
  ```bash
  features off Categorías 'Sistema de turnos'
  bako wait 'Bebidas' --gone
  bako wait 'Abrir turno' --gone
  bako query "SELECT key,value FROM feature_flags WHERE key IN ('categories_enabled','shift_management_enabled')"
  ```

## Gotchas

- A fresh run starts with only **Ticket de venta** on: `1 de 7 activas`.
- `features` sets an explicit state, so repeating it is safe. Pressing a switch by hand inverts it.
- The database holds more flags than this screen shows. Do not expect seven rows.
