import { ResultAsync, okAsync } from "neverthrow";
import { invoke } from "@tauri-apps/api/core";

import type { Printer } from "@/modules/printer";
import type {
  PrintOrderDiscount,
  PrintOrderItemChild,
  PrintOrderOptions,
  PrintTicketLabels,
  ReceiptLabels,
} from "./print-ticket";

export interface PrintTicketPayload {
  printerType: string;
  printerAddress: string;
  labels: PrintTicketLabels;
  orderName: string | null;
  ticketNumber: number;
  createdAt: string;
  total: number;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    modifiers: Array<{
      groupName: string;
      optionName: string | null;
      textValue: string | null;
    }>;
    discount: number;
    discountLabel: string | null;
    children: PrintOrderItemChild[];
  }>;
  payments: Array<{
    method: string;
    methodLabel: string;
    amount: number;
    cashReceived: number | null;
  }>;
  discounts: PrintOrderDiscount[];
}

function formatTicketDate(date: Date, locale: string): string {
  const day = date.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  const time = date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${day} ${time}`.replace(/\s/g, " ");
}

export function buildPrintTicketPayload(
  input: PrintOrderOptions,
  printerType: string,
  printerAddress: string,
  { methods, ...labels }: ReceiptLabels,
  locale: string,
): PrintTicketPayload {
  return {
    printerType,
    printerAddress,
    labels,
    orderName: input.orderName,
    ticketNumber: input.ticketNumber,
    createdAt: formatTicketDate(input.createdAt, locale),
    total: input.total,
    items: input.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      modifiers: item.modifiers,
      discount: item.discount ?? 0,
      discountLabel: item.discountLabel ?? null,
      children: item.children ?? [],
    })),
    payments: input.payments.map((payment) => ({
      method: payment.method,
      methodLabel: methods[payment.method],
      amount: payment.amount,
      cashReceived: payment.cashReceived,
    })),
    discounts: input.discounts ?? [],
  };
}

export function printOrder(
  input: PrintOrderOptions,
  defaultReceiptPrinter: Printer | null,
  labels: ReceiptLabels,
  locale: string,
): ResultAsync<void, Error> {
  if (defaultReceiptPrinter === null) {
    return okAsync(undefined);
  }

  const payload = buildPrintTicketPayload(
    input,
    defaultReceiptPrinter.type,
    defaultReceiptPrinter.address,
    labels,
    locale,
  );

  const invokeAsync = async (): Promise<void> => {
    await invoke("print_ticket", { input: payload });
  };

  return ResultAsync.fromPromise(invokeAsync(), (error) => {
    if (error instanceof Error) return error;
    return new Error(String(error));
  });
}
