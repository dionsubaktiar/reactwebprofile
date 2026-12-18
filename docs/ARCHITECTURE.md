# Arsitektur reactwebprofile

> Dokumen ini ditulis Hari 17 roadmap 30 hari (4 Des 2026), ditulis
> ulang sampai tuntas Hari 28 (15 Des 2026), ditutup Hari 30
> (17 Des 2026). Target backend berikutnya adalah **Go di Vercel**
> (keputusan Dion 16 Des 2026, menggantikan Laravel — lihat "Target
> backend berikutnya"); bagian Laravel di bawah adalah riwayat
> kontrak, bukan target aktif. Bila ada konflik antara dokumen
> ini dan code, yang benar adalah code — dan dokumen ini yang harus
> diperbaiki di PR yang sama.

## Gambaran

`reactwebprofile` adalah portfolio pribadi (Next.js 16, App Router,
TypeScript, Tailwind) yang berisi beberapa sandbox, dua di antaranya
adalah aplikasi CRUD sungguhan:

- **Invoicing** (`app/invoicing-service/`, `app/api/customer|part|unit|invoice|packages|aktivitas`)
  — sandbox billing bengkel: customer, unit kendaraan, part, paket servis,
  invoice + status invoice/SPK, laporan, export CSV, riwayat aktivitas.
- **Pengajuan kredit** (`app/pengajuan-kredit/`, `app/api/pinjaman|kendaraan|konsumen`)
  — pengajuan pinjaman dengan kendaraan + konsumen.

Di samping itu ada halaman portfolio statis, `auth-crud` (artikel),
`test-orbiz` (sandbox Sanctum), dan sandbox-sandbox kecil lain
(`MiniPlayground`).

## Alur data

```
Halaman (client component, "use client")
  → apiClient (app/lib/api.ts, satu-satunya client HTTP)
    → MODE MOCK:  /api/*          (route Next.js di app/api/, in-memory)
    → MODE LARAVEL: http://localhost:8000/api  (NEXT_PUBLIC_API_BASE_URL)
```

- Satu-satunya client adalah `apiClient` (axios) di `app/lib/api.ts`.
  Aturan repo: **tidak ada URL backend hardcode di luar `app/lib/api.ts`**
  (ditegakkan Hari 18).
- `apiClient` menyuntikkan `Authorization: Bearer <token>` dari
  `localStorage` (key `access_token`) ke setiap request.
- List memakai pola fetch inline (Hari 1–2): timeout, `isMounted`,
  fallback; halaman memuat seluruh data lalu memfilter +
  memaginasi di client untuk list kecil (parts, units, packages).
  Catatan: hook `usePaginatedList` yang disebut roadmap tidak pernah
  dibuat — pola yang benar-benar dipakai adalah fetch inline ini.
- Tipe entitas tinggal di satu tempat: `app/lib/types.ts` (Hari 1, 14).
  Jangan mendefinisikan ulang `Customer`/`Unit`/`Part`/`Invoice`/
  `Pinjaman`/… di file halaman.

## Kontrak API & dua mode

Ini bagian terpenting dokumen ini. Ada **dua dunia** (AUDIT.md §4.1)
dan satu halaman harus benar di keduanya — atau, selama backend
Laravel belum ada, setidaknya tidak mengunci diri ke salah satunya.

### Mode mock (yang berjalan hari ini)

- Base URL: `/api` — route Next.js di `app/api/*`, store in-memory
  (`app/api/_store.ts`, `app/api/_creditStore.ts`).
- Data hilang saat server restart. Id baru dari counter yang naik
  (`nextId`), bukan `Date.now()`.
- Auth: login mock `POST /api/orbiz/login` (dua akun demo), token
  dikenali dari nilainya, peran `admin`/`user` (Hari 16). Token disimpan
  di `localStorage` + cermin cookie `access_token` untuk `proxy.ts`
  (Hari 15) — cookie cermin sengaja BUKAN httpOnly. Satu sesi untuk
  semua sandbox (Hari 21): login auth-crud dan login test-orbiz
  menulis key yang sama (`access_token` + `authUser`), jadi token dari
  salah satunya dikenali di mana-mana.
- Kontrak lengkapnya ada di `docs/openapi.yaml` (Hari 17) — patokan
  yang harus dipenuhi Laravel nanti.

### Mode Laravel (target, belum berjalan)

- Base URL: `NEXT_PUBLIC_API_BASE_URL` (`.env.example`:
  `http://localhost:8000/api`), CSRF via `NEXT_PUBLIC_SANCTUM_URL`
  (`http://localhost:8000`, `fetchCsrfCookie()` di `app/lib/api.ts`).
- Mengganti mode cukup lewat env — tidak ada URL hardcode di halaman.
  **Tetapi** mengganti env saja belum cukup: halaman saat ini ditulis
  melawan perilaku mock, termasuk perilaku mock yang TIDAK boleh ditiru
  Laravel (lihat "Perilaku mock yang jangan ditiru" di bawah).
- Migrasi penuh (database nyata, Sanctum httpOnly cookie, proxy
  `app/api/*` → Laravel) adalah proyek terpisah setelah Hari 30.

### Kontrak respons (ringkas — detail di `docs/openapi.yaml`)

| Bentuk                                                                                                                     | Dipakai oleh                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| List: `{ message, data: Paginated<T> }` — `current_page`, `last_page`, `prev_page_url`, `next_page_url`, `total`, `data[]` | Semua list invoicing (`/customer`, `/part`, `/unit`, `/invoice`, `/packages`, `/getcustomer`, `/getparts`, `/getunit`) |
| Single: `{ message, data: T }`                                                                                             | GET/POST/PUT per-id invoicing                                                                                          |
| Error: `{ message }` + 400 / 401 / 403 / 404                                                                               | Semua invoicing + auth                                                                                                 |
| **Amplop lama: `{ status: "success" \| "error", data: [...] }`, array polos tanpa paginasi**                               | `/pinjaman`, `/kendaraan`, `/konsumen` — DIVERGENSI yang terdokumentasi; target migrasi adalah amplop Hari 2           |
| `{ message, data: ActivityEntry[] }` (bukan paginasi, maks. 100 entri)                                                     | `/aktivitas`                                                                                                           |
| `{ user }`                                                                                                                 | `/me`, `/orbiz/me`                                                                                                     |
| `{ message, access_token, user }`                                                                                          | `POST /orbiz/login`                                                                                                    |

Aturan yang mengikat kedua mode:

1. **Satu halaman benar di kedua dunia bila** ia hanya memakai
   `apiClient`, membaca respons lewat bentuk di atas (bukan asumsi
   "data pasti array" atau "data pasti objek"), memakai tipe dari
   `app/lib/types.ts`, dan tidak mengandalkan perilaku mock di bawah.
2. **GET by-id yang tidak ada → 404**, bukan fallback ke item pertama
   (bug Hari 2 yang sudah diperbaiki — jangan sampai kembali).
3. **Validasi gagal → 400** dengan `message` yang menjelaskan fieldnya
   (mis. `"nama_perusahaan wajib diisi"`, `"kode_packages ... sudah
dipakai paket #N"`). Jangan kirim string status bebas:
   `status_invoice` hanya `Pending | Lunas`, `status_spk` hanya
   `Pending | Dalam Pengerjaan | Selesai`, dan transisi hanya mengikuti
   peta di `app/lib/invoice-status.ts` (`Pending → Lunas`,
   `Pending → Dalam Pengerjaan → Selesai`).
4. **Tulis butuh token.** Tanpa token → 401, peran `user` → 403,
   kecuali `PUT /api/invoice` yang hanya mengubah status (diizinkan
   untuk `user`). GET tetap terbuka di mock.
5. **PUT memvalidasi hasil gabungan** (data lama + body), supaya PUT
   tidak bisa mengosongkan field wajib.
6. **`page` di luar jangkauan → `data: []`**, bukan halaman terakhir.
   `per_page` default 10; `page` default 1.

### Target backend berikutnya: Go di Vercel (keputusan 16 Des 2026)

- Dion memilih **backend Go di project Vercel yang sama, tanpa hosting
  baru**, menggantikan rencana migrasi Laravel (PHP bukan runtime
  native Vercel). Runtime Go Vercel masih beta — spike routing `/api/*`
  adalah langkah pertama siklus berikutnya.
- Scope siklus pertama: **inti invoicing + auth saja**
  (customer/unit/part/invoice/packages/aktivitas + login/me/register/
  users). Pengajuan-kredit dan endpoint demo (article/books/
  bcaregister) menyusul/ditinggal.
- **Prasyarat: database eksternal** (mis. Neon Postgres) — fungsi Go
  stateless, store in-memory mock tidak bisa dibawa.
- Kontrak `docs/openapi.yaml` dipakai ulang sebagai patokan respons;
  konsep Sanctum/CSRF Laravel tidak dibawa mentah ke Go. Penulisan
  ulang penuh dokumen ini ke bingkai Go ikut siklus tersebut; backlog
  rinci ada di `docs/SPRINT_SUMMARY.md` Hari 30.

### Perilaku mock yang JANGAN ditiru backend berikutnya

Perilaku ini ada di mock karena keterbatasan sandbox — mendokumentasikannya
di sini supaya migrasi tidak menyalin bug sebagai "fitur":

- `POST /api/invoice` tanpa `id_unit` mengisi `units` dengan unit
  PERTAMA di store; `harga` kosong diisi total part, lalu `1500000`.
  Laravel harus menolak / meminta field yang wajib, bukan menebak.
- `DELETE /api/packages` tidak menolak bila paket masih dipakai invoice
  (invoice menyimpan salinan objek paketnya). Laravel harus memutuskan
  secara eksplisit: tolak, atau hapus dan biarkan salinan invoice.
- `POST /api/pinjaman|kendaraan|konsumen` tidak memeriksa token sama
  sekali (celah mock; Hari 21 hanya menyelaraskan sesi auth-crud dan
  test-orbiz, bukan menutup celah ini — target Laravel: wajib Bearer
  - peran).
- `GET /api/packages` dan `/getcustomer|getparts|getunit` mengembalikan
  SEMUA item dalam satu halaman (sengaja — katalog kecil, dipakai
  dropdown). Laravel boleh memakai paginasi server yang benar, asal
  halaman tetap membaca bentuk `Paginated<T>`.
- `harga_kendaraan`, `down_payment`, `angsuran`, `asuransi` disimpan
  sebagai STRING angka di mock pengajuan-kredit. Kontrak Laravel
  sebaiknya memakai number — bila diubah, halaman pengajuan-kredit
  (`Number(...)` saat menghitung) harus ikut disesuaikan.
- `status` unit disimpan boolean di form, pernah number (0/1) di view
  lama. Kontrak Laravel: satu jenis saja (boolean).
- Token mock dikenali dari nilainya; tidak ada expiry, tidak ada
  refresh. Laravel/Sanctum memakai token sungguhan + httpOnly cookie —
  `proxy.ts` dan `authContext` harus ikut berubah saat itu (di luar
  30 hari).
- `GET /api/sanctum/csrf-cookie` mengembalikan token CSRF acak per masa
  hidup proses server (Hari 21), tetapi token itu tidak pernah
  divalidasi route mana pun dan tidak terikat ke sesi pengguna — jadi
  tetap mock, bukan keamanan sungguhan. Laravel/Sanctum memakai token
  CSRF yang divalidasi server.

### Syarat halaman baru (checklist)

- [ ] Memakai `apiClient`, bukan `axios`/`fetch` langsung.
- [ ] Membaca respons sesuai `docs/openapi.yaml` (termasuk kasus 404/400).
- [ ] Tipe dari `app/lib/types.ts`; tidak ada interface lokal duplikat.
- [ ] Tidak mengandalkan perilaku mock di atas.
- [ ] Bila mengubah kontrak respons/bentuk data/perilaku login:
      perbarui `docs/openapi.yaml` dan bagian ini DI PR YANG SAMA.
- [ ] Bila halaman tidak butuh interaktivitas, jadikan Server
      Component (tanpa `"use client"`) dan beri `metadata` sendiri;
      lihat bagian "Server Components vs Client Components" di bawah.

## Server Components vs Client Components (Hari 22)

- Pola yang dipakai: halaman sebagai Server Component, dengan
  client islands hanya untuk bagian yang interaktif. `app/page.tsx`
  dan `app/resume/page.tsx` adalah Server Components; seksi
  portfolio statis (`AboutSection`, `ExperienceSection`,
  `ProjectsSection`, `ClientsSection`, `ActivityLogSection`) dan
  `CardResume` juga server. Komponen bersama invoicing yang murni
  tampilan (`DataTable`, `FormField`, `KpiCard`, `PageHeader`,
  `StatusBadge`) juga server.
- Tetap client karena interaktif: `SkillsSection` (tab),
  `EnhancedHero`, `Navbar` (menu mobile + tema), `MiniPlayground`,
  `SubPageHeader` (tombol kembali + toggle tema), `ProfileCard`
  (dialog edit/hapus), dan komponen invoicing interaktif
  (`Pagination`, `RowActions`, `SearchBar`).
- Halaman view invoicing (`units/view`, `parts/view`,
  `customers/view`) SENGAJA tetap client: mereka mengambil data
  lewat `apiClient` + `useSearchParams`. Memindahnya ke Server
  Component berarti membaca mock store in-memory langsung dari
  server — halaman itu lalu hanya benar di mode mock dan patah di
  mode Laravel. Konversi view (dan list/form) adalah proyek
  terpisah, bukan Hari 22.
- `metadata` per halaman baru hanya ada untuk `/` dan `/resume`
  (Hari 22); halaman lain masih mewarisi metadata layout
  (`"Dion Subaktiar — Software Engineer"`).
- Batas ini dikunci test `app/lib/__tests__/server-components.test.ts`
  (Hari 22). Koreksi terhadap roadmap: `HeroSection.tsx` yang disebut
  roadmap tidak ada di repo, dan jumlah `"use client"` di `app/`
  adalah 52 dari 80 file `.tsx` (dihitung ulang Hari 28) — sebagian besar halaman
  list/form yang interaksinya padat.

## Auth & route guard (ringkas)

- Guard server: `proxy.ts` (Next 16; `middleware.ts` deprecated) —
  memeriksa KEBERADAAN cookie `access_token` (bukan keabsahannya)
  untuk `app/invoicing-service/*`, `app/auth-crud/*` (kecuali
  `login`/`register`/`callback`), `app/test-orbiz/admin/*`.
- Guard client: `RequireAuth` + `useAuth()` sebagai lapisan kedua
  (tampilkan UI yang sesuai, sembunyikan tombol create/edit/delete
  untuk `user`).
- Halaman tulis (`create`/`edit`) hanya untuk `admin` — ditegakkan di
  client (redirect ke list induk) DAN di API (401/403).
- Satu sesi untuk auth-crud dan test-orbiz (Hari 21): keduanya memakai
  `access_token` + `authUser` — login di salah satunya dikenali di
  mana-mana. Halaman loginnya tetap terpisah (`/auth-crud/login` dan
  `/test-orbiz/login`); yang disatukan hanya key token/sesinya.
- Yang BELUM ada (di luar 30 hari): httpOnly cookie, validasi token
  kriptografis, RBAC penuh, audit trail permanen.

## Loading, error, dan aksesibilitas (Hari 23–24, 27)

- Boundary App Router: `app/error.tsx` global plus
  `app/invoicing-service/loading.tsx` dan `error.tsx`. Halaman list/form
  memakai state `loading → error (pesan + Coba lagi/Kembali) → data`
  lewat komponen bersama (`LoadingState`, `ErrorState`); tidak ada lagi
  "Loading..." selamanya atau `catch` kosong yang menelan error.
- Aksesibilitas minimum: tombol ikon punya `aria-label`, dropdown
  `RowActions` punya `aria-expanded` dan menutup dengan Escape/klik di
  luar, label form terhubung `htmlFor`–`id`, banner sukses/error memakai
  `role="status"`/`role="alert"`. Ini BUKAN klaim lulus WCAG penuh —
  sisanya masuk backlog setelah Hari 30.
- Validasi form client adalah validator murni di `app/lib/*-form.ts`
  (part, customer, unit, pengajuan) yang diuji unit test dan berjalan
  sebelum submit; gagal validasi menampilkan banner error dan API tidak
  dipanggil. Untuk pengajuan-kredit validasi client kini lebih ketat
  dari server mock (NIK 16 digit, email, tanggal lahir, DP < harga) —
  menyelaraskan server masuk keputusan penyeragaman amplop di bawah.

## Testing & CI (Hari 7, 25–26)

- `npm test` (Vitest): unit test logika murni (`app/lib/__tests__/`),
  store/validator mock, dan regresi P0 level route handler
  (`app/api/__tests__/p0-regression.test.ts`). Targetnya bukan angka
  coverage: tiap bug P0 audit punya test yang merah bila bug itu kembali.
- `npm run test:e2e` (`scripts/e2e-smoke.mjs`, tanpa dependensi):
  smoke fetch-based melawan server produksi yang benar-benar berjalan
  (login salah ditolak, dashboard/list terbuka, buat part + invoice,
  ubah status, cleanup). Bukan uji browser — klik/render visual tidak
  dibuktikan. Playwright belum dipasang (keputusan Hari 26).
- CI (`.github/workflows/ci.yml`, Node 22): `npm ci → tsc → lint →
build → test` di setiap push/PR. Smoke E2E dan grep penegak
  "tidak ada URL hardcode" BELUM masuk CI — file workflow tidak bisa
  diubah lewat integrasi GitHub; diff siap-tempelnya ada di
  `docs/SPRINT_SUMMARY.md` Hari 26.

## Keputusan (yang sudah diambil)

- Mock in-memory dulu — sandbox harus jalan tanpa backend (Hari 2).
- `localStorage` + cookie cermin untuk mode mock — middleware Next.js
  tidak bisa membaca `localStorage` (Hari 15).
- Satu `apiClient`, satu definisi tipe, satu peta transisi status —
  jangan ada salinan kedua di tempat lain (Hari 1, 4, 6).
- Satu PR kecil per hari; build + typecheck + lint + test harus hijau
  sebelum PR dibuat (Hari 7).
- Tidak ada React Query / SWR / Zod dalam 30 hari ini — pengambilan data
  tetap `apiClient` + fetch inline pola Hari 1–2 (keputusan roadmap).
- Tidak ada deploy produksi / pipeline release dalam 30 hari ini.
- Smoke E2E fetch-based, bukan Playwright, untuk siklus ini (Hari 26) —
  lima alur bahagia dibuktikan lewat HTTP tanpa dependensi browser.
- Validator form murni di `app/lib/*-form.ts`, bukan Zod (Hari 25, 27).

## Yang sengaja belum diputuskan

- Bentuk akhir API Laravel (resource route vs route eksplisit per
  operasi) — `docs/openapi.yaml` adalah patokan respons, bukan patokan
  routing Laravel.
- Apakah `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2
  sebelum atau selama migrasi Laravel (lihat divergensi di atas).
- Apakah `DELETE /api/packages` yang dipakai invoice ditolak atau
  diizinkan di Laravel (lihat perilaku mock di atas).
- Penyimpanan token jangka panjang (httpOnly cookie) dan manajemen
  peran di backend — pekerjaan migrasi, bukan 30 hari ini.
- Apakah Playwright menyusul sebagai lapisan uji browser, dan apakah
  repo diformat Prettier menyeluruh setelah rantai PR Hari 12–30
  beres (selama ini Prettier hanya menyentuh file yang diubah).

## Dokumen terkait

- `docs/openapi.yaml` — kontrak respons lengkap (patokan migrasi).
- `docs/SPRINT_SUMMARY.md` — ringkasan jujur tiap hari (apa yang
  dikerjakan, apa yang diverifikasi, apa yang masih belum).
- `ROADMAP-30-HARI.md` (di `~/workspace/reactwebprofile-scan/`) —
  rencana 30 hari; `AUDIT.md` — temuan awal 18 Nov 2026.
