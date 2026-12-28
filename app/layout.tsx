import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Bar } from "@/components/bar";
import { GoogleAnalytics } from "@/components/google";
import { Ink } from "@/components/ink";
import { Logo } from "@/components/logo";
import { Out } from "@/components/out";
import { Word } from "@/components/word";
import { googleId } from "@/lib/config";
import { sections, services, site } from "@/lib/content";
import { lookScript, pageColors } from "@/lib/look";
import "./globals.css";

const anybody = localFont({
  src: "../fonts/Anybody.woff2",
  variable: "--font-anybody",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "50% 150%" }],
  // globals.css has a better one.
  adjustFontFallback: false,
});
const archivo = localFont({
  src: "../fonts/Archivo.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  openGraph: {
    type: "website",
    siteName: site.name,
    url: "./",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  // Colours reach the edges of a phone on its side. `--gutter` keeps everything else away from the notch.
  viewportFit: "cover",
  themeColor: Object.entries(pageColors).map(([scheme, color]) => ({
    media: `(prefers-color-scheme: ${scheme})`,
    color,
  })),
};

const google = googleId();
const links = Object.entries(sections);
const footerLinks = links.filter(([id]) => id !== "process");
const footerLink =
  "inline-flex min-h-11 min-w-11 justify-center items-center underline underline-offset-4";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${anybody.variable} ${archivo.variable}`}
      data-scroll-behavior="smooth"
      // The script below adds its attributes before React starts.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: lookScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="focus:bg-bg absolute -left-[999px] focus:top-4 focus:left-(--gutter) focus:z-99 focus:px-4 focus:py-3"
        >
          Skip to content
        </a>
        <Bar logo={<Logo />} />
        {children}
        <footer className="on-dark bg-deep text-deepink overflow-clip pt-18 pb-19">
          <div className="wrap flex flex-wrap items-center justify-between gap-x-14 gap-y-6">
            <nav aria-label="Services" className="w-full">
              <ul className="border-deepline flex flex-wrap gap-x-6 gap-y-1 border-b pb-5">
                {services.map(({ id, name, path }) => (
                  <li key={id}>
                    <a href={path} className={footerLink}>
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              {footerLinks.map(([id, name]) => (
                <a key={id} href={`/#${id}`} className={footerLink}>
                  {name}
                </a>
              ))}
              <a href="/privacy" className={footerLink}>
                Privacy
              </a>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              {site.social.map(({ name, url }) => (
                <Out key={name} href={url} className={footerLink}>
                  {name}
                </Out>
              ))}
              <span className="flex items-center">© 2026 {site.name}</span>
            </div>
          </div>
          <Word />
        </footer>
        {google && <GoogleAnalytics id={google} />}
        <Ink />
        {/* The scripts exist only on Vercel. Anywhere else they would be a 404. */}
        {process.env.VERCEL && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </body>
    </html>
  );
}
