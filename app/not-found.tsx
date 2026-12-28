import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found - NixLab Technologies" };

export default function NotFound() {
  return (
    <main id="main" className="band wrap">
      <h1>We can&apos;t find this page</h1>
      <p className="text-mut mt-7 mb-9 max-w-[44ch] text-[clamp(1.125rem,1.5vw,1.3125rem)]">
        Check the address, or start again from the home page.
      </p>
      <a className="btn" href="/">
        Go to the home page
      </a>
    </main>
  );
}
