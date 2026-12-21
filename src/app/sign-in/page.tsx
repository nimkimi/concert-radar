import type { Metadata } from "next";
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { Notice } from "@/components/Notice";
import { SignInButton } from "@/components/SignInButton";

export const metadata: Metadata = { title: "Sign in · Concert Radar", robots: { index: false } };

type Problem = { sign: string; title: string; body: string };

// Auth.js sends people here with ?error=<type> when signing in fails.
const PROBLEMS: Record<string, Problem> = {
  // Spotify sent them back without signing in, usually because they said no.
  OAuthCallbackError: {
    sign: "Not signed in",
    title: "Spotify didn't sign you in",
    body: "If you pressed Cancel, nothing was shared. Connect again whenever you like.",
  },
  OAuthAccountNotLinked: {
    sign: "Not signed in",
    title: "This email address is already in use",
    body: "Another Spotify account with the same address has signed in here. Use that account instead.",
  },
};

const REFUSED: Problem = {
  sign: "Not on the list",
  title: "Spotify didn't let you in",
  body: "Spotify limits this app to invited accounts for now, and yours is probably not one of them. If you have been invited, check that you are using the same Spotify account, and try again.",
};

const SIGN_IN: Problem = {
  sign: "Come in",
  title: "Sign in with Spotify",
  body: "Spotify limits this app to invited accounts for now.",
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { sign, title, body } = error ? (PROBLEMS[error] ?? REFUSED) : SIGN_IN;

  return (
    <>
    <Masthead />
    <main className="frame py-8">
      <Notice as="h1" sign={sign} title={title}>
        <p className="mb-6">{body}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <SignInButton />
          <Link href="/" className="font-bold text-ink underline">What is Concert Radar?</Link>
        </div>
      </Notice>
    </main>
    </>
  );
}
