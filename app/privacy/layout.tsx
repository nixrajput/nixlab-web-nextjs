/** Tells programs where the Markdown version of the privacy page is. */
export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="alternate" type="text/markdown" href="/privacy.md" />
      {children}
    </>
  );
}
