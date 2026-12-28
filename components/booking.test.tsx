import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { privacy, privacyParts } from "@/lib/content";
import { Booking, CallLink } from "./booking";

const url = "https://cal.example.test/call";
const link = (to: string | null) => renderToStaticMarkup(<CallLink url={to} />);

it("shows nothing about booking without a link", () => {
  expect(renderToStaticMarkup(<Booking url={null} />)).toBe("");
  expect(link(null)).toMatch(/href="\/#contact">Ask for the free call<\/a>$/);
  expect(privacyParts(null)).toEqual(privacy.parts);
  expect(JSON.stringify(privacyParts(null))).not.toContain("Cal.com");
});

it("opens the booking page in a new tab, and says so", () => {
  const booking = renderToStaticMarkup(<Booking url={url} />);
  expect(booking).toContain("Pick a time for a free call, or write to us.");
  for (const html of [booking, link(url)]) {
    expect(html).toContain(`href="${url}"`);
    expect(html).toContain('target="_blank" rel="noopener noreferrer"');
    expect(html).toContain("(opens in a new tab)");
  }
  expect(link(url)).toContain(">Book the free call<");
  const parts = privacyParts(url);
  expect(parts).toHaveLength(privacy.parts.length);
  expect(parts.filter(({ text }) => text.includes("Cal.com handles the booking"))).toHaveLength(1);
});
