V=.pi/skills/verify-bako/scripts/bako-verify
CFG='Bako — Configuración'

bako() {
  local action=$1
  shift
  "$V" "$action" "$RUN" "$@"
}

await_ready() {
  local attempt
  for attempt in $(seq 100); do
    bako doctor 2>/dev/null && return
    sleep 3
  done
  bako doctor
}

settings() {
  bako press AXButton Configuración && bako press AXButton "$1" --in "$CFG"
}

features() {
  local wanted=$1 name
  shift
  settings Funciones || return
  for name in "$@"; do
    bako toggle "$name" "$wanted" --in "$CFG" || return
  done
  bako close "$CFG"
}

add_printer() {
  bako press AXButton 'Nueva impresora' --in "$CFG" &&
    bako fill Nombre "$1" --in "$CFG" &&
    bako toggle "$2" on --in "$CFG" &&
    bako fill 'Dirección IP' "$3" --in "$CFG" || return
  if [ "$2" = Ticket ]; then
    bako toggle 'Predeterminada para tickets de venta' on --in "$CFG" || return
  fi
  bako press AXButton 'Crear impresora' --in "$CFG" && bako wait "$1 $3" --in "$CFG"
}

admin() {
  bako press AXButton Administración && bako press AXButton "$1"
}

assign_comanda() {
  admin Categorías &&
    bako press AXButton "$1*" &&
    bako choose Impresora "$2*" &&
    bako press AXButton 'Guardar cambios' &&
    bako press AXButton Caja
}

open_shift() {
  bako press AXButton 'Abrir turno' &&
    bako fill 'Efectivo inicial' "$1" &&
    bako press AXButton 'Abrir turno' --in 'Abrir turno' &&
    bako wait 'Turno activo'
}

open_payment() {
  bako press AXButton Pagar
}

collect() {
  bako wait "\$$1" --in Cobro &&
    bako press AXButton Cobrar --in Cobro &&
    bako wait "Pedido #$2 guardado"
}

charge() {
  open_payment && collect "$1" "$2"
}
