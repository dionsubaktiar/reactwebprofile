import { describe, expect, it } from "vitest";
import { getMockCsrfToken } from "@/app/api/_csrf";

/**
 * Hari 21: token CSRF mock acak per masa hidup proses server — bukan
 * lagi nilai tetap `"mock-csrf-token"` yang bisa ditebak. Token yang
 * sama dipakai ulang selama server berjalan (dipakai cookie
 * `XSRF-TOKEN` + field `csrf_token` di route
 * `/api/sanctum/csrf-cookie`).
 */
describe("token CSRF mock (Hari 21)", () => {
  it("token acak, stabil selama proses berjalan, dan bukan nilai lama", () => {
    const first = getMockCsrfToken();
    const second = getMockCsrfToken();
    expect(first).toBe(second);
    expect(first).not.toBe("mock-csrf-token");
    expect(first).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });
});
