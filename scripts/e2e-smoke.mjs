#!/usr/bin/env node
/**
 * E2E smoke test (Hari 26) — alur bahagia invoicing ujung ke ujung
 * melawan server yang BENAR-BENAR berjalan (build produksi), bukan
 * route handler yang dipanggil langsung seperti unit test Vitest.
 *
 * Pilihan alat: skrip `fetch` bawaan Node, bukan Playwright. Alasannya
 * dicatat di PR Hari 26 / docs/SPRINT_SUMMARY.md: repo ini belum punya
 * dependensi browser automation, dan lima alur roadmap (dashboard →
 * list parts → buat part → buat invoice → ubah status, plus login
 * salah ditolak) semuanya bisa dibuktikan lewat HTTP + cookie guard
 * tanpa mengunduh browser ratusan MB di CI. Yang TIDAK dibuktikan
 * skrip ini: interaksi klik/ketik dan render visual di browser
 * sungguhan — itu tetap wilayah Playwright bila suatu hari dibutuhkan.
 *
 * Cara jalan:
 *   npm run build && npm start        # terminal 1 (port 3000)
 *   npm run test:e2e                  # terminal 2
 *
 * Variabel lingkungan:
 *   BASE_URL        asal server (default http://localhost:3000)
 *   E2E_EMAIL       akun demo admin (default admin@orbiz.com)
 *   E2E_PASSWORD    kata sandi demo (default admin123)
 *   E2E_WAIT_MS     batas menunggu server siap (default 60000)
 *
 * Kredensial default adalah akun demo MOCK yang memang terdokumentasi
 * di halaman login — bukan rahasia. Skrip ini hanya untuk mode mock;
 * jangan arahkan ke backend Laravel/produksi (ia membuat lalu
 * menghapus satu part + satu invoice uji).
 *
 * Skrip menunggu server siap sendiri (polling), jadi di CI cukup:
 *   npm start &
 *   npm run test:e2e
 * tanpa dependensi wait-on.
 */

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(
  /\/+$/,
  "",
);
const EMAIL = process.env.E2E_EMAIL ?? "admin@orbiz.com";
const PASSWORD = process.env.E2E_PASSWORD ?? "admin123";
const WAIT_MS = Number(process.env.E2E_WAIT_MS ?? 60_000);
const REQUEST_TIMEOUT_MS = 15_000;

let stepNumber = 0;

function pass(label) {
  stepNumber += 1;
  console.log(`  ✓ ${stepNumber}. ${label}`);
}

function assert(condition, label, detail) {
  if (!condition) {
    throw new Error(detail ? `${label} — ${detail}` : label);
  }
}

async function request(path, { method = "GET", token, cookie, body } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = `Bearer ${token}`;
  if (cookie) headers.cookie = cookie;
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Halaman HTML memang bukan JSON — pemanggil memeriksa `text`.
  }
  return { status: response.status, headers: response.headers, text, json };
}

function describe(result) {
  const snippet = result.text.replace(/\s+/g, " ").slice(0, 200);
  return `HTTP ${result.status}: ${snippet}`;
}

async function waitForServer() {
  const deadline = Date.now() + WAIT_MS;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      // Halaman login publik: respons HTTP apa pun berarti server hidup.
      await request("/auth-crud/login");
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error(
    `Server di ${BASE_URL} tidak siap dalam ${WAIT_MS} ms ` +
      `(jalankan "npm run build && npm start" dulu). ` +
      `Error terakhir: ${lastError?.message ?? "tidak diketahui"}`,
  );
}

