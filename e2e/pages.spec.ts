import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { questions, site } from "../lib/content";
import { servicePages } from "../lib/service-pages";
import { outside, overlaps, test } from "./helpers";

const servicePaths = servicePages.map(({ path }) => path);
const paths = ["/", ...servicePaths, "/privacy"];
const copyOf = (path: string) => (path === "/" ? "/index.md" : `${path}.md`);

const open = async (page: Page, path: string) => {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
};

test("every page has its own title, description, address, share image and one headline", async ({
  page,
  request,
}) => {
  const seen = [];
  for (const path of paths) {
    const response = await page.goto(path);
    expect(response!.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    const meta = (name: string) => page.locator(name).getAttribute("content");
    const image = new URL((await meta("meta[property='og:image']"))!);
    const title = await page.title();
    expect(title.length).toBeLessThanOrEqual(60);
    const description = (await meta("meta[name=description]"))!;
    expect(description.length).toBeLessThanOrEqual(155);
    const address = path === "/" ? site.url : `${site.url}${path}`;
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", address);
    expect(await meta("meta[property='og:url']")).toBe(address);
    expect(await meta("meta[property='og:title']")).toBe(title);
    expect(await meta("meta[name='twitter:card']")).toBe("summary_large_image");
    expect(await meta("meta[name='twitter:image']")).toBe(image.href);
    const picture = await request.get(image.pathname);
    expect(picture.headers()["content-type"]).toBe("image/png");
    const bytes = await picture.body();
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
    seen.push({
      title,
      description,
      image: image.pathname,
      h1: await page.locator("h1").innerText(),
    });
  }
  for (const key of ["title", "description", "image", "h1"] as const)
    expect(new Set(seen.map((item) => item[key])).size, key).toBe(paths.length);
});

for (const width of [360, 390, 820, 1280, 1440, 1920]) {
  test(`the service pages fit a window of ${width} px, and nothing covers another`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height: 900 });
    for (const path of servicePaths) {
      await open(page, path);
      await page.waitForTimeout(1000);
      expect(await outside(page), path).toEqual([]);
      await page
        .locator("details")
        .evaluateAll((all) => all.forEach((part) => part.setAttribute("open", "")));
      expect(await outside(page), path).toEqual([]);
      expect(await overlaps(page), path).toEqual([]);
      if (width > 820) continue;
      const small = await page.locator("a, summary, button").evaluateAll((targets) =>
        targets
          .filter((target) => {
            const box = target.getBoundingClientRect();
            const hidden = !target.checkVisibility({ visibilityProperty: true });
            if (hidden || target.closest("[aria-hidden=true]") || box.right < 0) return false;
            return Math.min(box.width, box.height) < 44;
          })
          .map((target) => target.outerHTML.slice(0, 80)),
      );
      expect(small, path).toEqual([]);
    }
  });
}

for (const [width, size] of [
  [360, 16],
  [360, 24],
  [1280, 20],
  [1920, 20],
  [1920, 24],
]) {
  test(`no headline breaks inside a word, ${width} px with a text size of ${size} px`, async ({
    page,
  }) => {
    const client = await page.context().newCDPSession(page);
    await client.send("Page.setFontSizes", { fontSizes: { standard: size } });
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      await open(page, path);
      const broken = await page.locator("main :is(h1, h2, h3)").evaluateAll((headings) =>
        headings.flatMap((heading) => {
          const texts = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
          const found: string[] = [];
          while (texts.nextNode()) {
            const text = texts.currentNode as Text;
            for (const { 0: word, index } of text.data.matchAll(/[\p{L}\p{N}]+/gu)) {
              const range = document.createRange();
              range.setStart(text, index);
              range.setEnd(text, index + word.length);
              const lines = new Set([...range.getClientRects()].map(({ top }) => Math.round(top)));
              if (lines.size > 1) found.push(word);
            }
          }
          return found;
        }),
      );
      expect(broken, path).toEqual([]);
    }
  });
}

