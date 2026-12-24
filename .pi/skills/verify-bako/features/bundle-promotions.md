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
  bako fill NOMBRE 'Papas y horchata'
  bako press AXCheckBox 'Paquete a precio fijo'
  bako fill 'PRECIO DEL PAQUETE' 50
  bako choose 'PRODUCTOS DEL PAQUETE' 'Papas fritas*'
  bako press AXButton AGREGAR
  bako choose 'PRODUCTOS DEL PAQUETE' 'Agua de horchata*'
  bako press AXButton AGREGAR
  bako press AXButton 'CREAR PROMOCIÓN'
  bako wait 'Activa ahora'
  ```
- **Sell:** One product costs $35.00; completing the pair, worth $65.00, charges $50.00.
  ```bash
  bako press AXButton POS
  bako press AXButton 'Agregar Papas fritas'
  open_payment
  bako wait 'COBRAR $35.00'
  bako press AXButton CANCELAR
  bako press AXButton 'Agregar Agua de horchata'
  charge 50.00 1
  ```
- **Prove persistence:** Expect `5000|Papas y horchata|1500`.
  ```bash
  bako query 'SELECT o.total,p.name_snapshot,p.discount_amount FROM orders o JOIN order_promotions p ON p.order_id=o.id'
  ```

## Gotchas

- A bundle promotion is not a [composite product](./composite-products.md): the cashier adds each product separately.
