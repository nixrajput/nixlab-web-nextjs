import { beforeEach, expect, it, vi } from "vitest";
import { checkConfig, readConfig } from "./config";

const names = ["RESEND_API_KEY", "CONTACT_FROM", "CONTACT_CC"];
const clear = () => names.forEach((name) => vi.stubEnv(name, undefined));

beforeEach(() => {
  vi.stubEnv("VERCEL_ENV", undefined);
  names.forEach((name) => vi.stubEnv(name, `value of ${name}`));
});

it("reads every setting", () => {
  expect(Object.values(readConfig())).toEqual(names.map((name) => `value of ${name}`));
  expect(checkConfig).not.toThrow();
});

it.each(names)("names only %s when it is missing or empty", (name) => {
  for (const value of [undefined, " "]) {
    vi.stubEnv(name, value);
    expect(checkConfig).toThrow(new Error(`Missing environment variables: ${name}`));
  }
});

it.each([undefined, "production", "development", "Preview", ""])(
  "stops a build without settings when VERCEL_ENV is %j",
  (kind) => {
    clear();
    vi.stubEnv("VERCEL_ENV", kind);
    expect(checkConfig).toThrow(names.join(", "));
  },
);

it("lets a Vercel preview build without settings", () => {
  clear();
  vi.stubEnv("VERCEL_ENV", "preview");
  expect(checkConfig).not.toThrow();
});
