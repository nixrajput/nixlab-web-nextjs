"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { opensHere } from "@/lib/clicks";
import { sections } from "@/lib/content";
import { isCalm } from "@/lib/look";

/** The same links in the same order in the bar and in the phone menu. */
const links = Object.entries(sections);

/** Speeds of the springs in 1/s. The front edge settles in about 0.25 s, the back edge in about 0.42 s. */
const FRONT = 26;
const BACK = 16;
/** How much the pill gives way at full speed, on each side along its way. */
const FLAT = 5;
/** Half the width of the drop that the pill grows from. */
const DROP = 14;
/** The words of an opening menu come in first, then the pill. */
const AFTER_WORDS = 380;

type Spring = { at: number; goal: number; speed: number; pull: number };

/** One step of a critically damped spring: no overshoot, and the same at every frame rate. */
function step(spring: Spring, time: number) {
  const { goal, pull } = spring;
  const distance = spring.at - goal;
  const push = spring.speed + pull * distance;
  const fade = Math.exp(-pull * time);
  spring.at = goal + (distance + push * time) * fade;
  spring.speed = (spring.speed - pull * push * time) * fade;
  const rests = Math.abs(spring.at - goal) < 0.1 && Math.abs(spring.speed) < 4;
  if (rests) Object.assign(spring, { at: goal, speed: 0 });
  return rests;
}

const rush = (a: Spring, b: Spring) =>
  FLAT * (1 - Math.exp(-Math.max(Math.abs(a.speed), Math.abs(b.speed)) / 1200));

