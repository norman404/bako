# Products

An administrator creates, edits and archives products, and the POS sells the current catalog while past sales keep their original price and cost.

## Sub-features

- `product-create` adds a product with price and cost.
- `product-edit` finds it with the search and changes its price.
- `product-archive` removes it from the POS without touching past sales.

## How to get to it (user POV)

- Open **Administración → Productos** and choose **Nuevo**, or a product to edit or archive it.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Create:** The new product joins the list at $55.00 and stays open.
  ```bash
  admin Productos
  bako press AXButton 'Nuevo producto'
  bako fill Nombre 'Taco de pescado'
  bako fill Precio 55
  bako fill Costo 20
  bako press AXButton 'Crear producto'
  bako wait '$55.00'
  ```
- **Search and edit:** Only the match remains in the list, now at $60.00.
  ```bash
  bako fill Buscar pescado
  bako wait 'Taco al pastor' --gone
  bako press AXButton 'Taco de pescado*'
  bako fill Precio 60
  bako press AXButton 'Guardar cambios'
  bako wait '$60.00'
  ```
- **Sell:** The POS offers the product at its edited price.
  ```bash
  bako press AXButton Caja
  bako press AXButton 'Agregar Taco de pescado'
  charge 60.00 1
  ```
- **Archive:** **Cancelar** keeps the product. Confirming takes it out of the list and the POS, and the queries return `1` and then `1|6000|2000`: archived, with the sold price and cost intact.
  ```bash
  admin Productos
  bako press AXButton 'Taco de pescado*'
  bako press AXButton Archivar
  bako press AXButton Cancelar --in '¿Archivar Taco de pescado?'
  bako query "SELECT deleted_at IS NULL FROM products WHERE name='Taco de pescado'"
  bako press AXButton Archivar
  bako press AXButton Archivar --in '¿Archivar Taco de pescado?'
  bako wait 'Taco de pescado' --gone
  bako press AXButton Caja
  bako wait 'Agregar Taco al pastor'
  bako wait 'Agregar Taco de pescado' --gone
  bako query "SELECT p.deleted_at IS NOT NULL,i.unit_price,i.unit_cost FROM products p JOIN order_items i ON i.product_id=p.id"
  ```

## Gotchas

- Product buttons join name, price and time. Use a trailing `*` to match by name.
- With **Categorías** on, the form also asks for a category. With **Múltiples menús** on, check a menu too, or the product never reaches the POS.
