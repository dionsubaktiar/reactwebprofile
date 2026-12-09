import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Hari 21: hanya ada satu pasang key token (`access_token` + `authUser`).
 *
 * Key lama test-orbiz (`tokenOrbiz`/`userOrbiz`, konstanta
 * `ORBIZ_TOKEN_KEY`) tidak boleh kembali — login auth-crud dan login
 * test-orbiz harus menulis key yang sama supaya token dari salah
 * satunya dikenali di mana-mana (guard, `proxy.ts`, halaman admin).
 * Pola pemindaian mengikuti `dead-code.test.ts` (Hari 20): direktori
 * `__tests__` dilewati supaya test ini sendiri tidak terhitung.
 */
const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, "app");

const FORBIDDEN_NAMES = ["tokenOrbiz", "userOrbiz", "ORBIZ_TOKEN_KEY"];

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

describe("satu pasang key token (Hari 21)", () => {
  it("tidak ada file app/ yang memakai key token test-orbiz yang lama", () => {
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
