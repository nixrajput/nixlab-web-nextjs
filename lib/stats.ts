import { cards, packages, type Package, type Sources } from "./content";

const DAY = 86_400;
const PER_PAGE = 100;
const MAX_PAGES = 10;
const PATIENCE = 8_000;
/** Fewer stars, forks or likes than this do not show. */
const ENOUGH = 10;
const GITHUB = "https://api.github.com";
/** Programs that people download. Checksums, signatures and installer scripts end in something else. */
const PROGRAM = /\.(tar\.gz|tar\.xz|zip|deb|apk)$/;

async function read(url: string, headers?: HeadersInit) {
  const response = await fetch(url, {
    headers,
    next: { revalidate: DAY },
  });
  if (!response.ok) throw new Error(`Status ${response.status}`);
  // The cache keeps this header, so it holds the time of the real read.
  const readOn = Date.parse(response.headers.get("date") ?? "");
  return { body: await response.json(), readOn };
}

function count(value: unknown, least: number) {
  if (!Number.isSafeInteger(value) || (value as number) < least) throw new Error("Not a count");
  return value as number;
}

async function readPackage({ name, registry }: Package) {
  if (registry === "npm") {
    const { body, readOn } = await read(`https://api.npmjs.org/downloads/point/last-month/${name}`);
    const url = `https://www.npmjs.com/package/${name}`;
    const downloads = count(body.downloads, 1);
    return { name, registry, url, readOn, downloads, points: null, likes: 0 };
  }
  const { body, readOn } = await read(`https://pub.dev/api/packages/${name}/score`);
  const url = `https://pub.dev/packages/${name}`;
  const full = body.grantedPoints > 0 && body.grantedPoints === body.maxPoints;
  const points: number | null = full ? body.maxPoints : null;
  const downloads = count(body.downloadCount30Days, 1);
  // Wrong likes are no reason to lose the downloads.
  const likes = Number.isSafeInteger(body.likeCount) ? (body.likeCount as number) : 0;
  return { name, registry, url, readOn, downloads, points, likes };
}

/** All pages of a list on GitHub. */
async function readList<T>(path: string) {
  const items: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { body } = await read(`${GITHUB}/${path}?per_page=${PER_PAGE}&page=${page}`);
    items.push(...(body as T[]));
    if (body.length < PER_PAGE) return items;
  }
  throw new Error(`More than ${MAX_PAGES} pages`);
}

type Repo = {
  name: string;
  fork: boolean;
  archived: boolean;
  stargazers_count: number;
  forks_count: number;
};

async function readRepos() {
  const repos = await readList<Repo>("users/nixrajput/repos");
  const own = repos.filter(({ fork, archived }) => !fork && !archived);
  return Object.fromEntries(
    own.map((repo) => [
      repo.name,
      { stars: count(repo.stargazers_count, 0), forks: count(repo.forks_count, 0) },
    ]),
  );
}

type Release = { assets: { name: string; download_count: number }[] };

async function readReleases(repo: string) {
  const releases = await readList<Release>(`repos/nixrajput/${repo}/releases`);
  return releases
    .flatMap(({ assets }) => assets)
    .filter(({ name }) => PROGRAM.test(name) && name !== "source.tar.gz")
    .reduce((sum, { download_count }) => sum + count(download_count, 0), 0);
}

async function readCrate(name: string) {
  // crates.io refuses a request without a name in it.
  const { body } = await read(`https://crates.io/api/v1/crates/${name}`, {
    "User-Agent": "nixlab.co.in",
  });
  return count(body.crate.downloads, 0);
}

async function orNull<T>(source: string, reading: Promise<T>) {
  // Not a signal on the request: Next drops it when it refreshes an old answer.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("No answer in time")), PATIENCE);
  });
  try {
    return await Promise.race([reading, late]);
  } catch (error) {
    console.warn(`No numbers from ${source}:`, error instanceof Error ? error.message : error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The downloads of one card. When a part of the sum fails, there is no sum. */
async function readDownloads({ repo, releases, crate }: Sources) {
  const parts = [releases && readReleases(repo), crate && readCrate(crate)].filter(
    (part) => !!part,
  );
  if (!parts.length) return null;
  const sum = Promise.all(parts).then((all) => all.reduce((sum, n) => sum + n, 0));
  return orNull(`the downloads of ${repo}`, sum);
}

export type CardNumbers = {
  /** All downloads until now. */
  downloads: number | null;
  /** The downloads of a package in the last 30 days. */
  monthly: number | null;
  likes: number | null;
  stars: number | null;
  forks: number | null;
};

/** YYYY-MM-DD in India. */
export const day = (date: Date) => date.toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });

const enough = (value = 0) => (value >= ENOUGH ? value : null);

/** Every number is null, or missing from its list, when its source fails. */
export async function readStats() {
  const [results, repos, downloads] = await Promise.all([
    Promise.all(packages.map((item) => orNull(item.name, readPackage(item)))),
    orNull("GitHub", readRepos()),
    Promise.all(cards.map(({ numbers }) => readDownloads(numbers))),
  ]);
  const found = results.filter((item) => item !== null).sort((a, b) => b.downloads - a.downloads);
  const complete = found.length === packages.length;
  const dart = results.filter((_, i) => packages[i].registry === "pub.dev");
  const points = dart[0]?.points ?? null;
  const dates = found.map((item) => item.readOn).filter(Number.isFinite);

  return {
    packages: found,
    downloads: complete ? found.reduce((sum, item) => sum + item.downloads, 0) : null,
    points: dart.every((item) => item?.points === points) ? points : null,
    totalStars: (repos && Object.values(repos).reduce((sum, { stars }) => sum + stars, 0)) || null,
    readOn: dates.length ? new Date(Math.min(...dates)) : null,
    /** The numbers of each project, product and package, by its id. */
    cards: Object.fromEntries(
      cards.map(({ id, numbers }, i): [string, CardNumbers] => {
        const repo = repos?.[numbers.repo];
        const pack = found.find(({ name }) => name === numbers.package);
        return [
          id,
          {
            downloads: downloads[i] || null,
            monthly: pack?.downloads ?? null,
            likes: enough(pack?.likes),
            stars: enough(repo?.stars),
            // The line of a package is long enough without them.
            forks: numbers.package ? null : enough(repo?.forks),
          },
        ];
      }),
    ),
  };
}
