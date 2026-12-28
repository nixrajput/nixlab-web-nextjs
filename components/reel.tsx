"use client";

import {
  Children,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { isCalm } from "@/lib/look";

type Props = {
  /** What it shows: "project" gives "Next project" and "Projects, scrolls sideways". */
  item: string;
  heading?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Cards in a row that scrolls sideways. Where all of them fit, it is a plain row. */
export function Reel({ item, heading, className = "", children }: Props) {
  const reel = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [at, setAt] = useState(0);
  /** Where a tap sends the row, until it rests. The next tap counts from here. */
  const goal = useRef<number>(null);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const box = reel.current!;
    const look = () => {
      clearTimeout(rest.current);
      rest.current = setTimeout(() => (goal.current = null), 500);
      const end = box.scrollLeft + box.clientWidth > box.scrollWidth - 2;
      const [first, second] = box.children as HTMLCollectionOf<HTMLElement>;
      const step = second.offsetLeft - first.offsetLeft;
      setAtStart(box.scrollLeft < 2);
      setAtEnd(end);
      // The last card may not reach the left side.
      setAt(end ? box.children.length - 1 : Math.round(box.scrollLeft / step));
    };
    box.addEventListener("scroll", look, { passive: true });
    const observer = new ResizeObserver(look);
    observer.observe(box);
    return () => {
      box.removeEventListener("scroll", look);
      observer.disconnect();
      clearTimeout(rest.current);
    };
  }, []);

  const step = (direction: 1 | -1) => {
    const box = reel.current!;
    const [first, second] = box.children as HTMLCollectionOf<HTMLElement>;
    const width = second.offsetLeft - first.offsetLeft;
    // The last card may not reach the left side, so the row can rest between two cards.
    const from = (goal.current ?? box.scrollLeft) / width;
    const card = direction > 0 ? Math.floor(from + 0.05) + 1 : Math.ceil(from - 0.05) - 1;
    const left = Math.min(Math.max(card * width, 0), box.scrollWidth - box.clientWidth);
    // An earlier movement must not end this one.
    clearTimeout(rest.current);
    goal.current = left;
    box.scrollTo({ left, behavior: isCalm() ? "auto" : "smooth" });
  };
  /** Not every browser brings the card of a focused link into view. A click must not move it away from the mouse. */
  const onFocus = ({ target, currentTarget }: FocusEvent) => {
    const card = target.closest("article");
    if (!card || !target.matches(":focus-visible")) return;
    const { left, right } = card.getBoundingClientRect();
    if (left >= 0 && right <= innerWidth) return;
    const start = parseFloat(getComputedStyle(currentTarget).scrollPaddingLeft) || 0;
    currentTarget.scrollBy({ left: left - start, behavior: isCalm() ? "auto" : "smooth" });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  };
  const scrolls = !(atStart && atEnd);
  const name = `${item[0].toUpperCase()}${item.slice(1)}s`;
  const arrow = (direction: 1 | -1) => (
    <button
      type="button"
      className="border-ink hover:bg-ink hover:text-bg aria-disabled:border-n9 aria-disabled:text-n9 size-13 flex-none rounded-full border-2 text-[1.375rem] leading-none aria-disabled:cursor-default aria-disabled:bg-transparent"
      aria-label={`${direction < 0 ? "Previous" : "Next"} ${item}`}
      aria-disabled={direction < 0 ? atStart : atEnd}
      onClick={() => step(direction)}
    >
      {direction < 0 ? "←" : "→"}
    </button>
  );

  return (
    <>
      {heading && (
        <div className="wrap flex flex-wrap items-end justify-between gap-8">
          {heading}
          <div className="arrows ml-auto flex gap-2.5 max-sm:hidden">
            {arrow(-1)}
            {arrow(1)}
          </div>
        </div>
      )}
      <div
        ref={reel}
        className={`reel ${className}`}
        tabIndex={scrolls ? 0 : undefined}
        role="region"
        aria-label={scrolls ? `${name}, scrolls sideways` : name}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onPointerDown={() => (goal.current = null)}
      >
        {children}
      </div>
      {/* On a phone the buttons are below the cards. A row without a heading has no other place for them. */}
      <div
        className={`row-end arrows wrap mt-5 flex items-center justify-between gap-4 ${heading ? "sm:hidden" : "lg:hidden"}`}
        hidden={!scrolls}
      >
        {arrow(-1)}
        <p className="spots" aria-live="polite">
          {Children.map(children, (_, i) => (
            <i className={i === at ? "on" : undefined} />
          ))}
          <span className="sr-only">
            {at + 1} of {Children.count(children)}
          </span>
        </p>
        {arrow(1)}
      </div>
    </>
  );
}
