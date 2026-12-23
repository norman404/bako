# Administration

The POS operator can open a separate workspace for sales statistics and return to the cash register without closing the application.

## Sub-features

- `admin-open` switches from the POS to the dashboard.
- `admin-refresh` refreshes sales statistics for the current period.
- `admin-return` switches back to the POS.

## How to get to it (user POV)

- Choose **Administración** in the POS header. The dashboard is the default view.
- Choose **Actualizar** in the sales statistics view.
- Choose **POS** in the Administration header to return to the catalog.

## Driving it with macOS Accessibility

Preconditions: doctor passes, POS is visible and no payment dialog is open. Use the freshly seeded run for the empty sales case.

- **Enter:** Run `"$V" press "$RUN" AXButton 'ADMINISTRACIÓN' | tee "$RUN/admin-open.txt"`, then `"$V" snapshot "$RUN" | tee "$RUN/admin-dashboard.ax.txt"`. Expect `Estadísticas de ventas`, the `Resumen` tab and the `POS` button.
- **Refresh:** Run `"$V" press "$RUN" AXButton ACTUALIZAR | tee "$RUN/admin-refresh.txt"`. Wait for the dashboard to finish loading and run `"$V" snapshot "$RUN" | tee "$RUN/admin-refreshed.ax.txt"`. On the clean database, the dashboard shows no sales in the period, not an error.
- **Return:** Run `"$V" press "$RUN" AXButton POS | tee "$RUN/admin-return.txt"` and `"$V" doctor "$RUN" | tee "$RUN/admin-returned.txt"`. The seeded POS catalog is visible again.

## Gotchas

- Default `Hoy` is local time. Fresh data gives a deterministic no-sales state regardless of date; an existing sale may legitimately show totals.
- While Administration is visible, doctor won't find the POS product. Use an AX snapshot to inspect, then return through the POS button.
- This journey does not verify reports for a closed shift or other tabs.
