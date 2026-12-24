import { Tag, Usb, Wifi, type LucideIcon } from "lucide-react";

import { PRINTER_TYPE, type PrinterType } from "./printer";

export const CONNECTION_ICON = {
  [PRINTER_TYPE.NETWORK]: Wifi,
  [PRINTER_TYPE.USB]: Usb,
  [PRINTER_TYPE.LABEL]: Tag,
} satisfies Record<PrinterType, LucideIcon>;
