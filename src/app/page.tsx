import { Schibsted_Grotesk } from "next/font/google";
import { redirect } from "next/navigation";
import { Crowd } from "@/components/Crowd";
import { HowFar } from "@/components/HowFar";
import { SignInButton } from "@/components/SignInButton";
import { CLOSING, DEMO, FAQ, FAQ_TITLE, FOOTER, HERO, STEPS, STEPS_TITLE } from "@/content/landing";
import { auth } from "@/lib/auth/nextauth";
import styles from "./landing.module.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <div className={`${styles.page} ${schibsted.variable}`}>
      <main>
        <section className={styles.hero}>
          <div className={styles.wrap}>
            <p className={styles.brand}>Concert Radar</p>
            <div className={styles.pitch}>
              <h1>{HERO.lines.map((l, i) => <span key={l}>{l}{i < 2 ? ", " : "."}</span>)}</h1>
              <p>{HERO.intro}</p>
              <SignInButton className={styles.cta} />
              <small>{HERO.access}</small>
            </div>
          </div>
          <div className={styles.scene}><Crowd /></div>
        </section>

        <section className={styles.dark}>
          <div className={styles.wrap}>
            <h2>{DEMO.title}</h2>
            <p className={styles.lead}>{DEMO.intro}</p>
            <HowFar />
          </div>
        </section>

        <section className={styles.steps}>
          <div className={styles.wrap}>
            <h2>{STEPS_TITLE}</h2>
            <ol>
              {STEPS.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.body}</p></li>)}
            </ol>
          </div>
        </section>

        <section className={styles.faq}>
          <div className={styles.wrap}>
            <h2>{FAQ_TITLE}</h2>
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>
                  {f.q}
                  <svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden><path d="M10 1v18M1 10h18" /></svg>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.close}>
          <div className={styles.wrap}>
            <h2>{CLOSING}</h2>
            <SignInButton className={styles.cta} />
          </div>
          <div className={styles.scene}><Crowd youAreIn /></div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.wrap}>
          <p>{FOOTER}</p>
          <a href="https://github.com/nimkimi/concert-radar">Source on GitHub</a>
        </div>
      </footer>
    </div>
  );
}
