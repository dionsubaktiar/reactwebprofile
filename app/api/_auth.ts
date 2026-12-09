import { NextRequest, NextResponse } from "next/server";
import {
  canManage,
  isStatusOnlyInvoiceUpdate,
  resolveRoleFromToken,
  type UserRole,
} from "@/app/lib/roles";

/**
 * Penegakan peran di route API mock (Hari 16).
 *
 * Aturan: tulis (POST/PUT/DELETE) di resource invoicing dan auth-crud
 * hanya untuk admin. Pengecualian: PUT /api/invoice yang hanya mengubah
 * status (status_invoice/status_spk) diizinkan untuk `user` — sesuai
 * aturan "user hanya bisa lihat dan mengubah status invoice".
 *
 * GET tetap terbuka (user boleh lihat). Token yang tidak ada/tidak dikenal
 * → 401; token user yang sah tapi tidak berhak → 403. Mode mock: token
 * dikenali dari nilainya (lihat `resolveRoleFromToken`); ini bukan
 * validasi token sungguhan — penyelarasan auth penuh dijadwalkan Hari 21.
 */

export function getRoleFromRequest(request: NextRequest): UserRole | null {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  return resolveRoleFromToken(token || null);
}

/**
 * User demo yang cocok dengan token (Hari 16) — dipakai `/api/me` dan
 * `/api/orbiz/me` supaya keduanya mengembalikan user yang SAMA untuk token
 * yang sama: nama dan `role` tidak lagi berbeda antar endpoint (sebelumnya
 * "Admin Orbiz" vs "Admin User"). Bentuknya sama dengan yang dikembalikan
 * `POST /api/orbiz/login`. Token yang tidak dikenal → `null` (401).
 */
export interface DemoSessionUser {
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
}

const DEMO_SESSION_USERS: Record<UserRole, DemoSessionUser> = {
  admin: {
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
  },
  user: {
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
  },
};

export function getSessionUserFromRequest(
  request: NextRequest,
): DemoSessionUser | null {
  const role = getRoleFromRequest(request);
  return role === null ? null : DEMO_SESSION_USERS[role];
}

function unauthorizedResponse(): NextResponse {
  return NextResponse.json(
    { message: "Login diperlukan untuk aksi ini." },
    { status: 401 },
  );
}

function forbiddenResponse(): NextResponse {
  return NextResponse.json(
    { message: "Peran pengguna tidak dapat melakukan aksi ini." },
    { status: 403 },
  );
}

/**
 * Mengembalikan respons 401/403 bila request tidak boleh menulis, atau
 * `null` bila boleh (peran admin). Dipakai di awal handler POST/PUT/DELETE.
 */
export function denyUnlessManage(request: NextRequest): NextResponse | null {
  const role = getRoleFromRequest(request);
  if (role === null) {
    return unauthorizedResponse();
  }
  if (!canManage(role)) {
    return forbiddenResponse();
  }
  return null;
}

/**
 * Aturan tulis khusus PUT /api/invoice: update yang hanya berisi status
 * diizinkan untuk peran apa pun yang login; edit field lain hanya admin.
 * Dipanggil setelah body dibaca (body dibutuhkan untuk menentukannya).
 */
export function denyUnlessInvoiceWrite(
  request: NextRequest,
  body: unknown,
): NextResponse | null {
  const role = getRoleFromRequest(request);
  if (role === null) {
    return unauthorizedResponse();
  }
  if (isStatusOnlyInvoiceUpdate(body)) {
    return null;
  }
  if (!canManage(role)) {
    return forbiddenResponse();
  }
  return null;
}
