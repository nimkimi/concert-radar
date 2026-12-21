"use client";

import { useState } from "react";

export function ShareButton({ title, text }: { title: string; text: string }) {
  const [label, setLabel] = useState("Share");

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      // Rejects when the user closes the share sheet; nothing to do then.
      await navigator.share({ title, text, url }).catch(() => {});
      return;
    }
    setLabel(await navigator.clipboard.writeText(url).then(() => "Link copied", () => "Couldn't copy"));
    setTimeout(() => setLabel("Share"), 2500);
  }

  return (
    <button type="button" onClick={share} className="btn btn-big">
      <span role="status">{label}</span>
    </button>
  );
}
