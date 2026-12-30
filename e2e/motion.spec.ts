import { expect, type Page } from "@playwright/test";
import { holdScripts, lens, running, jumpTo, stage, started, test } from "./helpers";
import { stage as stageText } from "../lib/content";

const caption = (page: Page) => page.locator(".cap .on");
const middleOf = async (page: Page, selector: string) => {
  const box = (await page.locator(selector).boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
};
/** How often the stage changes in 5.5 s. That is longer than its longest rest. */
const changesOf = (page: Page) =>
  page.evaluate(async () => {
    let changes = 0;
    const observer = new MutationObserver((list) => (changes += list.length));
    observer.observe(document.querySelector(".stage")!, { attributes: true, subtree: true });
    await new Promise((done) => setTimeout(done, 5500));
    return changes;
  });

/**
 * Jumps right after the observers start, until `gone` of the element is above the window. Each observer then gets what
 * the browser reports before and after the jump in one call, the older one first. A busy page does the same, but not
 * every time. `data-batch` on an element is the number of its reports in that call.
 */
const jumpInOneCall = (page: Page, selector: string, gone = 0) =>
  page.addInitScript(
    ({ selector, gone }) => {
      const observers: (() => void)[] = [];
      let holds = true;
      window.IntersectionObserver = class extends IntersectionObserver {
        constructor(call: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          const held: IntersectionObserverEntry[] = [];
          super((entries, observer) => {
            if (holds) held.push(...entries);
            else call(entries, observer);
          }, options);
          observers.push(() => {
            held.push(...this.takeRecords());
            for (const { target } of held) {
              const reports = held.filter((entry) => entry.target === target);
              target.setAttribute("data-batch", `${reports.length}`);
            }
            if (held.length) call(held, this);
          });
        }
        observe(target: Element) {
          super.observe(target);
          if (!target.matches(".stage .view")) return;
          const jump = () => {
            const { top, height } = document.querySelector(selector)!.getBoundingClientRect();
            scrollTo({ top: scrollY + top + height * gone, behavior: "instant" });
          };
          const report = () => {
            holds = false;
            for (const observer of observers) observer();
          };
          // The browser looks at the end of each frame: first before the jump, then after it.
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              jump();
              requestAnimationFrame(report);
            }),
          );
        }
      };
    },
    { selector, gone },
  );

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the whole ring of the lens is on the screen in every scene", async ({ page }) => {
    test.slow();
    await page.goto("/");
    await jumpTo(page, ".stage", 90);
    await expect(caption(page)).toHaveText(stageText.captions[0], { timeout: 8000 });
    await page.waitForTimeout(1100);
    const most = await page.evaluate(async () => {
      let most = 0;
      for (const start = performance.now(); performance.now() - start < 9000;) {
        const [radius, x] = getComputedStyle(document.querySelector(".real")!)
          .clipPath.match(/[\d.]+/g)!
          .map(Number);
        most = Math.max(most, radius + x);
        await new Promise(requestAnimationFrame);
      }
      return most;
    });
    expect(most).toBeLessThanOrEqual(98.6);
  });
});

