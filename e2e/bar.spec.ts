import { expect, type Page } from "@playwright/test";
import { atRest, jumpTo, started, test } from "./helpers";
import { sections } from "../lib/content";

const names = Object.values(sections);
const bar = (page: Page) => page.locator("header");
const current = (page: Page) => page.locator(".nav [aria-current=true]");
const offer = (page: Page) => page.locator("header .offer");

/** The left and right side of the pill, and the space above it, in pixels of the navigation. */
const pill = (page: Page) =>
  page.locator(".nav .pill").evaluate((pill) => {
    const shape = getComputedStyle(pill).clipPath.match(/inset\(([^)]*?)(?: round|\))/)![1];
    const [top, right = top, , left = right] = shape.split(" ").map(parseFloat);
    return { left, right: (pill as HTMLElement).offsetWidth - right, top };
  });
const place = (page: Page, name: string) =>
  page.locator(".nav a", { hasText: name }).evaluate((link: HTMLElement) => ({
    left: link.offsetLeft,
    right: link.offsetLeft + link.offsetWidth,
    top: 0,
  }));
const expectPillOn = (page: Page, name: string) =>
  expect
    .poll(async () => {
      const [at, goal] = [await pill(page), await place(page, name)];
      return Math.max(
        Math.abs(at.left - goal.left),
        Math.abs(at.right - goal.right),
        Math.abs(at.top),
      );
    })
    .toBeLessThan(1);

