"use client";

import { useEffect, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Look } from "@/components/look";
import { Nav } from "@/components/nav";
import { Out } from "@/components/out";
import { opensHere } from "@/lib/clicks";
import { site } from "@/lib/content";
import { isCalm } from "@/lib/look";

/** The time for the pill to reach the tapped link before the menu closes. */
const PICK = 300;
/** After this time the disc, the words and the pill are in place, and after the second one the disc is gone. */
const OPENED = 1000;
const CLOSED = 400;

/** True after a key, false after a tap or a click: only the keyboard needs to see where the focus is. */
let byKeys = false;
const quiet = () => document.querySelector("[data-quiet]")?.removeAttribute("data-quiet");
function focusOn(selector: string) {
  const element = document.querySelector<HTMLElement>(selector)!;
  quiet();
  element.toggleAttribute("data-quiet", !byKeys);
  element.focus({ preventScroll: true });
}

let sleep: ReturnType<typeof setTimeout> | undefined;
/**
 * Takes the page behind the menu out of reach, or gives it back. It makes the browser style the whole page again,
 * which costs several frames on a phone. So it waits until nothing moves. Until then the header catches every tap.
 */
function setAsleep(asleep: boolean) {
  clearTimeout(sleep);
  const apply = () => {
    for (const part of document.querySelectorAll<HTMLElement>("body > :not(header, script)"))
      part.inert = asleep;
  };
  if (isCalm()) apply();
  else sleep = setTimeout(apply, asleep ? OPENED : CLOSED);
}

function Face({ open }: { open: boolean }) {
  return (
    <>
      <span className="lines" aria-hidden="true">
        <i />
        <i />
      </span>
      <span className="label">
        <span aria-hidden={open}>Menu</span>
        <span aria-hidden={!open}>Close</span>
      </span>
    </>
  );
}

type Props = { open: boolean; setOpen: (open: boolean) => void };

export function MenuButton({ open, setOpen }: Props) {
  return (
    <>
      <button
        type="button"
        className="menu-button"
        aria-expanded={open}
        aria-controls="menu"
        onClick={() => setOpen(!open)}
      >
        <Face open={open} />
      </button>
      {/* Without JavaScript, the address opens and closes the menu, see `#menu:target` in globals.css. */}
      <noscript>
        <a href="#menu" className="menu-button">
          Menu
        </a>
        <a href="#main" className="menu-button">
          Close
        </a>
      </noscript>
    </>
  );
}

/**
 * The menu of small windows: a disc that grows out of the button until it fills the screen.
 * It lies over the bar and has a white copy of it, so the bar changes its colours exactly at the edge of the disc.
 * Taps on that copy fall through to the real bar.
 */
export function Menu({
  open,
  setOpen,
  current,
  logo,
}: Props & { current: string | null; logo: ReactNode }) {
  const inside = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** True while the browser history has a step for the open menu, so the Back button closes it. */
  const step = useRef(false);

  // Not after the paint, because the page has to scroll again before a link in the menu can go to its section.
  useLayoutEffect(() => {
    if (!open) return;
    const page = document.documentElement;
    page.dataset.locked = "";
    setAsleep(true);
    history.pushState(null, "");
    step.current = true;

    const wide = matchMedia("(width >= 58.8125rem)");
    const close = () => setOpen(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const onBack = () => {
      step.current = false;
      close();
    };
    addEventListener("popstate", onBack);
    wide.addEventListener("change", close);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer.current);
      delete page.dataset.locked;
      setAsleep(false);
      removeEventListener("popstate", onBack);
      if (step.current) history.back();
      step.current = false;
      wide.removeEventListener("change", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  // Later than the other effect, because React puts the focus back when it changes the page.
  useEffect(() => {
    if (!open) return;
    focusOn(!byKeys ? "#menu" : current ? "#menu [aria-current]" : "#menu nav a");
    return () => focusOn("header button.menu-button");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only an opening or a closing moves the focus
  }, [open]);

  useEffect(() => {
    const onKey = () => {
      byKeys = true;
      quiet();
    };
    const onPointer = () => {
      byKeys = false;
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);

  // A finger may slide over the links only where it does not have to scroll them.
  useEffect(() => {
    const box = inside.current!;
    // Not scrollHeight, because the parts of a closed menu are shifted.
    const observer = new ResizeObserver(() => {
      const end = box.offsetTop + box.clientHeight;
      const parts = [...box.children] as HTMLElement[];
      const scrolls = parts.some((part) => part.offsetTop + part.offsetHeight > end);
      box.toggleAttribute("data-scrolls", scrolls);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const pick = (event: MouseEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>("a[href^='/#']");
    if (!link || !open || !opensHere(event)) return;
    event.preventDefault();
    const leave = () => {
      // The section takes the step of the menu, so Back leads from it to the place before.
      step.current = false;
      flushSync(() => setOpen(false));
      location.replace(link.href);
    };
    clearTimeout(timer.current);
    if (isCalm() || !link.closest("nav")) leave();
    else timer.current = setTimeout(leave, PICK);
  };

  return (
    <div id="menu" tabIndex={-1} onClick={pick}>
      <div className="top-bar" aria-hidden="true">
        <span className="logo">{logo}</span>
        <span className="menu-button">
          <Face open={open} />
        </span>
      </div>
      <div ref={inside} className="menu-in">
        <Nav current={current} label="Menu" className="menu-links" open={open} />
        <div className="menu-end">
          <a href="/#contact" className="btn">
            Start a project
          </a>
          <Look />
          <div className="social">
            {site.social.map(({ name, url }) => (
              <Out key={name} href={url}>
                {name}
              </Out>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
