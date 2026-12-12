/**
 * Logika form Unit yang bisa diuji (Hari 25) — pola yang sama dengan
 * `part-form.ts` (Hari 7).
 *
 * Sebelum Hari 25, `units/create` dan `units/edit` menulis `handleChange`
 * sendiri-sendiri dan hasilnya tidak konsisten: edit mengonversi
 * `id_customer` ke `Number`, create membiarkannya string dari <select> —
 * padahal tipe `Unit.id_customer` adalah number dan penyaringan
 * `u.id_customer === customerId` di `customers/view` memakai ===, jadi
 * unit hasil create bisa tidak muncul di halaman customer-nya.
 * Satu helper ini dipakai kedua halaman.
 */

/**
 * Terapkan satu perubahan field form Unit ke state.
 *
 * - `status` (checkbox) disimpan sebagai boolean dari `checked`.
 * - `id_customer` dikonversi ke `Number` (nilai <select> selalu string).
 * - Field lain disimpan apa adanya (string).
 * - `id` kosong atau bukan field yang dikenal: state dikembalikan tanpa
 *   perubahan — input tanpa `id` tidak boleh merusak state diam-diam
 *   (kelas bug yang sama dengan bug P0 form Part Hari 1).
 */
export function applyUnitFieldChange<T extends object>(
  state: T,
  id: string,
  value: string,
  checked?: boolean,
): T {
  if (!id || !(id in state)) return state;
  const parsedValue =
    id === "status"
      ? Boolean(checked)
      : id === "id_customer"
        ? Number(value)
        : value;
  return { ...state, [id]: parsedValue } as T;
}

/**
 * Validasi form Unit sebelum dikirim — cermin aturan server
 * (`validateUnit` di `app/api/_validate.ts`: nopol wajib) plus customer
 * wajib dipilih (field `required` di UI; tanpa ini `id_customer` bisa
 * terkirim 0/NaN). Mengembalikan pesan error atau `null` bila valid.
 */
export function validateUnitForm(form: {
  nopol?: unknown;
  id_customer?: unknown;
}): string | null {
  if (typeof form.nopol !== "string" || form.nopol.trim() === "") {
    return "Nopol wajib diisi.";
  }
  const idCustomer = Number(form.id_customer);
  if (!Number.isFinite(idCustomer) || idCustomer <= 0) {
    return "Customer wajib dipilih.";
  }
  return null;
}
