import { globSync, readFileSync } from "node:fs";
import { expect, test as base, type Page } from "@playwright/test";
import { jumpTo, lens, outside, started, swipe, test } from "./helpers";
import { servicePages } from "../lib/service-pages";
import { mailbox, needs, privacy, projects, services, stage as stageText } from "../lib/content";

const copies = [
  "/index.md",
  "/privacy.md",
  "/llms.txt",
  "/sitemap.xml",
  ...servicePages.map(({ path }) => `${path}.md`),
];

const reelLeft = (page: Page) => page.locator("#work .reel").evaluate((reel) => reel.scrollLeft);

for (const width of [320, 360, 390, 768, 941, 1240, 1440, 1920]) {
  test(`fits a window of ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    // The width of the headline changes while it comes in.
    await page.waitForTimeout(1000);
    expect(await outside(page)).toEqual([]);
    const hero = await page.evaluate(() => {
      const drawing = document.querySelector(".view")!.getBoundingClientRect();
      const letters = [...document.querySelectorAll("h1 > span")].flatMap((line) => {
        const range = document.createRange();
        range.selectNodeContents(line);
        return [...range.getClientRects()];
      });
      const line = document.querySelector(".cap")!.getBoundingClientRect();
      return {
        overlap: letters.some((box) => box.right > drawing.left && box.bottom > drawing.top),
        lineInside: line.left >= 0 && line.right <= innerWidth,
      };
    });
    expect(hero).toEqual({ overlap: false, lineInside: true });
    const nav = page.locator(".nav");
    if (await nav.isVisible()) {
      const tops = await nav
        .locator("a")
        .evaluateAll((links) => links.map((a) => a.getBoundingClientRect().top));
      expect(new Set(tops).size).toBe(1);
      expect(await nav.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
    }
  });
}

for (const [name, width, height] of [
  ["small phone", 360, 640],
  ["phone", 390, 844],
  ["large phone", 430, 932],
  ["phone on its side", 844, 390],
  ["tablet", 820, 1180],
] as const) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

    test("fits, with targets and fields of a good size", async ({ page }) => {
      await page.goto("/");
      await page.waitForTimeout(1000);
      expect(await outside(page)).toEqual([]);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("a, button, input, textarea")]
          .filter((element) => {
            const box = element.getBoundingClientRect();
            const hidden = !element.checkVisibility({ visibilityProperty: true });
            if (hidden || element.closest("[aria-hidden=true]") || box.right < 0) return false;
            const target = Math.min(box.width, box.height) < 44;
            const zooms =
              element.matches("input:not([type=radio]), textarea") &&
              parseFloat(getComputedStyle(element).fontSize) < 16;
            return target || zooms;
          })
          .map((element) => `${element.outerHTML.slice(0, 60)} ${element.clientHeight}`),
      );
      expect(small).toEqual([]);
    });

    test("shows the whole drawing with its line", async ({ page }) => {
      await page.goto("/");
      const fits = await page.evaluate(() => {
        const drawing = document.querySelector(".view")!.getBoundingClientRect();
        const line = document.querySelector(".cap")!.getBoundingClientRect();
        const header = getComputedStyle(document.querySelector("header")!);
        const covered = header.position === "fixed" ? 76 : 0;
        const top = drawing.top + drawing.height * 0.015;
        return {
          height: line.bottom - top <= innerHeight - covered,
          width: Math.min(line.left, drawing.left) >= 0 && line.right <= innerWidth,
        };
      });
      expect(fits).toEqual({ height: true, width: true });
    });

    test("a swipe over the stage and over the projects scrolls the page", async ({ page }) => {
      await page.goto("/");
      await started(page);
      for (const selector of [".stage", "#work .reel", ".trio"]) {
        await page.locator(selector).evaluate((element) => {
          element.scrollIntoView({ block: "center", behavior: "instant" });
        });
        const before = await page.evaluate(() => scrollY);
        const box = (await page.locator(selector).boundingBox())!;
        await swipe(page, box.x + box.width / 2, box.y + box.height / 2, 0, -150);
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 80);
      }
    });
  });
}

test("privacy page", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.locator("#contact").getByRole("link", { name: "privacy page" })).toBeVisible();
  await page.locator("footer").getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL("/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  for (const { title } of privacy.parts)
    await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
  for (const width of [320, 390, 844, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await outside(page)).toEqual([]);
  }
  await page.locator(".nav").getByRole("link", { name: "Services" }).click();
  await expect(page).toHaveURL("/#services");
  await expect(page.locator("#services")).toBeInViewport();
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});

test.describe("logo", () => {
  const wordInsideDisc = (page: Page) =>
    page.locator("a.logo .mark").evaluate((mark) => {
      const disc = mark.querySelector(":scope > circle")!.getBoundingClientRect();
      return mark.querySelector("path")!.getBoundingClientRect().right < disc.right;
    });

  test("covers the end of the word on hover and on keyboard focus", async ({ page }) => {
    await page.goto("/");
    expect(await wordInsideDisc(page)).toBe(false);
    await page.locator("a.logo").hover();
    await expect.poll(() => wordInsideDisc(page)).toBe(true);
    await page.mouse.move(600, 600);
    await expect.poll(() => wordInsideDisc(page)).toBe(false);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.locator("a.logo")).toBeFocused();
    await expect.poll(() => wordInsideDisc(page)).toBe(true);
  });

  test("stays in place with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.locator("a.logo").hover();
    await page.waitForTimeout(200);
    expect(await wordInsideDisc(page)).toBe(false);
  });
});

for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [844, 390],
]) {
  test(`the disc grows until it fills a screen of ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await started(page);
    const radii: number[] = [];
    for (const part of [0, 0.35, 0.6, 0.95]) {
      radii.push(
        await page.evaluate(async (part) => {
          const section = document.querySelector(".pour")!;
          const box = section.getBoundingClientRect();
          const top = scrollY + box.top + (box.height - innerHeight) * part;
          scrollTo({ top, behavior: "instant" });
          for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
          const shape = getComputedStyle(section.querySelector(".in")!).clipPath;
          return parseFloat(shape.match(/circle\(([\d.]+)px/)?.[1] ?? "0");
        }, part),
      );
    }
    expect(radii[0]).toBeGreaterThan(0);
    for (const i of [1, 2, 3]) expect(radii[i]).toBeGreaterThan(radii[i - 1]);
    expect(radii[3]).toBeGreaterThanOrEqual(Math.hypot(width, height) / 2);
  });
}

