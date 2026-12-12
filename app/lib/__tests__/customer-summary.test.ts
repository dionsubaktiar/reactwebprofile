import { describe, expect, it } from "vitest";
import { summarizeCustomerInvoices } from "@/app/lib/customer-summary";
import type { Invoice, InvoiceStatus } from "@/app/lib/types";

function makeInvoice(
  id: number,
  harga: number,
  status_invoice: InvoiceStatus,
): Invoice {
  return {
    id,
    kilometer: 10000,
    tanggal: "2026-03-10",
    harga,
    id_package: 1,
    status_invoice,
    status_spk: "Selesai",
    units: {
      id: 1,
      nopol: "B 1234 AB",
      tipe: "Hino Dutro",
      driver: "Supardi",
      tahun: "2022",
      id_customer: 1,
    },
    packages: { id: 1, kode_packages: "PKG-TEST" },
  };
}

describe("summarizeCustomerInvoices (Hari 6, diekstrak Hari 25)", () => {
  it("menghitung total, nilai, lunas, dan tunggakan dari data", () => {
    const summary = summarizeCustomerInvoices([
      makeInvoice(1, 1_000_000, "Lunas"),
      makeInvoice(2, 2_500_000, "Pending"),
      makeInvoice(3, 500_000, "Pending"),
    ]);
    expect(summary).toEqual({
      totalInvoice: 3,
      totalNilai: 4_000_000,
      lunasCount: 1,
      tunggakan: 3_000_000,
    });
  });

  it("customer tanpa invoice menghasilkan semua nol, bukan NaN", () => {
    expect(summarizeCustomerInvoices([])).toEqual({
      totalInvoice: 0,
      totalNilai: 0,
      lunasCount: 0,
      tunggakan: 0,
    });
  });

  it("semua lunas berarti tunggakan nol", () => {
    const summary = summarizeCustomerInvoices([
      makeInvoice(1, 750_000, "Lunas"),
      makeInvoice(2, 250_000, "Lunas"),
    ]);
    expect(summary.lunasCount).toBe(2);
    expect(summary.tunggakan).toBe(0);
    expect(summary.totalNilai).toBe(1_000_000);
  });
});
