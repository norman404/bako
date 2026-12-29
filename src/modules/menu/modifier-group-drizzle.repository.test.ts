import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ModifierGroupType } from "./modifier-group";
import { modifierGroupDrizzleRepository } from "./modifier-group-drizzle.repository";
import type { ModifierGroupUpsertInput } from "./ports";
import { openMigratedDatabase, selectRows } from "@/db/sqlite-test-harness";

vi.mock("@tauri-apps/api/core", async () => (await import("@/db/sqlite-test-harness")).tauriCoreMock);

const NOTES: ModifierGroupUpsertInput = { name: "Notas", type: "text", required: false, sortOrder: 0, options: [] };

beforeEach(openMigratedDatabase);

describe("modifier group options", () => {
  // CASE: A free text group is created without options
  // VALIDATES: It is saved and read back with no options
  it("should create a text group when it has no options", async () => {
    // Arrange — NOTES has no options

    // Act
    const result = await modifierGroupDrizzleRepository.create(NOTES);

    // Assert
    expect(result.isOk()).toBe(true);
    const groups = await modifierGroupDrizzleRepository.list();
    expect(groups.isOk() && groups.value).toMatchObject([{ name: "Notas", type: "text", options: [] }]);
  });

  // CASE: A group with one option becomes free text
  // VALIDATES: The type is saved and its old options are removed
  it("should remove the options when a group becomes text", async () => {
    // Arrange
    const created = await modifierGroupDrizzleRepository.create({
      ...NOTES,
      type: "single",
      options: [{ name: "Roja", priceDelta: 0, isDefault: false, sortOrder: 0 }],
    });
    const groupId = created.isOk() ? created.value.id : "";

    // Act
    const result = await modifierGroupDrizzleRepository.update(groupId, NOTES);

    // Assert
    expect(result.isOk()).toBe(true);
    expect(selectRows("SELECT type FROM modifier_groups WHERE id = ?", groupId)).toEqual([{ type: "text" }]);
    expect(selectRows("SELECT name FROM modifier_options WHERE group_id = ?", groupId)).toEqual([]);
  });

  // CASE: Groups that offer options are saved without any
  // VALIDATES: They are rejected and nothing is saved
  it.each<{ type: ModifierGroupType }>([{ type: "single" }, { type: "multiple" }, { type: "single_text" }])(
    "should reject a $type group when it has no options",
    async ({ type }) => {
      // Arrange
      const input = { ...NOTES, type };

      // Act
      const result = await modifierGroupDrizzleRepository.create(input);

      // Assert
      expect(result.isErr()).toBe(true);
      expect(selectRows("SELECT id FROM modifier_groups")).toEqual([]);
    },
  );
});
