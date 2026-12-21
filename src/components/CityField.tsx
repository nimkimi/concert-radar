"use client";

import { useEffect, useState } from "react";
import type { Place } from "@/lib/nominatim";

export type City = Pick<Place, "name" | "lat" | "lon">;

const COUNTRY: Record<string, string> = { NO: "Norway", SE: "Sweden", DK: "Denmark" };

/** City search. Arrow keys move through the matches, Enter picks one. */
export function CityField({ value, onChange }: { value: City | null; onChange: (city: City | null) => void }) {
  const [query, setQuery] = useState(value?.name ?? "");
  const [found, setFound] = useState<{ query: string; places: Place[] | "failed" } | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const q = query.trim();
  const searching = q.length >= 2 && !value;

  useEffect(() => {
    if (!searching) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(q)}`, { signal: abort.signal });
        setFound({ query: q, places: res.ok ? await res.json() : "failed" });
        setActive(0);
      } catch {
        if (!abort.signal.aborted) setFound({ query: q, places: "failed" });
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [q, searching]);

  const result = searching && found?.query === q ? found.places : null;
  const places = Array.isArray(result) ? result : [];
  const listOpen = open && places.length > 0;

  function pick(p: Place) {
    onChange(p);
    setQuery(p.name);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") setOpen(false);
    if (!listOpen) return;
    if (e.key === "ArrowDown") setActive((active + 1) % places.length);
    else if (e.key === "ArrowUp") setActive((active + places.length - 1) % places.length);
    else if (e.key === "Enter") pick(places[active]);
    else return;
    e.preventDefault();
  }

  return (
    <div className="relative">
      <label htmlFor="city" className="mb-1.5 block font-bold">City</label>
      <input
        id="city"
        className="field"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={listOpen}
        aria-controls="city-list"
        aria-activedescendant={listOpen ? `city-${active}` : undefined}
        aria-describedby="city-help"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          onChange(null);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      <ul
        id="city-list"
        role="listbox"
        aria-label="Cities"
        hidden={!listOpen}
        className="absolute inset-x-0 z-10 mt-1 overflow-hidden rounded-sm border-2 border-(--field) bg-(--board-lit) shadow-lg"
      >
        {places.map((p, i) => (
          <li
            key={`${p.lat},${p.lon}`}
            id={`city-${i}`}
            role="option"
            aria-selected={i === active}
            // mousedown, so the pick lands before the input loses focus
            onMouseDown={(e) => { e.preventDefault(); pick(p); }}
            className="flex min-h-12 cursor-pointer items-center justify-between gap-4 px-3.5 hover:bg-(--hover) aria-selected:bg-ink aria-selected:text-board"
          >
            <span className="font-bold">{p.name}</span>
            <span>{COUNTRY[p.country] ?? p.country}</span>
          </li>
        ))}
      </ul>
      <p id="city-help" role="status" className="mt-1.5 text-ink-soft">
        {value ? "Distances are measured from here."
          : result === "failed" ? "City search isn't answering. Try again in a moment."
          : result && places.length === 0 ? `No city called “${q}” in Norway, Sweden or Denmark.`
          : "Type a city in Norway, Sweden or Denmark and pick it from the list."}
      </p>
    </div>
  );
}
