# Product options

Modifier groups let the cashier choose variants and extras, and paid options raise the price of the line.

## Sub-features

- `modifier-create` defines a required group with free and paid options.
- `modifier-assign` attaches it to a product.
- `modifier-sell` asks for the choice and charges the extra.
- `modifier-text` takes a written note.

## How to get to it (user POV)

- Turn on **Opciones de producto** in **Configuración → Funciones**.
- Maintain groups in **Administración → Modificadores**.
- Choose a product with options in the POS.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Create:** The query returns `Salsa|1|Roja|0` and `Salsa|1|Queso extra|1500`.
  ```bash
  features on 'Opciones de producto'
  admin Modificadores
  bako press AXButton 'Nuevo grupo'
  bako fill Nombre Salsa
  bako toggle Obligatorio on
  bako press AXButton 'Agregar opción'
  bako fill 'Nombre de la opción' Roja
  bako press AXButton 'Agregar opción'
  bako fill 'Nombre de la opción' 'Queso extra'
  bako fill 'Precio extra' 15
  bako press AXButton 'Crear grupo'
  bako wait 'Salsa Selección única'
  bako query 'SELECT g.name,g.required,o.name,o.price_delta FROM modifier_groups g JOIN modifier_options o ON o.group_id=g.id ORDER BY o.sort_order'
  ```
- **Assign:** The assignment saves at once and the query returns `taco-asada`.
  ```bash
  bako press AXButton 'Salsa*'
  bako press AXCheckBox 'Taco de asada'
  bako query 'SELECT product_id FROM product_modifier_groups'
  ```
- **Sell:** The dialog offers both options and the $50.00 product is charged at $65.00.
  ```bash
  bako press AXButton Caja
  bako press AXButton 'Agregar Taco de asada'
  bako press AXRadioButton 'Queso extra*' --in 'Taco de asada'
  bako press AXButton Agregar --in 'Taco de asada'
  charge 65.00 1
  ```
- **Prove persistence:** Expect `6500|Salsa|Queso extra|1500`.
  ```bash
  bako query 'SELECT o.total,m.group_name,m.option_name,m.price_delta FROM orders o JOIN order_items i ON i.order_id=o.id JOIN order_item_modifiers m ON m.order_item_id=i.id'
  ```

- **Write a note:** A text group has no options. The ticket shows the note and the query returns `Notas|Sin cebolla`.
  ```bash
  admin Modificadores
  bako press AXButton 'Nuevo grupo'
  bako fill Nombre Notas
  bako choose Tipo 'Texto libre'
  bako press AXButton 'Crear grupo'
  bako wait 'Notas Texto libre'
  bako press AXButton 'Notas*'
  bako press AXCheckBox 'Coca Cola'
  bako press AXButton Caja
  bako press AXButton 'Agregar Coca Cola'
  bako fill Notas 'Sin cebolla' --in 'Coca Cola'
  bako press AXButton Agregar --in 'Coca Cola'
  bako wait '1 Coca Cola Notas: Sin cebolla $25.00'
  charge 25.00 2
  bako query 'SELECT group_name,text_value FROM order_item_modifiers WHERE text_value IS NOT NULL'
  ```

## Gotchas

- Only one option is open at a time in the group form. Choose another to edit it.
- The options dialog is named after the product.
- A product without options goes straight to the ticket.
