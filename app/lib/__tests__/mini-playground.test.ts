import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Hari 19: invoicing terdaftar di MiniPlayground & navigasi sandbox konsisten.
 *
 * Yang ditegakkan test ini (jalan di `npm test`, yang sudah dijalankan CI):
 * - entri invoicing ada di `SANDBOX_PROJECTS` dengan path "/invoicing-service"
 *   dan lencana `isNew: true` (roadmap Hari 19 — pendaftaran oleh Hermes PR #5,
 *   lencana "Baru" ditambahkan hari ini),
 * - semua `path` di MiniPlayground mengarah ke rute yang benar-benar ada
 *   (tidak ada link mati),
 * - tidak ada label usang "Next.js 14" di MiniPlayground (repo sudah Next.js 16),
 * - `Navbar.tsx` menunjuk ke rute invoicing yang sama ("/invoicing-service").
 *
 * Catatan: test ini memindai source, seperti
 * `no-hardcoded-urls.test.ts` (Hari 18) — bukan render komponen — supaya
 * aturannya tetap berlaku walau markup kartu berubah.
 */
const APP_DIR = path.join(process.cwd(), "app");
const MINI_PLAYGROUND = path.join(APP_DIR, "components", "MiniPlayground.tsx");
const NAVBAR = path.join(APP_DIR, "components", "Navbar.tsx");

function entryBlock(source: string, id: string): string {
  const start = source.indexOf(`id: "${id}"`);
  expect(start).toBeGreaterThanOrEqual(0);
  const end = source.indexOf("\n  },", start);
  expect(end).toBeGreaterThan(start);
  return source.slice(start, end);
}

describe("MiniPlayground & navigasi sandbox", () => {
  it("entri invoicing terdaftar dengan path /invoicing-service dan lencana Baru", () => {
    const source = readFileSync(MINI_PLAYGROUND, "utf8");
    const invoicing = entryBlock(source, "invoicing");
    expect(invoicing).toContain('path: "/invoicing-service"');
    expect(invoicing).toContain("isNew: true");
    // Lencana "Baru" benar-benar di-render untuk entri isNew.
    expect(source).toContain("project.isNew");
  });

  it("semua path MiniPlayground mengarah ke rute yang ada (tidak ada link mati)", () => {
    const source = readFileSync(MINI_PLAYGROUND, "utf8");
    const paths = [...source.matchAll(/path:\s*"(\/[^"]*)"/g)].map((m) => m[1]);
    expect(paths.length).toBeGreaterThan(0);
    expect(paths).toContain("/invoicing-service");
    const missing = paths.filter((p) => !existsSync(path.join(APP_DIR, p)));
    expect(missing).toEqual([]);
  });

  it('tidak ada label usang "Next.js 14" di MiniPlayground (repo sudah Next.js 16)', () => {
    const source = readFileSync(MINI_PLAYGROUND, "utf8");
    expect(source).not.toContain("Next.js 14");
    const pkg = JSON.parse(
      readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
    ) as {
      dependencies?: Record<string, string>;
    };
    expect(pkg.dependencies?.next ?? "").toMatch(/16/);
  });

  it("Navbar menunjuk ke rute invoicing yang sama dengan MiniPlayground", () => {
    const navbar = readFileSync(NAVBAR, "utf8");
    expect(navbar).toContain('href: "/invoicing-service"');
    expect(navbar).toContain("Invoicing");
  });
});
