import { describe, expect, it } from "vitest";
import {
  ADMIN_MOCK_TOKEN,
  canChangeInvoiceStatus,
  canManage,
  DEMO_ADMIN_EMAIL,
  isAdminRole,
  isStatusOnlyInvoiceUpdate,
  normalizeRole,
  resolveRoleFromToken,
  USER_MOCK_TOKEN,
} from "@/app/lib/roles";

/**
 * Hari 16: peran pengguna sederhana. Aturan intinya: admin bisa
 * create/edit/delete, user biasa hanya bisa lihat dan mengubah status
 * invoice. Logika perannya murni (roles.ts) supaya bisa diuji tanpa
 * server Next; penegakan HTTP-nya diuji di app/api/__tests__/role-guard.
 */
describe("roles: normalizeRole", () => {
  it("memakai field role yang valid apa adanya", () => {
    expect(normalizeRole({ role: "admin", email: "siapa@saja.id" })).toBe(
      "admin",
    );
    expect(normalizeRole({ role: "user", email: DEMO_ADMIN_EMAIL })).toBe(
      "user",
    );
  });

  it("sesi lama tanpa role: admin hanya untuk email demo admin", () => {
    expect(normalizeRole({ email: DEMO_ADMIN_EMAIL })).toBe("admin");
    expect(normalizeRole({ email: "user@orbiz.com" })).toBe("user");
    expect(normalizeRole({})).toBe("user");
  });

  it("nilai role yang tidak dikenal jatuh ke turunan email", () => {
    expect(normalizeRole({ role: "superadmin", email: "x@y.id" })).toBe("user");
  });
});

describe("roles: aturan akses", () => {
  it("hanya admin yang boleh create/edit/delete", () => {
    expect(canManage("admin")).toBe(true);
    expect(canManage("user")).toBe(false);
    expect(canManage(null)).toBe(false);
    expect(canManage(undefined)).toBe(false);
    expect(isAdminRole("admin")).toBe(true);
    expect(isAdminRole("user")).toBe(false);
  });

  it("admin dan user boleh mengubah status invoice", () => {
    expect(canChangeInvoiceStatus("admin")).toBe(true);
    expect(canChangeInvoiceStatus("user")).toBe(true);
    expect(canChangeInvoiceStatus(null)).toBe(false);
  });
});

describe("roles: resolveRoleFromToken", () => {
  it("token admin dan token user dikenali", () => {
    expect(resolveRoleFromToken(ADMIN_MOCK_TOKEN)).toBe("admin");
    expect(resolveRoleFromToken(USER_MOCK_TOKEN)).toBe("user");
  });

  it("token kosong atau tidak dikenal mengembalikan null", () => {
    expect(resolveRoleFromToken(null)).toBeNull();
    expect(resolveRoleFromToken(undefined)).toBeNull();
    expect(resolveRoleFromToken("")).toBeNull();
    expect(resolveRoleFromToken("token-asal")).toBeNull();
  });
});

describe("roles: isStatusOnlyInvoiceUpdate", () => {
  it("hanya status invoice dan/atau SPK yang dianggap update status", () => {
    expect(isStatusOnlyInvoiceUpdate({ status_invoice: "Lunas" })).toBe(true);
    expect(isStatusOnlyInvoiceUpdate({ status_spk: "Selesai" })).toBe(true);
    expect(
      isStatusOnlyInvoiceUpdate({
        status_invoice: "Lunas",
        status_spk: "Selesai",
      }),
    ).toBe(true);
  });

  it("field lain membuat update bukan update status saja", () => {
    expect(
      isStatusOnlyInvoiceUpdate({ status_invoice: "Lunas", harga: 1000 }),
    ).toBe(false);
    expect(isStatusOnlyInvoiceUpdate({ kilometer: 100 })).toBe(false);
  });

  it("body kosong atau bukan objek bukan update status", () => {
    expect(isStatusOnlyInvoiceUpdate({})).toBe(false);
    expect(isStatusOnlyInvoiceUpdate(null)).toBe(false);
    expect(isStatusOnlyInvoiceUpdate("Lunas")).toBe(false);
    expect(isStatusOnlyInvoiceUpdate(["status_invoice"])).toBe(false);
  });
});
