/**
 * Data awal pengajuan-kredit — SATU-SATUNYA sumber seed (Hari 14).
 *
 * Dipindahkan verbatim dari `app/api/_creditStore.ts`: mock store
 * (`pinjamanStore`/`kendaraanStore`/`konsumenStore`) dan fallback list di
 * `app/pengajuan-kredit/page.tsx` dulu mendefinisikan data yang sama di
 * dua tempat — isinya nyaris identik, tetapi fallback tidak mencantumkan
 * `status`, sehingga pengajuan #2 tampil "Disetujui" di list padahal mock
 * menyatakannya "Dalam Review". Sekarang keduanya memakai array ini,
 * jadi list dan mock tidak bisa lagi berbeda diam-diam.
 *
 * Data contoh (nama, NIK, email) hanya untuk sandbox — bukan data nyata.
 * `createStore` menyalin array ini, jadi mutasi store tidak mengubah seed.
 */
import type { Kendaraan, Konsumen, Pinjaman } from "./types";

export const SEED_KENDARAAN: Kendaraan[] = [
  {
    id: 10,
    dealer: "Auto2000 Cilandak",
    merk_kendaraan: "Toyota",
    model_kendaraan: "Innova Zenix 2.0 G CVT",
    warna_kendaraan: "Platinum White Pearl",
    harga_kendaraan: "425000000",
  },
  {
    id: 11,
    dealer: "Honda Jakarta Center",
    merk_kendaraan: "Honda",
    model_kendaraan: "HR-V 1.5 SE CVT",
    warna_kendaraan: "Meteoroid Gray Metallic",
    harga_kendaraan: "416000000",
  },
  {
    id: 12,
    dealer: "Mitsubishi Srikandi BSD",
    merk_kendaraan: "Mitsubishi",
    model_kendaraan: "Xpander Ultimate CVT",
    warna_kendaraan: "Blade Silver Metallic",
    harga_kendaraan: "315000000",
  },
  {
    id: 13,
    dealer: "Hyundai Simprug",
    merk_kendaraan: "Hyundai",
    model_kendaraan: "Ioniq 5 Signature Long Range",
    warna_kendaraan: "Gravity Gold Matte",
    harga_kendaraan: "840000000",
  },
];

export const SEED_KONSUMEN: Konsumen[] = [
  {
    id: 101,
    username: "dion.subaktiar",
    email: "dion.subaktiar@example.com",
    nama: "Dion Subaktiar",
    nik: "3171051208940003",
    tanggal_lahir: "1994-08-12",
    status_perkawinan: "Menikah",
    data_pasangan: "Citra Lestari",
  },
  {
    id: 102,
    username: "sarah.widodo",
    email: "sarah.w@example.com",
    nama: "Sarah Widodo",
    nik: "3275034509960001",
    tanggal_lahir: "1996-09-15",
    status_perkawinan: "Lajang",
    data_pasangan: null,
  },
  {
    id: 103,
    username: "ahmad.fauzan",
    email: "ahmad.fauzan@corp.com",
    nama: "Ahmad Fauzan",
    nik: "3174092003880005",
    tanggal_lahir: "1988-03-20",
    status_perkawinan: "Menikah",
    data_pasangan: "Dewi Anggraini",
  },
  {
    id: 104,
    username: "reza.rahardian",
    email: "reza.rah@invest.co.id",
    nama: "Reza Rahardian",
    nik: "3171011005850007",
    tanggal_lahir: "1985-05-10",
    status_perkawinan: "Menikah",
    data_pasangan: "Nadia Putri",
  },
];

export const SEED_PINJAMAN: Pinjaman[] = [
  {
    id: 1,
    asuransi: "Kombinasi (All Risk 1th + TLO)",
    down_payment: "45000000",
    tenor: 36,
    angsuran: "5420000",
    status: "Disetujui",
    kendaraan: SEED_KENDARAAN[0],
    konsumen: SEED_KONSUMEN[0],
  },
  {
    id: 2,
    asuransi: "All Risk Comprehensive",
    down_payment: "60000000",
    tenor: 48,
    angsuran: "4850000",
    status: "Dalam Review",
    kendaraan: SEED_KENDARAAN[1],
    konsumen: SEED_KONSUMEN[1],
  },
  {
    id: 3,
    asuransi: "Total Loss Only (TLO)",
    down_payment: "35000000",
    tenor: 24,
    angsuran: "6100000",
    status: "Disetujui",
    kendaraan: SEED_KENDARAAN[2],
    konsumen: SEED_KONSUMEN[2],
  },
  {
    id: 4,
    asuransi: "All Risk 3 Tahun",
    down_payment: "90000000",
    tenor: 60,
    angsuran: "7200000",
    status: "Disetujui",
    kendaraan: SEED_KENDARAAN[3],
    konsumen: SEED_KONSUMEN[3],
  },
];

/**
 * Fallback list halaman pengajuan-kredit saat API tidak terjangkau —
 * data yang sama persis dengan isi awal mock store, termasuk `status`.
 */
export const FALLBACK_PINJAMAN: Pinjaman[] = SEED_PINJAMAN;
