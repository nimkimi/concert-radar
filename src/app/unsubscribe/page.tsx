import type { Metadata } from "next";
import Link from "next/link";
import { readUnsubscribeToken } from "@/lib/unsubscribe";

export const metadata: Metadata = { title: "Unsubscribe · Concert Radar", robots: { index: false } };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string }>;
}) {
  const { token, done } = await searchParams;

  return (
    <main className="cr-frame-narrow py-24">
      {done ? (
        <>
          <h1 className="text-3xl font-bold mb-3">You&apos;re unsubscribed.</h1>
          <p className="mb-8">
            We won&apos;t email you again. You can turn emails back on in settings whenever you like.
          </p>
          <Link href="/dashboard/settings" className="cr-btn cr-btn--secondary">
            Open settings
          </Link>
        </>
      ) : token && readUnsubscribeToken(token) ? (
        <>
          <h1 className="text-3xl font-bold mb-3">Stop concert emails?</h1>
          <p className="mb-8">Your account and your artists stay as they are.</p>
          <form method="post" action={`/api/unsubscribe?token=${encodeURIComponent(token)}`}>
            <button type="submit" className="cr-btn cr-btn--primary">
              Unsubscribe
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-bold mb-3">This link doesn&apos;t work.</h1>
          <p className="mb-8">It may have been cut off. You can also turn emails off in settings.</p>
          <Link href="/dashboard/settings" className="cr-btn cr-btn--secondary">
            Open settings
          </Link>
        </>
      )}
    </main>
  );
}
