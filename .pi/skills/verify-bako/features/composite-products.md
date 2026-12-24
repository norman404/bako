# Composite products

A composite product sells several catalog products together at its own price.

## Sub-features

- `composite-create` defines the included products and shows the savings.
- `composite-sell` charges the package price and records its parts.
- `composite-off` hides packages while **Promociones** is off.

## How to get to it (user POV)

- Turn on **Promociones** in **Configuración → Funciones**.
- Open **Administración → Productos → Nuevo** and turn on **Producto compuesto (paquete)**.
- Choose the package in the POS like any product.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Create:** The form shows a $15.00 saving over $95.00, and the query returns `churros|1` and `flan|1`.
  ```bash
  features on Promociones
  admin Productos
  bako press AXButton 'Nuevo producto'
  bako fill Nombre 'Combo dulce'
  bako fill Precio 80
  bako toggle 'Producto compuesto (paquete)' on
  bako choose 'Agregar producto' 'Churros con cajeta*'
  bako choose 'Agregar producto' 'Flan napolitano*'
  bako wait '$15.00'
  bako press AXButton 'Crear producto'
  bako wait 'Combo dulce $80.00'
  bako query 'SELECT component_product_id,quantity FROM product_components ORDER BY 1'
  ```
- **Sell:** The package is charged at $80.00.
  ```bash
  bako press AXButton Caja
  bako press AXButton 'Agregar Combo dulce'
  charge 80.00 1
  ```
- **Prove persistence:** Expect `8000|Combo dulce|1500`, then `Combo dulce|1|9500|0`, `Churros con cajeta|1|0|1` and `Flan napolitano|1|0|1`.
  ```bash
  bako query 'SELECT o.total,p.name_snapshot,p.discount_amount FROM orders o JOIN order_promotions p ON p.order_id=o.id'
  bako query 'SELECT p.name,i.quantity,i.unit_price,i.parent_order_item_id IS NOT NULL FROM order_items i JOIN products p ON p.id=i.product_id ORDER BY 4,1'
  ```

- **Turn Promociones off:** The package leaves the POS, its form warns about it, and other products do not offer the package switch.
  ```bash
  features off Promociones
  bako press AXButton Caja
  bako wait 'Agregar Combo dulce' --gone
  admin Productos
  bako press AXButton 'Combo dulce*'
  bako wait 'Sin Promociones no aparece en la caja'
  bako press AXButton 'Taco al pastor*'
  bako wait 'Producto compuesto (paquete)' --gone
  ```

## Gotchas

- A package already in the ticket stays when **Promociones** is turned off, at the sum of its components.
- The package line keeps the $95.00 list price; the saving is stored as a promotion on the order.
- Component options include the price. Match them with a trailing `*`.
