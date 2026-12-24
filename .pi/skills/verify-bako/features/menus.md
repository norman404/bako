# Menus

Several menus can share products, and the cashier switches between them in the POS.

## Sub-features

- `menu-create` adds a menu.
- `menu-assign` places a product in it.
- `menu-filter` narrows the POS to one menu.

## How to get to it (user POV)

- Turn on **Múltiples menús** in **Configuración → Características**.
- Maintain them in **Administración → Menús** and assign them in each product.
- Use the menu buttons above the POS catalog.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Create:** The query returns `Default Menu|1` and `Noche|0`.
  ```bash
  features on 'Múltiples menús'
  admin Menús
  bako press AXButton 'Crear menú'
  bako fill Nombre Noche
  bako press AXButton 'Crear menú' --nth 2
  bako query 'SELECT name,is_default FROM menus ORDER BY 1'
  ```
- **Assign:** The query returns `Default Menu` and `Noche`.
  ```bash
  bako press AXRadioButton Productos
  bako press AXButton 'Coca Cola*'
  bako toggle Noche on
  bako press AXButton 'Guardar cambios'
  bako query "SELECT m.name FROM product_menus pm JOIN menus m ON m.id=pm.menu_id WHERE pm.product_id='coca-cola' ORDER BY 1"
  ```
- **Filter:** Only the assigned product remains, then the default menu returns.
  ```bash
  bako press AXButton POS
  bako press AXButton 'Noche*'
  bako wait 'Agregar Taco al pastor' --gone
  bako wait 'Agregar Coca Cola'
  bako press AXButton 'Default Menu*'
  bako wait 'Agregar Taco al pastor'
  ```

## Gotchas

- `Crear menú` names both the button that opens the form and the one that submits it. The second is the submit.
