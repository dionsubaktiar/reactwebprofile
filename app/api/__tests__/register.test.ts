import { describe, expect, it } from "vitest";
import { registerAccount } from "@/app/api/_register";

/**
 * Hari 21: `POST /api/register` menolak field kosong (400) dan email
 * duplikat (409), dan menyimpan akun supaya pendaftaran kedua dengan
 * email yang sama ditolak. Email dibandingkan setelah normalisasi
 * (trim + huruf kecil). Akun demo sudah terdaftar sejak awal.
 *
 * Catatan: tiap test memakai email uniknya sendiri — store in-memory
 * modul ini dipakai bersama selama satu file test berjalan.
 */
describe("registerAccount (Hari 21)", () => {
  it("menolak field kosong dengan 400", () => {
    expect(
      registerAccount({ name: "", email: "a@b.co", password: "x" }),
    ).toEqual({
      ok: false,
      status: 400,
      message: "Nama, email, dan kata sandi wajib diisi.",
    });
    expect(registerAccount({ name: "A", email: "   ", password: "x" })).toEqual(
      {
        ok: false,
        status: 400,
        message: "Nama, email, dan kata sandi wajib diisi.",
      },
    );
    expect(
      registerAccount({ name: "A", email: "a@b.co", password: "" }),
    ).toEqual({
      ok: false,
      status: 400,
      message: "Nama, email, dan kata sandi wajib diisi.",
    });
  });

  it("menolak email akun demo yang sudah terdaftar dengan 409", () => {
    expect(
      registerAccount({
        name: "X",
        email: "admin@orbiz.com",
        password: "x",
      }),
    ).toEqual({ ok: false, status: 409, message: "Email sudah terdaftar." });
    expect(
      registerAccount({
        name: "X",
        email: "user@orbiz.com",
        password: "x",
      }),
    ).toEqual({ ok: false, status: 409, message: "Email sudah terdaftar." });
  });

  it("duplikat tidak lolos lewat huruf besar/kecil atau spasi", () => {
    expect(
      registerAccount({
        name: "X",
        email: "  ADMIN@Orbiz.COM ",
        password: "x",
      }),
    ).toEqual({ ok: false, status: 409, message: "Email sudah terdaftar." });
  });

  it("mendaftarkan email baru, lalu menolak pendaftaran kedua dengan email yang sama", () => {
    const first = registerAccount({
      name: "Penulis Baru",
      email: "hari21-baru@example.com",
      password: "rahasia",
    });
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.user.name).toBe("Penulis Baru");
      expect(first.user.email).toBe("hari21-baru@example.com");
      // Id dari counter (akun demo memakai 1 dan 2), bukan Date.now().
      expect(first.user.id).toBeGreaterThan(2);
    }

    expect(
      registerAccount({
        name: "Penulis Baru",
        email: "hari21-baru@example.com",
        password: "lain",
      }),
    ).toEqual({ ok: false, status: 409, message: "Email sudah terdaftar." });
  });
});
