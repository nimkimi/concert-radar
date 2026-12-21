"use client";

import { useState } from "react";
import { CityField, type City } from "./CityField";

const DISTANCES = [
  { km: 25, label: "25 km" },
  { km: 50, label: "50 km" },
  { km: 100, label: "100 km" },
  { km: 9999, label: "All three countries" },
];

const FREQUENCIES = [
  { value: "DAILY_DIGEST", title: "One email a day", body: "All new shows together." },
  { value: "INSTANT", title: "One email per show", body: "Sent after the same morning check." },
] as const;

export type Settings = {
  cityName: string | null;
  latitude: number | null;
  longitude: number | null;
  radiusKm: number;
  notificationsEnabled: boolean;
  notificationFrequency: (typeof FREQUENCIES)[number]["value"];
};

export function SettingsForm({ initial, email }: { initial: Settings; email: string | null }) {
  const [city, setCity] = useState<City | null>(
    initial.cityName && initial.latitude != null && initial.longitude != null
      ? { name: initial.cityName, lat: initial.latitude, lon: initial.longitude }
      : null,
  );
  const [km, setKm] = useState((DISTANCES.find((d) => initial.radiusKm <= d.km) ?? DISTANCES[3]).km);
  const [emails, setEmails] = useState(initial.notificationsEnabled);
  const [frequency, setFrequency] = useState(initial.notificationFrequency);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed" | "no-city">("idle");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!city) {
      setStatus("no-city");
      document.getElementById("city")?.focus();
      return;
    }
    setStatus("saving");
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityName: city.name,
        latitude: city.lat,
        longitude: city.lon,
        radiusKm: km,
        notificationsEnabled: emails,
        notificationFrequency: frequency,
      }),
    }).catch(() => null);
    setStatus(res?.ok ? "saved" : "failed");
  }

  // Any change makes the last message out of date.
  const edit = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setStatus("idle");
  };

  return (
    <form onSubmit={save} className="board">
      <section className="px-5 py-7 md:px-8 md:py-9">
        <h2 className="mb-5 text-2xl font-extrabold tracking-tight">Where you go to concerts</h2>
        <CityField value={city} onChange={edit(setCity)} />
        <fieldset className="mt-7">
          <legend className="mb-2 font-bold">Distance</legend>
          <div className="choices">
            {DISTANCES.map((d) => (
              <label key={d.km}>
                <input type="radio" name="km" checked={km === d.km} onChange={() => edit(setKm)(d.km)} />
                {d.label}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="border-t-[3px] border-rail px-5 py-7 md:px-8 md:py-9">
        <h2 className="mb-4 text-2xl font-extrabold tracking-tight">Email</h2>
        <label className="flex cursor-pointer items-center justify-between gap-6">
          <span>
            <span className="block font-bold">Email me about new shows</span>
            <span className="text-ink-soft">{email ? `To ${email}. ` : "Your Spotify account has no email address. "}No new shows, no email.</span>
          </span>
          <input type="checkbox" role="switch" className="switch" checked={emails} onChange={(e) => edit(setEmails)(e.target.checked)} />
        </label>
        <fieldset disabled={!emails} className="mt-6 disabled:opacity-55">
          <legend className="sr-only">How often</legend>
          <div className="choices">
            {FREQUENCIES.map((f) => (
              <label key={f.value} className="grow basis-60 place-items-start! py-3!">
                <input type="radio" name="frequency" checked={frequency === f.value} onChange={() => edit(setFrequency)(f.value)} />
                {f.title}
                <span className="block font-normal">{f.body}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t-[3px] border-rail px-5 py-6 md:px-8">
        <button type="submit" disabled={status === "saving"} className="btn btn-sign max-sm:w-full">
          {status === "saving" ? "Saving…" : "Save"}
        </button>
        <p role="status" className={status === "failed" || status === "no-city" ? "font-bold text-red-letter" : "font-bold"}>
          {status === "saved" && "Saved."}
          {status === "failed" && "Not saved. Try again in a moment."}
          {status === "no-city" && "Pick a city from the list first."}
        </p>
      </div>
    </form>
  );
}
