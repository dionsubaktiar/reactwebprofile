import { createStore } from "./_store";
import {
  SEED_KENDARAAN,
  SEED_KONSUMEN,
  SEED_PINJAMAN,
} from "@/app/lib/credit-seed";
import type { Kendaraan, Konsumen, Pinjaman } from "@/app/lib/types";

/**
 * Alias lama dipakai route `app/api/{pinjaman,kendaraan,konsumen}/*` —
 * tipenya kini satu-satunya definisi di `app/lib/types.ts` (Hari 14).
 */
export type KendaraanItem = Kendaraan;
export type KonsumenItem = Konsumen;
export type PinjamanItem = Pinjaman;

/**
 * Store in-memory pengajuan-kredit. Data awal berasal dari satu sumber
 * yang sama dengan fallback halaman list (`app/lib/credit-seed.ts`),
 * jadi mock dan tampilan fallback tidak bisa berbeda diam-diam lagi.
 */
export const kendaraanStore = createStore<KendaraanItem>(SEED_KENDARAAN);
export const konsumenStore = createStore<KonsumenItem>(SEED_KONSUMEN);
export const pinjamanStore = createStore<PinjamanItem>(SEED_PINJAMAN);
