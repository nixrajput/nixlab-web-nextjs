import type { NextConfig } from "next";
import { checkConfig, googleId } from "./lib/config";
import { services } from "./lib/content";

checkConfig();

const isDev = process.env.NODE_ENV !== "production";
const hasGoogle = !!googleId();

// The hosts are from Google's CSP guide, "Google Analytics without any Ads features":
// https://developers.google.com/tag-platform/security/guides/csp
const google = "https://www.googletagmanager.com";
const googleHits = `${google} https://*.google-analytics.com`;

// Next adds inline scripts, and a nonce would make the page render on every request.
// Vercel Web Analytics and Speed Insights load from this origin and send to it, so 'self' covers both.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${hasGoogle ? ` ${google}` : ""}`,
  "style-src 'self' 'unsafe-inline'",
  ...(hasGoogle
    ? [`img-src 'self' ${googleHits}`, `connect-src 'self' ${googleHits} https://*.google.com`]
    : []),
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Addresses of the old site that have a new place. */
const moved = {
  "/projects": "/#work",
  "/about": "/#about",
  "/services": "/#services",
  "/contact": "/#contact",
  "/privacy-policy": "/privacy",
};

const nextConfig: NextConfig = {
  // Otherwise `next dev` writes its own text into AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async redirects() {
    return Object.entries(moved).map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
  },
  /** Each page also exists as Markdown, see lib/markdown.ts. */
  async rewrites() {
    return [
      // An address with a broken code such as %E0 is a server error in a route with a parameter.
      { source: "/:place(services|markdown)/:rest(.*%.*)", destination: "/404" },
      { source: "/:page(index|privacy).md", destination: "/markdown/:page" },
      ...services.map(({ path }) => ({
        source: `${path}.md`,
        destination: path.replace("/services/", "/markdown/"),
      })),
    ];
  },
};

export default nextConfig;
