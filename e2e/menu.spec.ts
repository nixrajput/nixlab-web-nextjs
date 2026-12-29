import { expect, test as base, type Page } from "@playwright/test";
import { jumpTo, started, swipe, test } from "./helpers";
import { sections } from "../lib/content";

const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
test.use(phone);

const menu = (page: Page) => page.locator("#menu");
const button = (page: Page) => page.locator("button.menu-button");
const link = (page: Page, name: string) => page.locator(".menu-links > a", { hasText: name });
const open = async (page: Page) => {
  await started(page);
  await page.getByRole("button", { name: "Menu" }).tap();
  await expect(menu(page)).toBeVisible();
  // The disc, the words and the pill.
  await page.waitForTimeout(1100);
};

/** How far the pill is from the word of a link, in pixels, at the worst edge. */
const missOf = (page: Page, name: string) =>
  link(page, name).evaluate((link) => {
    const nav = link.closest("nav")!;
    const word = (link.firstElementChild as HTMLElement).getBoundingClientRect();
    const box = nav.getBoundingClientRect();
    const shape = getComputedStyle(nav.querySelector(".pill")!).clipPath;
    const sides = shape.match(/inset\(([^)]*?)(?: round|\))/)![1].split(" ");
    if (sides[0].endsWith("%")) return Infinity;
    const [top, right = top, bottom = top, left = right] = sides.map(parseFloat);
    return Math.max(
      Math.abs(box.top + top - word.top),
      Math.abs(box.right - right - word.right),
      Math.abs(box.bottom - bottom - word.bottom),
      Math.abs(box.left + left - word.left),
    );
  });
const expectPillOn = (page: Page, name: string) =>
  expect.poll(() => missOf(page, name)).toBeLessThan(1);
const locked = (page: Page) =>
  page.evaluate(() => ({
    fixed: getComputedStyle(document.documentElement).overflowY === "hidden",
    inert: document.querySelector("main")!.inert && document.querySelector("footer")!.inert,
  }));
const free = { fixed: false, inert: false };

test("the disc grows out of the button, fills the screen and goes back into it", async ({
  page,
}) => {
  await page.goto("/");
  await started(page);
  /** The radius in each frame until the disc rests, and the time in ms that the browser plans for it. */
  const radii = () =>
    page.evaluate(async () => {
      const radii: number[] = [];
      let time = 0;
      const menu = document.querySelector("#menu")!;
      const look = () => {
        // A length close to 0 comes as 6.4e-06px.
        const shape = getComputedStyle(menu).clipPath;
        radii.push(parseFloat(shape.match(/circle\(([\d.e-]+)/)![1]));
      };
      // From here and not with a tap, so the first frames are in the list on a slow machine too.
      document.querySelector<HTMLElement>("button.menu-button")!.click();
      do {
        look();
        await new Promise(requestAnimationFrame);
        for (const { effect } of menu.getAnimations())
          time = Math.max(time, Number(effect!.getComputedTiming().endTime));
      } while (menu.getAnimations().length);
      look();
      return { radii, time };
    });
  const { radii: out, time: opening } = await radii();
  expect(opening).toBeLessThan(900);
  expect(out[0]).toBe(0);
  expect(out.filter((r) => r > 5 && r < 800).length).toBeGreaterThan(5);
  expect(out.every((r, i) => !i || r >= out[i - 1])).toBe(true);
  // From the button to the far corner.
  expect(out.at(-1)).toBeGreaterThanOrEqual(Math.floor(Math.hypot(390, 844)));
  const [middle, box] = await Promise.all([
    menu(page).evaluate((menu) => {
      const at = getComputedStyle(menu).clipPath.match(/at (.*)\)/)![1];
      return at.match(/[\d.]+px/g)!.map(parseFloat);
    }),
    button(page).boundingBox(),
  ]);
  expect(middle.at(-1)).toBeGreaterThan(box!.y);
  expect(middle.at(-1)).toBeLessThan(box!.y + box!.height);
  const { radii: back, time: closing } = await radii();
  expect(closing).toBeLessThan(900);
  expect(back.every((r, i) => !i || r <= back[i - 1])).toBe(true);
  expect(back.at(-1)).toBe(0);
  await expect(menu(page)).toBeHidden();
});

