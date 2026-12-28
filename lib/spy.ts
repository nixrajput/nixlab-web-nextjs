import { useEffect, useState } from "react";
import { opensHere } from "./clicks";
import { sections } from "./content";

/** A click on the place where the page already is starts no scroll. After this time in ms, none will come. */
const NO_SCROLL = 1000;
/**
 * The page rests after this time in ms without a scroll event. A browser with `scrollend` tells it sooner, but Firefox
 * leaves that event out at times. It gets more time, because a slow browser has gaps in a long scroll.
 */
const REST = 300;
const REST_AT_LAST = 1000;

const sectionOf = (element: Element | null) => element?.closest<HTMLElement>("section[id]") ?? null;

/** The id of the section that covers the line at 40 % of the window height, or null. */
export function useCurrentSection() {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const parts = Object.keys(sections).flatMap((id) => document.getElementById(id) ?? []);
    const covering = new Set<Element>();
    /** While the page scrolls to the target of a click, the sections on the way do not count. */
    let travelling = false;
    /** False until the first scroll event after a click, so the end of an older scroll does not count. */
    let moved = false;
    /** The page is at the target of a click. Its mark stays until the next scroll. */
    let arrived = false;
    let target: HTMLElement | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const look = () => {
      clearTimeout(timer);
      travelling = arrived = false;
      setCurrent(parts.findLast((part) => covering.has(part))?.id ?? null);
    };
    const arrive = () => {
      clearTimeout(timer);
      const page = document.documentElement;
      const gap = target
        ? target.getBoundingClientRect().top - parseFloat(getComputedStyle(page).scrollPaddingTop)
        : Infinity;
      const atEnd = scrollY + innerHeight > page.scrollHeight - 4;
      travelling = false;
      // On a very high window a short target does not reach the line. It stays marked all the same.
      if (Math.abs(gap) <= 8 || (atEnd && gap > 0)) arrived = true;
      else look();
    };
    const onScroll = () => {
      if (arrived) look();
      if (!travelling) return;
      moved = true;
      clearTimeout(timer);
      timer = setTimeout(arrive, "onscrollend" in window ? REST_AT_LAST : REST);
    };
    const onScrollEnd = () => {
      if (travelling && moved) arrive();
    };
    const onClick = (event: MouseEvent) => {
      if (!opensHere(event)) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href*='#']");
      if (!link || link.pathname !== location.pathname || link.host !== location.host) return;
      target = sectionOf(document.getElementById(link.hash.slice(1)));
      setCurrent(target?.id ?? null);
      travelling = true;
      arrived = false;
      moved = false;
      clearTimeout(timer);
      timer = setTimeout(arrive, NO_SCROLL);
    };
    /** The visitor scrolls, so the way to the target ends here. */
    const interrupt = () => {
      if (travelling) look();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries)
          if (isIntersecting) covering.add(target);
          else covering.delete(target);
        if (!travelling && !arrived) look();
      },
      { rootMargin: "-40% 0px -60% 0px" },
    );
    parts.forEach((part) => observer.observe(part));
    document.addEventListener("click", onClick);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("scrollend", onScrollEnd);
    addEventListener("wheel", interrupt, { passive: true });
    addEventListener("touchmove", interrupt, { passive: true });
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("click", onClick);
      removeEventListener("scroll", onScroll);
      removeEventListener("scrollend", onScrollEnd);
      removeEventListener("wheel", interrupt);
      removeEventListener("touchmove", interrupt);
    };
  }, []);

  return current;
}
