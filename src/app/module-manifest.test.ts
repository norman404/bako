import { Globe } from "lucide-react";
import { describe, expect, it } from "vitest";

import {
  getVisibleNavigationEntries,
  NAVIGATION_GROUP,
  NAVIGATION_SURFACE,
  type ModuleManifest,
} from "./module-manifest";

const REGISTRY: ModuleManifest[] = [
  {
    id: "sample",
    navigation: [
      {
        id: "any-of-two",
        surface: NAVIGATION_SURFACE.ADMIN,
        group: NAVIGATION_GROUP.CATALOG,
        order: 10,
        labelKey: "sample",
        icon: Globe,
        Component: () => null,
        flagKeys: ["first", "second"],
      },
    ],
  },
];

describe("getVisibleNavigationEntries", () => {
  // CASE: An administration entry depends on two features and the shop turns on one, or none.
  // VALIDATES: One enabled feature is enough to show the entry, and none hides it.
  it.each([
    { flags: { first: true, second: false }, ids: ["any-of-two"] },
    { flags: { first: false, second: true }, ids: ["any-of-two"] },
    { flags: { first: false, second: false }, ids: [] },
  ])("should list $ids when the flags are $flags", ({ flags, ids }) => {
    // Arrange
    const surface = NAVIGATION_SURFACE.ADMIN;

    // Act
    const entries = getVisibleNavigationEntries(REGISTRY, surface, flags);

    // Assert
    expect(entries.map((entry) => entry.id)).toEqual(ids);
  });
});
