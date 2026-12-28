import { beforeEach, expect, it, vi } from "vitest";
import { googleId } from "./config";
import { privacy } from "./content";
import { googleState } from "./google";

const browser = (zone: string, signals = {}, google = "on") => {
  vi.stubGlobal("navigator", signals);
  vi.stubGlobal("document", { documentElement: { dataset: { google } } });
  vi.stubGlobal("Intl", {
    DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: zone }) }),
  });
  return googleState();
};

const csp = async () => {
  vi.resetModules();
  const { default: config } = await import("../next.config");
  const [{ headers }] = await config.headers!();
  return headers.find(({ key }) => key === "Content-Security-Policy")!.value;
};

beforeEach(() => {
  for (const name of ["RESEND_API_KEY", "CONTACT_FROM", "CONTACT_CC"]) vi.stubEnv(name, "dummy");
});

it.each([
  ["production", " G-TEST ", "G-TEST"],
  ["production", undefined, undefined],
  ["production", " ", ""],
  ["preview", "G-TEST", undefined],
  ["development", "G-TEST", undefined],
  [undefined, "G-TEST", undefined],
])("with VERCEL_ENV %j and the id %j, uses %j, also in the CSP", async (kind, value, id) => {
  vi.stubEnv("VERCEL_ENV", kind);
  vi.stubEnv("NEXT_PUBLIC_GTAG_ID", value);
  expect(googleId()).toBe(id);
  expect((await csp()).includes("google")).toBe(!!id);
});

it.each(["Asia/Kolkata", "America/New_York", "Atlantic/Bermuda", "Africa/Cairo", "UTC"])(
  "measures in %s",
  (zone) => expect(browser(zone)).toBe("on"),
);

it.each([
  "Europe/Berlin",
  "Europe/London",
  "Atlantic/Canary",
  "Atlantic/Madeira",
  "Atlantic/Azores",
  "Atlantic/Reykjavik",
  "Atlantic/Faroe",
  "Atlantic/Faeroe",
  "Asia/Nicosia",
  "Asia/Famagusta",
  "Africa/Ceuta",
  "Arctic/Longyearbyen",
])("never measures in %s", (zone) => expect(browser(zone)).toBe("blocked"));

it("respects the signals of the browser and the switch", () => {
  const zone = "Asia/Kolkata";
  expect(browser(zone, { doNotTrack: "1" })).toBe("blocked");
  expect(browser(zone, { globalPrivacyControl: true })).toBe("blocked");
  expect(browser(zone, { doNotTrack: "0", globalPrivacyControl: false })).toBe("on");
  expect(browser(zone, {}, "off")).toBe("off");
});

it("tells about the cookies of Google Analytics", () => {
  const text = privacy.parts.map((part) => part.text).join(" ");
  expect(text).not.toMatch(/sets no cookies/);
  expect(text).toMatch(/two cookies, _ga and .* _ga_/);
});
