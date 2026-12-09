import { NextResponse, type NextRequest } from "next/server";
import { guardDecision, requiredTokenCookies } from "./app/lib/route-guard";

/**
 * Route guard server-side (Hari 15) — lapisan pertama.
 *
 * Menegakkan login untuk `app/invoicing-service/*`, `app/auth-crud/*`
 * (kecuali `login`/`register`/`callback`), dan `app/test-orbiz/admin/*`:
 * tanpa cookie token, pengunjung diarahkan ke halaman login sebelum
 * halaman sempat di-render — bukan hanya setelah JavaScript jalan
 * seperti guard client-side `RequireAuth` (Hari 5, kini lapisan kedua).
 *
 * Token dibaca dari cookie cermin yang ditulis `authContext.setAuth`
 * (dan login test-orbiz) bersamaan dengan `localStorage` — middleware
 * tidak bisa membaca `localStorage`. Yang diperiksa hanya keberadaan
 * cookie yang tidak kosong; validasi token sungguhan tetap pekerjaan
 * migrasi Laravel (lihat `app/lib/route-guard.ts`).
 *
 * Catatan Next.js 16: konvensi `middleware.ts` sudah deprecated dan
 * digantikan `proxy.ts` — file ini memakai nama baru supaya build tidak
 * memunculkan peringatan deprecasi. Isi dan perilakunya sama dengan yang
 * ditulis roadmap sebagai `middleware.ts`; bila suatu hari konvensi ini
 * berubah lagi, yang berubah hanya nama file/fungsi ini.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const cookieValues: Record<string, string | undefined> = {};
  for (const key of requiredTokenCookies(pathname)) {
    cookieValues[key] = request.cookies.get(key)?.value;
  }
  const loginPath = guardDecision(pathname, cookieValues);
  if (loginPath === null) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL(loginPath, request.url));
}

export const config = {
  matcher: [
    "/invoicing-service/:path*",
    "/auth-crud/:path*",
    "/test-orbiz/admin/:path*",
  ],
};
