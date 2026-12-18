# reactwebprofile — Web Profile & Portfolio Dion Subaktiar

Portfolio dan sandbox berbasis **Next.js 16**, **React 19**, **TypeScript**,
dan **Tailwind CSS**. Repositori ini berisi halaman profil (hero, skills,
experience, projects, clients) plus beberapa sandbox interaktif — yang
paling aktif dikembangkan adalah **sandbox invoicing** di
`/invoicing-service` (customers, units, parts, packages, invoice,
laporan, riwayat aktivitas) dan **pengajuan kredit** di
`/pengajuan-kredit` (konsumen, kendaraan, pinjaman).

> Status: repo ini sedang dirapikan bertahap lewat roadmap 30 hari
> (lihat `docs/SPRINT_SUMMARY.md`). Klaim mutu di repo ini dibuktikan
> lewat CI (typecheck → lint → build → test), bukan lewat dokumen
> sertifikat — file `test/qa_report.md` dan `docs/QC_CERTIFICATE.md`
> yang klaimnya tidak bisa dibuktikan sudah dihapus pada Hari 7.

## Sandbox & rute utama

| Rute                                                                                | Isi                                                                                 |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `/`                                                                                 | Landing page portfolio + MiniPlayground                                             |
| `/invoicing-service`                                                                | Sandbox invoicing: customers, units, parts, packages, invoice (alur status + cetak) |
| `/pengajuan-kredit`                                                                 | Pengajuan kredit kendaraan (konsumen, kendaraan, pinjaman)                          |
| `/simulasi-cicilan`                                                                 | Simulasi angsuran & tenor pembiayaan                                                |
| `/auth-crud`                                                                        | Login/register + CRUD user (mode mock)                                              |
| `/test-orbiz`                                                                       | Sandbox auth Orbiz (mode mock)                                                      |
| `/bmi`, `/pokeapi`, `/posts`, `/tech-radar`, `/users`, `/resume`, `/nusantaratrans` | Sandbox & halaman pendukung lainnya                                                 |

## Menjalankan secara lokal

Prasyarat: Node.js **22.x** (sesuai `engines` di `package.json` dan `.nvmrc`;
Node 20 membuat `npm test` crash di undici 8/vitest 5) dan npm.

```bash
git clone https://github.com/dionsubaktiar/reactwebprofile.git
cd reactwebprofile
npm install --legacy-peer-deps   # .npmrc sudah mengatur legacy-peer-deps=true
npm run dev                      # http://localhost:3000
```

Build produksi:

```bash
npm run build
npm run start
```

## Dua mode API: mock dan Laravel

Secara default aplikasi memakai **mock API** (`app/api/*`, route handler
Next.js dengan store in-memory):

- Data customers/units/parts/packages/invoice tersimpan di memori server
  (`app/api/_store.ts`) dan **hilang saat server restart**.
- Login mock (`POST /api/orbiz/login`) hanya menerima dua akun demo yang
  juga ditampilkan di halaman login: `admin@orbiz.com` / `admin123`
  (peran admin, bisa create/edit/delete) dan `user@orbiz.com` / `user123`
  (peran user, hanya lihat + ubah status invoice). Ini **bukan keamanan
  sungguhan** — token mock dikenali dari nilainya, tanpa expiry.

