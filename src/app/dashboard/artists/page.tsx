import type { TrackedArtist } from "@prisma/client";
import { redirect } from "next/navigation";
import { ArtistRow } from "@/components/ArtistRow";
import { Notice } from "@/components/Notice";
import { PageHead } from "@/components/PageHead";
import { SyncButton } from "@/components/SyncButton";
import { auth } from "@/lib/auth/nextauth";
import { prisma } from "@/lib/db";
import { formatRelativeMinutes } from "@/lib/format";
import { normalizeArtistName } from "@/lib/normalize";
import { getDedupedConcertsForUser } from "@/lib/sync";

export const dynamic = "force-dynamic";

export default async function ArtistsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { lastArtistSyncAt: true, trackedArtists: { orderBy: { name: "asc" } } },
  });
  if (!user) redirect("/");

  const shows = new Map<string, string[]>();
  for (const { representative } of await getDedupedConcertsForUser(prisma, session.user.id)) {
    const name = normalizeArtistName(representative.artistName);
    shows.set(name, [...(shows.get(name) ?? []), representative.id]);
  }
  const showsFor = (name: string) => shows.get(normalizeArtistName(name)) ?? [];

  const hidden = user.trackedArtists.filter((a) => a.isExcluded);
  const listed = user.trackedArtists.filter((a) => !a.isExcluded);
  const playing = listed.filter((a) => showsFor(a.name).length > 0);
  const quiet = listed.filter((a) => showsFor(a.name).length === 0);

  return (
    <>
      <PageHead
        title={`${listed.length} ${listed.length === 1 ? "artist" : "artists"}`}
        sub={`From your Spotify${user.lastArtistSyncAt ? ` · updated ${formatRelativeMinutes(user.lastArtistSyncAt)}` : ""}`}
      >
        <SyncButton kind="artists" />
      </PageHead>

      {user.trackedArtists.length === 0 ? (
        <Notice sign="Who's on?" title="No artists here yet">
          <p>Use the button above to read them from Spotify. We look for your most-played artists and everyone you follow.</p>
        </Notice>
      ) : (
        <div className="board px-4 pt-2 pb-8 md:px-7">
          {playing.length > 0 && (
            <ul>
              {playing.map((a) => <ArtistRow key={a.id} artist={a} shows={showsFor(a.name)} />)}
            </ul>
          )}
          {quiet.length > 0 && (
            <>
              <h2 className="mt-10 mb-2 text-2xl font-extrabold tracking-tight">No shows now</h2>
              <ArtistList artists={quiet} />
            </>
          )}
          {hidden.length > 0 && (
            <>
              <h2 className="mt-12 text-2xl font-extrabold tracking-tight">Hidden</h2>
              <p className="mb-2 text-ink-soft">We don&apos;t look for or email their shows.</p>
              <ArtistList artists={hidden} />
            </>
          )}
        </div>
      )}

      <section className="mt-12 max-w-[62ch]">
        <h2 className="mb-2 text-2xl font-extrabold tracking-tight">Where this list comes from</h2>
        <p className="text-tile-soft">
          Your 50 most-played artists from the last six months or so, and everyone you follow on Spotify.
          If that gives fewer than five, we add artists from your saved albums.
        </p>
      </section>
    </>
  );
}

function ArtistList({ artists }: { artists: TrackedArtist[] }) {
  return (
    <ul className="grid gap-x-10 md:grid-cols-2 xl:grid-cols-3">
      {artists.map((a) => <ArtistRow key={a.id} artist={a} shows={[]} />)}
    </ul>
  );
}