/** Moves the pill to a word, or takes it away for null. It can turn round at any moment. */
function pillOf(nav: HTMLElement, pill: HTMLElement) {
  const spring = (): Spring => ({ at: 0, goal: 0, speed: 0, pull: FRONT });
  const [left, right, top, bottom] = [spring(), spring(), spring(), spring()];
  const edges = [left, right, top, bottom];
  let shown = false;
  let frame = 0;
  let last = 0;

  const paint = () => {
    // Without this, Safari draws a hairline where the pill was.
    if (!shown && bottom.at - top.at < 2) {
      pill.style.clipPath = "inset(50%)";
      return;
    }
    const [x, y] = [rush(top, bottom), rush(left, right)];
    const sides = [
      top.at + y,
      nav.offsetWidth - right.at + x,
      nav.offsetHeight - bottom.at + y,
      left.at + x,
    ];
    const [width, height] = [
      nav.offsetWidth - sides[1] - sides[3],
      nav.offsetHeight - sides[0] - sides[2],
    ];
    // With a radius of half the height or more, Safari draws square corners at some sizes.
    const round = Math.max(0, Math.min(width, height) / 2 - 0.1);
    pill.style.clipPath = `inset(${sides.map((side) => `${side}px`).join(" ")} round ${round}px)`;
  };
  const tick = (now: number) => {
    // The first frame can be older than the event that started the move.
    const time = Math.min(Math.max(now - last, 0), 50) / 1000;
    last = now;
    const rests = edges.map((edge) => step(edge, time));
    paint();
    frame = rests.every(Boolean) ? 0 : requestAnimationFrame(tick);
  };
  /** Sends two opposite edges to their goals. The one in front is faster. */
  const send = (low: Spring, high: Spring, from: number, to: number) => {
    const way = from + to - low.at - high.at;
    low.pull = shown && way > 1 ? BACK : FRONT;
    high.pull = shown && way < -1 ? BACK : FRONT;
    [low.goal, high.goal] = [from, to];
  };

  return {
    move(link: HTMLElement | null, jump = false) {
      if (link) {
        const word = link.firstElementChild as HTMLElement;
        const [x, y] = [word.offsetLeft, word.offsetTop];
        const [width, height] = [word.offsetWidth, word.offsetHeight];
        if (!shown && bottom.at - top.at < 2) {
          left.at = x + width / 2 - DROP;
          right.at = x + width / 2 + DROP;
          top.at = bottom.at = y + height / 2;
        }
        send(left, right, x, x + width);
        send(top, bottom, y, y + height);
        shown = true;
      } else {
        const [x, y] = [(left.goal + right.goal) / 2, (top.goal + bottom.goal) / 2];
        shown = false;
        send(left, right, x - DROP, x + DROP);
        send(top, bottom, y, y);
      }
      if (jump || isCalm()) {
        cancelAnimationFrame(frame);
        frame = 0;
        for (const edge of edges) Object.assign(edge, { at: edge.goal, speed: 0 });
        paint();
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    stop: () => cancelAnimationFrame(frame),
  };
}

type Props = {
  current: string | null;
  label: string;
  className: string;
  /** False while the links are out of sight. The pill comes back after the words. */
  open?: boolean;
};

/** Links with one pill. It marks the section in view and flows to the link under the mouse, the finger or the focus. */
export function Nav({ current, label, className, open = true }: Props) {
  const nav = useRef<HTMLElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const settle = useRef<{ go: (jump?: boolean) => void; mark: () => void; hide: () => void }>(null);

  useEffect(() => {
    const box = nav.current!;
    const mover = pillOf(box, pill.current!);
    let awake = true;
    let pointed: HTMLElement | null = null;
    let focused: HTMLElement | null = null;
    /** After a click the pill stays, until the mark of the section has moved too. */
    let picked: HTMLElement | null = null;
    /** Where the mouse was at that click. While the page scrolls, a browser reports a resting mouse again. */
    let rest: { x: number; y: number } | null = null;
    const linkOf = (target: EventTarget | null) => {
      const link = (target as Element | null)?.closest<HTMLElement>("a") ?? null;
      return box.contains(link) ? link : null;
    };

    const go = (jump?: boolean) => {
      const marked = box.querySelector<HTMLElement>("[aria-current]");
      if (awake) mover.move(pointed ?? picked ?? focused ?? marked, jump);
    };
    const point = (event: PointerEvent) => {
      if (rest && Math.hypot(event.clientX - rest.x, event.clientY - rest.y) < 1) return;
      rest = null;
      // A finger keeps its first link as the target, so look at what is below it now.
      const link = linkOf(
        event.pointerType === "mouse"
          ? event.target
          : document.elementFromPoint(event.clientX, event.clientY),
      );
      if (!link || link === pointed) return;
      pointed = link;
      go();
    };
    const leave = () => {
      pointed = null;
      go();
    };
    const pick = (event: MouseEvent) => {
      if (!opensHere(event)) return;
      picked = linkOf(event.target);
      pointed = null;
      rest = { x: event.clientX, y: event.clientY };
      go();
    };
    const focus = (event: FocusEvent) => {
      const link = linkOf(event.target);
      focused = event.type === "focusin" && link?.matches(":focus-visible") ? link : null;
      go();
    };
    /** From the back/forward cache, the page comes back as it was when the visitor left it by a link. */
    const comeBack = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      picked = pointed = null;
      go(true);
    };
    const pointing = ["pointerover", "pointerdown", "pointermove"] as const;
    for (const type of pointing) box.addEventListener(type, point);
    box.addEventListener("pointerleave", leave);
    box.addEventListener("click", pick);
    box.addEventListener("focusin", focus);
    box.addEventListener("focusout", focus);
    addEventListener("pageshow", comeBack);
    const observer = new ResizeObserver(() => go(true));
    observer.observe(box);
    settle.current = {
      go: (jump) => {
        awake = true;
        go(jump);
      },
      mark: () => {
        picked = null;
        go();
      },
      hide: () => {
        awake = false;
        picked = null;
        mover.move(null, true);
      },
    };
    return () => {
      mover.stop();
      observer.disconnect();
      for (const type of pointing) box.removeEventListener(type, point);
      box.removeEventListener("pointerleave", leave);
      box.removeEventListener("click", pick);
      box.removeEventListener("focusin", focus);
      box.removeEventListener("focusout", focus);
      removeEventListener("pageshow", comeBack);
    };
  }, []);

  useEffect(() => settle.current?.mark(), [current]);
  useEffect(() => {
    if (!open) return;
    // Hidden at the start of an opening, not at the end of a closing: then it goes away with the menu.
    settle.current?.hide();
    const timer = setTimeout(() => settle.current?.go(), isCalm() ? 0 : AFTER_WORDS);
    return () => clearTimeout(timer);
  }, [open]);

  const order = (i: number) => ({ "--i": i }) as CSSProperties;
  return (
    <nav ref={nav} aria-label={label} className={`links ${className}`}>
      {links.map(([id, name], i) => (
        <a key={id} href={`/#${id}`} aria-current={current === id || undefined}>
          <span style={order(i)}>{name}</span>
        </a>
      ))}
      {/* The same words in the colours of the pill. Its clip-path is the pill. */}
      <span ref={pill} className="pill" aria-hidden="true">
        {links.map(([id, name], i) => (
          <span key={id}>
            <span style={order(i)}>{name}</span>
          </span>
        ))}
      </span>
    </nav>
  );
}
