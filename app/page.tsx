import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { productArt } from "@/components/art/product-art";
import { projectArt } from "@/components/art/project-art";
import { StepArt } from "@/components/art/step-art";
import { Booking, CallLink } from "@/components/booking";
import { ContactForm } from "@/components/contact-form";
import { CardFacts } from "@/components/card-facts";
import { Count } from "@/components/count";
import { JsonLd } from "@/components/json-ld";
import { Live } from "@/components/live";
import { Disc } from "@/components/logo";
import { Out } from "@/components/out";
import { PackageName } from "@/components/package-name";
import { Pour } from "@/components/pour";
import { Questions } from "@/components/questions";
import { Reel } from "@/components/reel";
import { ServicePicker } from "@/components/service-picker";
import { Stage } from "@/components/stage";
import {
  about,
  bookingUrl,
  factTexts,
  hero,
  packages,
  placeLine,
  pricing,
  products,
  projects,
  promise,
  questions,
  site,
  steps,
  testimonials,
  titles,
  type Product,
} from "@/lib/content";
import { day, readStats } from "@/lib/stats";
import { organization, website } from "@/lib/structured-data";

export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: { canonical: "/", types: { "text/markdown": "/index.md" } },
};

/** Two big cards for our own tools, and three smaller ones for the packages. */
const tools = products.filter(({ numbers }) => !numbers.package);
const libraries = products.filter(({ numbers }) => numbers.package);

