import { NextRequest, NextResponse } from "next/server";

// Akun demo mock — HANYA untuk mode mock (tanpa backend Laravel).
// Bukan keamanan sungguhan: kredensial ini sengaja terdokumentasi di halaman
// login supaya sandbox bisa dicoba. Perbaikan mock auth yang lebih konsisten
// (termasuk /api/me dan /api/orbiz/me) dijadwalkan di Hari 21 roadmap.
//
// Peran (Hari 16): admin bisa create/edit/delete, user biasa hanya bisa
// lihat dan mengubah status invoice. Login apa pun yang bukan akun admin
// otomatis mendapat peran `user` (lihat `normalizeRole`).
import {
  ADMIN_MOCK_TOKEN,
  USER_MOCK_TOKEN,
  type UserRole,
} from "@/app/lib/roles";

interface DemoAccount {
  id: number;
  name: string;
  email: string;
  email_verified_at: null;
  provider: null;
  provider_id: null;
  avatar: null;
  created_at: string;
  updated_at: string;
  role: UserRole;
  password: string;
  token: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 1,
    name: "Admin Orbiz",
    email: "admin@orbiz.com",
    email_verified_at: null,
    provider: null,
    provider_id: null,
    avatar: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    role: "admin",
    password: "admin123",
    token: ADMIN_MOCK_TOKEN,
  },
  {
    id: 2,
    name: "User Orbiz",
    email: "user@orbiz.com",
    email_verified_at: null,
    provider: null,
    provider_id: null,
    avatar: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    role: "user",
    password: "user123",
    token: USER_MOCK_TOKEN,
  },
];

export async function POST(request: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Body request tidak valid." },
      { status: 400 },
    );
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { message: "Email dan kata sandi wajib diisi." },
      { status: 400 },
    );
  }

  const account = DEMO_ACCOUNTS.find(
    (candidate) => candidate.email === email && candidate.password === password,
  );
  if (!account) {
    return NextResponse.json(
      { message: "Email atau kata sandi salah." },
      { status: 401 },
    );
  }

  // `password` dan `token` sengaja tidak ikut dalam objek user.
  const user = {
    id: account.id,
    name: account.name,
    email: account.email,
    email_verified_at: account.email_verified_at,
    provider: account.provider,
    provider_id: account.provider_id,
    avatar: account.avatar,
    created_at: account.created_at,
    updated_at: account.updated_at,
    role: account.role,
  };
  return NextResponse.json({
    message: "Login successful",
    access_token: account.token,
    user,
  });
}
