import { beforeEach, describe, expect, it, vi } from "vitest";

import { menuDrizzleRepository } from "./menu-drizzle.repository";
import { failNextStatementMatching, openMigratedDatabase, runSql, selectRows } from "@/db/sqlite-test-harness";

vi.mock("@tauri-apps/api/core", async () => (await import("@/db/sqlite-test-harness")).tauriCoreMock);

const NIGHT_MENU_ID = "night";

function listDefaultMenuNames() {
  return selectRows("SELECT name FROM menus WHERE is_default = 1 ORDER BY name");
}

function countReferences(menuId: string) {
  return selectRows(
    `SELECT
      (SELECT COUNT(*) FROM categories WHERE menu_id = ?1) AS categories,
      (SELECT COUNT(*) FROM products WHERE menu_id = ?1) AS products,
      (SELECT COUNT(*) FROM product_menus WHERE menu_id = ?1) AS assignments`,
    menuId,
  );
}

beforeEach(async () => {
  await openMigratedDatabase();
  runSql("INSERT INTO menus (id, name, is_default, created_at, updated_at) VALUES (?, 'Noche', 0, 0, 0)", NIGHT_MENU_ID);
});

describe("default menu", () => {
  // CASE: A new menu is created as default while another one already is
  // VALIDATES: The new menu is the only default
  it("should leave only the new menu as default when it is created as default", async () => {
    // Arrange — "Default Menu" is the default

    // Act
    const result = await menuDrizzleRepository.create({ name: "Desayunos", isDefault: true });

    // Assert
    expect(result.isOk()).toBe(true);
    expect(listDefaultMenuNames()).toEqual([{ name: "Desayunos" }]);
  });

  // CASE: An existing menu becomes the default
  // VALIDATES: The previous default stops being it
  it("should leave only the edited menu as default when it becomes default", async () => {
    // Arrange — "Default Menu" is the default

    // Act
    const result = await menuDrizzleRepository.update(NIGHT_MENU_ID, { name: "Noche", isDefault: true });

    // Assert
    expect(result.isOk()).toBe(true);
    expect(listDefaultMenuNames()).toEqual([{ name: "Noche" }]);
  });

  // CASE: Menus that are not default are created and edited
  // VALIDATES: The current default is kept
  it("should keep the current default when the saved menu is not default", async () => {
    // Arrange — "Default Menu" is the default

    // Act
    await menuDrizzleRepository.create({ name: "Desayunos" });
    await menuDrizzleRepository.update(NIGHT_MENU_ID, { name: "Cena", isDefault: false });

    // Assert
    expect(listDefaultMenuNames()).toEqual([{ name: "Default Menu" }]);
  });

  // CASE: The menu being made default no longer exists
  // VALIDATES: The save is rejected and the current default is kept
  it("should keep the current default when the edited menu does not exist", async () => {
    // Arrange — "missing" is not in the database

    // Act
    const result = await menuDrizzleRepository.update("missing", { name: "Cena", isDefault: true });

    // Assert
    expect(result.isErr()).toBe(true);
    expect(listDefaultMenuNames()).toEqual([{ name: "Default Menu" }]);
  });

  // CASE: Clearing the previous default fails after the new menu was inserted
  // VALIDATES: Nothing is saved, so there are never two defaults
  it("should save nothing when the previous default cannot be cleared", async () => {
    // Arrange
    failNextStatementMatching(/^update "menus"/i);

    // Act
    const result = await menuDrizzleRepository.create({ name: "Desayunos", isDefault: true });

    // Assert
    expect(result.isErr()).toBe(true);
    expect(selectRows("SELECT name, is_default FROM menus ORDER BY name")).toEqual([
      { name: "Default Menu", is_default: 1 },
      { name: "Noche", is_default: 0 },
    ]);
  });
});

describe("menu deletion", () => {
  // CASE: The migrated menu is referenced by every seeded category and product
  // VALIDATES: The menu is deleted, its references are cleared and the catalog stays
  it("should delete the menu and clear its references when the catalog points to it", async () => {
    // Arrange — migration 0008 pointed the seeded catalog to "default"
    expect(countReferences("default")).toEqual([{ categories: 5, products: 10, assignments: 10 }]);

    // Act
    const result = await menuDrizzleRepository.delete("default");

    // Assert
    expect(result.isOk()).toBe(true);
    expect(countReferences("default")).toEqual([{ categories: 0, products: 0, assignments: 0 }]);
    expect(selectRows("SELECT id FROM menus")).toEqual([{ id: NIGHT_MENU_ID }]);
    expect(
      selectRows("SELECT (SELECT COUNT(*) FROM categories) AS categories, (SELECT COUNT(*) FROM products) AS products"),
    ).toEqual([{ categories: 5, products: 10 }]);
  });

  // CASE: A category and a product belong to another menu
  // VALIDATES: Deleting a menu leaves the references to other menus alone
  it("should keep references to other menus when a menu is deleted", async () => {
    // Arrange
    runSql("UPDATE categories SET menu_id = ? WHERE id = 'tacos'", NIGHT_MENU_ID);
    runSql("UPDATE products SET menu_id = ? WHERE id = 'flan'", NIGHT_MENU_ID);

    // Act
    const result = await menuDrizzleRepository.delete("default");

    // Assert
    expect(result.isOk()).toBe(true);
    expect(countReferences(NIGHT_MENU_ID)).toEqual([{ categories: 1, products: 1, assignments: 0 }]);
  });

  // CASE: The menu row cannot be deleted after its references were cleared
  // VALIDATES: The references come back with the menu
  it("should keep the references when the menu cannot be deleted", async () => {
    // Arrange
    failNextStatementMatching(/^delete from "menus"/i);

    // Act
    const result = await menuDrizzleRepository.delete("default");

    // Assert
    expect(result.isErr()).toBe(true);
    expect(countReferences("default")).toEqual([{ categories: 5, products: 10, assignments: 10 }]);
  });
});
