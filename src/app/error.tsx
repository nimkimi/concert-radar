"use client";

import { Masthead } from "@/components/Masthead";
import Sorry from "./dashboard/error";

export default function ErrorPage(props: React.ComponentProps<typeof Sorry>) {
  return <><Masthead /><Sorry {...props} /></>;
}
