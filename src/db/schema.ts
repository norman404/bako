import { type AnySQLiteColumn, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export interface OrderChangeItemRow {
  name: string;
  quantity: number;
  modifiers: string[];
}

export const menus = sqliteTable("menus", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    color: text("color"),
    menuId: text("menu_id").references(() => menus.id),
    printerId: text("printer_id").references(() => printers.id),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
  },
  (table) => [index("idx_categories_deleted_at").on(table.deletedAt)],
);

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id),
    menuId: text("menu_id").references(() => menus.id),
    name: text("name").notNull(),
    description: text("description").notNull(),
    price: integer("price").notNull(),
    costPrice: integer("cost_price").notNull().default(0),
    prepTimeMinutes: integer("prep_time_minutes").notNull(),
    image: text("image").notNull(),
    isPopular: integer("is_popular", { mode: "boolean" }).notNull().default(false),
    kind: text("kind").notNull().default("standard"),
    availabilitySchedule: text("availability_schedule", { mode: "json" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    index("idx_products_category_id").on(table.categoryId),
    index("idx_products_deleted_at").on(table.deletedAt),
  ],
);

export const productComponents = sqliteTable(
  "product_components",
  {
    parentProductId: text("parent_product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    componentProductId: text("component_product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer("quantity").notNull().default(1),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.parentProductId, table.componentProductId] }),
    index("idx_product_components_component").on(table.componentProductId),
  ],
);

export const promotions = sqliteTable(
  "promotions",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    buyQuantity: integer("buy_quantity"),
    payQuantity: integer("pay_quantity"),
    bundlePrice: integer("bundle_price"),
    schedule: text("schedule", { mode: "json" }).notNull(),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
  },
  (table) => [index("idx_promotions_deleted_at").on(table.deletedAt)],
);

export const promotionTargets = sqliteTable(
  "promotion_targets",
  {
    id: text("id").primaryKey(),
    promotionId: text("promotion_id")
      .notNull()
      .references(() => promotions.id, { onDelete: "cascade" }),
    productId: text("product_id").references(() => products.id),
    categoryId: text("category_id").references(() => categories.id),
    quantity: integer("quantity").notNull().default(1),
  },
  (table) => [index("idx_promotion_targets_promotion_id").on(table.promotionId)],
);

export const productMenus = sqliteTable(
  "product_menus",
  {
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    menuId: text("menu_id")
      .notNull()
      .references(() => menus.id, { onDelete: "cascade" }),
  },
  (table) => [index("idx_product_menus_menu_id").on(table.menuId)],
);

export const modifierGroups = sqliteTable(
  "modifier_groups",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    required: integer("required", { mode: "boolean" }).notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    firstOptionFree: integer("first_option_free", { mode: "boolean" }).notNull().default(false),
    allowRepeat: integer("allow_repeat", { mode: "boolean" }).notNull().default(false),
    maxRepeat: integer("max_repeat").notNull().default(3),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
  },
  (table) => [index("idx_modifier_groups_deleted_at").on(table.deletedAt)],
);

export const modifierOptions = sqliteTable(
  "modifier_options",
  {
    id: text("id").primaryKey(),
    groupId: text("group_id")
      .notNull()
      .references(() => modifierGroups.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    priceDelta: integer("price_delta").notNull().default(0),
    isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    index("idx_modifier_options_group_id").on(table.groupId),
    index("idx_modifier_options_deleted_at").on(table.deletedAt),
  ],
);

export const categoryModifierGroups = sqliteTable(
  "category_modifier_groups",
  {
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    groupId: text("group_id")
      .notNull()
      .references(() => modifierGroups.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.categoryId, table.groupId] }),
    index("idx_category_modifier_groups_group_id").on(table.groupId),
  ],
);

export const productModifierGroups = sqliteTable(
  "product_modifier_groups",
  {
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    groupId: text("group_id")
      .notNull()
      .references(() => modifierGroups.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.productId, table.groupId] }),
    index("idx_product_modifier_groups_group_id").on(table.groupId),
  ],
);

export const orderItemModifiers = sqliteTable(
  "order_item_modifiers",
  {
    id: text("id").primaryKey(),
    orderItemId: text("order_item_id")
      .notNull()
      .references(() => orderItems.id, { onDelete: "cascade" }),
    groupId: text("group_id"),
    groupName: text("group_name").notNull(),
    optionId: text("option_id"),
    optionName: text("option_name").notNull(),
    priceDelta: integer("price_delta").notNull().default(0),
    textValue: text("text_value"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("idx_order_item_modifiers_order_item_id").on(table.orderItemId)],
);

export const shifts = sqliteTable(
  "shifts",
  {
    id: text("id").primaryKey(),
    openedAt: integer("opened_at", { mode: "timestamp_ms" }).notNull(),
    closedAt: integer("closed_at", { mode: "timestamp_ms" }),
    status: text("status").notNull().default("active"),
    openingCash: integer("opening_cash"),
    countedCash: integer("counted_cash"),
    cashDifference: integer("cash_difference"),
    deliveryPendingIds: text("delivery_pending_ids", { mode: "json" }).$type<string[]>(),
  },
  (table) => [
    index("idx_shifts_status").on(table.status),
    index("idx_shifts_opened_at").on(table.openedAt),
  ],
);

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    ticketNumber: integer("ticket_number").notNull(),
    orderName: text("order_name"),
    channel: text("channel").notNull().default("local"),
    deliveryReference: text("delivery_reference"),
    confirmedAt: integer("confirmed_at", { mode: "timestamp_ms" }),
    financialShiftId: text("financial_shift_id"),
    shiftId: text("shift_id"),
    total: integer("total").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    voidedAt: integer("voided_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    uniqueIndex("idx_orders_ticket_number").on(table.ticketNumber),
    index("idx_orders_shift_id").on(table.shiftId),
    index("idx_orders_financial_shift_id").on(table.financialShiftId),
    index("idx_orders_confirmed_at").on(table.confirmedAt),
    index("idx_orders_created_at").on(table.createdAt),
  ],
);