for (const [width, height] of [
  [2560, 1440],
  [1280, 720],
  [390, 844],
]) {
  test(`only the glass of the bar comes in, nothing gets another size or place, ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const glass = page.locator(".glass");
    await expect(glass).toHaveCSS("opacity", "0");
    const places = () =>
      page.evaluate(() =>
        ["header", ".glass", "a.logo .mark", ".top-bar"].map((selector) => {
          const { x, y, width, height } = document.querySelector(selector)!.getBoundingClientRect();
          return [selector, x, y, width, height].join(" ");
        }),
      );
    const before = await places();
    // From one edge of the window to the other, at the top edge.
    expect(before[1]).toBe(`.glass 0 0 ${width} 76`);
    await page.evaluate(() => scrollTo({ top: 20, behavior: "instant" }));
    await page.waitForTimeout(200);
    await expect(bar(page)).toHaveAttribute("data-scrolled", "false");
    for (const top of [40, 1500, 1e6]) {
      await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);
      await expect(glass).toHaveCSS("opacity", "1");
      expect(await places()).toEqual(before);
    }
    const look = await glass.evaluate((element) => {
      const { backdropFilter, borderRadius, boxShadow } = getComputedStyle(element);
      return { backdropFilter, borderRadius, light: boxShadow.includes("inset") };
    });
    expect(look.backdropFilter).toContain("blur");
    expect(look.backdropFilter).toContain("saturate");
    expect(look).toMatchObject({ borderRadius: "0px", light: true });
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expect(glass).toHaveCSS("opacity", "0");
  });
}

test("the bar is solid when the visitor wants less transparency", async ({ page }) => {
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  await page.goto("/");
  const [glass, ground] = await page.evaluate(() => {
    const { backdropFilter, backgroundColor } = getComputedStyle(document.querySelector(".glass")!);
    const ground = getComputedStyle(document.body).backgroundColor;
    return [`${backdropFilter} ${backgroundColor}`, `none ${ground}`];
  });
  expect(glass).toBe(ground);
});

/** The boxes of the texts and icons that stand on the glass. */
const partsOf = (page: Page) =>
  page.evaluate(() => {
    const boxOf = ({ x, y, width, height }: DOMRect) => ({ x, y, width, height });
    const texts = [...document.querySelectorAll(".nav a, header button")]
      .filter((element) => element.checkVisibility() && !element.closest("[popover], .offer"))
      .map((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return boxOf(range.getBoundingClientRect());
      });
    // The right half of the logo: "Lab" stands on the glass, "Nix" on its own disc.
    const logo = boxOf(document.querySelector("header .mark")!.getBoundingClientRect());
    const lab = { ...logo, x: logo.x + logo.width / 2, width: logo.width / 2 };
    return [...texts, lab];
  });

/** The lowest contrast of a text or an icon on the bar, at each step of the page. */
async function contrasts(page: Page, step: number) {
  const helper = await page.context().newPage();
  await page.bringToFront();
  await page.evaluate(() => scrollTo({ top: 60, behavior: "instant" }));
  await page.waitForTimeout(900);
  const color = await page.evaluate(() => getComputedStyle(document.body).color);
  await page.addStyleTag({
    content: `header a, header button { color: transparent !important; border-color: transparent !important }
      header .mark, header .icon, header .pill { visibility: hidden !important }
      header * { transition: none !important }`,
  });
  const found: { top: number; contrast: number }[] = [];
  const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let top = 60; top < end; top += step) {
    await page.evaluate(async (top) => {
      scrollTo({ top, behavior: "instant" });
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    }, top);
    const parts = await partsOf(page);
    const { width } = page.viewportSize()!;
    const picture = await page.screenshot({ clip: { x: 0, y: 0, width, height: 76 } });
    const contrast = await helper.evaluate(
      async ({ data, parts, color, width }) => {
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
        const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
        canvas.drawImage(image, 0, 0);
        const scale = image.width / width;
        const light = (rgb: ArrayLike<number>) =>
          [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
            const c = rgb[i] / 255;
            return sum + weight * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
          }, 0);
        const text = light(color.match(/[\d.]+/g)!.map(Number));
        let lowest = 21;
        for (const { x, y, width, height } of parts) {
          const box = [x, y, width, height].map((n) => Math.round(n * scale));
          const { data } = canvas.getImageData(box[0], box[1], box[2], box[3]);
          for (let i = 0; i < data.length; i += 4) {
            const ground = light(data.subarray(i, i + 3));
            const ratio = (Math.max(text, ground) + 0.05) / (Math.min(text, ground) + 0.05);
            lowest = Math.min(lowest, ratio);
          }
        }
        return lowest;
      },
      { data: picture.toString("base64"), parts, color, width },
    );
    found.push({ top, contrast });
  }
  await helper.close();
  return found.sort((a, b) => a.contrast - b.contrast);
}

for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`text on the glass has a contrast of 4.5 everywhere, ${width} px, ${colorScheme}`, async ({
      page,
    }) => {
      test.slow();
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await started(page);
      const [lowest] = await contrasts(page, 130);
      test.info().annotations.push({
        type: "lowest contrast",
        description: `${lowest.contrast.toFixed(2)} at ${lowest.top} px, ${width} px, ${colorScheme}`,
      });
      expect(lowest.contrast, `at ${lowest.top} px`).toBeGreaterThanOrEqual(4.5);
    });
  }
}

test("the pill marks the section that covers the line at 40 % of the window", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(300);
  await expect(current(page)).toHaveCount(0);
  for (const [id, name] of Object.entries(sections)) {
    // Just above the line, then just below it.
    await jumpTo(page, `#${id}`, page.viewportSize()!.height * 0.4 + 10);
    // Before the services and the contact section comes a part without a link in the bar.
    if (name === "Services" || name === "Contact") await expect(current(page)).toHaveCount(0);
    else await expect(current(page)).not.toHaveText(name);
    await jumpTo(page, `#${id}`, page.viewportSize()!.height * 0.4 - 10);
    await expect(current(page)).toHaveText(name);
    await expectPillOn(page, name);
  }
  // At the end of the page the line is in the contact section, or in the footer, which has no link.
  await page.evaluate(() => scrollTo({ top: 1e6, behavior: "instant" }));
  await page.waitForTimeout(300);
  const inContact = await page
    .locator("#contact")
    .evaluate((section) => section.getBoundingClientRect().bottom > innerHeight * 0.4);
  if (inContact) await expect(current(page)).toHaveText("Contact");
  else await expect(current(page)).toHaveCount(0);
  await jumpTo(page, ".pour");
  await expect(current(page)).toHaveCount(0);
  await expect.poll(async () => (await pill(page)).top).toBeGreaterThanOrEqual(21);
});

