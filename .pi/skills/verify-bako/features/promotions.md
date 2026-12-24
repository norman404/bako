# Buy and pay promotions

A buy N, pay M promotion discounts matching units automatically, and only while its schedule applies.

## Sub-features

- `promotion-create` defines the units and the product.
- `promotion-sell` applies the discount in the ticket.
- `promotion-schedule` stops the discount outside the chosen days.
- `promotion-pause` turns a promotion off from the list.
- `promotion-expire` marks a promotion whose dates have passed.

## How to get to it (user POV)

- Turn on **Promociones** in **Configuración → Funciones**.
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

- **Pause:** The list reads `Pausada`, and saving the form keeps it paused: the query returns `0`.
  ```bash
  admin Promociones
  bako toggle '2x1 en Coca activa' off
  bako wait Pausada
  bako press AXButton '2x1 en Coca*'
  bako press AXButton 'Guardar cambios'
  bako query 'SELECT is_active FROM promotions'
  ```
- **Expire:** With an end date in the past, the list reads `Vencida`.
  ```bash
  bako press AXButton '2x1 en Coca*'
  bako fill month 1 --nth 2
  bako fill day 1 --nth 2
  bako fill year 2026 --nth 2
  bako press AXButton 'Guardar cambios'
  bako wait Vencida
  ```

## Gotchas

- **Agregar** also offers whole categories, as `Cualquier producto de Bebidas`.
- Days follow the local clock, so do not run the schedule step around midnight.
