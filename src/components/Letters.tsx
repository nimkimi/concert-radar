import { fitLetters, splitName } from "@/lib/letters";

/**
 * Loose sign letters, as wide as the rail allows. `rail` is its length in em,
 * on phones and on wider screens. On phones a very long name takes two lines.
 * With `putUp` the letters go up one at a time, starting after that many others.
 */
export function Letters({ text, rail, putUp }: { text: string; rail: [phone: number, wide: number]; putUp?: number }) {
  const wide = fitLetters(text, rail[1]);
  let phone = fitLetters(text, rail[0]);
  const lines = phone.scale < 0.8 ? splitName(text) : null;
  if (lines) {
    const [a, b] = lines.map((l) => fitLetters(l, rail[0]));
    phone = a.scale * a.stretch < b.scale * b.stretch ? a : b;
  }
  const up = (line: string, before = 0) => (putUp == null ? line : <PutUp text={line} from={putUp + before} />);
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
      {putUp != null && <span className="sr-only">{text}</span>}
      {lines ? <>{up(lines[0])} <span className="letters-second">{up(lines[1], lines[0].length)}</span></> : up(text)}
    </span>
  );
}

function PutUp({ text, from }: { text: string; from: number }) {
  return (
    <span aria-hidden>
      {[...text].map((c, k) =>
        c === " " ? " " : (
          <span key={k} className="put-up inline-block" style={{ "--i": from + k, "--tilt": `${((k * 7) % 11) - 5}deg` } as React.CSSProperties}>{c}</span>
        ),
      )}
    </span>
  );
}
