import type { Source, ConcertStatus } from "@prisma/client";

/** Upper limit for one request to a source. */
export const FETCH_TIMEOUT_MS = 10_000;

export type ConcertHit = {
  externalId: string;
  source: Source;
  artistName: string;
  venueName: string;
  venueCity: string;
  venueCountry: string;
  venueTimezone: string;
  latitude?: number;
  longitude?: number;
  eventDate: Date;
  ticketUrl?: string;
  status: ConcertStatus;
};

export interface SourceAdapter {
  source: Source;
  fetchForArtist(args: {
    artistName: string;
    spotifyArtistId: string;
  }): Promise<ConcertHit[]>;
}

/** The source refuses every request (no key, or a rejected one), so trying more artists is pointless. */
export class SourceUnavailableError extends Error {}
