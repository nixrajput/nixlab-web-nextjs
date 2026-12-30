import { expect, type Page } from "@playwright/test";
import { outside, jumpTo, overlaps, stage, started, swipe, test } from "./helpers";
import { stage as stageText } from "../lib/content";
import { servicePages } from "../lib/service-pages";

const open = async (page: Page, width: number, height: number) => {
  await page.setViewportSize({ width, height });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  // The headline changes its width while it comes in, and the lens opens.
  await page.waitForTimeout(2000);
};

for (const [width, height] of [
  [1280, 633],
  [1280, 720],
  [1280, 800],
  [1366, 650],
  [1366, 768],
  [1440, 789],
  [1440, 900],
  [1536, 730],
  [1680, 939],
  [1920, 945],
  [1920, 1080],
  [2560, 1300],
  [2560, 1440],
  [3440, 1440],
  [3840, 2160],
  [1024, 1366],
]) {
  test(`hero at ${width} x ${height}: it fills the screen, nothing is cut off or covered`, async ({
    page,
  }) => {
    await open(page, width, height);
    const result = await page.evaluate(() => {
      const hero = document.querySelector(".hero")!.getBoundingClientRect();
      const line = document.querySelector(".cap")!.getBoundingClientRect();
      const drawing = document.querySelector(".real")!.getBoundingClientRect();
      const lines = [...document.querySelectorAll("h1 > span")].flatMap((line) => {
        const range = document.createRange();
        range.selectNodeContents(line);
        return [...range.getClientRects()].filter((box) => box.width > 0);
      });
      const dead = [...document.querySelectorAll(".hero button, .hero a")].filter((button) => {
        const box = button.getBoundingClientRect();
        const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return !button.contains(hit);
      });
      return {
        lineInside: line.bottom <= hero.bottom - 8,
        // The header covers the first 76 px of the hero.
        drawingInside: drawing.top >= hero.top + 76,
        fillsScreen: hero.top <= 0 && Math.abs(hero.bottom - innerHeight) < 1,
        // The disc is complete, and has some air on its right.
        wholeDisc: drawing.right <= innerWidth - 24 + 1,
        dead: dead.map((button) => button.textContent),
        overlap: lines.some((box) => box.right > drawing.left && box.bottom > drawing.top),
        lines: new Set(lines.map((box) => Math.round(box.top))).size,
      };
    });
    expect(result).toEqual({
      lineInside: true,
      drawingInside: true,
      fillsScreen: true,
      wholeDisc: true,
      dead: [],
      overlap: false,
      lines: 4,
    });
  });
}

test("the hero grows with the screen", async ({ page }) => {
  const sizes = [];
  for (const [width, height] of [
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
    [3440, 1440],
    [3840, 2160],
  ]) {
    await open(page, width, height);
    sizes.unshift(
      await page.evaluate(() => {
        const text = document.querySelector(".say")!.getBoundingClientRect();
        const drawing = document.querySelector(".view")!.getBoundingClientRect();
        return {
          drawing: drawing.width,
          headline: parseFloat(getComputedStyle(document.querySelector("h1")!).fontSize),
          left: text.left,
          section: document.querySelector("#services .wrap")!.clientWidth,
          // The space on both sides is nearly the same, and never more than a sixth of the window.
          balanced:
            Math.abs(text.left - (innerWidth - drawing.right)) < innerWidth * 0.04 &&
            text.left < innerWidth / 6,
          logo: document.querySelector("a.logo")!.getBoundingClientRect().left,
        };
      }),
    );
  }
  sizes.reverse();
  expect(sizes[2].drawing).toBeGreaterThanOrEqual(1100);
  // The bar starts where the headline starts.
  for (const { left, logo } of sizes) expect(Math.abs(left - logo)).toBeLessThan(1);
  for (const name of ["drawing", "headline"] as const)
    for (const i of [1, 2, 3, 4]) expect(sizes[i][name]).toBeGreaterThan(sizes[i - 1][name]);
  expect(sizes.map(({ balanced }) => balanced)).toEqual([true, true, true, true, true]);
  expect(new Set(sizes.map(({ section }) => section))).toEqual(new Set([1240]));
});

