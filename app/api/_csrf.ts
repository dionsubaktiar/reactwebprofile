import { randomUUID } from "node:crypto";

/**
 * Token CSRF mock (Hari 21).
 *
 * Sebelum Hari 21, `GET /api/sanctum/csrf-cookie` selalu mengembalikan
 * token yang sama dan bisa ditebak (`"mock-csrf-token"`). Sekarang token
 * dibuat acak sekali per masa hidup proses server (lazy `randomUUID`)
 * dan dipakai ulang sampai server restart — "token acak per sesi mock"
 * sesuai roadmap. Ini TETAP mock, bukan keamanan sungguhan: tidak ada
 * route yang memvalidasi `XSRF-TOKEN`, dan token tidak terikat ke sesi
 * pengguna mana pun. Laravel/Sanctum nanti memakai token CSRF yang
 * divalidasi server; lihat `docs/ARCHITECTURE.md`.
 */
let mockCsrfToken: string | null = null;

export function getMockCsrfToken(): string {
  if (mockCsrfToken === null) {
    mockCsrfToken = randomUUID();
  }
  return mockCsrfToken;
}
