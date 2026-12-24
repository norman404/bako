# Export and restore

The operator can save a copy of the database and later replace all current data with it.

## Sub-features

- `backup-export` writes a valid SQLite copy.
- `backup-restore` replaces the current data after a confirmation.
- `backup-safety` keeps a copy of the replaced data.

## How to get to it (user POV)

- Open **Configuración → Sistema** and choose **Descargar copia** or **Restaurar base de datos**.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Export:** The file contains a healthy database: `ok` and `0` orders.
  ```bash
  settings Sistema
  bako press AXButton 'DESCARGAR COPIA' --in "$CFG"
  bako pick "$RUN/export.sqlite"
  bako wait 'Copia de seguridad descargada'
  /usr/bin/sqlite3 -readonly "$RUN/export.sqlite" 'PRAGMA quick_check; SELECT count(*) FROM orders'
  bako close "$CFG"
  ```
- **Change the data:** The query returns `1` order in the active database.
  ```bash
  bako press AXButton 'Agregar Taco al pastor'
  charge 45.00 1
  bako query 'SELECT count(*) FROM orders'
  ```
- **Restore:** Bako warns about the replacement, closes, and comes back with `0` orders.
  ```bash
  settings Sistema
  bako press AXButton 'RESTAURAR BASE DE DATOS' --in "$CFG"
  bako pick "$RUN/export.sqlite"
  bako wait 'Bako se reiniciará'
  bako press AXButton 'RESTAURAR BASE DE DATOS' --in 'Restaurar base de datos'
  sleep 5
  bako restart
  await_ready
  bako query 'SELECT count(*) FROM orders'
  ```
- **Check the safety copy:** The automatic copy still has the `1` replaced order.
  ```bash
  /usr/bin/sqlite3 -readonly "$(dirname "$(bako db-path)")"/backups/pre-restore-*.sqlite 'SELECT count(*) FROM orders'
  ```

## Gotchas

- `pick` types the path in the native dialog. Pass absolute paths inside `$RUN` only; never choose a real backup.
- In development the page server ends when Bako restarts itself, so `bako restart` is required after a restore. This proves the data, not the automatic relaunch of an installed app.
