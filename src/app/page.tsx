import { redirect } from "next/navigation";
import { ExampleBoard } from "@/components/ExampleBoard";
import { Letters } from "@/components/Letters";
import { Masthead } from "@/components/Masthead";
import { SignInButton } from "@/components/SignInButton";
import { CLOSING, DEMO, EXAMPLES, FAQ, FAQ_TITLE, FOOTER, HERO, STEPS, STEPS_TITLE } from "@/content/landing";
import { auth } from "@/lib/auth/nextauth";
import { formatLongEventDate } from "@/lib/format";

// The same words on more, shorter rails.
const PHONE_LINES = ["Your", "artists", "near you", "in your", "inbox"];

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <>
      <Masthead />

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

        <section className="frame pb-20 md:pb-28">
          <h2 className="mb-7 text-3xl font-black tracking-tight md:text-5xl">{STEPS_TITLE}</h2>
          <div className="grid items-start gap-10 xl:grid-cols-[1fr_27rem]">
            <ol className="board pb-3">
              {STEPS.map((s) => (
                <li key={s.title} className="pt-5 @min-[44rem]:pt-7">
                  <h3 className="rail px-[clamp(0.75rem,2.5cqw,1.75rem)] text-[10.4cqw] text-letter @min-[44rem]:text-[5.8cqw]">
                    <Letters text={s.title} rail={[8.7, 16.1]} />
                  </h3>
                  <p className="max-w-[60ch] px-[clamp(0.75rem,2.5cqw,1.75rem)] py-3 text-lg text-ink-soft">{s.body}</p>
                </li>
              ))}
            </ol>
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
            <SignInButton white />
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
      {lines.map((line, n) => (
          <span key={line} className={`rail block px-[0.13em] pt-[0.2em] ${n >= redFrom ? "text-red-letter" : "text-letter"}`}>
            <Letters text={line} rail={[rail, rail]} putUp={n * 9} />
          </span>
      ))}
    </span>
  );
}

// Looks like buildDigestEmail in src/lib/email.ts.
function ExampleEmail() {
  const shows = EXAMPLES.Oslo.slice(0, 3);
  const count = `${shows.length} new shows`;
  const year = new Date().getFullYear() + 1;
  return (
    <figure>
      <div className="overflow-hidden rounded-md shadow-[0_18px_32px_-14px_rgb(0_0_0/0.55)]">
        <p className="bg-tile-ink px-4 py-3 leading-snug text-tile">
          <strong className="block">{count} for you on Concert Radar</strong>
          Concert Radar, this morning
        </p>
        <div className="tile p-3">
          <div className="board pb-4 [&_.letters]:[font-stretch:62%]!">
            <p className="rail px-4 pt-5 text-[2.75rem] text-red-letter"><Letters text={count} rail={[9, 9]} /></p>
            <ul>
              {shows.map((s) => (
                <li key={s.artist}>
                  <p className="rail px-4 pt-5 text-[2.125rem] text-letter"><Letters text={s.artist} rail={[9, 9]} /></p>
                  <p className="px-4 pt-2 leading-snug">
                    <strong>{s.venue}, Oslo</strong><br />
                    {formatLongEventDate(new Date(`${s.day} ${s.month} ${year} 12:00 UTC`), "UTC")}, 20:00<br />
                    <span className="font-extrabold text-red-letter underline">Get tickets</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <figcaption className="mt-4 text-tile-soft">The daily email, with made-up shows.</figcaption>
    </figure>
  );
}
