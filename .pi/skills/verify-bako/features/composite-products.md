# Composite products

A composite product sells several catalog products together at its own price.

## Sub-features

- `composite-create` defines the included products and shows the savings.
- `composite-sell` charges the package price and records its parts.

## How to get to it (user POV)

- Turn on **Promociones** in **Configuración → Características**.
- Open **Administración → Productos → Nuevo** and check **Producto compuesto (paquete)**.
- Choose the package in the POS like any product.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Create:** The form shows a $15.00 saving over $95.00, and the query returns `churros|1` and `flan|1`.
  ```bash
  features on Promociones
  admin Productos
  bako press AXButton NUEVO
  bako fill NOMBRE 'Combo dulce'
  bako fill PRECIO 80
  bako press AXCheckBox 'Producto compuesto (paquete)'
  bako choose 'PRODUCTOS INCLUIDOS' 'Churros con cajeta*'
  bako press AXButton AGREGAR
  bako choose 'PRODUCTOS INCLUIDOS' 'Flan napolitano*'
  bako press AXButton AGREGAR
  bako wait '$15.00'
  bako press AXButton 'GUARDAR PRODUCTO'
  bako wait 'Archivar Combo dulce'
  bako query 'SELECT component_product_id,quantity FROM product_components ORDER BY 1'
  ```
- **Sell:** The package is charged at $80.00.
  ```bash
  bako press AXButton POS
  bako press AXButton 'Agregar Combo dulce'
  charge 80.00 1
  ```
- **Prove persistence:** Expect `8000|Combo dulce|1500`, then `Combo dulce|1|9500|0`, `Churros con cajeta|1|0|1` and `Flan napolitano|1|0|1`.
  ```bash
  bako query 'SELECT o.total,p.name_snapshot,p.discount_amount FROM orders o JOIN order_promotions p ON p.order_id=o.id'
  bako query 'SELECT p.name,i.quantity,i.unit_price,i.parent_order_item_id IS NOT NULL FROM order_items i JOIN products p ON p.id=i.product_id ORDER BY 4,1'
  ```

## Gotchas

- With **Promociones** off, Bako charges the sum of the components instead of the package price.
- The package line keeps the $95.00 list price; the saving is stored as a promotion on the order.
- Component options include the price. Match them with a trailing `*`.
