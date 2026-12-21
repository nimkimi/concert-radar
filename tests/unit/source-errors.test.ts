import { afterEach, describe, expect, it, vi } from "vitest";
import { bandsintown } from "@/lib/sources/bandsintown";
import { ticketmaster } from "@/lib/sources/ticketmaster";
import { SourceUnavailableError } from "@/lib/sources/types";

const ARTIST = { artistName: "Radiohead", spotifyArtistId: "a1" };
const respond = (status: number) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response("[]", { status })));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe.each([
  [ticketmaster, "TICKETMASTER_API_KEY"],
  [bandsintown, "BANDSINTOWN_APP_ID"],
])("$source", (adapter, keyName) => {
  it("is unavailable without its key", async () => {
    vi.stubEnv(keyName, "");
    await expect(adapter.fetchForArtist(ARTIST)).rejects.toThrow(SourceUnavailableError);
  });

  it.each([401, 403])("is unavailable when the source answers %i", async (status) => {
    vi.stubEnv(keyName, "k");
    respond(status);
    await expect(adapter.fetchForArtist(ARTIST)).rejects.toThrow(SourceUnavailableError);
  });

  it("throws an ordinary, retryable error on a server error", async () => {
    vi.stubEnv(keyName, "k");
    respond(503);
    const err = await adapter.fetchForArtist(ARTIST).catch((e) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(SourceUnavailableError);
  });
});

it("Bandsintown: an unknown artist is an empty result, not an error", async () => {
  vi.stubEnv("BANDSINTOWN_APP_ID", "k");
  respond(404);
  expect(await bandsintown.fetchForArtist(ARTIST)).toEqual([]);
});
