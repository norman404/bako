import { compactErrors, hasErrors, type ParsedForm } from "@/lib/form-result";
import {
  emptyScheduleForm,
  findScheduleErrors,
  formToSchedule,
  scheduleToForm,
  type WeeklyScheduleForm,
} from "@/lib/weekly-schedule";
import { formatProductPriceInput, parseProductPriceInput } from "@/modules/menu";

import type { PromotionInput } from "./promotion-form";
import { PROMOTION_TYPE, type Promotion, type PromotionType } from "./types";

const MINIMUM_BUNDLE_UNITS = 2;

export const TARGET_KIND = {
  PRODUCT: "product",
  CATEGORY: "category",
} as const;

export type TargetKind = (typeof TARGET_KIND)[keyof typeof TARGET_KIND];

export interface TargetForm {
  kind: TargetKind;
  refId: string;
  quantity: number;
}

export interface PromotionForm {
  name: string;
  type: PromotionType;
  buyQuantity: number;
  payQuantity: number;
  bundlePrice: string;
  isActive: boolean;
  schedule: WeeklyScheduleForm;
  targets: TargetForm[];
}

export function emptyPromotionForm(): PromotionForm {
  return {
    name: "",
    type: PROMOTION_TYPE.NXM,
    buyQuantity: 2,
    payQuantity: 1,
    bundlePrice: "",
    isActive: true,
    schedule: emptyScheduleForm(),
    targets: [],
  };
}

export function promotionToForm(promotion: Promotion): PromotionForm {
  return {
    name: promotion.name,
    type: promotion.type,
    buyQuantity: promotion.buyQuantity ?? 2,
    payQuantity: promotion.payQuantity ?? 1,
    bundlePrice: promotion.bundlePrice === null ? "" : formatProductPriceInput(promotion.bundlePrice),
    isActive: promotion.isActive,
    schedule: scheduleToForm(promotion.schedule),
    targets: promotion.targets.map(({ productId, categoryId, quantity }) =>
      productId === null
        ? { kind: TARGET_KIND.CATEGORY, refId: categoryId ?? "", quantity }
        : { kind: TARGET_KIND.PRODUCT, refId: productId, quantity },
    ),
  };
}

export function parsePromotionForm(form: PromotionForm): ParsedForm<PromotionInput> {
  const name = form.name.trim();
  const isBundle = form.type === PROMOTION_TYPE.BUNDLE;
  const bundlePrice = isBundle ? parseProductPriceInput(form.bundlePrice) : null;
  const units = form.targets.reduce((total, target) => total + target.quantity, 0);
  const schedule = formToSchedule(form.schedule);
  const isBundleTooSmall = isBundle && units < MINIMUM_BUNDLE_UNITS && "promotions:errors.bundleTooSmall";

  const errors = compactErrors({
    name: name === "" && "promotions:errors.nameRequired",
    pay: !isBundle && form.payQuantity >= form.buyQuantity && "promotions:errors.quantitiesInvalid",
    price: isBundle && bundlePrice === null && "promotions:errors.bundlePriceInvalid",
    targets: form.targets.length === 0 ? "promotions:errors.targetsRequired" : isBundleTooSmall,
    ...findScheduleErrors(form.schedule),
  });
  if (schedule === null || hasErrors(errors)) return { success: false, errors };

  return {
    success: true,
    input: {
      name,
      type: form.type,
      buyQuantity: isBundle ? null : form.buyQuantity,
      payQuantity: isBundle ? null : form.payQuantity,
      bundlePrice,
      schedule,
      isActive: form.isActive,
      targets: form.targets.map(({ kind, refId, quantity }) => ({
        productId: kind === TARGET_KIND.PRODUCT ? refId : null,
        categoryId: kind === TARGET_KIND.CATEGORY ? refId : null,
        quantity,
      })),
    },
  };
}
