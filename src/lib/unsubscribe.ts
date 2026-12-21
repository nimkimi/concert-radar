import { createHmac, timingSafeEqual } from "node:crypto";
import { authSecret, siteUrl } from "./env";

function sign(userId: string): Buffer {
  return createHmac("sha256", authSecret()).update(`unsubscribe:${userId}`).digest();
}

/** Lets the holder turn off emails for this user, and nothing else. */
export function unsubscribeToken(userId: string): string {
  return `${userId}.${sign(userId).toString("base64url")}`;
}

/** Returns the user id, or null when the token is not one of ours. */
export function readUnsubscribeToken(token: string | null | undefined): string | null {
  const [userId, signature] = token?.split(".") ?? [];
  if (!userId || !signature) return null;
  const given = Buffer.from(signature, "base64url");
  const expected = sign(userId);
  return given.length === expected.length && timingSafeEqual(given, expected) ? userId : null;
}

/** The page a person lands on; it asks before changing anything, since mail scanners follow links. */
export function unsubscribePageUrl(userId: string): string {
  return `${siteUrl()}/unsubscribe?token=${unsubscribeToken(userId)}`;
}

/** Headers behind the mail client's own unsubscribe button (RFC 8058). */
export function unsubscribeHeaders(userId: string): Record<string, string> {
  return {
    "List-Unsubscribe": `<${siteUrl()}/api/unsubscribe?token=${unsubscribeToken(userId)}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}
