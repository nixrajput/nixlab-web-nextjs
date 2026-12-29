import { expect, type BrowserContext, type Page } from "@playwright/test";
import { googleId } from "../lib/config";
import { holdHydration, holdScripts, listening, started, test as base } from "./helpers";

// check.sh runs this file against two builds: the usual one, and one of the live site with an id.
const id = googleId();
const script = `https://www.googletagmanager.com/gtag/js?id=${id}`;
const live = "https://nixlab.co.in";
const hit = "https://region1.google-analytics.com/g/collect";

/** Plays Google's script: it sets both cookies and sends a hit, unless the flag of the page stops it. */
const playGoogle = (id: string, url: string) => {
  const page = window as unknown as Record<string, unknown>;
  page.hit = () => {
    if (page[`ga-disable-${id}`]) return;
    for (const name of ["_ga", "_ga_TEST"])
      if (!document.cookie.includes(`${name}=`))
        document.cookie = `${name}=${Math.random()}; path=/; max-age=1000`;
    void fetch(url, { method: "POST", mode: "no-cors" });
  };
  (page.hit as () => void)();
};

/** Every request to another host ends here. None reaches the network. */
const test = base.extend<{ asked: string[] }>({
  timezoneId: "Asia/Kolkata",
  asked: [
    async ({ context }, use) => {
      const asked: string[] = [];
      await context.route(
        (url) => url.hostname !== "localhost",
        async (route) => {
          const url = route.request().url();
          // Our own pages, as if this server were the live site.
          if (url.startsWith(live))
            return route.fulfill({
              response: await route.fetch({ url: url.replace(live, "http://localhost:4320") }),
            });
          asked.push(url);
          return route.fulfill(
            url === script
              ? {
                  contentType: "text/javascript",
                  body: `(${playGoogle})(${JSON.stringify(id)}, ${JSON.stringify(hit)})`,
                }
              : { status: 204 },
          );
        },
      );
      await use(asked);
    },
    { auto: true },
  ],
});

const names = async (context: BrowserContext) =>
  (await context.cookies()).map(({ name }) => name).sort();
const hitAgain = (page: Page) =>
  page.evaluate(() => (window as unknown as { hit: () => void }).hit());
const toggle = (page: Page) => page.getByRole("switch", { name: "Google Analytics" });
/** Long enough for the load event, the idle moment and a request. */
const settle = async (page: Page) => {
  await page.waitForLoadState("load");
  await page.waitForTimeout(1500);
};
const oldCookies = (context: BrowserContext) =>
  context.addCookies([
    { name: "_ga", value: "old", domain: "localhost", path: "/" },
    { name: "_ga_OLD", value: "old", domain: "localhost", path: "/" },
    { name: "_gallery", value: "not Google", domain: "localhost", path: "/" },
  ]);

test.describe("without an id, or not on the live site", () => {
  test.skip(!!id, "This build measures.");

  test("asks nothing of Google and sets no cookie", async ({ page, context, asked }) => {
    for (const path of ["/", "/privacy"]) {
      await page.goto(path);
      await settle(page);
    }
    await toggle(page).click();
    await toggle(page).click();
    await settle(page);
    expect(asked).toEqual([]);
    expect(await names(context)).toEqual([]);
    expect(await page.content()).not.toContain("googletagmanager");
  });

  test("the CSP names no host of Google", async ({ request }) => {
    const csp = (await request.get("/")).headers()["content-security-policy"];
    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toContain("google");
  });
});

