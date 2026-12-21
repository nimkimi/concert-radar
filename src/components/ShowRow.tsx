import Link from "next/link";
import { LinkLoading } from "./LinkLoading";
import { Letters } from "./Letters";

/** One show on a rail. The page provides the list around it. */
export function ShowRow({ href, date, artist, venue, details, postponed, putUp }: {
  href?: string;
  /** "14 Feb" */
  date: string;
  artist: string;
  venue: string;
  /** Time and distance, already formatted. */
  details: string;
  /** Strikes the date through. */
  postponed?: boolean;
  putUp?: number;
}) {
  const Row = href ? Link : "div";
  return (
    <Row href={href as string} className="show">
      <span className={`show-date ${postponed ? "line-through decoration-[0.09em]" : ""}`}><Letters text={date} rail={[2.7, 2.7]} putUp={putUp} /></span>{" "}
      <span className="show-artist"><Letters text={artist} rail={[8.9, 12.3]} putUp={putUp} /></span>{" "}
      <span className="show-info"><strong>{venue}</strong><br />{postponed && <b className="text-red-letter">Postponed</b>}{postponed && details && " · "}{details}</span>
      {href && <LinkLoading />}
    </Row>
  );
}
