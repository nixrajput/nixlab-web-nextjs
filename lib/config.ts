const NAMES = ["RESEND_API_KEY", "CONTACT_FROM", "CONTACT_CC"] as const;

export function readConfig() {
  const values = NAMES.map((name) => process.env[name]?.trim());
  const missing = NAMES.filter((_, i) => !values[i]);
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  const [resendApiKey, contactFrom, contactCc] = values as string[];
  return { resendApiKey, contactFrom, contactCc };
}

/** The id for Google Analytics, only on the live site. It is optional: without it, nothing of Google is on the site. */
export const googleId = () =>
  process.env.VERCEL_ENV === "production" ? process.env.NEXT_PUBLIC_GTAG_ID?.trim() : undefined;

/** Stops a build without its settings. Only a Vercel preview may go on: its form then reports a failed mail. */
export function checkConfig() {
  if (process.env.VERCEL_ENV !== "preview") readConfig();
}
