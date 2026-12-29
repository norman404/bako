# Database

This guide elaborates on [`BAKO.md`](../../BAKO.md). If anything here conflicts with `BAKO.md`, `BAKO.md` wins.

## Client (`src/db/client.ts`)

The frontend never talks to SQLite directly. It goes through
`drizzle-orm/sqlite-proxy`. Drizzle only shapes queries and results; the actual SQL
execution is a proxy function (`executeSql`) that forwards `run` calls to the
`db_execute` Tauri command and `all` / `values` / `get` calls to `db_select`. Both run on
a single pinned connection held by `DatabaseState` in `src-tauri/src/database.rs`.

`@tauri-apps/plugin-sql` only creates the file and applies pending migrations at startup.
It does not carry queries: its pool can run `BEGIN`, the statements and `COMMIT` on
different connections, which breaks transactions.

### Serialization: `runExclusive` + `databaseQueue`

All database access — every query on `db`, `closeDatabase()`, and each `withTransaction()`
call as a whole — is funneled through a single function:

```ts
function runExclusive<T>(operation: () => Promise<T>): Promise<T> {
  const scheduledOperation = databaseQueue.catch(() => undefined).then(operation);
  databaseQueue = scheduledOperation.then(() => undefined, () => undefined);
  return scheduledOperation;
}
```

`databaseQueue` is a module-level `Promise<void>` that each call chains onto. There is
no mutex library involved on the TypeScript side — it's a hand-rolled promise chain that
guarantees at most one operation is in flight at any time, in call order. A whole
transaction counts as one operation.

Transactions are also isolated in Rust. `db_begin` locks the pinned connection, runs
`BEGIN IMMEDIATE` and returns a `transactionId`. Every statement issued through the `tx`
client carries that id, and `db_commit` or `db_rollback` releases the connection. A query
without the id waits until then, so it cannot run inside another operation's transaction.

If the webview reloads or dies mid-transaction, nobody sends that commit or rollback.
`db_reset` runs at startup, rolls back every transaction the previous page left open and
releases the connection; statements and waiting `db_begin` calls of that page fail.

### Exports

- `db` — the Drizzle instance, created via `createDatabase(execute)`, where every
  `execute` call is wrapped in `runExclusive`.
- `initDatabase()` — calls `db_reset`, then loads `bako.db` through
  `@tauri-apps/plugin-sql`, which creates the file and applies pending migrations, then
  closes that pool. Called once from
  `src/main.tsx` at startup. The pinned connection opens on the first query.
- `closeDatabase()` — closes the pinned connection (`db_close`) through `runExclusive`;
  used by the database backup/restore flow in `settings` before swapping the `bako.db`
  file. The next query reopens it.
- `withTransaction(operation)` — runs `operation` between `db_begin` and `db_commit`, or
  `db_rollback` if it throws, as a single `runExclusive` operation.
- `DatabaseClient` — the type of `db`, used to type transaction callbacks.

## Schema (`src/db/schema.ts`)

The tables, all declared with `sqliteTable(...)`:

`menus`, `categories`, `products`, `productMenus`, `modifierGroups`, `modifierOptions`,
`categoryModifierGroups`, `productModifierGroups`, `orderItemModifiers`,
`shifts`, `orders`, `payments`, `cashMovements`, `orderItems`, `printers`,
`systemSettings`, `featureFlags`, `productComponents`, `promotions`, `promotionTargets`,
`orderPromotions`, `orderChanges`.

Delivery orders use `orders.channel`, `delivery_reference`, `confirmed_at`, and
`financial_shift_id`. `shift_id` preserves the creation shift; money belongs to the
confirmation shift. Pending deliveries have no payment and a zero financial total.
The closure transaction freezes their IDs in `shifts.delivery_pending_ids` so later
confirmation or cancellation cannot change a closed cut's pending list. See
[`../delivery.md`](../delivery.md) for the operational and reporting rules.

The historical `customers` table, `orders.customer_id` column, `delivery_persons` table,
and `orders.delivery_person_id` column remain in existing databases because their
migrations are immutable; none are declared in the active TypeScript schema.

Prices and money fields (`price`, `priceDelta`, `total`, `amount`, `cash_received`,
`unitPrice`, `openingCash`, `countedCash`, `cashDifference`) are `integer` columns. In
`payments`, `amount` is the amount applied to the order and `cash_received` preserves
cash handed over for change — see
[ADR-0001](../adr/0001-prices-in-cents.md) for why cents are stored as whole
integers rather than floats.

## Migrations — Tauri-only

Migrations are registered exclusively in `src-tauri/src/lib.rs`, inside `run()`, as a
`Vec<Migration>` passed to `tauri_plugin_sql::Builder::default().add_migrations(DATABASE_URL, migrations)`.
Each `Migration` entry has a sequential `version` field (1 through
`CURRENT_MIGRATION_VERSION`) and its SQL body pulled in with
`include_str!("../migrations/NNNN_name.sql")`. There is no TypeScript migration
runner — `tauri_plugin_sql` applies these against `bako.db` on app startup.

**Filename gap:** in `src-tauri/migrations/`, the numbering jumps from
`0003_payments.sql` straight to `0005_system_settings.sql` — there is no
`0004_*.sql` file. This is a gap in the **filename** sequence only: the `version`
field registered in `lib.rs` is fully sequential, no gap — `version: 4` maps to
`0003_payments.sql` and `version: 5` maps to `0005_system_settings.sql` directly.
No migration was skipped or reverted at the applied-version level.
`src-tauri/src/database_migrations.rs` (a startup compatibility-repair plugin for
the printer-label-orientation migration's `_sqlx_migrations` history) does not
reference or explain the missing `0004` filename. Nothing in the codebase explains
why that number was skipped — the gap is confirmed to exist, and the cause is not
documented. **Do not "fix" the sequence** by renumbering existing files or
inserting a new `0004_*.sql`; a migration already applied is immutable (see
invariant below) and renumbering shipped files corrupts the history of existing
installs.

## Seeding outside Tauri: `scripts/adapters/bun-sqlite.connection.ts`

This adapter is unrelated to migrations. It opens a direct `bun:sqlite` connection
to an **already-migrated** `bako.db` file (located via the OS-specific app-data path
in `scripts/seed.ts`) and exposes the minimal `exec` / `prepare` / `close` surface
`scripts/seed.ts` needs to run `src-tauri/seeds/seed-menu.sql` from the CLI
(`bun run seed`). It bypasses Drizzle and the Tauri commands entirely — it's a
one-off seeding tool, not a second database client for the app.

## Invariant

Migrations run **only** through Tauri and an applied migration is immutable — the rule
is stated in [`BAKO.md` § Database](../../BAKO.md#database) and is not restated here. In
practice: a schema change is a **new** `.sql` file with the next sequential number plus
its `Migration` entry in `lib.rs`. A file that has already shipped is never edited,
renumbered, or deleted, because installs in the field have already applied it.

## See also

- [`../database-backups.md`](../database-backups.md) — export/restore flow for `bako.db`.
- [ADR-0001 — Prices in integer cents](../adr/0001-prices-in-cents.md).
