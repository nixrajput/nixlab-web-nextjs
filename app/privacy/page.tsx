import type { Metadata } from "next";
import { GoogleSwitch } from "@/components/google";
import { bookingUrl, privacy, privacyParts, site } from "@/lib/content";

export const metadata: Metadata = {
  title: `Privacy - ${site.name}`,
  description: `What ${site.name} does with the details you send, and what this site records.`,
  alternates: { canonical: "/privacy" },
};

/** The text, with our address as a link. */
function withMailLink(text: string) {
  const [before, after] = text.split(site.email);
  if (after === undefined) return text;
  return (
    <>
      {before}
      <a className="py-3.5 wrap-anywhere underline" href={`mailto:${site.email}`}>
        {site.email}
      </a>
      {after}
    </>
  );
}

export default function Privacy() {
  return (
    <main id="main" className="band wrap">
      <h1>Privacy</h1>
      {privacyParts(bookingUrl).map(({ title, text }) => (
        <section key={title} className="mt-12">
          <h2 className="text-[min(1.75rem,9vw)]">{title}</h2>
          <p className="mt-3 max-w-[62ch]">{withMailLink(text)}</p>
          {title === "Google Analytics" && <GoogleSwitch />}
        </section>
      ))}
      <p className="text-mut mt-12">Last changed on {privacy.updated}.</p>
    </main>
  );
}
