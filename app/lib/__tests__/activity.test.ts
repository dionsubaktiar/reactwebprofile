import { describe, expect, it } from "vitest";
import {
  ACTIVITY_ENTITY_LABEL,
  activitySummary,
  activityTargetLabel,
} from "@/app/lib/activity";

describe("activityTargetLabel", () => {
  it("memakai nama tampilan tiap entitas", () => {
    expect(
      activityTargetLabel("customer", {
        id: 1,
        nama_perusahaan: "PT Nusantara Prima",
      }),
    ).toBe('Customer "PT Nusantara Prima"');
    expect(activityTargetLabel("unit", { id: 2, nopol: "B 9182 UXZ" })).toBe(
      "Unit B 9182 UXZ",
    );
    expect(
      activityTargetLabel("part", { id: 3, nama_barang: "Filter Oli" }),
    ).toBe('Part "Filter Oli"');
    expect(
      activityTargetLabel("paket", {
        id: 4,
        kode_packages: "PKG-HEAVY-01",
        nama_paket: "Paket Berat",
      }),
    ).toBe("Paket PKG-HEAVY-01");
    expect(activityTargetLabel("invoice", { id: 12 })).toBe("Invoice #12");
  });

  it("paket tanpa kode memakai nama paket, lalu fallback #id", () => {
    expect(
      activityTargetLabel("paket", { id: 5, nama_paket: "Paket Ringan" }),
    ).toBe("Paket Paket Ringan");
    expect(activityTargetLabel("paket", { id: 6 })).toBe("Paket #6");
  });
});

describe("activitySummary", () => {
  it("membuat satu kalimat per aksi", () => {
    const customer = { id: 1, nama_perusahaan: "PT A" };
    expect(activitySummary("buat", "customer", customer)).toBe(
      'Customer "PT A" dibuat',
    );
    expect(activitySummary("ubah", "customer", customer)).toBe(
      'Customer "PT A" diubah',
    );
    expect(activitySummary("hapus", "customer", customer)).toBe(
      'Customer "PT A" dihapus',
    );
  });

  it("ubah_status menyebut status barunya", () => {
    expect(
      activitySummary(
        "ubah_status",
        "invoice",
        { id: 7 },
        "status invoice menjadi Lunas",
      ),
    ).toBe("Invoice #7 diubah: status invoice menjadi Lunas");
    expect(
      activitySummary(
        "ubah_status",
        "invoice",
        { id: 7 },
        "status invoice menjadi Lunas, status SPK menjadi Selesai",
      ),
    ).toBe(
      "Invoice #7 diubah: status invoice menjadi Lunas, status SPK menjadi Selesai",
    );
    expect(activitySummary("ubah_status", "invoice", { id: 7 })).toBe(
      "Invoice #7 diubah statusnya",
    );
  });
});

describe("ACTIVITY_ENTITY_LABEL", () => {
  it("mencakup kelima entitas invoicing", () => {
    expect(ACTIVITY_ENTITY_LABEL).toEqual({
      customer: "Customer",
      unit: "Unit",
      part: "Part",
      paket: "Paket",
      invoice: "Invoice",
    });
  });
});