test("a second tap turns the disc round where it is", async ({ page }) => {
  await page.goto("/");
  await started(page);
  const radius = () =>
    menu(page).evaluate((menu) =>
      parseFloat(getComputedStyle(menu).clipPath.match(/circle\(([\d.e-]+)/)![1]),
    );
  const jump = await page.evaluate(async () => {
    const menu = document.querySelector("#menu")!;
    const button = document.querySelector<HTMLElement>("button.menu-button")!;
    const radius = () =>
      parseFloat(getComputedStyle(menu).clipPath.match(/circle\(([\d.e-]+)/)![1]);
    // React changes the page before the next task, so no frame comes between a tap and the look at the disc.
    const tap = async () => {
      button.click();
      await null;
    };
    await tap();
    const [disc] = menu.getAnimations();
    disc.pause();
    disc.currentTime = 240;
    const before = radius();
    await tap();
    const open = button.ariaExpanded;
    const radii = [radius()];
    while (radii.length < 6 || menu.getAnimations().length) {
      await new Promise(requestAnimationFrame);
      radii.push(radius());
    }
    return { before, open, radii };
  });
  expect(jump.open).toBe("false");
  expect(jump.before).toBeGreaterThan(20);
  expect(jump.before).toBeLessThan(900);
  expect(Math.abs(jump.radii[0] - jump.before)).toBeLessThan(1);
  expect(jump.radii.every((r, i) => !i || r <= jump.radii[i - 1])).toBe(true);
  await expect.poll(radius).toBe(0);
  await expect(menu(page)).toBeHidden();
  await expect.poll(() => locked(page)).toEqual(free);
});

test("closes with the button, Escape, a link and a wide window", async ({ page }) => {
  await page.goto("/");
  await open(page);
  await expect(button(page)).toHaveAccessibleName("Close");
  await expect(button(page)).toHaveAttribute("aria-expanded", "true");
  await button(page).tap();
  await expect(menu(page)).toBeHidden();
  await expect(button(page)).toHaveAccessibleName("Menu");
  await expect(button(page)).toHaveAttribute("aria-expanded", "false");

  await open(page);
  await page.keyboard.press("Escape");
  await expect(menu(page)).toBeHidden();
  await expect(button(page)).toBeFocused();

  await open(page);
  await link(page, "About").tap();
  await expect(menu(page)).toBeHidden();
  await expect(page).toHaveURL("/#about");
  await expect(page.locator("#about")).toBeInViewport();
  await expect.poll(() => locked(page)).toEqual(free);

  await open(page);
  await page.setViewportSize({ width: 1200, height: 844 });
  await expect(menu(page)).toBeHidden();
  await expect(button(page)).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => locked(page)).toEqual(free);
});

test("the page behind is locked and out of reach, and the focus goes in and back", async ({
  page,
}) => {
  await page.goto("/");
  await jumpTo(page, "#work");
  await expect(menu(page).locator("[aria-current]")).toHaveText("Work");
  const before = await page.evaluate(() => scrollY);
  await button(page).focus();
  await page.keyboard.press("Enter");
  await expect(link(page, "Work")).toBeFocused();
  await expect.poll(() => locked(page)).toEqual({ fixed: true, inert: true });
  // Every stop of the Tab key is in the header.
  const stops: string[] = [];
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press("Tab");
    stops.push(
      await page.evaluate(() => {
        const at = document.activeElement!;
        return at === document.body ? "browser" : at.closest("header") ? "header" : at.outerHTML;
      }),
    );
  }
  expect(new Set(stops)).toEqual(new Set(["header", "browser"]));
  await swipe(page, 195, 500, 0, -300);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.keyboard.press("Escape");
  await expect(button(page)).toBeFocused();
  await expect.poll(() => locked(page)).toEqual(free);
  expect(await page.evaluate(() => scrollY)).toBe(before);
});

test("the Back button closes the menu and stays on the page", async ({ page }) => {
  await page.goto("/privacy");
  await page.goto("/");
  await jumpTo(page, "#work");
  await expect(menu(page).locator("[aria-current]")).toHaveText("Work");
  const top = await page.evaluate(() => scrollY);
  await open(page);
  await page.goBack();
  await expect(menu(page)).toBeHidden();
  await expect(page).toHaveURL("/");
  expect(await page.evaluate(() => scrollY)).toBe(top);
  await expect.poll(() => locked(page)).toEqual(free);

  // However the menu closes, it leaves no extra step behind.
  await open(page);
  await button(page).tap();
  await expect(menu(page)).toBeHidden();
  await open(page);
  await page.keyboard.press("Escape");
  await expect(menu(page)).toBeHidden();
  await open(page);
  await link(page, "Pricing").tap();
  await expect(page).toHaveURL("/#pricing");
  await expect(page.locator("#pricing")).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(menu(page)).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL("/privacy");
});