for (const [width, height] of [
  [1280, 720],
  [2560, 1440],
  [3840, 2160],
]) {
  test(`a click marks its target at once and nothing on the way, ${width} x ${height}`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await started(page);
    await page.waitForTimeout(500);
    for (const name of ["About", "Services", "Contact", "Pricing", "Work"]) {
      await page.evaluate(() => {
        const seen = ((window as unknown as { seen: string[] }).seen = [] as string[]);
        const look = () =>
          seen.push(document.querySelector(".nav [aria-current]")?.textContent ?? "none");
        new MutationObserver(look).observe(document.querySelector(".nav")!, {
          attributeFilter: ["aria-current"],
          subtree: true,
        });
      });
      await page.locator(".nav a", { hasText: name }).click();
      await expect(current(page)).toHaveText(name, { timeout: 300 });
      // Until the page has come to rest.
      await page.evaluate(async () => {
        for (let before = -1, still = 0; still < 30; still = scrollY === before ? still + 1 : 0) {
          before = scrollY;
          await new Promise(requestAnimationFrame);
        }
      });
      const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
      expect([...new Set(seen)]).toEqual([name]);
      await expect(current(page)).toHaveText(name);
      await expect(page.locator(`#${name.toLowerCase()}`)).toBeInViewport();
    }
  });
}

for (const name of names) {
  test(`after a click on ${name}, the pill stays on it above the resting mouse`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await started(page);
    await page.waitForTimeout(500);
    const link = page.locator(".nav a", { hasText: name });
    const box = (await link.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.up();
    await page.evaluate(async () => {
      for (let before = -1, still = 0; still < 40; still = scrollY === before ? still + 1 : 0) {
        before = scrollY;
        await new Promise(requestAnimationFrame);
      }
    });
    await expect(page.locator(`#${name.toLowerCase()}`)).toBeInViewport();
    await page.waitForTimeout(700);
    await expect(current(page)).toHaveText(name);
    await expectPillOn(page, name);
    expect(await link.boundingBox()).toEqual(box);
    // Another section comes, and the mouse still rests: the pill follows the page.
    const other = name === "Pricing" ? "Work" : "Pricing";
    await jumpTo(page, `#${other.toLowerCase()}`);
    await expect(current(page)).toHaveText(other);
    await expectPillOn(page, other);
    // The mouse moves, and counts again.
    await page.mouse.move(box.x + box.width / 2 + 3, box.y + box.height / 2);
    await expectPillOn(page, name);
  });
}

test("a second click on the way wins at once", async ({ page }) => {
  await page.goto("/");
  await started(page);
  await page.waitForTimeout(400);
  await page.locator(".nav a", { hasText: "About" }).click();
  await page.waitForTimeout(250);
  await page.locator(".nav a", { hasText: "Work" }).click();
  for (let i = 0; i < 15; i++) {
    await expect(current(page)).toHaveText("Work", { timeout: 200 });
    await page.waitForTimeout(80);
  }
  await expect(page.locator("#work")).toBeInViewport();
});

test("the visitor's own scroll takes over from a click", async ({ page }) => {
  // The end of a scroll takes the mark away too. Only the wheel may do it here.
  await page.addInitScript(() =>
    addEventListener("scrollend", (event) => event.stopImmediatePropagation(), { capture: true }),
  );
  await page.goto("/");
  await started(page);
  await page.waitForTimeout(400);
  const about = page.locator(".nav a", { hasText: "About" });
  await about.click();
  await expect(about).toHaveAttribute("aria-current");
  await page.waitForTimeout(150);
  await page.mouse.move(640, 500);
  await page.mouse.wheel(0, 10);
  // At once, on the way to the target. Near the top of the page, no section has the mark.
  await expect(about).not.toHaveAttribute("aria-current", { timeout: 250 });
  // The scroll to About goes on after the wheel, and would carry the page on after a jump.
  await atRest(page);
  await jumpTo(page, "#services");
  await expect(current(page)).toHaveText("Services");
});

test("a mark does not stick when the end of the scroll is never reported", async ({ page }) => {
  await page.addInitScript(() =>
    addEventListener("scrollend", (event) => event.stopImmediatePropagation(), { capture: true }),
  );
  await page.goto("/");
  await started(page);
  await page.waitForTimeout(400);
  await page.locator(".nav a", { hasText: "About" }).click();
  await page.waitForTimeout(200);
  await jumpTo(page, "#services");
  // The first jump ends the scroll of the click, but that can carry the page on a little.
  await atRest(page);
  await jumpTo(page, "#services");
  await expect(current(page)).toHaveText("Services", { timeout: 2500 });
});

