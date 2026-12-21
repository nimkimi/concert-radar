import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Letters } from "@/components/Letters";
import { ShareButton } from "@/components/ShareButton";
import { auth } from "@/lib/auth/nextauth";
import { prisma } from "@/lib/db";
import { haversineKm } from "@/lib/geo";
import { normalizeArtistName } from "@/lib/normalize";
import { SOURCE_LABEL } from "@/lib/sources/labels";
import { pickPrioritySource } from "@/lib/sources/priority";
import { formatCountdown, formatDistanceKm, formatEventTime, formatLongEventDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ConcertDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/");
  const { id } = await params;

  const representative = await prisma.concert.findUnique({ where: { id } });
  if (!representative) notFound();

  const dayStart = new Date(representative.eventDate);
  dayStart.setUTCHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

  const sameDay = await prisma.concert.findMany({
    where: {
      eventDate: { gte: dayStart, lt: dayEnd },
      venueCity: representative.venueCity,
    },
  });
  const repNorm = normalizeArtistName(representative.artistName);
  const groupRows = sameDay.filter(
    (c) => normalizeArtistName(c.artistName) === repNorm,
  );
  const sources = [...new Set(groupRows.map((r) => r.source))];
  const winnerSource = pickPrioritySource(sources);
  const winnerRow =
    groupRows.find((r) => r.source === winnerSource) ?? representative;

  const otherListings = groupRows.filter((r) => r.source !== winnerSource && r.ticketUrl);

  const [user, allTracked] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { latitude: true, longitude: true },
    }),
    prisma.trackedArtist.findMany({
      where: { userId: session.user.id },
      select: { name: true, imageUrl: true, spotifyArtistId: true },
    }),
  ]);
  if (!user) redirect("/");

  const artist = allTracked.find((a) => normalizeArtistName(a.name) === repNorm);

  const { latitude, longitude, venueTimezone: tz, venueName, venueCity, artistName, eventDate, status } = representative;
  const distance =
    user.latitude != null && user.longitude != null && latitude != null && longitude != null
      ? formatDistanceKm(haversineKm({ lat: user.latitude, lon: user.longitude }, { lat: latitude, lon: longitude }))
      : null;
  const longDate = formatLongEventDate(eventDate, tz);
  const sign = { UPCOMING: formatCountdown(eventDate, tz), POSTPONED: "Postponed", CANCELLED: "Cancelled" }[status];

  return (
    <>
      <Link href="/dashboard" className="-mt-2 mb-3 inline-flex min-h-11 items-center gap-2 font-bold">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M14 5l-7 7 7 7" />
        </svg>
        All shows
      </Link>

      <article className="board">
        <div className="text-[20cqw] @min-[44rem]:text-[12.4cqw]">
          <h1 className="rail px-[clamp(0.75rem,2.5cqw,1.75rem)] pt-[0.32em] text-letter">
            <Letters text={artistName} rail={[4.6, 7.65]} />
          </h1>
          <p className="rail px-[clamp(0.75rem,2.5cqw,1.75rem)] pt-[0.35em] text-red-letter">
            <Letters text={sign} rail={[4.6, 7.65]} />
          </p>
        </div>

        <div className="grid gap-x-12 gap-y-8 px-[clamp(0.75rem,2.5cqw,1.75rem)] py-7 @min-[44rem]:grid-cols-[1fr_16rem] @min-[44rem]:py-9">
          <div>
            <dl className="grid gap-5 text-xl leading-snug @min-[44rem]:grid-cols-2">
              <Fact term={status === "POSTPONED" ? "Original date" : "When"}>{longDate}<br />{formatEventTime(eventDate, tz)}</Fact>
              <Fact term="Where">{venueName}<br />{venueCity}</Fact>
              <Fact term="Distance">
                {distance ?? (user.latitude == null ? <Link href="/dashboard/settings">Pick your city to see it</Link> : "Not known")}
              </Fact>
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              {winnerRow.ticketUrl && status !== "CANCELLED" && (
                <a href={winnerRow.ticketUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sign btn-big max-sm:w-full">
                  Get tickets on {SOURCE_LABEL[winnerSource]}
                </a>
              )}
              <ShareButton title={`${artistName}, ${venueName}`} text={`${artistName} at ${venueName}, ${venueCity}, ${longDate}`} />
            </div>
            {!winnerRow.ticketUrl && <p className="mt-4 text-ink-soft">We don&apos;t have a ticket link for this show.</p>}
            {otherListings.length > 0 && (
              <p className="mt-6">
                Also on{" "}
                {otherListings.map((r, i) => (
                  <span key={r.id}>{i > 0 && ", "}<a href={r.ticketUrl!} target="_blank" rel="noopener noreferrer" className="font-bold underline">{SOURCE_LABEL[r.source]}</a></span>
                ))}
              </p>
            )}
            <p className="mt-6 max-w-[52ch] text-ink-soft">
              Plans change. We don&apos;t email you if a show moves or is cancelled, so check the ticket page before you travel.
            </p>
          </div>

          {artist?.imageUrl && (
            <a href={`https://open.spotify.com/artist/${artist.spotifyArtistId}`} target="_blank" rel="noopener noreferrer" className="block max-w-64 font-bold">
              <img src={artist.imageUrl} alt="" width={256} height={256} className="mb-2 aspect-square w-full rounded-sm object-cover" />
              <span className="underline">Listen on Spotify</span>
            </a>
          )}
        </div>
      </article>
    </>
  );
}

function Fact({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-base text-ink-soft">{term}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}
