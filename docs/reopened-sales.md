# Reabrir una venta pagada

Cuando un cliente ya pagó y quiere agregar, quitar o cambiar productos, la venta se reabre desde la caja. Se cobra o se devuelve **solo la diferencia** y el pedido conserva su número.

## Operación

1. En la barra de la caja, abre **Ventas** y elige el pedido. La búsqueda acepta el número o el nombre.
2. **Reabrir** carga la cuenta a la derecha. El pedido que estuviera en curso se aparta y vuelve al terminar.
3. Los productos nuevos se agregan desde el catálogo. Los ya pagados se pueden quitar, completos o por unidad, y regresar.
4. El pie muestra **Por cobrar** o **Por devolver**. Si no hay diferencia, basta **Guardar cambios**.
5. Al confirmar se imprime el ticket completo. A cocina solo van los productos nuevos; no se le avisa de lo que se quitó.

**Descartar cambios** deja la venta como estaba. Mientras no se confirma, no se guarda nada.

## Qué ventas se pueden reabrir

- Locales, confirmadas y no anuladas. Uber y DiDi tienen su propio flujo en [`delivery.md`](delivery.md).
- Con turnos activados, las del turno abierto. Sin turnos, las del día.

Estas reglas se revisan otra vez al guardar, dentro de la misma transacción. El cambio se rechaza si el turno se cerró, la venta se anuló o alguien la modificó después de abrirla.

## Precios y promociones

- Lo ya pagado conserva su precio y sus descuentos. Lo nuevo usa el precio actual.
- Si un producto nuevo completa una promoción vigente, se aplica, aunque incluya unidades ya pagadas. Las unidades ya pagadas no forman promociones entre ellas.
- Si se quitan unidades de una promoción, las restantes se recalculan con la regla congelada en la venta, sin importar la hora.

## Dinero

- La diferencia se cobra en efectivo, tarjeta o mixto, aunque el primer pago usara otro método.
- La devolución usa el método del pago original. En un pago mixto sale primero del efectivo y el resto de la tarjeta. Bako no se comunica con la terminal: la devolución a la tarjeta se hace en ella.
- Devolver dinero exige un motivo de al menos 3 caracteres.
- Una venta no puede quedarse sin productos. Para cancelarla completa se anula desde **Administración → Turnos**.
- `payments` guarda una fila por método, así que el cobro adicional se suma a la fila existente. El corte usa esos importes ya actualizados.

## Historial

Cada cambio guarda una fila en `order_changes`: productos agregados y quitados, total anterior y nuevo, cambio en efectivo y en tarjeta, motivo y hora. Se escribe en la misma transacción que la venta. El editor de **Administración → Turnos** también la escribe, sin pedir motivo.

El historial se ve al elegir la venta en **Ventas** y en el detalle de la venta en Administración. No indica quién hizo el cambio, porque Bako no tiene usuarios. Las ventas modificadas antes de la migración `0036_order_changes.sql` no tienen historial de esos cambios.
