import { expect, it, vi } from "vitest";
import { homeMarkdown, llmsText, privacyMarkdown, serviceMarkdown } from "./markdown";
import { mailbox, site } from "./content";
import { servicePages } from "./service-pages";
import { readStats } from "./stats";

it("reads completely when every source of numbers fails, and hides the mailbox", async () => {
  vi.spyOn(console, "warn").mockReturnValue();
  vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
  const stats = await readStats();
  const pages = [
    homeMarkdown(stats),
    privacyMarkdown(),
    llmsText(),
    ...servicePages.map((page) => serviceMarkdown(page, stats)),
  ];
  for (const text of pages) {
    expect(text).toMatch(/^# .+\n\n/);
    expect(text).toContain(site.email);
    expect(text).not.toContain(mailbox);
    expect(text).not.toMatch(/undefined|null|NaN|\[object|\n\n\n/);
  }
});