test.describe("hero story", () => {
  test("tells the story of one order by itself, again and again", async ({ page }) => {
    test.slow();
    await page.goto("/");
    await expect(stage(page)).toHaveClass("stage s5");
    const [mobile, backend, web, all] = stageText.captions;
    const steps = [
      [mobile, [74, 56, 29]],
      [backend, [41, 81, 22]],
      [web, [41, 37, 34]],
      [all, [50, 50, 49]],
      [mobile, [74, 56, 29]],
    ] as const;
    for (const [line, place] of steps) {
      await expect(caption(page)).toHaveText(line, { timeout: 8000 });
      await expect.poll(() => lens(page)).toEqual(place);
    }
    await expect(page.locator(".stage [aria-live], .stage [role=status]")).toHaveCount(0);
  });

  /** Moves the mouse to a place in the drawing, in percent of its size. */
  const over = async (page: Page, x: number, y: number, steps = 3) => {
    const box = (await page.locator(".view").boundingBox())!;
    await page.mouse.move(box.x + (box.width * x) / 100, box.y + (box.height * y) / 100, { steps });
  };
  /** Until the sketch is drawn and the lens has opened. */
  const ready = async (page: Page) => {
    await page.goto("/");
    await page.waitForTimeout(2200);
  };

  test("the lens follows the mouse over the finished drawing", async ({ page }) => {
    await ready(page);
    await expect(stage(page)).toHaveClass(/s0/, { timeout: 8000 });
    await over(page, 40, 30);
    await expect(stage(page)).toHaveClass("stage s5");
    await expect.poll(() => lens(page)).toEqual([40, 30, 30]);
    await over(page, 65, 60);
    // A soft follow: the lens is on its way first.
    const [x] = await lens(page);
    expect(x).toBeLessThan(65);
    await expect.poll(() => lens(page)).toEqual([65, 60, 30]);
    // Longer than any scene: under the mouse the story waits.
    await page.waitForTimeout(4500);
    expect(await lens(page)).toEqual([65, 60, 30]);
    await expect(stage(page)).toHaveClass("stage s5");
  });

  test("the line names the part under the lens", async ({ page }) => {
    await ready(page);
    const [mobile, backend, web, all] = stageText.captions;
    for (const [line, x, y] of [
      [web, 30, 35],
      [mobile, 75, 70],
      // In the phone, which lies over the browser window.
      [mobile, 70, 45],
      [backend, 40, 82],
      [web, 20, 20],
      // Between the parts, closer to the phone than to the browser window.
      [web, 50, 60],
      [mobile, 57.5, 68],
      // Outside every part, but closest to the API box.
      [backend, 38, 97],
    ] as const) {
      await over(page, x, y);
      await expect(caption(page)).toHaveText(line);
      await expect(stage(page)).toHaveClass("stage s5");
      // The lens does not cover the line.
      await page.waitForTimeout(500);
      const [, down, radius] = await lens(page);
      expect(down + radius).toBeLessThanOrEqual(103);
    }
    await page.mouse.move(60, 500);
    await expect(caption(page)).toHaveText(all);
    await expect(caption(page)).toHaveText(mobile, { timeout: 5000 });
  });

  test("the line does not flicker along the border of the phone and the browser", async ({
    page,
  }) => {
    await ready(page);
    await over(page, 40, 30);
    await expect(caption(page)).toHaveText(stageText.captions[2]);
    await page.evaluate(() => {
      const seen = ((window as unknown as { seen: string[] }).seen = [] as string[]);
      let last = document.querySelector(".cap .on")!.textContent!;
      new MutationObserver(() => {
        const line = document.querySelector(".cap .on")!.textContent!;
        if (line !== last) seen.push(line);
        last = line;
      }).observe(document.querySelector(".cap")!, { attributeFilter: ["class"], subtree: true });
    });
    // Down the left side of the phone, a little to the left and to the right of it.
    for (let i = 0; i <= 40; i++) {
      await over(page, 59.5 + (i % 8 < 4 ? 1 : -1), 32 + i * 0.7, 1);
      await page.waitForTimeout(70);
    }
    const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
    expect(seen.length).toBeLessThanOrEqual(1);
  });

  test("the lens opens when the mouse leaves, and the story goes on", async ({ page }) => {
    await ready(page);
    await over(page, 30, 40);
    await expect.poll(() => lens(page)).toEqual([30, 40, 30]);
    await page.mouse.move(60, 500);
    await expect.poll(() => lens(page)).toEqual([50, 50, 49]);
    // The full view rests for a moment.
    await page.waitForTimeout(600);
    expect(await lens(page)).toEqual([50, 50, 49]);
    await expect(caption(page)).toHaveText(stageText.captions[0], { timeout: 4000 });
    await expect.poll(() => lens(page)).toEqual([74, 56, 29]);
    await expect(stage(page)).toHaveClass(/s3/, { timeout: 5000 });
  });

  test("no quick way out leaves the lens behind", async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page);
    const box = (await page.locator(".view").boundingBox())!;
    const middle = [box.x + box.width / 2, box.y + box.height / 2] as const;
    const ways = {
      left: [box.x - 60, middle[1]],
      right: [1279, middle[1]],
      up: [middle[0], 2],
      down: [middle[0], 798],
      corner: [box.x - 40, 30],
    } as const;
    for (const [name, [x, y]] of Object.entries(ways)) {
      await page.mouse.move(...middle);
      await page.waitForTimeout(60);
      await page.mouse.move(x, y);
      await expect
        .poll(() => lens(page), { message: name, timeout: 1800, intervals: [100] })
        .toEqual([50, 50, 49]);
    }
    // The page scrolls away under a mouse that rests.
    await page.mouse.move(...middle);
    await page.waitForTimeout(200);
    await jumpTo(page, "#services");
    await page.waitForTimeout(1500);
    expect(await lens(page)).toEqual([50, 50, 49]);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.mouse.move(60, 500);
    await expect(stage(page)).toHaveClass(/s0/, { timeout: 8000 });
  });

  test("the lens does not follow without animations", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await ready(page);
    await over(page, 30, 30);
    await page.waitForTimeout(500);
    expect(await lens(page)).toEqual([50, 50, 49]);
  });

  test("moving the lens shifts no layout", async ({ page }) => {
    await ready(page);
    await page.evaluate(() => {
      const sums = window as unknown as { shift: number };
      sums.shift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number }[])
          sums.shift += entry.value;
      }).observe({ type: "layout-shift" });
    });
    for (let i = 0; i < 25; i++) {
      await over(page, i % 2 ? 15 : 85, i % 3 ? 20 : 70);
      await page.waitForTimeout(150);
    }
    const shift = await page.evaluate(() => (window as unknown as { shift: number }).shift);
    expect(shift).toBeLessThan(0.05);
  });

  test("has no buttons, and its line does not jump", async ({ page }) => {
    await page.goto("/");
    await expect(stage(page).getByRole("button")).toHaveCount(0);
    const sizes = await page.evaluate(async () => {
      const seen = new Set<string>();
      for (const end = performance.now() + 9000; performance.now() < end;) {
        const box = document.querySelector(".cap")!.getBoundingClientRect();
        seen.add([box.x, box.y, box.width, box.height].join());
        await new Promise((done) => setTimeout(done, 100));
      }
      return [...seen];
    });
    expect(sizes).toHaveLength(1);
    const style = await page.locator(".cap").evaluate((line) => {
      const { borderTopWidth, boxShadow, backgroundColor, textAlign } = getComputedStyle(line);
      return { borderTopWidth, boxShadow, backgroundColor, textAlign };
    });
    expect(style).toEqual({
      borderTopWidth: "0px",
      boxShadow: "none",
      backgroundColor: "rgba(0, 0, 0, 0)",
      textAlign: "center",
    });
  });

  test("rests while it is off screen", async ({ page }) => {
    await page.goto("/");
    await jumpTo(page, "#contact");
    await page.waitForTimeout(300);
    expect(await changesOf(page)).toBe(0);
    expect(await running(page, ".stage")).toBe(0);
  });

  test("rests off screen after two reports in one call, and the bar has its glass", async ({
    page,
  }) => {
    await jumpInOneCall(page, "#contact");
    await page.goto("/");
    await expect(page.locator(".view")).toHaveAttribute("data-batch", "2");
    await expect(page.locator("i.h-6")).toHaveAttribute("data-batch", "2");
    await expect(page.locator("#contact")).toBeInViewport();
    await expect(page.locator("header")).toHaveAttribute("data-scrolled", "true");
    expect(await changesOf(page)).toBe(0);
    expect(await running(page, ".stage")).toBe(0);
  });

  test("goes on after two reports in one call when a third of the stage stays on the screen", async ({
    page,
  }) => {
    await jumpInOneCall(page, ".view", 0.65);
    await page.goto("/");
    await expect(page.locator(".view")).toHaveAttribute("data-batch", "2");
    const part = await page.locator(".view").evaluate((view) => {
      const { bottom, height } = view.getBoundingClientRect();
      return bottom / height;
    });
    expect(part).toBeCloseTo(0.35, 1);
    await expect(stage(page)).toHaveClass(/s0/, { timeout: 8000 });
  });

  test("rests in a hidden tab", async ({ page }) => {
    await page.goto("/");
    await expect(stage(page)).toHaveClass(/s0/, { timeout: 8000 });
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { get: () => true, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    const before = await lens(page);
    await page.waitForTimeout(3500);
    await expect(stage(page)).toHaveClass(/s0/);
    expect(await lens(page)).toEqual(before);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { get: () => false });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(stage(page)).toHaveClass(/s3/, { timeout: 5000 });
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a touch neither moves the lens nor stops the story", async ({ page }) => {
    await page.goto("/");
    await started(page);
    await stage(page).evaluate((stage) => {
      stage.scrollIntoView({ block: "end", behavior: "instant" });
    });
    await page.waitForTimeout(500);
    await page.touchscreen.tap(...(await middleOf(page, ".view")));
    await expect(caption(page)).toHaveText(stageText.captions[0], { timeout: 8000 });
    await page.touchscreen.tap(...(await middleOf(page, ".view")));
    await expect(caption(page)).toHaveText(stageText.captions[1]);
  });
});

