# Bako verification map

Read the index, then open the recipe for the changed user path. These journeys drive the actual macOS Tauri desktop.

## Baseline preconditions

- Start a disposable instance from the repository root using [verify-bako](../SKILL.md).
- The app opens in the POS in Español (México), MXN. The migrations load the menu, including Taco al pastor at $45.00. No credentials or manual seed are needed.
- Run `"$V" doctor "$RUN"` before driving the POS and on a separate run for each journey that requires a clean baseline.

## Driving and proof

- Use the literal AX role and name provided. If a control changes, capture a snapshot and report the mismatch; don't click by coordinates.
- Write transcripts, AX snapshots and any single-window screenshot under `$RUN`. For mutations, retain read-only proof from the same isolated database.
- Record each entry point separately. A skipped entry point is not verified by an alternate one.
- Stop the isolated instance and keep the proof. Report any unmet precondition without substituting a different journey.

## Features

1. [Cash checkout](./cash-checkout.md): add a seeded item, collect cash, and verify the stored payment.
2. [Administration](./administration.md): open the dashboard, refresh the current period, and return to the POS.
3. [Settings and backup dialog](./settings.md): open Settings from both workspaces, read the database location, and cancel the native Save dialog.
