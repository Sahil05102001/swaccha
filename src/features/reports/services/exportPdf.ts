import { downloadPdfReport } from "../utils/reportExport";
import { dmy, moneyPdf } from "../utils/reportUtils";

import type {
  SalesReportRow,
  SalesReportSummary,
} from "./salesReportService";

export async function exportSalesReportToPdf(
  rows: SalesReportRow[],
  summary: SalesReportSummary,
  filterLines: string[] = [],
  notice?: string,
) {
  await downloadPdfReport({
    notice,
    fileName: "Sales_Report",
    title: "Sales Report",
    info: [
      `Generated on ${new Date().toLocaleString("en-IN")}`,
      `Filters: ${filterLines.length ? filterLines.join("   |   ") : "None"}`,
      `${rows.length} order${rows.length === 1 ? "" : "s"} listed`,
    ],
    summary: [
      ["Net revenue (after refunds)", moneyPdf(summary.netRevenue)],
      ["Orders counted as sales", String(summary.totalOrders)],
      ["Units sold", String(summary.totalProductsSold)],
      ["Average order value", moneyPdf(summary.averageOrderValue)],
      ["GST included in revenue", moneyPdf(summary.gstIncluded)],
      ["Partial refunds", moneyPdf(summary.refundedAmount)],
      ["Cancelled / returned orders", String(summary.cancelledOrders)],
      ["Taxable value (GST orders)", moneyPdf(summary.taxableValue)],
      ["CGST", moneyPdf(summary.cgst)],
      ["SGST", moneyPdf(summary.sgst)],
      ["IGST", moneyPdf(summary.igst)],
      ["GST reversed by credit notes", moneyPdf(summary.creditNoteGst)],
    ],
    head: ["Order / invoice", "Customer", "Date", "Status", "Payment", "Taxable", "CGST", "SGST", "IGST", "Total", "Refunded", "Net"],
    body: rows.map((r) => [
      r.invoiceNumber ? `${r.orderId}\n${r.invoiceNumber}` : r.orderId,
      r.customerName,
      dmy(r.orderDate),
      r.orderStatus,
      `${r.paymentStatus.replace(/_/g, " ")}\n${r.paymentMethod.toUpperCase()}`,
      r.gstApplied ? moneyPdf(r.taxableAmount) : "-",
      r.gstApplied ? moneyPdf(r.cgst) : "-",
      r.gstApplied ? moneyPdf(r.sgst) : "-",
      r.gstApplied ? moneyPdf(r.igst) : "-",
      moneyPdf(r.totalAmount),
      r.refundedAmount > 0 ? moneyPdf(r.refundedAmount) : "-",
      r.countsAsSale ? moneyPdf(r.netAmount) : "Not counted",
    ]),
    rightAlign: [5, 6, 7, 8, 9, 10, 11],
  });
}