const drawings = [
  ["#services", ".lensbox", ".lensbox .on .pulse"],
  ["siphon", "#products article:nth-child(1)", ".rises"],
  ["siphon's tube", "#products article:nth-child(1)", ".bubble"],
  ["keepwake's ring", "#products article:nth-child(2)", ".arc.head"],
  ["keepwake's stars", "#products article:nth-child(2)", ".stars"],
  ["carousel", ".trio article:nth-child(1)", ".card-slide"],
  ["threads", ".trio article:nth-child(2)", ".two .streams"],
  ["plug", ".trio article:nth-child(3)", ".plug"],
  ["process", "#process li:nth-child(1)", "#process .wave"],
  ["process, full dish", "#process li:nth-child(4)", "#process li:nth-child(4) .wave"],
] as const;

test("the drawings move without scrolling, and rest off screen", async ({ page }) => {
  test.slow();
  await page.goto("/");
  for (const [name, box, part] of drawings) {
    await jumpTo(page, box, 150);
    const place = () =>
      page
        .locator(part)
        .first()
        .evaluate((element) => {
          const box = element.getBoundingClientRect();
          return [box.x, box.y, box.width].map((n) => n.toFixed(2)).join();
        });
    await expect.poll(() => running(page, box)).toBeGreaterThan(0);
    const seen = new Set<string>();
    // Some drawings rest between two moves, but none for longer than its loop.
    for (let i = 0; i < 28 && seen.size < 4; i++) {
      seen.add(await place());
      await page.waitForTimeout(400);
    }
    expect(seen.size, `${name} moves`).toBeGreaterThanOrEqual(4);
  }
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(() => running(page, "[data-moves]")).toBe(0);
});

