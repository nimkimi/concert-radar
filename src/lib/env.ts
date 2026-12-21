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

/** Public address of the site, without a trailing slash. For links in emails. */
export function siteUrl(): string {
  const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url =
    process.env.AUTH_URL || process.env.NEXTAUTH_URL || (vercelDomain && `https://${vercelDomain}`);
  if (!url) throw new Error("AUTH_URL is not configured");
  return url.replace(/\/+$/, "");
}

export function authSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  return secret;
}
