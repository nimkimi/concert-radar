"use client";

import { useState } from "react";
import { DEMO, EXAMPLES } from "@/content/landing";
import { ShowRow } from "./ShowRow";

const DISTANCES = [25, 50, 100];
const BLANK = "\u00a0";
const CITIES = Object.keys(EXAMPLES);

/** Rails stay put; only the letters on them change. */
export function ExampleBoard() {
  const [city, setCity] = useState(CITIES[0]);
  const [km, setKm] = useState(50);
  const near = EXAMPLES[city].filter((s) => s.km <= km);

  return (
    <div>
      <div className="on-tile mb-6 flex flex-wrap gap-x-10 gap-y-5">
        <Choice legend="City" name="city" options={CITIES} value={city} onChange={setCity} />
        <Choice legend="Distance" name="km" options={DISTANCES} value={km} onChange={setKm} unit=" km" />
      </div>
      <div className="board pb-6">
        <ul>
          {EXAMPLES[city].map((s, i) =>
            s.km <= km ? (
              <li key={s.artist} className="put-up" style={{ "--i": i * 3 } as React.CSSProperties}>
                <ShowRow date={`${Number(s.day)} ${s.month}`} artist={s.artist} venue={s.venue} details={`${s.km} km from ${city}`} />
              </li>
            ) : (
              <li key={i} aria-hidden>
                <ShowRow date={BLANK} artist={BLANK} venue={BLANK} details={BLANK} />
              </li>
            ),
          )}
        </ul>
      </div>
      <p className="mt-4 flex flex-wrap justify-between gap-x-8 gap-y-1 text-tile-soft">
        <span role="status" className="font-bold text-tile-ink">
          {near.length} {near.length === 1 ? "show" : "shows"} within {km} km of {city}
        </span>
        <span>{DEMO.label}</span>
      </p>
    </div>
  );
}

function Choice<T extends string | number>({ legend, name, options, value, onChange, unit = "" }: {
  legend: string;
  name: string;
  options: T[];
  value: T;
  onChange: (v: T) => void;
  unit?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{legend}</legend>
      <div className="choices">
        {options.map((o) => (
          <label key={o}>
            <input type="radio" name={name} checked={o === value} onChange={() => onChange(o)} />
            {o}{unit}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
