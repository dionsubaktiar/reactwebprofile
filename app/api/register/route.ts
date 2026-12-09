import { NextRequest, NextResponse } from "next/server";
import { registerAccount } from "../_register";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Body request tidak valid." },
      { status: 400 },
    );
  }

  // Validasi + tolak duplikat di helper (Hari 21): field kosong → 400,
  // email sudah terdaftar → 409. Akun disimpan in-memory supaya
  // pendaftaran kedua dengan email yang sama ditolak.
  const input = (body ?? {}) as {
    name?: unknown;
    email?: unknown;
    password?: unknown;
  };
  const result = registerAccount(input);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }

  return NextResponse.json(
    {
      message: "Registration successful",
      user: result.user,
    },
    { status: 201 },
  );
}
