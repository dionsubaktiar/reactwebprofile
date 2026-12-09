import type { Invoice, InvoicePart } from "@/app/lib/types";

/**
 * Pemakaian satu part di dalam satu invoice (Hari 12).
 *
 * Dipakai halaman `parts/view`: daftar invoice yang memakai part ini
 * diambil dari `parts[]` mock `Invoice` (ditambahkan Hari 2). Satu invoice
 * yang mencantumkan part yang sama dua kali dihitung sekali — baris
 * pertama yang cocok yang dipakai.
 */
export interface PartInvoiceUsage {
  invoice: Invoice;
  line: InvoicePart;
}

/** Semua invoice yang memakai part `partId`, beserta baris part-nya. */
export function invoicesUsingPart(
  invoices: Invoice[],
  partId: number,
): PartInvoiceUsage[] {
  const usages: PartInvoiceUsage[] = [];
  for (const invoice of invoices) {
    const line = (invoice.parts ?? []).find((p) => p.id_part === partId);
    if (line) {
      usages.push({ invoice, line });
    }
  }
  return usages;
}

export interface PartUsageSummary {
  /** Jumlah invoice berbeda yang memakai part ini. */
  invoiceCount: number;
  /** Total kuantitas part di semua invoice (baris tanpa quantity = 0). */
  totalQuantity: number;
  /** Total nilai baris part di semua invoice (tanpa total_price = 0). */
  totalNilai: number;
}

/** Ringkasan pemakaian part, dihitung dari daftar pemakaian — bukan hardcode. */
export function summarizePartUsage(
  usages: PartInvoiceUsage[],
): PartUsageSummary {
  return {
    invoiceCount: usages.length,
    totalQuantity: usages.reduce(
      (acc, { line }) => acc + (line.quantity ?? 0),
      0,
    ),
    totalNilai: usages.reduce(
      (acc, { line }) => acc + (line.total_price ?? 0),
      0,
    ),
  };
}
