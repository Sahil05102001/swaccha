// Display-only preview of the GST inside a checkout total. It follows the
// same rules as the server's taxCalculator.ts. The server's figures on the
// order and invoice are the ones that count.
import { GST_RATES } from "../types/tax";

export interface GstPreview {
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
  intraState: boolean;
}

const normalizeState = (v: string) => v.toLowerCase().replace(/[^a-z]/g, "");

function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (total === 0 || sum === 0) return weights.map(() => 0);

  const shares = weights.map((w) => (total * w) / sum);
  const parts = shares.map(Math.floor);
  let left = total - parts.reduce((a, b) => a + b, 0);
  const order = shares
    .map((s, i) => ({ i, frac: s - Math.floor(s) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);

  for (let k = 0; left > 0; k = (k + 1) % order.length) {
    parts[order[k].i] += 1;
    left -= 1;
  }
  return parts;
}

function extract(gross: number, ratePercent: number) {
  const bp = Math.round(ratePercent * 100);
  const taxable = Math.round((gross * 10000) / (10000 + bp));
  return { taxable, tax: gross - taxable };
}

export function estimateGst(args: {
  lines: { grossPaise: number; gstRate: unknown }[];
  defaultRatePercent: number;
  shippingRatePercent: number;
  discountPaise: number;
  shippingPaise: number;
  deliveryState: string;
  sellerState: string;
}): GstPreview {
  const intraState =
    normalizeState(args.deliveryState) === normalizeState(args.sellerState);

  const items = args.lines.reduce((s, l) => s + l.grossPaise, 0);
  const onItems = Math.min(args.discountPaise, items);
  const onShipping = Math.min(args.discountPaise - onItems, args.shippingPaise);
  const itemDiscounts = allocate(onItems, args.lines.map((l) => l.grossPaise));

  const parts = args.lines.map((line, i) => ({
    gross: line.grossPaise - itemDiscounts[i],
    rate:
      typeof line.gstRate === "number" &&
      GST_RATES.includes(line.gstRate as never)
        ? line.gstRate
        : args.defaultRatePercent,
  }));

  const shippingGross = args.shippingPaise - onShipping;
  if (shippingGross > 0) {
    parts.push({ gross: shippingGross, rate: args.shippingRatePercent });
  }

  let taxablePaise = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  parts.forEach((p, index) => {
    const isShipping = shippingGross > 0 && index === parts.length - 1;
    const { taxable, tax } = extract(p.gross, p.rate);

    // Shipping with no GST stays outside the taxable value.
    if (!(isShipping && p.rate === 0)) taxablePaise += taxable;

    if (intraState) {
      const c = Math.floor(tax / 2);
      cgst += c;
      sgst += tax - c;
    } else {
      igst += tax;
    }
  });

  return {
    taxablePaise,
    cgstPaise: cgst,
    sgstPaise: sgst,
    igstPaise: igst,
    totalTaxPaise: cgst + sgst + igst,
    intraState,
  };
}