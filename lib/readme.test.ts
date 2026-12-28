import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
// A comment in a shell block starts with "#" too, but it is no heading.
const prose = readme.replace(/^```[^]*?^```/gm, "");

const anchor = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replaceAll(" ", "-");

it("lists every heading in the contents, in order, and nothing else", () => {
  const headings = [...prose.matchAll(/^#{1,6} (.+)$/gm)].map(([, text]) => [text, anchor(text)]);
  const contents = [...prose.matchAll(/^ *- \[([^\]]+)\]\(#([^)]+)\)$/gm)].map((entry) =>
    entry.slice(1, 3),
  );
  expect(contents).toEqual(headings);
});

it("defines every link reference that it uses, and uses every one that it defines", () => {
  const defined = [...prose.matchAll(/^\[([^\]]+)\]: /gm)].map(([, name]) => name);
  const used = [...prose.matchAll(/\]\[([^\]]+)\]/g)].map(([, name]) => name);
  expect([...new Set(used)].sort()).toEqual(defined.sort());
});

it("leads to a heading with every link inside the page", () => {
  const anchors = [...prose.matchAll(/^#{1,6} (.+)$/gm)].map(([, text]) => anchor(text));
  for (const [, target] of prose.matchAll(/\]\(#([^)]+)\)/g)) expect(anchors).toContain(target);
});