test("a tap next to the growing disc does not reach the page", async ({ page }) => {
  await page.goto("/");
  await started(page);
  await page.evaluate(() => {
    document.querySelector<HTMLElement>("button.menu-button")!.click();
  });
  const hit = await page.evaluate(() => {
    const at = document.elementFromPoint(100, 700);
    return at?.closest("header") ? "header" : at?.outerHTML.slice(0, 60);
  });
  expect(hit).toBe("header");
});

test("opening the menu does not style the whole page at once", async ({ page }) => {
  await page.goto("/");
  await started(page);
  await page.waitForTimeout(800);
  const client = await page.context().newCDPSession(page);
  const events: { name: string; args?: { elementCount?: number } }[] = [];
  client.on("Tracing.dataCollected", ({ value }) =>
    events.push(...(value as unknown as typeof events)),
  );
  await client.send("Tracing.start", {
    traceConfig: { includedCategories: ["devtools.timeline"] },
    transferMode: "ReportEvents",
  });
  await button(page).tap();
  // While the disc grows.
  await page.waitForTimeout(450);
  const done = new Promise((complete) => client.once("Tracing.tracingComplete", complete));
  await client.send("Tracing.end");
  await done;
  const styled = events
    .filter(({ name }) => name === "UpdateLayoutTree")
    .map(({ args }) => args?.elementCount ?? 0);
  expect(styled.length).toBeGreaterThan(0);
  // The page has more than 800 elements, and the menu about 100.
  expect(Math.max(...styled)).toBeLessThan(300);
});

test("a tap shows no focus ring in the menu, and none on the button after it", async ({ page }) => {
  const ring = () =>
    page.evaluate(() => {
      const at = document.activeElement!;
      const word = at.matches("nav a") ? at.firstElementChild! : at;
      return { at: at.id || at.className, style: getComputedStyle(word).outlineStyle };
    });
  await page.goto("/");
  await open(page);
  expect(await ring()).toEqual({ at: "menu", style: "none" });
  await button(page).tap();
  await expect(menu(page)).toBeHidden();
  await expect(button(page)).toBeFocused();
  expect(await ring()).toEqual({ at: "menu-button", style: "none" });
  // The first key brings it back, and with the keyboard it is always there.
  await page.keyboard.press("Enter");
  await expect(menu(page)).toBeVisible();
  await expect(link(page, "Services")).toBeFocused();
  expect((await ring()).style).toBe("solid");
  // The ring is not cut at the top.
  await page.waitForTimeout(1100);
  const room = await link(page, "Services").evaluate((link) => {
    const word = link.firstElementChild!.getBoundingClientRect();
    return word.top - link.closest(".menu-in")!.getBoundingClientRect().top;
  });
  expect(room).toBeGreaterThanOrEqual(5);
  await page.keyboard.press("Escape");
  await expect(button(page)).toBeFocused();
  expect((await ring()).style).toBe("solid");
});

test("Safari finds no colour of the menu for its own bars", async ({ page }) => {
  // It reads the background of fixed and sticky boxes at the edges of the window, and keeps the last colour.
  await page.goto("/");
  const colours = await page.evaluate(() =>
    ["body", "#menu", ".pour .lay", ".pour .in"].map(
      (selector) => getComputedStyle(document.querySelector(selector)!).backgroundColor,
    ),
  );
  expect(new Set(colours)).toEqual(new Set(["rgb(250, 252, 250)"]));
});

test("the pill marks the section in view", async ({ page }) => {
  await page.goto("/");
  await open(page);
  await expect(menu(page).locator("[aria-current]")).toHaveCount(0);
  expect(await missOf(page, "Services")).toBe(Infinity);
  await button(page).tap();
  for (const [id, name] of [
    ["pricing", "Pricing"],
    ["contact", "Contact"],
  ]) {
    await jumpTo(page, `#${id}`);
    await open(page);
    await expect(menu(page).locator("[aria-current=true]")).toHaveText(name);
    await expectPillOn(page, name);
    await button(page).tap();
    await expect(menu(page)).toBeHidden();
  }
});

