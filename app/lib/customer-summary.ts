/**
 * Ringkasan per-customer (Hari 6, diekstrak Hari 25 supaya bisa diuji).
 *
 * Dihitung dari daftar invoice milik satu customer — bukan hardcode.
 * Tunggakan = total nilai invoice yang statusnya masih Pending.
 * Dipakai `customers/view`; logikanya sama persis dengan `useMemo`
 * inline sebelum Hari 25.
 */
import type { Invoice } from "./types";

export interface CustomerInvoiceSummary {
  totalInvoice: number;
  totalNilai: number;
  lunasCount: number;
  tunggakan: number;
}

export function summarizeCustomerInvoices(
  invoices: Invoice[],
): CustomerInvoiceSummary {
  const totalInvoice = invoices.length;
  const totalNilai = invoices.reduce((acc, inv) => acc + (inv.harga || 0), 0);
  const lunasCount = invoices.filter(
    (inv) => inv.status_invoice === "Lunas",
  ).length;
  const tunggakan = invoices
    .filter((inv) => inv.status_invoice === "Pending")
    .reduce((acc, inv) => acc + (inv.harga || 0), 0);
  return { totalInvoice, totalNilai, lunasCount, tunggakan };
}
