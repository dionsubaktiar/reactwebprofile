/**
 * Validasi form Customer yang bisa diuji (Hari 25).
 *
 * Cermin aturan server (`validateCustomer` di `app/api/_validate.ts`):
 * `nama_perusahaan` wajib diisi (spasi saja tidak dihitung). Sebelum
 * Hari 25 form create/edit hanya mengandalkan atribut `required` HTML,
 * yang tidak menangkap nama berisi spasi saja dan tidak bisa diuji.
 * Mengembalikan pesan error atau `null` bila valid.
 */
export function validateCustomerForm(form: {
  nama_perusahaan?: unknown;
}): string | null {
  if (
    typeof form.nama_perusahaan !== "string" ||
    form.nama_perusahaan.trim() === ""
  ) {
    return "Nama perusahaan wajib diisi.";
  }
  return null;
}
