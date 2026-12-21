"use client";

import { useState } from "react";
import { DEMO, EXAMPLES } from "@/content/landing";
import styles from "./HowFar.module.css";

const CITIES = Object.keys(EXAMPLES);
const DISTANCES = [25, 50, 100];

/** Your light reaches as far as you would travel. Shows inside it are on your list. */
export function HowFar() {
  const [city, setCity] = useState(CITIES[0]);
  const [reach, setReach] = useState(50);
  const near = EXAMPLES[city].filter((s) => s.km <= reach).length;

  return (
    <>
      <div className={styles.choices}>
        <Choice legend="City" options={CITIES} value={city} onChange={setCity} />
        <Choice legend="Distance" options={DISTANCES} value={reach} onChange={setReach} unit=" km" />
      </div>
      <div className={styles.field} style={{ "--reach": reach } as React.CSSProperties}>
        <div className={styles.light} aria-hidden />
        <ul>
          {EXAMPLES[city].map((s) => (
            <li key={city + s.artist} data-near={s.km <= reach} style={{ "--km": s.km } as React.CSSProperties}>
              <span className={styles.artist}>{s.artist}</span>
              <span>{Number(s.day)} {s.month}, {s.venue}, {s.km} km<span className="sr-only">{s.km <= reach ? "" : ", too far"}</span></span>
            </li>
          ))}
        </ul>
      </div>
      <p className={styles.sum}>
        <strong role="status">{near} {near === 1 ? "show" : "shows"} within {reach} km of {city}</strong>
        <span>{DEMO.label}</span>
      </p>
    </>
  );
}

function Choice<T extends string | number>({ legend, options, value, onChange, unit = "" }: {
  legend: string;
  options: T[];
  value: T;
  onChange: (v: T) => void;
  unit?: string;
}) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o}>
          <input type="radio" name={legend} checked={o === value} onChange={() => onChange(o)} />
          {o}{unit}
        </label>
      ))}
    </fieldset>
  );
}
