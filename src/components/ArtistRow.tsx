"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ArtistRow({ id, name, imageUrl, shows, isExcluded }: {
  id: string;
  name: string;
  imageUrl: string | null;
  /** Upcoming shows within the user's distance. */
  shows: number;
  isExcluded: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");

  async function toggle() {
    setState("saving");
    const res = await fetch("/api/artists/exclude", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ artistId: id, isExcluded: !isExcluded }),
    }).catch(() => null);
    setState(res?.ok ? "idle" : "failed");
    if (res?.ok) router.refresh();
  }

  return (
    <li className="flex items-center gap-4 border-b-[3px] border-rail py-3">
      {imageUrl ? (
        <img src={imageUrl} alt="" loading="lazy" width={56} height={56} className={`size-14 shrink-0 rounded-sm object-cover ${isExcluded ? "grayscale" : ""}`} />
      ) : (
        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-sm bg-tile text-2xl font-black text-tile-ink">{name[0]}</span>
      )}
      <div className="min-w-0 grow">
        <p className="text-lg leading-tight font-extrabold tracking-tight break-words">{name}</p>
        <p role={state === "failed" ? "alert" : undefined} className={shows > 0 || state === "failed" ? "font-bold text-red-letter" : "text-ink-soft"}>
          {state === "failed" ? "Not saved. Try again." : isExcluded ? "Hidden" : shows === 0 ? "No shows now" : shows === 1 ? "1 show" : `${shows} shows`}
        </p>
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={state === "saving"}
        aria-label={isExcluded ? `Bring back ${name}` : `Hide ${name}`}
        className="min-h-11 shrink-0 rounded-sm px-3 font-bold underline hover:bg-(--hover) disabled:opacity-60"
      >
        {isExcluded ? "Bring back" : "Hide"}
      </button>
    </li>
  );
}
