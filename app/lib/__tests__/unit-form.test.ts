import { describe, expect, it } from "vitest";
import { applyUnitFieldChange, validateUnitForm } from "@/app/lib/unit-form";

const base = {
  nopol: "",
  tipe: "",
  driver: "",
  tahun: "",
  status: false,
  id_customer: "" as string | number,
};

describe("applyUnitFieldChange (Hari 25)", () => {
  it("field teks disimpan sebagai string", () => {
    expect(applyUnitFieldChange(base, "nopol", "B 1234 CD").nopol).toBe(
      "B 1234 CD",
    );
  });

  it("id_customer dikonversi ke Number — create dan edit konsisten", () => {
    const next = applyUnitFieldChange(base, "id_customer", "7");
    expect(next.id_customer).toBe(7);
    expect(typeof next.id_customer).toBe("number");
  });

  it("status checkbox disimpan sebagai boolean dari checked", () => {
    expect(applyUnitFieldChange(base, "status", "on", true).status).toBe(true);
    expect(
      applyUnitFieldChange({ ...base, status: true }, "status", "on", false)
        .status,
    ).toBe(false);
  });

  it("id kosong atau field tak dikenal tidak merusak state", () => {
    expect(applyUnitFieldChange(base, "", "x")).toBe(base);
    expect(applyUnitFieldChange(base, "bukan_field", "x")).toBe(base);
  });

  it("tidak mengubah state asli (immutable)", () => {
    const next = applyUnitFieldChange(base, "tipe", "Hino Dutro");
    expect(next).not.toBe(base);
    expect(base.tipe).toBe("");
  });
});

describe("validateUnitForm (Hari 25)", () => {
  it("menolak nopol kosong atau hanya spasi", () => {
    expect(validateUnitForm({ nopol: "", id_customer: 1 })).toMatch(/Nopol/);
    expect(validateUnitForm({ nopol: "   ", id_customer: 1 })).toMatch(/Nopol/);
  });

  it("menolak customer belum dipilih (kosong, 0, atau bukan angka)", () => {
    expect(validateUnitForm({ nopol: "B 1 A", id_customer: "" })).toMatch(
      /Customer/,
    );
    expect(validateUnitForm({ nopol: "B 1 A", id_customer: 0 })).toMatch(
      /Customer/,
    );
    expect(validateUnitForm({ nopol: "B 1 A", id_customer: "abc" })).toMatch(
      /Customer/,
    );
  });

  it("menerima nopol terisi dan customer terpilih (string angka juga)", () => {
    expect(validateUnitForm({ nopol: "B 1234 CD", id_customer: 3 })).toBeNull();
    expect(
      validateUnitForm({ nopol: "B 1234 CD", id_customer: "3" }),
    ).toBeNull();
  });
});