test("a text size of 32 px keeps the service pages in order", async ({ page }) => {
  const client = await page.context().newCDPSession(page);
  await client.send("Page.setFontSizes", { fontSizes: { standard: 32 } });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of servicePaths) {
    await open(page, path);
    await page.waitForTimeout(1000);
    expect(await outside(page), path).toEqual([]);
    expect(await overlaps(page), path).toEqual([]);
  }
});

test("a service page marks Services, and offers a project once on a screen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of servicePaths) {
    await open(page, path);
    await expect(page.locator(".nav [aria-current]")).toHaveText("Services");
    await expect(page.locator("header .offer")).toBeHidden();
    await page.locator(".band").nth(1).scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollTo({ top: innerHeight * 2, behavior: "instant" }));
    await expect(page.locator("header .offer")).toBeVisible();
    await expect(page.locator(".nav [aria-current]")).toHaveText("Services");
  }
  await page.locator(".nav").getByRole("link", { name: "Pricing" }).click();
  await expect(page).toHaveURL("/#pricing");
  await expect(page.locator("#pricing")).toBeInViewport();
});

test("the home page, the footer and the other pages lead to every service", async ({ page }) => {
  await page.goto("/");
  for (const place of ["#services", "footer"])
    expect(
      await page
        .locator(`${place} a[href^='/services/']`)
        .evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
    ).toEqual(servicePaths);
  await page.getByRole("link", { name: "Mobile apps in detail" }).click();
  await expect(page).toHaveURL(servicePaths[0]);
  const others = page.getByRole("navigation", { name: "Our other services" }).getByRole("link");
  await expect(others).toHaveCount(servicePages.length - 1);
  await others.first().click();
  await expect(page).toHaveURL(servicePaths[1]);
});

test("the data for search engines says what the page says", async ({ page }) => {
  const data = async () => {
    const scripts = page.locator("script[type='application/ld+json']");
    await expect(scripts).toHaveCount(1);
    const { "@context": context, "@graph": graph } = JSON.parse((await scripts.textContent())!);
    expect(context).toBe("https://schema.org");
    return graph;
  };
  await page.goto("/");
  const [organization, website, ...more] = await data();
  expect(more).toEqual([]);
  expect(organization).toEqual({
    "@type": "Organization",
    "@id": "https://nixlab.co.in/#organization",
    name: "NixLab Technologies",
    url: "https://nixlab.co.in",
    logo: "https://nixlab.co.in/apple-icon.png",
    description: site.description,
    email: "contact@nixlab.co.in",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Pune",
      addressRegion: "Maharashtra",
      addressCountry: "IN",
    },
    sameAs: site.social.map(({ url }) => url),
  });
  expect(website).toMatchObject({
    "@type": "WebSite",
    name: "NixLab Technologies",
    alternateName: "NixLab",
    url: "https://nixlab.co.in",
  });
  const logo = await page.request.get("/apple-icon.png");
  expect((await logo.body()).readUInt32BE(16)).toBeGreaterThanOrEqual(112);

  for (const { path, name, description } of servicePages) {
    await page.goto(path);
    const [service, breadcrumbs, ...rest] = await data();
    expect(rest).toEqual([]);
    expect(service).toEqual({
      "@type": "Service",
      name,
      description,
      url: `https://nixlab.co.in${path}`,
      provider: {
        "@type": "Organization",
        "@id": organization["@id"],
        name: "NixLab Technologies",
        url: "https://nixlab.co.in",
      },
    });
    const trail = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail.getByRole("listitem")).toHaveText(["Home", "Services", name]);
    await expect(trail.locator("[aria-current=page]")).toHaveText(name);
    expect(breadcrumbs).toEqual({
      "@type": "BreadcrumbList",
      itemListElement: [
        ["Home", "https://nixlab.co.in/"],
        ["Services", "https://nixlab.co.in/#services"],
        [name, `https://nixlab.co.in${path}`],
      ].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
    });
  }
  await page.goto("/privacy");
  await expect(page.locator("script[type='application/ld+json']")).toHaveCount(0);
});