Untuk memakai backend Laravel, salin `.env.example` ke `.env` dan atur:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api
NEXT_PUBLIC_SANCTUM_URL=http://localhost:8000
```

Catatan Hari 30 (17 Des 2026): target backend berikutnya bukan lagi
Laravel, melainkan **Go di Vercel tanpa hosting baru** (keputusan Dion
16 Des 2026; scope pertama inti invoicing + auth, database eksternal
sebagai prasyarat). Mode Laravel di atas dipertahankan sebagai riwayat
kontrak sampai siklus Go menulis ulang bagian ini — lihat
`docs/ARCHITECTURE.md` dan backlog di `docs/SPRINT_SUMMARY.md` Hari 30.

Kontrak respons mock adalah `{ message, data: Paginated<T> }` untuk list,
`{ message, data: T }` untuk single, `404` bila id tidak ada, dan `400`
bila validasi gagal.

## Perintah verifikasi

```bash
npm run build       # build produksi (Next.js)
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint 9 (flat config, eslint.config.mjs)
npm test            # Vitest (unit test)
npm run test:e2e    # smoke E2E fetch-based (butuh server berjalan, lihat bawah)
npm run format      # Prettier (double quotes, semicolon, 2 spasi)
```

Smoke test E2E (Hari 26) membuktikan alur bahagia invoicing melawan
server produksi yang benar-benar berjalan — login salah ditolak,
dashboard + list parts terbuka, buat part, buat invoice, ubah status
menjadi Lunas, lalu data uji dibersihkan. Skripnya berbasis `fetch`
bawaan Node (`scripts/e2e-smoke.mjs`), tanpa dependensi tambahan, dan
menunggu server siap sendiri:

```bash
npm run build && npm start   # terminal 1
npm run test:e2e             # terminal 2 (BASE_URL bisa diganti)
```

Keempat perintah verifikasi pertama dijalankan sebelum PR di-merge;
smoke E2E dijalankan melawan build produksi (wiring ke CI menyusul —
file workflow tidak bisa diubah lewat integrasi GitHub, lihat
`docs/SPRINT_SUMMARY.md` Hari 26).

## Struktur folder

```text
app/
  api/                  # Mock API (route handler Next.js): customer, part,
                        # unit, invoice, packages, orbiz, ...
  api/_store.ts         # Satu store in-memory per resource + paginate()
  api/_validate.ts      # Validasi minimal POST/PUT (400 bila tidak valid)
  invoicing-service/    # Sandbox invoicing (dashboard + customers/units/
                        # parts/packages/invoice) + komponen bersama
                        # di _components/
  pengajuan-kredit/     # Sandbox pengajuan kredit
  auth-crud/            # Login/register + CRUD user
  test-orbiz/           # Sandbox auth Orbiz
  components/           # Komponen bersama (navbar, MiniPlayground, ...)
  context/              # AuthContext (token di localStorage, mode mock)
  lib/
    api.ts              # apiClient (axios) — satu-satunya tempat base URL
    types.ts            # SATU-SATUNYA definisi Customer/Unit/Part/Invoice/
                        # Pinjaman/Kendaraan/Konsumen
    format.ts           # formatIDR, formatDateId, formatKm
    invoice-status.ts   # Alur status invoice/SPK (satu-satunya definisi)
    *-form.ts           # Validator form murni yang bisa diuji (part,
                        # customer, unit, pengajuan)
    laporan.ts, csv.ts  # Laporan per periode + export CSV
    api-response.ts     # Parsing respons list { message, data: Paginated }
    roles.ts, route-guard.ts  # Peran admin/user + aturan guard rute
proxy.ts                # Route guard server (cookie cermin access_token)
scripts/
  e2e-smoke.mjs         # Smoke E2E fetch-based (npm run test:e2e)
docs/
  ARCHITECTURE.md       # Alur data, kontrak API & dua mode, keputusan
  openapi.yaml          # Kontrak respons lengkap (patokan backend Go)
  SPRINT_SUMMARY.md     # Catatan jujur per hari roadmap 30 hari
```

Aturan yang dijaga repo ini (lihat `docs/SPRINT_SUMMARY.md`):

- Satu definisi tipe di `app/lib/types.ts` — jangan mendefinisikan ulang
  `Customer`/`Unit`/`Part`/`Invoice` di halaman.
- Semua pemanggilan HTTP lewat `apiClient` (`app/lib/api.ts`) — tidak ada
  URL backend hardcode di luar file itu.
- Tidak ada pola "redirect seolah berhasil": request gagal harus
  menampilkan error yang terlihat, bukan redirect.
- Mengubah kontrak respons/bentuk data/perilaku login berarti memperbarui
  `docs/openapi.yaml` + `docs/ARCHITECTURE.md` di PR yang sama.

## Kontribusi

Perubahan masuk lewat satu PR kecil per hari (roadmap 30 hari, satu topik
per PR, build tetap hijau). Jangan merge PR sendiri tanpa persetujuan
pemilik repo. Setiap PR mencantumkan hasil verifikasi
(build/typecheck/lint/test) dan catatan jujur tentang apa yang belum
diuji.

## Lisensi

Seluruh hak cipta dilindungi © 2026 Dion Subaktiar.
