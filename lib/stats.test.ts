import { beforeEach, expect, it, vi } from "vitest";
import { cards } from "./content";
import { readStats } from "./stats";

const repo = (name: string, stars: number, more = {}) => ({
  name,
  stargazers_count: stars,
  forks_count: 0,
  fork: false,
  archived: false,
  ...more,
});
const asset = (name: string, download_count: number) => ({ name, download_count });
const score = (downloads: number, more = {}) => ({
  grantedPoints: 160,
  maxPoints: 160,
  downloadCount30Days: downloads,
  ...more,
});

let answers: Record<string, unknown>;
const requests: { url: string; options?: RequestInit }[] = [];
const github = (page: number) =>
  `https://api.github.com/users/nixrajput/repos?per_page=100&page=${page}`;
const pub = (name: string) => `https://pub.dev/api/packages/${name}/score`;
const releases = (name: string, page = 1) =>
  `https://api.github.com/repos/nixrajput/${name}/releases?per_page=100&page=${page}`;
const crate = "https://crates.io/api/v1/crates/keepwake";
const app = "video-calling-app-flutter";
const none = { downloads: null, monthly: null, likes: null, stars: null, forks: null };
const grocery = "grocery-list-maker-flutter";
const npm = (name: string) => `https://api.npmjs.org/downloads/point/last-month/${name}`;

beforeEach(() => {
  answers = {
    [pub("flutter_carousel_widget")]: score(1000, { likeCount: 259 }),
    [pub("get_time_ago")]: score(300),
    [pub("cloudinary")]: score(20),
    [npm("mcp-vitest")]: { downloads: 100 },
    [npm("ai-sdk-threads")]: { downloads: 5 },
    [github(1)]: [
      ...Array.from({ length: 98 }, (_, i) => repo(`r${i}`, 1)),
      repo("fork", 50, { fork: true }),
      repo("old", 50, { archived: true }),
    ],
    [github(2)]: [repo("portfolio-nextjs", 154, { forks_count: 50 })],
    [crate]: { crate: { downloads: 7 } },
    [releases("keepwake")]: [{ assets: [asset("keepwake.tar.xz", 27)] }],
    [releases("siphon")]: [
      { assets: [asset("siphon_darwin.tar.gz", 100)] },
      { assets: [asset("siphon_windows.zip", 16)] },
    ],
    [releases(app)]: [{ assets: [asset("app.apk", 598)] }],
    [releases(grocery)]: [{ assets: [asset("app-release.apk", 336)] }],
  };
  vi.spyOn(console, "warn").mockReturnValue();
  requests.length = 0;
  vi.stubGlobal("fetch", async (url: string, options?: RequestInit) => {
    requests.push({ url, options });
    if (answers[url] === "silent") return new Promise(() => {});
    if (!(url in answers)) throw new TypeError("fetch failed");
    if (answers[url] === 503) return new Response("", { status: 503 });
    const date = url === npm("mcp-vitest") ? "2026-12-26" : "2026-12-27";
    return Response.json(answers[url], {
      headers: { date: new Date(`${date}T10:00:00Z`).toUTCString() },
    });
  });
});

it("reads every source", async () => {
  const stats = await readStats();
  expect(stats.packages.map((item) => [item.name, item.downloads])).toEqual([
    ["flutter_carousel_widget", 1000],
    ["get_time_ago", 300],
    ["mcp-vitest", 100],
    ["cloudinary", 20],
    ["ai-sdk-threads", 5],
  ]);
  expect(stats).toMatchObject({ downloads: 1425, points: 160, totalStars: 98 + 154 });
  expect(stats.cards).toEqual({
    keepwake: { ...none, downloads: 34 },
    siphon: { ...none, downloads: 116 },
    video: { ...none, downloads: 598 },
    grocery: { ...none, downloads: 336 },
    portfolio: { ...none, stars: 154, forks: 50 },
    shop: none,
    study: none,
    analytics: none,
    flutter_carousel_widget: { ...none, monthly: 1000, likes: 259 },
    "mcp-vitest": { ...none, monthly: 100 },
    "ai-sdk-threads": { ...none, monthly: 5 },
    get_time_ago: { ...none, monthly: 300 },
    cloudinary: { ...none, monthly: 20 },
  });
  expect(stats.readOn).toEqual(new Date("2026-12-26T10:00:00Z"));
});

