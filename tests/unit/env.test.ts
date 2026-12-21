import { afterEach, expect, it, vi } from "vitest";
import { env } from "@/lib/env";

afterEach(() => vi.unstubAllEnvs());

it("names the variable that is missing", () => {
  vi.stubEnv("CRON_SECRET", "");
  expect(() => env("CRON_SECRET")).toThrow("CRON_SECRET is not configured");
});

it("rejects a malformed key without repeating its value", () => {
  vi.stubEnv("TOKEN_ENCRYPTION_KEY", "not-hex");
  expect(() => env("TOKEN_ENCRYPTION_KEY")).toThrow(/^TOKEN_ENCRYPTION_KEY must be 64 hex characters$/);
});

it("returns a valid value", () => {
  vi.stubEnv("TOKEN_ENCRYPTION_KEY", "ab".repeat(32));
  expect(env("TOKEN_ENCRYPTION_KEY")).toBe("ab".repeat(32));
});
