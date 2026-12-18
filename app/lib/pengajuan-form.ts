/**
 * Validasi form pengajuan kredit yang bisa diuji (Hari 27).
 *
 * Sebelum Hari 27 tiga halaman form pengajuan-kredit (create pinjaman,
 * create-kendaraan, create-konsumen) hanya mengandalkan atribut `required`
 * HTML: nama berisi spasi saja lolos, NIK berapa pun digitnya lolos, dan
 * down payment bisa melebihi harga kendaraan. Validator murni ini
 * mengembalikan pesan error Bahasa Indonesia atau `null` bila valid,
 * mengikuti pola `customer-form.ts` (Hari 25).
 *
 * Catatan jujur: validasi client ini lebih ketat daripada server mock,
 * yang untuk endpoint pengajuan-kredit masih hanya memeriksa field wajib.
 * Server tetap otoritas akhir; validator ini mencegah kiriman yang jelas
 * salah sebelum panggilan API dibuat.
 */

export const TENOR_OPTIONS = [12, 24, 36, 48, 60] as const;

export const STATUS_PERKAWINAN_OPTIONS = [
  "Single",
  "Married",
  "Divorced",
] as const;

function isBlank(value: unknown): boolean {
  return typeof value !== "string" || value.trim() === "";
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

export function validateKonsumenForm(form: {
  username?: unknown;
  email?: unknown;
  nama?: unknown;
  nik?: unknown;
  tanggal_lahir?: unknown;
  status_perkawinan?: unknown;
}): string | null {
  if (isBlank(form.username)) {
    return "Username wajib diisi.";
  }
  if (isBlank(form.email)) {
    return "Email wajib diisi.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((form.email as string).trim())) {
    return "Format email tidak valid.";
  }
  if (isBlank(form.nama)) {
    return "Nama lengkap wajib diisi.";
  }
  if (isBlank(form.nik)) {
    return "NIK wajib diisi.";
  }
  if (!/^\d{16}$/.test((form.nik as string).trim())) {
    return "NIK harus tepat 16 digit angka.";
  }
  if (isBlank(form.tanggal_lahir)) {
    return "Tanggal lahir wajib diisi.";
  }
  const tanggalLahir = (form.tanggal_lahir as string).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggalLahir);
  const parsed = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : null;
  if (
    !match ||
    !parsed ||
    parsed.getFullYear() !== Number(match[1]) ||
    parsed.getMonth() !== Number(match[2]) - 1 ||
    parsed.getDate() !== Number(match[3])
  ) {
    return "Tanggal lahir tidak valid.";
  }
  const today = new Date();
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  if (parsed > startOfToday) {
    return "Tanggal lahir tidak boleh di masa depan.";
  }
  if (isBlank(form.status_perkawinan)) {
    return "Status perkawinan wajib diisi.";
  }
  if (
    !STATUS_PERKAWINAN_OPTIONS.includes(
      (
        form.status_perkawinan as string
      ).trim() as (typeof STATUS_PERKAWINAN_OPTIONS)[number],
    )
  ) {
    return "Status perkawinan harus Single, Married, atau Divorced.";
  }
  return null;
}

export function validateKendaraanForm(form: {
  dealer?: unknown;
  merk_kendaraan?: unknown;
  model_kendaraan?: unknown;
  warna_kendaraan?: unknown;
  harga_kendaraan?: unknown;
}): string | null {
  if (isBlank(form.dealer)) {
    return "Nama dealer wajib diisi.";
  }
  if (isBlank(form.merk_kendaraan)) {
    return "Merk kendaraan wajib diisi.";
  }
  if (isBlank(form.model_kendaraan)) {
    return "Model kendaraan wajib diisi.";
  }
  if (isBlank(form.warna_kendaraan)) {
    return "Warna kendaraan wajib diisi.";
  }
  const harga = toFiniteNumber(form.harga_kendaraan);
  if (harga === null || harga <= 0) {
    return "Harga kendaraan harus lebih dari 0.";
  }
  return null;
}

export function validatePinjamanForm(
  form: {
    asuransi?: unknown;
    down_payment?: unknown;
    tenor?: unknown;
    id_kendaraan?: unknown;
    id_user?: unknown;
  },
  hargaKendaraan?: unknown,
): string | null {
  const idKendaraan = toFiniteNumber(form.id_kendaraan);
  if (idKendaraan === null || idKendaraan <= 0) {
    return "Kendaraan wajib dipilih.";
  }
  const idUser = toFiniteNumber(form.id_user);
  if (idUser === null || idUser <= 0) {
    return "Konsumen wajib dipilih.";
  }
  const tenor = toFiniteNumber(form.tenor);
  if (
    tenor === null ||
    !TENOR_OPTIONS.includes(tenor as (typeof TENOR_OPTIONS)[number])
  ) {
    return "Tenor harus 12, 24, 36, 48, atau 60 bulan.";
  }
  const downPayment = toFiniteNumber(form.down_payment);
  if (downPayment === null || downPayment < 0) {
    return "Down payment tidak boleh negatif.";
  }
  const asuransi = toFiniteNumber(form.asuransi);
  if (asuransi === null || asuransi < 0) {
    return "Premi asuransi tidak boleh negatif.";
  }
  const harga = toFiniteNumber(hargaKendaraan);
  if (harga !== null && harga > 0 && downPayment >= harga) {
    return "Down payment harus lebih kecil dari harga kendaraan.";
  }
  return null;
}