it.each([undefined, 503, {}, { downloads: null }])(
  "leaves out one npm package that answers %j, and the total",
  async (answer) => {
    if (answer === undefined) delete answers[npm("mcp-vitest")];
    else answers[npm("mcp-vitest")] = answer;
    const stats = await readStats();
    expect(stats.packages).toHaveLength(4);
    expect(stats).toMatchObject({ downloads: null, points: 160, totalStars: 252 });
  },
);

it("keeps each answer for one day", async () => {
  await readStats();
  expect(requests).toHaveLength(12);
  // GitHub allows 60 requests an hour: two pages of repositories here, and one for each card with files.
  expect(requests.filter(({ url }) => url.includes("api.github.com"))).toHaveLength(6);
  for (const { options } of requests) expect(options?.next).toEqual({ revalidate: 86_400 });
});

it.each([
  [npm("mcp-vitest"), { packages: 4, downloads: null, totalStars: 252 }],
  [github(2), { packages: 5, downloads: 1425, totalStars: null }],
])("leaves out only %s when it never answers", async (url, expected) => {
  vi.useFakeTimers();
  try {
    answers[url] = "silent";
    const reading = readStats();
    await vi.advanceTimersByTimeAsync(8_000);
    const { packages, downloads, totalStars } = await reading;
    expect({ packages: packages.length, downloads, totalStars }).toEqual(expected);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

it.each([0, -5, 1.5, 2 ** 60, "7"])("refuses %j as a number of downloads", async (downloads) => {
  answers[npm("mcp-vitest")] = { downloads };
  answers[pub("cloudinary")] = score(downloads as number);
  const stats = await readStats();
  expect(stats.packages).toHaveLength(3);
  expect(stats.downloads).toBeNull();
});

it.each([-1, 0.5, 2 ** 60, null])("refuses %j as a number of stars", async (count) => {
  answers[github(2)] = [repo("portfolio-nextjs", count as number)];
  const { totalStars, cards } = await readStats();
  expect({ totalStars, portfolio: cards.portfolio }).toEqual({ totalStars: null, portfolio: none });
});

it("shows no star count when the sum is 0", async () => {
  answers[github(1)] = [repo("new", 0)];
  expect((await readStats()).totalStars).toBeNull();
});

it("stops after 10 pages of GitHub, and shows no partial sum", async () => {
  for (let page = 1; page < 30; page++)
    answers[github(page)] = Array.from({ length: 100 }, (_, i) => repo(`p${page}-${i}`, 1));
  expect(await readStats()).toMatchObject({ downloads: 1425, totalStars: null });
  expect(requests.filter(({ url }) => url.includes("/users/"))).toHaveLength(10);
});

it("leaves out the score and the total when one pub.dev package fails", async () => {
  delete answers[pub("cloudinary")];
  const stats = await readStats();
  expect(stats.packages).toHaveLength(4);
  expect(stats).toMatchObject({ downloads: null, points: null, totalStars: 252 });
});

it.each([
  { grantedPoints: 150 },
  { grantedPoints: null, maxPoints: null },
  { grantedPoints: 0, maxPoints: 0 },
])("leaves out only the score when one package has %j", async (points) => {
  answers[pub("cloudinary")] = score(20, points);
  expect(await readStats()).toMatchObject({ downloads: 1425, points: null });
});

it.each([1, 2])("leaves out the stars when page %i of GitHub fails", async (page) => {
  answers[github(page)] = 503;
  expect(await readStats()).toMatchObject({
    downloads: 1425,
    totalStars: null,
    cards: { portfolio: none, keepwake: { downloads: 34 } },
  });
});

it("gives nothing, and no error, when every source fails", async () => {
  answers = {};
  expect(await readStats()).toEqual({
    packages: [],
    downloads: null,
    points: null,
    totalStars: null,
    readOn: null,
    cards: Object.fromEntries(cards.map(({ id }) => [id, none])),
  });
});

it("counts the files that hold a program, and no others", async () => {
  answers[releases("siphon")] = [
    {
      assets: [
        asset("siphon_1.0.9_darwin_arm64.tar.gz", 1),
        asset("siphon-x86_64-unknown-linux-gnu.tar.xz", 2),
        asset("siphon_1.0.9_windows_amd64.zip", 4),
        asset("siphon_amd64.deb", 8),
        asset("app-release.apk", 16),
        ...[
          "source.tar.gz",
          "source.tar.gz.sha256",
          "siphon.tar.xz.sha256",
          "siphon.zip.sha256",
          "app.apk.sha1",
          "checksums.txt",
          "checksums.txt.pem",
          "checksums.txt.sig",
          "sha256.sum",
          "SHA512SUMS",
          "siphon.cdx.json",
          "siphon-installer.sh",
          "siphon-installer.ps1",
        ].map((name) => asset(name, 1000)),
      ],
    },
    { assets: [] },
  ];
  expect((await readStats()).cards.siphon.downloads).toBe(31);
});

it("reads every page of the releases, and at most 10", async () => {
  const full = Array.from({ length: 100 }, () => ({ assets: [asset("a.zip", 1)] }));
  answers[releases("siphon", 1)] = full;
  answers[releases("siphon", 2)] = full;
  answers[releases("siphon", 3)] = [{ assets: [asset("a.zip", 5)] }];
  expect((await readStats()).cards.siphon.downloads).toBe(205);

  for (let page = 1; page < 30; page++) answers[releases("siphon", page)] = full;
  requests.length = 0;
  const { cards } = await readStats();
  expect(cards.siphon).toEqual(none);
  expect(cards.keepwake.downloads).toBe(34);
  expect(requests.filter(({ url }) => url.includes("/siphon/"))).toHaveLength(10);
});

it("tells crates.io who asks, and only crates.io", async () => {
  await readStats();
  const named = requests.filter(({ options }) => options?.headers);
  expect(named.map(({ url }) => url)).toEqual([crate]);
  expect(named[0].options!.headers).toEqual({ "User-Agent": "nixlab.co.in" });
});

it.each([
  [crate, "keepwake"],
  [releases("keepwake"), "keepwake"],
  [releases("siphon"), "siphon"],
  [releases(app), "video"],
  [releases(grocery), "grocery"],
])("leaves out only the sum that needs %s", async (url, id) => {
  const { cards: before } = await readStats();
  for (const answer of [undefined, 503, {}, [{ assets: [asset("a.zip", -1)] }]]) {
    if (answer) answers[url] = answer;
    else delete answers[url];
    const stats = await readStats();
    expect(stats.cards).toEqual({ ...before, [id]: none });
    expect(stats).toMatchObject({ downloads: 1425, points: 160, totalStars: 252 });
  }
});

it("does not wait for a silent source of a card", async () => {
  vi.useFakeTimers();
  try {
    answers[crate] = "silent";
    const reading = readStats();
    await vi.advanceTimersByTimeAsync(8_000);
    expect((await reading).cards).toMatchObject({ keepwake: none, siphon: { downloads: 116 } });
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

it("shows downloads from 1 up, and stars and forks from 10 up", async () => {
  answers[releases("siphon")] = [{ assets: [asset("a.zip", 1)] }];
  answers[releases(app)] = [{ assets: [asset("a.apk", 0)] }];
  answers[github(1)] = [
    repo(app, 10, { forks_count: 9 }),
    repo("ecommerce-mern", 9, { forks_count: 10 }),
    repo("siphon", 9),
  ];
  expect((await readStats()).cards).toMatchObject({
    siphon: { downloads: 1, stars: null, forks: null },
    video: { downloads: null, stars: 10, forks: null },
    shop: { downloads: null, stars: null, forks: 10 },
  });
});

it("leaves out only the numbers of a package whose source fails", async () => {
  const { cards: before } = await readStats();
  delete answers[pub("flutter_carousel_widget")];
  answers[github(2)] = [repo("flutter_carousel_widget", 47, { forks_count: 30 })];
  const { cards } = await readStats();
  // The stars come from another source. The line of a package has no forks.
  expect(cards.flutter_carousel_widget).toEqual({ ...none, stars: 47 });
  expect(cards["mcp-vitest"]).toEqual(before["mcp-vitest"]);
});

it.each([undefined, null, "259", 1.5, 9])(
  "shows no likes for %j, but the downloads",
  async (likes) => {
    answers[pub("flutter_carousel_widget")] = score(1000, { likeCount: likes });
    const { cards, downloads } = await readStats();
    expect(cards.flutter_carousel_widget).toEqual({ ...none, monthly: 1000 });
    expect(downloads).toBe(1425);
  },
);
