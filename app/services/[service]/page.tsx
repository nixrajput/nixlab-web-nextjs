import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { productArt } from "@/components/art/product-art";
import { projectArt } from "@/components/art/project-art";
import { serviceArt } from "@/components/art/service-art";
import { StepArt } from "@/components/art/step-art";
import { CallLink } from "@/components/booking";
import { CardFacts } from "@/components/card-facts";
import { JsonLd } from "@/components/json-ld";
import { Live } from "@/components/live";
import { Disc } from "@/components/logo";
import { Out } from "@/components/out";
import { PackageName } from "@/components/package-name";
import { Questions } from "@/components/questions";
import { sourceLine } from "@/lib/card-facts";
import { bookingUrl, cards, site } from "@/lib/content";
import { servicePages, type ServicePage } from "@/lib/service-pages";
import { readStats } from "@/lib/stats";
import { breadcrumbs, service, trail } from "@/lib/structured-data";

export const revalidate = 3600;
export const dynamicParams = false;

type Props = { params: Promise<{ service: string }> };

const slugOf = ({ path }: ServicePage) => path.split("/").at(-1)!;

export const generateStaticParams = () => servicePages.map((page) => ({ service: slugOf(page) }));

async function find({ params }: Props) {
  const slug = (await params).service;
  return servicePages.find((page) => slugOf(page) === slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const page = await find(props);
  const { title, description, path, heading } = page;
  return {
    title,
    description,
    alternates: { canonical: path, types: { "text/markdown": `${path}.md` } },
    openGraph: {
      type: "website",
      siteName: site.name,
      url: path,
      images: {
        url: `/share/${slugOf(page)}.png`,
        width: 1200,
        height: 630,
        alt: `The words: ${heading}. Next to them, a drawing.`,
      },
    },
  };
}

const art = { ...productArt, ...projectArt };

function Hero({ page }: { page: ServicePage }) {
  const { heading, intro, look, id } = page;
  const Art = serviceArt[id];
  const tone = {
    disc: "",
    window: "",
    dark: "on-dark bg-deep text-deepink",
    left: "bg-a2",
    path: "bg-a3",
  };
  return (
    <section className={`service-hero ${look.hero} ${tone[look.hero]}`}>
      <nav className="wrap" aria-label="Breadcrumb">
        <ol className="trail">
          {trail(page).map(({ name, path }) => (
            <li key={path}>
              {path === page.path ? (
                <span aria-current="page">{name}</span>
              ) : (
                <a href={path}>{name}</a>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <div className="wrap parts">
        <div>
          <h1>{heading}</h1>
          <p className="mt-7 max-w-[52ch] text-[clamp(1.125rem,1.5vw,1.3125rem)]">{intro}</p>
          <div className="starts mt-9 max-sm:flex-wrap">
            <a className="btn" href="/#contact">
              Start a project
            </a>
          </div>
        </div>
        <div className="picture" aria-hidden="true" data-moves="">
          <Art />
        </div>
      </div>
    </section>
  );
}

function Builds({ builds, refuses, look }: ServicePage) {
  return (
    <div className="wrap">
      <div className="rise max-w-200">
        <h2>{builds.title}</h2>
        <p className="text-mut mt-5 max-w-[60ch] text-[1.125rem]">{builds.text}</p>
      </div>
      <ul
        className={
          look.builds === "cards"
            ? "mt-14 grid gap-x-[clamp(32px,5vw,72px)] gap-y-11 lg:grid-cols-2"
            : "border-a7 mt-14 border-b-2"
        }
      >
        {builds.items.map(({ name, text }) => (
          <li
            key={name}
            className={
              look.builds === "cards"
                ? "border-a7 border-t-2 pt-5"
                : "border-a7 grid gap-x-14 gap-y-2 border-t-2 py-7 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]"
            }
          >
            <h3>{name}</h3>
            <p className={look.builds === "cards" ? "mt-2 max-w-[54ch]" : "max-w-[58ch]"}>{text}</p>
          </li>
        ))}
      </ul>
      <div className="mt-[clamp(56px,7vw,88px)] grid gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
        <h3 className="text-[min(1.75rem,9vw)]">{refuses.title}</h3>
        <ul className="marks no">
          {refuses.items.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Gets({ gets }: ServicePage) {
  return (
    <div className="wrap">
      <h2 className="rise">{gets.title}</h2>
      <ul className="marks mt-12 gap-x-14 text-[clamp(1.125rem,1.7vw,1.375rem)] font-semibold lg:grid-cols-2">
        {gets.items.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </div>
  );
}

function Runs({ runs, look }: ServicePage) {
  if (look.steps === "dishes")
    return (
      <div className="wrap">
        <h2 className="rise">{runs.title}</h2>
        <ol className="mt-16 grid gap-x-[clamp(20px,3vw,44px)] gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {runs.steps.map(({ name, text }, i) => (
            <li key={name} className="dish">
              <StepArt level={[18, 42, 68, 100][i]} strength={Math.min(1, 0.45 + i * 0.18)} />
              <div>
                <h3>{name}</h3>
                <p className="text-mut mt-2">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  return (
    <div className="wrap grid items-start gap-x-[clamp(32px,6vw,96px)] gap-y-12 lg:grid-cols-[minmax(min-content,1fr)_minmax(0,1fr)]">
      <h2 className="rise lg:sticky lg:top-28">{runs.title}</h2>
      <ol className="grid gap-11">
        {runs.steps.map(({ name, text }, i) => (
          <li key={name} className="grid grid-cols-[3.25rem_minmax(0,1fr)]">
            <span
              className="font-disp text-a11 text-[2.5rem] leading-[.9] font-bold"
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <div>
              <h3>{name}</h3>
              <p className="text-mut mt-2 max-w-[54ch]">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

type Stats = Awaited<ReturnType<typeof readStats>>;

function Proof({ proof, stats }: ServicePage & { stats: Stats }) {
  const drawn = proof.items.filter((item) => item.drawn).length;
  const sources = sourceLine(proof.items, stats);
  return (
    <div className="wrap">
      <div className="rise max-w-200">
        <h2>{proof.title}</h2>
        <p className="text-mut mt-5 max-w-[60ch] text-[1.125rem]">{proof.text}</p>
      </div>
      <div
        className={`works mt-14 grid gap-x-[clamp(28px,4vw,56px)] gap-y-14 ${drawn > 1 ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}
      >
        {proof.items.map(({ id, name, text, links, drawn }, i) => {
          const Art = drawn && art[id as keyof typeof art];
          return (
            <article
              key={name}
              className={Art ? (i ? undefined : "lead") : "border-a7 border-t-2 pt-5"}
            >
              {Art && (
                <div className="frame">
                  <Art />
                </div>
              )}
              <div>
                <h3 className="wrap-anywhere">
                  <PackageName name={name} />
                </h3>
                <p className="text-mut mt-2 max-w-[56ch]">{text}</p>
                {id && (
                  <CardFacts
                    numbers={stats.cards[id]}
                    sources={cards.find((card) => card.id === id)!.numbers}
                  />
                )}
                <div className="flex flex-wrap gap-x-6">
                  {links.map(({ label, url }) => (
                    <Out key={url} className="link wrap-anywhere" href={url}>
                      {label}
                    </Out>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {proof.scope && (
        <div className="mt-[clamp(48px,6vw,80px)] grid gap-x-[clamp(28px,4vw,56px)] gap-y-12 lg:grid-cols-2">
          {Object.entries(proof.scope).map(([place, { title, items }]) => (
            <div key={place} className="border-a7 border-t-2 pt-5">
              <h3>{title}</h3>
              <ul className={`marks mt-6 ${place === "out" ? "no" : ""}`}>
                {items.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {sources && <p className="text-mut mt-10 text-[.9375rem]">{sources}</p>}
    </div>
  );
}

function Price({ price }: ServicePage) {
  const [first, ...others] = price.paragraphs;
  return (
    <div className="wrap">
      <h2 className="rise max-w-200">{price.title}</h2>
      <div className="mt-10 grid gap-x-[clamp(32px,6vw,96px)] gap-y-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)]">
        <p className="max-w-[46ch] text-[clamp(1.25rem,2vw,1.625rem)] leading-[1.45] font-medium">
          {first}
        </p>
        <div className="grid content-start gap-5">
          {others.map((text) => (
            <p key={text} className="text-mut max-w-[54ch]">
              {text}
            </p>
          ))}
          <div className="mt-3">
            <CallLink url={bookingUrl} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Others({ page }: { page: ServicePage }) {
  return (
    <nav className="wrap" aria-labelledby="others">
      <h2 className="rise text-[min(max(1.75rem,3vw),9vw,2.5rem)]" id="others">
        Our other services
      </h2>
      <ul className="mt-10 grid gap-x-8 gap-y-4 lg:grid-cols-2">
        {servicePages
          .filter(({ id }) => id !== page.id)
          .map(({ id, name, path }) => {
            const Art = serviceArt[id];
            return (
              <li key={id}>
                <a className="other" href={path}>
                  <span className="round" aria-hidden="true">
                    <Art />
                  </span>
                  {name}
                </a>
              </li>
            );
          })}
      </ul>
    </nav>
  );
}

export default async function Service(props: Props) {
  const page = await find(props);
  const stats = await readStats();
  const parts = {
    builds: <Builds {...page} />,
    gets: <Gets {...page} />,
    runs: <Runs {...page} />,
    proof: <Proof {...page} stats={stats} />,
    price: <Price {...page} />,
    questions: <Questions {...page.questions} />,
  };
  // The first part must stand out from the top of the page.
  const bands = ["bg-a2", "", "bg-a3", "", "bg-a2", "", "bg-a3"];
  if (["dark", "left", "path"].includes(page.look.hero)) bands.unshift("");
  return (
    <main id="main" className="service">
      <JsonLd data={[service(page), breadcrumbs(page)]} />
      <Hero page={page} />
      {page.look.order.map((name, i) => (
        <section key={name} className={`band ${bands[i]}`}>
          {parts[name]}
        </section>
      ))}
      <section className={`band ${bands[page.look.order.length]}`}>
        <Others page={page} />
      </section>
      <section className="talk band bg-a9 text-on relative overflow-clip">
        <Disc className="text-a10 absolute right-[max(-3vw,-42px)] bottom-[-14vw] aspect-square h-auto w-[min(46vw,640px)]" />
        <div className="wrap relative">
          <h2 className="max-w-200">{page.ask.title}</h2>
          <p className="mt-6 max-w-[50ch] text-[1.1875rem]">{page.ask.text}</p>
          <div className="starts mt-9">
            <a className="btn light max-sm:w-full" href="/#contact">
              Write to us
            </a>
            {bookingUrl && (
              <Out href={bookingUrl} className="btn outline max-sm:w-full">
                Pick a time
              </Out>
            )}
          </div>
        </div>
      </section>
      <Live />
    </main>
  );
}
