import { NextResponse } from "next/server";
import { getMockCsrfToken } from "../../_csrf";

export async function GET() {
  // Token acak per masa hidup proses server (Hari 21) — bukan lagi
  // nilai tetap yang bisa ditebak. Tetap mock: tidak ada validasi
  // token di sisi server (lihat app/api/_csrf.ts).
  const token = getMockCsrfToken();
  const response = NextResponse.json({
    message: "CSRF cookie set",
    csrf_token: token,
  });
  response.cookies.set("XSRF-TOKEN", token, { path: "/" });
  return response;
}
