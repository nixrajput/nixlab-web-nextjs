import { packages, type Sources } from "./content";
import { day, type CardNumbers, type readStats } from "./stats";

/** The numbers of a card with their labels and sources. A number that is missing is not in the list. */
export function cardFacts(numbers: CardNumbers, sources: Sources) {
  const { downloads, monthly, likes, stars, forks } = numbers;
  const registry = packages.find(({ name }) => name === sources.package)?.registry;
  const word = (value: number | null) => (value === 1 ? "download" : "downloads");
  return [
    {
      value: downloads,
      label: word(downloads),
      source: sources.crate ? "from crates.io and GitHub" : "from GitHub",
    },
    { value: monthly, label: `${word(monthly)} in 30 days`, source: `from ${registry}` },
    { value: likes, label: "likes", source: `on ${registry}` },
    { value: stars, label: "stars", source: "on GitHub" },
    { value: forks, label: "forks", source: "on GitHub" },
  ].flatMap(({ value, ...rest }) => (value ? [{ value, ...rest }] : []));
}

type Stats = Pick<Awaited<ReturnType<typeof readStats>>, "cards" | "readOn">;

/** Says where the monthly downloads of these cards come from. Without such a number it is empty. */
export function sourceLine(items: { id?: string }[], { cards, readOn }: Stats) {
  const used = packages.filter(({ name }) =>
    items.some(({ id }) => id === name && cards[id].monthly),
  );
  const registries = [...new Set(used.map(({ registry }) => registry))].sort().reverse();
  if (!readOn || !registries.length) return "";
  return `Downloads in 30 days are from ${registries.join(" and ")}, read on ${day(readOn)}.`;
}
