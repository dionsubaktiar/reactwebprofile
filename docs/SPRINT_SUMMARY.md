# Sprint Summary — reactwebprofile

---

## Hari 2 — Kontrak API mock yang benar (19 Nov 2026)

- **Branch/PR:** `day-2-kontrak-api-mock` → `main` (PR #2). Dikerjakan di atas `main` 63249e6 karena PR #1 sudah di-merge Dion 18 Nov 2026 13.34 WIB.
- **Yang dikerjakan:**
  - `app/api/_store.ts` (baru): satu store in-memory per resource (customer, unit, part, package, invoice) + helper `paginate(store, page)`, `getByIdOr404(store, id)`, `nextId()` berbasis counter. Menggantikan salinan store terpisah di tiap `route.ts` yang membuat PUT/DELETE tidak tersimpan.
  - `app/api/_validate.ts` (baru): validasi minimal POST/PUT (400 bila field wajib kosong) + normalisasi `id_part` form ke `InvoicePart[]` (`qty`/`quantity` → `quantity`, baris kosong dibuang, `name`/`total_price` diisi dari store).
  - Keempat `route.ts` koleksi + keempat `[id]/route.ts` memakai store bersama: PUT/DELETE benar-benar mengubah store, GET by-id 404 bila tidak ada (fallback ke item `[0]` dihapus), POST 400 bila tidak valid, id baru dari counter (bukan `Date.now()`).
  - `/packages`, `/getcustomer`, `/getparts`, `/getunit` kini mengembalikan `{ message, data: Paginated<T> }` seperti resource lain; 4 halaman pemakainya diperbarui (`invoice/create`, `invoice/edit`, `units/create`, `units/edit`) — termasuk perbaikan bug lama di `invoice/create` & `invoice/edit` yang membaca `/packages` sebagai array langsung.
  - Mock `Invoice` kini punya `id_unit` + `parts` (dengan `name`, `quantity`, `total_price`); bug `qty` vs `quantity` di `invoice/edit` diperbaiki (baris baru memakai `quantity`, submit mengirim `quantity`); field legacy `qty` dihapus dari tipe `InvoicePart`.
- **Verifikasi:** `npm run build` sukses, `npx tsc --noEmit` bersih, 37/37 cek curl lolos (siklus create → GET → PUT → DELETE → GET 404 untuk Part; 404 by-id keempat resource; 400 untuk POST tanpa field wajib; bentuk paginasi keempat endpoint flat; normalisasi parts invoice; 5 halaman terkait me-render 200). Server tes dimatikan setelah pengujian.
- **Catatan jujur:** form belum diuji klik-ketik di browser sungguhan; validasi status invoice/SPK (transisi) belum ada — itu Hari 6. Field `qty` lokal di form `invoice/create` masih dipakai internal form itu (konsisten di dalamnya) dan dinormalisasi API saat diterima; penyatuan namanya dijadwalkan saat form itu direvamp. Mock store tetap in-memory (hilang saat server restart).

---

## Hari 3 — Revamp Customers sampai tuntas (20 Nov 2026)

- **Branch/PR:** `day-3-revamp-customers` → `day-2-kontrak-api-mock` (PR Hari 2 masih menunggu dibuat — lihat catatan di bawah). Dikerjakan di atas branch Hari 2 (commit `c33c0c6`, rebase ke `main` 75e16dd) karena PR Hari 2 belum terbentuk; main sendiri bergerak selama 19–20 Nov (PR Hermes #2–#6 di-merge + commit Dion 75e16dd), jadi Hari 2 di-rebase dulu ke main terbaru sebelum Hari 3 dimulai.
- **Yang dikerjakan:**
  - `customers/page.tsx`: pindah ke tema zinc light/dark seperti `parts` (hapus `bg-slate-950` dark-only). KPI dihitung dari data — "Total Pelanggan" memakai `pagination.total`, "Kontak PIC Valid" menghitung kontak dengan ≥9 digit, "Mitra Terbaru" menampilkan perusahaan dengan id terbesar — hardcode "100% Valid" dan "Net 30 Hari" dihapus. Filter search diberi null-guard (`(field || "")`), pagination memakai pola parts (`Sebelumnya` nonaktif di halaman 1, `Selanjutnya` nonaktif bila `next_page_url` null), empty state + loading spinner seperti parts. Aksi baris ditambah tombol Lihat ke halaman view baru.
  - `customers/view/page.tsx` (baru): detail pelanggan + daftar unit (`id_customer` cocok) dan invoice (`units.id_customer` cocok) miliknya, memakai tipe bersama Hari 1 dan `formatIDR`/`formatDateId`. Id tidak ada/invalid menampilkan state error + tombol kembali (bukan data orang lain — 404 dari `getByIdOr404` Hari 2).
  - `customers/create/page.tsx`: tema zinc; pola fake-success redirect di `catch` diganti state error yang terlihat ("Gagal menyimpan pelanggan...").
  - `customers/edit/page.tsx`: tema zinc; state awal hardcode `PT Nusantara Prima Logistics / Budi Santoso` dihapus — form kosong sampai data dari `GET /customer/:id` dimuat, dan menampilkan pesan error bila id tidak ada/gagal dimuat. `catch` submit yang dulu mengklaim "Data tersimpan dalam cache lokal!" lalu redirect, kini menampilkan error yang terlihat tanpa redirect.
- **Verifikasi:** `npm run build` sukses, `npx tsc --noEmit` bersih, smoke test curl (lihat catatan run Hari 3): halaman customers, create, edit, view me-render 200; `GET /api/customer/999` mengembalikan 404.
- **Catatan jujur:** halaman customers belum diuji klik-ketik di browser sungguhan (light/dark, buat/edit customer, buka view) — hanya smoke test curl. `confirm()` browser di delete customers masih dipakai; penggantian ke `ConfirmDialog` dijadwalkan Hari 4. PR Hari 2 (dan Hari 3) belum terbentuk: `create_branch` konektor GitHub gagal 2× di run ini (6× total sejak 19 Nov) karena servis restart saat panggilan write berjalan — pola yang sama seperti 19 Nov, diduga kartu persetujuan write tidak bisa dijawab saat Dion tidak membuka aplikasi. Kode Hari 2 + Hari 3 aman di branch lokal `day-2-kontrak-api-mock` (commit `c33c0c6`) dan `day-3-revamp-customers`; push + PR menunggu Dion membuka aplikasi atau run berikutnya.

---

## Hari 4 — Revamp create/edit/view + komponen bersama (21 Nov 2026)

- **Branch/PR:** `day-4-komponen-bersama` → `day-3-revamp-customers` (PR Hari 2 & 3 masih menunggu dibuat — lihat catatan di bawah). Dikerjakan di atas branch Hari 3 (commit `2044a47`) karena PR Hari 2/3 belum terbentuk; main tidak bergerak sejak 20 Nov (tetap 75e16dd).
- **Yang dikerjakan:**
  - Komponen bersama baru di `app/invoicing-service/_components/`: `PageHeader`, `KpiCard`, `DataTable`, `Pagination`, `SearchBar`, `StatusBadge`, `FormField` (+ `formControlClass`), `ConfirmDialog` (HeadlessUI `Dialog`), `RowActions` (menu kebab: tutup saat klik di luar / Escape, `aria-expanded`).
  - List `parts`, `units`, `customers` + dashboard invoicing memakai komponen bersama (header, KPI, search, tabel, paginasi); dashboard juga memakai `StatusBadge` + `RowActions`.
  - 8 halaman create/edit/view pindah ke tema zinc light/dark (5 sesuai roadmap: `units/create`, `units/edit`, `units/view`, `invoice/create`, `invoice/edit`; plus 3 yang ternyata masih bertema lama meski tidak disebut roadmap: `parts/create`, `parts/edit`, `invoice/view`). Kini tidak ada lagi halaman invoicing yang memakai `bg-customGreen-light`/`text-brown`. Blok komentar mati di `invoice/create` (handlePartChange/addPart/removePart lama) dihapus saat revamp.
  - Semua `confirm()` browser (6 tempat) diganti `ConfirmDialog`: list parts, units, customers, dashboard invoice, `auth-crud`, `test-orbiz/admin`. Hapus kini minta konfirmasi dulu; bila DELETE gagal, item tetap di list dan muncul pesan error (rollback) — sebelumnya hapus di parts/units/dashboard tetap menghilangkan item dari UI meski API gagal.
  - 5 tombol create mengambang disatukan menjadi satu `FloatingActionButton` (`app/components/FloatingActionButton.tsx`, varian round/pill, `href` atau `onClick`, posisi lewat prop): dipakai `users/page.tsx` (buka modal, state modal pindah ke halaman) dan `pengajuan-kredit/page.tsx` (3 tombol Pengajuan/Kendaraan/Konsumen, posisi bottom-4/20/36 dipertahankan). File lama `createButton`, `createKendaraanButton`, `createPinjamanButton`, `createRegistButton`, `createArticleButton` dihapus — tidak ada lagi referensinya di repo.
  - Entry Invoicing di `MiniPlayground` TIDAK dikerjakan hari ini: sudah didaftarkan Hermes PR #5 (19 Nov) di luar roadmap — sebagian scope Hari 19 sudah selesai, jangan duplikasi saat Hari 19 tiba.
- **Verifikasi:** `npm run build` sukses, `npx tsc --noEmit` bersih (2 error awal diperbaiki: bentrok nama `Pagination` tipe vs komponen, path `StatusBadge` di `customers/view`), smoke test curl 42/42 PASS (20 halaman → 200 termasuk semua create/edit/view; 11 halaman tanpa sisa tema lama; siklus POST → GET → DELETE → GET 404 untuk part & unit; `GET /api/invoice/99999` → 404). Server tes dimatikan setelah pengujian (port 3104 bebas).
- **Catatan jujur:** belum diuji klik-ketik di browser sungguhan — dialog konfirmasi hapus (buka, batal, konfirmasi, gagal), menu kebab (klik di luar, Escape), dan form create/edit belum dicoba manual di light/dark. Warna FAB dipertahankan hijau (`bg-green-500`) seperti tombol lama. Mock store tetap in-memory. PR Hari 2, 3, dan 4 belum terbentuk: `create_branch` konektor GitHub gagal 1× lagi di run ini (7× total sejak 19 Nov) dengan pola yang sama — servis restart saat panggilan write; diduga kartu persetujuan write tidak bisa dijawab saat Dion tidak membuka aplikasi. Kode Hari 2–4 aman di branch lokal `day-2-kontrak-api-mock` (`c33c0c6`), `day-3-revamp-customers` (`2044a47`), dan `day-4-komponen-bersama`; push + PR menunggu Dion membuka aplikasi atau run berikutnya. Upaya `create_branch` untuk Hari 4 tidak diulang terpisah hari ini karena rantai push tertahan di Hari 2.

---

## Hari 5 — Auth yang sungguhan (22 Nov 2026)

- **Branch/PR:** `day-5-auth-sungguhan` → `main` (PR Hari 4 sudah di-merge — lihat catatan di bawah). Dikerjakan di atas `main` terbaru `b7cf1db` karena isi PR Hari 2, 3, dan 4 sudah ada di `main` (PR #9 di-merge; PR #10 dan #11 masih open tapi isinya sudah di `main`, lihat catatan).
- **Yang dikerjakan:**
  - `app/auth-crud/login/page.tsx`: tidak lagi `router.push` buta — kini memanggil mock `POST /api/orbiz/login` lewat `apiClient`, menyimpan token + user lewat `setAuth()` (satu sumber key dari `app/lib/api.ts`), lalu redirect ke `/auth-crud` hanya bila sukses. Bila gagal, pesan error dari API ditampilkan (`role="alert"`) dan tidak ada redirect. Akun demo ditampilkan di halaman (mode mock).
  - `app/api/orbiz/login/route.ts`: mock kini membaca body dan menolak kredensial kosong (400) serta kredensial salah (401). Akun demo mock: `admin@orbiz.com` / `admin123`, mengembalikan user dengan bentuk lengkap yang sama seperti tipe `User` di `authContext` + `access_token` mock. Ini tetap mock, bukan keamanan sungguhan — penyelarasan mock auth yang lebih menyeluruh (termasuk `/api/me` vs `/api/orbiz/me`) dijadwalkan Hari 21.
  - Route guard client-side sementara: komponen baru `app/components/RequireAuth.tsx` (menunggu `isRestoringAuth`, lalu `router.replace("/auth-crud/login")` bila tidak ada token) dipakai `app/invoicing-service/layout.tsx` (baru — seluruh invoicing wajib login) dan `app/auth-crud/layout.tsx` (baru — mengecualikan `login`, `register`, dan `callback` OAuth). Guard middleware Next.js yang sesungguhnya menyusul di Hari 15.
  - Sisa pola fake-success di form invoicing dihapus: `catch` di `parts/create` dan `parts/edit` yang dulu menampilkan "(Simulasi) ... berhasil didaftarkan lokal." lalu redirect, kini menampilkan pesan error yang terlihat tanpa redirect. Form customers/units/invoice sudah benar sejak Hari 3–4 (error terlihat, redirect hanya bila sukses).
  - `console.log` token/data dihapus dari `app/context/authContext.tsx` (3 tempat: restore, setAuth, logout). `console.log` serupa di `app/components/profile.tsx` dan `app/test-orbiz/admin/page.tsx` ternyata sudah tidak ada (file berubah sejak audit — yang tersisa di admin hanya `console.error` saat DELETE gagal, dibiarkan).
  - `.gitignore`: `.env` (tanpa suffix) kini di-ignore — sebelumnya hanya `.env*.local`.
- **Verifikasi:** `npm run build` sukses, `npx tsc --noEmit` bersih, smoke test curl 11/11 PASS di server prod lokal (login salah → 401, login kosong → 400, login demo → 200 + token + user lengkap, `GET /api/customer` dengan header Bearer → 200, halaman login/register/invoicing/auth-crud → 200). Server tes dimatikan setelah pengujian (port 3105 bebas).
- **Catatan jujur:** guard masih client-side — halaman privat tetap me-render shell HTML bila dibuka lewat curl tanpa login; redirect ke login baru terjadi di browser setelah JS jalan. Mock API sendiri belum menolak request tanpa token (itu butuh guard server/Hari 15). Alur login belum diuji klik-ketik di browser sungguhan (ketik kredensial salah → pesan error terlihat; login benar → masuk invoicing; buka URL invoicing tanpa login → redirect). Pola "(Simulasi) ... berhasil disimpan" masih ada di luar invoicing (`app/components/profile.tsx`, `app/components/createModal.tsx`, `app/auth-crud/create|edit`) — bukan scope Hari 5, masuk backlog Hari 18/21. Bug lama di `app/auth-crud/callback/page.tsx` (membaca `response.json().user` padahal `/api/me` mengembalikan user langsung tanpa wrapper) belum diperbaiki — dicatat untuk Hari 21.

---

## Hari 6 — Alur status + cetak invoice (23 Nov 2026)

- **Branch/PR:** `day-6-status-cetak-invoice` → `day-5-auth-sungguhan` (PR Hari 5 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 5 (commit `5c4d06a`) karena kode Hari 5 belum di-merge ke mana pun.
- **Yang dikerjakan:**
  - `app/lib/invoice-status.ts` (baru): satu-satunya definisi alur status — `Pending → Lunas` (invoice) dan `Pending → Dalam Pengerjaan → Selesai` (SPK), plus helper `isValid*Transition` dan `next*Status`. Dipakai server dan halaman supaya aturannya tidak ditulis dua kali.
  - `app/api/_validate.ts`: `validateInvoice` kini menolak string status bebas (mis. `"Batal"`, `"paid"`) dengan 400; validator baru `validateInvoiceStatusTransition` menolak transisi di luar alur (mis. `Lunas → Pending`, `Selesai → Pending`) dengan pesan yang menyebut alur yang diizinkan.
  - `app/api/invoice/[id]/route.ts`: PUT memanggil validasi transisi setelah validasi domain. Edit biasa (tanpa field status, seperti form `invoice/edit`) tidak terganggu karena status yang tidak berubah selalu lolos.
  - `app/invoicing-service/page.tsx`: menu aksi tiap baris invoice kini menampilkan aksi status berikutnya yang diizinkan saja — "Tandai Lunas" (bila Pending), "Mulai Pengerjaan SPK" (bila SPK Pending), "Selesaikan SPK" (bila SPK Dalam Pengerjaan). Gagal PUT = status di list tidak berubah + pesan error terlihat (rollback, seperti hapus).
  - `app/invoicing-service/invoice/view/page.tsx`: tombol "Cetak Invoice" (`window.print()`) + layout print CSS (`@page` A4, latar terang, navbar/tombol/banner tidak ikut tercetak) dan tombol "Tandai Lunas" bila invoice masih Pending (PUT yang sama, rollback + error terlihat bila gagal).
  - `app/invoicing-service/customers/view/page.tsx`: ringkasan per-customer dihitung dari data (total invoice, total nilai, jumlah lunas, tunggakan = nilai invoice Pending), dengan keterangan jujur bahwa ringkasan dihitung dari invoice yang dimuat (maks. 100).
- **Verifikasi:** `npm run build` sukses, `npx tsc --noEmit` bersih, smoke test curl 19/19 PASS di server prod lokal (halaman dashboard/invoice view/customers view → 200; POST invoice → 201; PUT `Pending → Lunas` → 200; PUT `Lunas → Pending` → 400; PUT status `"Batal"`/`"Ngawur"` → 400; PUT SPK `Dalam Pengerjaan → Selesai` → 200 lalu `Selesai → Pending` → 400; edit kilometer tanpa status → 200 dan status tetap; DELETE lalu GET → 404). Server tes dimatikan setelah pengujian (port 3106 bebas).
- **Catatan jujur:** belum diuji klik-ketik di browser sungguhan (menu aksi status, tombol cetak/print preview, tombol Tandai Lunas di halaman view, ringkasan customer) — hanya smoke test curl. Tampilan cetak diuji lewat CSS print, bukan printer sungguhan. Mock store tetap in-memory.
- **KOREKSI STATUS MAIN (cek live 23 Nov 2026):** laporan Hari 5 mencatat `main` di `b7cf1db` berisi Hari 2–4 setelah PR #9 di-merge — **itu tidak cocok dengan keadaan remote saat ini.** `list_commits` + `ls-remote` hari ini menunjukkan remote `main` masih di `caafaa6` (commit Dion 21 Nov 10.42 UTC); PR #9 memang berstatus merged (07.07 WIB 22 Nov) tapi `merge_commit_sha`-nya null dan isi Hari 2 TIDAK ada di `main` (dicek: `eddcc0f` bukan ancestor `main`). Branch `day-2` (`eddcc0f`), `day-3` (`713b6ea`), dan `day-4` (`b7cf1db`) masih ada di remote dengan isinya masing-masing; PR #10 dan #11 masih open. Artinya **PR #10/#11 TIDAK redundan** seperti dicatat sebelumnya — isinya belum ada di `main` — dan rantai PR bertumpuk (Hari 2→3→4→5→6) masih menjadi satu-satunya jalan isi roadmap masuk `main`. Perlu keputusan Dion: apakah `main` sengaja dikembalikan ke `caafaa6` (lalu rantai PR tetap berlaku), atau ada merge yang harus diulang. Run ini tidak mengubah `main` dan tidak menutup PR apa pun sepihak. Branch `main` lokal yang tadinya menunjuk `b7cf1db` sudah diluruskan ke `origin/main` (`caafaa6`) supaya tidak menyesatkan; semua commit Hari 2–5 tetap aman di branch hariannya masing-masing.
- **PR Hari 5 dan Hari 6 belum terbentuk:** rantai push tertahan di `create_branch` Hari 5 (branch `day-5-auth-sungguhan` belum ada di remote). Lihat catatan run Hari 6.

---

## Hari 7 — Quality gates (24 Nov 2026)

- **Branch/PR:** `day-7-quality-gates` → `day-6-status-cetak-invoice` (PR Hari 6 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 6 (commit `4429f2e`) karena kode Hari 5–6 belum di-merge ke mana pun.
- **Yang dikerjakan:**
  - **Vitest + Testing Library terpasang** (`vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, plus `vite` dan `@testing-library/dom` sebagai peer dep eksplisit — `npm install` dengan `legacy-peer-deps` tidak memasang peer dep otomatis). Config di `vitest.config.ts` (alias `@` sama seperti tsconfig, test di `__tests__` di sebelah code yang diuji) + `vitest.setup.ts`.
  - **6 file test, 36 test, semua lolos:** `format.test.ts` (formatIDR/formatDateId/formatKm), `store.test.ts` (paginate/getByIdOr404/nextId/replaceById/removeById, termasuk halaman kosong dan id tidak ada), `part-form.test.ts` (logika form Part), `api-response.test.ts` (parsing respons `/packages` vs `/customer`, menolak bentuk array langsung lama), `invoice-status.test.ts` (transisi Hari 6), `validate.test.ts` (validator Hari 2/6).
  - **Dua helper baru yang bisa diuji, dipakai halaman sungguhan (bukan hanya test):** `app/lib/part-form.ts` (`applyPartFieldChange` + `PART_FORM_DEFAULTS` — dipakai `parts/create` dan `parts/edit`, menggantikan logika `name`/`Number()` yang dulu duplikat) dan `app/lib/api-response.ts` (`parsePaginatedResponse` — dipakai `invoice/create` untuk `/packages`).
  - **Migrasi ESLint 9 flat config:** `eslint.config.mjs` memakai export flat bawaan `eslint-config-next` 16; `.eslintrc.json` lama dihapus; `eslint` naik dari 8 ke 9.39.5. `npm run lint` kini `eslint .` (Next 16 menghapus `next lint`; crash circular-JSON ESLint 8 dari AUDIT.md §7 teratasi — lint jalan).
  - **Prettier:** `.prettierrc` (double quotes, semicolon, 2 spasi) + `.prettierignore`; script `format`. File-file yang disentuh Hari 7 sudah diformat Prettier.
  - **Script baru di `package.json`:** `lint`, `typecheck` (`tsc --noEmit`), `format`, `test` (`vitest run`).
  - **GitHub Actions minimal** (`.github/workflows/ci.yml`): `npm ci → npx tsc --noEmit → npm run lint → npm run build → npm test` di setiap push dan PR.
  - **README.md ditulis ulang:** Next.js 16 (bukan 14), daftar sandbox + rute, dua mode API (mock in-memory vs Laravel via `.env`), perintah verifikasi, struktur folder, aturan repo (satu definisi tipe, `apiClient` satu-satunya tempat base URL, tanpa pola fake-success).
  - **Dokumen klaim palsu dihapus:** `test/qa_report.md` ("18/18 PASS", "12ms") dan `docs/QC_CERTIFICATE.md` ("VERDICT: GO_RELEASE", "100% Checked") — keduanya mengklaim hasil test yang tidak pernah ada (AUDIT.md §4.7). Dihapus lokal dengan `git rm`; penghapusan di remote menyusul lewat `delete_file` setelah push (snapshot-push tidak mendukung deletions).
  - **Bug nyata yang ditemukan lint baru (bonus):** `app/context/authContext.tsx` memanggil `logout()` di dalam effect restore padahal `logout` baru dideklarasikan sesudahnya — bila JSON user tersimpan rusak, pemanggilan itu melempar ReferenceError (TDZ) dan restore auth gagal total. `logout` kini `useCallback` sebelum effect dan masuk dependency effect (sekaligus memperbaiki warning `exhaustive-deps`).
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih — **termasuk tanpa `next-env.d.ts`** (diuji dengan memindahkan file itu sementara): bug clone-segar AUDIT.md §7 sudah hilang karena `profile.tsx` tidak lagi mengimpor file png; CI boleh menjalankan tsc sebelum build tanpa file deklarasi tambahan.
  - `npm run lint`: exit 0 — **0 error, 13 warning** (semua `react-hooks/set-state-in-effect`, lihat catatan jujur).
  - `npm test`: **36/36 PASS** (6 file). Satu koreksi ekspektasi selama penulisan test: `formatIDR` menghasilkan `"Rp\u00a01.250.000"` (non-breaking space dari Intl id-ID), bukan `"Rp1.250.000"` — ekspektasi test diperbaiki ke perilaku nyata, bukan code-nya yang diubah.
  - `npm run build`: sukses.
  - Smoke test server prod lokal (port 3107): 4/4 halaman → 200 (`/invoicing-service`, `/invoicing-service/parts/create`, `/invoicing-service/invoice/create`, `/auth-crud/login`). Server dimatikan setelah pengujian (port 3107 bebas).
- **Catatan jujur:**
  - **Format seluruh repo ditunda.** Roadmap meminta `chore: format` untuk semua file, tapi itu akan jadi diff raksasa di atas stack PR yang belum di-merge (Hari 2–6 belum masuk `main`) dan melanggar "satu PR kecil". Yang diformat hari ini hanya file yang disentuh Hari 7. Format repo menyeluruh sebaiknya jadi satu PR `chore` terpisah setelah rantai PR Hari 2–7 mendarat di `main` — atau saat Dion memintanya.
  - **13 warning `react-hooks/set-state-in-effect` sengaja diturunkan dari error ke warn** di `eslint.config.mjs`. Aturan baru react-hooks v6 ini menandai pola fetch-di-dalam-effect yang dipakai 13 halaman repo. Merombak pola fetch 13 halaman bukan scope Hari 7 — tindak lanjut di Hari 22 (Server Components) / Hari 23 (loading & error boundary). Warning tetap tampil di output lint supaya tidak hilang diam-diam.
  - **CI belum bisa dibuktikan hijau.** Workflow `.github/workflows/ci.yml` sudah ada, tapi tidak ada PR Hari 7 (lihat di bawah), jadi belum ada run Actions yang bisa dicek. Verifikasi lokal di atas adalah buktinya untuk sementara.
  - **Belum diuji klik-ketik di browser sungguhan** (tidak ada test komponen React yang me-render halaman — test Hari 7 semuanya unit test fungsi murni; test render Testing Library menyusul di hari-hari berikutnya).
  - Dua instalasi peer dep eksplisit (`vite`, `@testing-library/dom`) dicatat di atas — bila `npm ci` di CI gagal karena peer dep, itu yang pertama dicek.
- **PR Hari 5, 6, dan 7 belum terbentuk — BLOKIR GitHub write (reauth_required):** jadwal harian tercatat blocked sejak 22 Nov 11.07 WIB (dependency github, `reauth_required`, 5 kegagalan berturut-turut) dan Dion sudah diberitahu 24 Nov 09.02 WIB bahwa akun GitHub perlu login ulang agar run harian bisa membuat PR lagi. Run ini **tidak mencoba lagi** `create_branch` (penyebab sudah diketahui dan sudah disampaikan; percobaan buta hanya menambah kartu persetujuan yang kedaluwarsa). Setelah Dion reconnect GitHub, rantai push/PR yang tertunda: Hari 5 (`day-5-auth-sungguhan` dari `day-4-komponen-bersama`, manifest `day5-paths.bin`, PR ke `day-4-komponen-bersama`) → Hari 6 (`day-6-status-cetak-invoice` dari `day-5-auth-sungguhan`, manifest `day6-paths.bin`, PR ke `day-5-auth-sungguhan`) → Hari 7 (`day-7-quality-gates` dari `day-6-status-cetak-invoice`, manifest `day7-paths.bin`, PR ke `day-6-status-cetak-invoice`). Setelah push Hari 7, hapus `test/qa_report.md` dan `docs/QC_CERTIFICATE.md` di remote lewat `delete_file` (tidak ikut snapshot-push).
- **Keputusan Dion yang masih ditunggu:** (1) reconnect GitHub supaya rantai PR Hari 5–7 bisa dibuat; (2) apakah `main` sengaja dikembalikan ke `caafaa6` (PR #10/#11 tetap tidak redundan — lihat catatan Hari 6); (3) format repo menyeluruh (`chore: format`) setelah rantai PR mendarat, atau tidak.

---

## Hari 8 — Laporan invoice per periode (25 Nov 2026)

- **Branch/PR:** `day-8-laporan-invoice` → `day-7-quality-gates` (PR Hari 7 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 7 (commit `22b560a`) karena kode Hari 5–7 belum di-merge ke mana pun.
- **Yang dikerjakan:**
  - Halaman baru `app/invoicing-service/laporan/page.tsx` (satu halaman penuh, sesuai pilihan roadmap — bukan seksi setengah di dashboard): filter bulan (Semua + 12 bulan Indonesia) + tahun (dari data, plus tahun berjalan) + status invoice + status SPK; 4 kartu KPI periode (Jumlah Invoice, Total Nilai, Lunas dengan hint jumlah Pending, Rata-rata Nilai Invoice) memakai `KpiCard` Hari 4; rincian SPK periode (Selesai / Dalam Pengerjaan / Pending); tabel invoice pada periode terpilih memakai `DataTable` + `StatusBadge` + `RowActions` (tautan Lihat Detail); empty state bila periode tidak ada datanya.
  - `app/lib/laporan.ts` (baru): satu-satunya definisi logika laporan — `parsePeriodeTanggal` (parse `YYYY-MM-DD` per komponen, tanpa `new Date`, supaya tidak bergeser zona waktu; tanggal tidak valid dikeluarkan dari laporan), `filterInvoicesByPeriod`, `summarizeInvoices` (jumlah, total, lunas, pending, rata-rata, rincian SPK), `availableYears`, `NAMA_BULAN`, `DEFAULT_LAPORAN_FILTER` (seluruh bulan di tahun berjalan — 2026 — supaya halaman langsung menampilkan data mock Maret 2026, bukan halaman kosong).
  - Halaman memuat SELURUH invoice dari mock API (loop halaman `per_page=100` sampai `last_page`), lalu filter + KPI dihitung di client. Bila API tidak terjangkau, tampil pesan error + tombol "Coba lagi" — sengaja TIDAK memakai data demo fallback seperti dashboard: laporan dengan angka contoh akan menyesatkan bila dibaca sebagai laporan sungguhan.
  - Dashboard `app/invoicing-service/page.tsx`: tombol navigasi "Laporan" di samping Units/Customers/Parts.
  - `app/lib/__tests__/laporan.test.ts` (baru): 12 test — parse tanggal valid/tidak valid, filter bulan+tahun+status (termasuk kombinasi), periode kosong menghasilkan list kosong (bukan data periode lain), KPI Maret 2026 dari data (jumlah 3, total Rp 8.300.000, lunas 2, pending 1, rata-rata 8.300.000/3), KPI berubah mengikuti filter, list kosong → semua KPI nol (rata-rata 0, bukan NaN), `availableYears`.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — **0 error, 13 warning** (sama seperti Hari 7; tidak ada warning baru dari file Hari 8).
  - `npm test`: **48/48 PASS** (7 file; 36 lama + 12 baru laporan).
  - `npm run build`: sukses; route `/invoicing-service/laporan` terdaftar dan string halaman ada di bundle hasil build.
  - Smoke test server prod lokal (port 3108): `/invoicing-service/laporan` → 200, `/invoicing-service` → 200, `GET /api/invoice?per_page=100` → 200 (3 invoice Maret 2026 — sama dengan fixture test). Server dimatikan setelah pengujian (port 3108 bebas).
- **Catatan jujur:**
  - KPI di halaman belum bisa diverifikasi lewat curl: isi halaman tidak ada di HTML hasil SSR karena `RequireAuth` (Hari 5) me-render spinner "Memeriksa sesi login..." sebelum JS jalan — sama seperti semua halaman invoicing lain. Logika KPI-nya dibuktikan unit test dengan data yang sama persis dengan mock; tampilan filter/KPI di browser sungguhan belum diuji klik-ketik.
  - Default filter tahun berjalan (2026) + semua bulan: bila Dion membuat invoice di bulan lain lalu membuka laporan, KPI langsung mengikuti — tidak ada angka yang diasumsikan tetap.
  - Prettier sempat memformat ulang seluruh `app/invoicing-service/page.tsx` dan `docs/SPRINT_SUMMARY.md` saat dijalankan di file-file itu — perubahan itu dibatalkan supaya diff Hari 8 tetap kecil; hanya file baru Hari 8 yang diformat Prettier. Format repo menyeluruh tetap ditunda (keputusan Hari 7).
  - Mock store tetap in-memory; laporan dihitung dari invoice yang dimuat saat itu.
- **PR Hari 5, 6, 7, dan 8 belum terbentuk — BLOKIR GitHub write (reauth_required):** remote `main` masih di `caafaa6` (cek live hari ini); PR open tetap #10, #11, #8. Jadwal harian masih tercatat blocked sejak 22 Nov 11.07 WIB dan Dion sudah diberitahu 24 Nov 09.02 WIB. Run ini mencoba `create_branch` Hari 5 SATU kali sebagai probe (hasilnya di catatan run `hari-08.md`); bila gagal dengan pola yang sama, tidak diulang — antrean push/PR kini 4: Hari 5 → 6 → 7 → 8, semuanya menunggu Dion reconnect GitHub.
- **Keputusan Dion yang masih ditunggu:** (1) reconnect GitHub supaya rantai PR Hari 5–8 bisa dibuat; (2) apakah `main` sengaja dikembalikan ke `caafaa6` (PR #10/#11 tetap tidak redundan); (3) format repo menyeluruh (`chore: format`) setelah rantai PR mendarat, atau tidak.

---

## Hari 9 — Export CSV invoice & customers (26 Nov 2026)

- **Branch/PR:** `day-9-export-csv` → `main` (PR dibuat dari branch ini; lihat catatan di bawah). Dikerjakan di atas `main` terbaru (`fe33cc5`, 25 Nov 2026) — bukan di atas branch Hari 8 — karena `main` sudah berisi seluruh Hari 2–8 (riwayatnya memuat commit Hari 8 `39edd53`); PR Hari 8 (#15) dan rantai Hari 5–7 (#12–#14) kini redundan dan menunggu ditutup Dion, bukan di-merge. PR unslop #17 masih open terhadap `main` dan tidak disentuh hari ini.
- **Yang dikerjakan:**
  - `app/lib/csv.ts` (baru): satu-satunya definisi logika CSV — `escapeCsvCell` (kutip bila ada koma/petik/baris baru, petik digandakan), `toCsv` (header + baris, CRLF), `invoiceToCsvRow` / `customerToCsvRow` (kolom memakai nama field yang sama dengan tipe bersama: `id`, `tanggal`, `nopol`, `nama_perusahaan`, `driver`, `kilometer`, `kode_packages`, `harga`, `status_invoice`, `status_spk` untuk invoice; `id`, `nama_perusahaan`, `alamat`, `pic`, `kontak`, `created_at`, `updated_at` untuk customer), `csvFilename` (mis. `invoice-2026-11-26.csv`, tanggal lokal bukan UTC), `downloadCsv` (Blob + `URL.createObjectURL`, BOM UTF-8 supaya Excel membukanya dengan benar).
  - Tombol "Export CSV" di dashboard invoice (`app/invoicing-service/page.tsx`) dan list customers (`customers/page.tsx`): memuat SELURUH data dari mock API (loop halaman `per_page=100`, pola yang sama dengan laporan Hari 8), menerapkan filter yang sedang aktif (pencarian + status di dashboard; pencarian di customers), lalu mengunduh client-side. Predikat filter diekstrak sekali di tingkat modul (`matchesDashboardFilter`, `matchesCustomerSearch`) supaya tabel dan export tidak bisa berbeda.
  - Kejujuran export: bila API tidak terjangkau, tampilkan error dan JANGAN unduh apa pun — data demo fallback tidak pernah diekspor sebagai CSV. Filter yang hasilnya kosong juga tidak mengunduh file, hanya pesan.
  - `app/lib/__tests__/csv.test.ts` (baru): 13 test — escaping koma/petik/baris baru, null/undefined jadi sel kosong, pemetaan baris invoice (termasuk paket null dan relasi kosong), nama perusahaan berkoma tetap satu sel, pemetaan baris customer (termasuk `created_at`/`updated_at` kosong), format nama file bertanggal.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — **0 error, 0 warning** (main `fe33cc5` sudah membersihkan warning Hari 7; tidak ada warning baru dari file Hari 9).
  - `npm test`: **65/65 PASS** (9 file; 52 sudah ada di `main` `fe33cc5` + 13 baru CSV).
  - `npm run build`: sukses; route `/invoicing-service` dan `/invoicing-service/customers` terdaftar.
  - Smoke test server prod lokal (port 3109): `/invoicing-service` → 200, `/invoicing-service/customers` → 200, `GET /api/invoice?per_page=100` → 200, `GET /api/customer?per_page=100` → 200. Server dimatikan setelah pengujian (port 3109 bebas).
- **Catatan jujur:**
  - Unduhan CSV belum bisa diverifikasi lewat curl: tombol export hanya jalan di browser setelah JS berjalan (halaman invoicing juga tertutup `RequireAuth`). Logika CSV-nya dibuktikan unit test; klik tombol di browser sungguhan belum diuji.
  - Export memuat seluruh halaman dari API saat tombol diklik (bukan memakai halaman yang sedang tampil) — sengaja, supaya CSV berisi semua baris yang cocok dengan filter, bukan hanya halaman 1.
  - Mock store tetap in-memory; CSV berisi data yang dimuat saat tombol diklik.
- **PR #10–#15 redundan (koreksi status main 26 Nov 2026):** `main` kini di `fe33cc5` (25 Nov 2026, "refactor: clean up repo slop...") dan sudah berisi seluruh Hari 2–8. PR #12–#15 (Hari 5–8) dan #10–#11 (Hari 3–4) isinya sudah ada di `main` — perlu ditutup Dion, jangan di-merge. File `.github/workflows/ci.yml` tetap belum ada di `main`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR redundan #10–#15 (dan putuskan nasib PR unslop #17); (2) apakah `main` sengaja dipindah ke `fe33cc5` (koreksi 23 Nov soal "PR #10/#11 jangan ditutup" sudah tidak berlaku); (3) tambah `.github/workflows/ci.yml` ke `main` lewat web UI (integrasi GitHub tidak bisa push file workflow); (4) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak.

---

## Hari 10 — Pencarian & filter lanjutan parts & units (27 Nov 2026)

- **Branch/PR:** `day-10-filter-parts-units` → `day-9-export-csv` (PR Hari 9 #18 masih open — lihat catatan di bawah). Dikerjakan di atas branch Hari 9 (commit `6c76a86`) karena isi Hari 9 belum di-merge ke mana pun.
- **Yang dikerjakan:**
  - `app/lib/list-filter.ts` (baru): satu-satunya definisi logika filter/paginasi list — `distinctStrings`/`distinctPartMerks`/`distinctPartKendaraan`/`distinctUnitCustomers`/`distinctUnitYears` (opsi filter dari SELURUH data, bukan hardcode dan bukan halaman aktif), `parsePriceBound` (input kosong/bukan angka/negatif = tidak ada batas), `matchesPartFilter`/`matchesUnitFilter` (satu predikat per halaman untuk pencarian + semua filter), `paginateItems` (potong hasil filter per halaman, halaman di luar jangkauan dijepit ke halaman terakhir), `summarizeParts`/`summarizeUnits` (KPI dari seluruh data).
  - Halaman `parts/page.tsx`: filter merk sudah dari data sejak `main` `fe33cc5` (tidak ada lagi hardcode 5 merk — yang dihapus roadmap di `parts/page.tsx:281-292` sudah tidak ada di code terbaru; opsi kini diambil dari seluruh katalog, bukan halaman aktif). Baru: filter tipe kendaraan (dropdown dari data) dan rentang harga komponen `harga` (input Min–Maks Rp, batas inklusif; input salah ketik tidak menolak semua baris). Tombol "Reset Filter".
  - Halaman `units/page.tsx`: baru filter customer pemilik (dropdown nama perusahaan dari data, satu entri per `id_customer`) dan tahun rakit (dropdown dari data, terbaru dulu). Tombol "Reset Filter".
  - Kedua halaman kini memuat SELURUH data dari mock API (loop halaman `per_page=100`, pola yang sama dengan laporan Hari 8 dan export Hari 9), lalu filter + KPI + paginasi dihitung di client. Alasan perubahan ini dicatat di header `list-filter.ts`: opsi filter dan KPI harus mencakup seluruh katalog, dan bug pagination Hari 1–2 hilang secara struktural (halaman kosong = irisan kosong, bukan respons `data: []` yang diabaikan karena guard `length > 0`).
  - Perilaku yang berubah dan dicatat jujur: paginasi kedua halaman tidak lagi memakai `next_page_url` server — "Selanjutnya" aktif selama `currentPage < totalPages` hasil filter. Maksud roadmap ("tombol Selanjutnya nonaktif di halaman terakhir") tetap terpenuhi; mekanismenya berubah karena datanya sudah dimuat semua. Bila katalog tumbuh besar, paginasi server perlu kembali (catatan di `list-filter.ts`).
  - Ringkasan footer paginasi kini jujur: "Menampilkan 1–5 dari 5 item" dan "(difilter dari N total)" bila filter aktif; filter kosong menampilkan empty state dengan petunjuk menyesuaikan filter. Mengganti filter apa pun mengembalikan ke halaman 1.
  - `app/lib/__tests__/list-filter.test.ts` (baru): 29 test — opsi filter dari data, parse batas harga, predikat filter parts/units (termasuk min > max = kosong, kombinasi filter), paginasi (halaman di luar jangkauan dijepit, daftar kosong = satu halaman kosong bukan data lama), KPI dari seluruh data (termasuk data kosong = nol, bukan NaN).
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — **0 error, 0 warning**.
  - `npm test`: **94/94 PASS** (10 file; 65 lama + 29 baru list-filter).
  - `npm run build`: sukses, 64/64 halaman.
  - Smoke test server prod lokal (port 3110): `/invoicing-service/parts` → 200, `/invoicing-service/units` → 200, `GET /api/part?per_page=100` → 200, `GET /api/unit?per_page=100` → 200. Server dimatikan setelah pengujian (port 3110 bebas).
  - Prettier: hanya 4 file yang disentuh Hari 10 yang diformat; file lain tidak disentuh.
- **Catatan jujur:**
  - Rentang harga parts memakai field `harga` (Harga Komponen) — bukan `jasa` dan bukan total `harga + jasa`. Roadmap menulis "rentang harga (`harga`/`jasa`)"; satu rentang untuk total akan membingungkan karena tabel memisahkan kedua kolom itu. Bila Dion mau rentang untuk jasa juga, itu penambahan kecil (satu pasang input + satu kondisi di `matchesPartFilter`).
  - Filter parts/units belum bisa diverifikasi lewat curl: isi halaman tidak ada di HTML hasil SSR karena `RequireAuth` (Hari 5) me-render spinner sebelum JS jalan — sama seperti halaman invoicing lain. Logika filter/KPI/paginasi dibuktikan unit test dengan data yang sama persis dengan mock; klik-ketik filter di browser sungguhan belum diuji.
  - Mock store tetap in-memory; filter menghitung dari data yang dimuat saat halaman dibuka. Bila Dion membuat part/unit baru di tab lain, list ini perlu refresh untuk melihatnya (sama seperti halaman list lain).
- **PR Hari 9 (#18) masih open — dependensi Hari 10:** PR #18 (`day-9-export-csv` → `main`) masih open saat run ini (cek live 27 Nov 09.00 WIB), jadi PR Hari 10 dibuat bertumpuk ke `day-9-export-csv`, bukan ke `main`. Urutan merge: #18 dulu, baru PR Hari 10.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR redundan #10–#15 (dan putuskan nasib PR unslop #17); (2) merge PR #18 lalu PR Hari 10, atau beri tahu bila urutannya mau diubah; (3) tambah `.github/workflows/ci.yml` ke `main` lewat web UI (integrasi GitHub tidak bisa push file workflow); (4) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak.

---

## Hari 11 — Manajemen paket (packages) (28 Nov 2026)

- **Branch/PR:** `day-11-manajemen-paket` → `day-10-filter-parts-units` (PR Hari 9 #18 masih open dan PR Hari 10 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 10 (commit `0a59146`) karena isi Hari 9–10 belum di-merge ke mana pun.
- **Yang dikerjakan:**
  - `app/api/packages/route.ts`: tambah `POST` — memakai `validatePackage` baru (kode wajib + unik, 400 bila dilanggar); paket baru masuk ke depan store. `GET` tidak berubah: tetap mengembalikan SEMUA paket dalam satu halaman `{ message, data: Paginated<Package> }`, sama seperti `/getunit` untuk dropdown.
  - `app/api/packages/[id]/route.ts` (baru): `GET` by-id (404 bila tidak ada), `PUT` (validasi hasil gabungan; kode boleh dipertahankan sendiri lewat `excludeId`), `DELETE` — mengikuti pola `customer/[id]/route.ts` Hari 2.
  - `app/api/_validate.ts`: `validatePackage(body, excludeId?)` — `kode_packages` wajib diisi, unik di store tanpa peduli huruf besar/kecil dan spasi ujung (`"pkg-berkala-10k"` ditolak karena `PKG-BERKALA-10K` sudah ada).
  - Halaman `app/invoicing-service/packages/page.tsx` (baru): list paket memakai komponen bersama Hari 4 (`PageHeader`, `KpiCard`, `SearchBar`, `DataTable`, `Pagination`, `RowActions`) + `ConfirmDialog` untuk hapus (rollback bila gagal). Pencarian kode/nama, paginasi client-side pola Hari 10. KPI dari data: Total Paket, Paket Terpakai di Invoice, dan Invoice Memakai Paket — dihitung dari invoice yang sebenarnya (fetch `/invoice`), bukan hardcode.
  - Halaman `packages/create/page.tsx` dan `packages/edit/page.tsx` (baru): memakai `FormField` Hari 4; edit memakai `GET /packages/:id` dan dibungkus `Suspense` seperti `parts/edit`.
  - `app/lib/api-response.ts`: `extractApiErrorMessage` — form create/edit menampilkan pesan penolakan server (mis. kode duplikat) bukan pesan generik, supaya bisa diperbaiki langsung.
  - Tautan "Paket" ditambah di header dashboard invoicing (`app/invoicing-service/page.tsx`), di samping Unit/Pelanggan/Part/Laporan — supaya halaman baru bisa dijangkau tanpa mengetik URL.
  - `app/api/__tests__/packages.test.ts` (baru): 7 test — validasi kode wajib, duplikat (termasuk beda huruf/spasi), `excludeId` untuk PUT. `app/lib/__tests__/api-response.test.ts`: +4 test `extractApiErrorMessage` (pesan server, tanpa pesan, tanpa respons, tanpa error).
  - **Pembacaan `/packages` di `invoice/create` sudah benar sejak Hari 7** — roadmap Hari 11 menulis perbaikan itu masih diperlukan, tetapi `invoice/create` sudah memakai `parsePaginatedResponse` dan `invoice/edit` sudah membaca `response.data.data.data`; keduanya cocok dengan bentuk `{ message, data: Paginated<Package> }` yang dikembalikan `GET /packages`. Tidak ada perubahan di kedua form itu; dibuktikan smoke test (dropdown tetap mendapat 3 paket, halaman create invoice → 200).
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — **0 error, 0 warning**.
  - `npm test`: **105/105 PASS** (11 file; 94 lama + 7 baru packages + 4 baru api-response).
  - `npm run build`: sukses, **67/67 halaman** (64 lama + 3 halaman packages baru); route `/api/packages` dan `/api/packages/[id]` terdaftar.
  - Smoke test server prod lokal (port 3111): 4/4 halaman → 200 (`/invoicing-service/packages`, `/create`, `/edit?id=1`, dashboard); siklus API: `GET /api/packages` → 200 (3 paket, bentuk paginasi), `POST` kode baru → 201, `POST` duplikat (beda huruf) → 400 dengan pesan "sudah dipakai paket #4", `POST` kode kosong → 400, `GET /api/packages/4` → 200, `PUT` kode duplikat → 400, `PUT` ok → 200, `DELETE` → 200, `GET` setelah hapus → 404, `GET /api/packages/999` → 404, list kembali total 3; `/invoicing-service/invoice/create` → 200. Server dimatikan setelah pengujian (port 3111 bebas).
  - Prettier: hanya file yang disentuh Hari 11 yang diformat — kecuali `app/invoicing-service/page.tsx`, yang sempat terformat ulang seluruhnya oleh Prettier (365 baris noise) lalu dikembalikan dan hanya dua edit Hari 11 yang diterapkan ulang (+7 baris).
- **Catatan jujur:**
  - Hapus paket TIDAK ditolak bila paket masih dipakai invoice — invoice menyimpan salinan objek paketnya sendiri, jadi tampilannya tidak rusak. Sebagai gantinya list menampilkan jumlah pemakaian per paket dan dialog hapus memperingatkan bila paket masih dipakai invoice.
  - `GET /packages` sengaja tetap mengembalikan semua paket dalam satu halaman (bukan paginasi server `?page=`): katalog paket kecil dan endpoint ini juga dipakai sebagai dropdown form invoice — sama seperti `/getunit`. Bila katalog tumbuh melewati puluhan paket, endpoint ini perlu paginasi server seperti resource lain.
  - Halaman paket belum bisa diverifikasi klik-ketik di browser sungguhan (list, form create/edit, dialog hapus) — sama seperti halaman invoicing lain yang tertutup `RequireAuth`; logika API + validasi dibuktikan smoke test curl dan unit test.
  - Mock store tetap in-memory; paket yang dibuat hilang saat server restart.
- **PR Hari 9 (#18) dan PR Hari 10 — dependensi Hari 11:** PR #18 (`day-9-export-csv` → `main`) masih open saat run ini (cek live 28 Nov 09.00 WIB), dan PR Hari 10 belum terbentuk (create_branch gagal 3× pada 27 Nov). Karena itu PR Hari 11 dibuat bertumpuk ke `day-10-filter-parts-units`, bukan ke `main`. Urutan merge: #18 dulu, baru PR Hari 10, baru PR Hari 11. Retry push + PR Hari 10 dicoba lagi di run ini sebelum PR Hari 11.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR redundan #10–#15 (dan putuskan nasib PR unslop #17); (2) merge PR #18 lalu PR Hari 10 dan PR Hari 11, atau beri tahu bila urutannya mau diubah; (3) tambah `.github/workflows/ci.yml` ke `main` lewat web UI (integrasi GitHub tidak bisa push file workflow); (4) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak.

---

## Hari 12 — Halaman view untuk parts (29 Nov 2026)

- **Branch/PR:** `day-12-view-parts` → `day-11-manajemen-paket` (PR Hari 9 #18 dan PR Hari 10 #20 masih open; PR Hari 11 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 11 (commit `7022159`) karena isi Hari 9–11 belum di-merge ke mana pun.
- **Yang dikerjakan:**
  - Halaman `app/invoicing-service/parts/view/page.tsx` (baru): mengikuti pola `units/view` (Hari 4) dan `customers/view` (Hari 3) — tombol Kembali + Edit, loading spinner, error state dengan tombol kembali (bukan "Loading..." selamanya), dan `Suspense` seperti halaman view lain.
  - Detail part: part number/SKU (fallback `SKU-<id>` bila `part_number` null — sama seperti list), nama, merk, tipe kendaraan, harga komponen, biaya jasa, total biaya (formatIDR).
  - Daftar invoice yang memakai part ini: diambil dari `parts[]` mock `Invoice` (Hari 2), difilter client-side dari `/invoice?per_page=100`. Kolom: invoice, tanggal, unit (`units?.nopol` dengan guard), qty, status invoice (`StatusBadge` — union `InvoiceStatus`, bukan string bebas), status SPK, nilai baris, tautan Lihat ke `invoice/view`.
  - Ringkasan pemakaian (KpiCard, dihitung dari data): jumlah invoice memakai, total kuantitas terpakai, total nilai baris part.
  - `app/lib/part-view.ts` (baru): `invoicesUsingPart` + `summarizePartUsage` — logika murni yang bisa diuji. Menangani `parts` null/undefined di invoice lama dan baris tanpa `quantity`/`total_price` (dihitung 0, bukan NaN).
  - `app/lib/__tests__/part-view.test.ts` (baru): 8 test — pencocokan id_part, invoice tanpa parts, part ganda dalam satu invoice dihitung sekali, ringkasan kosong, baris tanpa quantity/total_price.
  - Aksi "Lihat" ditambah di menu kebab `RowActions` list parts (`parts/page.tsx`), supaya halaman view bisa dijangkau dari list tanpa mengetik URL.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — **0 error, 0 warning**.
  - `npm test`: **113/113 PASS** (12 file; 105 lama + 8 baru part-view).
  - `npm run build`: sukses, **68/68 halaman** (67 lama + 1 baru `/invoicing-service/parts/view`).
  - Smoke test server prod lokal (port 3112): halaman `/invoicing-service/parts/view?id=1` → 200, `/invoicing-service/parts` → 200; `GET /api/part/1` → 200 (Filter Oli Mesin Diesel HD), `GET /api/part/999` → 404, `GET /api/part/abc` → 404. Server dimatikan setelah pengujian (port 3112 bebas).
  - Prettier: hanya file yang disentuh Hari 12 yang diformat.
- **Catatan jujur:**
  - Tipe `Part` tidak punya field status — jadi tidak ada "status string bebas" yang perlu diperbaiki di part itu sendiri. Status yang ditampilkan di halaman ini (invoice/SPK) memakai union type lewat `StatusBadge`, sesuai maksud roadmap.
  - Bug "Invalid Date" yang disebut roadmap ada di `units/view` (tanggal jatuh tempo yang bisa kosong); `Part` tidak punya field tanggal, dan tanggal invoice di tabel dijaga dengan `invoice.tanggal ? formatDateId(...) : "-"` seperti `customers/view`.
  - Daftar invoice dibatasi 100 invoice terbaru (satu halaman `/invoice?per_page=100`, sama seperti `customers/view`); bila invoice melewati 100, pemakaian di invoice lama tidak tampil. Perlu loop semua halaman seperti `parts/page.tsx` bila katalog invoice membesar.
  - Halaman view belum bisa diverifikasi klik-ketik di browser sungguhan — sama seperti halaman invoicing lain yang tertutup `RequireAuth`; logika filter/ringkasan dibuktikan unit test dan API dibuktikan smoke test curl.
  - Mock store tetap in-memory; invoice yang memakai part hilang saat server restart.
- **PR Hari 11 — dependensi Hari 12:** retry push + PR Hari 11 di run ini GAGAL lagi — `create_branch day-11-manajemen-paket` gagal 3× ("service restarted", tanpa efek; branch tetap 404, auth GitHub tetap connected). Total 6× gagal sejak 28 Nov. Karena itu PR Hari 12 belum bisa dibuat (branch tujuannya belum ada); rencananya bertumpuk ke `day-11-manajemen-paket` begitu branch itu terbentuk. Urutan merge: #18 dulu, baru #20, baru PR Hari 11, baru PR Hari 12.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR redundan #10–#15 (dan putuskan nasib PR unslop #17); (2) merge PR #18 lalu #20 lalu PR Hari 11 dan PR Hari 12, atau beri tahu bila urutannya mau diubah; (3) tambah `.github/workflows/ci.yml` ke `main` lewat web UI (integrasi GitHub tidak bisa push file workflow); (4) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak.

---

## Hari 13 — Riwayat aktivitas invoicing (30 Nov 2026)

- **Branch/PR:** `day-13-riwayat-aktivitas` → `day-12-view-parts` (PR Hari 11 dan Hari 12 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 12 yang sudah di-rebase ke `main` terbaru (`ea17135`, berisi Hari 9 + Hari 10 + unslop + ci.yml setelah Dion me-merge #17/#18/#19/#20 pada 29 Nov 20.21 WIB).
- **Yang dikerjakan:**
  - `app/api/_store.ts`: log aktivitas in-memory di samping store (Hari 2) — `logActivity`, `getRecentActivity(limit)`, `clearActivityLog` (test), batas `MAX_ACTIVITY_ENTRIES = 100` supaya log tidak tumbuh tanpa batas. Entri: `{ waktu, aksi, entitas, id, ringkasan }`.
  - `app/lib/activity.ts` (baru): `activityTargetLabel` + `activitySummary` — logika murni yang bisa diuji. Nama tampilan per entitas: customer `nama_perusahaan`, unit `nopol`, part `nama_barang`, paket `kode_packages` (fallback `nama_paket`, lalu `#id`), invoice `#id` seperti di dashboard.
  - `app/api/aktivitas/route.ts` (baru): `GET /api/aktivitas?limit=` mengembalikan `{ message, data: ActivityEntry[] }` — 10 terbaru secara default, bukan paginasi.
  - 10 route invoicing mencatat setelah mutasi berhasil (bukan sebelum — validasi gagal dan 404 tidak masuk log): `POST` (buat) + `PUT` (ubah) + `DELETE` (hapus) untuk customer, unit, part, paket, invoice. `PUT /api/invoice/:id` membedakan perubahan status (Hari 6) sebagai aksi `ubah_status` dengan status barunya ("status invoice menjadi Lunas, status SPK menjadi Selesai"); edit biasa tetap `ubah`. Route `DELETE` mengambil item dulu untuk ringkasan, karena `removeById` hanya mengembalikan boolean — perilaku 404 tidak berubah.
  - Dashboard `app/invoicing-service/page.tsx`: seksi "Aktivitas Terakhir" di bawah tabel — 10 entri terbaru dengan ikon + warna per aksi, badge entitas, dan waktu format Indonesia (`formatDateTimeId`, baru di `app/lib/format.ts`). Muat ulang saat halaman dibuka, setelah hapus invoice dan setelah ubah status berhasil, plus tombol "Muat ulang" manual. Empty state ("Belum ada aktivitas") dan error state (API tidak terjangkau + tombol "Coba lagi").
  - `app/components/ActivityLogSection.tsx` di homepage TIDAK dipakai — komponen itu log portfolio statis (hardcode, bukan dari store); seksi dashboard dibangun dari data store yang sebenarnya, sesuai catatan roadmap.
  - Test baru: `app/api/__tests__/activity.test.ts` (5 test — urutan terbaru dulu, limit, waktu otomatis, batas 100 entri, clear) dan `app/lib/__tests__/activity.test.ts` (5 test — label tiap entitas, fallback paket, kalimat per aksi, detail ubah_status, label entitas); `format.test.ts` +2 test `formatDateTimeId`.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — **0 error, 0 warning**.
  - `npm test`: **125/125 PASS** (14 file; 113 lama + 5 baru store-activity + 5 baru lib-activity + 2 baru format).
  - `npm run build`: sukses, **69/69 halaman** (68 lama + 1 route baru `/api/aktivitas`).
  - Smoke test server prod lokal (port 3113): `POST /api/customer` → 201 lalu `GET /api/aktivitas` menampilkan "Customer ... dibuat"; `PUT /api/invoice/:id` ubah status → 200 dan log "diubah: status invoice menjadi Lunas"; `DELETE /api/part/:id` → 200 dan log "dihapus"; `GET /api/aktivitas?limit=2` → 2 entri; `POST /api/customer` tanpa nama → 400 dan TIDAK masuk log; dashboard `/invoicing-service` → 200. Server dimatikan setelah pengujian (port 3113 bebas).
  - Prettier: hanya file yang disentuh Hari 13 yang diformat.
- **Catatan jujur:**
  - Log sengaja in-memory dan hilang saat server restart — sama seperti mock store-nya. Seksi dashboard menuliskan itu secara eksplisit ("bukan riwayat permanen"); audit trail permanen masuk backlog setelah migrasi Laravel (lihat roadmap "Setelah Hari 30").
  - Aktivitas dari halaman lain (create/edit customer, unit, part, paket) baru muncul di dashboard setelah halaman dimuat ulang atau tombol "Muat ulang" ditekan — dashboard tidak memakai polling atau websocket.
  - Seksi aktivitas belum bisa diverifikasi klik-ketik di browser sungguhan — sama seperti halaman invoicing lain yang tertutup `RequireAuth`; logika ringkasan dibuktikan unit test dan endpoint dibuktikan smoke test curl.
  - `GET /api/aktivitas` tidak memakai paginasi server (log dibatasi 100 entri); bila log dipakai halaman lain dengan kebutuhan berbeda, `?limit=` sudah tersedia.
- **PR Hari 11 & Hari 12 — dependensi Hari 13:** Dion me-merge #17, #18, #19, dan #20 pada 29 Nov 20.21 WIB (main kini `ea17135`). PR #20 masih berstatus open di GitHub meski isinya sudah di main — merge dilakukan langsung lewat git (bukan tombol merge PR), jadi PR-nya perlu ditutup, bukan di-merge. Karena itu rantai Hari 11–13 di-rebase ke `main` terbaru di run ini (Hari 11: `7022159` → `10b5689`; Hari 12: `8cd6a31` → `9e2275c`, keduanya rebase bersih tanpa konflik). Retry push + PR Hari 11 di run ini GAGAL lagi — `create_branch day-11-manajemen-paket` gagal 3× ("service restarted", tanpa efek; branch tetap 404, auth GitHub tetap connected). Total 9× gagal sejak 28 Nov. Karena itu PR Hari 11, Hari 12, dan Hari 13 belum bisa dibuat; ketiganya direncanakan bertumpuk (`day-11` → `main`, `day-12` → `day-11`, `day-13` → `day-12`) begitu branch `day-11-manajemen-paket` terbentuk. Urutan merge yang disarankan: PR Hari 11 → PR Hari 12 → PR Hari 13.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR redundan #10–#15 dan #20 (isinya sudah di main); (2) merge PR Hari 11, lalu Hari 12, lalu Hari 13, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak.

---

## Hari 14 — Pengajuan-kredit memakai pola invoicing (1 Des 2026)

- **Branch/PR:** `day-14-pengajuan-pola-invoicing` → `day-13-riwayat-aktivitas` (PR Hari 11, Hari 12, dan Hari 13 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 13 (`bcd7c9f`); PR hari sebelumnya belum di-merge karena belum terbentuk, sesuai aturan body.
- **Yang dikerjakan:**
  - `app/lib/types.ts`: tipe `Kendaraan`/`Konsumen`/`Pinjaman` + `PinjamanStatus` ("Disetujui" | "Dalam Review") dipindahkan dari definisi lokal di `page.tsx`, `create/page.tsx`, dan `details/page.tsx` — satu-satunya definisi, pola yang sama dengan invoicing Hari 1.
  - `app/lib/credit-seed.ts` (baru): data awal kendaraan/konsumen/pinjaman (`SEED_*`) plus `FALLBACK_PINJAMAN` — satu sumber untuk mock store dan fallback list. Sebelumnya keduanya mendefinisikan data yang sama di dua tempat; isinya nyaris identik, tetapi fallback tidak mencantumkan `status`, sehingga pengajuan #2 tampil "Disetujui" di list padahal mock menyatakannya "Dalam Review" — inkonsistensi itu kini hilang.
  - `app/api/_creditStore.ts`: memakai tipe bersama + seed dari `credit-seed.ts`; alias `KendaraanItem`/`KonsumenItem`/`PinjamanItem` dipertahankan supaya route `app/api/{pinjaman,kendaraan,konsumen}/*` tidak berubah.
  - `app/pengajuan-kredit/page.tsx`: interface lokal + literal `FALLBACK_PINJAMAN` (±90 baris, termasuk NIK/nama contoh) dihapus; memakai `FALLBACK_PINJAMAN` dari seed. Fetch list sudah memakai `apiClient` + timeout 3500 + `isMounted` sejak main — tidak diubah.
  - `app/pengajuan-kredit/details/page.tsx`: interface lokal `DetailPinjaman` diganti tipe `Pinjaman` bersama.
  - `app/pengajuan-kredit/create/page.tsx`: interface subset `Kendaraan`/`Konsumen` diganti tipe bersama; fetch opsi kendaraan/konsumen kini memakai timeout 3500 + guard `isMounted` (pola yang sama dengan list); `apiClient.get("/sanctum/csrf-cookie")` diganti helper `fetchCsrfCookie()`.
  - `app/pengajuan-kredit/create-kendaraan/page.tsx` dan `create-konsumen/page.tsx`: `fetchCsrfCookie()` dipakai sebelum POST (create-kendaraan sebelumnya tidak memanggilnya — kini konsisten dengan dua form create lainnya).
  - `app/lib/api.ts`: mengekspor `isAxiosError` supaya halaman tidak perlu `import axios` langsung — grep `axios` di `app/pengajuan-kredit/` kini nol. Alur bisnis pengajuan (dealer, tenor, angsuran) tidak diubah.
  - Test baru: `app/lib/__tests__/credit-seed.test.ts` (3 test — fallback sama persis dengan isi awal mock store, setiap pengajuan punya status eksplisit termasuk #2 "Dalam Review", relasi kendaraan/konsumen merujuk seed).
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — **0 error, 0 warning**.
  - `npm test`: **128/128 PASS** (15 file; 125 lama + 3 baru credit-seed).
  - `npm run build`: sukses, **69/69 halaman** (tidak ada halaman baru).
  - Smoke test server prod lokal (port 3114): `GET /api/pinjaman` → 4 item dengan status; `GET /api/pinjaman/2` → "Dalam Review"; `GET /api/pinjaman/999` → 404; halaman `/pengajuan-kredit`, `/pengajuan-kredit/details?id=2`, `/pengajuan-kredit/create`, `/pengajuan-kredit/create-kendaraan`, `/pengajuan-kredit/create-konsumen` → 200; `POST /api/pinjaman` → 201 (id 5, status "Dalam Review", angsuran dihitung); `POST /api/kendaraan` → 201 (id 14). Server dimatikan setelah pengujian (port 3114 bebas).
  - Prettier: hanya file yang disentuh Hari 14 yang diformat (sebagian besar pemenggalan baris panjang yang memang belum mengikuti `.prettierrc`).
- **Catatan jujur:**
  - Hook `usePaginatedList` yang disebut roadmap ("pola Hari 1–2") ternyata tidak ada di repo — pola fetch yang benar-benar dipakai invoicing adalah fetch inline dengan `isMounted` + timeout + fallback (mis. `customers/page.tsx`), dan itulah yang disamakan hari ini; tidak dibuat hook baru supaya scope tidak membesar. `GET /api/pinjaman` mengembalikan array polos `{ status, data: [] }`, bukan bentuk paginasi — halaman list sudah menanganinya dan tidak diubah.
  - `axios.get/post` langsung yang disebut roadmap di `page.tsx:180`/`create/*` sudah tidak ada di main saat ini (sudah memakai `apiClient`); yang tersisa dan dibersihkan hari ini adalah `import axios` untuk `isAxiosError` dan pemanggilan CSRF mentah.
  - Data contoh di seed (nama, NIK, email) tetap data fiktif sandbox yang sudah ada di repo sejak awal — hanya dipindahkan, bukan data nyata.
  - Halaman pengajuan belum bisa diverifikasi klik-ketik di browser sungguhan — sama seperti halaman invoicing lain; logika seed dibuktikan unit test dan API dibuktikan smoke test curl.
  - `harga_kendaraan`/`down_payment`/`angsuran` tetap string di mock (konsisten dengan kontrak lama); konversi `Number()` sudah ada di halaman yang menghitung.
- **PR Hari 11–13 — dependensi Hari 14:** cek live GitHub di run ini tidak bisa diselesaikan — `list_pull_requests` gagal 3× ("service restarted", pola yang sama dengan kegagalan `create_branch` sejak 28 Nov); `github status` tetap `connected`/`authenticated`. Keadaan terakhir yang terverifikasi (30 Nov 09.00 WIB): main di `ea17135`, PR #10–#15 dan #20 open-redundan, PR Hari 11–13 belum terbentuk. Retry push + PR rantai Hari 11 → 12 → 13 → 14 dicoba setelah kode Hari 14 selesai — hasilnya dicatat di laporan run `hari-14.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR redundan #10–#15 dan #20 (isinya sudah di main); (2) merge PR Hari 11, lalu Hari 12, lalu Hari 13, lalu Hari 14, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak.

---

## Hari 15 — Route guard yang benar (2 Des 2026)

- **Branch/PR:** `day-15-route-guard-middleware` → `day-14-pengajuan-pola-invoicing` (PR Hari 11, Hari 12, Hari 13, dan Hari 14 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 14 (`40246b1`); PR hari sebelumnya belum di-merge karena belum terbentuk, sesuai aturan body.
- **Yang dikerjakan:**
  - `proxy.ts` (baru, root): guard server-side untuk `invoicing-service/*`, `auth-crud/*` (kecuali `login`/`register`/`callback`), dan `test-orbiz/admin/*` — tanpa cookie token, request diarahkan ke halaman login sebelum halaman sempat di-render. Roadmap menulis `middleware.ts`; file ini memakai `proxy.ts` karena Next 16.2 sudah menandai konvensi `middleware` sebagai deprecated (build dengan `middleware.ts` memunculkan peringatan itu; dengan `proxy.ts` peringatan hilang). Isi dan perilaku sama; yang berubah hanya nama file/fungsi.
  - `app/lib/route-guard.ts` (baru): logika guard murni yang bisa diuji — `isProtectedPath`, `isPublicAuthPath`, `requiredTokenCookies`, `loginPathFor`, `guardDecision`. Juga satu-satunya definisi key token (`AUTH_TOKEN_KEY` = `access_token`, `AUTH_USER_KEY`, `ORBIZ_TOKEN_KEY`) — `app/lib/api.ts` dan `authContext` kini mengimpor dari sini (sebelumnya key didefinisikan di `api.ts`).
  - `app/lib/api.ts`: helper cookie cermin `setCookieValue`/`clearCookieValue`/`setAuthCookie`/`clearAuthCookie` (max-age 30 hari, `SameSite=Lax`) dan ekspor ulang key dari `route-guard.ts`; interceptor 401 kini juga menghapus cookie cermin supaya middleware tidak lagi menganggap sesi masih ada setelah token dibersihkan.
  - `app/context/authContext.tsx`: `setAuth` menulis cookie cermin `access_token` bersamaan dengan `localStorage`; `logout` dan jalur data user rusak menghapus keduanya.
  - `app/test-orbiz/login/page.tsx` + `admin/page.tsx`: login menulis cookie cermin `tokenOrbiz`, logout menghapusnya — supaya `/test-orbiz/admin` ikut terjaga. Admin Orbiz memakai tokennya sendiri: `access_token` saja tidak cukup untuk masuk `/test-orbiz/admin` (konsisten dengan guard client di halaman itu), dan redirect-nya ke `/test-orbiz/login`, bukan `/auth-crud/login`.
  - `app/components/RequireAuth.tsx`: komentar diperbarui — kini lapisan kedua setelah `proxy.ts`, bukan lagi "sementara".
  - Test baru: `app/lib/__tests__/route-guard.test.ts` (12 test — rute dilindungi/publik, redirect tanpa token, cookie kosong, token Orbiz vs `access_token`, round-trip cookie).
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — **0 error, 0 warning**.
  - `npm test`: **140/140 PASS** (16 file; 128 lama + 12 baru route-guard).
  - `npm run build`: sukses, **69/69 halaman**; `ƒ Proxy (Middleware)` terdaftar, tanpa peringatan deprecasi.
  - Smoke test server prod lokal (port 3115): `/invoicing-service` tanpa cookie → 307 ke `/auth-crud/login`; dengan cookie `access_token` → 200; `/auth-crud` tanpa cookie → 307; `/auth-crud/login` dan `/auth-crud/register` tanpa cookie → 200; `/test-orbiz/admin` tanpa cookie → 307 ke `/test-orbiz/login`; dengan cookie `tokenOrbiz` → 200; dengan `access_token` saja → 307 ke `/test-orbiz/login`; `/` tanpa cookie → 200; login mock `admin@orbiz.com`/`admin123` → token, dipakai sebagai cookie → 200; login kredensial salah → 401.
  - Prettier: hanya file yang disentuh Hari 15 yang diformat (sebagian besar pemenggalan baris panjang yang memang belum mengikuti `.prettierrc`).
- **Catatan jujur:**
  - Guard ini memeriksa KEBERADAAN cookie token yang tidak kosong — bukan keabsahan kriptografis token. Cookie cermin sengaja BUKAN httpOnly (nilainya sama dengan yang sudah ada di `localStorage`); pemindahan ke httpOnly cookie + validasi token di server adalah pekerjaan migrasi Laravel, di luar 30 hari. Guard menutup lubang "buka URL langsung tanpa login", bukan menggantikan autentikasi server.
  - Route API mock (`/api/*`) tidak dijaga middleware — sengaja, sesuai desain sandbox; otorisasi per-aksi API masuk Hari 16/21.
  - Alur login di browser sungguhan (klik login → cookie tertulis → halaman terbuka) belum diuji klik-ketik; yang dibuktikan adalah rantai HTTP-nya (login mock → token → cookie → 200) dan unit test logika guard.
  - `proxy.ts` adalah nama konvensi Next 16; bila repo suatu hari turun ke Next 15 atau naik ke versi yang menghapus `proxy`, file ini yang disesuaikan.
- **PR Hari 11–14 — dependensi Hari 15:** cek live GitHub di run ini BERHASIL (MCP pulih): main masih di `ea17135`, PR open #8, #10–#15, #20 (semuanya redundan / Hermes, jangan di-merge); PR Hari 11–14 belum terbentuk. Retry push + PR rantai Hari 11 → 12 → 13 → 14 → 15 dicoba setelah kode Hari 15 selesai — hasilnya dicatat di laporan run `hari-15.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR redundan #10–#15 dan #20 (isinya sudah di main); (2) merge PR Hari 11, lalu Hari 12, Hari 13, Hari 14, lalu Hari 15, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak.

---

## Hari 16 — Peran pengguna sederhana (3 Des 2026)

- **Branch/PR:** `day-16-peran-pengguna` → `day-15-route-guard-middleware` (PR Hari 11–15 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 15 (`21bd2e3`); PR hari sebelumnya belum di-merge karena belum terbentuk, sesuai aturan body. Default yang dipakai (sesuai kesepakatan pra-run 2 Des): akun user biasa `user@orbiz.com`, login apa pun yang bukan admin otomatis mendapat peran `user`, nama tampilan disamakan antar endpoint.
- **Yang dikerjakan:**
  - `app/lib/roles.ts` (baru): satu-satunya definisi peran — `UserRole = "admin" | "user"`, `canManage` (create/edit/delete, hanya admin), `canChangeInvoiceStatus` (admin dan user), `normalizeRole` (field `role` yang valid dipakai; sesi lama tanpa `role` diturunkan dari email — hanya `admin@orbiz.com` yang jadi admin), `resolveRoleFromToken`, `isStatusOnlyInvoiceUpdate` (body PUT invoice yang hanya berisi `status_invoice`/`status_spk`).
  - `app/api/_auth.ts` (baru): penegakan peran di route mock — `getRoleFromRequest`, `getSessionUserFromRequest`, `denyUnlessManage` (tanpa token → 401, peran user → 403), `denyUnlessInvoiceWrite` (update status saja lolos untuk user; edit field lain hanya admin).
  - `app/api/orbiz/login/route.ts`: akun demo kedua `user@orbiz.com` / `user123` (peran `user`, token sendiri); respons login kini menyertakan `role`. Token admin tetap `mock-token-orbiz-12345` supaya sesi dan test lama tidak berubah.
  - `app/api/me/route.ts` dan `app/api/orbiz/me/route.ts`: user dikembalikan berdasarkan token (bukan lagi hardcode satu user) — `Admin Orbiz`/`admin` dan `User Orbiz`/`user`, bentuk respons `{ user }` yang sama di kedua endpoint. `/api/orbiz/me` yang sebelumnya tanpa cek token kini menolak token yang tidak dikenal dengan 401, sama seperti `/api/me`.
  - `app/context/authContext.tsx`: tipe `User` mendapat field `role`; `setAuth` dan pembacaan sesi tersimpan menormalisasi peran lewat `normalizeRole` (sesi lama tetap jalan).
  - `app/components/RequireAuth.tsx` + `app/lib/route-guard.ts`: halaman `create`/`edit` hanya untuk admin — `isWriteRoute`/`parentListPath` pindah ke `route-guard.ts` (murni, bisa diuji); user biasa yang membuka URL create/edit langsung diarahkan ke list induknya dan form tidak sempat ter-render. Berlaku untuk seluruh halaman create/edit di bawah kedua layout (10 halaman invoicing + 2 halaman auth-crud).
  - UI: tombol create dan aksi edit/hapus disembunyikan untuk user di dashboard invoicing, list customers/parts/units/packages, keempat halaman view, dan daftar artikel auth-crud. Aksi ubah status invoice (tabel dashboard, tombol "Tandai Lunas" di invoice/view) tetap tampil untuk user.
  - API tulis dijaga di 18 titik: POST koleksi + PUT/DELETE per-id untuk customer, part, unit, invoice, packages, dan article (`/api/article` = auth-crud). GET tetap terbuka untuk semua peran yang login. PUT invoice memakai aturan status-only.
  - Halaman login menampilkan kedua akun demo beserta perannya.
  - Test baru: `app/lib/__tests__/roles.test.ts` (10 test), `app/api/__tests__/role-guard.test.ts` (9 test), +3 test rute tulis di `route-guard.test.ts`.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — **0 error, 0 warning**.
  - `npm test`: **162/162 PASS** (18 file; 140 lama + 22 baru).
  - `npm run build`: sukses, **69/69 halaman**.
  - Smoke test server prod lokal (port 3116, 24 cek, semua sesuai harapan): login admin → token admin + `role: admin`; login user → token sendiri + `role: user`; login salah dan admin-dengan-password-user → 401; `/api/me` dan `/api/orbiz/me` mengembalikan user yang sama per token (nama + peran), tanpa token → 401; `POST /api/part` user → 403, tanpa token → 401, admin → 201 (id 6); `PUT`/`DELETE part/6` user → 403, admin → 200 lalu `GET` → 404; `GET /api/customer` dengan token user → 200; `PUT /api/invoice/1` status-only user → 200, status+harga user → 403, transisi mundur user → 400; `POST /api/article` user → 403, admin → 201 (id 4) lalu `DELETE` admin → 200; `/invoicing-service/parts` dengan cookie user → 200, tanpa cookie → 307. Data tes (part id 6, artikel id 4) dihapus lagi setelah pengujian. Server dimatikan setelah pengujian (port 3116 bebas).
  - Prettier: hanya file yang disentuh Hari 16 yang diformat; tsc/lint/test diulang bersih setelah format.
- **Catatan jujur:**
  - Peran dikenali dari NILAI token mock (bukan validasi kriptografis) — sama seperti guard Hari 15, ini otorisasi mock, bukan keamanan sungguhan; peran yang dikelola backend dan token httpOnly tetap pekerjaan migrasi Laravel (di luar 30 hari).
  - Sesi test-orbiz (`tokenOrbiz`) tidak ikut aturan peran — admin test-orbiz adalah sesi terpisah (Hari 15) dan tidak disentuh hari ini.
  - Blokir route create/edit di client mengandalkan segmen path `create`/`edit` — halaman tulis baru di bawah kedua layout otomatis terlindungi, tetapi bila suatu hari ada halaman tulis yang segmennya bukan itu, guard ini tidak menangkapnya (penegakan API tetap menangkapnya dengan 401/403).
  - Alur di browser sungguhan (login sebagai user → tombol hilang → buka URL edit → redirect) belum diuji klik-ketik; yang dibuktikan adalah rantai HTTP-nya (login → token → peran → 403/200) dan unit test logika peran/guard.
- **PR Hari 11–15 — dependensi Hari 16:** cek live GitHub di run ini BERHASIL: main masih di `ea17135`, PR open #8, #10–#15, #20 (semuanya redundan / Hermes, jangan di-merge); PR Hari 11–15 belum terbentuk. Retry push + PR rantai Hari 11 → 12 → 13 → 14 → 15 → 16 dicoba setelah kode Hari 16 selesai — hasilnya dicatat di laporan run `hari-16.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR redundan #10–#15 dan #20 (isinya sudah di main); (2) merge PR Hari 11, lalu Hari 12, Hari 13, Hari 14, Hari 15, lalu Hari 16, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak; (4) setujui/tolak default Hari 16 — akun user biasa `user@orbiz.com` / `user123` dan aturan "bukan admin = user" (bisa diubah sebelum merge lewat PR).

---

## Hari 17 — Persiapan Laravel 1: kontrak respons tertulis (4 Des 2026)

- **Branch/PR:** `day-17-kontrak-respons` → `day-16-peran-pengguna` (PR Hari 11–16 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 16 (`85134fd`); PR hari sebelumnya belum di-merge karena belum terbentuk, sesuai aturan body.
- **Yang dikerjakan:**
  - `docs/openapi.yaml` (baru, ~2.000 baris, OpenAPI 3.0.3): spesifikasi kontrak untuk `customer`, `part`, `unit`, `invoice`, `packages`, `pinjaman`, `kendaraan`, `konsumen` + `/aktivitas`, alias lama `/getcustomer|getparts|getunit`, dan auth (`POST /orbiz/login`, `GET /me`, `GET /orbiz/me`) — 21 path, ditulis dari route `app/api/` yang benar-benar ada, bukan dari tebakan. Amplop Hari 2 (`{ message, data: Paginated<T> }` / `{ message, data: T }` / error `{ message }` + 400/401/403/404), aturan peran (401 tanpa token, 403 peran user, kecuali PUT invoice status-only), peta transisi status (invoice `Pending → Lunas`, SPK `Pending → Dalam Pengerjaan → Selesai`), validasi tiap resource beserta pesan error persisnya, dan perilaku default POST invoice (status default, normalisasi `id_part`, fallback `harga`/`units`).
  - `docs/ARCHITECTURE.md` (baru): gambaran repo, alur data (halaman → `apiClient` → mock `/api` vs Laravel), dan bagian "Kontrak API & dua mode" — dua dunia AUDIT.md §4.1, env yang mengaturnya, 6 aturan yang mengikat kedua mode, daftar perilaku mock yang JANGAN ditiru Laravel (fallback unit pertama, harga default 1.500.000, hapus paket yang dipakai invoice, POST kredit tanpa cek token, field uang kredit sebagai string, status unit boolean-vs-number, token mock tanpa expiry), checklist halaman baru, keputusan yang sudah diambil, dan yang sengaja belum diputuskan.
  - Koreksi temuan saat menulis: stub `docs/openapi.yaml` (satu endpoint fiktif `POST /api/v1/ui`) ternyata SUDAH dihapus di main `fe33cc5` (25 Nov) — jadi file ini dibuat baru, bukan menggantikan stub yang masih ada. `docs/ARCHITECTURE.md` juga belum pernah ada di repo.
  - Divergensi terbesar yang didokumentasikan (bukan disembunyikan): endpoint pengajuan-kredit (`/pinjaman`, `/kendaraan`, `/konsumen`) masih memakai amplop lama `{ status: "success" | "error", data: [...] }` array polos tanpa paginasi, dan POST ketiganya tidak memeriksa token — target migrasi adalah amplop Hari 2 + Bearer wajib; penyeragamannya pekerjaan lanjutan.
- **Verifikasi:**
  - Skrip cek silang `docs/openapi.yaml` vs code (PyYAML + perbandingan otomatis): YAML valid; 21 path di spec semuanya ada sebagai route dan tidak ada route invoicing/kredit/auth yang terlewat; 50 `$ref` semuanya resolve; 11 skema (Customer, Unit, Part, Package, Invoice, InvoicePart, PackageItem, Kendaraan, Konsumen, Pinjaman, ActivityEntry) cocok PERSIS dengan `app/lib/types.ts` — nama field maupun field wajib — dan `SessionUser` cocok dengan `DemoSessionUser` di `app/api/_auth.ts`. Dua kesalahan sintaks YAML ditemukan dan diperbaiki saat pengecekan (deskripsi berisi `: ` tanpa kutip). Endpoint di luar cakupan (`/article`, `/books`, `/users`, `/register`, `/bcaregister`, `/sanctum/csrf-cookie`, `/auth/.../redirect`) sengaja tidak didokumentasikan dan dicatat di spec.
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — 0 error, 0 warning.
  - `npm test`: 162/162 PASS (tidak ada test baru — hari ini hanya dokumen; tidak ada code yang berubah).
  - `npm run build`: sukses, 69/69 halaman.
  - Smoke test server prod lokal (port 3117): `GET /api/customer?page=1&per_page=2` → 200 bentuk Paginated (`total: 5`, `data` 2 item); `GET /api/packages` → 200 satu halaman berisi 3 paket; `GET /api/pinjaman` → 200 amplop lama `{ status: "success", data: [...] }`; `GET /api/aktivitas?limit=3` → 200 array; `POST /api/orbiz/login` kredensial salah → 401; `GET /api/customer/999` → 404 — semuanya sesuai spec. Server dimatikan setelah pengujian (port 3117 bebas).
  - Prettier: hanya file yang disentuh Hari 17 yang diformat (dua dokumen baru); tsc/lint/test diulang bersih setelah format.
- **Catatan jujur:**
  - Dokumen ini hanya sebagus code saat ditulis — bila route berubah tanpa memperbarui spec, spec jadi bohong. Aturan "ubah kontrak → perbarui spec di PR yang sama" ditulis di `docs/ARCHITECTURE.md` sebagai penangkalnya; tidak ada cek otomatis di CI yang memaksa aturan itu (cek silang hari ini berupa skrip sekali pakai di `/tmp`, bukan test repo).
  - Validasi skema OpenAPI hanya sebatas parse YAML + cek `$ref` dan kecocokan field — bukan validasi formal dengan `openapi-spec-validator` atau Swagger (tidak tersedia offline di VM ini).
  - Alur di browser sungguhan tidak relevan hari ini (tidak ada perubahan UI/code); yang dibuktikan adalah bentuk respons HTTP-nya lewat curl.
- **PR Hari 11–16 — dependensi Hari 17:** cek live GitHub di run ini: main masih di `ea17135`, PR open #8, #10–#15, #20 (semuanya redundan / Hermes, jangan di-merge); PR Hari 11–16 belum terbentuk. Retry push + PR rantai Hari 11 → 12 → 13 → 14 → 15 → 16 dicoba setelah kode Hari 17 selesai — hasilnya dicatat di laporan run `hari-17.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR redundan #10–#15 dan #20 (isinya sudah di main); (2) merge PR Hari 11, lalu Hari 12, Hari 13, Hari 14, Hari 15, lalu Hari 16, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak; (4) setujui/tolak default Hari 16 — akun user biasa `user@orbiz.com` / `user123` dan aturan "bukan admin = user" (bisa diubah sebelum merge lewat PR); (5) putuskan kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 — sebelum atau selama migrasi Laravel.

---

## Hari 18 — Hapus URL backend hardcode (5 Des 2026)

- **Branch/PR:** `day-18-hapus-url-hardcode` → `day-17-kontrak-respons` (PR Hari 11–17 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 17 (`9a84c63`); PR hari sebelumnya belum di-merge karena belum terbentuk, sesuai aturan body.
- **Yang dikerjakan:**
  - Koreksi cakupan vs roadmap: referensi baris di AUDIT.md sudah kedaluwarsa. `app/users/page.tsx` dan `app/users/detail/page.tsx` SUDAH memakai `apiClient` (tidak ada lagi `https://api.dionsubaktiar.site` di `app/` — grep nol hasil); `app/components/createModal.tsx` dan `profile.tsx` sudah tidak ada (diganti `CreateUserModal.tsx`/`ProfileCard.tsx` + `FloatingActionButton` di Hari 4); `app/pengajuan-kredit/*` sudah memakai `apiClient` + `fetchCsrfCookie()` sejak Hari 14; `app/test-orbiz/*` sudah memakai `apiClient`. Jadi yang tersisa dan dikerjakan hari ini adalah ujung-ujung yang masih memakai `axios` langsung dan idiom CSRF mentah.
  - Hapus `import axios from "axios"` di 8 file — hanya dipakai untuk `axios.isAxiosError` — diganti `isAxiosError` yang diekspor dari `@/app/lib/api` (Hari 14): `app/auth-crud/{create,edit,login,register}/page.tsx`, `app/components/{CreateUserModal,ProfileCard}.tsx`, `app/test-orbiz/{admin,login}/page.tsx`.
  - Samakan pemanggilan CSRF ke helper `fetchCsrfCookie()` (memakai `NEXT_PUBLIC_SANCTUM_URL`, bukan base URL API): `auth-crud/create`, `edit`, `register` sebelumnya memakai `apiClient.get("/sanctum/csrf-cookie")` mentah — diganti helper; `test-orbiz/page.tsx` (like buku) juga disamakan. Tambah `fetchCsrfCookie()` sebelum POST login di `auth-crud/login` (alur Sanctum: ambil cookie CSRF dulu, baru login) dan sebelum DELETE artikel di `auth-crud/page.tsx`.
  - Test baru `app/lib/__tests__/no-hardcoded-urls.test.ts` (1 test): memindai seluruh `app/` (di luar `__tests__` dan `app/lib/api.ts`) dan gagal bila ada import `axios` langsung, pemakaian `axios.get/post/...` langsung, URL `api.dionsubaktiar.site` atau `localhost:8000`, atau ambil CSRF mentah lewat `apiClient`. Uji negatif: file pelanggaran sementara membuat test ini merah, lalu dihapus lagi.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — 0 error, 0 warning.
  - `npm test`: **163/163 PASS** (19 file; 162 lama + 1 baru).
  - `npm run build`: sukses, **69/69 halaman**.
  - Smoke test server prod lokal (port 3118, 8 cek): `GET /api/sanctum/csrf-cookie` → 200 + cookie `XSRF-TOKEN`; login salah → 401; login admin demo (setelah CSRF) → 200 + token `role: admin`; `POST /api/article` admin → 201 (id 4); `DELETE /api/article/4` admin → 200 lalu `GET` → 404; halaman `/auth-crud/login`, `/auth-crud/register`, `/test-orbiz/login`, `/test-orbiz`, `/users` → 200; `POST /api/register` → 201. Data tes (artikel id 4) dihapus lagi setelah pengujian. Server dimatikan setelah pengujian (port 3118 bebas).
  - Diff sengaja dijaga minimal (10 file, 33+/30-): `prettier --write` pada file-file ini sempat memformat ulang ~150 baris yang tidak terkait (file-file itu belum pernah diformat sejak Hari 7 menunda `chore: format` repo menyeluruh), jadi format ulang itu dibatalkan dan hanya edit substansi yang dipertahankan.
- **Catatan jujur:**
  - `fetchCsrfCookie()` TIDAK ditambahkan ke semua tulis: invoicing-service, `POST/PUT/DELETE /users`, dan tulis test-orbiz (`/books`, `/books/likes`) tetap tanpa panggilan CSRF — roadmap hanya meminta auth-crud dan pengajuan-kredit, dan mock API tidak memeriksa CSRF. Keputusan menambahkannya ke semua tulis (atau tidak) adalah bagian penyelarasan Hari 21.
  - Login test-orbiz (`/test-orbiz/login`) juga belum memanggil `fetchCsrfCookie()` sebelum POST login — sesi `tokenOrbiz` terpisah dan penyelarasan token dijadwalkan Hari 21.
  - Penegakan aturan hari ini lewat test Vitest (jalan di `npm test` yang sudah dijalankan CI), bukan lewat langkah grep di `.github/workflows/ci.yml` — file workflow tidak bisa diubah lewat integrasi GitHub (403), jadi langkah grep di CI masih menunggu Dion menambahkannya lewat browser.
  - Alur di browser sungguhan (klik login → buat artikel → hapus) belum diuji klik-ketik; yang dibuktikan adalah rantai HTTP-nya (CSRF → login → tulis → hapus) dan unit test penegak aturannya.
- **PR Hari 11–17 — dependensi Hari 18:** cek live GitHub di run ini: main masih di `ea17135`, PR open #8, #10–#15, #20 (semuanya redundan / Hermes, jangan di-merge); PR Hari 11–17 belum terbentuk. Retry push + PR rantai Hari 11 → 12 → 13 → 14 → 15 → 16 → 17 dicoba setelah kode Hari 18 selesai — hasilnya dicatat di laporan run `hari-18.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR redundan #10–#15 dan #20 (isinya sudah di main); (2) merge PR Hari 11, lalu Hari 12, Hari 13, Hari 14, Hari 15, lalu Hari 16, lalu Hari 17, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak; (4) setujui/tolak default Hari 16 — akun user biasa `user@orbiz.com` / `user123` dan aturan "bukan admin = user" (bisa diubah sebelum merge lewat PR); (5) putuskan kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 — sebelum atau selama migrasi Laravel; (6) tambah langkah grep penegak Hari 18 ke `.github/workflows/ci.yml` lewat browser (file workflow tidak bisa di-push lewat integrasi).

---

## Hari 19 — MiniPlayground & navigasi sandbox (6 Des 2026)

- **Branch/PR:** `day-19-miniplayground-invoicing` → `day-18-hapus-url-hardcode` (PR Hari 12–18 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 18 (`4da4c94`); PR hari sebelumnya belum di-merge karena belum terbentuk, sesuai aturan body.
- **Yang dikerjakan:**
  - Koreksi cakupan vs roadmap: referensi baris di AUDIT.md sudah kedaluwarsa. Entry invoicing SUDAH ada di `MiniPlayground.tsx` sejak Hermes (`4ea2ec6`, 19 Nov — "Sistem Invoicing & Faktur", kategori "Fintech Engine", path `/invoicing-service`), jadi tidak diduplikasi. Yang benar-benar tersisa dari scope Hari 19: (1) tidak ada konsep `isNew` di file ini — ditambahkan `isNew?: boolean` pada tipe `SandboxProject`, diisi `isNew: true` pada entri invoicing, dan di-render sebagai lencana "Baru" di samping pil kategori; (2) tidak ada label "Next.js 14" di mana pun di repo (grep nol hasil — footer kartu yang disebut roadmap sudah hilang pada revamp unslop, dan `package.json` memakai `next ^16.2.10`), jadi tidak ada yang perlu diganti.
  - Nama/kategori entri invoicing TIDAK diubah mengikuti roadmap ("Invoicing & Billing Sandbox" / kategori "Invoicing"): kategori yang ada adalah pil filter ("Fintech Engine", "CRUD & State", "External API", "Interactive") dan kategori "Invoicing" tidak ada di daftar filter — mengubahnya akan merusak filter. Keputusan ini dicatat, bukan diam-diam.
  - Cek konsistensi nav (manual + test): `Navbar.tsx:24` menautkan "Invoicing" → `/invoicing-service`, sama dengan MiniPlayground; keenam `path` di MiniPlayground semuanya mengarah ke direktori rute yang ada (`invoicing-service`, `simulasi-cicilan`, `pengajuan-kredit`, `pokeapi`, `auth-crud`, `bmi`) — tidak ada link mati.
  - Test baru `app/lib/__tests__/mini-playground.test.ts` (4 test): entri invoicing terdaftar dengan path + `isNew`, semua path MiniPlayground mengarah ke rute yang ada, tidak ada "Next.js 14" (dan `next` di `package.json` mayor 16), Navbar menunjuk ke rute invoicing yang sama. Uji negatif: menghapus `isNew` dari entri invoicing membuat test pertama merah, lalu dikembalikan.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — 0 error, 0 warning.
  - `npm test`: **167/167 PASS** (20 file; 163 lama + 4 baru).
  - `npm run build`: sukses, **69/69 halaman**.
  - Smoke test server prod lokal (port 3119): `GET /` → 200 dan HTML-nya memuat kartu "Sistem Invoicing & Faktur" beserta lencana "Baru"; `GET /invoicing-service` tanpa token → redirect ke `/auth-crud/login` (guard Hari 15 bekerja). Server dimatikan setelah pengujian (port 3119 bebas).
  - Prettier: hanya file yang disentuh Hari 19 yang diformat; diff dijaga minimal (3 file).
- **Catatan jujur:**
  - Perubahan hari ini kecil karena sebagian besar scope Hari 19 sudah dikerjakan di luar roadmap (Hermes) — yang tersisa hanyalah lencana "Baru" + penegakan lewat test. Ini dicatat apa adanya, bukan dibesar-besarkan.
  - Alur di browser sungguhan (klik kartu invoicing dari homepage → sampai di dashboard setelah login) belum diuji klik-ketik; yang dibuktikan adalah HTML homepage memuat kartu + link, dan guard mengarahkan pengguna belum login ke halaman login.
- **PR Hari 12–18 — dependensi Hari 19:** cek live GitHub di run ini: main kini di `a95b816` (PR #21 Hari 11 di-merge Dion 6 Des 07.57 WIB); PR open hanya #8 (Hermes). PR Hari 12–18 belum terbentuk. Retry push + PR rantai Hari 12 → 13 → 14 → 15 → 16 → 17 → 18 → 19 dicoba setelah kode Hari 19 selesai — hasilnya dicatat di laporan run `hari-19.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR #8 (Hermes, isinya sudah tidak relevan — main sudah jauh di depan); (2) merge rantai Hari 12–19 begitu terbentuk, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak; (4) setujui/tolak default Hari 16 — akun user biasa `user@orbiz.com` / `user123` dan aturan "bukan admin = user" (bisa diubah sebelum merge lewat PR); (5) putuskan kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 — sebelum atau selama migrasi Laravel; (6) tambah langkah grep penegak Hari 18 ke `.github/workflows/ci.yml` lewat browser (file workflow tidak bisa di-push lewat integrasi).

---

## Hari 20 — Pembersihan dead code & docs (7 Des 2026)

- **Branch/PR:** `day-20-dead-code-docs` → `day-19-miniplayground-invoicing` (PR Hari 12–19 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 19 (`1042cda`); PR hari sebelumnya belum di-merge karena belum terbentuk, sesuai aturan body.
- **Yang dikerjakan:**
  - Koreksi cakupan vs roadmap: sebagian besar daftar hapus Hari 20 sudah tidak ada sejak `fe33cc5` ("refactor: clean up repo slop", 25 Nov) — `src/` (`FeatureView.jsx`, `core_style.css`, `git_style.css`), `server/router/feature_handler.py`, `types/types.ts`, `deploy/deployment.yaml`, `twoColumns.tsx` / `twoColumnNusantara.tsx`, `app/components/profile.tsx`, blok komentar mati di `invoice/create/page.tsx:76-103`, dan stub `docs/` (`docs/` kini hanya berisi `ARCHITECTURE.md`, `SPRINT_SUMMARY.md`, `openapi.yaml`) — semuanya diverifikasi tidak ada lewat `ls`/`grep`, jadi tidak ada yang dihapus untuk itu dan tidak ada yang perlu diarsipkan ke `docs/archive/`.
  - `EnhancedHero.tsx` TIDAK dihapus: komponen hidup (169 baris, 0 baris terkomentari) yang dipakai `app/page.tsx` — sudah diperbaiki Hermes (`b7bad5b`), bukan lagi file terkomentari seperti yang ditulis AUDIT.md.
  - Yang benar-benar dihapus hari ini (diverifikasi mati lewat grep sebelum dihapus): (1) `app/api/auth/[provider]/redirect/route.ts` — stub OAuth yang redirect ke `/auth-crud/callback?token=mock-token-orbiz-12345` (token mock hardcode); satu-satunya pemakainya, `loginWithOAuth` di `app/context/authContext.tsx`, tidak pernah dipanggil UI mana pun (tidak ada tombol Google/GitHub di halaman login), jadi fungsi itu ikut dihapus dari tipe konteks + provider; (2) `public/assets/images/profile.png` (227 KB) — aset tanpa satu pun referensi di repo (berbeda dengan `emptyprofile.png` yang dipakai `pokeapi`).
  - Semua modul `app/lib/` dan semua route `app/api/` lain diverifikasi masih dipakai (paling sedikit 1 pemanggil; `API_BASE_URL`/`SANCTUM_URL` dipakai di dalam `app/lib/api.ts` sendiri; `/sanctum/csrf-cookie` dipakai `fetchCsrfCookie()`; `activityTargetLabel`/`escapeCsvCell` dipakai internal + diuji) — tidak ada yang dihapus dari sana.
  - Perbaiki `docs/ARCHITECTURE.md`: dua penyebutan hook `usePaginatedList` yang tidak pernah ada diganti pola sebenarnya (fetch inline `isMounted` + timeout + fallback), dengan catatan penjelasan — sesuai catatan Hari 14.
  - Test baru `app/lib/__tests__/dead-code.test.ts` (2 test): path yang dihapus tetap tidak ada, dan tidak ada file `app/` yang menyebut nama mati (`loginWithOAuth`, `/api/auth/`, `usePaginatedList`). Uji negatif: file pelanggaran sementara membuat test merah, lalu dihapus lagi.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih (catatan: artefak lama `.next/types/validator.ts` sempat error karena masih merujuk route yang dihapus — `.next` dihapus lalu typecheck hijau; `.next` memang gitignored, bukan kode sumber).
  - `npm run lint`: exit 0 — 0 error, 0 warning.
  - `npm test`: **169/169 PASS** (21 file; 167 lama + 2 baru).
  - `npm run build`: sukses, **69/69 halaman**.
  - Smoke test server prod lokal (port 3120): `GET /` → 200 (homepage + EnhancedHero utuh); `GET /auth-crud/login` → 200; `GET /api/auth/google/redirect` → 404 (route memang sudah tidak ada); `GET /invoicing-service` tanpa token → 307 ke login (guard Hari 15 tetap jalan). Server dimatikan setelah pengujian (port 3120 bebas).
  - Diff dijaga minimal (6 file: 2 hapus, 2 edit, 1 test baru, 1 seksi SPRINT_SUMMARY).
- **Catatan jujur:**
  - Perubahan hari ini kecil dan sebagian besar berupa koreksi cakupan: daftar hapus roadmap sudah dikerjakan duluan oleh pembersihan `fe33cc5`. Ini dicatat apa adanya.
  - Penghapusan `loginWithOAuth` + route OAuth stub berarti login Google/GitHub mock resmi tidak ada lagi — itu memang sengaja: OAuth penuh (Socialite) sudah dinyatakan di luar 30 hari, dan stub yang mengembalikan token mock hardcode lebih berbahaya daripada berguna. Bila Dion mau OAuth sungguhan, itu pekerjaan migrasi Laravel, bukan mengembalikan stub ini.
  - Alur login biasa (email/password) tidak disentuh dan tidak diuji ulang end-to-end hari ini; yang dibuktikan adalah halaman login tetap 200 dan guard tetap redirect.
- **PR Hari 12–19 — dependensi Hari 20:** cek live GitHub di run ini: main masih di `a95b816` (PR #21 Hari 11 sudah di-merge); PR open hanya #8 (Hermes). PR Hari 12–19 belum terbentuk. Retry push + PR rantai Hari 12 → 13 → 14 → 15 → 16 → 17 → 18 → 19 → 20 dicoba setelah kode Hari 20 selesai — hasilnya dicatat di laporan run `hari-20.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR #8 (Hermes, isinya sudah tidak relevan — main sudah jauh di depan); (2) merge rantai Hari 12–20 begitu terbentuk, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak; (4) setujui/tolak default Hari 16 — akun user biasa `user@orbiz.com` / `user123` dan aturan "bukan admin = user" (bisa diubah sebelum merge lewat PR); (5) putuskan kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 — sebelum atau selama migrasi Laravel; (6) tambah langkah grep penegak Hari 18 ke `.github/workflows/ci.yml` lewat browser (file workflow tidak bisa di-push lewat integrasi).

---

## Hari 21 — Penyelarasan auth-crud & test-orbiz (8 Des 2026)

- **Branch/PR:** `day-21-auth-crud-orbiz` → `day-20-dead-code-docs` (PR Hari 12–20 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 20 (`e01ad73`); PR hari sebelumnya belum di-merge karena belum terbentuk, sesuai aturan body.
- **Yang dikerjakan:**
  - Koreksi cakupan vs roadmap: tiga dari lima butir Hari 21 ternyata sudah dikerjakan hari-hari sebelumnya — `POST /api/orbiz/login` sudah membaca body dan menolak kredensial kosong/salah (400/401) sejak Hari 5/16; `/api/me` dan `/api/orbiz/me` sudah mengembalikan user yang sama lewat `app/api/_auth.ts` sejak Hari 16; `console.log("Using token:", ...)` di `app/test-orbiz/admin/page.tsx` sudah tidak ada. Semuanya diverifikasi lewat grep/baca file, bukan asumsi — jadi tidak dikerjakan ulang.
  - Yang benar-benar dikerjakan hari ini:
    1. **Satu pasang key token:** `tokenOrbiz`/`userOrbiz` (dan konstanta `ORBIZ_TOKEN_KEY`) dihapus dari seluruh `app/` — `app/lib/route-guard.ts` (kini `requiredTokenCookies()` selalu mengembalikan `[AUTH_TOKEN_KEY]`), `app/lib/api.ts` (hapus re-export), `app/test-orbiz/login/page.tsx` (kini memakai `useAuth().setAuth(user, token)` + `fetchCsrfCookie()` sebelum POST, sama seperti login auth-crud), dan `app/test-orbiz/admin/page.tsx` (baca `access_token` + `authUser` JSON; logout menghapus key yang disatukan). Halaman login tetap terpisah (`/auth-crud/login` vs `/test-orbiz/login`) — yang disatukan hanya key token/sesinya.
    2. **Token CSRF acak:** `app/api/_csrf.ts` (baru) — `GET /api/sanctum/csrf-cookie` kini mengembalikan token `randomUUID()` yang dibuat sekali per masa hidup proses server, bukan lagi nilai tetap `"mock-csrf-token"` yang bisa ditebak. Tetap mock: tidak ada route yang memvalidasi token ini (lihat `docs/ARCHITECTURE.md`).
    3. **Register menolak duplikat:** `app/api/_register.ts` (baru) — store in-memory berisi dua akun demo + akun baru, id dari counter (bukan `Date.now()`); `POST /api/register` kini menolak field kosong (400) dan email duplikat (409, tidak peduli huruf besar/kecil dan spasi). Email akun demo user (`user@orbiz.com`) kini satu sumber di `app/lib/roles.ts` (`DEMO_USER_EMAIL`, pasangan `DEMO_ADMIN_EMAIL`).
    4. `docs/ARCHITECTURE.md`: sesi test-orbiz tidak lagi "terpisah"; catatan CSRF mock; koreksi klaim lama bahwa `/pinjaman|kendaraan|konsumen` akan diperiksa tokennya di Hari 21 — Hari 21 tidak menutup celah itu, targetnya tetap Laravel.
  - Test baru (6 test): `app/lib/__tests__/auth-unified.test.ts` (tidak ada `tokenOrbiz`/`userOrbiz`/`ORBIZ_TOKEN_KEY` di `app/`), `app/api/__tests__/register.test.ts` (400 kosong, 409 duplikat demo, 409 tak peduli kapitalisasi, daftar lalu duplikat ditolak), `app/api/__tests__/csrf.test.ts` (token acak, stabil, bukan nilai lama); `route-guard.test.ts` diperbarui (admin test-orbiz kini menerima `access_token`). Uji negatif: file pelanggaran sementara membuat test penyatuan token merah, lalu dihapus lagi.
  - Diff dijaga minimal (15 file: 10 edit, 5 baru; tanpa hapusan file).
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — 0 error, 0 warning.
  - `npm test`: **175/175 PASS** (24 file; 169 lama + 6 baru).
  - `npm run build`: sukses, **69/69 halaman**.
  - Prettier: hanya file yang disentuh Hari 21 yang diformat (tiga file sempat tidak lolos karena editan hari ini, sudah diperbaiki; versi HEAD-nya lolos).
  - Smoke test server prod lokal (port 3121): `GET /api/sanctum/csrf-cookie` dua kali → token acak yang sama, bukan `"mock-csrf-token"`, cookie `XSRF-TOKEN` ikut ter-set; `POST /api/register` email kosong → 400, `admin@orbiz.com` → 409, email baru → 201, email yang sama lagi → 409; `POST /api/orbiz/login` admin → 200, lalu `GET /api/me` dan `GET /api/orbiz/me` dengan token itu mengembalikan user yang sama (`Admin Orbiz`); `GET /test-orbiz/admin` dengan cookie `access_token` → 200, tanpa cookie → 307 ke `/test-orbiz/login`; `GET /invoicing-service` tanpa token → 307 ke login (guard Hari 15 tetap jalan). Server dimatikan setelah pengujian (port 3121 bebas).
- **Catatan jujur:**
  - Akun yang terdaftar lewat `/api/register` BELUM bisa dipakai login — `POST /api/orbiz/login` hanya mengenal dua akun demo. Register kini hanya berguna untuk validasi + deteksi duplikat. Menyambungkan register ke login butuh penyimpanan token per akun; itu pekerjaan migrasi Laravel, bukan 30 hari ini.
  - Sesi lama yang tersimpan di browser di bawah key `tokenOrbiz`/`userOrbiz` tidak dimigrasikan otomatis — pengguna yang sedang login di test-orbiz perlu login ulang sekali setelah PR ini di-merge (mode mock; sesi in-memory juga hilang saat server restart).
  - Alur login di browser sungguhan (klik login di kedua halaman, lalu pindah antar sandbox tanpa login ulang) belum diuji klik-ketik; yang dibuktikan adalah guard + halaman memakai key yang sama, dan smoke test API di atas.
  - Temuan kecil di luar scope hari ini (tidak diperbaiki): `docs/openapi.yaml` masih menyebut `/auth/{provider}/redirect` di daftar endpoint yang tidak didokumentasikan, padahal route itu sudah dihapus Hari 20.
- **PR Hari 12–20 — dependensi Hari 21:** cek live GitHub di run ini: main masih di `a95b816` (PR #21 Hari 11 sudah di-merge); PR open hanya #8 (Hermes). PR Hari 12–20 belum terbentuk. Retry push + PR rantai Hari 12 → 13 → 14 → 15 → 16 → 17 → 18 → 19 → 20 → 21 dicoba setelah kode Hari 21 selesai — hasilnya dicatat di laporan run `hari-21.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR #8 (Hermes, isinya sudah tidak relevan — main sudah jauh di depan); (2) merge rantai Hari 12–21 begitu terbentuk, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak; (4) setujui/tolak default Hari 16 — akun user biasa `user@orbiz.com` / `user123` dan aturan "bukan admin = user" (bisa diubah sebelum merge lewat PR); (5) putuskan kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 — sebelum atau selama migrasi Laravel; (6) tambah langkah grep penegak Hari 18 ke `.github/workflows/ci.yml` lewat browser (file workflow tidak bisa di-push lewat integrasi).

---

## Hari 22 — Performa: Server Components di halaman yang cocok (9 Des 2026)

- **Branch/PR:** `day-22-server-components-metadata` → `day-21-auth-crud-orbiz` (PR Hari 12–21 belum terbentuk — lihat catatan di bawah). Dikerjakan di atas branch Hari 21 (`bbbc01b`); PR hari sebelumnya belum di-merge karena belum terbentuk, sesuai aturan body.
- **Yang dikerjakan:**
  - Koreksi cakupan vs roadmap (diverifikasi lewat grep/baca file, bukan asumsi): `app/components/HeroSection.tsx` yang disebut roadmap TIDAK ADA di repo — tidak ada yang bisa dipindah dari sana. `app/page.tsx` dan `app/resume/page.tsx` SUDAH Server Components (tanpa direktif `"use client"`), begitu pula seksi portfolio (`AboutSection`, `ExperienceSection`, `ProjectsSection`, `ClientsSection`, `ActivityLogSection`), `CardResume`, dan komponen bersama invoicing yang murni tampilan (`DataTable`, `FormField`, `KpiCard`, `PageHeader`, `StatusBadge`). Homepage sudah memakai pola server shell + client islands sebelum Hari 22.
  - Yang benar-benar dikerjakan hari ini:
    1. **`metadata` per halaman** — `app/page.tsx` (`"Dion Subaktiar — Software Engineer"`) dan `app/resume/page.tsx` (`"Sandbox Directory — Dion Subaktiar"`, sebelumnya keduanya mewarisi metadata layout sehingga `/resume` tampil dengan judul portfolio).
    2. **Test pengunci batas** — `app/lib/__tests__/server-components.test.ts` (4 test): komponen statis tetap tanpa `"use client"`, komponen interaktif tetap client, `/` dan `/resume` mengekspor `metadata`, dan `HeroSection` memang tidak ada.
    3. **`docs/ARCHITECTURE.md`:** seksi baru "Server Components vs Client Components" + satu butir checklist halaman baru (halaman statis = Server Component + `metadata` sendiri).
  - Diff dijaga minimal (5 file: 4 edit, 1 baru; tanpa hapusan file).
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — 0 error, 0 warning.
  - `npm test`: **179/179 PASS** (25 file; 175 lama + 4 baru).
  - `npm run build`: sukses, **69/69 halaman**.
  - Perbandingan build sebelum/sesudah: jumlah halaman dan status prerender (○ static) TIDAK berubah — wajar, karena di App Router halaman `"use client"` pun tetap di-prerender sebagai static; tidak ada konversi komponen hari ini, jadi tidak ada perubahan First Load JS. Keuntungan hari ini adalah metadata yang benar + batas yang terkunci test, bukan angka build.
  - Uji negatif: menambahkan `"use client"` sementara ke `AboutSection.tsx` membuat test batas merah (1 gagal), lalu dikembalikan dan test hijau (4/4 test baru).
  - Prettier: hanya file yang disentuh Hari 22 yang diformat.
- **Catatan jujur:**
  - Jumlah `"use client"` di `app/` adalah **50 dari 73 file `.tsx`** (bukan 43 dari 72 seperti yang ditulis roadmap dari AUDIT.md) — sebagian besar halaman list/form invoicing, pengajuan-kredit, auth-crud, dan test-orbiz yang interaksinya padat. Angka itu tidak turun hari ini.
  - Halaman view invoicing (`units/view`, `parts/view`, `customers/view`) SENGAJA tetap client: mereka mengambil data lewat `apiClient` + `useSearchParams`; memindahnya ke Server Component berarti membaca mock store in-memory langsung dari server, yang merusak kontrak dua mode (halaman harus tetap benar di mode mock DAN mode Laravel). Konversi view dan list/form adalah proyek terpisah.
  - `metadata` per halaman baru hanya untuk `/` dan `/resume`; halaman lain masih mewarisi metadata layout.
  - Alur tampil di browser sungguhan (judul tab berubah di `/` dan `/resume`) belum diuji klik-ketik; yang dibuktikan adalah export `metadata` + build + test di atas.
- **PR Hari 12–21 — dependensi Hari 22:** cek live GitHub di run ini: main masih di `a95b816` (PR #21 Hari 11 sudah di-merge); PR open hanya #8 (Hermes). PR Hari 12–21 belum terbentuk. Retry push + PR rantai Hari 12 → 13 → … → 21 → 22 dicoba setelah kode Hari 22 selesai — hasilnya dicatat di laporan run `hari-22.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR #8 (Hermes, isinya sudah tidak relevan — main sudah jauh di depan); (2) merge rantai Hari 12–22 begitu terbentuk, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak; (4) setujui/tolak default Hari 16 — akun user biasa `user@orbiz.com` / `user123` dan aturan "bukan admin = user" (bisa diubah sebelum merge lewat PR); (5) putuskan kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 — sebelum atau selama migrasi Laravel; (6) tambah langkah grep penegak Hari 18 ke `.github/workflows/ci.yml` lewat browser (file workflow tidak bisa di-push lewat integrasi).

---

## Hari 23 — Loading & error boundary yang konsisten (10 Des 2026)

- **Branch/PR:** `day-23-loading-error-boundary` → `day-22-server-components-metadata` (PR Hari 22 #32 masih open — belum di-merge). Dikerjakan di atas branch Hari 22 (`f0ab262`); PR hari sebelumnya belum di-merge, sesuai aturan body.
- **Yang dikerjakan:**
  - Koreksi cakupan vs roadmap (diverifikasi lewat baca file, bukan asumsi): ketiga halaman yang disebut roadmap (`units/edit`, `units/view`, `invoice/edit`) ternyata SUDAH punya alur loading → error → data sejak Hari 3–4, dan `loading` tidak lagi menggantung bila `id` kosong (sudah ada `effectiveLoading`/`effectiveError`). Yang masih belum benar: (1) tidak ada tombol "Coba lagi" di state error ketiganya — hanya "Kembali"; (2) tiga `.catch(() => {})` di `invoice/edit` menelan gagal fetch dropdown unit/paket/part diam-diam sehingga dropdown kosong tanpa penjelasan; (3) fetch customer di `units/edit` gagal hanya lewat `console.error`; (4) `catch` di `units/view` menampilkan "Unit tidak ditemukan." untuk SEMUA kegagalan, termasuk putusnya koneksi; (5) `customers/page.tsx` jatuh ke data contoh tanpa menjelaskan bahwa fetch server gagal; (6) belum ada `loading.tsx`/`error.tsx` sama sekali di repo.
  - Komponen bersama baru di `app/invoicing-service/_components/`: `ErrorState` (pesan `role="alert"` + tombol "Coba lagi" bila `onRetry` diberikan + tombol "Kembali") dan `LoadingState` (satu bentuk spinner + teks) — menggantikan markup loading/error yang diduplikasi tiap halaman.
  - Boundary App Router baru: `app/invoicing-service/loading.tsx` (tampil saat navigasi di segmen invoicing), `app/invoicing-service/error.tsx` (menangkap error render/fetch yang lolos dari state halaman, `reset()` + kembali ke hub), dan `app/error.tsx` global (pesan + `reset()` + kembali ke beranda).
  - `invoice/edit/page.tsx`: tiga `.catch(() => {})` diganti `Promise.allSettled` — satu endpoint gagal tidak mengosongkan dua dropdown lain — plus banner peringatan yang terlihat dengan tombol "Muat ulang pilihan"; state error utama memakai `ErrorState` dengan tombol "Coba lagi" (muat ulang invoice). Muat ulang memakai pola nonce (state `invoiceNonce`/`dropdownNonce` sebagai dep effect), bukan `useCallback` yang dipanggil dari effect — pola pertama sempat ditolak lint `react-hooks/set-state-in-effect`.
  - `units/edit/page.tsx`: gagal fetch customer kini banner peringatan + tombol muat ulang (bukan hanya `console.error`); state error utama memakai `ErrorState` dengan "Coba lagi".
  - `units/view/page.tsx`: 404 dibedakan dari gagal jaringan lewat `isAxiosError` yang diekspor ulang `app/lib/api.ts` (bukan import axios langsung — aturan Hari 18 ditegakkan test `no-hardcoded-urls`); pesan gagal jaringan berbunyi "Gagal memuat detail unit. Periksa koneksi lalu coba lagi."; state error memakai `ErrorState` dengan "Coba lagi".
  - `customers/page.tsx`: gagal fetch kini menampilkan banner "Gagal memuat data pelanggan dari server — menampilkan data contoh." dengan tombol "Coba lagi" (tetap jatuh ke data contoh seperti sebelumnya, tapi tidak lagi diam-diam).
  - Test baru — `app/invoicing-service/_components/__tests__/error-state.test.tsx` (6 test): `ErrorState` menampilkan pesan + kembali + coba lagi memanggil `onRetry`, tanpa `onRetry` tidak ada tombol coba lagi; `LoadingState` menampilkan teks; kedua boundary `error.tsx` menampilkan pesan dan memanggil `reset`; `loading.tsx` invoicing me-render. Test ini sempat merah 3× karena setup Vitest repo tidak punya auto-cleanup Testing Library (render antar test menumpuk) — diperbaiki dengan `cleanup()` eksplisit di `afterEach`, plus catatan di file test.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — 0 error, 0 warning (sempat 5 error `react-hooks/set-state-in-effect` dari pola `useCallback` + effect — diperbaiki dengan pola nonce; sempat 1 error TS2307 path `../_components` di `units/view` — diperbaiki ke `../../_components`).
  - `npm test`: **185/185 PASS** (26 file; 179 lama + 6 baru). Sempat 1 test merah: import axios langsung di `units/view` melanggar aturan Hari 18 — diperbaiki dengan `isAxiosError` dari `@/app/lib/api`.
  - `npm run build`: sukses, **69/69 halaman**.
  - Prettier: hanya file yang disentuh Hari 23 yang diformat.
  - Smoke test server prod lokal (port 3106): `GET /api/unit/999` → 404, `GET /api/unit/1` → 200, `GET /api/invoice/999` → 404; 6/6 halaman terkait → 200 dengan cookie `access_token` (tanpa token → 307 ke login, guard Hari 15 tetap jalan). Server dimatikan setelah pengujian (port 3106 bebas).
- **Catatan jujur:**
  - State error di halaman tetap client-side (`useState` + `role="alert"`), bukan toast global — roadmap memang melarang sistem toast baru hari ini.
  - Tampilan state error saat fetch benar-benar gagal di browser sungguhan belum diuji klik-ketik; yang dibuktikan adalah komponen + boundary lewat test (render, klik "Coba lagi" memanggil `onRetry`/`reset`) dan status HTTP halaman + API lewat smoke test.
  - `parts/view` dan `customers/view` belum diseragamkan ke `ErrorState` — di luar scope roadmap Hari 23 (hanya tiga halaman yang disebut + list customers); bisa menyusul bila Dion mau.
  - Tidak ada sistem toast; pesan sukses/error submit form tetap seperti sebelumnya.
- **PR Hari 12–22 — dependensi Hari 23:** cek live GitHub di run ini: main masih di `a95b816` (PR #21 Hari 11 sudah di-merge); PR open #8 (Hermes) + #22–#32 (rantai Hari 12–22) + #33 (Node 20 → 22, ke day-22). PR Hari 23 direncanakan ke `day-22-server-components-metadata` (PR #32) — retry push + PR dicoba setelah kode Hari 23 selesai, hasilnya dicatat di laporan run `hari-23.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR #8 (Hermes, isinya sudah tidak relevan — main sudah jauh di depan); (2) merge rantai Hari 12–23 begitu terbentuk, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak; (4) setujui/tolak default Hari 16 — akun user biasa `user@orbiz.com` / `user123` dan aturan "bukan admin = user" (bisa diubah sebelum merge lewat PR); (5) putuskan kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 — sebelum atau selama migrasi Laravel; (6) tambah langkah grep penegak Hari 18 ke `.github/workflows/ci.yml` lewat browser (file workflow tidak bisa di-push lewat integrasi).

---

## Hari 24 — Aksesibilitas (11 Des 2026)

- **Branch/PR:** `day-24-aksesibilitas` → `day-23-loading-error-boundary` (PR Hari 23 #34 masih open — belum di-merge). Dikerjakan di atas branch Hari 23 (`8ee82e1`); PR hari sebelumnya belum di-merge, sesuai aturan body.
- **Yang dikerjakan:**
  - Koreksi cakupan vs roadmap (diverifikasi lewat baca file, bukan asumsi): sebagian besar yang diminta roadmap ternyata SUDAH ada sebelum hari ini — `RowActions` sudah punya `aria-label`/`aria-expanded`/`aria-haspopup="menu"`/`role="menu"` dan menutup saat klik di luar + Escape (implementasi inline di effect); ke-47 pemakaian `FormField` sudah memakai `htmlFor`, label filter dan checkbox sudah terhubung `htmlFor`–`id`, form pengajuan-kredit sudah berlabel; semua tombol list/view punya teks terlihat atau `aria-label`; banner error mayoritas sudah `role="alert"`; tidak ada sisa `bg-slate-950` dark-only di `customers` (teks putih di sana hanya di tombol berwarna indigo/amber dan sel tabel mode gelap). Yang masih belum benar dan diperbaiki hari ini:
  - Hook bersama baru `app/invoicing-service/_components/useClickOutside.ts`: memanggil `onClose` saat `mousedown` di luar elemen yang dirujuk atau saat tombol Escape ditekan; listener hanya aktif saat menu terbuka (`active`). `RowActions` di-refactor memakai hook ini — perilaku sama persis (tutup saat klik di luar / Escape / scroll / resize), logika penutup tidak lagi diduplikasi di dalam komponen.
  - `SearchBar`: input pencarian kini punya `aria-label` dari placeholder-nya (placeholder saja bukan nama aksesibel yang bisa diandalkan screen reader) dan ikon kaca pembesar diberi `aria-hidden="true"`. Berlaku untuk semua list invoicing yang memakai komponen ini.
  - `FormField`: pesan error kini `role="alert"` sehingga error validasi diumumkan screen reader — berlaku untuk semua form invoicing yang memakai komponen ini.
  - Pengajuan-kredit: kotak error di `create-kendaraan/page.tsx` dan `create-konsumen/page.tsx` kini `role="alert"` (di `create/page.tsx` dan list pengajuan sudah ada sejak sebelumnya).
  - Banner sukses/error form: 9 halaman form invoicing (`customers/edit`, `invoice/create`, `invoice/edit`, `parts/create`, `parts/edit`, `units/create`, `units/edit`, `packages/create`, `packages/edit`) menampilkan banner sukses sebagai `div` polos tanpa live region — kini `role="status"`; banner error di halaman yang sama (yang belum `role="alert"`) kini `role="alert"`. Temuan ini dari pra-cek Hari 24 — audit awal run ini sempat melewatkannya karena mengira form langsung berpindah halaman setelah sukses; nyatanya pesan sukses tampil dulu sebelum redirect.
  - Test baru — `app/invoicing-service/_components/__tests__/accessibility.test.tsx` (8 test): `RowActions` membuka menu dengan `aria-expanded` benar, Escape menutup, klik di luar menutup, klik item memanggil aksinya dan menutup menu, tombol selain Escape tidak menutup; `SearchBar` punya nama aksesibel; `FormField` menghubungkan label ke kontrol dan mengumumkan error lewat `role="alert"`.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm run lint`: exit 0 — 0 error, 0 warning.
  - `npm test`: **193/193 PASS** (27 file; 185 lama + 8 baru).
  - `npm run build`: sukses, **69/69 halaman**.
  - Prettier: hanya file yang disentuh Hari 24 yang diformat.
  - Smoke test server prod lokal (port 3107): 6/6 halaman terkait → 200 dengan cookie `access_token` (`/invoicing-service`, `/parts`, `/customers`, `/packages`, `/pengajuan-kredit/create-kendaraan`, `/pengajuan-kredit/create-konsumen`); tanpa token → 307 ke login (guard Hari 15 tetap jalan). Server dimatikan setelah pengujian (port 3107 bebas).
  - Grep `title=` di invoicing: tidak ada tombol ikon yang hanya mengandalkan `title` tanpa `aria-label` — tombol kebab `RowActions` memakai `aria-label`, tombol baris customers punya `title` + `aria-label`, tombol lain punya teks terlihat.
- **Catatan jujur:**
  - Hari ini BUKAN lulus WCAG penuh — hanya perbaikan minimum yang tercantum di roadmap. Yang sengaja belum dikerjakan dan masuk backlog Hari 30: audit kontras menyeluruh (mis. teks `zinc-400`/`zinc-500` kecil di atas latar terang), uji alur utama hanya dengan keyboard di browser sungguhan (Tab/Enter/Escape — yang dibuktikan hari ini baru perilaku Escape/klik-luar lewat test, bukan navigasi Tab antar elemen), skip link, dan `aria-current` pada navigasi/paginasi.
  - Pesan sukses submit form kini diumumkan lewat `role="status"` (banner di 9 halaman form) — bukan lagi `div` polos; pesan error form yang sama kini `role="alert"`.
  - `ConfirmDialog` (HeadlessUI `Dialog`) sudah menangani Escape, klik di luar, dan focus trap sendiri — tidak diubah hari ini.
- **PR Hari 12–23 — dependensi Hari 24:** cek live GitHub di run ini: main masih di `a95b816`; PR open #8 (Hermes) + #22–#34 (rantai Hari 12–23). PR Hari 24 direncanakan ke `day-23-loading-error-boundary` (PR #34) — retry push + PR dicoba setelah kode Hari 24 selesai, hasilnya dicatat di laporan run `hari-24.md`.
- **Keputusan Dion yang masih ditunggu:** (1) tutup PR #8 (Hermes, isinya sudah tidak relevan — main sudah jauh di depan); (2) merge rantai Hari 12–24 begitu terbentuk, atau beri tahu bila urutannya mau diubah; (3) format repo menyeluruh (`chore: format`) setelah rantai PR beres, atau tidak; (4) setujui/tolak default Hari 16 — akun user biasa `user@orbiz.com` / `user123` dan aturan "bukan admin = user" (bisa diubah sebelum merge lewat PR); (5) putuskan kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 — sebelum atau selama migrasi Laravel; (6) tambah langkah grep penegak Hari 18 ke `.github/workflows/ci.yml` lewat browser (file workflow tidak bisa di-push lewat integrasi).

---

## Hari 25 — Testing lebih luas 1: logika bisnis (12 Des 2026)

- **Branch/PR:** `day-25-testing-logika-bisnis` → `day-24-aksesibilitas` (branch Hari 24 sudah ter-push, PR-nya belum terbentuk — retry pembuatan PR Hari 24 dicoba di run ini; PR Hari 23 #34 masih open). Dikerjakan di atas branch Hari 24, sesuai aturan body.
- **Koreksi cakupan vs roadmap:** sebagian besar yang diminta roadmap ternyata SUDAH teruji sejak hari-hari sebelumnya — transisi status invoice/SPK (`invoice-status.test.ts` + `validate.test.ts`), `paginate()`/`getByIdOr404()` termasuk halaman kosong dan id tidak ada (`store.test.ts`), dan laporan per periode (`laporan.test.ts`). Yang masih belum dan dikerjakan hari ini:
  - Ringkasan per-customer (Hari 6) masih `useMemo` inline di `customers/view` dan belum teruji — diekstrak ke `app/lib/customer-summary.ts` (`summarizeCustomerInvoices`, logika sama persis) dan dipakai halaman itu.
  - Form Unit: `units/create` dan `units/edit` menulis `handleChange` sendiri-sendiri dan tidak konsisten — edit mengonversi `id_customer` ke `Number`, create membiarkannya string dari `<select>` (padahal `Unit.id_customer: number` dan filter di `customers/view` memakai `===`). Kini satu helper `app/lib/unit-form.ts` (`applyUnitFieldChange` + `validateUnitForm`: nopol wajib, customer wajib dipilih) dipakai kedua halaman; validasi jalan sebelum submit dan pesannya tampil di banner error yang sudah ada.
  - Form Customer: validasi hanya atribut `required` HTML (nama berisi spasi saja lolos). Kini `app/lib/customer-form.ts` (`validateCustomerForm`, cermin `validateCustomer` server) dipakai `customers/create` dan `customers/edit`.
  - Belum ada test level route handler untuk bug P0 AUDIT — kini `app/api/__tests__/p0-regression.test.ts` (5 test): create → GET → PUT benar-benar tersimpan (GET melihat nama baru) → DELETE → GET 404; GET/PUT/DELETE id tidak ada = 404 (bukan data orang lain); POST tidak valid = 400; login kredensial salah = 401 tanpa token, kosong = 400. Test membuat customer-nya sendiri lalu menghapusnya.
  - Test baru lain: `customer-summary.test.ts` (3), `unit-form.test.ts` (8), `customer-form.test.ts` (2) — total 18 test baru.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih.
  - `npm test`: **211/211 PASS** (31 file; 193 lama + 18 baru).
  - Uji negatif sesuai roadmap: bug P0 fallback item pertama dikembalikan sementara ke `getByIdOr404` — **4 test merah** (`store.test.ts` + `p0-regression.test.ts`), lalu mutasi dibatalkan dan file kembali bersih (`git diff` kosong). Bug P0 itu tidak bisa kembali diam-diam.
  - `npm run lint`: exit 0 — 0 error, 0 warning. `npm run build`: sukses (exit 0).
  - Prettier: hanya file yang disentuh Hari 25 yang diformat (termasuk drift format pra-Hari-25 di `customers/create` — format saja, tanpa perubahan logika).
- **Catatan jujur:**
  - Target hari ini bukan angka coverage — tidak ada laporan coverage yang dibuat/diklaim.
  - Test P0 level route baru mencakup resource customer + login; resource lain (part/unit/invoice/packages) memakai helper store + validator yang sama dan sudah teruji di level helper, tapi belum di level route satu per satu.
  - Validasi form client-side sengaja hanya mencerminkan aturan server + field `required` UI yang sudah ada — tidak ada aturan baru yang dikarang (mis. format kontak).
- **Keputusan Dion yang masih ditunggu:** sama seperti Hari 24 — (1) tutup PR #8 (Hermes); (2) merge rantai Hari 12–25 begitu terbentuk, dari bawah; (3) format repo menyeluruh setelah rantai beres, atau tidak; (4) setujui/tolak default Hari 16 (akun user biasa + aturan "bukan admin = user"); (5) kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2; (6) langkah grep penegak Hari 18 ke `ci.yml` lewat browser.

---

## Hari 26 — Testing 2: E2E smoke (13 Des 2026)

- **Branch/PR:** `day-26-e2e-smoke` → `day-25-testing-logika-bisnis` (PR Hari 25 #36 masih open — belum di-merge). Dikerjakan di atas branch Hari 25, sesuai aturan body.
- **Pilihan alat (roadmap meminta pilih satu dan catat alasannya):** skrip smoke berbasis `fetch` bawaan Node (`scripts/e2e-smoke.mjs`, `npm run test:e2e`), BUKAN Playwright. Alasan: repo belum punya dependensi browser automation sama sekali; lima alur roadmap semuanya bisa dibuktikan lewat HTTP + cookie guard melawan server produksi yang benar-benar berjalan, tanpa mengunduh browser ratusan MB di CI dan tanpa dependensi baru. Pilihan ini sudah ditawarkan ke Dion di pra-cek 12 Des (rekomendasi A = fetch-based, B = Playwright); belum ada jawaban, jadi rekomendasi A yang jalan — bila Dion mau Playwright, skrip ini tetap berguna sebagai smoke cepat dan Playwright bisa menyusul sebagai lapisan browser.
- **Yang dikerjakan:**
  - `scripts/e2e-smoke.mjs` (tanpa dependensi): menunggu server siap sendiri (polling halaman login publik, batas `E2E_WAIT_MS` default 60 detik — tidak perlu `wait-on`), lalu 9 langkah berurutan: server siap → login kredensial salah ditolak 401 tanpa token → login admin demo menerbitkan token berperan admin → dashboard invoicing tanpa cookie diarahkan 307 ke `/auth-crud/login` dan 200 dengan cookie → halaman list parts 200 → buat part baru + baca kembali → buat invoice baru dari part itu (status Pending, total = (harga+jasa)×qty diverifikasi) → ubah status Pending → Lunas + verifikasi terbaca → data uji dibersihkan (DELETE invoice + part; kegagalan cleanup = kegagalan smoke). Kegagalan langkah mana pun menghentikan skrip dengan exit 1 dan pesan berisi status HTTP + cuplikan respons; token tidak pernah dicetak.
  - `package.json`: skrip `test:e2e`. `README.md`: seksi smoke E2E di perintah verifikasi.
  - Kredensial default adalah akun demo mock yang terdokumentasi di halaman login (`admin@orbiz.com`/`admin123`), bisa diganti lewat `E2E_EMAIL`/`E2E_PASSWORD`; `BASE_URL` mengganti asal server. Skrip hanya untuk mode mock — ia membuat lalu menghapus data uji.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih. `npm run lint`: exit 0 — 0 error, 0 warning. `npm test`: **211/211 PASS** (31 file, sama seperti Hari 25 — hari ini tidak menambah unit test).
  - `npm run build`: sukses. Smoke melawan server produksi lokal (`npm start -p 3108`, `BASE_URL=http://localhost:3108 npm run test:e2e`): **9/9 langkah lulus**, server dimatikan setelahnya (port bebas).
  - Uji negatif: `test:e2e` tanpa server (`E2E_WAIT_MS=1500`) gagal dengan exit 1 dan pesan jelas — bukan lulus palsu.
  - Prettier: hanya file yang disentuh Hari 26 yang diformat.
- **Catatan jujur:**
  - Ini BUKAN uji browser: klik, ketik, dan render visual tidak dibuktikan. Yang dibuktikan adalah server produksi benar-benar jalan ujung ke ujung lewat HTTP — halaman ter-render (200 + guard redirect), API tulis/baca/status bekerja, dan login salah ditolak.
  - **Smoke belum jalan di GitHub Actions.** Roadmap meminta wiring CI, tetapi `.github/workflows/ci.yml` tidak bisa di-push lewat integrasi GitHub (403 workflow — sama seperti Hari 7/18). Diff siap-tempel untuk Dion (sesi browser/git lokal), tambahkan di akhir steps `ci.yml` sesudah `npm test` — build sudah ada sebelum `npm test`, dan skrip menunggu server sendiri, jadi tidak perlu langkah build kedua maupun `wait-on`:

    ```yaml
    - name: E2E smoke
      run: |
        npm start &
        npm run test:e2e
    ```
- **Keputusan Dion yang masih ditunggu:** sama seperti Hari 25, ditambah wiring smoke Hari 26 ke `ci.yml` di atas (bisa sekalian dengan langkah grep penegak Hari 18 dalam satu edit workflow lewat browser): (1) tutup PR #8 (Hermes); (2) merge rantai Hari 12–26 begitu terbentuk, dari bawah; (3) format repo menyeluruh setelah rantai beres, atau tidak; (4) setujui/tolak default Hari 16 (akun user biasa + aturan "bukan admin = user"); (5) kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2; (6) edit `ci.yml` lewat browser: grep Hari 18 + langkah E2E smoke Hari 26.

## Hari 27 — Revamp form pengajuan-kredit (14 Des 2026)

- **Branch/PR:** `day-27-pengajuan-revamp-form` → `day-26-e2e-smoke` (PR Hari 26 belum terbentuk — push-nya masih tertunda sejak 13 Des; PR Hari 27 direncanakan bertumpuk di atas branch Hari 26 begitu rantai push jalan lagi).
- **Koreksi cakupan (klaim roadmap sudah basi):** empat halaman target (`create`, `create-kendaraan`, `create-konsumen`, `details`) ternyata sudah memakai `SubPageHeader`, label `htmlFor`–`id`, `role="alert"`, dan tombol create sudah `FloatingActionButton` bersama. Tidak ada field `id_customer` maupun `tahun` di pengajuan-kredit, dan tidak ada komponen `FormActions` di repo. Pekerjaan nyata hari ini adalah menyamakan form ke komponen bersama + tema invoicing dan menambah validasi client yang bisa diuji.
- **Yang dikerjakan:**
  - `app/lib/pengajuan-form.ts` (baru): validator murni `validateKonsumenForm`, `validateKendaraanForm`, `validatePinjamanForm` (pola `customer-form.ts` Hari 25 — mengembalikan pesan error Bahasa Indonesia atau `null`), plus konstanta `TENOR_OPTIONS` dan `STATUS_PERKAWINAN_OPTIONS`. Aturannya: semua field wajib dan spasi saja tidak lolos; email format dasar; NIK tepat 16 digit angka; tanggal lahir tanggal valid dan tidak di masa depan; status perkawinan salah satu Single/Married/Divorced; harga kendaraan finite > 0; tenor salah satu 12/24/36/48/60; down payment dan asuransi finite ≥ 0; bila harga kendaraan diketahui, down payment harus lebih kecil dari harga kendaraan.
  - `app/lib/__tests__/pengajuan-form.test.ts` (baru): 16 test — kasus valid tiap validator + tiap aturan penting gagal (termasuk tanggal masa depan memakai 2999 agar tidak rapuh).
  - Tiga halaman form (`create`, `create-kendaraan`, `create-konsumen`): pindah ke `FormField` + `formControlClass` bersama dari `app/invoicing-service/_components/FormField`, tema `slate-*` diganti `zinc-*` setara, validasi validator baru berjalan sebelum submit (gagal → pesan validator di banner `role="alert"`, API tidak dipanggil), payload string dikirim ter-trim untuk konsumen/kendaraan. Konsumen: input NIK `inputMode="numeric"` + `maxLength` 16, opsi status dari `STATUS_PERKAWINAN_OPTIONS`. Pinjaman: opsi tenor dari `TENOR_OPTIONS`, dan cek down payment memakai harga kendaraan terpilih. Endpoint, `fetchCsrfCookie`, redirect, pesan error server, `Suspense`, dan format IDR dipertahankan.
  - `details`: tema zinc, state loading/error memakai `LoadingState` + `ErrorState` bersama (`backHref` `/pengajuan-kredit`), relasi konsumen/kendaraan dijaga dengan `?.` dan fallback `-`, dan status kosong tidak lagi ditampilkan sebagai "Disetujui" — sekarang `-`. Fetch dan layout 3 kartu dipertahankan.
- **Verifikasi:**
  - `npx tsc --noEmit`: bersih. `npm run lint`: exit 0 — 0 error, 0 warning. `npm test`: **227/227 PASS** (32 file; naik dari 211/211 di Hari 26 — 16 test validator baru).
  - `npm run build`: sukses, keempat route pengajuan-kredit ter-prerender.
  - Prettier: hanya file yang disentuh Hari 27 yang diformat.
- **Catatan jujur:**
  - `ConfirmDialog` (ada di `app/components/ConfirmDialog.tsx`) tidak dipakai: halaman-halaman ini tidak punya aksi delete, jadi tidak ada yang perlu dikonfirmasi. `FormActions` tidak ada di repo, jadi tidak ada yang bisa dipakai ulang untuk baris tombol submit — tombol submit tetap markup lokal tiap halaman.
  - Validasi client sekarang lebih ketat daripada server mock untuk NIK/email/tanggal lahir/down payment — server endpoint pengajuan-kredit tetap hanya memeriksa field wajib. Itu disengaja (mencegah kiriman yang jelas salah), tetapi berarti aturan yang sama belum ditegakkan di server; menyelaraskannya masuk keputusan penyeragaman endpoint di bawah.
  - Render visual dan klik/ketik di browser tidak dibuktikan hari ini; yang dibuktikan adalah validator lewat unit test dan build hijau.
- **Keputusan Dion yang masih ditunggu:** sama seperti Hari 26, termasuk wiring CI: (1) tutup PR #8 (Hermes); (2) merge rantai Hari 12–27 begitu terbentuk, dari bawah; (3) format repo menyeluruh setelah rantai beres, atau tidak; (4) setujui/tolak default Hari 16 (akun user biasa + aturan "bukan admin = user"); (5) kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 (sekalian menegakkan aturan validasi Hari 27 di server); (6) edit `ci.yml` lewat browser: grep Hari 18 + langkah E2E smoke Hari 26.

## Hari 28 — Dokumentasi akhir 1: README & arsitektur (15 Des 2026)

- **Branch/PR:** `day-28-dokumentasi-readme-arsitektur` → `day-27-pengajuan-revamp-form` (PR Hari 26/27 belum terbentuk — retry push Hari 26 di run ini gagal 3× lagi karena service restart, head remote `day-26-e2e-smoke` terverifikasi tetap `028cc7b` tanpa efek sebagian; rantai push dicoba lagi di run Hari 29 atau saat Dion meminta).
- **Koreksi cakupan:** README (Hari 7 + 26) dan `docs/ARCHITECTURE.md` (Hari 17 + 22) ternyata sudah jauh lebih lengkap dari perkiraan roadmap — hari ini bukan menulis dari nol, melainkan menulis ulang sampai tuntas: memperbaiki yang basi dan menutup celah.
- **Yang dikerjakan:**
  - `README.md`: prasyarat Node diperbaiki dari ">= 20" menjadi **22.x** (sesuai `engines`/`.nvmrc`; Node 20 membuat `npm test` crash), akun demo mock kini disebut eksplisit (`admin@orbiz.com`/`admin123`, `user@orbiz.com`/`user123` + perbedaan perannya), rute `/nusantaratrans` masuk tabel, `npm run test:e2e` masuk daftar perintah verifikasi, struktur folder diperbarui (`*-form.ts`, `laporan.ts`/`csv.ts`, `roles.ts`/`route-guard.ts`, `proxy.ts`, `scripts/`, `docs/ARCHITECTURE.md` + `openapi.yaml`), dan aturan "ubah kontrak = perbarui openapi + ARCHITECTURE di PR yang sama" ditulis eksplisit.
  - `docs/ARCHITECTURE.md`: header tidak lagi menjanjikan penulisan ulang Hari 28 (sudah dikerjakan), hitungan `"use client"` diperbarui 50/73 → **52/80** (dihitung ulang), seksi baru "Loading, error, dan aksesibilitas (Hari 23–24, 27)" dan "Testing & CI (Hari 7, 25–26)" termasuk status jujur smoke E2E + grep Hari 18 yang belum masuk CI, keputusan Hari 25–27 (fetch-based bukan Playwright, validator murni bukan Zod) masuk daftar keputusan, dan pertanyaan Playwright/format menyeluruh masuk daftar belum diputuskan.
- **Verifikasi:**
  - Clone utama: `npx tsc --noEmit` bersih, `npm run lint` 0/0, `npm test` **227/227 PASS** (32 file, sama seperti Hari 27 — hari ini tidak menambah test), `npm run build` sukses.
  - **Clone segar mengikuti README** (branch Hari 28, `npm install --legacy-peer-deps`): install bersih tanpa mengubah `package-lock.json`, lalu `npx tsc --noEmit` hijau **sebelum** build (tanpa `next-env.d.ts`), lint 0/0, build sukses, `npm test` hijau. Tidak ada langkah README yang gagal. Catatan lingkungan: percobaan pertama di `/tmp` gagal TS2306 karena tmpfs `/tmp` VM ini penuh 100% sehingga ekstrak npm terpotong (file `.d.ts` next 0 byte) — bukan masalah repo; diulang di workspace dan hijau. Clone segar dihapus setelah verifikasi.
  - Prettier: hanya file yang disentuh Hari 28 yang diformat.
- **Catatan jujur:**
  - Mode Laravel di README/ARCHITECTURE tetap **belum pernah dijalankan** melawan backend Laravel sungguhan — yang terdokumentasi adalah kontrak + cara mengganti env, bukan bukti migrasi bekerja.
  - Diagram alur data di ARCHITECTURE masih diagram teks (halaman → `apiClient` → mock/Laravel), bukan gambar; cukup untuk satu dokumen yang benar, bukan klaim lebih.
- **Keputusan Dion yang masih ditunggu:** sama seperti Hari 27: (1) tutup PR #8 (Hermes); (2) merge rantai Hari 12–28 begitu terbentuk, dari bawah; (3) format repo menyeluruh setelah rantai beres, atau tidak; (4) setujui/tolak default Hari 16 (akun user biasa + aturan "bukan admin = user"); (5) kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 (sekalian menegakkan aturan validasi Hari 27 di server); (6) edit `ci.yml` lewat browser: grep Hari 18 + langkah E2E smoke Hari 26.

## Hari 29 — Dokumentasi akhir 2: domain mati & docs stub (16 Des 2026)

- **Branch/PR:** `day-29-domain-mati-docs` → `day-28-dokumentasi-readme-arsitektur` (PR Hari 26–28 belum terbentuk saat hari ini dikerjakan — retry push rantai Hari 26–29 dijalankan di run yang sama; PR Hari 29 direncanakan bertumpuk di atas branch Hari 28).
- **Keputusan Dion (15 Des 2026):** "Hapus saja link domain mati itu besok" — link Nusantara Trans Sentosa di `ProjectsSection` dihapus tanpa link pengganti, teks `ExperienceSection` disesuaikan.
- **Koreksi cakupan vs roadmap:** referensi domain mati tinggal 2 (roadmap menyebut 5) — `app/components/ProjectsSection.tsx` (link) dan `app/components/ExperienceSection.tsx` (klaim "live domains"); `nusantaraNav`, `ClientsSection`, dan `resume` sudah bersih. Docs stub roadmap (PRD, DEFECT_RCA, ADR, WBS, UI_CHECKLIST, design_system) sudah tidak ada — `docs/` hanya berisi `ARCHITECTURE.md`, `SPRINT_SUMMARY.md`, dan `openapi.yaml`, ketiganya tidak terpotong. Jadi tidak ada dokumen yang ditulis ulang/diarsipkan hari ini.
- **Yang dikerjakan:**
  - `ProjectsSection`: entri link Nusantara Trans Sentosa dihapus; link Rins Global Logistic dipertahankan sebagai satu-satunya "Live productions".
  - `ExperienceSection`: klaim domain live di bullet PT Nusantara Trans Sentosa dihapus; nama perusahaan dan riwayat perannya tetap.
  - `app/lib/__tests__/dead-domain.test.ts` (baru, 2 test): memindai `app/` (di luar `__tests__`), `docs/`, dan `README.md` — domain mati tidak boleh muncul lagi (string domain disusun dari potongan di test supaya grep repo tetap nol), dan enam docs stub tetap tidak ada.
- **Verifikasi:**
  - Grep domain mati penuh di seluruh repo (di luar `node_modules`/`.next`/`.git`): **nol hasil**.
  - `npx tsc --noEmit`: bersih. `npm run lint`: exit 0 — 0 error, 0 warning. `npm test`: **229/229 PASS** (33 file; naik dari 227/227 di Hari 28 — 2 test baru). `npm run build`: sukses.
  - Prettier: hanya file yang disentuh Hari 29 yang diformat (drift format lama di kedua komponen ikut rapi, tanpa perubahan logika lain).
- **Catatan jujur:**
  - Nama PT Nusantara Trans Sentosa tetap muncul sebagai riwayat kerja/klien dan rute showcase `/nusantaratrans` tetap ada — yang dihapus hanya domain mati dan klaim live-nya, sesuai keputusan Dion.
  - Link Rins Global Logistic yang dipertahankan tidak dicek ulang keaktifannya hari ini; render visual homepage tidak dibuktikan di browser, hanya build hijau.
- **Keputusan Dion yang masih ditunggu:** sama seperti Hari 28: (1) tutup PR #8 (Hermes); (2) merge rantai Hari 12–29 begitu terbentuk, dari bawah; (3) format repo menyeluruh setelah rantai beres, atau tidak; (4) setujui/tolak default Hari 16 (akun user biasa + aturan "bukan admin = user"); (5) kapan `/pinjaman|kendaraan|konsumen` diseragamkan ke amplop Hari 2 (sekalian menegakkan aturan validasi Hari 27 di server); (6) edit `ci.yml` lewat browser: grep Hari 18 + langkah E2E smoke Hari 26.

## Hari 30 — Review akhir + backlog berikutnya (17 Des 2026)

- **Branch/PR:** `day-30-review-akhir-backlog-go` → `day-29-domain-mati-docs`
  (rantai Hari 26–29 di-retry push/PR di run yang sama; PR Hari 25 #36 masih
  open, jadi seluruh rantai Hari 12–30 bertumpuk dan menunggu merge Dion
  dari bawah — tidak ada PR yang di-merge tanpa persetujuannya).
- **Keputusan Dion (16 Des 2026):** siklus berikutnya adalah **backend Go
  di Vercel, tanpa hosting baru** (menggantikan rencana migrasi Laravel —
  PHP bukan runtime native Vercel), scope siklus pertama **inti invoicing
  - auth saja**. Pengajuan-kredit dan endpoint demo menyusul/ditinggal.
- **Yang dikerjakan:** review akhir + dokumen penutup saja, tanpa perubahan
  perilaku code. `docs/ARCHITECTURE.md` diberi catatan target Go yang
  menggantikan bingkai Laravel (bagian Laravel dipertahankan sebagai
  riwayat kontrak, bukan target aktif), README menunjuk keputusan yang
  sama, dan seksi ini mencatat checklist + backlog.

### Checklist P0/P1 AUDIT (diverifikasi hari ini)

| Item                                                    | Status | Bukti                                                                                                                                                                                        |
| ------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form Part menyimpan (`name` vs `id`)                    | ✅     | `part-form.test.ts`; E2E buat part terbaca kembali                                                                                                                                           |
| PUT/DELETE mock mengubah store                          | ✅     | `p0-regression.test.ts` create→PUT→DELETE                                                                                                                                                    |
| GET by-id tidak ada = 404                               | ✅     | `p0-regression.test.ts`, `store.test.ts`                                                                                                                                                     |
| Login salah ditolak                                     | ✅     | `p0-regression.test.ts`; E2E langkah 2 (401)                                                                                                                                                 |
| Token key sinkron                                       | ✅     | satu key `access_token` (`app/lib/route-guard.ts`); tidak ada `authToken`/`tokenOrbiz` aktif                                                                                                 |
| Revamp invoicing tuntas                                 | ✅     | Hari 3–4, 23–24, 27; build hijau                                                                                                                                                             |
| Tidak ada `confirm()` tersisa                           | ✅     | grep `app/`: hanya komentar di `ConfirmDialog.tsx`                                                                                                                                           |
| Tidak ada URL backend hardcode di luar `app/lib/api.ts` | ✅*    | `no-hardcoded-urls.test.ts`; *pengecualian jujur: link sosial/proyek (github/gitlab/linkedin/rinsgloballogistic) + fetch demo `pokeapi.co` & `jsonplaceholder.typicode.com` — bukan API base |
| Tidak ada klaim test palsu                              | ✅     | angka di bawah dari run hari ini; docs stub sudah tidak ada (Hari 29)                                                                                                                        |

### Verifikasi penuh (17 Des 2026)

- Clone utama (branch Hari 30 di atas Hari 29 `5c79e8a`):
  `npx tsc --noEmit` bersih; `npm run lint` 0 error 0 warning;
  `npm test` **229/229 PASS** (33 file); `npm run build` sukses;
  smoke E2E melawan server produksi lokal (port 3110) **9/9 langkah
  lulus**, server dimatikan, port bebas.
- **Clone segar** (clone lokal branch Hari 30, `npm install
--legacy-peer-deps`): install bersih tanpa mengubah lockfile, lalu
  `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`
  semuanya hijau. Clone segar dihapus setelah verifikasi.
- Catatan lingkungan jujur: Node lokal run ini v24.22.1, sedangkan
  `engines` repo 22.x (npm memberi peringatan EBADENGINE; CI memakai
  Node 22). Hasil hijau di atas bukan bukti Node 22 lokal — itu bukti CI.
- Permukaan API saat penutup: 32 file `app/api/**/route.ts`, 58 handler
  (28 GET, 15 POST, 7 PUT, 8 DELETE).

### Yang selesai / tidak selesai dalam 30 hari

- Selesai: fondasi tipe + kontrak mock, revamp invoicing + pengajuan-
  kredit, auth + guard + peran, laporan/export/filter/paket/view/
  aktivitas, quality gates (lint/typecheck/test/CI), aksesibilitas
  minimum, E2E smoke fetch-based, dokumentasi README/arsitektur/kontrak.
- Belum selesai / sengaja di luar siklus: backend sungguhan (mock masih
  in-memory, data hilang saat restart), token httpOnly, RBAC backend,
  audit trail permanen, React Query/Zod, Playwright, format Prettier
  menyeluruh, wiring smoke+grep ke `ci.yml` (file workflow tidak bisa
  di-push lewat integrasi GitHub), dan merge rantai PR Hari 12–30
  (keputusan Dion).

### Backlog siklus berikutnya — backend Go di Vercel (inti invoicing + auth)

Prasyarat, bukan tambahan belakangan:

1. **Database eksternal** (mis. Neon Postgres): fungsi Go di Vercel
   stateless, mock in-memory (`app/api/_store.ts`) tidak bisa dibawa.
   Skema + migrasi untuk customer, unit, part, packages, invoice
   (+ item part), aktivitas, user/peran.
2. **Spike runtime Go Vercel** (masih beta): buktikan routing `/api/*`
   ke backend Go dalam project yang sama dengan Next.js tanpa bentrok
   route handler `app/api/*`, satu domain, tanpa hosting baru.

Scope siklus pertama (keputusan Dion 16 Des — jangan janji 58 handler):

3. **Auth:** login/me/register + peran admin/user di backend, token
   sungguhan (target httpOnly cookie), guard tetap konsisten.
   Endpoint: `orbiz/login`, `orbiz/me`, `me`, `register`,
   `sanctum/csrf-cookie` (dinilai ulang — konsep Sanctum tidak dibawa
   ke Go), `users`.
4. **Inti invoicing:** `customer`, `unit`, `part`, `invoice`,
   `packages`, `aktivitas` (+ alias `getcustomer`/`getparts`/`getunit`
   diputuskan: dipertahankan atau dihapus), mengikuti kontrak
   `docs/openapi.yaml` (`{message,data}`, 404, 400) dan transisi status
   Hari 6. Cutover per resource, E2E smoke tetap hijau tiap langkah.
5. **Reframe dokumen:** `docs/ARCHITECTURE.md` + README + server URL
   `openapi.yaml` dari bingkai Laravel ke Go (catatan penutup Hari 30
   baru penanda; penulisan ulang penuh ikut siklus Go).

Menyusul / di luar siklus pertama:

6. Pengajuan-kredit (`pinjaman`, `kendaraan`, `konsumen`): penyeragaman
   amplop respons + validasi server (NIK/email/tanggal/DP Hari 27) +
   cek token POST, baru migrasi Go.
7. Endpoint demo (`article`, `books`, `bcaregister`): dimigrasi belakangan
   atau ditinggal — keputusan Dion saat siklus berjalan.
8. Sisa polish: edit `ci.yml` lewat browser Dion (grep Hari 18 + smoke
   Hari 26), Playwright bila diinginkan, format Prettier menyeluruh,
   audit kontras + uji keyboard browser (sisa Hari 24), tutup PR #8.

- **Keputusan Dion yang masih ditunggu:** (1) merge rantai Hari 12–30
  dari bawah begitu PR 26–30 terbentuk; (2) tutup PR #8 (Hermes);
  (3) edit `ci.yml` lewat browser; (4) default akun user Hari 16;
  (5) kapan siklus Go dimulai + pilihan database eksternal.
