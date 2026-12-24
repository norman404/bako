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
  bako press AXButton 'Abrir configuración' && bako press AXRadioButton "$1" --in "$CFG"
}

features() {
  local wanted=$1 name
  shift
  settings Características || return
  for name in "$@"; do
    bako toggle "$name" "$wanted" --in "$CFG" || return
  done
  bako close "$CFG"
}

add_printer() {
  bako press AXButton NUEVA --in "$CFG" &&
    bako fill NOMBRE "$1" --in "$CFG" &&
    bako choose ROL "$2" --in "$CFG" &&
    bako fill DIRECCIÓN "$3" --in "$CFG" || return
  if [ "$2" = Ticket ]; then
    bako toggle PREDETERMINADA on --in "$CFG" || return
  fi
  bako press AXButton 'CREAR IMPRESORA' --in "$CFG" && bako wait "$1 $3" --in "$CFG"
}

admin() {
  bako press AXButton ADMINISTRACIÓN && bako press AXRadioButton "$1"
}

assign_comanda() {
  admin Categorías &&
    bako press AXButton "$1*" &&
    bako choose 'IMPRESORA DE COMANDA' "$2*" &&
    bako press AXButton 'GUARDAR CAMBIOS' &&
    bako press AXButton POS
}

open_shift() {
  bako press AXButton 'Abrir turno' &&
    bako fill 'Efectivo inicial' "$1" &&
    bako press AXButton 'Abrir turno' --in 'Abrir turno' &&
    bako wait 'Cerrar turno'
}

open_ticket() {
  local controls
  controls=$(bako snapshot) || return
  if [[ $controls == *$'AXButton\tAbrir cuenta\t'* ]]; then
    bako press AXButton 'Abrir cuenta'
  fi
}

open_payment() {
  open_ticket && bako press AXButton Pagar
}

collect() {
  bako press AXButton "COBRAR \$$1" && bako wait "Pedido #$2 guardado"
}

charge() {
  open_payment && collect "$1" "$2"
}
