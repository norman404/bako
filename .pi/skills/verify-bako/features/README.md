# Bako verification map

Read the index, then open the recipe for the changed user path. These journeys drive the actual macOS Tauri desktop.

## Baseline preconditions

- Start a disposable instance from the repository root using [verify-bako](../SKILL.md), with `recipes.sh` sourced and `RUN` set.
- The app opens in the POS in Español (México), MXN. The migrations load ten products, including Taco al pastor at $45.00. No credentials or manual seed are needed.
- Only **Ticket de venta** starts on. Each recipe turns on the features it needs.
- Every recipe expects a fresh run: order numbers, totals and query results depend on it.

## Driving and proof

- Run the steps in order. The text of each step is the expected result; compare it with the output instead of trusting the exit code alone.
- Use the literal names provided. If a control changed, capture a snapshot and report the mismatch; don't click by coordinates.
- Classify a mismatch as an outdated map, when the change was intended, or as a regression.
- Record each entry point separately. A skipped entry point is not verified by an alternate one.
- Stop the isolated instance and keep the proof. Report any unmet precondition without substituting a different journey.

## Features

### Sell

1. [Cash checkout](./cash-checkout.md): add a product, collect cash, and verify the stored payment.
2. [Ticket editing and search](./ticket.md): find products, change quantities, name and empty the ticket.
3. [Card, mixed and change](./card-and-mixed.md): the other payment methods, change, and short cash.
4. [Delivery paid at the register](./delivery.md): save a pending order, reopen Bako, and confirm its amount.
5. [Delivery paid in the app or canceled](./delivery-app-and-cancel.md): confirm without register cash, or void.

### Catalog

6. [Products](./products.md): create, edit, sell and archive.
7. [Composite products](./composite-products.md): sell several products as one.
8. [Categories](./categories.md): filter the POS and maintain categories.
9. [Menus](./menus.md): assign products to a second menu and switch.
10. [Product options](./modifiers.md): required groups and paid extras.
11. [Buy and pay promotions](./promotions.md): 2x1 inside and outside its schedule.
12. [Bundle promotions](./bundle-promotions.md): several products at a fixed price.

### Shifts and Administration

13. [Shifts](./shifts.md): required shift, opening, closing and difference.
14. [Cash movements](./cash-movements.md): money in and out without a sale.
15. [Edit and void a sale](./sale-corrections.md): correct or cancel a saved order.
16. [Reopen a paid sale](./reopen-sale.md): add, return or swap products, collect the difference, and read the history.
17. [Administration and sales statistics](./administration.md): empty and real totals by period.

### Printing

18. [Printing a sale](./printing.md): printers, test page, ticket and comanda.
19. [Reprints](./reprints.md): ticket, comanda and shift report.

### Settings

20. [Settings window and updates](./settings.md): both entry points, database path, canceled save, and update check.
21. [Optional features](./features.md): turn areas on and off.
22. [Language, currency and list order](./regional.md): translate Bako and change the currency.
23. [Export and restore](./backup.md): save a copy and replace the data with it.

## Not verified here

USB and label printers, finding and installing a signed update, and the relaunch of an installed app after a restore.