test("the pill is free again after the back/forward cache", async ({ page }) => {
  await page.goto("/privacy");
  await started(page);
  // A link away from this page: the pill waits on it, and the page goes into the cache like this.
  await page.evaluate(() => {
    const link = document.querySelectorAll<HTMLElement>(".nav a")[3];
    link.addEventListener("click", (event) => event.preventDefault());
    link.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    link.click();
  });
  await expectPillOn(page, "Process");
  await page.evaluate(() =>
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
  );
  await expect.poll(async () => (await pill(page)).top).toBeGreaterThanOrEqual(21);
});

test("a click for a new tab leaves the pill where it is", async ({ page, context }) => {
  await page.goto("/");
  await jumpTo(page, "#services");
  await expectPillOn(page, "Services");
  for (const modifier of ["ControlOrMeta", "Shift"] as const) {
    const opened = context.waitForEvent("page");
    await page.locator(".nav a", { hasText: "Pricing" }).click({ modifiers: [modifier] });
    await (await opened).close();
    await page.mouse.move(600, 500);
    await expectPillOn(page, "Services");
    await expect(current(page)).toHaveText("Services");
  }
});

test("the pill is right after a reload, a hash and a resize", async ({ page }) => {
  await page.goto("/#products");
  await expect(current(page)).toHaveText("Products");
  await expectPillOn(page, "Products");
  // Without the hash, a reload keeps the scroll position in every browser.
  await page.goto("/");
  await jumpTo(page, "#process");
  await expect(current(page)).toHaveText("Process");
  await page.reload();
  // Chrome and Firefox go back to the same place. WebKit may start at the top.
  if (await page.evaluate(() => scrollY > 0)) {
    await expect(current(page)).toHaveText("Process");
    await expectPillOn(page, "Process");
  } else {
    await expect(current(page)).toHaveCount(0);
  }
  await page.evaluate(() => (location.hash = "#work"));
  await expect(current(page)).toHaveText("Work");
  await page.setViewportSize({ width: 1000, height: 700 });
  await jumpTo(page, "#about");
  await expect(current(page)).toHaveText("About");
  await expectPillOn(page, "About");
});

test("the pill flows to the link under the mouse and to the focus, and back", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#services");
  await expectPillOn(page, "Services");
  const from = await place(page, "Services");
  const goal = await place(page, "About");
  await page.evaluate(() => {
    const shapes = ((window as unknown as { shapes: string[] }).shapes = [] as string[]);
    const start = performance.now();
    const look = () => {
      shapes.push(getComputedStyle(document.querySelector(".nav .pill")!).clipPath);
      if (performance.now() - start < 1500) requestAnimationFrame(look);
    };
    look();
  });
  await page.locator(".nav a", { hasText: "About" }).hover();
  await expectPillOn(page, "About");
  await page.waitForTimeout(1300);
  const steps = await page.evaluate(() => {
    const width = document.querySelector<HTMLElement>(".nav .pill")!.offsetWidth;
    return (window as unknown as { shapes: string[] }).shapes
      .map((shape) =>
        shape
          .match(/inset\(([^)]*?)(?: round|\))/)![1]
          .split(" ")
          .map(parseFloat),
      )
      .map(([top, right = top, , left = right]) => ({ top, left, right: width - right }));
  });
  // Safari draws square corners when the radius is half the height or more.
  const round = await page.evaluate(() => {
    const box = document.querySelector<HTMLElement>(".nav .pill")!;
    return (window as unknown as { shapes: string[] }).shapes.map((shape) => {
      const [sides, radius] = shape.match(/inset\((.*?) round (.*?)\)/)!.slice(1);
      const [top, right = top, bottom = top, left = right] = sides.split(" ").map(parseFloat);
      const half = Math.min(box.offsetHeight - top - bottom, box.offsetWidth - left - right) / 2;
      return half - parseFloat(radius);
    });
  });
  expect(Math.min(...round)).toBeGreaterThan(0.05);
  expect(Math.max(...round)).toBeLessThan(0.15);
  const wide = goal.right - goal.left;
  // The front runs ahead, and the pill is flatter meanwhile.
  expect(Math.max(...steps.map((step) => step.right - step.left))).toBeGreaterThan(wide * 1.4);
  expect(Math.max(...steps.map((step) => step.top))).toBeGreaterThan(1);
  // No edge goes back or past its goal.
  for (const edge of ["left", "right"] as const) {
    const way = steps.map((step) => step[edge]);
    expect(way.every((at, i) => !i || at >= way[i - 1] - 0.6)).toBe(true);
    expect(Math.max(...way)).toBeLessThanOrEqual(goal[edge] + 1);
    expect(way[0]).toBeLessThanOrEqual(from[edge] + 1);
  }
  await expect(current(page)).toHaveText("Services");
  await page.mouse.move(600, 500);
  await expectPillOn(page, "Services");
  await page.locator("a.logo").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.locator(".nav a", { hasText: "Work" })).toBeFocused();
  await expectPillOn(page, "Work");
});

