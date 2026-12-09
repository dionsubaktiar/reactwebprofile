import { describe, expect, it } from "vitest";
import {
  AUTH_TOKEN_KEY,
  guardDecision,
  isProtectedPath,
  isPublicAuthPath,
  isWriteRoute,
  loginPathFor,
  ORBIZ_LOGIN_PATH,
  ORBIZ_TOKEN_KEY,
  parentListPath,
  requiredTokenCookies,
} from "@/app/lib/route-guard";
import { clearCookieValue, setCookieValue } from "@/app/lib/api";

/**
 * Hari 15: guard middleware harus menolak URL privat tanpa token dan
 * meloloskan rute publik. Logika keputusannya murni (route-guard.ts)
 * supaya bisa diuji tanpa server Next.
 */
describe("route-guard: rute yang dilindungi", () => {
  it("invoicing, auth-crud, dan admin test-orbiz dilindungi", () => {
    for (const path of [
      "/invoicing-service",
      "/invoicing-service/parts",
      "/invoicing-service/customers/view?id=1",
      "/auth-crud",
      "/auth-crud/create",
      "/test-orbiz/admin",
    ]) {
      expect(isProtectedPath(path)).toBe(true);
    }
  });

  it("rute publik tidak dilindungi", () => {
    for (const path of [
      "/",
      "/pengajuan-kredit",
      "/test-orbiz",
      "/test-orbiz/login",
      "/api/invoice",
    ]) {
      expect(isProtectedPath(path)).toBe(false);
    }
  });

  it("login, register, dan callback auth-crud adalah rute publik", () => {
    for (const path of [
      "/auth-crud/login",
      "/auth-crud/register",
      "/auth-crud/callback",
      "/auth-crud/callback/google",
    ]) {
      expect(isPublicAuthPath(path)).toBe(true);
    }
    expect(isPublicAuthPath("/auth-crud/create")).toBe(false);
  });
});

describe("route-guard: keputusan guard (guardDecision)", () => {
  it("tanpa token, rute privat diarahkan ke login", () => {
    expect(guardDecision("/invoicing-service", {})).toBe("/auth-crud/login");
    expect(guardDecision("/invoicing-service/parts", {})).toBe(
      "/auth-crud/login",
    );
    expect(guardDecision("/auth-crud", {})).toBe("/auth-crud/login");
    expect(guardDecision("/auth-crud/create", {})).toBe("/auth-crud/login");
  });

  it("dengan cookie access_token, rute privat diloloskan", () => {
    const cookies = { [AUTH_TOKEN_KEY]: "mock-token-orbiz-12345" };
    expect(guardDecision("/invoicing-service", cookies)).toBeNull();
    expect(guardDecision("/auth-crud/create", cookies)).toBeNull();
  });

  it("cookie kosong atau spasi saja dianggap tidak ada token", () => {
    expect(guardDecision("/invoicing-service", { [AUTH_TOKEN_KEY]: "" })).toBe(
      "/auth-crud/login",
    );
    expect(
      guardDecision("/invoicing-service", { [AUTH_TOKEN_KEY]: "   " }),
    ).toBe("/auth-crud/login");
  });

  it("rute publik lolos tanpa token", () => {
    expect(guardDecision("/auth-crud/login", {})).toBeNull();
    expect(guardDecision("/auth-crud/register", {})).toBeNull();
    expect(guardDecision("/auth-crud/callback", {})).toBeNull();
  });

  it("rute di luar guard lolos tanpa token", () => {
    expect(guardDecision("/", {})).toBeNull();
    expect(guardDecision("/pengajuan-kredit", {})).toBeNull();
  });

  it("admin test-orbiz butuh tokenOrbiz dan diarahkan ke login Orbiz", () => {
    expect(guardDecision("/test-orbiz/admin", {})).toBe(ORBIZ_LOGIN_PATH);
    expect(loginPathFor("/test-orbiz/admin")).toBe(ORBIZ_LOGIN_PATH);
    expect(requiredTokenCookies("/test-orbiz/admin")).toEqual([
      ORBIZ_TOKEN_KEY,
    ]);
    // access_token saja tidak cukup untuk admin Orbiz.
    expect(
      guardDecision("/test-orbiz/admin", { [AUTH_TOKEN_KEY]: "token" }),
    ).toBe(ORBIZ_LOGIN_PATH);
    expect(
      guardDecision("/test-orbiz/admin", { [ORBIZ_TOKEN_KEY]: "token" }),
    ).toBeNull();
  });

  it("rute invoicing memakai access_token, bukan tokenOrbiz", () => {
    expect(requiredTokenCookies("/invoicing-service")).toEqual([
      AUTH_TOKEN_KEY,
    ]);
    expect(
      guardDecision("/invoicing-service", { [ORBIZ_TOKEN_KEY]: "token" }),
    ).toBe("/auth-crud/login");
  });
});

describe("api: cookie cermin token", () => {
  it("setCookieValue menulis dan clearCookieValue menghapus cookie", () => {
    setCookieValue(AUTH_TOKEN_KEY, "mock-token-orbiz-12345");
    expect(document.cookie).toContain(
      `${AUTH_TOKEN_KEY}=mock-token-orbiz-12345`,
    );
    clearCookieValue(AUTH_TOKEN_KEY);
    expect(document.cookie).not.toContain(AUTH_TOKEN_KEY);
  });

  it("nilai cookie di-encode supaya spasi/karakter khusus aman", () => {
    setCookieValue("x-test-cookie", "a b/c");
    expect(document.cookie).toContain("x-test-cookie=a%20b%2Fc");
    clearCookieValue("x-test-cookie");
    expect(document.cookie).not.toContain("x-test-cookie");
  });
});

describe("route-guard: rute tulis hanya admin (Hari 16)", () => {
  it("segmen create/edit di posisi mana pun dikenali sebagai rute tulis", () => {
    for (const path of [
      "/invoicing-service/parts/create",
      "/invoicing-service/parts/edit",
      "/invoicing-service/invoice/create",
      "/auth-crud/create",
      "/auth-crud/edit",
    ]) {
      expect(isWriteRoute(path)).toBe(true);
    }
  });

  it("halaman list/view/laporan bukan rute tulis", () => {
    for (const path of [
      "/invoicing-service",
      "/invoicing-service/parts",
      "/invoicing-service/parts/view",
      "/invoicing-service/laporan",
      "/auth-crud",
    ]) {
      expect(isWriteRoute(path)).toBe(false);
    }
  });

  it("parentListPath mengembalikan list induk halaman tulis", () => {
    expect(parentListPath("/invoicing-service/parts/create")).toBe(
      "/invoicing-service/parts",
    );
    expect(parentListPath("/invoicing-service/invoice/edit")).toBe(
      "/invoicing-service/invoice",
    );
    expect(parentListPath("/auth-crud/create")).toBe("/auth-crud");
  });
});
