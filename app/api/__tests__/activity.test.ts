import { beforeEach, describe, expect, it } from "vitest";
import {
  MAX_ACTIVITY_ENTRIES,
  clearActivityLog,
  getRecentActivity,
  logActivity,
} from "@/app/api/_store";

beforeEach(() => {
  clearActivityLog();
});

describe("logActivity + getRecentActivity", () => {
  it("mengembalikan entri terbaru dulu, dibatasi limit", () => {
    logActivity({
      aksi: "buat",
      entitas: "customer",
      id: 1,
      ringkasan: 'Customer "PT A" dibuat',
      waktu: "2026-11-30T01:00:00.000Z",
    });
    logActivity({
      aksi: "ubah",
      entitas: "part",
      id: 2,
      ringkasan: 'Part "Filter" diubah',
      waktu: "2026-11-30T02:00:00.000Z",
    });

    const recent = getRecentActivity(10);
    expect(recent).toHaveLength(2);
    expect(recent[0]?.ringkasan).toBe('Part "Filter" diubah');
    expect(recent[1]?.ringkasan).toBe('Customer "PT A" dibuat');
    expect(getRecentActivity(1)).toHaveLength(1);
  });

  it("mengisi waktu otomatis bila tidak diberikan", () => {
    const entry = logActivity({
      aksi: "hapus",
      entitas: "unit",
      id: 3,
      ringkasan: "Unit B 1234 XX dihapus",
    });
    expect(entry.waktu).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    expect(getRecentActivity()).toHaveLength(1);
  });

  it("limit yang tidak valid kembali ke default 10", () => {
    for (let i = 1; i <= 12; i++) {
      logActivity({
        aksi: "buat",
        entitas: "invoice",
        id: i,
        ringkasan: `Invoice #${i} dibuat`,
      });
    }
    expect(getRecentActivity()).toHaveLength(10);
    expect(getRecentActivity(0)).toHaveLength(10);
    expect(getRecentActivity(-5)).toHaveLength(10);
    expect(getRecentActivity(3)).toHaveLength(3);
  });

  it("log dibatasi 100 entri — yang lama dibuang", () => {
    for (let i = 1; i <= MAX_ACTIVITY_ENTRIES + 5; i++) {
      logActivity({
        aksi: "buat",
        entitas: "invoice",
        id: i,
        ringkasan: `Invoice #${i} dibuat`,
      });
    }
    const recent = getRecentActivity(MAX_ACTIVITY_ENTRIES);
    expect(recent).toHaveLength(MAX_ACTIVITY_ENTRIES);
    expect(recent[0]?.id).toBe(MAX_ACTIVITY_ENTRIES + 5);
    expect(recent[MAX_ACTIVITY_ENTRIES - 1]?.id).toBe(6);
  });

  it("clearActivityLog mengosongkan log", () => {
    logActivity({
      aksi: "buat",
      entitas: "paket",
      id: 1,
      ringkasan: "Paket PKG-1 dibuat",
    });
    clearActivityLog();
    expect(getRecentActivity()).toHaveLength(0);
  });
});
