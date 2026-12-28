import { Count } from "@/components/count";
import { cardFacts } from "@/lib/card-facts";
import type { Sources } from "@/lib/content";
import type { CardNumbers } from "@/lib/stats";

type Props = { numbers: CardNumbers; sources: Sources };

/** One line with the numbers of a project or product. Without a number there is no line. */
export function CardFacts({ numbers, sources }: Props) {
  const facts = cardFacts(numbers, sources);
  if (!facts.length) return null;
  return (
    <ul className="facts tabular-nums">
      {facts.map(({ value, label, source }) => (
        <li key={label}>
          <b>
            <Count value={value} />
          </b>{" "}
          {label} <span className="sr-only">{source}</span>
        </li>
      ))}
    </ul>
  );
}
