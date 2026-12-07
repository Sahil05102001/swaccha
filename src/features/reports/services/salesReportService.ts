import {
  Timestamp,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  type DocumentData,
  type QueryConstraint,
} from "firebase/firestore";

import { db } from "@/firebase/firestore";
import { isUnpaidRazorpayOrder } from "@/features/orders/services/orderService";
import type { Order } from "@/features/orders/types/order";
import { displayTaxablePaise } from "@/features/tax/utils/taxableValue";

/** Safety limit for one report, so a huge range can't freeze the browser. */
export const MAX_REPORT_ORDERS = 2000;

/** One extra order is requested, so "there are more" can be detected. */
export const REPORT_FETCH_LIMIT = MAX_REPORT_ORDERS + 1;

/** Keeps the first `max` items and says whether any were left out. */
export function applyOrderLimit<T>(items: T[], max = MAX_REPORT_ORDERS) {
  return { items: items.slice(0, max), truncated: items.length > max };
}

const NOT_SALES = new Set(["cancelled", "returned"]);

export interface SalesDateRange {
  startDate?: Date;
  endDate?: Date;
}

export interface SalesReportFilters extends SalesDateRange {
  search?: string;
  orderStatus?: string;
  paymentStatus?: string;
}

export interface SalesReportRow {
  id: string;
  orderId: string;
  customerName: string;
  customerEmail: string;
  orderDate: Date | null;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  productsSold: number;
  /** What the customer was charged. */
  totalAmount: number;
  /** Refunded so far (failed refunds are ignored). */
  refundedAmount: number;
  /** What counts as sales: 0 for cancelled and returned orders. */
  netAmount: number;
  /** GST included in netAmount. */
  gstAmount: number;
  countsAsSale: boolean;

  /** Tax invoice number, if one was issued. */
  invoiceNumber: string;
  /** Delivery state (the GST place of supply). */
  placeOfSupply: string;
  gstApplied: boolean;
  subtotal: number;
  discount: number;
  shippingCharge: number;
  /** Value before GST. Delivery with no GST is left out. 0 when GST was off. */
  taxableAmount: number;
  /** GST on the invoice, before any credit notes. */
  cgst: number;
  sgst: number;
  igst: number;
  /** Credit note numbers for refunds on this order. */
  creditNotes: string;
  /** GST reversed by those credit notes. */
  creditNoteGst: number;
}

export interface SalesReportSummary {
  netRevenue: number;
  totalOrders: number;
  totalProductsSold: number;
  averageOrderValue: number;
  gstIncluded: number;
  refundedAmount: number;
  cancelledOrders: number;
  /** Totals below are for orders counted as sales and GST orders only. */
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalGst: number;
  creditNoteGst: number;
  shippingCharged: number;
  discountGiven: number;
}

export interface SalesReportRaw {
  rows: SalesReportRow[];
  truncated: boolean;
}

export interface SalesReport {
  summary: SalesReportSummary;
  rows: SalesReportRow[];
  truncated: boolean;
}

const paise = (value: unknown) =>
  Math.round((typeof value === "number" ? value : 0) * 100);

function toRow(id: string, data: DocumentData): SalesReportRow | null {
  const order = { id, ...data } as Order;

  if (isUnpaidRazorpayOrder(order)) return null;

  const orderStatus = String(order.orderStatus ?? "unknown");
  const countsAsSale = !NOT_SALES.has(orderStatus.toLowerCase());

  const totalPaise = paise(order.totalAmount);
  const refunds = (order.refunds ?? []).filter((r) => r.status !== "failed");
  const refundedPaise = refunds.reduce((t, r) => t + paise(r.amount), 0);

  const netPaise = countsAsSale ? Math.max(0, totalPaise - refundedPaise) : 0;

  let gstPaise = 0;
  const tax = order.tax;
  if (countsAsSale && tax?.applied === true) {
    const credited = refunds.reduce(
      (t, r) =>
        t +
        (r.creditNote
          ? r.creditNote.cgstPaise + r.creditNote.sgstPaise + r.creditNote.igstPaise
          : 0),
      0,
    );
    gstPaise = Math.max(0, tax.totalTaxPaise - credited);
  }

  const appliedTax = tax?.applied === true ? tax : null;

  const creditNoteGstPaise = refunds.reduce(
    (t, r) =>
      t +
      (r.creditNote
        ? r.creditNote.cgstPaise + r.creditNote.sgstPaise + r.creditNote.igstPaise
        : 0),
    0,
  );

  const productsSold = Array.isArray(order.items)
    ? order.items.reduce(
      (total, item) =>
        total + (typeof item.quantity === "number" ? item.quantity : 0),
      0,
    )
    : 0;

  return {
    id,
    orderId: order.orderNumber ?? id,
    customerName:
      order.customerName || order.shippingAddress?.fullName || "Unknown customer",
    customerEmail: order.customerEmail ?? "",
    orderDate: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
    orderStatus,
    paymentStatus: String(order.paymentStatus ?? "unknown"),
    paymentMethod: String(order.paymentMethod ?? ""),
    productsSold,
    totalAmount: totalPaise / 100,
    refundedAmount: refundedPaise / 100,
    netAmount: netPaise / 100,
    gstAmount: gstPaise / 100,
    countsAsSale,

    invoiceNumber: typeof order.invoiceNumber === "string" ? order.invoiceNumber : "",
    placeOfSupply: order.shippingAddress?.state ?? "",
    gstApplied: appliedTax !== null,
    subtotal: typeof order.subtotal === "number" ? order.subtotal : 0,
    discount: typeof order.discount === "number" ? order.discount : 0,
    shippingCharge: typeof order.shippingCharge === "number" ? order.shippingCharge : 0,
    taxableAmount: appliedTax ? displayTaxablePaise(appliedTax) / 100 : 0,
    cgst: appliedTax ? appliedTax.cgstPaise / 100 : 0,
    sgst: appliedTax ? appliedTax.sgstPaise / 100 : 0,
    igst: appliedTax ? appliedTax.igstPaise / 100 : 0,
    creditNotes: refunds
      .map((r) => r.creditNote?.number)
      .filter((n): n is string => !!n)
      .join(", "),
    creditNoteGst: creditNoteGstPaise / 100,
  };
}

