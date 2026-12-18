import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Hari 29: domain mati Nusantara Trans Sentosa dan docs stub tidak
 * boleh kembali.
 *
 * Keputusan Dion (15 Des 2026): link domain mati di ProjectsSection
 * dihapus tanpa link pengganti, dan teks ExperienceSection disesuaikan
 * supaya tidak lagi mengklaim domain itu live. Nama perusahaan tetap
 * disebut sebagai riwayat kerja/klien — yang dilarang hanya domainnya.
 * Domain disusun dari potongan supaya file test ini sendiri tidak
 * mengandung string domain itu (grep repo harus nol hasil).
 *
 * Docs stub roadmap Hari 29 (PRD, DEFECT_RCA, ADR, WBS, UI_CHECKLIST,
 * design_system) ternyata sudah tidak ada — docs/ hanya berisi
 * ARCHITECTURE.md, SPRINT_SUMMARY.md, dan openapi.yaml. Test ini
 * menegakkan stub itu tidak muncul lagi.
 */
const ROOT = process.cwd();
const DEAD_DOMAIN = ["nusantaratranssentosa", "co", "id"].join(".");

const DELETED_DOC_STUBS = [
  "docs/PRD.md",
  "docs/DEFECT_RCA.md",
  "docs/ADR.md",
  "docs/WBS.md",
  "docs/UI_CHECKLIST.md",
  "docs/design_system.md",
];

function collectFiles(dir: string, pattern: RegExp): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") {
        continue;
      }
      out.push(...collectFiles(full, pattern));
    } else if (pattern.test(entry.name)) {
      out.push(full);
    }
  }
  return out.sort();
}

describe("domain mati & docs stub Hari 29 tidak kembali", () => {
  it("tidak ada file app/, docs/, atau README yang menyebut domain mati", () => {
    const files = [
      ...collectFiles(path.join(ROOT, "app"), /\.(ts|tsx)$/),
      ...collectFiles(path.join(ROOT, "docs"), /\.(md|yaml|yml)$/),
      path.join(ROOT, "README.md"),
    ];
    expect(files.length).toBeGreaterThan(0);

    const violations: { file: string; line: number }[] = [];
    for (const file of files) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((text, index) => {
        if (text.toLowerCase().includes(DEAD_DOMAIN)) {
          violations.push({
            file: path.relative(ROOT, file),
            line: index + 1,
          });
        }
      });
    }

    expect(violations).toEqual([]);
  });

  it("docs stub yang terpotong tetap tidak ada", () => {
    const stillThere = DELETED_DOC_STUBS.filter((rel) =>
      existsSync(path.join(ROOT, rel)),
    );
    expect(stillThere).toEqual([]);
  });
});
