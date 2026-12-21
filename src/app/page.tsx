import { redirect } from "next/navigation";
import { ExampleBoard } from "@/components/ExampleBoard";
import { Letters } from "@/components/Letters";
import { SignInButton } from "@/components/SignInButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CLOSING, DEMO, EXAMPLES, FAQ, FAQ_TITLE, FOOTER, HERO, STEPS, STEPS_TITLE } from "@/content/landing";
import { auth } from "@/lib/auth/nextauth";
import { fitLetters } from "@/lib/letters";

// The same words on more, shorter rails.
const PHONE_LINES = ["Your", "artists", "near you", "in your", "inbox"];

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <>
      <header className="frame flex items-center justify-between py-3">
        <span className="text-lg font-black uppercase [font-stretch:125%]">Concert Radar</span>
        <ThemeToggle />
      </header>

      <main>
        <section className="frame pb-14 md:pb-20">
          <h1 className="board">
            <span className="sr-only">{HERO.lines.join(", ")}.</span>
            <Rails lines={PHONE_LINES} rail={4.05} redFrom={3} className="text-[23.2cqw] md:hidden" />
            <Rails lines={HERO.lines} rail={7.25} redFrom={2} className="text-[13.3cqw] max-md:hidden" />
          </h1>
          <div className="mt-6 flex flex-col gap-6 md:mt-8 md:flex-row md:items-start md:justify-between md:gap-12">
            <p className="max-w-[38rem] text-lg md:text-xl">{HERO.intro}</p>
            <div className="shrink-0">
              <SignInButton className="w-full" />
              <p className="mt-3 text-tile-soft md:max-w-72">{HERO.access}</p>
            </div>
          </div>
        </section>

        <section className="frame pb-20 md:pb-28">
          <h2 className="mb-2 text-3xl font-black tracking-tight md:text-5xl">{DEMO.title}</h2>
          <p className="mb-7 text-lg text-tile-soft">{DEMO.intro}</p>
          <ExampleBoard />
        </section>

        <section className="bg-board text-ink">
          <div className="frame grid gap-14 py-20 md:py-28 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-20">
            <div>
              <h2 className="mb-14 max-w-[13ch] text-4xl leading-none font-black tracking-tight md:text-7xl">{STEPS_TITLE}</h2>
              <ol className="space-y-9">
                {STEPS.map((s) => (
                  <li key={s.title} className="border-b-[3px] border-rail pb-8">
                    <h3 className="mb-2 text-2xl font-extrabold tracking-tight md:text-3xl">{s.title}</h3>
                    <p className="max-w-[52ch] text-lg text-ink-soft">{s.body}</p>
                  </li>
                ))}
              </ol>
            </div>
            <ExampleEmail />
          </div>
        </section>

        <section className="frame grid gap-10 py-20 md:py-28 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-3xl font-black tracking-tight md:text-5xl">{FAQ_TITLE}</h2>
          <div className="border-t-2 border-tile-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group border-b-2 border-tile-line">
                <summary className="flex min-h-16 items-center justify-between gap-6 py-4 text-xl font-bold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" className="shrink-0 transition-transform group-open:rotate-45" aria-hidden>
                    <path d="M10 2v16M2 10h16" />
                  </svg>
                </summary>
                <p className="max-w-[62ch] pb-6 text-lg text-tile-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-(--red) text-white">
          <div className="frame flex flex-col items-start gap-9 py-16 md:py-24 lg:flex-row lg:items-end lg:justify-between">
            <h2 className="max-w-[12ch] text-5xl leading-[0.95] font-black tracking-tight md:text-8xl">{CLOSING}</h2>
            <SignInButton />
          </div>
        </section>
      </main>

      <footer className="frame flex flex-wrap justify-between gap-x-10 gap-y-3 py-10 text-tile-soft">
        <p>{FOOTER}</p>
        <a href="https://github.com/nimkimi/concert-radar" className="text-tile-ink underline">Source on GitHub</a>
      </footer>
    </>
  );
}

function Rails({ lines, rail, redFrom, className }: { lines: string[]; rail: number; redFrom: number; className: string }) {
  return (
    <span aria-hidden className={`block pt-[0.18em] pb-[0.2em] ${className}`}>
      {lines.map((line, n) => {
        const { stretch, scale } = fitLetters(line, rail);
        return (
          <span key={line} className={`rail block px-[0.13em] pt-[0.2em] ${n >= redFrom ? "text-red-letter" : "text-letter"}`}>
            <span
              className="letters"
              style={{ "--stretch": `${stretch}%`, "--stretch-wide": `${stretch}%`, "--scale": scale, "--scale-wide": scale } as React.CSSProperties}
            >
              {[...line].map((c, k) =>
                c === " " ? " " : (
                  <span key={k} className="put-up inline-block" style={{ "--i": n * 9 + k, "--tilt": `${((k * 7) % 11) - 5}deg` } as React.CSSProperties}>{c}</span>
                ),
              )}
            </span>
          </span>
        );
      })}
    </span>
  );
}

function ExampleEmail() {
  const shows = EXAMPLES.Oslo.slice(0, 3);
  return (
    <figure className="self-start lg:sticky lg:top-10">
      <div className="tile rounded-md p-4 pt-3 text-tile-ink shadow-[0_18px_32px_-14px_rgb(0_0_0/0.5)]">
        <p className="mb-3 text-[0.9375rem]">
          <strong className="block text-lg">{shows.length} new concerts for you</strong>
          <span className="text-tile-soft">Concert Radar, this morning</span>
        </p>
        <div className="board pb-5">
          <ul>
            {shows.map((s) => (
              <li key={s.artist}>
                <ShowInEmail {...s} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className="mt-4 text-ink-soft">The daily email, with made-up shows.</figcaption>
    </figure>
  );
}

function ShowInEmail({ artist, venue, day, month, km }: (typeof EXAMPLES)[string][number]) {
  return (
    <div className="show">
      <span className="show-artist"><Letters text={artist} rail={[8.9, 8.9]} /></span>
      <span className="show-date">{Number(day)} {month}</span>
      <span className="show-info"><strong>{venue}</strong>, {km} km away</span>
    </div>
  );
}