test("service picker opens one service and hides the others", async ({ page }) => {
  await page.goto("/");
  await started(page);
  const button = (name: string) => page.getByRole("button", { name });
  await expect(button("Mobile apps")).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(services[2].text)).toBeHidden();
  await button("Backend and APIs").click();
  await expect(button("Backend and APIs")).toHaveAttribute("aria-expanded", "true");
  await expect(button("Mobile apps")).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByText(services[2].text)).toBeVisible();
  await expect(page.getByText(services[0].text)).toBeHidden();
  const panel = await button("Backend and APIs").getAttribute("aria-controls");
  await expect(page.locator(`#${panel}`)).toContainText(services[2].result);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Backend and APIs in detail" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button("A dedicated team")).toBeFocused();
});

test("projects move with the buttons and the arrow keys", async ({ page }) => {
  await page.goto("/");
  await started(page);
  await page.getByRole("button", { name: "Next project" }).click();
  await expect.poll(() => reelLeft(page)).toBeGreaterThan(700);
  await page.getByRole("button", { name: "Previous project" }).click();
  await expect.poll(() => reelLeft(page)).toBeLessThan(5);
  await page.locator("#work .reel").focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => reelLeft(page)).toBeGreaterThan(700);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => reelLeft(page)).toBeLessThan(5);
});

test("fast clicks count each", async ({ page }) => {
  await page.goto("/");
  await started(page);
  // Firefox moves only what is on the screen.
  await jumpTo(page, "#work .reel", 300);
  /** Three clicks, 60 ms apart. Returns the card at the left side when the row rests. */
  const clicks = async (name: string) => {
    await page.getByRole("button", { name }).evaluate(async (button: HTMLElement) => {
      for (let i = 0; i < 3; i++) {
        button.click();
        await new Promise((done) => setTimeout(done, 60));
      }
    });
  };
  const card = () =>
    page.locator("#work .reel").evaluate((reel) => {
      const [first, second] = reel.children as HTMLCollectionOf<HTMLElement>;
      return reel.scrollLeft / (second.offsetLeft - first.offsetLeft);
    });
  await clicks("Next project");
  await expect.poll(card).toBeCloseTo(3, 1);
  await page.waitForTimeout(400);
  expect(await card()).toBeCloseTo(3, 1);
  await clicks("Previous project");
  await expect.poll(card).toBeCloseTo(0, 1);
  // After a move by hand, a click counts from there.
  await page.locator("#work .reel").evaluate((reel) => {
    const [first, second] = reel.children as HTMLCollectionOf<HTMLElement>;
    reel.scrollTo({ left: 2 * (second.offsetLeft - first.offsetLeft), behavior: "instant" });
  });
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Next project" }).click();
  await expect.poll(card).toBeCloseTo(3, 1);
});