test("the browser icons are served, with the wide N of the disc", async ({ page, request }) => {
  await page.goto("/");
  for (const [path, type] of [
    ["/favicon.ico", "image/x-icon"],
    ["/icon.svg", "image/svg+xml"],
    ["/apple-icon.png", "image/png"],
  ]) {
    await expect(page.locator(`head link[href^='${path}']`)).toHaveCount(1);
    const icon = await request.get(path);
    expect([icon.status(), icon.headers()["content-type"]], path).toEqual([200, type]);
  }
  const cut = page.locator("#contact mask path");
  const letter = await cut.getAttribute("d");
  expect(await (await request.get("/icon.svg")).text()).toContain(`d="${letter}"`);
  // A narrow N looks stretched in the round. The disc is 72 wide.
  const width = await cut.evaluate((path: SVGPathElement) => path.getBBox().width);
  expect(width).toBeGreaterThanOrEqual(0.7 * 72);
});

test("addresses of the old site lead to their new place, and dead ones stay dead", async ({
  request,
}) => {
  for (const [from, to] of [
    ["/projects", "/#work"],
    ["/about", "/#about"],
    ["/services", "/#services"],
    ["/contact", "/#contact"],
    ["/privacy-policy", "/privacy"],
  ]) {
    const old = await request.get(from, { maxRedirects: 0 });
    expect([from, old.status(), old.headers().location]).toEqual([from, 308, to]);
  }
  for (const path of [
    "/login",
    "/register",
    "/profile",
    "/terms-of-service",
    "/services/nothing",
    "/services/nothing.md",
    "/services/index.md",
    "/services/privacy.md",
    "/services/%E0%A4%A",
    "/services/%E0%A4%A.md",
    "/nothing.md",
  ])
    expect([path, (await request.get(path)).status()]).toEqual([path, 404]);
});

test("the sitemap lists every page with its date, and robots.txt is open", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const entries = [...sitemap.matchAll(/<loc>(.+?)<\/loc>\s*<lastmod>(.+?)<\/lastmod>/g)];
  expect(entries.map(([, address]) => address)).toEqual(
    paths.map((path) => (path === "/" ? site.url : `${site.url}${path}`)),
  );
  for (const [, , date] of entries) {
    expect(date).toMatch(/^\d{4}-\d\d-\d\d$/);
    // A day ahead of UTC is today in India.
    expect(Date.parse(date)).toBeLessThanOrEqual(Date.now() + 86_400_000);
  }
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/User-Agent: \*\s+Allow: \//i);
  expect(robots).not.toMatch(/Disallow/i);
  expect(robots).toContain("Sitemap: https://nixlab.co.in/sitemap.xml");
});

test("every page has a Markdown copy with the same facts, out of the search results", async ({
  page,
  request,
}) => {
  const plain = (text: string) =>
    text
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\s+/g, " ")
      .replaceAll("**", "");
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator("link[rel=alternate][type='text/markdown']")).toHaveAttribute(
      "href",
      new RegExp(`${copyOf(path)}$`),
    );
    const response = await request.get(copyOf(path));
    expect(response.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
    expect(response.headers()["x-robots-tag"]).toBe("noindex");
    const copy = plain(await response.text());
    const facts = await page
      .locator("main :is(h1, h2, h3, p, dt, dd, .marks li, .facts li b, .bars a, .bars b)")
      .evaluateAll((parts) =>
        parts
          .filter(
            (part) => !part.closest("nav, .stage, .pour, form, [aria-hidden=true], .count > *"),
          )
          .map((part) => {
            const own = part.cloneNode(true) as Element;
            for (const extra of own.querySelectorAll("svg, .sr-only, .count > :last-child"))
              extra.remove();
            return own.textContent.replace(/\s+/g, " ").trim();
          }),
      );
    expect(facts.length).toBeGreaterThan(5);
    // The home page says these three things twice. The copy has the numbers with their source, and the link, once.
    const twice =
      /^(Downloads of our packages|(Downloads|[\d,]+) in the last 30 days, read from .+|Pick a time for a free call, or write to us\.)$/;
    const onlyOnPage = facts.filter((fact) => !copy.includes(fact) && !twice.test(fact));
    expect(onlyOnPage, path).toEqual([]);
  }
});

