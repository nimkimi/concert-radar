import Link from "next/link";
import { redirect } from "next/navigation";
import { Letters } from "@/components/Letters";
import { Notice } from "@/components/Notice";
import { PageHead } from "@/components/PageHead";
import { RefreshUntilReady } from "@/components/RefreshUntilReady";
import { ShowRow } from "@/components/ShowRow";
import { SyncButton } from "@/components/SyncButton";
import { auth } from "@/lib/auth/nextauth";
import { prisma } from "@/lib/db";
import {
  formatDistanceKm,
  formatEventTime,
  formatRelativeMinutes,
  formatShortDate,
  formatSign,
  formatWeekday,
} from "@/lib/format";
import { getDedupedConcertsForUser } from "@/lib/sync";
import { groupByHorizon } from "@/lib/time-horizon";

export const dynamic = "force-dynamic";

type Show = Awaited<ReturnType<typeof getDedupedConcertsForUser>>[number];

// The first check takes a few minutes at most. After this, assume it failed.
const FIRST_CHECK_MS = 6 * 60_000;

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      cityName: true,
      radiusKm: true,
      lastConcertSyncAt: true,
      createdAt: true,
      _count: { select: { trackedArtists: { where: { isExcluded: false } } } },
    },
  });
  if (!user) redirect("/");

  const shows = await getDedupedConcertsForUser(prisma, session.user.id);
  const [next, ...later] = shows;
  const firstCheck =
    !user.lastConcertSyncAt && Date.now() - user.createdAt.getTime() < FIRST_CHECK_MS;

  const count = `${shows.length} ${shows.length === 1 ? "show" : "shows"}`;
  const everywhere = !user.cityName || user.radiusKm === 9999;
  const sub = [
    everywhere ? "Norway, Sweden and Denmark" : `Within ${user.radiusKm} km`,
    `${user._count.trackedArtists} artists`,
    user.lastConcertSyncAt ? `checked ${formatRelativeMinutes(user.lastConcertSyncAt)}` : "not checked yet",
  ].join(" · ");

  return (
    <>
      <PageHead title={firstCheck ? "Your shows" : everywhere ? count : `${count} near ${user.cityName}`} sub={firstCheck ? undefined : sub}>
        {!firstCheck && <SyncButton kind="shows" />}
      </PageHead>

      {!user.cityName && (
        <div className="mb-8">
          <Notice sign="Where to?" title="Pick your city">
            <p className="mb-5">
              {firstCheck && "We're looking for your shows now, which can take a few minutes. "}
              Until you pick a city, we show and email concerts from all of Norway, Sweden and Denmark.
            </p>
            {firstCheck && <RefreshUntilReady />}
            <Link href="/dashboard/settings" className="btn btn-sign">Pick a city</Link>
          </Notice>
        </div>
      )}

      {next ? (
        <>
          <NextShow key={next.key} show={next} main={!!user.cityName} />
          {groupByHorizon(later, (s) => s.representative.eventDate).map(({ horizon, title, items }) => (
            <section key={horizon} className="mt-10">
              <h2 className="mb-3 text-2xl font-extrabold tracking-tight">{title}</h2>
              <ul className="board pb-6">
                {items.map((s) => <li key={s.key}><UpcomingShow show={s} /></li>)}
              </ul>
            </section>
          ))}
        </>
      ) : firstCheck ? user.cityName && (
        <Notice sign="One moment" title="We're looking for your shows">
          <p>This is the first check, so it can take a few minutes. The page updates by itself.</p>
          <RefreshUntilReady />
        </Notice>
      ) : (
        <Notice sign="Nothing yet" title="None of your artists have a show here right now">
          <p className="mb-5">We check again every morning and email you when one turns up. A longer distance finds more.</p>
          <Link href="/dashboard/settings" className="btn">Change the distance</Link>
        </Notice>
      )}
    </>
  );
}

function details({ representative: c, distanceKm }: Show): string {
  const weekday = formatWeekday(c.eventDate, c.venueTimezone);
  const time = formatEventTime(c.eventDate, c.venueTimezone);
  return [
    c.status === "POSTPONED" ? null : time === "Time TBA" ? `${weekday}, time TBA` : `${weekday} ${time}`,
    formatDistanceKm(distanceKm),
  ].filter(Boolean).join(" · ");
}

function UpcomingShow({ show }: { show: Show }) {
  const c = show.representative;
  return (
    <ShowRow
      href={`/dashboard/concerts/${c.id}`}
      date={formatShortDate(c.eventDate, c.venueTimezone)}
      artist={c.artistName}
      venue={`${c.venueName}, ${c.venueCity}`}
      details={details(show)}
      postponed={c.status === "POSTPONED"}
    />
  );
}

/** `main`: buying tickets is the main action on the page. */
function NextShow({ show, main }: { show: Show; main: boolean }) {
  const c = show.representative;
  return (
    <section className="board" aria-label="Next show">
      <div className="text-[20cqw] @min-[44rem]:text-[12cqw]">
        <h2 className="rail px-[clamp(0.75rem,2.5cqw,1.75rem)] pt-[0.32em] text-letter">
          <Letters text={c.artistName} rail={[4.6, 7.9]} putUp={0} />
        </h2>
      </div>
      <div className="flex flex-col gap-5 px-[clamp(0.75rem,2.5cqw,1.75rem)] py-5 @min-[44rem]:flex-row @min-[44rem]:items-center @min-[44rem]:gap-10">
        <p className="text-[2rem] text-red-letter @min-[44rem]:text-[2.75rem]">
          <Letters text={formatSign(c)} rail={[9, 9]} />
        </p>
        <p className="grow text-lg leading-snug text-ink-soft">
          <strong className="text-ink">{c.venueName}, {c.venueCity}</strong><br />
          {c.status === "POSTPONED" && "The date was "}{[formatShortDate(c.eventDate, c.venueTimezone), details(show)].filter(Boolean).join(" · ")}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href={`/dashboard/concerts/${c.id}`} className="btn max-sm:grow">Details</Link>
          {show.ticketUrl && (
            <a href={show.ticketUrl} target="_blank" rel="noopener noreferrer" className={`btn max-sm:grow ${main ? "btn-sign" : ""}`}>Get tickets</a>
          )}
        </div>
      </div>
    </section>
  );
}
