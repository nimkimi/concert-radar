import type { Metadata } from "next";
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { Notice } from "@/components/Notice";
import { readUnsubscribeToken } from "@/lib/unsubscribe";

export const metadata: Metadata = { title: "Unsubscribe · Concert Radar", robots: { index: false } };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string }>;
}) {
  const { token, done } = await searchParams;
  return (
    <>
      <Masthead />
      <main className="frame py-8">{done ? <Done /> : token && readUnsubscribeToken(token) ? <Ask token={token} /> : <BadLink />}</main>
    </>
  );
}

function Done() {
  return (
    <Notice as="h1" sign="All quiet" title="You're unsubscribed">
      <p className="mb-5">We won&apos;t email you again. You can turn emails back on in settings whenever you like.</p>
      <Link href="/dashboard/settings" className="btn">Open settings</Link>
    </Notice>
  );
}

function Ask({ token }: { token: string }) {
  return (
    <Notice as="h1" sign="No more email?" title="Stop concert emails">
      <p className="mb-5">Your account and your artists stay as they are.</p>
      <form method="post" action={`/api/unsubscribe?token=${encodeURIComponent(token)}`}>
        <button type="submit" className="btn btn-sign">Unsubscribe</button>
      </form>
    </Notice>
  );
}

function BadLink() {
  return (
    <Notice as="h1" sign="Dead link" title="This link doesn't work">
      <p className="mb-5">It may have been cut off. You can also turn emails off in settings.</p>
      <Link href="/dashboard/settings" className="btn">Open settings</Link>
    </Notice>
  );
}
