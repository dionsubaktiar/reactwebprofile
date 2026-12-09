import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import {
  denyUnlessInvoiceWrite,
  denyUnlessManage,
  getRoleFromRequest,
  getSessionUserFromRequest,
} from "../_auth";
import { ADMIN_MOCK_TOKEN, USER_MOCK_TOKEN } from "@/app/lib/roles";

/**
 * Hari 16: penegakan peran di route API mock (app/api/_auth.ts).
 * Menguji pemetaan token → peran/user dan respons 401/403-nya tanpa
 * menjalankan server Next.
 */
function requestWithToken(token: string | null): NextRequest {
  const headers = new Headers();
  if (token !== null) {
    headers.set("authorization", `Bearer ${token}`);
  }
  return new NextRequest("http://localhost/api/part", { headers });
}

describe("role-guard: peran dari request", () => {
  it("token admin dan token user dikenali dari header Bearer", () => {
    expect(getRoleFromRequest(requestWithToken(ADMIN_MOCK_TOKEN))).toBe(
      "admin",
    );
    expect(getRoleFromRequest(requestWithToken(USER_MOCK_TOKEN))).toBe("user");
  });

  it("tanpa token atau token tidak dikenal perannya null", () => {
    expect(getRoleFromRequest(requestWithToken(null))).toBeNull();
    expect(getRoleFromRequest(requestWithToken("token-asal"))).toBeNull();
  });

  it("user sesi dari token: nama dan peran sama untuk /api/me dan /api/orbiz/me", () => {
    const admin = getSessionUserFromRequest(requestWithToken(ADMIN_MOCK_TOKEN));
    expect(admin).toMatchObject({
      name: "Admin Orbiz",
      email: "admin@orbiz.com",
      role: "admin",
    });
    const user = getSessionUserFromRequest(requestWithToken(USER_MOCK_TOKEN));
    expect(user).toMatchObject({
      name: "User Orbiz",
      email: "user@orbiz.com",
      role: "user",
    });
    expect(
      getSessionUserFromRequest(requestWithToken("token-asal")),
    ).toBeNull();
  });
});

describe("role-guard: denyUnlessManage", () => {
  it("admin lolos (null)", () => {
    expect(denyUnlessManage(requestWithToken(ADMIN_MOCK_TOKEN))).toBeNull();
  });

  it("user biasa ditolak dengan 403", async () => {
    const denied = denyUnlessManage(requestWithToken(USER_MOCK_TOKEN));
    expect(denied?.status).toBe(403);
    expect(await denied?.json()).toMatchObject({
      message: expect.stringContaining("tidak dapat"),
    });
  });

  it("tanpa token ditolak dengan 401", async () => {
    const denied = denyUnlessManage(requestWithToken(null));
    expect(denied?.status).toBe(401);
  });
});

describe("role-guard: denyUnlessInvoiceWrite", () => {
  it("update status saja lolos untuk user biasa", () => {
    expect(
      denyUnlessInvoiceWrite(requestWithToken(USER_MOCK_TOKEN), {
        status_invoice: "Lunas",
      }),
    ).toBeNull();
  });

  it("edit field lain ditolak 403 untuk user biasa", () => {
    const denied = denyUnlessInvoiceWrite(requestWithToken(USER_MOCK_TOKEN), {
      status_invoice: "Lunas",
      harga: 1000,
    });
    expect(denied?.status).toBe(403);
  });

  it("edit field lain lolos untuk admin", () => {
    expect(
      denyUnlessInvoiceWrite(requestWithToken(ADMIN_MOCK_TOKEN), {
        harga: 1000,
      }),
    ).toBeNull();
  });
});
