import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Hari 22: batas Server Components vs Client Components.
 *
 * Koreksi cakupan vs roadmap (diverifikasi lewat grep/baca file):
 * - `app/components/HeroSection.tsx` yang disebut roadmap TIDAK ADA
 *   di repo (tidak ada di `fe33cc5` maupun sekarang) — tidak ada yang
 *   bisa dipindah dari sana.
 * - `app/page.tsx` dan `app/resume/page.tsx` SUDAH Server Components
 *   (tanpa direktif `"use client"`); seksi portfolio
 *   (`AboutSection`, `ExperienceSection`, `ProjectsSection`,
 *   `ClientsSection`, `ActivityLogSection`) dan `CardResume` juga
 *   sudah server — homepage sudah memakai pola server shell +
 *   client islands sejak sebelum Hari 22. Yang dikerjakan hari ini:
 *   `metadata` per halaman untuk `/` dan `/resume` (sebelumnya
 *   keduanya mewarisi metadata layout), plus test ini yang mengunci
 *   batasnya supaya tidak bergeser diam-diam.
 * - Yang TETAP client, beserta alasannya (jangan dipindah tanpa
 *   alasan yang dicatat di PR):
 *   - `SkillsSection` — tab interaktif (`useState` + `onClick`).
 *   - `EnhancedHero`, `Navbar`, `MiniPlayground` — interaksi
 *     (hero/CTA, menu mobile + tema, daftar sandbox interaktif).
 *   - `SubPageHeader` — tombol kembali (`router.back()`),
 *     toggle tema (`useTheme`), dan `usePathname`.
 *   - `ProfileCard` — dialog edit/hapus + panggilan API.
 *   - Halaman view invoicing (`units/view`, `parts/view`,
 *     `customers/view`) — mengambil data lewat `apiClient` +
 *     `useSearchParams`; memindahnya ke Server Component berarti
 *     membaca mock store in-memory langsung dari server, yang
 *     merusak kontrak dua mode (halaman harus tetap benar di mode
 *     mock DAN mode Laravel — lihat `docs/ARCHITECTURE.md`).
 *   - Seluruh halaman list/form invoicing, pengajuan-kredit,
 *     auth-crud, dan test-orbiz — interaksi padat, di luar Hari 22
 *     sesuai roadmap ("itu proyek terpisah").
 */
const ROOT = process.cwd();

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), "utf8");
}

function hasUseClient(rel: string): boolean {
  return /^["']use client["'];/m.test(read(rel));
}

/** Komponen/halaman statis portfolio: sudah server, harus tetap server. */
const SERVER_COMPONENTS = [
  "app/page.tsx",
  "app/resume/page.tsx",
  "app/components/AboutSection.tsx",
  "app/components/ExperienceSection.tsx",
  "app/components/ProjectsSection.tsx",
  "app/components/ClientsSection.tsx",
  "app/components/ActivityLogSection.tsx",
  "app/components/CardResume.tsx",
  "app/invoicing-service/_components/DataTable.tsx",
  "app/invoicing-service/_components/FormField.tsx",
  "app/invoicing-service/_components/KpiCard.tsx",
  "app/invoicing-service/_components/PageHeader.tsx",
  "app/invoicing-service/_components/StatusBadge.tsx",
];

/** Tetap client — lihat alasan di komentar atas file ini. */
const CLIENT_COMPONENTS = [
  "app/components/SkillsSection.tsx",
  "app/components/EnhancedHero.tsx",
  "app/components/Navbar.tsx",
  "app/components/MiniPlayground.tsx",
  "app/components/SubPageHeader.tsx",
  "app/components/ProfileCard.tsx",
  "app/invoicing-service/units/view/page.tsx",
  "app/invoicing-service/parts/view/page.tsx",
  "app/invoicing-service/customers/view/page.tsx",
  "app/invoicing-service/_components/Pagination.tsx",
  "app/invoicing-service/_components/RowActions.tsx",
  "app/invoicing-service/_components/SearchBar.tsx",
];

describe("batas Server Components Hari 22", () => {
  it("komponen statis portfolio tidak memakai 'use client'", () => {
    const violations = SERVER_COMPONENTS.filter((rel) => hasUseClient(rel));
    expect(violations).toEqual([]);
  });

  it("komponen interaktif tetap memakai 'use client'", () => {
    const missing = CLIENT_COMPONENTS.filter((rel) => !hasUseClient(rel));
    expect(missing).toEqual([]);
  });

  it("halaman / dan /resume mengekspor metadata sendiri", () => {
    for (const rel of ["app/page.tsx", "app/resume/page.tsx"]) {
      const src = read(rel);
      expect(src).toContain("export const metadata");
      expect(src).toContain("title:");
      expect(src).toContain("description:");
    }
    expect(read("app/page.tsx")).toContain(
      "Dion Subaktiar — Software Engineer",
    );
    expect(read("app/resume/page.tsx")).toContain("Sandbox Directory");
  });

  it("HeroSection yang disebut roadmap memang tidak ada", () => {
    expect(() => read("app/components/HeroSection.tsx")).toThrow();
  });
});
