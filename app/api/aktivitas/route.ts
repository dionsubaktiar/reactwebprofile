import { NextRequest, NextResponse } from "next/server";
import { getRecentActivity } from "../_store";

/**
 * Riwayat aktivitas invoicing (Hari 13) — dibaca dashboard untuk seksi
 * "Aktivitas Terakhir". Bentuk respons sama seperti endpoint single lain:
 * `{ message, data: ActivityEntry[] }` (bukan paginasi — log dibatasi
 * 100 entri dan dashboard hanya butuh 10 terbaru).
 *
 * Log ini in-memory dan hilang saat server restart; jangan dipakai sebagai
 * riwayat permanen.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get("limit") || "10", 10);

  return NextResponse.json({
    message: "Success",
    data: getRecentActivity(limit),
  });
}
