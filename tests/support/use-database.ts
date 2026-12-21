import { copyFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { inject } from "vitest";

const dir = inject("databaseDir");
const file = `${dir}/${randomUUID()}.db`;
copyFileSync(`${dir}/template.db`, file);
process.env.DATABASE_URL = `file:${file}`;