test("the pill flows to the link under the finger and to the focus, and back", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#services");
  await open(page);
  await expectPillOn(page, "Services");
  const client = await page.context().newCDPSession(page);
  const touch = async (type: "touchStart" | "touchMove" | "touchEnd", name?: string) => {
    const box = name && (await link(page, name).boundingBox());
    const touchPoints = box ? [{ x: box.x + 40, y: box.y + box.height / 2 }] : [];
    await client.send("Input.dispatchTouchEvent", { type, touchPoints });
  };
  await touch("touchStart", "Work");
  await expectPillOn(page, "Work");
  for (const name of ["Products", "Process", "Pricing"]) await touch("touchMove", name);
  await expectPillOn(page, "Pricing");
  await touch("touchEnd");
  await expectPillOn(page, "Services");
  // A slide is not a tap.
  await expect(menu(page)).toBeVisible();
  // After a tap, the focus is on the menu itself, so the first link is next.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expectPillOn(page, "Work");
  await page.keyboard.press("Tab");
  await expectPillOn(page, "Products");
});

test("a tap moves the pill first, then the menu closes and the page goes there", async ({
  page,
}) => {
  await page.goto("/");
  await jumpTo(page, "#services");
  await open(page);
  const top = await page.evaluate(() => scrollY);
  await page.evaluate(() => {
    const steps = ((window as unknown as { steps: unknown[] }).steps = [] as unknown[]);
    const look = () => {
      const nav = document.querySelector(".menu-links")!;
      const word = nav.querySelectorAll("a > span")[4].getBoundingClientRect();
      const sides = getComputedStyle(nav.querySelector(".pill")!).clipPath.match(/[\d.]+px/g)!;
      // The pill goes down, so its lower edge is the front.
      const front = nav.getBoundingClientRect().bottom - parseFloat(sides[2] ?? sides[0]);
      steps.push({
        reached: Math.abs(front - word.bottom) < 4,
        open: document.querySelector("header")!.dataset.menu,
        y: scrollY,
      });
      if (steps.length < 200) requestAnimationFrame(look);
    };
    look();
  });
  await link(page, "Pricing").tap();
  await expect(menu(page)).toBeHidden();
  await expect(page.locator("#pricing")).toBeInViewport();
  await page.waitForTimeout(1500);
  const steps = (await page.evaluate(() => (window as unknown as { steps: unknown[] }).steps)) as {
    reached: boolean;
    open: string;
    y: number;
  }[];
  const closing = steps.findIndex((step) => step.open === "false");
  expect(steps[closing - 1]).toEqual({ reached: true, open: "true", y: top });
  expect(steps.at(-1)!.y).toBeGreaterThan(top + 1000);
});

for (const [width, height, fits] of [
  [360, 640, true],
  [390, 844, true],
  [820, 1180, true],
  [320, 568, false],
  [844, 390, false],
  [640, 400, false],
  [320, 256, false],
] as const) {
  test.describe(`${width} x ${height}`, () => {
    test.use({ viewport: { width, height } });

    test("every item can be reached", async ({ page }) => {
      await page.goto("/");
      await open(page);
      const scrolls = await page
        .locator(".menu-in")
        .evaluate(
          (box) => box.scrollHeight > box.clientHeight || box.scrollWidth > box.clientWidth,
        );
      if (fits) expect(scrolls).toBe(false);
      const items = menu(page).locator("a, input");
      // Seven links, "Start a project", three themes, the switch and three social links.
      await expect(items).toHaveCount(15);
      const missed = await items.evaluateAll((items) =>
        items
          .filter((item) => {
            item.scrollIntoView({ block: "nearest", behavior: "instant" });
            const box = item.getBoundingClientRect();
            const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
            const whole =
              box.top >= 0 &&
              box.bottom <= innerHeight + 1 &&
              box.left >= 0 &&
              box.right <= innerWidth;
            const big = Math.min(box.width, box.height) >= 43.9;
            return !item.contains(hit) || !whole || !big;
          })
          .map((item) => item.outerHTML.slice(0, 80)),
      );
      expect(missed).toEqual([]);
      const words = await page.evaluate(() =>
        [...document.querySelectorAll("#menu .menu-links > a > span, #menu .social a")]
          .filter((word) => word.scrollWidth > word.clientWidth + 1)
          .map((word) => word.textContent),
      );
      expect(words).toEqual([]);
      await link(page, "Contact").tap();
      await expect(page.locator("#contact")).toBeInViewport();
    });
  });
}

