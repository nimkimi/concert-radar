import type { Metadata } from "next";
import { Masthead } from "@/components/Masthead";
import NoShow from "./dashboard/not-found";

export const metadata: Metadata = { title: "Page not found · Concert Radar" };

export default function NotFound() {
  return <><Masthead /><NoShow /></>;
}
