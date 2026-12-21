"use client";

import { useLinkStatus } from "next/link";

/**
 * Put inside a <Link>: the link pulses while its page loads. There is no
 * loading.tsx on purpose. With one (or any Suspense boundary around the page),
 * router.refresh() keeps showing the old page in production builds of
 * Next.js 16.2.6.
 */
export function LinkLoading() {
  const { pending } = useLinkStatus();
  return pending && <span role="status" className="link-loading sr-only">Loading</span>;
}
