/**
 * Regresi P0 dari AUDIT.md (Hari 25) — diuji di level route handler,
 * bukan hanya helper store, supaya bug-nya tidak bisa kembali diam-diam:
 *
 * - PUT/DELETE mock API benar-benar mengubah store (dulu palsu).
 * - GET by-id yang tidak ada mengembalikan 404 (dulu fallback item [0]).
 * - POST tidak valid mengembalikan 400.
 * - Login menolak kredensial salah/kosong (dulu bypass).
 *
 * Test membuat customer-nya sendiri lalu menghapusnya, jadi store mock
 * kembali seperti semula.
 */
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as createCustomer } from "@/app/api/customer/route";
import {
  DELETE as deleteCustomer,
  GET as getCustomer,
  PUT as updateCustomer,
} from "@/app/api/customer/[id]/route";
import { POST as login } from "@/app/api/orbiz/login/route";
import { ADMIN_MOCK_TOKEN } from "@/app/lib/roles";

function adminRequest(url: string, method: string, body?: unknown) {
  return new NextRequest(url, {
    method,
    headers: {
      authorization: `Bearer ${ADMIN_MOCK_TOKEN}`,
      "content-type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function params(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("P0: kontrak mock API customer (Hari 2)", () => {
  it("create → GET → PUT benar-benar tersimpan → DELETE → GET 404", async () => {
    const created = await createCustomer(
      adminRequest("http://localhost/api/customer", "POST", {
        nama_perusahaan: "PT Uji Regresi P0",
        alamat: "Jl. Uji No. 1",
        pic: "Penguji",
        kontak: "0800000000",
      }),
    );
    expect(created.status).toBe(201);
    const createdBody = await created.json();
    const id = createdBody.data.id as number;
    expect(typeof id).toBe("number");

    const fetched = await getCustomer(
      adminRequest(`http://localhost/api/customer/${id}`, "GET"),
      params(String(id)),
    );
    expect(fetched.status).toBe(200);
    expect((await fetched.json()).data.nama_perusahaan).toBe(
      "PT Uji Regresi P0",
    );

    const updated = await updateCustomer(
      adminRequest(`http://localhost/api/customer/${id}`, "PUT", {
        nama_perusahaan: "PT Uji Regresi P0 (diubah)",
      }),
      params(String(id)),
    );
    expect(updated.status).toBe(200);

    // PUT palsu (bug P0 lama) akan gagal di sini: GET harus melihat nama baru.
    const refetched = await getCustomer(
      adminRequest(`http://localhost/api/customer/${id}`, "GET"),
      params(String(id)),
    );
    expect((await refetched.json()).data.nama_perusahaan).toBe(
      "PT Uji Regresi P0 (diubah)",
    );

    const deleted = await deleteCustomer(
      adminRequest(`http://localhost/api/customer/${id}`, "DELETE"),
      params(String(id)),
    );
    expect(deleted.status).toBe(200);

    // DELETE palsu / fallback item [0] (bug P0 lama) akan gagal di sini.
    const gone = await getCustomer(
      adminRequest(`http://localhost/api/customer/${id}`, "GET"),
      params(String(id)),
    );
    expect(gone.status).toBe(404);
  });

  it("GET/PUT/DELETE id yang tidak ada mengembalikan 404, bukan data lain", async () => {
    const missing = "999999";
    expect(
      (
        await getCustomer(
          adminRequest(`http://localhost/api/customer/${missing}`, "GET"),
          params(missing),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await updateCustomer(
          adminRequest(`http://localhost/api/customer/${missing}`, "PUT", {
            nama_perusahaan: "Tidak Ada",
          }),
          params(missing),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await deleteCustomer(
          adminRequest(`http://localhost/api/customer/${missing}`, "DELETE"),
          params(missing),
        )
      ).status,
    ).toBe(404);
  });

  it("POST tanpa nama_perusahaan ditolak 400", async () => {
    const res = await createCustomer(
      adminRequest("http://localhost/api/customer", "POST", {
        nama_perusahaan: "   ",
      }),
    );
    expect(res.status).toBe(400);
  });
});

describe("P0: login mock menolak kredensial salah (Hari 5)", () => {
  function loginRequest(body: unknown) {
    return new NextRequest("http://localhost/api/orbiz/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("kredensial salah ditolak 401, bukan redirect seolah berhasil", async () => {
    const res = await login(
      loginRequest({ email: "admin@orbiz.com", password: "salah-total" }),
    );
    expect(res.status).toBe(401);
    expect((await res.json()).access_token).toBeUndefined();
  });

  it("email/password kosong ditolak 400", async () => {
    expect(
      (await login(loginRequest({ email: "", password: "" }))).status,
    ).toBe(400);
    expect((await login(loginRequest({}))).status).toBe(400);
  });
});