test("only transform and opacity change in the drawings", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#products", 100);
  const properties = await page.evaluate(() => {
    const ours = new Set(["offset", "computedOffset", "easing", "composite"]);
    return [
      ...new Set(
        [...document.querySelectorAll("[data-moves]")]
          .flatMap((drawing) => drawing.getAnimations({ subtree: true }))
          .flatMap(({ effect }) => (effect as KeyframeEffect).getKeyframes())
          .flatMap((frame) => Object.keys(frame).filter((key) => !ours.has(key))),
      ),
    ].sort();
  });
  expect(properties).toEqual(["opacity", "transform"]);
});

/** Moves every animation of a drawing to a time and reads something. */
const at = (page: Page, drawing: string, time: number, part: string) =>
  page
    .locator(drawing)
    .first()
    .evaluate(
      (drawing, [time, part]) => {
        for (const animation of drawing.getAnimations({ subtree: true })) {
          animation.pause();
          // In the second round of the loop. A delay moves the start of an animation, not its clock.
          animation.currentTime = +time + 10_000;
        }
        return [...drawing.querySelectorAll(part)].map((element) => {
          const { x, y } = element.getBoundingClientRect();
          const { opacity } = getComputedStyle(element);
          return { x, y, opacity: +opacity, text: element.textContent };
        });
      },
      [time, part] as const,
    );

