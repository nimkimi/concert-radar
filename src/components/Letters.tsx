import { fitLetters, splitName } from "@/lib/letters";

/**
 * Loose sign letters, as wide as the rail allows. `rail` is its length in em,
 * on phones and on wider screens. On phones a very long name takes two lines.
 */
export function Letters({ text, rail }: { text: string; rail: [phone: number, wide: number] }) {
  const wide = fitLetters(text, rail[1]);
  let phone = fitLetters(text, rail[0]);
  const lines = phone.scale < 0.8 ? splitName(text) : null;
  if (lines) {
    const [a, b] = lines.map((l) => fitLetters(l, rail[0]));
    phone = a.scale * a.stretch < b.scale * b.stretch ? a : b;
  }
  return (
    <span
      className="letters"
      style={{
        "--stretch": `${phone.stretch}%`,
        "--scale": phone.scale,
        "--stretch-wide": `${wide.stretch}%`,
        "--scale-wide": wide.scale,
      } as React.CSSProperties}
    >
      {lines ? <>{lines[0]} <span className="letters-second">{lines[1]}</span></> : text}
    </span>
  );
}
