"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const KINDS = {
  shows: {
    url: "/api/sync-now",
    label: "Check now",
    busy: "Checking…",
    done: (body: { newConcerts: number }) =>
      body.newConcerts === 0 ? "No new shows" : `${body.newConcerts} new ${body.newConcerts === 1 ? "show" : "shows"}`,
  },
  artists: {
    url: "/api/sync-artists",
    label: "Update from Spotify",
    busy: "Updating…",
    done: (body: { upserted: number }) => `${body.upserted} artists up to date`,
  },
};

export function SyncButton({ kind }: { kind: keyof typeof KINDS }) {
  const { url, label, busy, done } = KINDS[kind];
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function sync() {
    setMessage("");
    startTransition(async () => {
      const res = await fetch(url, { method: "POST" }).catch(() => null);
      const body = await res?.json().catch(() => null);
      if (res?.status === 429) {
        const min = Math.ceil(body.retryAfterSec / 60);
        setMessage(`Checked just now. Try again in ${min} min.`);
      } else if (!res?.ok) {
        setMessage("That didn't work. Try again in a moment.");
      } else {
        setMessage(done(body));
        router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-y-2">
      <button type="button" onClick={sync} disabled={pending} className="btn">{pending ? busy : label}</button>
      <span role="status" className="not-empty:ml-4">{message}</span>
    </div>
  );
}
