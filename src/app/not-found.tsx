import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/Notice";

export const metadata: Metadata = { title: "Page not found · Concert Radar" };

export default function NotFound() {
  return (
    <main className="frame py-8">
      <Notice as="h1" sign="No show" title="There's nothing at this address">
        <p className="mb-5">The link may be old, or the show may have been removed.</p>
        <Link href="/dashboard" className="btn">Go to your shows</Link>
      </Notice>
    </main>
  );
}
