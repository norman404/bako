# Bundle promotions

A bundle promotion charges a fixed price when the ticket holds all of its products.

## Sub-features

- `bundle-create` defines the products and the price.
- `bundle-partial` leaves an incomplete set at full price.
- `bundle-sell` applies the fixed price.

## How to get to it (user POV)

- Turn on **Promociones** in **Configuración → Características**.
- Choose **Paquete a precio fijo** in **Administración → Promociones**.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Create:** The list shows it as `Activa ahora`.
  ```bash
  features on Promociones
  admin Promociones
  bako fill Nombre 'Papas y horchata'
  bako press AXCheckBox 'Paquete a precio fijo'
  bako fill 'Precio del paquete' 50
  bako choose 'Productos del paquete' 'Papas fritas*'
  bako press AXButton Agregar
  bako choose 'Productos del paquete' 'Agua de horchata*'
  bako press AXButton Agregar
  bako press AXButton 'Crear promoción'
  bako wait 'Activa ahora'
  ```
- **Sell:** One product costs $35.00; completing the pair, worth $65.00, charges $50.00.
  ```bash
  bako press AXButton POS
  bako press AXButton 'Agregar Papas fritas'
  open_payment
  bako wait '$35.00' --in Cobro
  bako press AXButton Cancelar
  bako press AXButton 'Agregar Agua de horchata'
  charge 50.00 1
  ```
- **Prove persistence:** Expect `5000|Papas y horchata|1500`.
  ```bash
  bako query 'SELECT o.total,p.name_snapshot,p.discount_amount FROM orders o JOIN order_promotions p ON p.order_id=o.id'
  ```

## Gotchas

- A bundle promotion is not a [composite product](./composite-products.md): the cashier adds each product separately.