for (const [width, height] of [
  [320, 256],
  [320, 640],
  [360, 640],
  [480, 280],
  [568, 320],
  [640, 400],
  [667, 375],
  [844, 390],
]) {
  test(`hero on a small screen of ${width} x ${height}`, async ({ page }) => {
    await open(page, width, height);
    expect(await outside(page)).toEqual([]);
    expect(await overlaps(page, ".hero")).toEqual([]);
    const result = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const [hero, line, drawing] = [box(".hero"), box(".cap"), box(".real")];
      const buttons = [...document.querySelectorAll(".hero .btn")].map((button) =>
        button.getBoundingClientRect(),
      );
      const scale = drawing.width / 760;
      return {
        gapLeft: line.left >= 0,
        gapRight: innerWidth - line.right >= 0,
        // At the backend, the lens ends at 103% of the drawing.
        coversLens: line.top < drawing.top + drawing.height * 1.03,
        spaceBelow: hero.bottom - Math.max(...buttons.map((button) => button.bottom)) >= 16,
        lineInside: line.bottom <= hero.bottom - 8,
        sideBySide: new Set(buttons.map((button) => Math.round(button.top))).size === 1,
        tinyLabels: [...document.querySelectorAll(".real text")]
          .filter((label) => label.getBoundingClientRect().width > 0)
          .filter((label) => parseFloat(getComputedStyle(label).fontSize) * scale < 11)
          .map((label) => label.textContent),
      };
    });
    expect(result).toEqual({
      gapLeft: true,
      gapRight: true,
      coversLens: false,
      spaceBelow: true,
      lineInside: true,
      sideBySide: width >= 360 && width < 600 ? true : expect.any(Boolean),
      tinyLabels: [],
    });
  });
}

for (const [width, height] of [
  [320, 256],
  [390, 844],
]) {
  test(`the disc text is never cut at ${width} x ${height}`, async ({ page }) => {
    const cut = () =>
      page.evaluate(() => {
        const text = document.querySelector(".pour .big")!.getBoundingClientRect();
        const box = document.querySelector(".pour .pin")!.getBoundingClientRect();
        return text.top < box.top || text.bottom > box.bottom;
      });
    await open(page, width, height);
    expect(await cut()).toBe(false);
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await cut()).toBe(false);
  });
}

test("the hero has the same air on both sides, also where it is as wide as the content", async ({
  page,
}) => {
  test.slow();
  await open(page, 941, 800);
  const wrong: string[] = [];
  for (const height of [650, 800, 950])
    for (let width = 941; width <= 1800; width += 23) {
      await page.setViewportSize({ width, height });
      const { left, right, bar, gap } = await page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const words = [...document.querySelectorAll("h1 > span")].map((line) => {
          const range = document.createRange();
          range.selectNodeContents(line);
          return range.getBoundingClientRect().right;
        });
        return {
          left: box(".say").left,
          right: innerWidth - box(".real").right,
          bar: innerWidth - box(".top-bar").right,
          gap: box(".real").left - Math.max(...words),
        };
      });
      if (Math.abs(left - right) > 8 || Math.abs(bar - right) > 8 || gap < 28)
        wrong.push([width, height, left, right, bar, gap].map(Math.round).join(" "));
    }
  expect(wrong).toEqual([]);
});

test("the disc is complete at every width of the big layout", async ({ page }) => {
  test.slow();
  await open(page, 941, 800);
  const cut: number[] = [];
  for (let width = 941; width <= 3000; width += 57) {
    for (const height of [700, 1000, 1440]) {
      await page.setViewportSize({ width, height });
      const air = await page.evaluate(() => {
        const text = document.querySelector("h1")!.getBoundingClientRect();
        const disc = document.querySelector(".real")!.getBoundingClientRect();
        const beside = disc.top < text.bottom;
        return Math.min(innerWidth - disc.right, beside ? disc.left - text.left - 200 : 24);
      });
      if (air < 23.5) cut.push(width);
    }
  }
  expect(cut).toEqual([]);
});

