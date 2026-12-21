"use client";

import { signOut } from "next-auth/react";
import { useState } from "react";

export function AccountPanel({ name, email }: { name: string | null; email: string | null }) {
  const [step, setStep] = useState<"idle" | "confirm" | "deleting" | "failed">("idle");

  async function deleteAccount() {
    setStep("deleting");
    const res = await fetch("/api/account/delete", { method: "POST" }).catch(() => null);
    if (res?.ok) window.location.href = "/";
    else setStep("failed");
  }

  return (
    <section className="mt-12">
      <h2 className="text-2xl font-extrabold tracking-tight">Account</h2>
      <p className="mt-1 text-tile-soft">
        Signed in with Spotify as <span className="font-bold text-tile-ink">{name ?? email ?? "a Spotify user"}</span>.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>
        {step === "idle" && (
          <button type="button" className="btn" onClick={() => setStep("confirm")}>Delete account</button>
        )}
      </div>
      {step !== "idle" && (
        <div role="group" aria-labelledby="delete-title" className="mt-5 rounded-sm border-2 border-current p-5">
          <h3 id="delete-title" className="text-xl font-extrabold">Delete your account?</h3>
          <p className="mt-1 mb-5">Your artists, settings, history and Spotify access are deleted right away. This can&apos;t be undone.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-sign" disabled={step === "deleting"} onClick={deleteAccount}>
              {step === "deleting" ? "Deleting…" : "Yes, delete it"}
            </button>
            <button type="button" className="btn" autoFocus disabled={step === "deleting"} onClick={() => setStep("idle")}>Keep it</button>
          </div>
          {step === "failed" && <p role="alert" className="mt-4 font-bold">The account wasn&apos;t deleted. Try again in a moment.</p>}
        </div>
      )}
    </section>
  );
}
