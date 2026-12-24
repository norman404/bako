# Menus

Several menus can share products, and the cashier switches between them in the POS.

## Sub-features

- `menu-create` adds a menu.
- `menu-assign` places a product in it.
- `menu-filter` narrows the POS to one menu.
- `menu-default` changes the default menu.
- `menu-delete` removes a menu and keeps its products.

## How to get to it (user POV)

- Turn on **Múltiples menús** in **Configuración → Funciones**.
- Maintain them in **Administración → Menús** and assign them in each product.
- Choose the menu in **Menú**, next to the POS search.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Create:** The query returns `Default Menu|1` and `Noche|0`.
  ```bash
  features on 'Múltiples menús'
  admin Menús
  bako press AXButton 'Nuevo menú'
  bako fill Nombre Noche
  bako press AXButton 'Crear menú'
  bako query 'SELECT name,is_default FROM menus ORDER BY 1'
  ```
- **Assign:** The query returns `Default Menu` and `Noche`.
  ```bash
  bako press AXButton Productos
  bako press AXButton 'Coca Cola*'
  bako toggle Noche on
  bako press AXButton 'Guardar cambios'
  bako query "SELECT m.name FROM product_menus pm JOIN menus m ON m.id=pm.menu_id WHERE pm.product_id='coca-cola' ORDER BY 1"
  ```
- **Filter:** Only the assigned product remains, then the default menu returns.
  ```bash
  bako press AXButton Caja
  bako choose Menú Noche
  bako wait 'Agregar Taco al pastor' --gone
  bako wait 'Agregar Coca Cola'
  bako choose Menú 'Default Menu'
  bako wait 'Agregar Taco al pastor'
  ```

- **Change the default:** Only one menu is the default. The query returns `Default Menu|0` and `Noche|1`.
  ```bash
  admin Menús
  bako press AXButton 'Noche*'
  bako toggle 'Menú por defecto' on
  bako press AXButton 'Guardar cambios'
  bako wait 'Noche Por defecto'
  bako query 'SELECT name,is_default FROM menus ORDER BY 1'
  ```
- **Delete:** The menu leaves the list and the query returns `10`: every product is still in the catalog.
  ```bash
  bako press AXButton 'Default Menu*'
  bako press AXButton Eliminar
  bako press AXButton Eliminar --in '¿Eliminar Default Menu?'
  bako wait 'Default Menu' --gone
  bako query 'SELECT count(*) FROM products WHERE deleted_at IS NULL'
  ```

## Gotchas

- A product without a menu never reaches the POS. Its form warns about it.
- The default menu cannot be deleted. Choose another default first.
