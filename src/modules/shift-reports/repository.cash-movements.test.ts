/// <reference types="bun-types" />
import type { SQLQueryBindings } from "bun:sqlite";
import type { ResultAsync } from "neverthrow";
import { beforeEach, describe, expect, it, vi } from "vitest";

interface SqliteStatement {
  values(...params: unknown[]): unknown[][];
  run(...params: unknown[]): unknown;
}

interface SqliteDatabase {
  exec(sql: string): void;
  query(sql: string): SqliteStatement;
}

const sqliteRef = vi.hoisted(() => ({ db: null as SqliteDatabase | null }));

vi.mock("@tauri-apps/plugin-sql", () => ({
  default: {
    async load() {
      const { Database } = await import("bun:sqlite");
      const { readdir, readFile } = await import("node:fs/promises");
      const folder = new URL("../../../src-tauri/migrations/", import.meta.url);
      const db = new Database(":memory:");
      const names = (await readdir(folder)).filter((entry) => entry.endsWith(".sql")).sort();
      const migrations = await Promise.all(names.map((name) => readFile(new URL(name, folder), "utf8")));
      for (const migration of migrations) db.exec(migration);
      sqliteRef.db = db;

      return { async close() {} };
    },
  },
}));

vi.mock("@tauri-apps/api/core", () => ({
  async invoke(command: string, args: { sql: string; values: SQLQueryBindings[] }) {
    if (command === "db_reset") return;
    if (!sqliteRef.db) throw new Error("Database not initialized");

    switch (command) {
      case "db_execute":
        return sqliteRef.db.query(args.sql).run(...args.values);
      case "db_select":
        return sqliteRef.db.query(args.sql).values(...args.values);
      case "db_begin":
        sqliteRef.db.exec("BEGIN IMMEDIATE");
        return 1;
      case "db_commit":
        return sqliteRef.db.exec("COMMIT");
      case "db_rollback":
        return sqliteRef.db.exec("ROLLBACK");
      default:
        throw new Error(`Unexpected command ${command}`);
    }
  },
}));

import { initDatabase } from "@/db/client";

import { shiftDrizzleRepository } from "./repository";
import type { CashMovementInput } from "./shift";
import { updateCashMovement } from "./update-cash-movement";

const OPENING_CASH = 50_000;
const ICE: CashMovementInput = { type: "expense", amount: 10_000, reason: "Hielo" };

async function valueOf<T>(pending: ResultAsync<T, Error>): Promise<T> {
  const result = await pending;
  if (result.isErr()) throw result.error;
  return result.value;
}

async function recordMovement(input: CashMovementInput) {
  const shift = await valueOf(shiftDrizzleRepository.openShift(OPENING_CASH));
  const movement = await valueOf(shiftDrizzleRepository.addCashMovement(shift.id, input));
  return { shiftId: shift.id, movementId: movement.id };
}

describe("editing a cash movement", () => {
  beforeEach(async () => {
    await initDatabase();
  });

  // CASE: The cashier recorded $100 as money out, but it was money in, and corrects it.
  // VALIDATES: The expected cash of the shift counts the amount as an income after the correction.
  it("should count the amount as cash in when an expense is corrected to an income", async () => {
    // Arrange
    const { shiftId, movementId } = await recordMovement(ICE);
    // Act
    await valueOf(updateCashMovement(shiftDrizzleRepository, movementId, { ...ICE, type: "income" }));
    // Assert
    const report = await valueOf(shiftDrizzleRepository.getReport(shiftId));
    expect(report.cashMovementsIn).toBe(10_000);
    expect(report.cashMovementsOut).toBe(0);
    expect(report.expectedCash).toBe(60_000);
  });

  // CASE: Only the amount and the reason were wrong.
  // VALIDATES: The movement stays as money out and the expected cash uses the new amount.
  it("should keep the type when only the amount and the reason change", async () => {
    // Arrange
    const { shiftId, movementId } = await recordMovement(ICE);
    // Act
    await valueOf(updateCashMovement(shiftDrizzleRepository, movementId, { ...ICE, amount: 7_000, reason: "Hielo y vasos" }));
    // Assert
    const [movement] = await valueOf(shiftDrizzleRepository.listCashMovements(shiftId));
    const report = await valueOf(shiftDrizzleRepository.getReport(shiftId));
    expect(movement).toMatchObject({ type: "expense", amount: 7_000, reason: "Hielo y vasos" });
    expect(report.expectedCash).toBe(43_000);
  });
});