test("Start a project closes the menu and goes to the form", async ({ page }) => {
  await page.goto("/");
  await open(page);
  await expect(menu(page).locator(".btn")).toHaveCount(1);
  await menu(page).getByRole("link", { name: "Start a project" }).tap();
  await expect(menu(page)).toBeHidden();
  await expect(page.locator("#contact")).toBeInViewport();
});

test("works on the privacy page too", async ({ page }) => {
  await page.goto("/privacy");
  await open(page);
  await expect(menu(page).locator("[aria-current]")).toHaveCount(0);
  await link(page, "Process").tap();
  await expect(page).toHaveURL("/#process");
  await expect(page.locator("#process")).toBeInViewport();
});

test("the theme and the switch are at the end of the menu and keep it open", async ({ page }) => {
  await page.goto("/");
  await open(page);
  await menu(page).getByRole("radio", { name: "Dark" }).tap();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(13, 15, 14)");
  await menu(page).getByRole("switch", { name: "Animations" }).tap();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await expect(menu(page)).toBeVisible();
  const [last, look] = await Promise.all(
    [link(page, "Contact"), menu(page).locator(".look")].map((part) => part.boundingBox()),
  );
  expect(look!.y).toBeGreaterThan(last!.y);
});

test("with reduced motion it opens and closes at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await jumpTo(page, "#services");
  await expect(menu(page).locator("[aria-current=true]")).toHaveText("Services");
  const state = () =>
    page.evaluate(async () => {
      document.querySelector<HTMLElement>("button.menu-button")!.click();
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const { clipPath, visibility } = getComputedStyle(document.querySelector("#menu")!);
      return { empty: clipPath.startsWith("circle(0px"), visibility };
    });
  expect(await state()).toEqual({ empty: false, visibility: "visible" });
  await expectPillOn(page, "Services");
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(await state()).toEqual({ empty: true, visibility: "hidden" });
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`text in the menu has a contrast of 4.5, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    await jumpTo(page, "#work");
    await open(page);
    const ratios = await page.evaluate(() => {
      const canvas = document.createElement("canvas").getContext("2d")!;
      const light = (color: string) => {
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
        return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3).reduce((sum, value, i) => {
          const c = value / 255;
          const linear = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          return sum + [0.2126, 0.7152, 0.0722][i] * linear;
        }, 0);
      };
      const ground = (element: Element | null): string => {
        // The colour of the menu is on its layer behind the content.
        const layer = element!.id === "menu" ? "::before" : null;
        const color = getComputedStyle(element!, layer).backgroundColor;
        return color.startsWith("rgb(") ? color : ground(element!.parentElement);
      };
      const texts = "#menu a, #menu .pill > span, #menu .look span, #menu .switch, #menu .label";
      return [...document.querySelectorAll(texts)].map((element) => {
        // The button of the bar has a light veil over the fuchsine, which only lowers the ratio a little.
        const [a, b] = [getComputedStyle(element).color, ground(element)].map(light);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
    });
    expect(ratios.length).toBeGreaterThan(18);
    expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
  });
}

base.describe("without JavaScript", () => {
  base.use({ ...phone, javaScriptEnabled: false });

  base("the menu opens and closes with its address", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#menu")).toBeHidden();
    await page.locator("a.menu-button", { hasText: "Menu" }).tap();
    for (const name of Object.values(sections))
      await expect(page.locator(".menu-links > a", { hasText: name })).toBeVisible();
    await expect(page.locator("#menu .look")).toBeHidden();
    await page.locator("a.menu-button", { hasText: "Close" }).tap();
    await expect(page.locator("#menu")).toBeHidden();
    await page.locator("a.menu-button", { hasText: "Menu" }).tap();
    await page.locator(".menu-links > a", { hasText: "Pricing" }).tap();
    await expect(page.locator("#menu")).toBeHidden();
    await expect(page.locator("#pricing")).toBeInViewport();
  });
});
