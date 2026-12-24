export type CheckoutErrorCode =
  | "invalidOrderChannel"
  | "pendingPaymentNotAllowed"
  | "noActiveShift"
  | "invalidPaymentMethod"
  | "invalidPaymentAmount"
  | "paymentRequired"
  | "paymentTotalMismatch"
  | "duplicatePaymentMethod"
  | "cashReceivedInvalid"
  | "mixedPaymentCashReceivedMismatch"
  | "orderItemsRequired"
  | "orderItemProductIdRequired"
  | "orderItemQuantityInvalid"
  | "orderItemUnitPriceInvalid"
  | "orderItemDiscountInvalid"
  | "orderItemChildInvalid"
  | "orderPromotionInvalid"
  | "dbError";

export interface CheckoutTranslatableError {
  readonly code: CheckoutErrorCode;
  readonly params?: Record<string, unknown>;
}

export class CommandPrinterNotConfiguredError extends Error {
  readonly kind = "CommandPrinterNotConfiguredError";

  constructor() {
    super("No command printer configured for these products");
    this.name = "CommandPrinterNotConfiguredError";
  }
}

export class CheckoutPersistenceError extends Error implements CheckoutTranslatableError {
  readonly kind = "CheckoutPersistenceError";
  readonly code: CheckoutErrorCode;
  readonly params?: Record<string, unknown>;

  constructor(code: CheckoutErrorCode, params?: Record<string, unknown>, message?: string) {
    super(message ?? `${code}: ${params ? JSON.stringify(params) : ""}`.trim());
    this.name = "CheckoutPersistenceError";
    this.code = code;
    this.params = params;
  }
}
