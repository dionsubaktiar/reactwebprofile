import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromRequest } from "../_auth";

export async function GET(request: NextRequest) {
  // Peran (Hari 16): user dikembalikan berdasarkan token — token admin
  // mendapat user admin, token user biasa mendapat user biasa. Token yang
  // tidak dikenal tetap ditolak; nama dan bentuk respons disamakan dengan
  // /api/orbiz/me dan POST /api/orbiz/login.
  const user = getSessionUserFromRequest(request);
  if (!user) {
    return NextResponse.json(
      { message: "Token otorisasi tidak valid." },
      { status: 401 },
    );
  }

  return NextResponse.json({ user });
}