/** One download per date range. Everything else is filtered on screen. */
export async function fetchSalesReportRows(
  range: SalesDateRange,
): Promise<SalesReportRaw> {
  const constraints: QueryConstraint[] = [];

  if (range.startDate) {
    constraints.push(where("createdAt", ">=", Timestamp.fromDate(range.startDate)));
  }
  if (range.endDate) {
    constraints.push(where("createdAt", "<=", Timestamp.fromDate(range.endDate)));
  }

  constraints.push(orderBy("createdAt", "desc"), limit(REPORT_FETCH_LIMIT));

  const snap = await getDocs(query(collection(db, "orders"), ...constraints));

  const { items: docs, truncated } = applyOrderLimit(snap.docs);

  const rows = docs
    .map((d) => toRow(d.id, d.data()))
    .filter((row): row is SalesReportRow => row !== null);

  return { rows, truncated };
}

export function buildSalesReport(
  raw: SalesReportRaw,
  filters: SalesReportFilters,
): SalesReport {
  const search = filters.search?.trim().toLowerCase() ?? "";

  const rows = raw.rows.filter((row) => {
    if (
      filters.orderStatus &&
      row.orderStatus.toLowerCase() !== filters.orderStatus.toLowerCase()
    ) {
      return false;
    }

    if (
      filters.paymentStatus &&
      row.paymentStatus.toLowerCase() !== filters.paymentStatus.toLowerCase()
    ) {
      return false;
    }

    if (
      search &&
      ![row.orderId, row.customerName, row.customerEmail]
        .join(" ")
        .toLowerCase()
        .includes(search)
    ) {
      return false;
    }

    return true;
  });

  let netPaise = 0;
  let gstPaise = 0;
  let refundedPaise = 0;
  let orders = 0;
  let units = 0;
  let cancelled = 0;
  let taxablePaise = 0;
  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;
  let creditGstPaise = 0;
  let shippingPaise = 0;
  let discountPaise = 0;

  for (const row of rows) {
    if (row.countsAsSale) {
      orders++;
      units += row.productsSold;
      netPaise += Math.round(row.netAmount * 100);
      gstPaise += Math.round(row.gstAmount * 100);
      refundedPaise += Math.round(row.refundedAmount * 100);
      taxablePaise += Math.round(row.taxableAmount * 100);
      cgstPaise += Math.round(row.cgst * 100);
      sgstPaise += Math.round(row.sgst * 100);
      igstPaise += Math.round(row.igst * 100);
      creditGstPaise += Math.round(row.creditNoteGst * 100);
      shippingPaise += Math.round(row.shippingCharge * 100);
      discountPaise += Math.round(row.discount * 100);
    } else {
      cancelled++;
    }
  }

  return {
    rows,
    truncated: raw.truncated,
    summary: {
      netRevenue: netPaise / 100,
      totalOrders: orders,
      totalProductsSold: units,
      averageOrderValue: orders > 0 ? Math.round(netPaise / orders) / 100 : 0,
      gstIncluded: gstPaise / 100,
      refundedAmount: refundedPaise / 100,
      cancelledOrders: cancelled,
      taxableValue: taxablePaise / 100,
      cgst: cgstPaise / 100,
      sgst: sgstPaise / 100,
      igst: igstPaise / 100,
      totalGst: (cgstPaise + sgstPaise + igstPaise) / 100,
      creditNoteGst: creditGstPaise / 100,
      shippingCharged: shippingPaise / 100,
      discountGiven: discountPaise / 100,
    },
  };
}