const siphonArt = "#products .rise:nth-child(1) > svg";
const keepwakeArt = "#products .rise:nth-child(2) > svg";
/** The last number is the furthest way in 20 ms. Patterns that repeat, and dots behind a box, may start again. */
const loops = [
  ["carousel", ".trio article:nth-child(1) > svg", 9000, ".card-slide, .dot-on", 22],
  ["threads", ".trio article:nth-child(2) > svg", 10_000, ".branch, .streams", 22],
  ["plug", ".trio article:nth-child(3) > svg", 10_000, ".plug, .checked", 22],
  ["groceries", "#work article:nth-child(5) .scene svg", 8000, ".ticked, .struck", 22],
  ["dashboard", "#work article:nth-child(6) .scene svg", 8000, ".week", 22],
  ["siphon's level", siphonArt, 10_000, ".rises", 22],
  ["siphon's tube", siphonArt, 8000, ".bubble", 22],
  ["keepwake's timer", keepwakeArt, 10_000, ".arc, .left-over", 22],
  ["keepwake's light", keepwakeArt, 5000, ".glow", 22],
  ["keepwake's stars", keepwakeArt, 10_000, ".stars", Infinity],
  ["mobile apps", ".lensbox > div:nth-child(1) svg", 3200, ".pulse", 22],
  ["backend", ".lensbox > div:nth-child(3) svg", 3200, ".packet", Infinity],
  ["dishes", "#process li:nth-child(2) svg", 40_000, ".wave", Infinity],
] as const;

for (const [name, drawing, length, parts, furthest] of loops)
  test(`${name}: changes over time, and the loop has no jump`, async ({ page }) => {
    await page.goto("/");
    const look = (time: number) =>
      page
        .locator(drawing)
        .first()
        .evaluate(
          (drawing, [time, parts]) => {
            for (const animation of drawing.getAnimations({ subtree: true })) {
              animation.pause();
              animation.currentTime = +time + 40_000;
            }
            return [...drawing.querySelectorAll(parts as string)].map((part) => {
              const { opacity, transform } = getComputedStyle(part);
              const { a, b, c, d, e, f } = new DOMMatrix(transform);
              return [+opacity, a, b, c, d, e, f];
            });
          },
          [time, parts] as const,
        );
    /** The biggest change of a part that can be seen: of its opacity, or of its place and size. */
    const change = (a: number[][], b: number[][], what: "fade" | "move") =>
      Math.max(
        ...a.map((part, i) => {
          if (part[0] < 0.06 && b[i][0] < 0.06) return 0;
          const steps = part.map((n, k) => Math.abs(n - b[i][k]));
          return what === "fade" ? steps[0] : Math.max(...steps.slice(1));
        }),
      );
    const start = await look(0);
    const end = await look(length);
    expect(change(start, end, "fade")).toBeLessThan(0.01);
    if (furthest < Infinity) expect(change(start, end, "move")).toBeLessThan(0.01);
    const seen = new Set<string>();
    let last = start;
    const jump = { fade: 0, move: 0 };
    for (let time = 0; time <= Math.min(length, 10_000); time += 20) {
      const now = await look(time);
      for (const what of ["fade", "move"] as const)
        jump[what] = Math.max(jump[what], change(last, now, what));
      seen.add(JSON.stringify(now));
      last = now;
    }
    expect(seen.size).toBeGreaterThan(40);
    expect(jump.move).toBeLessThan(furthest);
    expect(jump.fade).toBeLessThan(0.2);
  });

test("threads: a question and an answer are always there", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, ".trio", 100);
  for (let time = 0; time < 10_000; time += 500) {
    const [one] = await at(page, ".trio article:nth-child(2) > svg", time, ".branch.one");
    expect(one.opacity, `${time} ms`).toBeGreaterThanOrEqual(0.5);
  }
});

