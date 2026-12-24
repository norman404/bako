---
name: verify-bako
description: Drive the real Bako Tauri desktop point of sale on macOS after changes to the POS, checkout, delivery, shifts, printing, Administration, Settings, or backups. Starts an isolated instance, uses native accessibility controls, and records visible results, printed output and SQLite side effects.
---

# Verify Bako

Bako is a local-first desktop POS. Verify the Tauri window, not Vite in a browser: browser-only runs cannot exercise SQLite, native windows, or dialogs. The harness is for macOS only. It needs an unlocked desktop session, Xcode Command Line Tools, Python 3, Bun at the version in `package.json`, stable Rust, and Accessibility permission for the terminal. Window screenshots also need Screen Recording permission. No app login or credentials are required.

## Launch

Work from the Bako repository root in the checkout whose changes you need to verify. Give each run its own checkout. The harness allocates a loopback port and a new Tauri identifier, builds into disposable scratch space and disables updater endpoints. It never uses the installed app identifier or touches the user's open Bako instance. Do not run `bun run seed`; the app itself migrates the new SQLite database and loads the baseline menu, and the seed script targets the normal app identifier.

Run this in Bash from the repository root. Keep `RUN` even if launch fails so you can inspect the log and clean up.

```bash
set -eo pipefail
source .pi/skills/verify-bako/scripts/recipes.sh
RUN=$("$V" start)
printf '%s\n' "$RUN"
```

`start` prints the evidence directory under `${XDG_STATE_HOME:-$HOME/.local/state}/verify-bako/` and starts `bun run tauri dev --no-watch --config … -- --locked` with a frozen dependency install. A cold native compile takes from under a minute to several. Read `$RUN/launch.log` if start fails. Do not count an HTTP 200 or a live process as ready.

Every new shell needs `recipes.sh` sourced again and `RUN` set to the same directory.

## Doctor

Run `await_ready` before any interaction. It repeats `bako doctor` for up to five minutes while the build progresses; a passing check prints `ready`, the revision, process ID, loopback URL, migration count, and isolated SQLite path. It checks the checkout revision, the port owner, the native process's open database and the rendered seed product. A stopped run, another language or an app on the wrong screen does not pass. Never switch to an existing development server as a workaround.

```bash
await_ready
```

## Drive

Read [the feature map](features/README.md) and follow the matching recipe, step by step and in order. Do not use coordinates, invoke IPC directly, or write SQLite to make a journey pass.

| Command                     | Effect                                                                                    |
| --------------------------- | ----------------------------------------------------------------------------------------- |
| `bako snapshot`             | Lists role, name, description, value and state (`on`, `off`, `disabled`) of every control |
| `bako press ROLE NAME`      | Presses one enabled control                                                               |
| `bako fill NAME TEXT`       | Replaces the text of a field with real keystrokes                                         |
| `bako choose NAME OPTION`   | Picks an option of a select; on failure it lists the options offered                      |
| `bako toggle NAME on\|off`  | Leaves a switch or checkbox in that state                                                 |
| `bako wait TEXT`            | Waits until the text is visible, or absent with `--gone`                                  |
| `bako pick PATH`            | Completes the open native Save or Open dialog                                             |
| `bako close WINDOW`         | Closes a native window                                                                    |
| `bako screenshot FILE.png`  | Captures a window into the run directory                                                  |
| `bako query SQL`            | Reads the run's database; writes fail                                                     |
| `bako printer`              | Starts a loopback printer and prints its address                                          |
| `bako printed TEXT [COUNT]` | Waits for that many print jobs containing the text and shows them                         |
| `bako restart`              | Closes and reopens Bako on the same data                                                  |

- A name must match exactly one control. `*` at either end matches the rest of a name: `'Coca Cola*'`, `'*Turno activo*'`.
- `--in NAME` limits the search to one window, dialog or group. `--nth N` chooses among repeated names. `--timeout SECONDS` replaces the default of 8.
- Names follow what the screen shows, including case: `Guardar cambios`.

## Evidence

The harness appends every command and its result, failures included, to `$RUN/actions.log`. Print jobs stay as `print-N.txt` and `print-N.bin`. Take a screenshot for visual changes and inspect it before claiming visual proof. For writes, compare the query with the row the recipe expects: a toast alone does not prove persistence. The harness does not cover USB or label printers, signed updates, or other operating systems.

## Cleanup

On success or failure, stop only this run from the repository root and verify its artifacts remain:

```bash
bako stop
test -s "$RUN/launch.log"
test ! -e "$RUN/scratch"
```

`stop` terminates only the tracked process group and its loopback printer, and removes the scratch directory and the disposable SQLite data. It retains logs, screenshots and print jobs. If ownership cannot be established, stop and report the problem rather than killing by name. Do not shut down a separately opened Bako instance.

## Gotchas

- Do not edit files of the checkout while a run is alive. The development server reloads the page and can lose the state of the journey.
- If Bako exposes no windows, the desktop session is probably locked. Ask the user to unlock it; do not disable the lock.
- Keystrokes go to the run's process, so the user can keep working in other apps, except during `pick`: it brings Bako to the front, because macOS ignores the path shortcut of a panel whose app is behind another one. Clicking inside the run's windows breaks the journey.
- A date field is three fields: fill `month`, `day` and `year`, with `--nth` when the form has more than one date.

## Helpers

- `scripts/bako-verify` is the executable entry point. Run it without arguments to list its commands.
- `scripts/recipes.sh` defines `V`, `CFG` (the Settings window), `bako`, `await_ready` and the steps the recipes share: `settings TAB`, `features on|off NAME…`, `admin SECTION`, `open_shift CASH`, `open_payment`, `collect TOTAL ORDER`, `charge TOTAL ORDER`, `add_printer NAME ROLE ADDRESS` and `assign_comanda CATEGORY PRINTER`.
- `scripts/bako-ax.swift` is compiled by `start` into the run's scratch directory. Do not point it at another app or a Bako process that the harness did not start.

Use `/skill:maintain-verification-skill` when a feature changes an entry point, an accessible name, or a fixture the map depends on.
