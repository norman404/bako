import { describe, expect, it, vi } from "vitest";

const file = vi.hoisted(() => ({ lockedByPreviousPage: true, migrated: false }));

vi.mock("@tauri-apps/plugin-sql", () => ({
  default: {
    async load() {
      if (file.lockedByPreviousPage) throw new Error("database is locked");
      file.migrated = true;
      return { async close() {} };
    },
  },
}));

vi.mock("@tauri-apps/api/core", () => ({
  async invoke(command: string) {
    if (command !== "db_reset") throw new Error(`Unexpected command ${command}`);
    file.lockedByPreviousPage = false;
  },
}));

import { initDatabase } from "@/db/client";

describe("initDatabase", () => {
  // CASE: The page reloads while a transaction of the previous page still locks the file.
  // VALIDATES: The abandoned transaction is released before the migrations open the file.
  it("should load the database when the previous page left a transaction open", async () => {
    // Arrange
    file.lockedByPreviousPage = true;

    // Act
    const outcome = await initDatabase().then(
      () => "loaded",
      (error: Error) => error.message,
    );

    // Assert
    expect(outcome).toBe("loaded");
    expect(file.migrated).toBe(true);
  });
});