test("llms.txt names every page, and is out of the search results", async ({ request }) => {
  const response = await request.get("/llms.txt");
  expect(response.headers()["content-type"]).toBe("text/plain; charset=utf-8");
  expect(response.headers()["x-robots-tag"]).toBe("noindex");
  const text = await response.text();
  expect(text).toContain("# NixLab Technologies");
  for (const path of paths) expect(text).toContain(`(${site.url}${copyOf(path)})`);
  for (const [, address] of text.matchAll(/\((https:\/\/nixlab\.co\.in[^)]+)\)/g))
    expect((await request.get(new URL(address).pathname)).status()).toBe(200);
});

test("every text is in the HTML of the server, also the closed answers", async ({ request }) => {
  const read = async (path: string) =>
    (await (await request.get(path)).text())
      .replace(/<script[^]*?<\/script>/g, "")
      .replace(/<!-- -->/g, "")
      .replaceAll("&#x27;", "'")
      .replaceAll("&quot;", '"');
  const home = await read("/");
  for (const { question, answer } of questions)
    for (const text of [question, answer]) expect(home).toContain(text);
  for (const page of servicePages) {
    const html = await read(page.path);
    const { builds, refuses, gets, runs, proof, price, ask } = page;
    for (const text of [
      page.heading,
      page.intro,
      ...[builds, refuses, gets, runs, proof, price, page.questions, ask].map(({ title }) => title),
      ...[...builds.items, ...runs.steps, ...proof.items].flatMap(({ name, text }) => [name, text]),
      ...page.questions.items.flatMap(({ question, answer }) => [question, answer]),
      ...[...refuses.items, ...gets.items, ...price.paragraphs, builds.text, proof.text, ask.text],
    ])
      expect(html, page.path).toContain(text);
  }
});

test("a question opens with the keyboard", async ({ page }) => {
  for (const path of ["/", servicePaths[0]]) {
    await page.goto(path);
    const first = page.locator(".asked details").first();
    const answer = first.locator("p");
    await expect(answer).toBeHidden();
    await first.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(answer).toBeVisible();
    await page.keyboard.press("Space");
    await expect(answer).toBeHidden();
    await page.keyboard.press("Tab");
    await expect(page.locator(".asked summary").nth(1)).toBeFocused();
  }
});

