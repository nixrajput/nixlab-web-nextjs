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

/**
 * Waits until React runs the page, so its listeners are there. The load event can come before that.
 * The sign is the style that an effect in components/nav.tsx gives the pill of the bar.
 */
export const started = (page: Page) =>
  expect(page.locator(".nav .pill")).toHaveAttribute("style", /clip-path/);

/** Holds one script of the page back until the returned function runs. */
const holdScript = async (page: Page, script: string) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(script, async (route) => {
    await held;
    await route.continue();
  });
  return release;
};

/** Holds the scripts of the page back until the returned function runs. Until then, only the script in the head runs. */
export const holdScripts = (page: Page) => holdScript(page, "**/*.js");

export const listening = () =>
  Object.keys(document).some((key) => key.startsWith("_reactListening"));

/**
 * Finds the script without which React listens but does not run. Each build names the scripts anew, so this tries one
 * after another. A try that lets React run asks Google, so it happens in a context of its own that stays here.
 */
const findScript = async (page: Page, path: string) => {
  const { baseURL } = test.info().project.use;
  const context = await page.context().browser()!.newContext({ baseURL });
  try {
    await context.route(
      (url) => url.hostname !== "localhost",
      (route) => route.abort(),
    );
    const html = await (await context.request.get(path)).text();
    const scripts = [...html.matchAll(/<script src="([^"]+)"[^>]*>/g)]
      .filter(([tag]) => !/nomodule/i.test(tag))
      .map(([, src]) => new URL(src, new URL(path, baseURL)).href);
    // The chunks of our components come last, so from the end is faster.
    for (const script of scripts.reverse()) {
      const attempt = await context.newPage();
      await holdScript(attempt, script);
      const others = scripts
        .filter((other) => other !== script)
        .map((other) =>
          attempt.waitForEvent("requestfinished", (request) => request.url() === other),
        );
      await attempt.goto(path, { waitUntil: "commit" });
      await Promise.all(others);
      let listens = await attempt.waitForFunction(listening, undefined, { timeout: 3000 }).then(
        () => true,
        () => false,
      );
      if (listens) {
        // React may listen and still run a moment later. Only a page that stays like this tests something.
        await attempt.waitForTimeout(1000);
        const style = await attempt.locator(".nav .pill").getAttribute("style");
        listens = !style?.includes("clip-path");
      }
      await attempt.close();
      if (listens) return script;
    }
    throw new Error("No single script leaves React listening but not running.");
  } finally {
    await context.close();
  }
};

/** What `findScript` found for each path, so that each worker searches only once. */
const found = new Map<string, string>();

/** Opens the page so that React listens but does not run yet, until the returned function runs. */
export const holdHydration = async (page: Page, path: string) => {
  const script = found.get(path) ?? (await findScript(page, path));
  found.set(path, script);
  const release = await holdScript(page, script);
  await page.goto(path, { waitUntil: "commit" });
  await page.waitForFunction(listening);
  await expect(page.locator(".nav .pill")).not.toHaveAttribute("style", /clip-path/);
  return release;
};

/** Waits until nothing has scrolled for 350 ms. The site allows a gap of 300 ms in a scroll, see `REST` in lib/spy.ts. */
export const atRest = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        let timer = setTimeout(done, 350);
        const again = () => {
          clearTimeout(timer);
          timer = setTimeout(done, 350);
        };
        addEventListener("scroll", again, { passive: true, capture: true });
      }),
  );

/**
 * Moves a finger, which rests before it lifts, so the page does not fly on.
 * `Input.synthesizeScrollGesture` is shorter, but on Linux its touch scrolls nothing.
 */
export const swipe = async (page: Page, x: number, y: number, byX: number, byY: number) => {
  const client = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove", part: number) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: [{ x: x + byX * part, y: y + byY * part }],
    });
  await touch("touchStart", 0);
  for (let i = 1; i <= 14; i++) {
    await page.waitForTimeout(i > 10 ? 50 : 16);
    await touch("touchMove", Math.min(i / 10, 1));
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await atRest(page);
};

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
