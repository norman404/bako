# Settings window and updates

The operator opens native Settings from either workspace, reads the database location, cancels a save and looks for updates.

## Sub-features

- `settings-pos` and `settings-admin` open Settings from the POS and from Administration.
- `settings-database` shows the path of the active database.
- `settings-save-cancel` dismisses the native Save dialog without exporting.
- `settings-updates` reports a failed update check.

## How to get to it (user POV)

- Choose **Configuración** in the POS sidebar, or the gear with that name in the Administration header.
- Choose **Sistema**.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Open from the POS:** A second window opens and its path matches `db-path` exactly.
  ```bash
  settings Sistema
  bako wait "$(bako db-path)" --in "$CFG"
  ```
- **Open and cancel:** The native dialog closes, no copy is reported, and the button works again.
  ```bash
  bako press AXButton 'Descargar copia' --in "$CFG"
  bako press AXButton Cancel
  bako wait 'Procesando base de datos' --gone
  bako press AXButton 'Descargar copia' --in "$CFG"
  bako press AXButton Cancel
  ```
- **Look for updates:** Verification runs have no update endpoint, so Bako reports the failure and stays usable.
  ```bash
  bako press AXButton 'Buscar actualizaciones ahora' --in "$CFG"
  bako wait 'No pudimos buscar actualizaciones' --in "$CFG"
  bako close "$CFG"
  ```
- **Open from Administration:** The same window opens from the second entry point.
  ```bash
  admin Resumen
  settings Sistema
  bako close "$CFG"
  bako press AXButton POS
  ```

## Gotchas

- Native dialog labels follow the language of macOS, not of Bako. These steps expect an English host.
- A canceled dialog does not prove an export. See [export and restore](./backup.md).
- Finding, downloading and installing a signed update cannot be verified here.
