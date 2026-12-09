import { DEMO_ADMIN_EMAIL, DEMO_USER_EMAIL } from "@/app/lib/roles";

/**
 * Akun yang terdaftar lewat mock `POST /api/register` (Hari 21).
 *
 * Sebelum Hari 21, route register menerima apa pun (termasuk email
 * duplikat) dan tidak menyimpan apa pun, jadi pendaftaran yang sama
 * bisa diulang tanpa batas. Sekarang akun disimpan in-memory (hilang
 * saat server restart, sama seperti mock store Hari 2) supaya email
 * duplikat bisa ditolak, dan id baru dari counter, bukan `Date.now()`
 * (prinsip yang sama dengan `app/api/_store.ts`).
 *
 * Batasan mock yang jujur: akun yang terdaftar di sini BELUM bisa
 * dipakai login — `POST /api/orbiz/login` hanya mengenal dua akun demo
 * (lihat `app/api/orbiz/login/route.ts`). Menyambungkan register ke
 * login butuh penyimpanan token per akun, dan itu pekerjaan migrasi
 * Laravel, bukan 30 hari ini.
 */

export interface RegisteredUser {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface RegisterInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
}

export type RegisterResult =
  | { ok: true; user: RegisteredUser }
  | { ok: false; status: 400 | 409; message: string };

const usersByEmail = new Map<string, RegisteredUser>();
let nextRegisteredId = 3;

// Akun demo sudah "terdaftar" sejak awal, supaya mendaftar dengan
// email demo ditolak sebagai duplikat — sama seperti akun yang sudah
// dibuat lewat register.
usersByEmail.set(DEMO_ADMIN_EMAIL, {
  id: 1,
  name: "Admin Orbiz",
  email: DEMO_ADMIN_EMAIL,
  created_at: "2026-01-01T00:00:00.000Z",
});
usersByEmail.set(DEMO_USER_EMAIL, {
  id: 2,
  name: "User Orbiz",
  email: DEMO_USER_EMAIL,
  created_at: "2026-01-01T00:00:00.000Z",
});

/** Email dinormalisasi (trim + huruf kecil) supaya duplikat tidak lolos
 *  hanya karena perbedaan kapitalisasi atau spasi. */
export function normalizeRegisterEmail(email: unknown): string {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function registerAccount(input: RegisterInput): RegisterResult {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = normalizeRegisterEmail(input.email);
  const password = typeof input.password === "string" ? input.password : "";

  if (!name || !email || !password) {
    return {
      ok: false,
      status: 400,
      message: "Nama, email, dan kata sandi wajib diisi.",
    };
  }

  if (usersByEmail.has(email)) {
    return { ok: false, status: 409, message: "Email sudah terdaftar." };
  }

  const user: RegisteredUser = {
    id: nextRegisteredId,
    name,
    email,
    created_at: new Date().toISOString(),
  };
  nextRegisteredId += 1;
  usersByEmail.set(email, user);
  return { ok: true, user };
}
