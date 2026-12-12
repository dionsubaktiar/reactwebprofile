import { describe, expect, it } from "vitest";
import { validateCustomerForm } from "@/app/lib/customer-form";

describe("validateCustomerForm (Hari 25)", () => {
  it("menolak nama perusahaan kosong atau hanya spasi", () => {
    expect(validateCustomerForm({ nama_perusahaan: "" })).toMatch(
      /Nama perusahaan/,
    );
    expect(validateCustomerForm({ nama_perusahaan: "   " })).toMatch(
      /Nama perusahaan/,
    );
    expect(validateCustomerForm({})).toMatch(/Nama perusahaan/);
  });

  it("menerima nama perusahaan terisi", () => {
    expect(
      validateCustomerForm({ nama_perusahaan: "PT Nusantara Trans Sentosa" }),
    ).toBeNull();
  });
});
