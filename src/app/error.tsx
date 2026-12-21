"use client";

import { Notice } from "@/components/Notice";

export default function ErrorPage({ unstable_retry }: { error: Error; unstable_retry: () => void }) {
  return (
    <div className="frame py-8">
      <Notice as="h1" sign="Sorry" title="This page didn't load">
        <p className="mb-5">Something went wrong on our side. Your account and settings are as you left them.</p>
        <button type="button" onClick={() => unstable_retry()} className="btn btn-sign">Try again</button>
      </Notice>
    </div>
  );
}