test("siphon: staging rises to the level of prod, and the loop has no jump", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#products", 100);
  const drawing = "#products .rise:nth-child(1) > svg";
  const scale = (await page.locator(drawing).boundingBox())!.width / 560;
  // The surfaces of prod and staging. The bottom of staging is 38 lower than the one of prod.
  const levels = async (time: number) => {
    const [prod, staging] = await at(page, drawing, time, ".wave");
    return (staging.y - prod.y) / scale - 38;
  };
  expect(await levels(0)).toBeGreaterThan(40);
  expect(await levels(3000)).toBeLessThan(45);
  expect(Math.abs(await levels(7000))).toBeLessThan(0.5);
  expect(Math.abs((await levels(9999)) - (await levels(0)))).toBeLessThan(0.5);
});

test("keepwake: the time runs down from 2h, and the loop has no jump", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#products", 100);
  const drawing = "#products .rise:nth-child(2) > svg";
  const shown: string[] = [];
  for (const time of [500, 3300, 5500, 7700, 9900]) {
    const labels = await at(page, drawing, time, ".left-over");
    shown[shown.length] = labels
      .filter(({ opacity }) => opacity > 0.9)
      .map(({ text }) => text)
      .join();
  }
  expect(shown).toEqual(["2h", "90m", "1h", "30m", "2h"]);
  const [start] = await at(page, drawing, 0, ".arc.head");
  const [end] = await at(page, drawing, 9999, ".arc.head");
  expect(Math.hypot(start.x - end.x, start.y - end.y)).toBeLessThan(1);
});

test("process: the dishes fill one after the other, then the surface keeps moving", async ({
  page,
}) => {
  await page.goto("/");
  await jumpTo(page, "#process", 100);
  const waits = () =>
    page
      .locator("#process .fills")
      .evaluateAll((fills) =>
        fills.map((fill) => fill.getAnimations()[0]?.effect?.getTiming().delay ?? 0),
      );
  await expect.poll(waits).toEqual([0, 450, 900, 1350]);
  // All four are full after the last delay and the time of one filling.
  await page.waitForTimeout(4800);
  expect(
    await page
      .locator("#process .fills")
      .evaluateAll((all) => all.map((fill) => fill.getAnimations().length)),
  ).toEqual([0, 0, 0, 0]);
  expect(await running(page, "#process svg > g")).toBe(8);
});