test("the bar, the phone menu and the footer have the same order, with Contact at the end", async ({
  page,
}) => {
  await page.goto("/");
  const [inBar, inMenu, inFooter] = await page.evaluate(() =>
    [".nav > a", ".menu-links > a", "footer a[href^='/#']"].map((links) =>
      [...document.querySelectorAll(links)].map((link) => link.textContent!.trim()),
    ),
  );
  expect(inBar).toEqual(names);
  expect(inBar.at(-1)).toBe("Contact");
  expect(inMenu).toEqual(inBar);
  expect(inFooter).toEqual(inBar.filter((name) => inFooter.includes(name)));
  expect(inFooter.at(-1)).toBe("Contact");
});

test("the words in the pill lie exactly on the words of the links", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const [links, copies] = await page.evaluate(() =>
    [".nav a", ".nav .pill > span"].map((selector) =>
      [...document.querySelectorAll(selector)].map((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const { x, y, width } = range.getBoundingClientRect();
        return `${element.textContent} ${[x, y, width].map((n) => n.toFixed(1)).join()}`;
      }),
    ),
  );
  expect(links).toHaveLength(names.length);
  expect(copies).toEqual(links);
  await expect(page.locator(".nav .pill")).toHaveAttribute("aria-hidden", "true");
});

test("without animations the pill jumps", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await jumpTo(page, "#services");
  await expect(current(page)).toHaveText("Services");
  await page.locator(".nav a", { hasText: "About" }).hover();
  expect(await pill(page)).toEqual(await place(page, "About"));
});

test.describe("Start a project", () => {
  test("comes and goes without moving anything else in the bar", async ({ page }) => {
    for (const width of [941, 1100, 1440, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(offer(page)).toBeHidden();
      const places = () =>
        page.locator(".top-bar .nav a, .top-bar .look-button, .top-bar .logo").evaluateAll((all) =>
          all.map((element) => {
            const { x, y, width } = element.getBoundingClientRect();
            return [x, y, width].join(" ");
          }),
        );
      const before = await places();
      await page.locator(".look-button").click();
      const panel = page.locator("#look");
      await expect(panel).toBeVisible();
      await page.waitForTimeout(300);
      const box = await panel.boundingBox();
      await jumpTo(page, "#services");
      await expect(offer(page)).toBeVisible();
      await expect(offer(page)).toHaveCSS("opacity", "1");
      expect(await places()).toEqual(before);
      expect(await panel.boundingBox()).toEqual(box);
      await jumpTo(page, "#contact", 200);
      await expect(offer(page)).toBeHidden();
      await jumpTo(page, "#process");
      await expect(offer(page)).toBeVisible();
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await expect(offer(page)).toBeHidden();
      expect(await places()).toEqual(before);
    }
  });

  test("is out of the tab order while it is hidden", async ({ page }) => {
    await page.goto("/");
    const next = async () => {
      await page.locator(".nav a").last().focus();
      await page.keyboard.press("Tab");
    };
    await next();
    await expect(page.locator(".look-button")).toBeFocused();
    await jumpTo(page, "#services");
    await expect(offer(page)).toBeVisible();
    await next();
    await expect(offer(page)).toBeFocused();
  });

  test("never shows on the home page before the scripts run", async ({ page }) => {
    await page.route("**/*.js", (route) => route.abort());
    page.removeAllListeners("console");
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    await expect(offer(page)).toBeHidden();
  });

  test("always shows on the privacy page, with nothing marked", async ({ page }) => {
    await page.goto("/privacy");
    await expect(offer(page)).toBeVisible();
    await page.evaluate(() => scrollTo({ top: 1e6, behavior: "instant" }));
    await page.waitForTimeout(300);
    await expect(offer(page)).toBeVisible();
    await expect(current(page)).toHaveCount(0);
  });
});
