CREATE TABLE `order_changes` (
  `id` text PRIMARY KEY NOT NULL,
  `order_id` text NOT NULL REFERENCES `orders`(`id`) ON DELETE CASCADE,
  `added_items` text NOT NULL,
  `removed_items` text NOT NULL,
  `total_before` integer NOT NULL CHECK (`total_before` >= 0),
  `total_after` integer NOT NULL CHECK (`total_after` >= 0),
  `cash_change` integer NOT NULL,
  `card_change` integer NOT NULL,
  `reason` text,
  `created_at` integer NOT NULL
);
CREATE INDEX `idx_order_changes_order_id` ON `order_changes` (`order_id`);
