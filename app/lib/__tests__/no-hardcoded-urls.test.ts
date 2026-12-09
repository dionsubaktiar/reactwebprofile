import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Hari 18: aturan "tidak ada URL backend hardcode di luar app/lib/api.ts".
 *
 * Aturan ini ditegakkan oleh test ini (jalan di `npm test`, yang sudah
 * dijalankan CI) — bukan oleh langkah grep di `.github/workflows/ci.yml`,
 * karena file workflow tidak bisa diubah lewat integrasi GitHub; langkah
 * grep di CI masih menunggu Dion menambahkannya lewat browser (lihat PR).
 *
 * Yang dilarang di luar `app/lib/api.ts`:
 * - `import ... from "axios"` langsung (pakai `apiClient` + `isAxiosError`
 *   dari `@/app/lib/api`),
 * - pemakaian `axios.get/post/put/delete/patch` langsung,
 * - URL backend hardcode (`api.dionsubaktiar.site`, `localhost:8000`),
 * - ambil cookie CSRF mentah lewat `apiClient.get("/sanctum/csrf-cookie")`
 *   (pakai helper `fetchCsrfCookie()`, yang memakai `NEXT_PUBLIC_SANCTUM_URL`).
 *
 * Catatan: direktori `__tests__` tidak ikut dipindai — file test boleh
 * menyebut kata "axios" di nama test atau di string pola seperti di file ini.
 */
const APP_DIR = path.join(process.cwd(), "app");
const ALLOWED_FILE = path.join(APP_DIR, "lib", "api.ts");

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

interface Violation {
  file: string;
  line: number;
  rule: string;
  text: string;
}

const RULES: { name: string; pattern: RegExp; allowInApiTs: boolean }[] = [
  {
    name: 'import axios langsung (pakai apiClient / isAxiosError dari "@/app/lib/api")',
    pattern: /from\s+["']axios["']/,
    allowInApiTs: true,
  },
  {
    name: "pemakaian axios.get/post/put/delete/patch langsung (pakai apiClient)",
    pattern: /\baxios\.(get|post|put|delete|patch)\s*\(/,
    allowInApiTs: true,
  },
  {
    name: "URL backend hardcode api.dionsubaktiar.site (pakai apiClient + env)",
    pattern: /api\.dionsubaktiar\.site/,
    allowInApiTs: false,
  },
  {
    name: "URL backend hardcode localhost:8000 (pakai apiClient + env)",
    pattern: /localhost:8000|127\.0\.0\.1:8000/,
    allowInApiTs: false,
  },
  {
    name: "ambil CSRF mentah lewat apiClient (pakai fetchCsrfCookie())",
    pattern: /apiClient\.get\(\s*["']\/sanctum\/csrf-cookie["']\s*\)/,
    allowInApiTs: true,
  },
];

describe("tidak ada URL backend hardcode di luar app/lib/api.ts", () => {
  it("semua file app/ memakai apiClient, tanpa import axios langsung dan tanpa URL hardcode", () => {
    const files = collectSourceFiles(APP_DIR);
    expect(files.length).toBeGreaterThan(0);

    const violations: Violation[] = [];
    for (const file of files) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((text, index) => {
        for (const rule of RULES) {
          if (file === ALLOWED_FILE && rule.allowInApiTs) continue;
          if (rule.pattern.test(text)) {
            violations.push({
              file: path.relative(process.cwd(), file),
              line: index + 1,
              rule: rule.name,
              text: text.trim(),
            });
          }
        }
      });
    }

    expect(violations).toEqual([]);
  });
});
