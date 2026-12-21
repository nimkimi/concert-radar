import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

// The width axis carries the sign letters: see src/lib/letters.ts.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: "Concert Radar: your artists, near you, in your inbox",
  description:
    "Connect Spotify, pick a city, and get an email when artists you listen to announce a concert near you. Norway, Sweden and Denmark.",
};

// viewport-fit=cover lets the bottom tab bar clear the iOS home indicator.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0c5a57" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1d1c" },
  ],
};

// Runs before paint, so a saved theme does not flash.
const themeBootstrap = `
try {
  var t = localStorage.getItem("cr-theme");
  if (t === "dark" || t === "light") document.documentElement.setAttribute("data-theme", t);
} catch (_) {}
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body className="tile flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
