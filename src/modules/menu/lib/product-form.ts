import { compactErrors, hasErrors, type ParsedForm } from "@/lib/form-result";
import {
  emptyScheduleForm,
  findScheduleErrors,
  formToSchedule,
  scheduleToForm,
  type WeeklyScheduleForm,
} from "@/lib/weekly-schedule";

import type { ProductUpsertInput } from "../ports";
import { PRODUCT_KIND, type Product, type ProductComponent } from "../product";
import { formatProductPriceInput, parseProductPriceInput } from "./product-price";

const DEFAULT_IMAGE = "☕";
const MINIMUM_INCLUDED_UNITS = 2;

export interface ProductForm {
  name: string;
  description: string;
  categoryId: string;
  image: string;
  price: string;
  costPrice: string;
  prepTimeMinutes: string;
  menuIds: string[];
  isPopular: boolean;
  isComposite: boolean;
  components: ProductComponent[];
  hasSchedule: boolean;
  schedule: WeeklyScheduleForm;
}

export function emptyProductForm(categoryId: string): ProductForm {
  return {
    name: "",
    description: "",
    categoryId,
    image: DEFAULT_IMAGE,
    price: "",
    costPrice: "",
    prepTimeMinutes: "",
    menuIds: [],
    isPopular: false,
    isComposite: false,
    components: [],
    hasSchedule: false,
    schedule: emptyScheduleForm(),
  };
}

export function productToForm(product: Product): ProductForm {
  const { availabilitySchedule } = product;
  return {
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    image: product.image,
    price: formatProductPriceInput(product.price),
    costPrice: product.costPrice === 0 ? "" : formatProductPriceInput(product.costPrice),
    prepTimeMinutes: String(product.prepTimeMinutes),
    menuIds: product.menuIds,
    isPopular: product.isPopular,
    isComposite: product.kind === PRODUCT_KIND.COMPOSITE,
    components: product.components.map(({ productId, quantity }) => ({ productId, quantity })),
    hasSchedule: availabilitySchedule !== null,
    schedule: availabilitySchedule ? scheduleToForm(availabilitySchedule) : emptyScheduleForm(),
  };
}

export function parseProductForm(form: ProductForm): ParsedForm<ProductUpsertInput> {
  const name = form.name.trim();
  const price = parseProductPriceInput(form.price);
  const costPrice = form.costPrice.trim() === "" ? 0 : parseProductPriceInput(form.costPrice);
  const prepTime = form.prepTimeMinutes.trim();
  const includedUnits = form.components.reduce((total, component) => total + component.quantity, 0);
  const isScheduled = form.isComposite && form.hasSchedule;

  const errors = compactErrors({
    name: name === "" && "catalog:errors.nameRequired",
    category: form.categoryId === "" && "catalog:errors.categoryRequired",
    price: price === null && "catalog:errors.priceInvalid",
    cost: costPrice === null && "catalog:errors.costInvalid",
    prep: !/^\d*$/.test(prepTime) && "catalog:errors.minutesInvalid",
    components:
      form.isComposite && includedUnits < MINIMUM_INCLUDED_UNITS && "catalog:errors.componentsTooFew",
    ...(isScheduled ? findScheduleErrors(form.schedule) : {}),
  });

  if (price === null || costPrice === null || hasErrors(errors)) return { success: false, errors };

  return {
    success: true,
    input: {
      name,
      description: form.description.trim(),
      categoryId: form.categoryId,
      image: form.image.trim(),
      price,
      costPrice,
      prepTimeMinutes: Number(prepTime),
      menuIds: form.menuIds,
      isPopular: form.isPopular,
      kind: form.isComposite ? PRODUCT_KIND.COMPOSITE : PRODUCT_KIND.STANDARD,
      components: form.isComposite ? form.components : [],
      availabilitySchedule: isScheduled ? formToSchedule(form.schedule) : null,
    },
  };
}
