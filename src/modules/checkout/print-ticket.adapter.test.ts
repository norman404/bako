import { createInstance } from "i18next";
import { describe, expect, it } from "vitest";

import { resources } from "@/i18n/resources";
import { getReceiptLabels } from "./lib/print-labels";
import type { PrintOrderOptions } from "./print-ticket";
import { buildPrintTicketPayload } from "./print-ticket.adapter";

const INPUT: PrintOrderOptions = {
  orderName: "Mesa 4",
  ticketNumber: 12,
  createdAt: new Date(2026, 11, 23, 16, 0),
  total: 1_000,
  items: [],
  payments: [
    { method: "cash", amount: 500, cashReceived: 500 },
    { method: "card", amount: 300, cashReceived: null },
    { method: "platform", amount: 200, cashReceived: null },
  ],
};

async function buildPayload(locale: string, input: PrintOrderOptions = INPUT) {
  const i18n = createInstance();
  await i18n.init({ lng: locale, resources });
  return buildPrintTicketPayload(input, "usb", "1234:5678", getReceiptLabels(i18n.t), locale);
}

describe("buildPrintTicketPayload", () => {
  // CASE: A named order is printed on the sale receipt.
  // VALIDATES: The Tauri ticket payload carries the name separately from ticket metadata.
  it("should include the order name in the ticket payload when printing a named order", async () => {
    // Arrange
    const locale = "es-MX";

    // Act
    const payload = await buildPayload(locale);

    // Assert
    expect(payload.orderName).toBe("Mesa 4");
  });

  // CASE: The same sale is printed with the app in Spanish and in English.
  // VALIDATES: The receipt carries every fixed text and payment method in the app language.
  it.each([
    {
      locale: "es-MX",
      labels: {
        ticket: "Ticket",
        name: "Nombre",
        payment: "Pago",
        subtotal: "Subtotal",
        total: "Total",
        paid: "Pagado",
        change: "Cambio",
        promo: "Promo",
        footer: "Gracias por su compra",
      },
      methods: ["Efectivo", "Tarjeta", "App de delivery"],
    },
    {
      locale: "en-US",
      labels: {
        ticket: "Ticket",
        name: "Name",
        payment: "Payment",
        subtotal: "Subtotal",
        total: "Total",
        paid: "Paid",
        change: "Change",
        promo: "Promo",
        footer: "Thank you for your purchase",
      },
      methods: ["Cash", "Card", "Delivery app"],
    },
  ])("should carry the labels in $locale", async ({ locale, labels, methods }) => {
    // Arrange — the language comes from the table

    // Act
    const payload = await buildPayload(locale);

    // Assert
    expect(payload.labels).toEqual(labels);
    expect(payload.payments.map((payment) => payment.methodLabel)).toEqual(methods);
  });

  // CASE: The receipt shows the payment in Spanish.
  // VALIDATES: The method code survives, because the printer engine uses it to calculate the change.
  it("should keep the method code next to its translated label", async () => {
    // Arrange
    const locale = "es-MX";

    // Act
    const payload = await buildPayload(locale);

    // Assert
    expect(payload.payments.map((payment) => payment.method)).toEqual(["cash", "card", "platform"]);
  });

  // CASE: Sales in the afternoon and just after midnight are printed in each app language.
  // VALIDATES: The date is a long day with a 24 h time, separated only by plain spaces the printer can encode.
  it.each([
    { locale: "es-MX", createdAt: new Date(2026, 11, 23, 16, 0), text: "23 de diciembre de 2026 16:00" },
    { locale: "en-US", createdAt: new Date(2026, 11, 23, 16, 0), text: "December 23, 2026 16:00" },
    { locale: "es-MX", createdAt: new Date(2026, 0, 1, 0, 5), text: "1 de enero de 2026 00:05" },
  ])("should print '$text' in $locale", async ({ locale, createdAt, text }) => {
    // Arrange
    const input = { ...INPUT, createdAt };

    // Act
    const payload = await buildPayload(locale, input);

    // Assert
    expect(payload.createdAt).toBe(text);
  });
});