async function main() {
  console.log(`E2E smoke melawan ${BASE_URL}`);
  await waitForServer();
  pass("server siap menerima request");

  // 1. Login dengan kredensial salah harus ditolak (401, tanpa token).
  const wrongLogin = await request("/api/orbiz/login", {
    method: "POST",
    body: { email: EMAIL, password: "salah-total-e2e" },
  });
  assert(
    wrongLogin.status === 401,
    "login kredensial salah ditolak",
    describe(wrongLogin),
  );
  assert(!wrongLogin.json?.access_token, "login gagal tidak menerbitkan token");
  pass("login kredensial salah ditolak (401, tanpa token)");

  // Login benar sebagai admin demo — token dipakai untuk tulis + cookie.
  const login = await request("/api/orbiz/login", {
    method: "POST",
    body: { email: EMAIL, password: PASSWORD },
  });
  assert(login.status === 200, "login admin demo berhasil", describe(login));
  const token = login.json?.access_token;
  assert(
    typeof token === "string" && token.length > 0,
    "login menerbitkan access_token",
  );
  assert(login.json?.user?.role === "admin", "akun demo berperan admin");
  pass("login admin demo berhasil dan menerbitkan token");

  const cookie = `access_token=${encodeURIComponent(token)}`;

  // 2. Dashboard invoicing: tanpa cookie diarahkan ke login (guard
  //    Hari 15), dengan cookie terbuka.
  const dashboardAnon = await request("/invoicing-service");
  assert(
    [307, 308].includes(dashboardAnon.status) &&
      (dashboardAnon.headers.get("location") ?? "").includes(
        "/auth-crud/login",
      ),
    "dashboard tanpa login diarahkan ke halaman login",
    describe(dashboardAnon),
  );
  const dashboard = await request("/invoicing-service", { cookie });
  assert(
    dashboard.status === 200 &&
      dashboard.text.toLowerCase().includes("invoicing"),
    "dashboard invoicing terbuka setelah login",
    describe(dashboard),
  );
  pass("dashboard invoicing: guard redirect tanpa login, 200 dengan login");

  // 3. List parts terbuka.
  const partsPage = await request("/invoicing-service/parts", { cookie });
  assert(
    partsPage.status === 200,
    "halaman list parts terbuka",
    describe(partsPage),
  );
  pass("halaman list parts terbuka (200)");

  const suffix = Date.now().toString(36);
  let partId = null;
  let invoiceId = null;
  let failure = null;

  try {
    // 4. Buat part baru, lalu baca kembali lewat API.
    const createdPart = await request("/api/part", {
      method: "POST",
      token,
      body: {
        part_number: `E2E-${suffix}`,
        nama_barang: `Part Uji E2E ${suffix}`,
        merk: "E2E",
        kendaraan: "All Trucks",
        harga: 100_000,
        jasa: 25_000,
      },
    });
    assert(
      createdPart.status === 201,
      "part baru tersimpan",
      describe(createdPart),
    );
    partId = createdPart.json?.data?.id;
    assert(Number.isFinite(partId), "part baru punya id");
    const fetchedPart = await request(`/api/part/${partId}`, { token });
    assert(
      fetchedPart.status === 200 &&
        fetchedPart.json?.data?.nama_barang === `Part Uji E2E ${suffix}`,
      "part baru bisa dibaca kembali",
      describe(fetchedPart),
    );
    pass(`part baru dibuat dan terbaca kembali (id ${partId})`);

    // Invoice butuh unit yang ada — ambil unit pertama dari seed mock.
    const units = await request("/api/unit?per_page=1", { token });
    const unitId = units.json?.data?.data?.[0]?.id;
    assert(
      units.status === 200 && Number.isFinite(unitId),
      "ada unit seed untuk invoice uji",
      describe(units),
    );

    // 5. Buat invoice baru memakai part yang baru dibuat.
    const createdInvoice = await request("/api/invoice", {
      method: "POST",
      token,
      body: {
        kilometer: 123_456,
        tanggal: new Date().toISOString().slice(0, 10),
        id_unit: unitId,
        id_part: [{ id_part: partId, qty: 2 }],
        status_invoice: "Pending",
        status_spk: "Pending",
      },
    });
    assert(
      createdInvoice.status === 201,
      "invoice baru tersimpan",
      describe(createdInvoice),
    );
    invoiceId = createdInvoice.json?.data?.id;
    assert(Number.isFinite(invoiceId), "invoice baru punya id");
    assert(
      createdInvoice.json?.data?.status_invoice === "Pending",
      "invoice baru berstatus Pending",
    );
    assert(
      createdInvoice.json?.data?.harga === 250_000,
      "total invoice = (harga + jasa) × qty part",
      `harga=${createdInvoice.json?.data?.harga}`,
    );
    pass(`invoice baru dibuat dari part uji (id ${invoiceId}, Pending)`);

    // 6. Ubah status invoice Pending → Lunas, lalu verifikasi terbaca.
    const updated = await request(`/api/invoice/${invoiceId}`, {
      method: "PUT",
      token,
      body: { status_invoice: "Lunas" },
    });
    assert(
      updated.status === 200 && updated.json?.data?.status_invoice === "Lunas",
      "status invoice berubah menjadi Lunas",
      describe(updated),
    );
    const fetchedInvoice = await request(`/api/invoice/${invoiceId}`, {
      token,
    });
    assert(
      fetchedInvoice.status === 200 &&
        fetchedInvoice.json?.data?.status_invoice === "Lunas",
      "status Lunas tersimpan dan terbaca kembali",
      describe(fetchedInvoice),
    );
    pass("status invoice diubah Pending → Lunas dan tersimpan");
  } catch (error) {
    failure = error;
  } finally {
    // Bersihkan data uji (invoice dulu, lalu part) supaya server lokal
    // yang dipakai berulang tidak menumpuk data E2E. Kegagalan cleanup
    // adalah kegagalan smoke juga — DELETE yang rusak harus ketahuan.
    const cleanupErrors = [];
    if (invoiceId !== null) {
      const deleted = await request(`/api/invoice/${invoiceId}`, {
        method: "DELETE",
        token,
      }).catch((error) => ({ status: 0, text: error.message }));
      if (deleted.status !== 200) {
        cleanupErrors.push(`hapus invoice ${invoiceId}: ${describe(deleted)}`);
      }
    }
    if (partId !== null) {
      const deleted = await request(`/api/part/${partId}`, {
        method: "DELETE",
        token,
      }).catch((error) => ({ status: 0, text: error.message }));
      if (deleted.status !== 200) {
        cleanupErrors.push(`hapus part ${partId}: ${describe(deleted)}`);
      }
    }
    if (cleanupErrors.length > 0 && failure === null) {
      failure = new Error(`cleanup gagal — ${cleanupErrors.join("; ")}`);
    } else if (cleanupErrors.length > 0) {
      console.error(`  ! cleanup juga gagal: ${cleanupErrors.join("; ")}`);
    } else if (invoiceId !== null || partId !== null) {
      pass("data uji dibersihkan (invoice + part dihapus)");
    }
  }

  if (failure !== null) {
    throw failure;
  }
  console.log(`E2E smoke LULUS — ${stepNumber} langkah.`);
}

main().catch((error) => {
  console.error(`E2E smoke GAGAL: ${error.message}`);
  process.exitCode = 1;
});
