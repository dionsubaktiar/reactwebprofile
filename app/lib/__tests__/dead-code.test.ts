import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Hari 20: dead code yang sudah dihapus tidak boleh kembali.
 *
 * Yang dihapus Hari 20 (semua diverifikasi mati lewat grep sebelum dihapus):
 * - `app/api/auth/[provider]/redirect/route.ts` — stub OAuth yang
 *   mengembalikan redirect dengan token mock hardcode; satu-satunya
 *   pemakainya, `loginWithOAuth` di `app/context/authContext.tsx`,
 *   tidak pernah dipanggil UI mana pun (tidak ada tombol Google/GitHub
 *   di halaman login), jadi keduanya dihapus bersama.
 * - `public/assets/images/profile.png` — aset tanpa satu pun referensi
 *   di repo (berbeda dengan `emptyprofile.png` yang dipakai pokeapi).
 * - Sisa daftar roadmap Hari 20 sudah tidak ada sejak `fe33cc5`
 *   ("refactor: clean up repo slop", 25 Nov): `src/`, `server/`,
 *   `types/`, `deploy/`, `app/components/profile.tsx`,
 *   `twoColumns.tsx` / `twoColumnNusantara.tsx`, blok komentar mati di
 *   `invoice/create/page.tsx:76-103`, dan stub `docs/` — jadi tidak
 *   ada yang dihapus untuk itu hari ini, hanya ditegakkan lewat test.
 * - `EnhancedHero.tsx` TIDAK dihapus: komponen hidup (169 baris, 0 baris
 *   terkomentari) yang dipakai `app/page.tsx`.
 *
 * Test ini menegakkan dua hal: path yang dihapus tetap tidak ada, dan
 * tidak ada file sumber di `app/` yang menyebut nama mati
 * (`loginWithOAuth`, `/api/auth/`, `usePaginatedList` — hook yang disebut
 * roadmap tapi tidak pernah ada; lihat catatan Hari 14 di SPRINT_SUMMARY).
 */
const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, "app");

const DELETED_PATHS = [
  "app/api/auth",
  "public/assets/images/profile.png",
  "src",
  "server",
  "types",
  "deploy",
  "app/components/profile.tsx",
  "app/components/twoColumns.tsx",
  "app/components/twoColumnNusantara.tsx",
];

const FORBIDDEN_NAMES = ["loginWithOAuth", "/api/auth/", "usePaginatedList"];

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") {
        continue;
      }
      out.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out.sort();
}

describe("dead code Hari 20 tidak kembali", () => {
  it("path yang dihapus tetap tidak ada", () => {
    const stillThere = DELETED_PATHS.filter((rel) =>
      existsSync(path.join(ROOT, rel)),
    );
    expect(stillThere).toEqual([]);
  });

  it("tidak ada file app/ yang menyebut nama mati", () => {
    const files = collectSourceFiles(APP_DIR);
    expect(files.length).toBeGreaterThan(0);

    const violations: { file: string; line: number; name: string }[] = [];
    for (const file of files) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((text, index) => {
        for (const name of FORBIDDEN_NAMES) {
          if (text.includes(name)) {
            violations.push({
              file: path.relative(ROOT, file),
              line: index + 1,
              name,
            });
          }
        }
      });
    }

    expect(violations).toEqual([]);
  });
});
