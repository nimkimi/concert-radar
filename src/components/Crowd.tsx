import styles from "./Crowd.module.css";

// People from behind, lit from the stage in front of them. Each is drawn
// around x = 0 with the chin at y = 0; the head is 60 wide.
const HEAD = "M-30-42a30 34 0 0 1 60 0v12a30 32 0 0 1-60 0z";
const SHOULDERS = "M-15-8h30v16c4 14 62 16 72 50 6 22 8 220 8 560H-95c0-340 2-538 8-560 10-34 68-36 72-50z";
const HAIR = {
  short: "M-32-36c0-54 64-54 64 0 2 14-2 22-6 28-14 6-38 6-52 0-4-6-8-14-6-28z",
  bald: "",
  bun: "M-31-34c0-52 62-52 62 0 0 22-14 30-31 30s-31-8-31-30zM-17-88a17 16 0 1 1 34 0 17 16 0 1 1-34 0z",
  long: "M-35-34c0-60 70-60 70 0 2 34 6 66 10 96-24 12-66 12-90 0 4-30 8-62 10-96z",
  curls: "M-46-34c-12-20 2-36 12-38 4-22 28-26 38-20 18-8 34 6 34 20 14 6 18 26 8 38 6 18-8 32-20 30-14 12-38 12-52 0-14 0-24-14-20-30z",
  tail: "M-32-36c0-54 64-54 64 0 0 18-10 26-20 30 6 26 6 54-4 84-6-2-12-2-18 0-6-32-4-58 0-84-12-4-22-12-22-30z",
  cap: "M-33-40c0-50 66-50 66 0v8h-66zM-30-26h60v10c-14 6-46 6-60 0z",
  beanie: "M-34-28c-2-32 2-62 34-62s36 30 34 62c-20 6-48 6-68 0zM-8-92a9 9 0 1 1 16 0 9 9 0 1 1-16 0z",
  scarf: "M-37-30c0-66 74-66 74 0 0 28 4 44 26 62-34 18-92 18-126 0 22-18 26-34 26-62z",
};
// Lines, drawn thick: upper arm to wrist, then an open hand.
const ARM = "M58 70Q84 20 74-62";
const HAND = "M74-66L60-84M72-72L67-98M76-72L78-100M80-70L89-95";

type Person = { x: number; y: number; hair: keyof typeof HAIR; arms?: "up" | "cheer" };

const BACK: Person[] = [
  [20, 22, "short"], [92, 8, "curls"], [160, 26, "bald"], [232, 14, "long"], [300, 30, "cap"], [372, 6, "short"],
  [446, 24, "bun"], [516, 12, "beanie"], [588, 28, "short"], [656, 10, "tail"], [728, 26, "scarf"], [800, 12, "bald"],
  [872, 28, "curls"], [944, 10, "short"], [1016, 26, "long"], [1088, 12, "cap"], [1160, 28, "short"], [1232, 8, "bun"],
  [1302, 26, "short"], [1374, 12, "scarf"], [1440, 24, "beanie"],
].map(([x, y, hair], i) => ({ x, y, hair, arms: i % 5 === 1 ? "up" : i % 3 === 0 ? "cheer" : undefined }) as Person);

// The gap in both nearer rows is around x = 1000.
const MIDDLE: Person[] = [
  { x: 60, y: 14, hair: "tail" }, { x: 190, y: 0, hair: "short", arms: "cheer" }, { x: 318, y: 20, hair: "beanie" },
  { x: 446, y: 2, hair: "curls", arms: "up" }, { x: 576, y: 18, hair: "bald" }, { x: 706, y: 0, hair: "long" },
  { x: 822, y: 18, hair: "cap", arms: "cheer" }, { x: 1188, y: 4, hair: "bun" }, { x: 1296, y: 20, hair: "short", arms: "up" },
  { x: 1420, y: 6, hair: "scarf" },
];
const FRONT: Person[] = [
  { x: 10, y: 10, hair: "short" }, { x: 214, y: 30, hair: "scarf" }, { x: 420, y: 8, hair: "bun" },
  { x: 622, y: 34, hair: "short" }, { x: 790, y: 56, hair: "tail" }, { x: 1226, y: 58, hair: "curls" }, { x: 1420, y: 16, hair: "cap" },
];

const ROWS = [
  { people: BACK, y: 150, scale: 0.72, row: "back" },
  { people: MIDDLE, y: 222, scale: 1.12, row: "middle" },
  { people: FRONT, y: 338, scale: 1.55, row: "front" },
];

/** A crowd with one empty place in it, or with you in that place. */
export function Crowd({ youAreIn = false }: { youAreIn?: boolean }) {
  const label = youAreIn
    ? "The same crowd, and now you are in it."
    : "A crowd at a concert, seen from behind. One place is empty.";
  return (
    <svg className={styles.crowd} viewBox="0 62 1440 450" role="img" aria-label={label}>
      <linearGradient id="beam" x2="0" y2="1"><stop stopColor="#ffb23f" /><stop offset="0.8" stopColor="#ffd95e" /></linearGradient>
      {ROWS.map(({ people, y, scale, row }) => (
        <g key={row} className={`${styles.row} ${styles[row]}`}>
          {row === "middle" && <path className={styles.beam} fill="url(#beam)" d="M940-900h120l128 1300a188 60 0 0 1-376 0z" />}
          {row === "front" && youAreIn && (
            <g transform="translate(1000 262) scale(1.3)">
              <g className={styles.you}><Figure x={0} y={0} hair="short" arms="up" /></g>
            </g>
          )}
          <g transform={`translate(0 ${y})`}>
            {people.map((p) => (
              <g key={p.x} transform={`translate(${p.x} ${p.y}) scale(${scale})`}><Figure {...p} /></g>
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}

function Figure({ hair, arms }: Person) {
  const body = `${SHOULDERS}${HEAD}`;
  return (
    <>
      {arms && (
        <g className={styles[arms]}>
          <Arms className={styles.rimLine} />
          <Arms transform="translate(0 5)" />
        </g>
      )}
      {/* The same shape behind, a little higher: light on the edges facing the stage. */}
      <path className={styles.rim} d={body + HAIR[hair]} />
      <path d={body} transform="translate(0 5)" />
      <path className={styles.hair} d={HAIR[hair]} transform="translate(0 5)" />
    </>
  );
}

function Arms(props: React.SVGProps<SVGGElement>) {
  return (
    <g strokeLinecap="round" fill="none" {...props}>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}><path d={ARM} strokeWidth="25" /><path d={HAND} strokeWidth="9" /></g>
      ))}
    </g>
  );
}