test.describe("contact form", () => {
  const send = (page: Page) => page.getByRole("button", { name: "Send message" }).click();

  test("shows each error, moves the focus and keeps the text", async ({ page }) => {
    await page.goto("/");
    await started(page);
    await page.getByRole("radio", { name: "A team" }).check();
    await page.getByLabel("Email").fill("visitor");
    await send(page);
    await expect(page.getByLabel("Your name")).toBeFocused();
    await expect(page.getByLabel("Your name")).toHaveAccessibleDescription(/Enter your name/);
    await expect(page.getByLabel("Email")).toHaveAccessibleDescription(/like name@example.com/);
    await expect(page.getByText("Check these fields:")).toBeVisible();
    await expect(page).toHaveTitle(/^Error: /);
    await expect(page.getByLabel("Email")).toHaveValue("visitor");
    await expect(page.getByRole("radio", { name: "A team" })).toBeChecked();
    await page.getByLabel("Your name").fill("Visitor");
    await page.getByLabel("About the project").fill("An app");
    await send(page);
    await expect(page.getByLabel("Email")).toBeFocused();
    await expect(page.getByText("Check these fields:")).toBeHidden();
  });

  // The server of the tests refuses every mail, see e2e/no-mail.mjs.
  test("a double click sends one message", async ({ page }) => {
    await page.goto("/");
    await started(page);
    let posts = 0;
    await page.route("/", async (route) => {
      if (route.request().method() === "POST") {
        posts++;
        await new Promise((done) => setTimeout(done, 700));
      }
      await route.continue();
    });
    await page.getByLabel("Your name").fill("Visitor");
    await page.getByLabel("Email").fill("visitor@example.test");
    await page.getByLabel("About the project").fill("An app");
    await page.getByRole("button", { name: "Send message" }).dblclick();
    await expect(page.locator("#contact [role=alert]")).toBeVisible();
    await page.waitForTimeout(1000);
    expect(posts).toBe(1);
  });

  // The filled trap makes the server stop before it sends a mail.
  test("reports success, then offers the form again", async ({ page }) => {
    await page.goto("/");
    await started(page);
    await page.locator("#contact-trap").evaluate((input: HTMLInputElement) => (input.value = "x"));
    await send(page);
    await expect(page.getByRole("heading", { name: "Message sent" })).toBeVisible();
    await expect(page.locator("#contact .card")).toBeFocused();
    await page.getByRole("link", { name: "Back to the form" }).click();
    await expect(page.getByLabel("Your name")).toBeFocused();
    await expect(page.getByLabel("Your name")).toHaveValue("");
  });
});

// Not `test`: the lost request is an error in the console, as it should be.
base("contact form keeps the text when the connection is lost", async ({ page }) => {
  await page.goto("/");
  await started(page);
  await page.route("/", (route) =>
    route.request().method() === "POST" ? route.abort() : route.fallback(),
  );
  const lost = page.waitForEvent("requestfailed");
  await page.getByLabel("Your name").fill("Visitor");
  await page.getByLabel("Email").fill("visitor@example.test");
  await page.getByLabel("About the project").fill("An app");
  await page.getByRole("button", { name: "Send message" }).click();
  expect((await lost).method()).toBe("POST");
  const alert = page.locator("#contact [role=alert]");
  await expect(alert).toBeFocused();
  await expect(alert).toContainText("contact@nixlab.co.in");
  await expect(page.getByLabel("About the project")).toHaveValue("An app");
});

