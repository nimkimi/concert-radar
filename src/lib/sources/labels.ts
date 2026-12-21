import type { Source } from "@prisma/client";

export const SOURCE_LABEL: Record<Source, string> = {
  TICKETMASTER: "Ticketmaster",
  BANDSINTOWN: "Bandsintown",
  // Not fetched; the schema still lists them.
  SONGKICK: "Songkick",
  BILLETTO: "Billetto",
};