test("with a zoom of 200 % the headline keeps its four lines", async ({ page }) => {
  // A window of 1280 x 720.
  await open(page, 640, 360);
  const lines = await page.evaluate(() => {
    const tops = [...document.querySelectorAll("h1 > span")].flatMap((line) => {
      const range = document.createRange();
      range.selectNodeContents(line);
      return [...range.getClientRects()].filter(({ width }) => width > 0);
    });
    return new Set(tops.map(({ top }) => Math.round(top))).size;
  });
  expect(lines).toBe(4);
});

test("a link to a section stops exactly below the bar", async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    for (const id of ["services", "products", "about"]) {
      await page.goto(`/#${id}`);
      await expect
        .poll(() =>
          page.locator(`#${id}`).evaluate((section) => {
            const bar = document.querySelector("header")!.getBoundingClientRect();
            return Math.abs(section.getBoundingClientRect().top - bar.bottom);
          }),
        )
        .toBeLessThan(1);
    }
  }
});

test("the headline comes in at its full letter width, also in the font that stands in", async ({
  page,
}) => {
  await page.goto("/");
  const moves = await page.evaluate(() =>
    document
      .querySelector("h1")!
      .getAnimations()
      .flatMap(({ effect }) => (effect as KeyframeEffect).getKeyframes())
      .flatMap((frame) => Object.keys(frame))
      .filter((key) => !["offset", "computedOffset", "easing", "composite"].includes(key)),
  );
  expect([...new Set(moves)]).toEqual(["transform"]);
  const width = () =>
    page.evaluate(() => {
      const range = document.createRange();
      range.selectNodeContents(document.querySelectorAll("h1 > span")[1]);
      return range.getBoundingClientRect().width;
    });
  await page.waitForTimeout(1000);
  const own = await width();
  await page.route("**/*.woff2", (route) => route.abort());
  page.removeAllListeners("console");
  await page.reload();
  await page.waitForTimeout(1000);
  const other = await width();
  expect(other / own).toBeGreaterThan(0.8);
  expect(other / own).toBeLessThanOrEqual(1);
});

