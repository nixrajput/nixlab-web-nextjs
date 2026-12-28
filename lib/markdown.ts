import { cardFacts, sourceLine } from "./card-facts";
import {
  about,
  bookingUrl,
  cards,
  factTexts,
  hero,
  packages,
  placeLine,
  pricing,
  privacy,
  privacyParts,
  products,
  projects,
  questions,
  services,
  site,
  steps,
  titles,
  type Question,
} from "./content";
import { servicePages, type ServicePage } from "./service-pages";
import type { readStats } from "./stats";

type Stats = Awaited<ReturnType<typeof readStats>>;

const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
const numbered = (items: string[]) => items.map((item, i) => `${i + 1}. ${item}`).join("\n");
const named = ({ name, text }: { name: string; text: string }) => `**${name}**: ${text}`;
const link = ({ label, url }: { label: string; url: string }) => `[${label}](${url})`;
const asked = (items: Question[]) =>
  items.flatMap(({ question, answer }) => [`### ${question}`, answer]);
const page = (parts: string[]) => `${parts.filter(Boolean).join("\n\n")}\n`;

/** The numbers of a card as a sentence, with their sources. */
function numbersOf(id: string | undefined, stats: Stats) {
  if (!id) return "";
  const facts = cardFacts(stats.cards[id], cards.find((card) => card.id === id)!.numbers);
  if (!facts.length) return "";
  const texts = facts.map(
    ({ value, label, source }) => `${value.toLocaleString("en")} ${label} ${source}`,
  );
  return ` ${texts.join(", ")}.`;
}

/** The three numbers below the headline of the home page. */
function totals({ downloads, points, totalStars }: Stats) {
  const texts = factTexts(packages);
  return list([
    ...(downloads ? [`${downloads.toLocaleString("en")} ${texts.downloads}`] : []),
    ...(points ? [`${points} / ${points} ${texts.points}`] : []),
    ...(totalStars ? [`${totalStars.toLocaleString("en")} ${texts.stars}`] : []),
  ]);
}

const contact = list([
  `Place: ${placeLine}`,
  `Form: ${site.url}/#contact`,
  `Email: ${site.email}`,
  ...(bookingUrl ? [`Free call: ${bookingUrl}`] : []),
]);

export const homeMarkdown = (stats: Stats) =>
  page([
    `# ${hero.lines.join(" ")}`,
    hero.text,
    totals(stats),
    `## ${titles.services}`,
    list(
      services.map(
        (service) => `${named(service)} ${service.result} [More](${site.url}${service.path}.md)`,
      ),
    ),
    `## ${titles.work}`,
    titles.workText,
    list(projects.map((item) => `${named(item)}${numbersOf(item.id, stats)} ${link(item.link)}`)),
    `## ${titles.products}`,
    list(
      products.map(
        ({ id, text, link: to }) =>
          `${named({ name: id, text })}${numbersOf(id, stats)} ${link(to)}`,
      ),
    ),
    ...(stats.packages.length ? [`### ${titles.packages}`] : []),
    list(
      stats.packages.map(
        ({ name, url, downloads, registry }) =>
          `[${name}](${url}): ${downloads.toLocaleString("en")} downloads in 30 days from ${registry}`,
      ),
    ),
    sourceLine(cards, stats),
    `## ${titles.process}`,
    numbered(steps.map((step) => `${named(step)} You leave with ${step.result}.`)),
    `## ${pricing.title}`,
    list(pricing.parts.map(({ price, subject, text }) => `**${subject}**: ${price}. ${text}`)),
    `## ${about.title}`,
    ...about.paragraphs,
    list(about.facts.map(({ name, value }) => `${name}: ${value}`)),
    `## ${titles.questions}`,
    ...asked(questions),
    `## ${titles.contact}`,
    contact,
  ]);

export const serviceMarkdown = (service: ServicePage, stats: Stats) => {
  const { builds, refuses, gets, runs, proof, price } = service;
  const parts = {
    builds: [
      `## ${builds.title}`,
      builds.text,
      list(builds.items.map(named)),
      `### ${refuses.title}`,
      list(refuses.items),
    ],
    gets: [`## ${gets.title}`, list(gets.items)],
    runs: [`## ${runs.title}`, numbered(runs.steps.map(named))],
    proof: [
      `## ${proof.title}`,
      proof.text,
      list(
        proof.items.map(
          (item) => `${named(item)}${numbersOf(item.id, stats)} ${item.links.map(link).join(", ")}`,
        ),
      ),
      ...Object.values(proof.scope ?? {}).flatMap(({ title, items }) => [
        `### ${title}`,
        list(items),
      ]),
      sourceLine(proof.items, stats),
    ],
    price: [`## ${price.title}`, ...price.paragraphs],
    questions: [`## ${service.questions.title}`, ...asked(service.questions.items)],
  };
  return page([
    `# ${service.heading}`,
    service.intro,
    ...service.look.order.flatMap((name) => parts[name]),
    `## ${service.ask.title}`,
    service.ask.text,
    contact,
  ]);
};

export const privacyMarkdown = () =>
  page([
    "# Privacy",
    ...privacyParts(bookingUrl).flatMap(({ title, text }) => [`## ${title}`, text]),
    `Last changed on ${privacy.updated}.`,
  ]);

/** A short guide for AI assistants, in the format of llmstxt.org. */
export const llmsText = () =>
  page([
    `# ${site.name}`,
    `> ${hero.text}`,
    list(about.facts.map(({ name, value }) => `${name}: ${value}`)),
    "## Pages",
    list([
      `[Home](${site.url}/index.md): services, projects, products, process, pricing and questions`,
      ...servicePages.map(
        ({ name, path, description }) => `[${name}](${site.url}${path}.md): ${description}`,
      ),
      `[Privacy](${site.url}/privacy.md): what the site records and what we do with a message`,
    ]),
    "## Contact",
    contact,
  ]);

/** Search engines must find the pages, not these copies of them. */
export const textResponse = (text: string, type: "markdown" | "plain") =>
  new Response(text, {
    headers: { "Content-Type": `text/${type}; charset=utf-8`, "X-Robots-Tag": "noindex" },
  });
