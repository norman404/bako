# Cash checkout

A cashier adds a product to the current ticket, sees the total and pays in cash. A successful payment clears the ticket and persists a matching receipt.

## Sub-features

- `checkout-add` adds one seeded product to an empty ticket.
- `checkout-review` shows the item, total and exact cash received.
- `checkout-save` stores the order and cash payment and clears the ticket.

## How to get to it (user POV)

- Launch Bako and choose Taco al pastor in the POS catalog.
- In the wide layout use **Pagar** on the right. In a narrow window first open **Abrir cuenta** to see the same button.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, empty POS ticket, no orders and no configured printers in the isolated database. Run from the repository root and enable Bash `set -o pipefail`.

- **Baseline:** Run `"$V" snapshot "$RUN" | tee "$RUN/cash-before.ax.txt"` and `/usr/bin/sqlite3 -readonly "$("$V" db-path "$RUN")" 'SELECT (SELECT count(*) FROM orders), (SELECT count(*) FROM printers);' | tee "$RUN/cash-baseline.sqlite.txt"`. The catalog has `Agregar Taco al pastor` and SQLite returns `0|0`.
- **Add:** Run `"$V" press "$RUN" AXButton 'Agregar Taco al pastor' | tee "$RUN/cash-add.txt"`. In the narrow layout, if `Pagar` isn't in the snapshot, use `"$V" press "$RUN" AXButton 'Abrir cuenta' | tee "$RUN/cash-open-account.txt"` first. Run `"$V" snapshot "$RUN" | tee "$RUN/cash-cart.ax.txt"`; the ticket has one taco and totals $45.00.
- **Review:** Run `"$V" press "$RUN" AXButton Pagar | tee "$RUN/cash-open-payment.txt"` and `"$V" snapshot "$RUN" | tee "$RUN/cash-review.ax.txt"`. The cobro dialog shows $45.00 total and cash received, $0.00 change, and `COBRAR $45.00`. Capture it with `"$V" screenshot "$RUN" cash-review.png`.
- **Collect:** Run `"$V" press "$RUN" AXButton 'COBRAR $45.00' | tee "$RUN/cash-charge.txt"` and `"$V" snapshot "$RUN" | tee "$RUN/cash-result.ax.txt"`. Look for `Pedido #1 guardado` and an empty ticket.
- **Prove persistence:** Run `/usr/bin/sqlite3 -readonly "$("$V" db-path "$RUN")" 'SELECT o.ticket_number,o.channel,o.total,p.method,p.amount,p.cash_received,i.quantity,i.unit_price FROM orders o JOIN payments p ON p.order_id=o.id JOIN order_items i ON i.order_id=o.id; PRAGMA quick_check;' | tee "$RUN/cash-result.sqlite.txt"`. Expect exactly `1|local|4500|cash|4500|4500|1|4500` followed by `ok`.

## Gotchas

- The Spanish currency is compared visually as $45.00; SQLite stores cents.
- The saved toast is temporary, so capture the AX result right after pressing the button. The database row is the durable proof.
- Viewport state can change which ticket control is visible. Record whether you drove the wide or narrow entry point.
- Use a fresh run rather than charging twice if an action is repeated accidentally. Do not add a real printer.
