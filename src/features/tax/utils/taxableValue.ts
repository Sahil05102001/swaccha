import type { OrderTax } from "../types/tax";

type AppliedTax = Extract<OrderTax, { applied: true }>;

/**
 * Taxable value as the shop wants it shown:
 * - shipping GST off (0%): products only
 * - shipping GST on: products + shipping base amount
 */
export function displayTaxablePaise(tax: AppliedTax): number {
  const shipping = tax.shipping;
  if (!shipping || shipping.ratePercent > 0) return tax.taxablePaise;
  return tax.taxablePaise - shipping.taxablePaise;
}

/** Shipping that carries no GST (so it is outside the taxable value). */
export function untaxedShippingPaise(tax: AppliedTax): number {
  const shipping = tax.shipping;
  return shipping && shipping.ratePercent === 0 ? shipping.grossPaise : 0;
}