test.describe("numbers", () => {
  test("are complete in the HTML of the server", async ({ request, page }) => {
    const html = await (await request.get("/")).text();
    await page.goto("/");
    const finals = await page.locator("[data-count] > :first-child").allTextContents();
    expect(finals.length).toBeGreaterThan(0);
    for (const number of finals) expect(html).toContain(`<span>${number}</span>`);
  });

  test("do not measure the page when they start", async ({ page }) => {
    await page.addInitScript(() => {
      const own = Element.prototype.getBoundingClientRect;
      (window as unknown as { measured: number }).measured = 0;
      Element.prototype.getBoundingClientRect = function () {
        if (this.matches("[data-count]")) (window as unknown as { measured: number }).measured++;
        return own.call(this);
      };
    });
    await page.goto("/");
    test.skip(!(await page.locator("[data-count]").count()), "No source answered during the build");
    await expect(page.locator("[data-count=waits]").first()).toBeAttached();
    expect(await page.evaluate(() => (window as unknown as { measured: number }).measured)).toBe(0);
  });

  test("on the screen before the script runs do not count", async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto("/", { waitUntil: "commit" });
    // The end of the page is here, so the numbers are too.
    await page.locator("footer").waitFor({ state: "attached" });
    const number = page.locator("dl [data-count]").first();
    test.skip(!(await number.count()), "No source answered during the build");
    await jumpTo(page, "dl", 300);
    await number.evaluate((number: HTMLElement) => {
      const states = ((window as unknown as { states: string[] }).states = [] as string[]);
      new MutationObserver(() => states.push(number.dataset.count!)).observe(number, {
        attributeFilter: ["data-count"],
      });
    });
    release();
    await expect(number).toHaveAttribute("data-count", "done");
    expect(await page.evaluate(() => (window as unknown as { states: string[] }).states)).toEqual([
      "done",
    ]);
  });

  test("stay done when a report arrives after the observer stopped", async ({ page }) => {
    // WebKit and Firefox can call an observer after disconnect(). Chrome does not, so the test holds the call.
    await page.addInitScript(() => {
      const held: (() => void)[] = [];
      (window as unknown as { held: (() => void)[] }).held = held;
      window.IntersectionObserver = class extends IntersectionObserver {
        constructor(call: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          super((entries, observer) => {
            if (entries[0].target.matches("[data-count]")) held.push(() => call(entries, observer));
            else call(entries, observer);
          }, options);
        }
      };
    });
    await page.goto("/");
    const count = await page.locator("[data-count]").count();
    test.skip(!count, "No source answered during the build");
    const reports = () =>
      page.evaluate(() => (window as unknown as { held: (() => void)[] }).held.length);
    await expect.poll(reports).toBe(count);
    // Without animations each number finishes and stops its observer.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("[data-count=done]")).toHaveCount(count);
    await page.evaluate(() => {
      for (const call of (window as unknown as { held: (() => void)[] }).held) call();
    });
    await expect(page.locator("[data-count=done]")).toHaveCount(count);
  });

  test("count after two reports in one call", async ({ page }) => {
    await jumpInOneCall(page, ".bars");
    await page.goto("/");
    test.skip(!(await page.locator(".bars").count()), "No source answered during the build");
    const number = page.locator(".bars [data-count]").first();
    await expect(number).toHaveAttribute("data-batch", "2");
    await expect(number).toHaveAttribute("data-count", "done");
  });

  for (const [name, path, width, height, link] of [
    ["on a phone at /#work", "/#work", 390, 844, null],
    ["after a click on Products", "/", 1440, 900, "Products"],
  ] as const) {
    test(`never leave their words alone, ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      // In every frame, from the first one on: a line on the screen without its number.
      await page.addInitScript(() => {
        const alone = ((window as unknown as { alone: string[] }).alone = [] as string[]);
        const before = new Map<Element, number>();
        const look = () => {
          for (const number of document.querySelectorAll<HTMLElement>("[data-count]")) {
            const { top, bottom, left, right } = number.getBoundingClientRect();
            const box = number.closest(".reel")?.getBoundingClientRect();
            const seen = bottom > 1 && top < innerHeight - 1;
            const inside = right > (box?.left ?? 0) + 1 && left < (box?.right ?? innerWidth) - 1;
            const [final, copy] = number.children;
            const shows = getComputedStyle(final).opacity === "1" || !!copy.textContent;
            const frames = seen && inside && !shows ? (before.get(number) ?? 0) + 1 : 0;
            before.set(number, frames);
            // An observer answers in the next frame.
            if (frames > 2) alone.push(`${number.parentElement!.textContent} ${Math.round(top)}`);
          }
          requestAnimationFrame(look);
        };
        look();
      });
      await page.goto(path);
      test.skip(!(await page.locator(".facts").count()), "No source answered during the build");
      if (link) {
        await started(page);
        await page.waitForTimeout(500);
        await page.locator(".nav a", { hasText: link }).click();
      }
      await page.waitForTimeout(2500);
      expect(await page.evaluate(() => (window as unknown as { alone: string[] }).alone)).toEqual(
        [],
      );
    });
  }

  test("count up once, in step with the bars, and end exactly", async ({ page }) => {
    test.slow();
    await page.goto("/");
    const numbers = page.locator("[data-count]");
    const count = await numbers.count();
    test.skip(!count, "No source of the numbers answered during the build");
    await expect(numbers.first()).toHaveAttribute("data-count", "waits");
    // Every frame of every number, from before it is in view.
    await page.evaluate(() => {
      type Frame = { state: string; final: number; shown: string; bar: number; box: string };
      const frames = ((window as unknown as { frames: Frame[][] }).frames = [] as Frame[][]);
      const numbers = [...document.querySelectorAll<HTMLElement>("[data-count]")];
      numbers.forEach(() => frames.push([]));
      const look = () => {
        numbers.forEach((number, i) => {
          const [final, copy] = number.children;
          const row = number.closest("li");
          frames[i].push({
            state: number.dataset.count!,
            final: +getComputedStyle(final).opacity,
            shown: [...copy.children].map((side) => side.textContent).join("|"),
            bar: row ? +getComputedStyle(row).getPropertyValue("--grown") : -1,
            box: `${number.offsetWidth} ${number.offsetHeight}`,
          });
        });
        requestAnimationFrame(look);
      };
      look();
    });
    // Some cards have no numbers when their source did not answer during the build.
    const cards = await page.locator("#work .facts, #products .facts").count();
    for (const place of ["dl", ...(cards ? ["#work .facts", "#products .facts"] : []), ".bars"]) {
      await jumpTo(page, place, 300);
      await page.waitForTimeout(2400);
    }
    // The cards on the right come in with a sideways scroll.
    for (const card of await page.locator("#work article, .trio article").all()) {
      await card.scrollIntoViewIfNeeded();
      await page.waitForTimeout(700);
    }
    await page.waitForTimeout(1500);
    await expect(page.locator("[data-count=done]")).toHaveCount(count);
    const all = await page.evaluate(() => {
      const numbers = [...document.querySelectorAll<HTMLElement>("[data-count]")];
      return (
        window as unknown as {
          frames: { state: string; final: number; shown: string; bar: number; box: string }[][];
        }
      ).frames.map((frames, i) => ({ frames, text: numbers[i].children[0].textContent! }));
    });
    const value = (text: string) => parseInt(text.replaceAll(",", ""), 10);
    for (const { frames, text } of all) {
      // The final number is never visible before the end, and nothing changes its size.
      expect(frames.filter(({ state, final }) => state !== "done" && final > 0)).toEqual([]);
      expect(new Set(frames.map(({ box }) => box)).size).toBe(1);
      const runs = frames.filter(({ state }) => state === "runs");
      expect(runs.length).toBeGreaterThan(10);
      const shown = runs.map((frame) => value(frame.shown));
      expect(shown[0]).toBeLessThan(value(text) * 0.4);
      expect(shown.every((n, k) => !k || n >= shown[k - 1])).toBe(true);
      expect(shown.at(-1)).toBeLessThanOrEqual(value(text));
      for (const frame of runs) {
        const [left, right = left] = frame.shown.split("|");
        expect(right).toBe(left);
        if (value(left) > 999) expect(left).toContain(",");
        if (frame.bar >= 0)
          expect(Math.abs(value(left) - frame.bar * value(text))).toBeLessThanOrEqual(1);
      }
      expect(frames.at(-1)).toMatchObject({
        state: "done",
        final: 1,
        shown: text.includes("/") ? "|" : "",
      });
    }
    // They do not start again.
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await jumpTo(page, "dl", 300);
    await page.waitForTimeout(200);
    await expect(page.locator("[data-count=done]")).toHaveCount(count);
  });

  test("have equal digits, and screen readers get the final number only", async ({ page }) => {
    await page.goto("/");
    await jumpTo(page, "dl", 300);
    const copies = await page
      .locator("[data-count] > :last-child")
      .evaluateAll((all) => all.map((copy) => copy.getAttribute("aria-hidden")));
    expect(new Set(copies)).toEqual(new Set(["true"]));
    const widths = await page
      .locator("dd [data-count] > :first-child, .bars [data-count] > :first-child")
      .evaluateAll((all) =>
        all.map((number) => {
          const text = number.textContent;
          const widths = [..."0123456789"].map((digit) => {
            number.textContent = digit.repeat(8);
            const range = document.createRange();
            range.selectNodeContents(number);
            return range.getBoundingClientRect().width.toFixed(1);
          });
          number.textContent = text;
          return new Set(widths).size;
        }),
      );
    expect(new Set(widths)).toEqual(new Set([1]));
  });
});

test("nothing shifts while the visitor reads down the page", async ({ page }) => {
  test.slow();
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const sums = window as unknown as { shift: number };
    sums.shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as { value: number }[])
        sums.shift += entry.value;
    }).observe({ type: "layout-shift" });
  });
  await page.waitForTimeout(5000);
  const end = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let top = 0; top < end; top += 450) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);
    await page.waitForTimeout(250);
  }
  expect(await page.evaluate(() => (window as unknown as { shift: number }).shift)).toBeLessThan(
    0.02,
  );
});
