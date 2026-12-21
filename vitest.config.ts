import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    globalSetup: "tests/support/create-database.ts",
    setupFiles: "tests/support/use-database.ts",
    // next-auth imports "next/server" without an extension, which plain Node refuses.
    server: { deps: { inline: ["next-auth"] } },
    // Fixed values, so nothing from the developer's own environment leaks in.
    env: {
      TURSO_DATABASE_URL: "",
      TOKEN_ENCRYPTION_KEY: "ab".repeat(32),
      SPOTIFY_CLIENT_ID: "test-client",
      SPOTIFY_CLIENT_SECRET: "test-secret",
      CRON_SECRET: "test-cron-secret",
      AUTH_URL: "https://radar.example",
      AUTH_SECRET: "test-auth-secret",
    },
  },
});
