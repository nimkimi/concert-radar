import type { NextConfig } from "next";

const SECURITY_HEADERS = [
  // Next.js puts inline scripts in every page, so scripts are not restricted here.
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Spotify rejects http://localhost callbacks but accepts 127.0.0.1.
  // Next.js dev blocks cross-origin requests to its dev resources
  // (HMR, fonts) by default, so we explicitly allow 127.0.0.1.
  allowedDevOrigins: ["127.0.0.1"],
  headers: async () => [
    { source: "/:path*", headers: SECURITY_HEADERS },
    // The address holds the token; do not send it to other sites.
    { source: "/unsubscribe", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
  ],
};

export default nextConfig;
