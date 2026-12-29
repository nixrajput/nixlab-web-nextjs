import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { holdHydration, holdScripts, jumpTo, lens, running, started, test } from "./helpers";
import { pageColors } from "../lib/look";

const light = "rgb(250, 252, 250)";
const dark = "rgb(13, 15, 14)";
const ground = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const barColor = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll<HTMLMetaElement>("meta[name=theme-color]")].find(
        ({ media }) => !media || matchMedia(media).matches,
      )?.content,
  );
const openLook = async (page: Page) => {
  await started(page);
  await page.getByRole("button", { name: "Theme and animations" }).click();
  await expect(page.locator("#look")).toBeVisible();
};

test("the theme choice applies at once, is saved and wins over the system", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await openLook(page);
  const choice = (name: string) => page.locator("#look").getByRole("radio", { name });
  await expect(choice("System")).toBeChecked();
  expect(await ground(page)).toBe(light);
  await page.locator("#look").getByRole("radio", { name: "Dark" }).check();
  await expect(choice("Dark")).toBeChecked();
  expect(await ground(page)).toBe(dark);
  expect(await barColor(page)).toBe(pageColors.dark);
  await page.reload();
  expect(await ground(page)).toBe(dark);
  expect(await barColor(page)).toBe(pageColors.dark);
  await openLook(page);
  await expect(choice("Dark")).toBeChecked();
  // The arrow keys move in the group.
  await choice("Dark").focus();
  await page.keyboard.press("ArrowUp");
  await expect(choice("Light")).toBeChecked();
  expect(await ground(page)).toBe(light);
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await ground(page)).toBe(light);
  expect(await barColor(page)).toBe(pageColors.light);
});

test("a choice made before React runs takes effect and stays", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  const release = await holdScripts(page);
  await page.goto("/", { waitUntil: "commit" });
  const dot = page.locator("#look").getByRole("radio", { name: "Dark" });
  const toggle = page.locator("#look").getByRole("switch", { name: "Animations" });
  const html = page.locator("html");
  await page.getByRole("button", { name: "Theme and animations" }).click();
  await jumpTo(page, "#products", 100);
  const top = () =>
    page.locator("#products").evaluate((section) => section.getBoundingClientRect().top);
  const before = await top();
  await dot.check();
  await toggle.click();
  expect(await ground(page)).toBe(dark);
  await expect(html).toHaveAttribute("data-motion", "off");
  // As after React has started, what the visitor looks at stays in its place.
  expect(Math.abs((await top()) - before)).toBeLessThan(2);

  release();
  // The panel is still open from before. A second click on its button would close it.
  await started(page);
  for (const reload of [false, true]) {
    if (reload) {
      await page.reload();
      await openLook(page);
    }
    await expect(dot).toBeChecked();
    await expect(toggle).not.toBeChecked();
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect(html).toHaveAttribute("data-motion", "off");
  }
});

test("before React runs, the controls show the choice, so another one can be made", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.addInitScript(() => {
    if (!localStorage.getItem("theme")) localStorage.setItem("theme", "dark");
  });
  const release = await holdScripts(page);
  await page.goto("/", { waitUntil: "commit" });
  const choice = (name: string) => page.locator("#look").getByRole("radio", { name });
  const toggle = page.locator("#look").getByRole("switch", { name: "Animations" });
  await page.getByRole("button", { name: "Theme and animations" }).click();
  await expect(choice("Dark")).toBeChecked();
  await expect(toggle).not.toBeChecked();
  await choice("System").check();
  await toggle.click();
  expect(await ground(page)).toBe(light);
  await expect(page.locator("html")).toHaveAttribute("data-motion", "on");

  release();
  // The panel is still open from before. A second click on its button would close it.
  await started(page);
  for (const reload of [false, true]) {
    if (reload) {
      await page.reload();
      await openLook(page);
    }
    await expect(choice("System")).toBeChecked();
    await expect(toggle).toBeChecked();
    expect(await ground(page)).toBe(light);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "on");
  }
});

for (const [name, role, attribute, value] of [
  ["Dark", "radio", "data-theme", "dark"],
  ["Animations", "switch", "data-motion", "off"],
] as const) {
  test(`"${name}", used while React starts, takes effect and stays`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const release = await holdHydration(page, "/");
    const control = page.locator("#look").getByRole(role, { name });
    const html = page.locator("html");
    await page.getByRole("button", { name: "Theme and animations" }).click();
    await control.click();
    await expect(html).toHaveAttribute(attribute, value);

    release();
    await started(page);
    for (const reload of [false, true]) {
      if (reload) {
        await page.reload();
        await openLook(page);
      }
      await expect(control).toBeChecked({ checked: role === "radio" });
      await expect(html).toHaveAttribute(attribute, value);
    }
  });
}

