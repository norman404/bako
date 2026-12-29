import { createInstance } from "i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";

import enErrors from "@/i18n/locales/en-US/errors.json";
import esErrors from "@/i18n/locales/es-MX/errors.json";

import { categoryDrizzleRepository } from "./category-drizzle.repository";
import { translateMenuError } from "./lib/translate-menu-error";
import { openMigratedDatabase, runSql, selectRows } from "@/db/sqlite-test-harness";

vi.mock("@tauri-apps/api/core", async () => (await import("@/db/sqlite-test-harness")).tauriCoreMock);

beforeEach(openMigratedDatabase);

describe("category archive", () => {
  // CASE: The category still has active products
  // VALIDATES: It is not archived and the message says why, in each language
  it.each([
    { language: "es-MX", message: "Tiene productos activos. Archívalos o muévelos a otra categoría primero." },
    { language: "en-US", message: "It has active products. Archive them or move them to another category first." },
  ])("should explain in $language that the category has products", async ({ language, message }) => {
    // Arrange
    const i18n = createInstance();
    await i18n.init({ lng: language, resources: { "es-MX": { errors: esErrors }, "en-US": { errors: enErrors } } });

    // Act
    const result = await categoryDrizzleRepository.archive("tacos");

    // Assert
    const error = result.isErr() ? result.error : null;
    expect(translateMenuError(error, i18n.t)).toBe(message);
    expect(error).toMatchObject({ code: "categoryHasProducts" });
    expect(selectRows("SELECT deleted_at FROM categories WHERE id = 'tacos'")).toEqual([{ deleted_at: null }]);
  });
});

describe("categories of a menu", () => {
  // CASE: One product of "postres" is offered in the night menu, whose categories have no menu of their own
  // VALIDATES: The menu shows the categories of its products
  it("should list the categories whose products are in the menu", async () => {
    // Arrange
    runSql("INSERT INTO menus (id, name, is_default, created_at, updated_at) VALUES ('night', 'Noche', 0, 0, 0)");
    runSql("INSERT INTO product_menus (product_id, menu_id) VALUES ('flan', 'night')");

    // Act
    const result = await categoryDrizzleRepository.list("night");

    // Assert
    expect(result.isOk() && result.value.map((category) => category.id)).toEqual(["postres"]);
  });
});
