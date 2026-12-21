import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    databaseDir: string;
  }
}

/** Runs the migrations once, into an empty database that every test file copies. */
export default function setup(project: TestProject) {
  const dir = mkdtempSync(path.join(tmpdir(), "concert-radar-test-"));
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: `file:${dir}/template.db` },
    stdio: "pipe",
  });
  project.provide("databaseDir", dir);
  return () => rmSync(dir, { recursive: true });
}