test("System follows the system live", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await openLook(page);
  await page.locator("#look").getByRole("radio", { name: "Dark" }).check();
  await page.locator("#look").getByRole("radio", { name: "System" }).check();
  expect(await ground(page)).toBe(light);
  expect(await barColor(page)).toBe(pageColors.light);
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await ground(page)).toBe(dark);
  expect(await barColor(page)).toBe(pageColors.dark);
});

test("the saved theme is there before the first paint", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      observer.disconnect();
      (window as unknown as { first: unknown }).first = document.documentElement.dataset.theme;
    }).observe(document, { childList: true, subtree: true });
  });
  // Without the scripts of the page, only the script in the head can do it.
  await page.route("**/*.js", (route) => route.abort());
  page.removeAllListeners("console");
  await page.goto("/");
  expect(await page.evaluate(() => (window as unknown as { first: unknown }).first)).toBe("dark");
  expect(await ground(page)).toBe(dark);
});

for (const [name, spoil] of [
  [
    "blocked",
    () =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("Blocked", "SecurityError");
        },
      }),
  ],
  [
    "broken",
    () => {
      localStorage.setItem("theme", "</style>");
      localStorage.setItem("motion", "undefined");
    },
  ],
] as const) {
  test(`${name} storage does no harm, and the choice works on this page`, async ({ page }) => {
    await page.addInitScript(spoil);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    expect(await page.evaluate(() => ({ ...document.documentElement.dataset }))).toMatchObject({
      theme: "system",
      motion: "on",
    });
    await openLook(page);
    await page.locator("#look").getByRole("radio", { name: "Dark" }).check();
    expect(await ground(page)).toBe(dark);
  });
}

test("two tabs show the same choice", async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const other = await context.newPage();
  await other.emulateMedia({ colorScheme: "light" });
  await other.goto("/privacy");
  await openLook(page);
  await page.locator("#look").getByRole("radio", { name: "Dark" }).check();
  await expect.poll(() => ground(other)).toBe(dark);
  await page.locator("#look").getByRole("switch").click();
  await expect(other.locator("html")).toHaveAttribute("data-motion", "off");
  // The other tab clears the storage of the site.
  await other.evaluate(() => localStorage.clear());
  await expect.poll(() => ground(page)).toBe(light);
});

test("a page from the back/forward cache takes over a newer choice", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  // Playwright turns that cache off, so the event comes from here. The storage changes without an event.
  await page.evaluate(() => {
    localStorage.setItem("theme", "dark");
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  expect(await ground(page)).toBe(dark);
  await openLook(page);
  await expect(page.locator("#look").getByRole("radio", { name: "Dark" })).toBeChecked();
});

test("Animations off stops everything, on this page and after a reload", async ({ page }) => {
  test.slow();
  await page.goto("/");
  await jumpTo(page, "#products", 100);
  await expect.poll(() => running(page, "#products [data-moves]")).toBeGreaterThan(10);
  const top = () =>
    page.locator("#products").evaluate((section) => section.getBoundingClientRect().top);
  const before = await top();
  await openLook(page);
  const toggle = page.locator("#look").getByRole("switch", { name: "Animations" });
  await expect(toggle).toBeChecked();
  await page.locator("#look").getByRole("switch").click();
  await expect(toggle).not.toBeChecked();
  // The disc section above gets shorter. What the visitor looks at stays in its place.
  expect(Math.abs((await top()) - before)).toBeLessThan(2);

  for (const reload of [false, true]) {
    if (reload) {
      await page.reload();
      await started(page);
    }
    for (const place of ["#main", "dl", "#services", "#products", ".bars", "#process", "#about"]) {
      await jumpTo(page, place, 90);
      await page.waitForTimeout(150);
      expect(await page.evaluate(() => document.getAnimations().length), place).toBe(0);
      const shot = () => page.screenshot({ animations: "allow" });
      const first = await shot();
      await page.waitForTimeout(700);
      expect(first.equals(await shot()), `${place} rests`).toBe(true);
    }
    expect(await lens(page)).toEqual([50, 50, 49]);
    expect(await page.locator("[data-count]:not([data-count=done])").count()).toBe(0);
  }

  await openLook(page);
  await page.locator("#look").getByRole("switch").click();
  await jumpTo(page, "#products", 100);
  await expect.poll(() => running(page, "#products [data-moves]")).toBeGreaterThan(10);
});

test("the system setting for reduced motion is the default of the switch", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await openLook(page);
  const toggle = page.locator("#look").getByRole("switch", { name: "Animations" });
  await expect(toggle).not.toBeChecked();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(toggle).toBeChecked();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(toggle).not.toBeChecked();
  // The visitor's own choice wins, also after a reload.
  await page.locator("#look").getByRole("switch").click();
  await page.reload();
  await jumpTo(page, "#products", 100);
  await expect.poll(() => running(page, "#products [data-moves]")).toBeGreaterThan(10);
});