test("reduced motion: nothing moves by itself", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(await lens(page)).toEqual([50, 50, 49]);
  const pour = await page.locator(".pour").boundingBox();
  expect(pour!.height).toBeLessThan(page.viewportSize()!.height);
  await page.waitForTimeout(6000);
  expect(await lens(page)).toEqual([50, 50, 49]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the promise is readable", async ({ page }) => {
    await page.goto("/");
    const colors = await page.locator(".pour .in").evaluate((layer) => {
      const ground = getComputedStyle(layer, "::before");
      return {
        ground: ground.backgroundColor !== getComputedStyle(document.body).backgroundColor,
        // Below the text of this layer, and not below the page.
        inside: getComputedStyle(layer).isolation === "isolate",
        placed: getComputedStyle(layer).position !== "static",
      };
    });
    expect(colors).toEqual({ ground: true, inside: true, placed: true });
  });

  test("the page reads completely", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const name of [
      "What we can do for you",
      "Projects you can open and check",
      "Products we make and maintain",
      "How a project runs",
      "How pricing works",
      "The first call",
      "A small lab for serious software",
      "Tell us what you want to build",
      ...projects.map((project) => project.name),
    ])
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    for (const { text, result } of services) {
      await expect(page.getByText(text)).toBeVisible();
      await expect(page.getByText(result)).toBeVisible();
    }
    await expect(page.locator(".cap .on")).toHaveText(stageText.captions[3]);
  });

  test("a failed mail is visible and keeps the text", async ({ page }) => {
    await page.goto("/");
    await page.locator("#contact-name").fill("Visitor");
    await page.locator("#contact-email").fill("visitor@example.test");
    await page.locator("#contact-message").fill("An app");
    await page.getByRole("button", { name: "Send message" }).click();
    const alert = page.locator("#contact [role=alert]");
    await expect(alert).toBeInViewport();
    await expect(alert).toContainText("contact@nixlab.co.in");
    await expect(page.locator("#contact-name")).toHaveValue("Visitor");
    await expect(page.locator("#contact-email")).toHaveValue("visitor@example.test");
    await expect(page.locator("#contact-message")).toHaveValue("An app");
  });

  test("the form shows its errors and keeps the text", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("radio", { name: needs[2] }).check();
    await page.locator("#contact-name").fill("Visitor");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.locator("#contact-email-error")).toContainText("like name@example.com");
    await expect(page.locator("#contact-name")).toHaveValue("Visitor");
    await expect(page.getByRole("radio", { name: needs[2] })).toBeChecked();
    await expect(page.locator("#contact-email")).toBeInViewport();
  });
});

// On Vercel, the scripts of both services and their data are below /_vercel, or below a path of the own origin that the
// build makes up. Neither service is in this build, so the test plays their part.
base(
  "the CSP lets a measuring script of the own origin work, and none of another",
  async ({ page }) => {
    const sent: string[] = [];
    await page.route("**/_vercel/speed-insights/script.js", (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: "navigator.sendBeacon('/_vercel/speed-insights/vitals', '{}'); window.measured = true;",
      }),
    );
    await page.route("**/_vercel/speed-insights/vitals", (route) => {
      sent[sent.length] = route.request().url();
      return route.fulfill({ status: 200 });
    });
    await page.goto("/");
    const load = (src: string) =>
      page.evaluate(
        (src) =>
          new Promise((done) => {
            const script = document.createElement("script");
            script.onload = () => done("loaded");
            script.onerror = () => done("refused");
            script.src = src;
            document.head.append(script);
          }),
        src,
      );
    expect(await load("/_vercel/speed-insights/script.js")).toBe("loaded");
    expect(await page.evaluate(() => (window as unknown as { measured: boolean }).measured)).toBe(
      true,
    );
    await expect.poll(() => sent.length).toBe(1);
    expect(await load("https://va.vercel-scripts.com/v1/speed-insights/script.js")).toBe("refused");
  },
);

test("the mailbox behind the form is in no page and in no file for the browser", async ({
  request,
}) => {
  const pages = await Promise.all(
    ["/", "/privacy", "/nothing-here", ...copies, ...servicePages.map(({ path }) => path)].map(
      async (path) => (await request.get(path)).text(),
    ),
  );
  expect(pages[0]).toContain('"email":"contact@nixlab.co.in"');
  const files = globSync("{.next/static,public}/**/*.{js,css,json,html,txt,map}").map((file) =>
    readFileSync(file, "utf8"),
  );
  expect(files.length).toBeGreaterThan(3);
  for (const text of [...pages, ...files]) expect(text.includes(mailbox)).toBe(false);
});

test("headers and files for search engines", async ({ request, page }) => {
  const home = await request.get("/");
  const headers = home.headers();
  expect(headers["content-security-policy"]).toBe(
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  );
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBeTruthy();
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["x-powered-by"]).toBeUndefined();

  expect(await (await request.get("/robots.txt")).text()).toContain("Allow: /");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("https://nixlab.co.in");
  expect((await request.get("/nothing-here")).status()).toBe(404);

  await page.goto("/");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://nixlab.co.in");
  const image = await page.locator("meta[property='og:image']").getAttribute("content");
  expect((await request.get(new URL(image!).pathname)).headers()["content-type"]).toBe("image/png");
});
