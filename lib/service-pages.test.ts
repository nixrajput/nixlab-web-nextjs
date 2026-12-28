import { expect, it } from "vitest";
import { cards, mailbox, pricing, questions, services, site } from "./content";
import { servicePages, type ServicePage } from "./service-pages";

/** Every text that the page shows, without ids and addresses. */
function own(page: ServicePage) {
  const { heading, intro, builds, refuses, gets, runs, price, proof, questions, ask } = page;
  const texts = (value: object): string[] =>
    Object.entries(value).flatMap(([key, part]) => {
      if (key === "id" || key === "url" || part === true) return [];
      return typeof part === "string" ? [part] : texts(part);
    });
  return texts({ heading, intro, builds, refuses, gets, runs, price, proof, questions, ask });
}

it("has 500 to 900 words of its own on each page", () => {
  for (const page of servicePages) {
    const words = own(page).join(" ").split(/\s+/).length;
    expect(words, `${page.path}: ${words}`).toBeGreaterThanOrEqual(500);
    expect(words, `${page.path}: ${words}`).toBeLessThanOrEqual(900);
  }
});

it("repeats no sentence from another page", () => {
  const sentences = (list: string[]) =>
    list.flatMap((text) => text.split(/(?<=[.?!]) /)).filter((text) => text.split(" ").length > 6);
  const who = `${site.name} is a software company in Pune, India.`;
  const home = sentences([
    ...services.flatMap(({ text, result }) => [text, result]),
    ...questions.map(({ answer }) => answer),
  ]);
  const all = servicePages.flatMap((page) => [...new Set(sentences(own(page)))]);
  const repeated = all.filter((text, i) => all.indexOf(text) !== i || home.includes(text));
  expect(repeated.filter((text) => text !== who)).toEqual([
    // The answer to "who owns it" is the same for an app and for the work of a team.
    "The code, the accounts and the documents are in your own name.",
  ]);
});

it("fits the space of a search result, with a title of its own", () => {
  for (const { title, description, intro } of servicePages) {
    expect(title.length, title).toBeLessThanOrEqual(60);
    expect(description.length, description).toBeLessThanOrEqual(155);
    expect(intro).toContain("NixLab Technologies is a software company in Pune, India.");
  }
  expect(site.title.length).toBeLessThanOrEqual(60);
  expect(site.description.length).toBeLessThanOrEqual(155);
  for (const field of ["title", "description", "heading"] as const)
    expect(new Set(servicePages.map((page) => page[field])).size).toBe(servicePages.length);
});

it("names no address, project or number that must not be there", () => {
  const all = JSON.stringify([servicePages, questions]);
  for (const word of [mailbox, "gmail", "\u2014"]) expect(all.toLowerCase()).not.toContain(word);
  const ids = cards.map(({ id }) => id);
  for (const { id } of servicePages.flatMap(({ proof }) => proof.items))
    if (id) expect(ids).toContain(id);
});

it("tells the same about the first call and the price on every page", () => {
  const home = [...questions.map(({ answer }) => answer), ...pricing.parts.map(({ text }) => text)];
  const texts = { home, ...Object.fromEntries(servicePages.map((page) => [page.id, own(page)])) };
  for (const [name, list] of Object.entries(texts)) {
    const all = list.join(" ");
    expect(all, name).toMatch(/\bfree\b/);
    expect(all, name).toContain("30 minutes");
    // The only other time is the length of a working meeting.
    const times = all.match(/[\d.]+ (?:to [\d.]+ )?(?:minutes?|hours?|days?|weeks?|months?)\b/g);
    const allowed = ["30 minutes", "2 to 6 hours", ...(name === "mobile" ? ["5 minutes"] : [])];
    expect(
      times!.filter((time) => !allowed.includes(time)),
      name,
    ).toEqual([]);
    expect(all, name).not.toMatch(/[₹$€£]|\bper cent\b|%/);
  }
  const prices = Object.fromEntries(
    servicePages.map(({ id, price }) => [id, price.paragraphs.join(" ")]),
  );
  for (const id of ["mobile", "web", "backend"]) {
    expect(prices[id], id).toMatch(/fixed/);
    expect(prices[id], id).toMatch(/upfront/);
    expect(prices[id], id).toMatch(/stages/);
  }
  expect(prices.team).toMatch(/by the month.*size of the team.*scope/);
  expect(prices.strategy).toMatch(/own price.*lower price.*not included/);
});