test("the questions stand between About and Contact, and are not in the bar", async ({ page }) => {
  await page.goto("/");
  const order = await page.locator("main > section h2").allTextContents();
  const at = order.indexOf("Questions clients ask");
  expect([order[at - 1], order[at + 1]]).toEqual([
    "A small lab for serious software",
    "Tell us what you want to build",
  ]);
  await expect(page.locator(".nav > a", { hasText: "Questions" })).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("a question opens with a click", async ({ page }) => {
    for (const path of ["/", servicePaths[2]]) {
      await page.goto(path);
      const first = page.locator(".asked details").first();
      await first.locator("summary").click();
      await expect(first.locator("p")).toBeVisible();
    }
  });
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`the text of the service pages has a contrast of 4.5, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const path of servicePaths) {
      await open(page, path);
      const weak = await page.evaluate(() => {
        const canvas = document.createElement("canvas").getContext("2d")!;
        const light = (color: string) => {
          canvas.fillStyle = color;
          canvas.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((value) => {
            const c = value / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const parts = "h1, h2, h3, p, li, a, summary, .trail span, .facts b";
        return [...document.querySelectorAll(`main :is(${parts})`)]
          .filter((part) => !part.closest("svg") && part.textContent!.trim())
          .filter((part) => {
            let around: Element = part;
            while (getComputedStyle(around).backgroundColor === "rgba(0, 0, 0, 0)")
              around = around.parentElement ?? document.body;
            const [a, b] = [
              light(getComputedStyle(part).color),
              light(getComputedStyle(around).backgroundColor),
            ];
            return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 4.5;
          })
          .map((part) => part.textContent!.slice(0, 40));
      });
      expect(weak, path).toEqual([]);
    }
  });
}

test("on the service pages nothing moves with the animations off, and drawings rest off screen", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of servicePaths) {
    await open(page, path);
    expect(await page.evaluate(() => document.getAnimations().length), path).toBe(0);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, servicePaths[2]);
  const runs = () =>
    page
      .locator(".picture")
      .evaluate((drawing) =>
        drawing.getAnimations({ subtree: true }).some(({ playState }) => playState === "running"),
      );
  await expect.poll(runs).toBe(true);
  await page.locator("footer").scrollIntoViewIfNeeded();
  await expect.poll(runs).toBe(false);
});

test("the drawing of a browser window keeps its tiles inside", async ({ page }) => {
  await open(page, "/services/web-apps");
  const [window, tiles] = await page.evaluate(() =>
    ["rect[fill='var(--n1)']", "g[fill='var(--n4)']"].map((part) => {
      const { y, height } = document
        .querySelector<SVGGraphicsElement>(`.service-hero .picture ${part}`)!
        .getBBox();
      return y + height;
    }),
  );
  expect(tiles).toBeLessThanOrEqual(window);
});

test("the bar starts and ends where the content of the page does", async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 });
  for (const path of ["/privacy", ...servicePaths]) {
    await open(page, path);
    const [logo, content] = await page.evaluate(() =>
      [".top-bar", "main.wrap, main .wrap"].map((part) => {
        const { left, right } = document.querySelector(part)!.getBoundingClientRect();
        return { left, right };
      }),
    );
    expect(logo, path).toEqual(content);
  }
});

for (const [name, width, height, insets] of [
  ["on its side", 844, 390, { left: 50, right: 50, bottom: 20 }],
  ["upright", 390, 844, { top: 47, bottom: 34 }],
] as const) {
  test(`on a phone ${name}, colours reach the edges and nothing else does`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    const client = await page.context().newCDPSession(page);
    await client.send("Emulation.setSafeAreaInsetsOverride", { insets });
    const least = "left" in insets ? insets.left : 20;
    for (const path of ["/", "/privacy", ...servicePaths]) {
      await open(page, path);
      await expect(page.locator("meta[name=viewport]")).toHaveAttribute(
        "content",
        /viewport-fit=cover/,
      );
      const wrong = await page.evaluate((least) => {
        const parts = document.querySelectorAll(
          ".top-bar, main .wrap, main.wrap, footer .wrap, .hero h1, .hero .btn, .reel article:first-child, .menu-end",
        );
        return [...parts]
          .filter((element) => {
            const { left, right, width } = element.getBoundingClientRect();
            return (
              width &&
              (left < least - 0.5 ||
                (right > innerWidth - least + 0.5 && !element.closest(".reel")))
            );
          })
          .map((element) => element.outerHTML.slice(0, 80));
      }, least);
      expect(wrong, path).toEqual([]);
      const full = await page.evaluate(() =>
        [...document.querySelectorAll("footer, .band, .service-hero")]
          .filter((element) => !element.matches(".wrap"))
          .every((element) => element.getBoundingClientRect().width === innerWidth),
      );
      expect(full, path).toBe(true);
    }
  });
}
