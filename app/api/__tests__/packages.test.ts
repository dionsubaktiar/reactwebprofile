import { describe, expect, it } from "vitest";
import { validatePackage } from "@/app/api/_validate";

// Store paket diimpor apa adanya dari mockData: tiga paket awal
// PKG-BERKALA-10K (#1), PKG-OVERHAUL-CLUTCH (#2), PKG-TUNEUP-DIESEL (#3).
// Test ini hanya membaca store (tidak mengubahnya), jadi deterministik.

describe("validatePackage", () => {
  it("menerima kode baru dengan nama paket", () => {
    expect(
      validatePackage({
        kode_packages: "PKG-BERKALA-20K",
        nama_paket: "Servis Berkala 20.000 KM",
      }),
    ).toBeNull();
  });

  it("menerima kode baru tanpa nama paket (nama opsional)", () => {
    expect(validatePackage({ kode_packages: "PKG-BARU" })).toBeNull();
  });

  it("menolak body kosong dan kode kosong", () => {
    expect(validatePackage(null)).toBe("body tidak valid");
    expect(validatePackage({})).toBe("kode_packages wajib diisi");
    expect(validatePackage({ kode_packages: "   " })).toBe(
      "kode_packages wajib diisi",
    );
    expect(validatePackage({ kode_packages: null })).toBe(
      "kode_packages wajib diisi",
    );
  });

  it("menolak kode yang sudah dipakai paket lain", () => {
    expect(validatePackage({ kode_packages: "PKG-BERKALA-10K" })).toMatch(
      /sudah dipakai paket #1/,
    );
  });

  it("menolak duplikat tanpa peduli huruf besar/kecil dan spasi ujung", () => {
    expect(validatePackage({ kode_packages: "pkg-berkala-10k" })).toMatch(
      /sudah dipakai/,
    );
    expect(
      validatePackage({ kode_packages: "  PKG-OVERHAUL-CLUTCH  " }),
    ).toMatch(/sudah dipakai paket #2/);
  });

  it("mengizinkan paket menyimpan kodenya sendiri saat PUT (excludeId)", () => {
    expect(validatePackage({ kode_packages: "PKG-BERKALA-10K" }, 1)).toBeNull();
    expect(validatePackage({ kode_packages: "pkg-berkala-10k" }, 1)).toBeNull();
  });

  it("tetap menolak kode paket lain walau excludeId diberikan", () => {
    expect(validatePackage({ kode_packages: "PKG-TUNEUP-DIESEL" }, 1)).toMatch(
      /sudah dipakai paket #3/,
    );
  });
});
