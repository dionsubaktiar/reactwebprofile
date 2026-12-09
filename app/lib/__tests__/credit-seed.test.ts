import { describe, expect, it } from "vitest";
import {
  FALLBACK_PINJAMAN,
  SEED_KENDARAAN,
  SEED_KONSUMEN,
  SEED_PINJAMAN,
} from "@/app/lib/credit-seed";
import {
  kendaraanStore,
  konsumenStore,
  pinjamanStore,
} from "@/app/api/_creditStore";

/**
 * Hari 14: fallback list dan mock store WAJIB satu sumber. Regresi yang
 * ditangkap test ini: fallback lama di `page.tsx` tidak mencantumkan
 * `status`, sehingga pengajuan #2 tampil "Disetujui" padahal mock
 * menyatakannya "Dalam Review".
 */
describe("credit-seed: fallback dan mock satu sumber", () => {
  it("FALLBACK_PINJAMAN sama persis dengan isi awal mock store", () => {
    expect(FALLBACK_PINJAMAN).toEqual(SEED_PINJAMAN);
    expect(FALLBACK_PINJAMAN).toEqual(pinjamanStore.items);
    expect(kendaraanStore.items).toEqual(SEED_KENDARAAN);
    expect(konsumenStore.items).toEqual(SEED_KONSUMEN);
  });

  it("setiap pengajuan punya status eksplisit", () => {
    for (const pinjaman of FALLBACK_PINJAMAN) {
      expect(["Disetujui", "Dalam Review"]).toContain(pinjaman.status);
    }
    expect(FALLBACK_PINJAMAN.find((p) => p.id === 2)?.status).toBe(
      "Dalam Review",
    );
  });

  it("kendaraan dan konsumen tiap pengajuan ada di seed", () => {
    for (const pinjaman of FALLBACK_PINJAMAN) {
      expect(SEED_KENDARAAN.some((k) => k.id === pinjaman.kendaraan.id)).toBe(
        true,
      );
      expect(SEED_KONSUMEN.some((k) => k.id === pinjaman.konsumen.id)).toBe(
        true,
      );
    }
  });
});