test("the popover opens below its button and closes with Escape", async ({ page }) => {
  await page.goto("/");
  for (const top of [0, 2500]) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);
    await page.waitForTimeout(700);
    await openLook(page);
    await page.waitForTimeout(300);
    const [button, panel] = await Promise.all(
      [".look-button", "#look"].map((selector) => page.locator(selector).boundingBox()),
    );
    expect(panel!.y).toBeGreaterThanOrEqual(button!.y + button!.height);
    expect(panel!.y - button!.y - button!.height).toBeLessThan(24);
    expect(Math.abs(panel!.x + panel!.width - button!.x - button!.width)).toBeLessThan(12);
    await page.keyboard.press("Escape");
    await expect(page.locator("#look")).toBeHidden();
    await expect(page.locator(".look-button")).toBeFocused();
  }
});

base(
  "without JavaScript the theme follows the system and no dead control shows",
  async ({ browser }) => {
    const page = await browser.newPage({ javaScriptEnabled: false, colorScheme: "dark" });
    await page.goto("/");
    await expect(page.locator("body")).toHaveCSS("background-color", dark);
    await expect(page.locator(".look-button")).toBeHidden();
    await expect(page.locator("header .offer")).toBeVisible();
    await page.close();
  },
);

/** The colours of a button as the visitor sees them: text, fill (the disc, or what is behind it) and outline. */
const buttonColors = (button: Locator) =>
  button.evaluate((element) => {
    const parse = (color: string) => {
      const [r, g, b] = color.match(/[\d.]+/g)!.map(Number);
      return color.startsWith("color(") ? [r * 255, g * 255, b * 255].map(Math.round) : [r, g, b];
    };
    const disc = getComputedStyle(element, "::before");
    let behind: Element = element;
    while (/, 0\)|transparent/.test(getComputedStyle(behind).backgroundColor))
      behind = behind.parentElement!;
    const { color, boxShadow } = getComputedStyle(element);
    const full = new DOMMatrix(disc.transform).a > 30;
    return {
      full,
      text: parse(color),
      fill: parse(full ? disc.backgroundColor : getComputedStyle(behind).backgroundColor),
      outline: boxShadow === "none" ? null : parse(boxShadow),
    };
  });
const contrast = (...colors: number[][]) => {
  const [low, high] = colors
    .map((color) => {
      const [r, g, b] = color.map((part) =>
        part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    })
    .sort((a, b) => a - b);
  return high / low;
};

for (const colorScheme of ["light", "dark"] as const) {
  for (const [name, path, selector] of [
    ["See our work", "/", ".hero .btn.line"],
    ["Pick a time", "/services/mobile-apps", ".btn.outline"],
  ] as const) {
    test(`"${name}" fills with the colour of its outline, ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      const button = page.locator(selector);
      await jumpTo(page, selector, 400);
      const rest = await buttonColors(button);
      expect(rest.full).toBe(false);
      expect(contrast(rest.text, rest.fill)).toBeGreaterThan(4.5);
      await button.hover();
      await expect.poll(async () => (await buttonColors(button)).full).toBe(true);
      const end = await buttonColors(button);
      expect(end.outline).toEqual(rest.outline);
      expect(end.fill).toEqual(rest.outline);
      expect(end.text).toEqual(rest.fill);
      expect(contrast(end.text, end.fill)).toBeGreaterThan(4.5);
      await page.mouse.move(1, 1);
      await expect.poll(() => buttonColors(button)).toEqual(rest);
      // Without animations, the colours change at once.
      await page.evaluate(() => (document.documentElement.dataset.motion = "off"));
      await button.hover();
      expect(await buttonColors(button)).toEqual(end);
    });
  }

  test(`the button of the menu stays readable under the mouse, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 700, height: 900 });
    await page.goto("/");
    await started(page);
    await page.locator("header .menu-button").first().click();
    const button = page.locator(".menu-end .btn");
    await button.hover();
    await expect.poll(async () => (await buttonColors(button)).full).toBe(true);
    const { text, fill } = await buttonColors(button);
    expect(contrast(text, fill)).toBeGreaterThan(4.5);
  });
}
