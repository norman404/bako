# Language, currency and list order

The operator chooses the language, the currency and the order of the sales lists, and every window follows.

## Sub-features

- `regional-language` translates both windows at once.
- `regional-currency` changes the currency of the prices.
- `regional-order` sets newest or oldest first.
- `regional-restart` keeps the choice.

## How to get to it (user POV)

- Open **Configuración → General**.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Currency and order:** The query returns `es-MX|USD|ascending`.
  ```bash
  settings General
  bako choose MONEDA 'USD*' --in "$CFG"
  bako wait 'Configuración regional actualizada'
  bako choose 'ORDEN DE TURNOS Y VENTAS' 'Ascendente*' --in "$CFG"
  bako query 'SELECT locale,currency,shift_list_order FROM system_settings'
  ```
- **Language:** Settings and the POS switch to English without restarting.
  ```bash
  bako choose 'IDIOMA / REGIÓN (LOCALE)' 'English*' --in "$CFG"
  bako wait 'LANGUAGE / REGION (LOCALE)' --in 'Bako — Settings'
  bako wait 'Add Taco al pastor' --in Bako
  bako close 'Bako — Settings'
  ```
- **Restart:** Bako opens in English with the same currency.
  ```bash
  bako restart
  bako wait 'Add Taco al pastor' --timeout 30
  bako press AXButton 'Open settings'
  bako wait 'USD' --in 'Bako — Settings'
  ```
- **Return to Spanish:** The doctor passes again.
  ```bash
  bako choose 'LANGUAGE / REGION (LOCALE)' 'Español (México)*' --in 'Bako — Settings'
  bako close "$CFG"
  bako doctor
  ```

## Gotchas

- Product names are data and stay in Spanish.
- `doctor` and the helpers expect Spanish. Return to it before following another recipe.
- The Settings window changes its name with the language.
