import type { ReactNode } from "react";

type Props = { href: string; className?: string; children: ReactNode };

/** A link to another site. It opens in a new tab, so ours stays open, and it says so. */
export function Out({ href, className, children }: Props) {
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
      <svg className="away" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M2.5 9.5l7-7M4 2.5h5.5V8" />
      </svg>
    </a>
  );
}
