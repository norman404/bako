# Buy and pay promotions

A buy N, pay M promotion discounts matching units automatically, and only while its schedule applies.

## Sub-features

- `promotion-create` defines the units and the product.
- `promotion-sell` applies the discount in the ticket.
- `promotion-schedule` stops the discount outside the chosen days.

## How to get to it (user POV)

- Turn on **Promociones** in **Configuración → Características**.
- Maintain them in **Administración → Promociones**.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Create:** The list shows it as `Activa ahora`.
  ```bash
  features on Promociones
  admin Promociones
  bako press AXButton 'Nueva promoción'
  bako fill Nombre '2x1 en Coca'
  bako choose Agregar 'Coca Cola'
  bako press AXButton 'Crear promoción'
  bako wait 'Activa ahora'
  ```
- **Sell:** Two units are charged as one.
  ```bash
  bako press AXButton Caja
  bako press AXButton 'Agregar Coca Cola'
  bako press AXButton 'Agregar Coca Cola'
  charge 25.00 1
  ```
- **Leave the schedule:** Without today, the promotion reads `Programada` and both units cost full price.
  ```bash
  admin Promociones
  bako press AXButton '2x1 en Coca*'
  DAYS=(Lun Mar Mié Jue Vie Sáb Dom)
  bako toggle "${DAYS[$(date +%u)-1]}" off
  bako press AXButton 'Guardar cambios'
  bako wait Programada
  bako press AXButton Caja
  bako press AXButton 'Agregar Coca Cola'
  bako press AXButton 'Agregar Coca Cola'
  charge 50.00 2
  ```
- **Prove persistence:** Expect `1|2500|2x1 en Coca|2500` and `2|5000||`.
  ```bash
  bako query 'SELECT o.ticket_number,o.total,p.name_snapshot,p.discount_amount FROM orders o LEFT JOIN order_promotions p ON p.order_id=o.id ORDER BY 1'
  ```

## Gotchas

- **Agregar** also offers whole categories, as `Cualquier producto de Bebidas`.
- Days follow the local clock, so do not run the schedule step around midnight.
