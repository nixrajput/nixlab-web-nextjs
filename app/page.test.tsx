import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { CardFacts } from "@/components/card-facts";
import { products, projects, type Sources } from "@/lib/content";
import type { CardNumbers } from "@/lib/stats";
import Home from "./page";

const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

beforeEach(() => {
  vi.spyOn(console, "warn").mockReturnValue();
});

it("reads completely when every source of numbers fails", async () => {
  vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
  const html = renderToStaticMarkup(await Home()).replace(/<script[^]*?<\/script>/g, "");
  for (const { name } of projects) expect(html).toContain(name);
  for (const { id, link } of products) {
    expect(html.replaceAll("<wbr/>", "")).toContain(`>${id}</h3>`);
    expect(html).toContain(link.url);
  }
  const leftovers =
    /.{0,40}(data-count|class="facts|class="bars"|<dl class="wrap|NaN|undefined|null).{0,40}/g;
  expect(html.match(leftovers)).toBeNull();
});

it("shows the numbers of a card, and says where they come from", () => {
  const none = { downloads: null, monthly: null, likes: null, stars: null, forks: null };
  const line = (numbers: Partial<CardNumbers>, sources: Partial<Sources> = {}) =>
    text(
      renderToStaticMarkup(
        <CardFacts numbers={{ ...none, ...numbers }} sources={{ repo: "x", ...sources }} />,
      ),
    );
  expect(line({ downloads: 598, stars: 30, forks: 21 })).toBe(
    "598 downloads from GitHub30 stars on GitHub21 forks on GitHub",
  );
  expect(line({ downloads: 1 }, { crate: "x" })).toBe("1 download from crates.io and GitHub");
  expect(
    line({ monthly: 39726, likes: 259, stars: 47 }, { package: "flutter_carousel_widget" }),
  ).toBe("39,726 downloads in 30 days from pub.dev259 likes on pub.dev47 stars on GitHub");
  expect(line({ monthly: 447 }, { package: "ai-sdk-threads" })).toBe(
    "447 downloads in 30 days from npm",
  );
  expect(line({})).toBe("");
});
