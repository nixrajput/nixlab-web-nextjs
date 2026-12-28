import { expect, it } from "vitest";
import { factTexts, mailbox, packages, privacy, site } from "./content";

it("counts the Dart packages from the list", () => {
  expect(packages.filter(({ registry }) => registry === "pub.dev")).toHaveLength(3);
  expect(factTexts(packages).points).toContain("all three of our Dart packages");
  expect(factTexts(packages.slice(0, 2)).points).toContain("all two of our Dart packages");
});

it("shows one address, and tells who handles mail to it", () => {
  expect(site.email).toBe("contact@nixlab.co.in");
  const text = privacy.parts.map((part) => part.text).join(" ");
  expect(text).not.toContain(mailbox);
  expect(text).toMatch(/Gmail.* stores/);
  expect(text).toMatch(/Cloudflare forwards/);
});

it("names both measuring services, and what they record", () => {
  const { text } = privacy.parts.find(({ title }) => title === "Visits to this site")!;
  for (const words of [
    "Vercel Web Analytics",
    "Vercel Speed Insights",
    "country",
    "without cookies",
  ])
    expect(text).toContain(words);
});
