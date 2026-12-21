import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

/** The top of every page outside the signed-in part. */
export function Masthead() {
  return (
    <header className="frame flex items-center justify-between py-3">
      <Link href="/" className="text-lg font-black uppercase no-underline [font-stretch:125%]">Concert Radar</Link>
      <ThemeToggle />
    </header>
  );
}
