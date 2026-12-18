import { describe, expect, it } from "vitest";
import {
  validateKendaraanForm,
  validateKonsumenForm,
  validatePinjamanForm,
} from "@/app/lib/pengajuan-form";

const konsumenValid = {
  username: "dionsubaktiar",
  email: "dion@example.com",
  nama: "Dion Subaktiar",
  nik: "3201234567890123",
  tanggal_lahir: "1990-05-17",
  status_perkawinan: "Single",
};

const kendaraanValid = {
  dealer: "PT Astra International Tbk",
  merk_kendaraan: "Toyota",
  model_kendaraan: "Kijang Innova Zenix",
  warna_kendaraan: "Black Metallic",
  harga_kendaraan: 350000000,
};

const pinjamanValid = {
  asuransi: 5000000,
  down_payment: 35000000,
  tenor: 36,
  id_kendaraan: 10,
  id_user: 101,
};

describe("validateKonsumenForm (Hari 27)", () => {
  it("menerima data konsumen lengkap dan valid", () => {
    expect(validateKonsumenForm(konsumenValid)).toBeNull();
  });

  it("menolak field wajib yang kosong atau hanya spasi", () => {
    expect(validateKonsumenForm({ ...konsumenValid, username: "   " })).toMatch(
      /Username/,
    );
    expect(validateKonsumenForm({ ...konsumenValid, nama: "" })).toMatch(
      /Nama lengkap/,
    );
    expect(validateKonsumenForm({})).toMatch(/Username/);
  });

  it("menolak format email yang tidak valid", () => {
    expect(
      validateKonsumenForm({ ...konsumenValid, email: "dion.example.com" }),
    ).toMatch(/Format email/);
    expect(
      validateKonsumenForm({ ...konsumenValid, email: "dion@example" }),
    ).toMatch(/Format email/);
  });

  it("menolak NIK yang bukan tepat 16 digit angka", () => {
    expect(validateKonsumenForm({ ...konsumenValid, nik: "320123" })).toMatch(
      /16 digit/,
    );
    expect(
      validateKonsumenForm({ ...konsumenValid, nik: "32012345678901234" }),
    ).toMatch(/16 digit/);
    expect(
      validateKonsumenForm({ ...konsumenValid, nik: "32012345678901ab" }),
    ).toMatch(/16 digit/);
  });

  it("menolak tanggal lahir yang tidak valid", () => {
    expect(
      validateKonsumenForm({ ...konsumenValid, tanggal_lahir: "17-05-1990" }),
    ).toMatch(/Tanggal lahir tidak valid/);
    expect(
      validateKonsumenForm({ ...konsumenValid, tanggal_lahir: "1990-02-30" }),
    ).toMatch(/Tanggal lahir tidak valid/);
  });

  it("menolak tanggal lahir di masa depan", () => {
    expect(
      validateKonsumenForm({ ...konsumenValid, tanggal_lahir: "2999-01-01" }),
    ).toMatch(/masa depan/);
  });

  it("menolak status perkawinan di luar pilihan", () => {
    expect(
      validateKonsumenForm({ ...konsumenValid, status_perkawinan: "Pacaran" }),
    ).toMatch(/Status perkawinan/);
    expect(
      validateKonsumenForm({ ...konsumenValid, status_perkawinan: "Married" }),
    ).toBeNull();
  });
});

describe("validateKendaraanForm (Hari 27)", () => {
  it("menerima data kendaraan lengkap dan valid", () => {
    expect(validateKendaraanForm(kendaraanValid)).toBeNull();
  });

  it("menolak field string wajib yang kosong atau hanya spasi", () => {
    expect(validateKendaraanForm({ ...kendaraanValid, dealer: "  " })).toMatch(
      /dealer/,
    );
    expect(
      validateKendaraanForm({ ...kendaraanValid, merk_kendaraan: "" }),
    ).toMatch(/Merk/);
    expect(
      validateKendaraanForm({ ...kendaraanValid, warna_kendaraan: "" }),
    ).toMatch(/Warna/);
  });

  it("menolak harga kendaraan nol, negatif, atau bukan angka", () => {
    expect(
      validateKendaraanForm({ ...kendaraanValid, harga_kendaraan: 0 }),
    ).toMatch(/Harga kendaraan/);
    expect(
      validateKendaraanForm({ ...kendaraanValid, harga_kendaraan: -1 }),
    ).toMatch(/Harga kendaraan/);
    expect(
      validateKendaraanForm({ ...kendaraanValid, harga_kendaraan: NaN }),
    ).toMatch(/Harga kendaraan/);
  });
});

describe("validatePinjamanForm (Hari 27)", () => {
  it("menerima skema pinjaman yang valid", () => {
    expect(validatePinjamanForm(pinjamanValid)).toBeNull();
    expect(validatePinjamanForm(pinjamanValid, 350000000)).toBeNull();
  });

  it("menolak kendaraan atau konsumen yang belum dipilih", () => {
    expect(validatePinjamanForm({ ...pinjamanValid, id_kendaraan: 0 })).toMatch(
      /Kendaraan/,
    );
    expect(validatePinjamanForm({ ...pinjamanValid, id_user: 0 })).toMatch(
      /Konsumen/,
    );
  });

  it("menolak tenor di luar pilihan 12/24/36/48/60", () => {
    expect(validatePinjamanForm({ ...pinjamanValid, tenor: 18 })).toMatch(
      /Tenor/,
    );
    expect(validatePinjamanForm({ ...pinjamanValid, tenor: 60 })).toBeNull();
  });

  it("menolak down payment atau asuransi negatif", () => {
    expect(
      validatePinjamanForm({ ...pinjamanValid, down_payment: -1 }),
    ).toMatch(/Down payment/);
    expect(validatePinjamanForm({ ...pinjamanValid, asuransi: -1 })).toMatch(
      /asuransi/,
    );
    expect(
      validatePinjamanForm({ ...pinjamanValid, down_payment: 0, asuransi: 0 }),
    ).toBeNull();
  });

  it("menolak down payment yang mencapai atau melebihi harga kendaraan", () => {
    expect(
      validatePinjamanForm(
        { ...pinjamanValid, down_payment: 350000000 },
        350000000,
      ),
    ).toMatch(/lebih kecil dari harga kendaraan/);
    expect(
      validatePinjamanForm(
        { ...pinjamanValid, down_payment: 400000000 },
        350000000,
      ),
    ).toMatch(/lebih kecil dari harga kendaraan/);
  });

  it("mengabaikan cek harga bila harga kendaraan tidak diberikan atau nol", () => {
    expect(
      validatePinjamanForm({ ...pinjamanValid, down_payment: 400000000 }),
    ).toBeNull();
    expect(
      validatePinjamanForm({ ...pinjamanValid, down_payment: 400000000 }, 0),
    ).toBeNull();
  });
});
