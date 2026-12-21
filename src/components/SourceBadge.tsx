import type { Source } from "@prisma/client";

export const SOURCE_LABEL: Record<Source, string> = {
  TICKETMASTER: "Ticketmaster",
  BANDSINTOWN: "Bandsintown",
  // Not fetched; the schema still lists them.
  SONGKICK: "Songkick",
  BILLETTO: "Billetto",
};

// Ticketmaster gets the green accent (it's our primary source).
export function SourceBadge({ source }: { source: Source }) {
  const variant = source === "TICKETMASTER" ? "cr-source cr-source--green" : "cr-source";
  return <span className={variant}>{SOURCE_LABEL[source]}</span>;
}
