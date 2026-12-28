import type { Question } from "@/lib/content";

type Props = { title: string; items: Question[] };

/** Questions that open without JavaScript. The answers are in the page all the time. */
export function Questions({ title, items }: Props) {
  return (
    <div className="wrap grid items-start gap-x-[clamp(32px,6vw,96px)] gap-y-12 lg:grid-cols-[minmax(min-content,.8fr)_minmax(0,1.2fr)]">
      <h2 className="rise lg:sticky lg:top-28">{title}</h2>
      <div className="asked">
        {items.map(({ question, answer }) => (
          <details key={question}>
            <summary>
              <h3>{question}</h3>
              <i aria-hidden="true" />
            </summary>
            <p className="max-w-[60ch] pb-7">{answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
