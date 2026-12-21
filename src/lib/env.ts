import { z } from "zod";

// Server configuration. Values are checked when they are read, not at startup,
// so a missing email key cannot take sign-in down with it.
const SCHEMA = {
  TOKEN_ENCRYPTION_KEY: z.string().regex(/^[0-9a-f]{64}$/i, "must be 64 hex characters"),
  SPOTIFY_CLIENT_ID: z.string().min(1),
  SPOTIFY_CLIENT_SECRET: z.string().min(1),
  CRON_SECRET: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  RESEND_FROM: z.string().min(1),
};

export function env(name: keyof typeof SCHEMA): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  const result = SCHEMA[name].safeParse(value);
  if (!result.success) throw new Error(`${name} ${result.error.issues[0].message}`);
  return result.data;
}
