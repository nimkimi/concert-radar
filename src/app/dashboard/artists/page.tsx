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

  const shows = new Map<string, number>();
  for (const { representative } of await getDedupedConcertsForUser(prisma, session.user.id)) {
    const name = normalizeArtistName(representative.artistName);
    shows.set(name, (shows.get(name) ?? 0) + 1);
  }
  const showsFor = (name: string) => shows.get(normalizeArtistName(name)) ?? 0;

  const hidden = user.trackedArtists.filter((a) => a.isExcluded);
  // Artists with shows first. The sort is stable, so the rest stay in A to Z order.
  const listed = user.trackedArtists
    .filter((a) => !a.isExcluded)
    .sort((a, b) => Number(showsFor(b.name) > 0) - Number(showsFor(a.name) > 0));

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
          <ArtistList artists={listed} showsFor={showsFor} />
          {hidden.length > 0 && (
            <>
              <h2 className="mt-12 text-2xl font-extrabold tracking-tight">Hidden</h2>
              <p className="mb-2 text-ink-soft">We don&apos;t look for or email their shows.</p>
              <ArtistList artists={hidden} showsFor={showsFor} />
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

function ArtistList({ artists, showsFor }: {
  artists: { id: string; name: string; imageUrl: string | null; isExcluded: boolean }[];
  showsFor: (name: string) => number;
}) {
  return (
    <ul className="grid gap-x-10 md:grid-cols-2 xl:grid-cols-3">
      {artists.map((a) => (
        <ArtistRow key={a.id} id={a.id} name={a.name} imageUrl={a.imageUrl} shows={showsFor(a.name)} isExcluded={a.isExcluded} />
      ))}
    </ul>
  );
}
