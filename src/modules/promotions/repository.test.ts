/// <reference types="bun-types" />
import type { SQLQueryBindings } from "bun:sqlite";
import type { ResultAsync } from "neverthrow";
import { beforeEach, describe, expect, it, vi } from "vitest";

interface SqliteStatement {
  values(...params: unknown[]): unknown[][];
  run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
}

interface SqliteDatabase {
  exec(sql: string): void;
  query(sql: string): SqliteStatement;
}

const sqliteRef = vi.hoisted(() => ({ db: null as SqliteDatabase | null }));

const SCHEMA_SQL = `
CREATE TABLE promotions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  buy_quantity INTEGER,
  pay_quantity INTEGER,
  bundle_price INTEGER,
  schedule TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE TABLE promotion_targets (
  id TEXT PRIMARY KEY,
  promotion_id TEXT NOT NULL,
  product_id TEXT,
  category_id TEXT,
  quantity INTEGER NOT NULL DEFAULT 1
);
`;

vi.mock("@tauri-apps/plugin-sql", () => ({
  default: {
    async load() {
      const { Database } = await import("bun:sqlite");
      const db = new Database(":memory:");
      db.exec(SCHEMA_SQL);
      sqliteRef.db = db;

      return { async close() {} };
    },
  },
}));

vi.mock("@tauri-apps/api/core", () => {
  function connection() {
    if (!sqliteRef.db) throw new Error("Database not initialized");
    return sqliteRef.db;
  }

  type Args = { sql: string; values: SQLQueryBindings[] };

  return {
    async invoke(command: string, args: Record<string, unknown> = {}) {
      const { sql, values = [] } = args as Args;

      switch (command) {
        case "db_execute": {
          const result = connection().query(sql).run(...values);
          return { rowsAffected: result.changes, lastInsertId: Number(result.lastInsertRowid) };
        }
        case "db_select":
          return connection().query(sql).values(...values);
        case "db_begin":
          connection().exec("BEGIN IMMEDIATE");
          return 1;
        case "db_commit":
          connection().exec("COMMIT");
          return null;
        case "db_rollback":
          connection().exec("ROLLBACK");
          return null;
        case "db_reset":
        case "db_close":
          return null;
        default:
          throw new Error(`Unexpected command ${command}`);
      }
    },
  };
});

import { initDatabase } from "@/db/client";

import type { PromotionError, PromotionInput } from "./promotion-form";
import { promotionRepository } from "./repository";
import { PROMOTION_TYPE } from "./types";

const TWO_FOR_ONE: PromotionInput = {
  name: "2x1 Latte",
  type: PROMOTION_TYPE.NXM,
  buyQuantity: 2,
  payQuantity: 1,
  bundlePrice: null,
  schedule: { windows: [{ days: [1], startMinute: 840, endMinute: 1080 }], validFrom: null, validUntil: null },
  isActive: true,
  targets: [{ productId: "latte", categoryId: null, quantity: 1 }],
};

async function unwrap<T>(operation: ResultAsync<T, PromotionError>): Promise<T> {
  const result = await operation;
  if (result.isErr()) throw result.error;
  return result.value;
}

function listPromotions() {
  return unwrap(promotionRepository.list());
}

describe("promotionRepository", () => {
  beforeEach(async () => {
    await initDatabase();
  });

  // CASE: A promotion is paused from the list while its editor is open, then the editor saves a new name.
  // VALIDATES: Saving the editor keeps the promotion paused.
  it("should keep a promotion paused when an unrelated change is saved", async () => {
    // Arrange
    const id = await unwrap(promotionRepository.create(TWO_FOR_ONE));
    await unwrap(promotionRepository.setActive(id, false));

    // Act
    const result = await promotionRepository.update(id, { ...TWO_FOR_ONE, name: "2x1 Mocha" });

    // Assert
    expect(result.isOk()).toBe(true);
    expect(await listPromotions()).toMatchObject([{ id, name: "2x1 Mocha", isActive: false }]);
  });

  // CASE: A manager creates one promotion ready to run and another one switched off.
  // VALIDATES: Each promotion starts in the state chosen in the form.
  it.each([true, false])("should store isActive %s when a promotion is created with it", async (isActive) => {
    // Arrange
    const input = { ...TWO_FOR_ONE, isActive };

    // Act
    const result = await promotionRepository.create(input);

    // Assert
    expect(result.isOk()).toBe(true);
    expect(await listPromotions()).toMatchObject([{ name: "2x1 Latte", isActive }]);
  });
});
