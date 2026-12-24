# Products

An administrator creates, edits and archives products, and the POS sells the current catalog while past sales keep their original price and cost.

## Sub-features

- `product-create` adds a product with price and cost.
- `product-edit` finds it with the search and changes its price.
- `product-archive` removes it from the POS without touching past sales.

## How to get to it (user POV)

- Open **Administración → Productos** and choose **Nuevo**, a product to edit it, or its archive button.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Create:** The new product joins the list at $55.00.
  ```bash
  admin Productos
  bako press AXButton NUEVO
  bako fill NOMBRE 'Taco de pescado'
  bako fill PRECIO 55
  bako fill COSTO 20
  bako press AXButton 'GUARDAR PRODUCTO'
  bako wait 'Archivar Taco de pescado'
  ```
- **Search and edit:** Only the match remains in the list, now at $60.00.
  ```bash
  bako fill 'Buscar producto' pescado
  bako wait 'Archivar Taco al pastor' --gone
  bako press AXButton 'Taco de pescado*'
  bako fill PRECIO 60
  bako press AXButton 'GUARDAR CAMBIOS'
  bako wait '$60.00'
  ```
- **Sell:** The POS offers the product at its edited price.
  ```bash
  bako press AXButton POS
  bako press AXButton 'Agregar Taco de pescado'
  charge 60.00 1
  ```
- **Archive:** The product leaves the list and the POS, and the query returns `1|6000|2000`: archived, with the sold price and cost intact.
  ```bash
  admin Productos
  bako press AXButton 'Archivar Taco de pescado'
  bako press AXButton OK
  bako wait 'Archivar Taco de pescado' --gone
  bako press AXButton POS
  bako wait 'Agregar Taco al pastor'
  bako wait 'Agregar Taco de pescado' --gone
  bako query "SELECT p.deleted_at IS NOT NULL,i.unit_price,i.unit_cost FROM products p JOIN order_items i ON i.product_id=p.id"
  ```

## Gotchas

- Product buttons join name, price and time. Use a trailing `*` to match by name.
- With **Categorías** on, the form also asks for a category. With **Múltiples menús** on, check a menu too, or the product never reaches the POS.
- Known defect: the product is archived before the native alert is answered, so **Cancel** does not keep it. Report it as #146, not as a new regression.
