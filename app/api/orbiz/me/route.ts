import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromRequest } from "../../_auth";

export async function GET(request: NextRequest) {
  // Disamakan dengan /api/me (Hari 16): user dikembalikan berdasarkan
  // token, lengkap dengan `role`; nama tidak lagi berbeda ("Admin User"
  // vs "Admin Orbiz"). Tanpa Bearer yang dikenal → 401, sama seperti
  // /api/me — sebelumnya endpoint ini mengembalikan user tanpa cek token.
  const user = getSessionUserFromRequest(request);
  if (!user) {
    return NextResponse.json(
      { message: "Token otorisasi tidak valid." },
      { status: 401 },
    );
  }

  return NextResponse.json({ user });
}
