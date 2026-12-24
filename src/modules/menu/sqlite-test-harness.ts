/// <reference types="bun-types" />
import type { Database, SQLQueryBindings } from "bun:sqlite";

const MIGRATIONS = import.meta.glob<string>("/src-tauri/migrations/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
});

interface StatementArgs {
  sql: string;
  values?: SQLQueryBindings[];
  transactionId?: number;
}

let database: Database | null = null;
let openTransactionId: number | null = null;
let nextTransactionId = 1;
let failurePattern: RegExp | null = null;

function connection(): Database {
  if (!database) throw new Error("Database not initialized");
  return database;
}

function assertTransaction(transactionId: number | undefined) {
  if ((transactionId ?? null) !== openTransactionId) {
    throw new Error(`Transaction ${transactionId} does not own the connection`);
  }
}

function prepare({ sql, transactionId }: StatementArgs) {
  assertTransaction(transactionId);
  if (failurePattern?.test(sql)) {
    failurePattern = null;
    throw new Error("database is locked");
  }
  return connection().query(sql);
}

function endTransaction(transactionId: number | undefined, statement: "COMMIT" | "ROLLBACK") {
  assertTransaction(transactionId);
  openTransactionId = null;
  connection().exec(statement);
}

export const tauriCoreMock = {
  async invoke(command: string, args: StatementArgs = { sql: "" }) {
    switch (command) {
      case "db_execute":
        return { rowsAffected: prepare(args).run(...(args.values ?? [])).changes };
      case "db_select":
        return prepare(args).values(...(args.values ?? []));
      case "db_begin":
        connection().exec("BEGIN IMMEDIATE");
        openTransactionId = nextTransactionId++;
        return openTransactionId;
      case "db_commit":
        return endTransaction(args.transactionId, "COMMIT");
      case "db_rollback":
        return endTransaction(args.transactionId, "ROLLBACK");
      default:
        throw new Error(`Unexpected command ${command}`);
    }
  },
};

export async function openMigratedDatabase(): Promise<void> {
  const { Database: SqliteDatabase } = await import("bun:sqlite");
  database?.close();
  database = new SqliteDatabase(":memory:");
  openTransactionId = null;
  failurePattern = null;
  database.exec("PRAGMA foreign_keys = ON");
  for (const path of Object.keys(MIGRATIONS).sort()) database.exec(MIGRATIONS[path]);
}

export function failNextStatementMatching(pattern: RegExp): void {
  failurePattern = pattern;
}

export function runSql(sql: string, ...values: SQLQueryBindings[]): void {
  connection().query(sql).run(...values);
}

export function selectRows(sql: string, ...values: SQLQueryBindings[]): unknown[] {
  return connection().query(sql).all(...values);
}
