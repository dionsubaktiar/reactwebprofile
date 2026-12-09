/**
 * Route guard — keputusan guard rute (Hari 15).
 *
 * File ini adalah SATU-SATUNYA sumber untuk:
 * - nama key penyimpanan token auth (`AUTH_TOKEN_KEY`, `AUTH_USER_KEY`)
 *   — `app/lib/api.ts` dan `authContext` wajib memakai konstanta ini,
 *   bukan string literal sendiri. Hanya ada SATU pasang key untuk semua
 *   sesi (Hari 21): login auth-crud dan login test-orbiz menulis key
 *   yang sama, supaya token dari salah satunya dikenali di mana-mana;
 * - daftar rute yang dilindungi middleware dan rute publik di bawahnya;
 * - keputusan murni "apakah pathname ini butuh login, dan ke halaman
 *   login mana pengunjung tanpa token diarahkan".
 *
 * Logika di sini murni (tanpa `window`, `document`, atau `next/server`)
 * supaya bisa diuji unit test dan dipakai dua tempat:
 * - `proxy.ts` (guard server-side, lapisan pertama) — membaca token
 *   dari cookie;
 * - `RequireAuth` tetap ada sebagai lapisan kedua di client (membaca
 *   token dari `localStorage`).
 *
 * BATAS KEJUJURAN (mode mock): middleware hanya memeriksa KEBERADAAN
 * cookie token yang tidak kosong — bukan keabsahan kriptografis token.
 * Token mock diterbitkan `POST /api/orbiz/login` dan disimpan di
 * `localStorage` + cookie cermin (lihat `app/lib/api.ts`:
 * `setAuthCookie`/`clearAuthCookie`). Cookie ini sengaja BUKAN httpOnly
 * (nilainya sama dengan yang sudah ada di `localStorage`) — pemindahan ke
 * httpOnly cookie + validasi token di server adalah pekerjaan migrasi
 * Laravel, di luar 30 hari (roadmap Hari 15). Guard ini menutup lubang
 * "buka URL langsung tanpa login", bukan menggantikan autentikasi server.
 */

// --- Key penyimpanan token (satu sumber; dipakai api.ts + authContext) ---

/** Key token di localStorage — dan nama cookie cerminnya di middleware. */
export const AUTH_TOKEN_KEY = "access_token";
/** Key data user di localStorage. */
export const AUTH_USER_KEY = "authUser";
/** Halaman login utama sandbox. */
export const LOGIN_PATH = "/auth-crud/login";
/** Halaman login admin test-orbiz. */
export const ORBIZ_LOGIN_PATH = "/test-orbiz/login";

/**
 * Umur cookie cermin token (30 hari) — disamakan dengan token di
 * `localStorage` yang tidak kedaluwarsa sendiri; cookie sesi (tanpa
 * max-age) akan hilang saat browser ditutup sementara token localStorage
 * masih ada, sehingga keduanya tidak konsisten.
 */
export const AUTH_COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

// --- Rute yang dilindungi ---

/** Prefix rute yang wajib login (middleware). */
export const PROTECTED_PREFIXES = [
  "/invoicing-service",
  "/auth-crud",
  "/test-orbiz/admin",
] as const;

/**
 * Rute publik di bawah prefix yang dilindungi — tidak butuh login.
 * Login/register/callback auth-crud justru yang menetapkan sesi, jadi
 * ketiganya harus lolos middleware.
 */
export const PUBLIC_AUTH_PATHS = [
  "/auth-crud/login",
  "/auth-crud/register",
  "/auth-crud/callback",
] as const;

/** Apakah pathname ini rute publik (login/register/callback)? */
export function isPublicAuthPath(pathname: string): boolean {
  return PUBLIC_AUTH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/** Apakah pathname ini berada di bawah salah satu prefix yang dilindungi? */
export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Cookie token yang diterima untuk satu pathname.
 *
 * Sejak Hari 21 hanya ada satu sesi: `access_token` berlaku untuk SEMUA
 * rute yang dilindungi, termasuk `/test-orbiz/admin/*` — login lewat
 * auth-crud maupun lewat login test-orbiz menulis key yang sama, jadi
 * token dari salah satunya dikenali di mana-mana. Halaman login tujuan
 * tetap berbeda (`loginPathFor`): admin test-orbiz yang belum login
 * diarahkan ke `/test-orbiz/login`, bukan ke login auth-crud.
 */
export function requiredTokenCookies(_pathname: string): string[] {
  return [AUTH_TOKEN_KEY];
}

/**
 * Halaman login tujuan redirect bila tanpa token.
 * Admin test-orbiz diarahkan ke login Orbiz-nya sendiri, bukan ke
 * login auth-crud.
 */
export function loginPathFor(pathname: string): string {
  if (
    pathname === "/test-orbiz/admin" ||
    pathname.startsWith("/test-orbiz/admin/")
  ) {
    return ORBIZ_LOGIN_PATH;
  }
  return LOGIN_PATH;
}

/**
 * Keputusan guard untuk satu request.
 *
 * @param pathname pathname request (tanpa query string).
 * @param cookieValues nilai cookie token yang ada pada request
 *   (objek nama → nilai; nilai kosong/undefined dianggap tidak ada).
 * @returns `null` bila request boleh lanjut, atau path halaman login
 *   tujuan redirect bila harus login dulu.
 */
export function guardDecision(
  pathname: string,
  cookieValues: Record<string, string | undefined>,
): string | null {
  if (!isProtectedPath(pathname)) {
    return null;
  }
  if (isPublicAuthPath(pathname)) {
    return null;
  }
  const hasToken = requiredTokenCookies(pathname).some((key) => {
    const value = cookieValues[key];
    return typeof value === "string" && value.trim().length > 0;
  });
  return hasToken ? null : loginPathFor(pathname);
}

// --- Rute tulis: hanya admin (Hari 16) ---

/**
 * Segmen route tulis di bawah layout yang memakai guard ini. Satu sumber
 * supaya penambahan halaman create/edit baru otomatis ikut terlindungi —
 * tidak perlu membungkus tiap halaman satu per satu.
 */
export const WRITE_SEGMENTS = ["create", "edit"] as const;

/** Benar bila pathname adalah halaman create/edit (mis. `.../parts/edit`). */
export function isWriteRoute(pathname: string): boolean {
  const segments = pathname.split("/").filter(Boolean);
  return segments.some((segment) =>
    (WRITE_SEGMENTS as readonly string[]).includes(segment),
  );
}

/** List induk dari halaman tulis — tujuan redirect bila peran ditolak. */
export function parentListPath(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  const list = segments.slice(0, -1).join("/");
  return list ? `/${list}` : "/";
}
