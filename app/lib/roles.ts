/**
 * Peran pengguna sederhana (Hari 16) — mode mock.
 *
 * Hanya dua tingkat akses, sesuai roadmap: `admin` bisa create/edit/delete
 * di invoicing dan auth-crud; `user` hanya bisa lihat dan mengubah status
 * invoice (Hari 6). Bukan RBAC penuh: tidak ada permission per resource,
 * tidak ada manajemen peran di UI admin — itu di luar 30 hari.
 *
 * Aturan default (dipakai bila Dion tidak mengubahnya sebelum run):
 * login apa pun yang bukan akun admin otomatis mendapat peran `user`.
 * Akun demo: admin@orbiz.com (admin) dan user@orbiz.com (user).
 */

// Token mock per peran — token admin memakai nilai yang sudah ada sejak
// Hari 5 supaya sesi dan test yang sudah ada tidak berubah.
export const ADMIN_MOCK_TOKEN = "mock-token-orbiz-12345";
export const USER_MOCK_TOKEN = "mock-token-orbiz-user-67890";

// Email akun demo admin. Satu sumber supaya turunan peran dari email
// (mis. sesi lama yang tersimpan tanpa field `role`) konsisten di semua
// tempat yang memakainya.
export const DEMO_ADMIN_EMAIL = "admin@orbiz.com";

/** Email akun demo user biasa — pasangan `DEMO_ADMIN_EMAIL`. */
export const DEMO_USER_EMAIL = "user@orbiz.com";

export type UserRole = "admin" | "user";

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Admin",
  user: "Pengguna",
};

export function isAdminRole(role: UserRole | null | undefined): boolean {
  return role === "admin";
}

/** Create/edit/delete di invoicing dan auth-crud — hanya admin. */
export function canManage(role: UserRole | null | undefined): boolean {
  return isAdminRole(role);
}

/** Mengubah status invoice/SPK (Hari 6) — admin dan user biasa. */
export function canChangeInvoiceStatus(
  role: UserRole | null | undefined,
): boolean {
  return role === "admin" || role === "user";
}

/**
 * Normalisasi peran dari objek user yang tersimpan/diterima. Field `role`
 * yang valid dipakai apa adanya; bila tidak ada (mis. sesi lama dari
 * sebelum Hari 16, atau respons API lama), peran diturunkan dari email —
 * hanya akun demo admin yang mendapat `admin`, sisanya `user`.
 */
export function normalizeRole(user: {
  role?: unknown;
  email?: unknown;
}): UserRole {
  if (user.role === "admin" || user.role === "user") {
    return user.role;
  }
  return user.email === DEMO_ADMIN_EMAIL ? "admin" : "user";
}

/**
 * Peran dari token mock (dipakai route API mock). Token yang tidak dikenal
 * atau tidak ada mengembalikan `null` — pemanggil yang memutuskan apakah
 * itu 401 (tanpa sesi) atau sekadar tidak berhak.
 */
export function resolveRoleFromToken(
  token: string | null | undefined,
): UserRole | null {
  if (!token) {
    return null;
  }
  if (token === ADMIN_MOCK_TOKEN) {
    return "admin";
  }
  if (token === USER_MOCK_TOKEN) {
    return "user";
  }
  return null;
}

/** Field invoice yang boleh diubah lewat perubahan status (Hari 6). */
const INVOICE_STATUS_FIELDS = ["status_invoice", "status_spk"] as const;

/**
 * Benar bila body PUT /api/invoice hanya berisi perubahan status
 * (satu atau kedua field status, tanpa field lain). Update semacam ini
 * diizinkan untuk peran `user`; edit invoice lainnya hanya admin.
 */
export function isStatusOnlyInvoiceUpdate(body: unknown): boolean {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return false;
  }
  const keys = Object.keys(body);
  return (
    keys.length > 0 &&
    keys.every((key) =>
      (INVOICE_STATUS_FIELDS as readonly string[]).includes(key),
    )
  );
}
