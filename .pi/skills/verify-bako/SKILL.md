---
name: verify-bako
description: Drive the real Bako Tauri desktop point of sale on macOS after changes to checkout, Administration, or Settings. Starts an isolated instance, uses native accessibility controls, and records visible results and SQLite side effects.
---

# Verify Bako

Bako is a local-first desktop POS. Verify the Tauri window, not Vite in a browser: browser-only runs cannot exercise SQLite, native windows, or dialogs. The harness is for macOS only. It needs a logged-in desktop, Xcode Command Line Tools, Python 3, Bun at the version in `package.json`, stable Rust, and Accessibility permission for the terminal. Window screenshots also need Screen Recording permission. No app login or credentials are required.

## Launch

Work from the Bako repository root in the checkout whose changes you need to verify. Give each run its own checkout. The harness allocates a loopback port and a new Tauri identifier, builds into disposable scratch space and disables updater endpoints. It never uses the installed app identifier or touches the user's open Bako instance. Do not run `bun run seed`; the app itself migrates the new SQLite database and loads the baseline menu, and the seed script targets the normal app identifier.

Run this in Bash from the repository root. Keep `RUN` even if launch fails so you can inspect the log and clean up.

```bash
set -o pipefail
V=.pi/skills/verify-bako/scripts/bako-verify
RUN=$("$V" start)
printf '%s\n' "$RUN"
```

`start` prints the evidence directory under `${XDG_STATE_HOME:-$HOME/.local/state}/verify-bako/` and starts `bun run tauri dev --no-watch --config … -- --locked` with a frozen dependency install. A cold native compile can take several minutes. Read `$RUN/launch.log` if start fails. Do not count an HTTP 200 or a live process as ready.

## Doctor

From the repository root run `"$V" doctor "$RUN"` before any interaction. Retry while the build progresses, up to five minutes; a passing check prints `ready`, the revision, process ID, loopback URL, migration count, and isolated SQLite path. It checks the checkout revision, the port owner, the native process's open database and the rendered seed product. A stopped run or an app on the wrong screen does not pass. Return to `POS` if you intentionally switched to Administration. Never switch to an existing development server as a workaround.

```bash
"$V" doctor "$RUN" | tee "$RUN/doctor.txt"
```

## Drive

Read [the feature map](features/README.md) and follow the matching recipe. Run all commands from the Bako root, with `V` and `RUN` set as above. `snapshot` lists native roles, accessible names and values; `press` requires exactly one match in the isolated process. Wait for the expected control or state in a new snapshot before driving the next step. Do not use coordinates, invoke IPC directly, or write SQLite to make a journey pass.

```bash
"$V" snapshot "$RUN" | tee "$RUN/before.ax.txt"
"$V" press "$RUN" AXButton 'Agregar Taco al pastor' | tee "$RUN/add.txt"
"$V" snapshot "$RUN" | tee "$RUN/after.ax.txt"
```

## Evidence

Retain `launch.log`, `run.json`, the doctor output and each action plus its before/after AX snapshots. Capture the target window with `"$V" screenshot "$RUN" pos.png` when it is the only visible Bako window; use AX snapshots for multi-window flows. Inspect the screenshot before claiming visual proof. For writes, query only the run's database with `/usr/bin/sqlite3 -readonly "$("$V" db-path "$RUN")"` and capture the expected row. A toast alone does not prove persistence. The harness does not cover hardware printers, signed updates, or desktop behavior on other operating systems.

## Cleanup

On success or failure, stop only this run from the repository root and verify its artifacts remain:

```bash
"$V" stop "$RUN"
test -s "$RUN/launch.log"
test ! -e "$RUN/scratch"
```

`stop` terminates only the tracked process group and removes its scratch directory and disposable SQLite data. It retains the run log, snapshots, screenshots and read-only query output. Check that the run's port is free; do not kill another process that later uses that port. If ownership cannot be established, stop and report the problem rather than killing by name. Do not shut down a separately opened Bako instance.

## Helpers

- `scripts/bako-verify` is the executable entry point for `start`, `doctor`, `snapshot`, `press`, `screenshot`, `db-path` and `stop` as shown above.
- `scripts/bako-ax.swift` is compiled by `start` into the run's scratch directory. Do not point it at another app or a Bako process that the harness did not start.

Use `/skill:maintain-verification-skill` when a feature changes an entry point, an accessible name, or a fixture the map depends on.
