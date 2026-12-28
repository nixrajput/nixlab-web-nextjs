import { expect, it, vi } from "vitest";
import robots from "./robots";

it("closes only a Vercel preview to search engines", () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  for (const kind of ["production", "development", "", undefined]) {
    vi.stubEnv("VERCEL_ENV", kind);
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://nixlab.co.in/sitemap.xml",
    });
  }
});