test.describe("on the live site", () => {
  test.skip(!id, "This build does not measure.");

  test("loads once, after the load event, with the consent before the config", async ({
    page,
    asked,
  }) => {
    await page.goto("/");
    await expect.poll(() => asked).toEqual([script, hit]);
    await settle(page);
    expect(asked).toEqual([script, hit]);
    const [loaded, started] = await page.evaluate(
      (script) => [
        (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming).loadEventEnd,
        performance.getEntriesByName(script)[0].startTime,
      ],
      script,
    );
    expect(loaded).toBeGreaterThan(0);
    expect(started).toBeGreaterThanOrEqual(loaded);

    const commands = await page.evaluate(() =>
      (window as unknown as { dataLayer: ArrayLike<unknown>[] }).dataLayer.map((command) => ({
        kind: Object.prototype.toString.call(command),
        parts: Array.from(command),
      })),
    );
    expect(new Set(commands.map(({ kind }) => kind))).toEqual(new Set(["[object Arguments]"]));
    const noAds = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
    expect(commands.map(({ parts }) => parts)).toEqual([
      ["consent", "default", { ...noAds, analytics_storage: "denied", region: expect.any(Array) }],
      ["consent", "default", { ...noAds, analytics_storage: "granted" }],
      ["js", expect.anything()],
      ["config", id, { allow_google_signals: false, allow_ad_personalization_signals: false }],
    ]);
    const { region } = commands[0].parts[2] as { region: string[] };
    // 27 of the EU, 3 more of the EEA, the UK and Switzerland.
    expect(new Set(region).size).toBe(32);
    for (const country of ["DE", "FR", "IS", "LI", "NO", "GB", "CH"])
      expect(region).toContain(country);
  });

  test("the switch stops it at once, removes the cookies and stays off", async ({
    page,
    context,
    asked,
  }) => {
    await page.goto("/privacy");
    await expect.poll(() => names(context)).toEqual(["_ga", "_ga_TEST"]);
    const visitor = (await context.cookies()).map(({ value }) => value);
    await page.reload();
    await settle(page);
    // The same visitor, also after a second page.
    expect((await context.cookies()).map(({ value }) => value)).toEqual(visitor);

    await oldCookies(context);
    await expect(toggle(page)).toBeChecked();
    await toggle(page).click();
    await expect(toggle(page)).not.toBeChecked();
    await expect.poll(() => names(context)).toEqual(["_gallery"]);
    asked.length = 0;
    await hitAgain(page);
    await page.reload();
    await expect(toggle(page)).not.toBeChecked();
    await settle(page);
    await page.goto("/");
    await settle(page);
    expect(asked).toEqual([]);
    expect(await names(context)).toEqual(["_gallery"]);
  });

  test("turning it on works without a reload", async ({ page, context, asked }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem("google")) localStorage.setItem("google", "off");
    });
    await page.goto("/privacy");
    await expect(toggle(page)).not.toBeChecked();
    await settle(page);
    expect(asked).toEqual([]);
    await toggle(page).click();
    await expect.poll(() => asked).toEqual([script, hit]);
    await expect.poll(() => names(context)).toEqual(["_ga", "_ga_TEST"]);
    // Off and on again on the same page: the script is there already.
    await toggle(page).click();
    await toggle(page).click();
    await hitAgain(page);
    await expect.poll(() => asked).toEqual([script, hit, hit]);
  });

  test("the switch removes the cookies of the domain", async ({ page, context }) => {
    await context.addCookies(
      ["_ga", "_ga_OLD"].map((name) => ({
        name,
        value: "old",
        domain: ".nixlab.co.in",
        path: "/",
      })),
    );
    await page.goto(`${live}/privacy`);
    await started(page);
    await expect(toggle(page)).toBeChecked();
    expect(await names(context)).toEqual(expect.arrayContaining(["_ga", "_ga_OLD"]));
    await toggle(page).click();
    await expect.poll(() => names(context)).toEqual([]);
  });

  for (const [when, hold] of [
    [
      "before the scripts arrive",
      async (page: Page) => {
        const release = await holdScripts(page);
        await page.goto("/privacy", { waitUntil: "commit" });
        return release;
      },
    ],
    ["while React starts", (page: Page) => holdHydration(page, "/privacy")],
  ] as const) {
    test(`switched off ${when}, it stays off and never loads`, async ({ page, asked }) => {
      const release = await hold(page);
      await toggle(page).click();
      await expect(page.locator("html")).toHaveAttribute("data-google", "off");
      release();
      for (const reload of [false, true]) {
        if (reload) await page.reload();
        await started(page);
        await expect(toggle(page)).not.toBeChecked();
        await settle(page);
        expect(asked.filter((url) => url.includes("googletagmanager.com"))).toEqual([]);
        expect(await page.evaluate(() => localStorage.getItem("google"))).toBe("off");
      }
      expect(asked).toEqual([]);
    });
  }

  test("switched off by a bare click while React hydrates, it stays off", async ({
    page,
    asked,
  }) => {
    // React takes its turns through a MessageChannel. Holding them back keeps it from hydrating.
    await page.addInitScript(() => {
      let release = () => {};
      const held = new Promise<void>((done) => (release = done));
      window.MessageChannel = class extends MessageChannel {
        constructor() {
          super();
          const post = this.port2.postMessage.bind(this.port2);
          this.port2.postMessage = (message: unknown) => void held.then(() => post(message));
        }
      };
      Object.assign(window, { release });
    });
    await page.goto("/privacy");
    await page.waitForFunction(listening);
    await expect(page.locator(".nav .pill")).not.toHaveAttribute("style", /clip-path/);
    // A screen reader can click without a pointer or a key event, and `locator.click()` sends a pointer.
    await toggle(page).evaluate((input: HTMLInputElement) => input.click());
    await page.evaluate(() => (window as unknown as { release: () => void }).release());
    await started(page);
    await expect(toggle(page)).not.toBeChecked();
    await settle(page);
    expect(asked).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem("google"))).toBe("off");
    // The Space key works as a click does.
    await toggle(page).press("Space");
    await expect(toggle(page)).toBeChecked();
    await expect(page.locator("html")).toHaveAttribute("data-google", "on");
  });

  /** Holds the load event back until the returned function runs. */
  const holdLoad = async (page: Page) => {
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    await page.route("**/held.png", async (route) => {
      await held;
      await route.fulfill({ status: 204 });
    });
    await page.addInitScript(() => {
      new Image().src = "/held.png";
    });
    await page.goto("/privacy", { waitUntil: "commit" });
    // React has started: it has asked for the measuring.
    await page.waitForFunction(() => "dataLayer" in window);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.readyState)).toBe("interactive");
    return release;
  };

  test("waits for the load event, however late it is", async ({ page, asked }) => {
    const release = await holdLoad(page);
    expect(asked).toEqual([]);
    release();
    await expect.poll(() => asked).toEqual([script, hit]);
  });

  test("switched off before the load event, it never loads", async ({ page, asked }) => {
    const release = await holdLoad(page);
    await toggle(page).click();
    await expect(toggle(page)).not.toBeChecked();
    release();
    await settle(page);
    expect(asked).toEqual([]);
    await toggle(page).click();
    await expect.poll(() => asked).toEqual([script, hit]);
  });

  test("another tab stops too", async ({ page, context, asked }) => {
    await page.goto("/");
    await expect.poll(() => asked).toEqual([script, hit]);
    const other = await context.newPage();
    await other.goto("/privacy");
    await expect.poll(() => asked).toHaveLength(4);
    await toggle(other).click();
    const flag = () =>
      page.evaluate((id) => (window as unknown as Record<string, boolean>)[`ga-disable-${id}`], id);
    await expect.poll(flag).toBe(true);
    await hitAgain(page);
    expect(await names(context)).toEqual([]);
    expect(asked).toHaveLength(4);
  });

  const expectNothing = async (page: Page, context: BrowserContext, asked: string[]) => {
    await oldCookies(context);
    for (const path of ["/", "/privacy"]) {
      await page.goto(path);
      await settle(page);
    }
    expect(asked).toEqual([]);
    expect(await names(context)).toEqual(["_gallery"]);
    await expect(toggle(page)).not.toBeChecked();
    await expect(toggle(page)).toBeDisabled();
    await expect(toggle(page)).toHaveAccessibleDescription("It never runs in this browser.");
    // The head script shows the choice in a switch again, but not in a disabled one.
    await page.evaluate(() =>
      dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
    );
    await expect(toggle(page)).not.toBeChecked();
  };

  for (const zone of ["Europe/Berlin", "Europe/London", "Atlantic/Faroe", "Asia/Nicosia"]) {
    test.describe(`with the time zone ${zone}`, () => {
      test.use({ timezoneId: zone });
      test("asks nothing of Google", ({ page, context, asked }) =>
        expectNothing(page, context, asked));
    });
  }

  for (const [signal, value] of [
    ["doNotTrack", "1"],
    ["globalPrivacyControl", true],
  ] as const) {
    test(`with ${signal}, asks nothing of Google`, async ({ page, context, asked }) => {
      await page.addInitScript(
        ([signal, value]) =>
          Object.defineProperty(Navigator.prototype, signal as string, { get: () => value }),
        [signal, value],
      );
      await expectNothing(page, context, asked);
    });
  }

  test("the CSP opens only the hosts of Google Analytics without advertising", async ({
    page,
    asked,
  }) => {
    const response = await page.goto("/");
    expect(response!.headers()["content-security-policy"]).toBe(
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' https://www.googletagmanager.com https://*.google-analytics.com",
        "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ].join("; "),
    );
    await expect.poll(() => asked).toEqual([script, hit]);
    // The browser reports the refused request as an error, which is the point here.
    page.removeAllListeners("console");
    const works = (url: string) =>
      page.evaluate(
        (url) =>
          fetch(url, { mode: "no-cors" }).then(
            () => true,
            () => false,
          ),
        url,
      );
    expect(await works("https://www.google-analytics.com/g/collect")).toBe(true);
    expect(await works("https://analytics.google.com/g/collect")).toBe(true);
    expect(await works("https://stats.g.doubleclick.net/g/collect")).toBe(false);
  });
});
