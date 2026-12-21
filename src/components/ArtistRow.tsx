"use client";

import type { TrackedArtist } from "@prisma/client";
import Link from "next/link";
import { useState } from "react";
import { Letters } from "./Letters";
import { LinkLoading } from "./LinkLoading";

/** Hiding an artist leaves the row where it is until the next visit, so it is easy to undo. */
export function ArtistRow({ artist: { id, name, imageUrl, isExcluded }, shows }: {
  artist: Pick<TrackedArtist, "id" | "name" | "imageUrl" | "isExcluded">;
  /** Ids of upcoming shows within the user's distance. */
  shows: string[];
}) {
  const [hidden, setHidden] = useState(isExcluded);
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");
  const playing = shows.length > 0;

  async function toggle() {
    if (state === "saving") return;
    setState("saving");
    const res = await fetch("/api/artists/exclude", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ artistId: id, isExcluded: !hidden }),
    }).catch(() => null);
    setState(res?.ok ? "idle" : "failed");
    if (res?.ok) setHidden(!hidden);
  }

  return (
    <li className={`flex items-center gap-4 border-b-[3px] border-rail py-3 ${playing ? "pt-6" : ""}`}>
      {imageUrl ? (
        <img src={imageUrl} alt="" loading="lazy" width={56} height={56} className={`size-14 shrink-0 rounded-sm object-cover ${hidden ? "grayscale" : ""}`} />
      ) : (
        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-sm bg-tile text-2xl font-black text-tile-ink">{name[0]}</span>
      )}
      <div className="min-w-0 grow">
        {playing ? (
          <p className={`text-[8cqw] @min-[44rem]:text-[4.7cqw] ${hidden ? "text-ink-soft" : "text-letter"}`}><Letters text={name} rail={[6.3, 13]} /></p>
        ) : (
          <p className="text-lg leading-tight font-extrabold tracking-tight [word-spacing:0.1em] break-words">{name}</p>
        )}
        {state === "failed" ? (
          <p role="alert" className="font-bold text-red-letter">Not saved. Try again.</p>
        ) : hidden ? (
          <p className="text-ink-soft">Hidden</p>
        ) : playing && (
          <Link href={shows.length === 1 ? `/dashboard/concerts/${shows[0]}` : "/dashboard"} className="-mb-2 inline-flex min-h-11 items-center font-bold text-red-letter underline">
            {shows.length === 1 ? "1 show" : `${shows.length} shows`}
            <LinkLoading />
          </Link>
        )}
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-disabled={state === "saving"} // a disabled button would lose keyboard focus
        aria-label={hidden ? `Bring back ${name}` : `Hide ${name}`}
        className="min-h-11 shrink-0 rounded-sm px-3 font-bold underline hover:bg-(--hover) aria-disabled:opacity-60"
      >
        {hidden ? "Bring back" : "Hide"}
      </button>
    </li>
  );
}
