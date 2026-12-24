import type { TFunction } from "i18next";

import type { PrintCommandLabels } from "../print-command";
import { PRINT_TICKET_PAYMENT_METHOD, type ReceiptLabels } from "../print-ticket";

export function getReceiptLabels(t: TFunction): ReceiptLabels {
  return {
    ticket: t("checkout:receipt.ticket"),
    name: t("checkout:receipt.name"),
    payment: t("checkout:receipt.payment"),
    subtotal: t("checkout:receipt.subtotal"),
    total: t("checkout:receipt.total"),
    paid: t("checkout:receipt.paid"),
    change: t("checkout:receipt.change"),
    promo: t("checkout:receipt.promo"),
    footer: t("checkout:receipt.footer"),
    methods: {
      [PRINT_TICKET_PAYMENT_METHOD.CASH]: t("checkout:receipt.methods.cash"),
      [PRINT_TICKET_PAYMENT_METHOD.CARD]: t("checkout:receipt.methods.card"),
      [PRINT_TICKET_PAYMENT_METHOD.PLATFORM]: t("checkout:receipt.methods.platform"),
    },
  };
}

export function getKitchenCommandLabels(t: TFunction): PrintCommandLabels {
  return { name: t("checkout:kitchenCommand.name") };
}
