import { LayoutGrid, Package, SlidersHorizontal, UtensilsCrossed } from "lucide-react";

import {
  NAVIGATION_GROUP,
  NAVIGATION_SURFACE,
  type ModuleManifest,
} from "@/app/module-manifest";

import { CategorySettingsPanel } from "./components/CategorySettingsPanel";
import { MenuSettingsPanel } from "./components/MenuSettingsPanel";
import { ModifierGroupSettingsPanel } from "./components/ModifierGroupSettingsPanel";
import { ProductSettingsPanel } from "./components/ProductSettingsPanel";

export const menuManifest: ModuleManifest = {
  id: "menu",
  navigation: [
    {
      id: "products",
      surface: NAVIGATION_SURFACE.ADMIN,
      group: NAVIGATION_GROUP.CATALOG,
      order: 10,
      labelKey: "catalog:products.title",
      icon: Package,
      Component: ProductSettingsPanel,
    },
    {
      id: "categories",
      surface: NAVIGATION_SURFACE.ADMIN,
      group: NAVIGATION_GROUP.CATALOG,
      order: 20,
      labelKey: "catalog:categories.title",
      icon: LayoutGrid,
      Component: CategorySettingsPanel,
      flagKeys: ["categories_enabled"],
    },
    {
      id: "menus",
      surface: NAVIGATION_SURFACE.ADMIN,
      group: NAVIGATION_GROUP.CATALOG,
      order: 30,
      labelKey: "catalog:menus.title",
      icon: UtensilsCrossed,
      Component: MenuSettingsPanel,
      flagKeys: ["multiple_menus_enabled"],
    },
    {
      id: "modifier-groups",
      surface: NAVIGATION_SURFACE.ADMIN,
      group: NAVIGATION_GROUP.CATALOG,
      order: 40,
      labelKey: "catalog:modifiers.title",
      icon: SlidersHorizontal,
      Component: ModifierGroupSettingsPanel,
      flagKeys: ["modifier_groups_enabled"],
    },
  ],
};
