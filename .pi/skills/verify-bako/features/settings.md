# Settings and backup dialog

The operator can open native Settings separately from the sales screen, confirm the active database path and open or dismiss the operating system's save dialog.

## Sub-features

- `settings-pos` opens Settings from the POS header.
- `settings-admin` opens Settings from the Administration header.
- `settings-database` shows the current database path in Sistema.
- `settings-save-cancel` opens the native Save dialog and cancels without exporting.

## How to get to it (user POV)

- Click the gear labeled **Abrir configuración** in the POS or Administration header.
- Choose **Sistema**, then **Descargar copia**. Cancel the dialog. Close Settings via the macOS close control to test the other entry point.

## Driving it with macOS Accessibility

Preconditions: start at the POS, doctor passes, and the desktop user has not changed the isolated app locale. Use the run directory only; never choose a real backup.

- **Open from each workspace:** From POS run `"$V" press "$RUN" AXButton 'Abrir configuración' | tee "$RUN/settings-from-pos.txt"`, then `"$V" snapshot "$RUN" | tee "$RUN/settings-pos.ax.txt"`. Expect a second window with `General` and `Sistema`. After finishing the dialog steps below, close the Settings window using its native close control. Run `"$V" press "$RUN" AXButton 'ADMINISTRACIÓN'` and `"$V" press "$RUN" AXButton 'Abrir configuración' | tee "$RUN/settings-from-admin.txt"`. Capture a separate `"$V" snapshot "$RUN" | tee "$RUN/settings-admin.ax.txt"`; the Settings window must open from Administration too.
- **Inspect storage:** Run `"$V" press "$RUN" AXRadioButton Sistema | tee "$RUN/settings-system.txt"` and `"$V" snapshot "$RUN" | tee "$RUN/settings-system.ax.txt"`. The visible database path must match exactly `"$V" db-path "$RUN"`.
- **Open and cancel:** Run `"$V" press "$RUN" AXButton 'DESCARGAR COPIA' | tee "$RUN/settings-save-dialog.txt"` and `"$V" snapshot "$RUN" | tee "$RUN/settings-dialog.ax.txt"`. Expect native `Save` and `Cancel` buttons on an English macOS host. Run `"$V" press "$RUN" AXButton Cancel | tee "$RUN/settings-cancel.txt"` and `"$V" snapshot "$RUN" | tee "$RUN/settings-cancelled.ax.txt"`; the dialog disappears and Sistema remains.

## Gotchas

- The app locale doesn't control native file-picker labels. If the host isn't English, capture and use the actual accessible Cancel label and record it.
- Snapshot both windows; the harness deliberately refuses a screenshot when window selection is ambiguous.
- Cancellation does not prove export, restore, installation or restart. No endpoint is configured for updates in verification runs.