export const payments = sqliteTable(
  "payments",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id),
    method: text("method").notNull(),
    amount: integer("amount").notNull(),
    cashReceived: integer("cash_received"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("idx_payments_order_method").on(table.orderId, table.method),
    index("idx_payments_method").on(table.method),
    index("idx_payments_created_at").on(table.createdAt),
  ],
);

export const cashMovements = sqliteTable(
  "cash_movements",
  {
    id: text("id").primaryKey(),
    shiftId: text("shift_id").notNull(),
    type: text("type").notNull(),
    amount: integer("amount").notNull(),
    reason: text("reason").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("idx_cash_movements_shift_id").on(table.shiftId)],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer("quantity").notNull(),
    unitPrice: integer("unit_price").notNull(),
    unitCost: integer("unit_cost").notNull().default(0),
    discountAmount: integer("discount_amount").notNull().default(0),
    orderPromotionId: text("order_promotion_id").references(() => orderPromotions.id, { onDelete: "set null" }),
    parentOrderItemId: text("parent_order_item_id").references((): AnySQLiteColumn => orderItems.id, {
      onDelete: "cascade",
    }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("idx_order_items_order_id").on(table.orderId),
    index("idx_order_items_product_id").on(table.productId),
    index("idx_order_items_parent").on(table.parentOrderItemId),
  ],
);

export const orderPromotions = sqliteTable(
  "order_promotions",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    promotionId: text("promotion_id"),
    kind: text("kind").notNull(),
    nameSnapshot: text("name_snapshot").notNull(),
    ruleSnapshot: text("rule_snapshot", { mode: "json" }).notNull(),
    discountAmount: integer("discount_amount").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("idx_order_promotions_order_id").on(table.orderId),
    index("idx_order_promotions_promotion_id").on(table.promotionId),
  ],
);

export const orderChanges = sqliteTable(
  "order_changes",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    addedItems: text("added_items", { mode: "json" }).$type<OrderChangeItemRow[]>().notNull(),
    removedItems: text("removed_items", { mode: "json" }).$type<OrderChangeItemRow[]>().notNull(),
    totalBefore: integer("total_before").notNull(),
    totalAfter: integer("total_after").notNull(),
    cashChange: integer("cash_change").notNull(),
    cardChange: integer("card_change").notNull(),
    reason: text("reason"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("idx_order_changes_order_id").on(table.orderId)],
);

export const printers = sqliteTable(
  "printers",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    address: text("address").notNull(),
    role: text("role").notNull(),
    isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
    labelWidthMm: integer("label_width_mm"),
    labelHeightMm: integer("label_height_mm"),
    labelGapMm: integer("label_gap_mm"),
    labelLanguage: text("label_language").$default(() => "tspl"),
    labelOrientation: text("label_orientation").$default(() => "landscape"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
  },
  (table) => [index("idx_printers_deleted_at").on(table.deletedAt)],
);

export const systemSettings = sqliteTable("system_settings", {
  id: text("id").primaryKey().$defaultFn(() => "current"),
  locale: text("locale").notNull(),
  currency: text("currency").notNull(),
  printerType: text("printer_type"),
  printerAddress: text("printer_address"),
  comandaHeaderText: text("comanda_header_text"),
  shiftListOrder: text("shift_list_order").notNull().default("descending"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const featureFlags = sqliteTable("feature_flags", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export type MenuRow = typeof menus.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;
export type OrderItemRow = typeof orderItems.$inferSelect;
export type PrinterRow = typeof printers.$inferSelect;
export type FeatureFlagRow = typeof featureFlags.$inferSelect;
export type ModifierGroupRow = typeof modifierGroups.$inferSelect;
export type ModifierOptionRow = typeof modifierOptions.$inferSelect;
export type OrderItemModifierRow = typeof orderItemModifiers.$inferSelect;
export type PromotionRow = typeof promotions.$inferSelect;
export type PromotionTargetRow = typeof promotionTargets.$inferSelect;
export type ProductComponentRow = typeof productComponents.$inferSelect;
export type OrderPromotionRow = typeof orderPromotions.$inferSelect;
export type OrderChangeRow = typeof orderChanges.$inferSelect;

export type OrderInsert = typeof orders.$inferInsert;
export type PaymentInsert = typeof payments.$inferInsert;
export type OrderItemInsert = typeof orderItems.$inferInsert;
export type OrderItemModifierInsert = typeof orderItemModifiers.$inferInsert;
export type OrderPromotionInsert = typeof orderPromotions.$inferInsert;
export type ShiftRow = typeof shifts.$inferSelect;
export type CashMovementRow = typeof cashMovements.$inferSelect;

