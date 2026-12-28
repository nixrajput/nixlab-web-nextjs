import { expect, test as base, type Page } from "@playwright/test";

export const test = base.extend<{ noErrors: void }>({
  noErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export const stage = (page: Page) => page.locator(".stage");
/** x, y and radius of the lens in percent of the drawing. In the middle, a browser may leave the place out. */
export const lens = (page: Page) =>
  page.locator(".real").evaluate((drawing) => {
    const [radius, x = 50, y = 50] = getComputedStyle(drawing)
      .clipPath.match(/[\d.]+/g)!
      .map(Number);
    return [x, y, radius].map(Math.round);
  });

/** Scrolls at once, so that the top of the element is `offset` pixels below the top of the window. */
export const jumpTo = (page: Page, selector: string, offset = 0) =>
  page
    .locator(selector)
    .first()
    .evaluate((element, offset) => {
      const top = element.getBoundingClientRect().top + scrollY - offset;
      scrollTo({ top, behavior: "instant" });
    }, offset);

/** The number of running animations inside the elements that fit the selector. */
export const running = (page: Page, selector: string) =>
  page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)]
        .flatMap((element) => element.getAnimations({ subtree: true }))
        .filter(({ playState }) => playState === "running").length,
    selector,
  );

/** The elements that reach past the left or right side of the window. */
export const outside = (page: Page) =>
  page.evaluate(() => {
    const free = ".reel, .stage, svg, .word, .pour, [popover], [aria-hidden=true]";
    const found = [...document.querySelectorAll("main *, header *, footer *")].filter((element) => {
      const box = element.getBoundingClientRect();
      const out = box.width > 0 && (box.right > innerWidth + 1 || box.left < -1);
      const hidden = !element.checkVisibility({ visibilityProperty: true });
      return out && !hidden && !element.closest(free);
    });
    const wide = document.documentElement.scrollWidth > innerWidth;
    return [...(wide ? ["page"] : []), ...found.map((element) => element.outerHTML.slice(0, 80))];
  });

/** Pairs of texts, buttons and drawings that lie on top of each other. */
export const overlaps = (page: Page, root = "main, header, footer") =>
  page.evaluate((root) => {
    const visible = (element: Element) =>
      element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const parts = [...document.querySelectorAll(root)]
      .flatMap((area) => [
        ...area.querySelectorAll(
          "h1, h2, h3, p, dt, dd, code, label, .btn, .link, .cap, .scene, .lensbox, .picture, .frame, .round, summary, .facts li, .bars a, .bars b, .bars i, article > svg, li > svg",
        ),
      ])
      .filter((element) => visible(element) && !element.closest(".in, [popover], header"))
      .map((element) => {
        // Of a text, only the lines count, not the padding that makes a link easier to hit.
        const words = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const boxes: DOMRect[] = [];
        while (words.nextNode() && element.matches("h1, h2, h3, p, dt, dd, label, a:not(.btn)")) {
          if (words.currentNode.parentElement!.matches(".sr-only")) continue;
          const range = document.createRange();
          range.selectNodeContents(words.currentNode);
          boxes.push(...range.getClientRects());
        }
        if (!boxes.length) boxes.push(element.getBoundingClientRect());
        const box = {
          left: Math.min(...boxes.map((part) => part.left)),
          right: Math.max(...boxes.map((part) => part.right)),
          top: Math.min(...boxes.map((part) => part.top)),
          bottom: Math.max(...boxes.map((part) => part.bottom)),
        };
        return { element, box };
      });
    const found: string[] = [];
    parts.forEach((a, i) =>
      parts.slice(i + 1).forEach((b) => {
        if (a.element.contains(b.element) || b.element.contains(a.element)) return;
        const x = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
        const y = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
        const name = (part: typeof a) =>
          part.element.textContent?.trim().slice(0, 25) || part.element.className;
        if (x > 1 && y > 3) found.push(`${name(a)} | ${name(b)} ${Math.round(y)}`);
      }),
    );
    return found;
  }, root);
