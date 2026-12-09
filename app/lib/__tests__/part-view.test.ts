import { describe, expect, it } from "vitest";
import type { Invoice, InvoicePart } from "@/app/lib/types";
import { invoicesUsingPart, summarizePartUsage } from "@/app/lib/part-view";

/** Invoice minimal yang valid untuk test part-view. */
function makeInvoice(partial: {
  id: number;
  parts?: InvoicePart[] | null;
}): Invoice {
  return {
    id: partial.id,
    kilometer: 10000,
    tanggal: "2026-03-12",
    harga: 2450000,
    id_package: 1,
    status_invoice: "Lunas",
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
    parts: partial.parts,
  };
}

/** 3 invoice mock (seperti mockData): part 1 dipakai invoice 1, part 2 invoice 2. */
const mockInvoices = [
  makeInvoice({
    id: 1,
    parts: [
      { id_part: 1, name: "Filter Oli", quantity: 1, total_price: 195000 },
      { id_part: 4, name: "Fuel Filter", quantity: 2, total_price: 450000 },
    ],
  }),
  makeInvoice({
    id: 2,
    parts: [
      { id_part: 2, name: "Brake Pad", quantity: 1, total_price: 1000000 },
    ],
  }),
  makeInvoice({ id: 3, parts: null }),
  makeInvoice({ id: 4 }),
];

describe("invoicesUsingPart", () => {
  it("menemukan invoice yang memakai part dan mengembalikan barisnya", () => {
    const usages = invoicesUsingPart(mockInvoices, 1);
    expect(usages).toHaveLength(1);
    expect(usages[0].invoice.id).toBe(1);
    expect(usages[0].line.quantity).toBe(1);
    expect(usages[0].line.total_price).toBe(195000);
  });

  it("menemukan part kedua di invoice yang sama (id_part 4)", () => {
    const usages = invoicesUsingPart(mockInvoices, 4);
    expect(usages).toHaveLength(1);
    expect(usages[0].invoice.id).toBe(1);
    expect(usages[0].line.quantity).toBe(2);
  });

  it("mengembalikan kosong bila tidak ada invoice yang memakai part", () => {
    expect(invoicesUsingPart(mockInvoices, 99)).toEqual([]);
  });

  it("tidak crash untuk invoice tanpa parts (null / undefined)", () => {
    expect(() => invoicesUsingPart(mockInvoices, 2)).not.toThrow();
    expect(invoicesUsingPart(mockInvoices, 2)).toHaveLength(1);
  });

  it("satu invoice yang mencantumkan part dua kali dihitung sekali", () => {
    const dup = makeInvoice({
      id: 5,
      parts: [
        { id_part: 1, quantity: 1, total_price: 100000 },
        { id_part: 1, quantity: 3, total_price: 300000 },
      ],
    });
    const usages = invoicesUsingPart([dup], 1);
    expect(usages).toHaveLength(1);
    expect(usages[0].line.quantity).toBe(1);
  });
});

describe("summarizePartUsage", () => {
  it("menjumlahkan invoice, kuantitas, dan nilai dari pemakaian", () => {
    const usages = invoicesUsingPart(mockInvoices, 1).concat(
      invoicesUsingPart(mockInvoices, 4),
    );
    expect(summarizePartUsage(usages)).toEqual({
      invoiceCount: 2,
      totalQuantity: 3,
      totalNilai: 645000,
    });
  });

  it("nol semua bila tidak ada pemakaian", () => {
    expect(summarizePartUsage([])).toEqual({
      invoiceCount: 0,
      totalQuantity: 0,
      totalNilai: 0,
    });
  });

  it("baris tanpa quantity / total_price dihitung 0, bukan NaN", () => {
    const usages = invoicesUsingPart(
      [makeInvoice({ id: 6, parts: [{ id_part: 7 }] })],
      7,
    );
    expect(summarizePartUsage(usages)).toEqual({
      invoiceCount: 1,
      totalQuantity: 0,
      totalNilai: 0,
    });
  });
});