for (const [width, height] of [
  [568, 320],
  [480, 280],
  [599, 340],
]) {
  test(`the story plays on a phone on its side of ${width} x ${height}`, async ({ page }) => {
    await open(page, width, height);
    const view = page.locator(".view");
    expect((await view.boundingBox())!.height).toBeLessThanOrEqual(height);
    await view.evaluate((view) => view.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(page.locator(".cap .on")).toHaveText(stageText.captions[0], { timeout: 7000 });
  });
}

test("the story waits until most of the stage is visible", async ({ page }) => {
  await page.clock.install({ time: 0 });
  await open(page, 360, 640);
  const steps = await stage(page).evaluate(async (stage) => {
    let count = 0;
    new MutationObserver((list) => (count += list.length)).observe(stage, {
      attributeFilter: ["class"],
    });
    await new Promise((done) => setTimeout(done, 6000));
    return count;
  });
  expect(steps).toBe(0);
  // The first scene is longer than the time an assertion has, so from here on only the test moves the clock.
  await page.clock.pauseAt(60_000);
  await page.locator(".cap").evaluate((line) => {
    line.scrollIntoView({ block: "end", behavior: "instant" });
  });
  // Observers report in the order of their creation, so after this one the stage knows that it is on the screen.
  await page
    .locator(".view")
    .evaluate((view) => new Promise((done) => new IntersectionObserver(done).observe(view)));
  await page.clock.runFor(5000);
  await expect(page.locator(".cap .on")).toHaveText(stageText.captions[0]);
});

for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(`no text covers another at any scroll position, ${width} px`, async ({ page }) => {
    await open(page, width, height);
    const end = await page.evaluate(() => document.documentElement.scrollHeight);
    const found = new Set<string>();
    for (let top = 0; top < end; top += 110) {
      await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done(0))));
      for (const pair of await overlaps(page)) found.add(pair);
    }
    expect([...found]).toEqual([]);
  });

  test(`a text size of 32 px keeps its order, ${width} px`, async ({ page }) => {
    const client = await page.context().newCDPSession(page);
    await client.send("Page.setFontSizes", { fontSizes: { standard: 32 } });
    await open(page, width, height);
    const size = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
    expect(size).toBeGreaterThanOrEqual(32);
    expect(await outside(page)).toEqual([]);
    expect(await overlaps(page)).toEqual([]);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the disc section is short and full", async ({ page }) => {
    await page.goto("/");
    const box = (await page.locator(".pour").boundingBox())!;
    expect(box.height).toBeLessThan(page.viewportSize()!.height);
  });
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`every drawing stands out from its section, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    const drawings = await page.evaluate(() => {
      const light = (color: string) =>
        color
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .reduce((sum, value, i) => {
            const c = +value / 255;
            const linear = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
            return sum + [0.2126, 0.7152, 0.0722][i] * linear;
          }, 0);
      const parts = "#work .scene svg, #products article > svg, .lensbox svg";
      return [...document.querySelectorAll(parts)].map((drawing) => {
        const ground = light(getComputedStyle(drawing.querySelector(":scope > rect")!).fill);
        let around: Element = drawing.closest("section")!;
        while (getComputedStyle(around).backgroundColor === "rgba(0, 0, 0, 0)")
          around = around.parentElement!;
        const behind = light(getComputedStyle(around).backgroundColor);
        const ratio = (Math.max(ground, behind) + 0.05) / (Math.min(ground, behind) + 0.05);
        return { name: drawing.getAttribute("aria-label") ?? "service", ratio };
      });
    });
    expect(drawings).toHaveLength(16);
    expect(drawings.filter(({ ratio }) => ratio < 1.05)).toEqual([]);
  });
}

for (const [row, item, count] of [
  ["#work", "project", 6],
  ["#products", "package", 3],
] as const) {
  test.describe(`${item}s on a phone`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("have buttons below them, and show the position", async ({ page }) => {
      await page.goto("/");
      await started(page);
      const next = page.getByRole("button", { name: `Next ${item}` });
      const previous = page.getByRole("button", { name: `Previous ${item}` });
      const reel = page.locator(`${row} .reel`);
      const spots = page.locator(`${row} .spots i`);
      const expectAt = async (at: number) => {
        await expect(page.locator(`${row} .spots`)).toHaveText(`${at} of ${count}`);
        await expect(page.locator(`${row} .spots .on`)).toHaveCount(1);
        await expect(spots.nth(at - 1)).toHaveClass("on");
        await expect(previous).toHaveAttribute("aria-disabled", String(at === 1));
        await expect(next).toHaveAttribute("aria-disabled", String(at === count));
      };
      await expect(spots).toHaveCount(count);
      await jumpTo(page, `${row} .reel`, 100);
      await expectAt(1);
      const places = await page.evaluate((row) => {
        const [reel, ...parts] = [
          ".reel",
          ".row-end button:first-child",
          ".row-end button:last-child",
        ].map((part) => document.querySelector(`${row} ${part}`)!.getBoundingClientRect());
        return parts.map((box) => ({
          below: box.top >= reel.bottom,
          big: Math.min(box.width, box.height) >= 44,
          inside: box.left >= 16 && box.right <= innerWidth - 16,
        }));
      }, row);
      expect(places).toEqual(Array(2).fill({ below: true, big: true, inside: true }));
      // The next card is cut off, as a hint.
      const second = (await reel.locator("article").nth(1).boundingBox())!;
      expect(second.x).toBeLessThan(385);
      for (let at = 2; at <= count; at++) {
        await next.tap();
        await expectAt(at);
      }
      // Switched off, and a tap does nothing. Playwright would wait for the button.
      await next.tap({ force: true });
      await expectAt(count);
      await previous.tap();
      await expectAt(count - 1);

      // It follows a finger too.
      await reel.evaluate((reel) => reel.scrollTo({ left: 0, behavior: "instant" }));
      await expectAt(1);
      await reel.evaluate((reel) => reel.scrollIntoView({ block: "center", behavior: "instant" }));
      const box = (await reel.boundingBox())!;
      await swipe(page, 300, Math.max(120, box.y + 80), -230, 0);
      await expectAt(2);
    });
  });
}

test("on a big window the projects keep their buttons at the top, and the packages need none", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".row-end").first()).toBeHidden();
  await expect(page.locator(".row-end").last()).toBeHidden();
  const next = page.getByRole("button", { name: "Next project" });
  await expect(next).toHaveCount(1);
  const [button, reel] = [
    await next.boundingBox(),
    await page.locator("#work .reel").boundingBox(),
  ];
  expect(button!.y + button!.height).toBeLessThanOrEqual(reel!.y);
  await expect(page.getByRole("button", { name: "Next package" })).toHaveCount(0);
});

test("a card comes into view when a link in it gets the focus", async ({ page }) => {
  await page.goto("/");
  await started(page);
  for (const [reel, width] of [
    ["#work .reel", 1440],
    [".trio", 390],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator(reel).focus();
    const links = await page.locator(`${reel} a`).count();
    for (let i = 0; i < links; i++) {
      await page.keyboard.press("Tab");
      const focused = page.locator(`${reel} a`).nth(i);
      await expect(focused).toBeFocused();
      await expect
        .poll(() =>
          focused.evaluate((link) => {
            const { left, right } = link.closest("article")!.getBoundingClientRect();
            return left >= -1 && right <= innerWidth + 1;
          }),
        )
        .toBe(true);
    }
  }
});

test("the page of the server stays small", async ({ request }) => {
  const html = await (await request.get("/")).text();
  expect(html.length).toBeLessThan(220_000);
});

test("a stand-in for Archivo waits for phones without Arial", async ({ page }) => {
  await page.goto("/");
  const families = await page.evaluate(() =>
    getComputedStyle(document.documentElement)
      .getPropertyValue("--text")
      .split(",")
      .map((family) => family.trim().replaceAll('"', "")),
  );
  // The one of Next.js comes first, so a machine with Arial keeps it.
  expect(families.slice(0, 3)).toEqual(["archivo", "archivo Fallback", "Archivo Wait"]);
  // A frame with these faces only, where nothing on the page has asked for one yet.
  const faces = await page.evaluate(async () => {
    const rules = [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .filter((rule) => rule.cssText.startsWith("@font-face"));
    const frame = document.body.appendChild(document.createElement("iframe")).contentDocument!;
    frame.head.appendChild(frame.createElement("style")).textContent = rules
      .filter((rule) => rule.cssText.includes("Archivo Wait"))
      .map((rule) => rule.cssText)
      .join("");
    const label = frame.body.appendChild(frame.createElement("span"));
    label.style.font = '700 16px "Archivo Wait"';
    label.textContent = "a";
    label.getBoundingClientRect();
    await frame.fonts.ready;
    return [...frame.fonts].map(({ weight, status }) => [weight, status]);
  });
  // A label above 400 asks only the face that never loads, so system-ui shows it.
  expect(faces).toEqual([
    ["100 400", "unloaded"],
    ["401 900", "error"],
  ]);
});

test("the project buttons are off at the ends and keep the focus", async ({ page }) => {
  await page.goto("/");
  await started(page);
  const next = page.getByRole("button", { name: "Next project" });
  const previous = page.getByRole("button", { name: "Previous project" });
  await expect(previous).toHaveAttribute("aria-disabled", "true");
  await expect(next).toHaveAttribute("aria-disabled", "false");
  await next.focus();
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(800);
  }
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await expect(next).toBeFocused();
  await expect(previous).toHaveAttribute("aria-disabled", "false");
  await page.keyboard.press("Tab");
  await expect(page.locator("#work .reel")).toBeFocused();
  const offset = await page.locator("#work .reel").evaluate((reel) => {
    const style = getComputedStyle(reel);
    return parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
  });
  expect(offset).toBeLessThanOrEqual(0);
});

test("keepwake links to crates.io", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Open keepwake on crates.io" })).toHaveAttribute(
    "href",
    "https://crates.io/crates/keepwake",
  );
});

for (const path of ["/", "/privacy", "/nothing-here", ...servicePages.map(({ path }) => path)]) {
  test(`links to other sites open in a new tab, and no others, ${path}`, async ({ page }) => {
    // The 404 page answers with an error, which the console shows.
    if (path === "/nothing-here") page.removeAllListeners("console");
    await page.goto(path);
    const links = await page.locator("a[href]").evaluateAll((links) =>
      (links as HTMLAnchorElement[]).map((link) => ({
        to: link.href,
        away: link.protocol.startsWith("http") && link.host !== location.host,
        tab: link.target,
        rel: link.rel,
        says: link.textContent.trim().endsWith("(opens in a new tab)"),
        arrow: link.querySelectorAll("svg.away[aria-hidden=true]").length,
      })),
    );
    expect(links.filter(({ away }) => away).length).toBeGreaterThanOrEqual(6);
    for (const { to, away, tab, rel, says, arrow } of links)
      expect({ to, tab, rel, says, arrow }).toEqual(
        away
          ? { to, tab: "_blank", rel: "noopener noreferrer", says: true, arrow: 1 }
          : { to, tab: "", rel: "", says: false, arrow: 0 },
      );
  });
}

test("a link to another site leaves ours open", async ({ page, context }) => {
  await context.route(/crates\.io/, (route) => route.fulfill({ body: "elsewhere" }));
  await page.goto("/");
  const opened = context.waitForEvent("page");
  const link = page.getByRole("link", { name: "Open keepwake on crates.io (opens in a new tab)" });
  await link.click();
  expect((await opened).url()).toBe("https://crates.io/crates/keepwake");
  await expect(page).toHaveURL("/");
});

test("on a tablet, the last package is at the end although it is not at the left side", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/");
  await jumpTo(page, ".trio", 100);
  const next = page.getByRole("button", { name: "Next package" });
  const spots = page.locator("#products .spots");
  await expect(spots).toHaveText("1 of 3");
  await page.locator(".trio").evaluate((reel) => reel.scrollTo({ left: 9999 }));
  await expect(spots).toHaveText("3 of 3");
  await expect(spots.locator("i").last()).toHaveClass("on");
  await expect(next).toHaveAttribute("aria-disabled", "true");
  const { left, padding } = await page.locator(".trio").evaluate((reel) => ({
    left: reel.lastElementChild!.getBoundingClientRect().left,
    padding: parseFloat(getComputedStyle(reel).scrollPaddingLeft),
  }));
  expect(left).toBeGreaterThan(padding + 50);
  await page.getByRole("button", { name: "Previous package" }).click();
  await expect(spots).not.toHaveText("3 of 3");
  await next.click();
  await expect(spots).toHaveText("3 of 3");
});

test("three packages: a row on a big window, a reel on a small one", async ({ page }) => {
  await page.goto("/");
  const reel = page.locator(".trio");
  const places = () =>
    page.locator("#products article").evaluateAll((cards) =>
      cards.map((card) => {
        const { x, y } = card.getBoundingClientRect();
        return { x: Math.round(x), y: Math.round(y + scrollY) };
      }),
    );
  await expect(page.locator("#products article")).toHaveCount(5);
  for (const width of [941, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    // Until the entrance of the first row is over.
    await jumpTo(page, ".trio", 500);
    await page.waitForTimeout(200);
    const [a, b, c, d, e] = await places();
    expect(b.y).toBe(a.y);
    expect([d.y, e.y]).toEqual([c.y, c.y]);
    expect(c.y).toBeGreaterThan(a.y);
    expect(new Set([c.x, d.x, e.x]).size).toBe(3);
    await expect(reel).not.toHaveAttribute("tabindex");
    await expect(page.getByRole("button", { name: "Next package" })).toBeHidden();
    expect(await outside(page)).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(reel).toHaveAttribute("tabindex", "0");
  await expect(reel).toHaveAccessibleName("Packages, scrolls sideways");
  await jumpTo(page, ".trio", 500);
  await page.waitForTimeout(200);
  const [a, b, c, d] = await places();
  expect(b.x).toBe(a.x);
  expect(b.y).toBeGreaterThan(a.y);
  expect(d.y).toBe(c.y);
  expect(d.x).toBeGreaterThan(c.x);
  await reel.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => reel.evaluate((reel) => reel.scrollLeft)).toBeGreaterThan(200);
});

test("names and descriptions for screen readers", async ({ page }) => {
  await page.goto("/");
  const names = await page
    .locator("main a")
    .evaluateAll((links) => links.map((link) => link.textContent!.replace(/\s+/g, " ").trim()));
  expect(names.filter((name) => name === "Read the code")).toEqual([]);
  await expect(page.getByRole("link", { name: "Read the code of LearnBook" })).toBeVisible();
  const missing = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("[aria-describedby], [aria-controls]")]
        .flatMap((element) => [
          element.getAttribute("aria-describedby"),
          element.getAttribute("aria-controls"),
        ])
        .filter((id) => id && !document.getElementById(id)),
    );
  expect(await missing()).toEqual([]);
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator("#contact-name")).toBeFocused();
  expect(await missing()).toEqual([]);
});

test("the booking page is one click away, in a new tab", async ({ page, context }) => {
  // The test never opens the real page.
  await context.route(/cal\.com/, (route) => route.fulfill({ body: "booking" }));
  await page.goto("/");
  await expect(page.locator("#contact").getByText("Pick a time for a free call")).toBeVisible();
  for (const [section, name] of [
    ["#pricing", "Book the free call (opens in a new tab)"],
    ["#contact", "Pick a time (opens in a new tab)"],
  ]) {
    const link = page.locator(section).getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", "https://cal.com/nixrajput/project-call");
    const opened = context.waitForEvent("page");
    await link.click();
    await (await opened).close();
    await expect(page).toHaveURL("/");
  }
  await page.goto("/privacy");
  await expect(page.getByText("Cal.com handles the booking")).toBeVisible();
});

test("the privacy page has the address once, as a link", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByText("contact@nixlab.co.in")).toHaveCount(1);
  await expect(
    page.locator("section").first().getByRole("link", { name: "contact@nixlab.co.in" }),
  ).toBeVisible();
});

/** What is wrong with the header at a width, and which menu it shows. */
const header = (page: Page) =>
  page.evaluate(() => {
    const parts = [...document.querySelectorAll("header .mark, header a:not(.logo), header button")]
      .filter((part) => part.checkVisibility({ visibilityProperty: true }))
      .filter((part) => !part.closest("[popover]"))
      .map((part) => {
        const box = part.getBoundingClientRect();
        if (part.matches(".mark, .look-button")) return { box, lines: [box] };
        const lines: DOMRect[] = [];
        const words = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
        while (words.nextNode()) {
          if (words.currentNode.parentElement!.closest("[aria-hidden=true]")) continue;
          const range = document.createRange();
          range.selectNodeContents(words.currentNode);
          lines.push(...range.getClientRects());
        }
        return { box, lines };
      });
    const gaps = parts.slice(1).map((part, i) => part.lines[0].left - parts[i].lines[0].right);
    return {
      desktop: document.querySelector("header nav")!.checkVisibility(),
      narrow: Math.min(...gaps) < 16,
      wraps: parts.some((part) => part.lines.length > 1),
      cutOff: parts.some((part) => part.box.right > innerWidth - 16),
      overflows: document.documentElement.scrollWidth > innerWidth,
    };
  });

for (const [size, place] of [16, 20, 24, 32].flatMap((size) => [
  [size, "the top"] as const,
  [size, "a section"] as const,
])) {
  test(`header at every width, at ${place}, with a text size of ${size} px`, async ({ page }) => {
    test.slow();
    const client = await page.context().newCDPSession(page);
    await client.send("Page.setFontSizes", { fontSizes: { standard: size } });
    await open(page, 320, 900);
    const from = 58.8125 * size;
    // The button of the bar comes and goes with the width. Only the places where things rest count here.
    await page.addStyleTag({ content: "header * { transition: none !important }" });
    const steps = Array.from({ length: 56 }, (_, i) => 900 + i * 30);
    const seen: Record<string, unknown> = {};
    const expected: Record<string, unknown> = {};
    for (const width of [320, 335, 351, 360, 390, from - 1, from, 1279, 1280, 2560, ...steps]) {
      await page.setViewportSize({ width: Math.ceil(width), height: 900 });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 50)));
      // In a section, the bar has its button too.
      if (place === "a section") {
        await jumpTo(page, "#services");
        const button = page.locator("header .offer");
        if (width >= from) await expect(button).toBeVisible();
      }
      seen[Math.ceil(width)] = await header(page);
      expected[Math.ceil(width)] = {
        desktop: Math.ceil(width) >= from,
        narrow: false,
        wraps: false,
        cutOff: false,
        overflows: false,
      };
    }
    expect(seen).toEqual(expected);
  });
}
