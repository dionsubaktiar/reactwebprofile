/**
 * Ringkasan log aktivitas invoicing (Hari 13) — logika murni yang bisa diuji.
 *
 * Satu-satunya tempat yang tahu nama tampilan tiap entitas: customer memakai
 * `nama_perusahaan`, unit memakai `nopol`, part memakai `nama_barang`,
 * paket memakai `kode_packages` (fallback `nama_paket`), invoice memakai
 * `#id` — sama seperti yang ditampilkan dashboard (`Invoice #12`).
 */
import type {
  ActivityAction,
  ActivityEntity,
  Customer,
  Invoice,
  Package,
  Part,
  Unit,
} from "./types";

/** Label entitas untuk badge di seksi "Aktivitas Terakhir" dashboard. */
export const ACTIVITY_ENTITY_LABEL: Record<ActivityEntity, string> = {
  customer: "Customer",
  unit: "Unit",
  part: "Part",
  paket: "Paket",
  invoice: "Invoice",
};

/** Field apa pun yang mungkin dipakai sebagai nama tampilan satu entitas. */
export type ActivityTarget = Partial<
  Customer & Unit & Part & Package & Invoice
> & { id: number };

/** Nama tampilan satu entitas untuk ringkasan log, mis. `Customer "PT X"`. */
export function activityTargetLabel(
  entitas: ActivityEntity,
  item: ActivityTarget,
): string {
  switch (entitas) {
    case "customer":
      return `Customer "${item.nama_perusahaan ?? "-"}"`;
    case "unit":
      return `Unit ${item.nopol ?? "-"}`;
    case "part":
      return `Part "${item.nama_barang ?? "-"}"`;
    case "paket":
      return `Paket ${item.kode_packages ?? item.nama_paket ?? `#${item.id}`}`;
    case "invoice":
      return `Invoice #${item.id}`;
  }
}

/**
 * Satu kalimat ringkasan untuk entri log. `detail` hanya dipakai aksi
 * `ubah_status`, mis. `"status invoice menjadi Lunas, status SPK menjadi
 * Selesai"`.
 */
export function activitySummary(
  aksi: ActivityAction,
  entitas: ActivityEntity,
  item: ActivityTarget,
  detail?: string,
): string {
  const target = activityTargetLabel(entitas, item);
  switch (aksi) {
    case "buat":
      return `${target} dibuat`;
    case "ubah":
      return `${target} diubah`;
    case "hapus":
      return `${target} dihapus`;
    case "ubah_status":
      return detail
        ? `${target} diubah: ${detail}`
        : `${target} diubah statusnya`;
  }
}