export default async function Home() {
  const stats = await readStats();
  const texts = factTexts(packages);
  const facts = [
    stats.downloads && {
      value: stats.downloads,
      text: texts.downloads,
    },
    stats.points && {
      value: stats.points,
      pair: true,
      text: texts.points,
    },
    stats.totalStars && {
      value: stats.totalStars,
      text: texts.stars,
    },
  ].filter((fact) => !!fact);
  const productCard = ({ id, text, command, link, numbers }: Product) => {
    const Art = productArt[id];
    return (
      // In the reel, "rise" would follow the reel and not the page.
      <article key={id} className={numbers.package ? undefined : "rise"}>
        <Art />
        <h3 className="mt-6">
          <PackageName name={id} />
        </h3>
        <p className="mt-2.5 max-w-[46ch]">{text}</p>
        <CardFacts numbers={stats.cards[id]} sources={numbers} />
        {command && (
          <code className="bg-ink text-bg mt-4.5 block w-fit max-w-full rounded-xl px-4.5 py-3 font-mono text-[.9375rem]/normal font-medium wrap-anywhere">
            {command}
          </code>
        )}
        <Out className="link" href={link.url}>
          {link.label}
        </Out>
      </article>
    );
  };
  const registries = [...new Set(stats.packages.map((item) => item.registry))].sort().reverse();

  return (
    <main id="main">
      <JsonLd data={[organization, website]} />

      <section className="hero">
        <div className="hero-in">
          <div className="wrap say">
            <h1>
              {hero.lines.map((line) => (
                <span key={line} className="block">
                  {line}{" "}
                </span>
              ))}
            </h1>
            <p className="text-mut">{hero.text}</p>
            <div className="starts">
              <a className="btn" href="#contact">
                Start a project
              </a>
              <a className="btn line" href="#work">
                See our work
              </a>
            </div>
          </div>
          <Stage />
        </div>
      </section>

      {facts.length > 0 && (
        <section className="border-ink border-t-2" aria-label="Open source in numbers">
          <dl className="wrap grid gap-8 py-8.5 max-sm:gap-5.5 sm:auto-cols-fr sm:grid-flow-col">
            {facts.map((fact) => (
              <div key={fact.text} className="flex flex-col-reverse justify-end">
                <dt className="text-mut max-w-[30ch]">{fact.text}</dt>
                <dd className="font-disp text-[min(clamp(1.875rem,3.6vw,3.25rem),14vw)] leading-[1.1] font-[750] tracking-[-.02em] [font-stretch:125%] tabular-nums">
                  <Count value={fact.value} pair={fact.pair} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <Pour text={promise} />

      <section className="band bg-a2" id="services">
        <div className="wrap">
          <h2 className="rise">{titles.services}</h2>
          <ServicePicker />
        </div>
      </section>

      <section className="band" id="work">
        <Reel
          item="project"
          heading={
            <div className="rise max-w-190">
              <h2>{titles.work}</h2>
              <p className="text-mut mt-4.5 max-w-[58ch] text-[1.125rem]">{titles.workText}</p>
            </div>
          }
        >
          {projects.map(({ id, name, text, link, numbers }) => {
            const Art = projectArt[id];
            return (
              <article key={id}>
                <div className="scene">
                  <Art />
                </div>
                <h3 className="mt-5.5 text-[min(1.75rem,9vw)]">{name}</h3>
                <p className="text-mut mt-1.5 max-w-[56ch]">{text}</p>
                <CardFacts numbers={stats.cards[id]} sources={numbers} />
                <Out className="link" href={link.url}>
                  {link.label}
                  <span className="sr-only">
                    {link.label === "Read the code" ? " of " : ": "}
                    {name}
                  </span>
                </Out>
              </article>
            );
          })}
        </Reel>
      </section>

      <section className="band bg-a3" id="products">
        <div className="wrap">
          <h2 className="rise">{titles.products}</h2>
          <div className="mt-14 grid gap-[clamp(32px,6vw,88px)] lg:grid-cols-2">
            {tools.map(productCard)}
          </div>
        </div>
        <Reel item="package" className="trio">
          {libraries.map(productCard)}
        </Reel>
        <div className="wrap">
          {stats.packages.length > 0 && (
            <div className="mt-[clamp(64px,8vw,104px)] grid gap-[clamp(24px,5vw,72px)] lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
              <div>
                <h3 className="text-[min(1.75rem,9vw)]">{titles.packages}</h3>
                <p className="text-mut mt-3">
                  Downloads in the last 30 days, read from {registries.join(" and ")}
                  {stats.readOn && ` on ${day(stats.readOn)}`}.
                </p>
              </div>
              <ul className="bars">
                {stats.packages.map(({ name, url, downloads }) => {
                  const width = Math.max((downloads / stats.packages[0].downloads) * 100, 1.5);
                  return (
                    <li
                      key={name}
                      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 py-2.5"
                    >
                      <Out
                        className="-my-3.5 py-3.5 font-[650] wrap-anywhere underline underline-offset-4"
                        href={url}
                      >
                        {name}
                      </Out>
                      <b className="tabular-nums">
                        <Count value={downloads} />
                      </b>
                      <i style={{ "--w": `${width}%` } as CSSProperties} />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section className="band" id="process">
        <div className="wrap">
          <h2 className="rise">{titles.process}</h2>
          <ol className="mt-16 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4 lg:gap-[clamp(20px,3vw,44px)]">
            {steps.map((step, i) => (
              <li key={step.name} className="rise">
                <StepArt level={step.level} strength={Math.min(1, 0.45 + i * 0.18)} />
                <h3 className="mt-6">{step.name}</h3>
                <p className="text-mut mt-2">{step.text}</p>
                <p className="text-mut mt-2">
                  <b className="text-ink font-[650]">You leave with {step.result}.</b>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band bg-a2" id="pricing">
        <div className="wrap">
          <h2 className="rise">{pricing.title}</h2>
          <ul className="mt-14 mb-12 grid gap-[clamp(32px,4vw,56px)] lg:grid-cols-3">
            {pricing.parts.map(({ price, subject, text }) => (
              <li key={price} className="border-a7 border-t-2 pt-5">
                <p className="font-disp text-a11 text-[clamp(1.75rem,3.1vw,2.75rem)] leading-[1.1] font-bold tracking-[-.01em]">
                  {price}
                </p>
                <h3 className="mt-3">{subject}</h3>
                <p className="text-mut mt-2 max-w-[44ch]">{text}</p>
              </li>
            ))}
          </ul>
          <CallLink url={bookingUrl} />
        </div>
      </section>

      <section className="on-dark band bg-deep text-deepink" id="about">
        <div className="wrap">
          <div className="rise grid gap-x-[clamp(32px,7vw,112px)] gap-y-6.5 lg:grid-cols-[minmax(min-content,1fr)_minmax(0,1fr)]">
            <h2>{about.title}</h2>
            <div className="grid content-start gap-6.5">
              {about.paragraphs.map((text) => (
                <p
                  key={text}
                  className="max-w-[54ch] text-[clamp(1.125rem,1.7vw,1.375rem)] leading-[1.55]"
                >
                  {text}
                </p>
              ))}
            </div>
          </div>
          <dl className="mt-[clamp(40px,6vw,80px)] grid gap-x-[clamp(24px,4vw,56px)] lg:grid-cols-3">
            {about.facts.map(({ name, value }) => (
              <div key={name} className="border-deepline border-t py-4.5">
                <dt className="text-deepmut text-[.9375rem]">{name}</dt>
                <dd className="text-[1.1875rem] font-semibold">{value}</dd>
              </div>
            ))}
            {stats.downloads && stats.readOn && (
              <div className="border-deepline border-t py-4.5">
                <dt className="text-deepmut text-[.9375rem]">Downloads of our packages</dt>
                <dd className="text-[1.1875rem] font-semibold">
                  {stats.downloads.toLocaleString("en")} in the last 30 days, read from pub.dev and
                  npm on {day(stats.readOn)}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="band">
          <div className="wrap">
            <h2 className="rise">What clients say</h2>
            <div className="mt-13 grid gap-6 lg:grid-cols-[1.3fr_1fr_1fr]">
              {testimonials.map(({ quote, name, role, company }) => (
                <figure
                  key={name}
                  className="border-n8 text-mut flex flex-col justify-between gap-12 rounded-[28px] border-2 p-8 text-xl/[1.45] first:text-[clamp(1.375rem,2.3vw,1.875rem)]/[1.3] max-lg:min-h-50 lg:min-h-75"
                >
                  <blockquote>{quote}</blockquote>
                  <figcaption className="text-[.9375rem]/[1.6]">
                    {name}, {role}, {company}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="band">
        <Questions title={titles.questions} items={questions} />
      </section>

      <section className="talk band bg-a9 text-on relative overflow-clip" id="contact">
        <Disc className="text-a10 absolute bottom-[-12vw] left-[max(-3vw,-42px)] aspect-square h-auto w-[min(46vw,640px)]" />
        <div className="wrap relative grid gap-[clamp(40px,7vw,112px)] lg:grid-cols-2">
          <div>
            <h2>{titles.contact}</h2>
            <Booking url={bookingUrl} />
            <dl className="mt-10 grid gap-5">
              <div>
                <dt className="text-[.9375rem]">Email</dt>
                <dd className="text-xl/[1.6] font-[650]">
                  <a className="py-3 wrap-anywhere underline" href={`mailto:${site.email}`}>
                    {site.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[.9375rem]">Place</dt>
                <dd className="text-xl/[1.6] font-[650]">{placeLine}</dd>
              </div>
            </dl>
          </div>
          <ContactForm />
        </div>
      </section>
      <Live />
    </main>
  );
}
