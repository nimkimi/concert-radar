import Link from "next/link";
import { LinkLoading } from "./LinkLoading";
import { Letters } from "./Letters";

/** One show on a rail. The page provides the list around it. */
export function ShowRow({ href, date, artist, venue, details }: {
  href?: string;
  /** "14 Feb" */
  date: string;
  artist: string;
  venue: string;
  /** Time and distance, already formatted. */
  details: string;
}) {
  const Row = href ? Link : "div";
  return (
    <Row href={href as string} className="show">
      <span className="show-date"><Letters text={date} rail={[2.7, 2.7]} /></span>{" "}
      <span className="show-artist"><Letters text={artist} rail={[8.9, 12.3]} /></span>{" "}
      <span className="show-info"><strong>{venue}</strong><br />{details}</span>
      {href && <LinkLoading />}
    </Row>
  );
}
