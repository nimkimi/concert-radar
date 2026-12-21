import { Letters } from "./Letters";

/** A board with one short message on it: empty lists, errors, dead links. */
export function Notice({ sign, as: Heading = "h2", title, children }: {
  /** Two or three words, big. */
  sign: string;
  as?: "h1" | "h2";
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="board">
      <div className="text-[13cqw] text-red-letter @min-[44rem]:text-[9cqw]">
        <div className="rail px-[0.3em] pt-[0.45em]"><Letters text={sign} rail={[7, 10.4]} /></div>
        <div className="max-w-2xl px-[clamp(0.75rem,3cqw,1.75rem)] pt-6 pb-8 text-lg text-ink-soft">
          <Heading className="mb-2 text-2xl leading-tight font-extrabold tracking-tight text-ink">{title}</Heading>
          {children}
        </div>
      </div>
    </section>
  );
}
