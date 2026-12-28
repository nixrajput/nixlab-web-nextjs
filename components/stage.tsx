"use client";

import { StageArt } from "@/components/art/stage-art";
import { stage as text } from "@/lib/content";
import { isCalm, onLook } from "@/lib/look";
import { useEffect, useRef, useState } from "react";

/** The lens: x, y and radius in percent of the stage. */
type Lens = [x: number, y: number, radius: number];

const MOBILE = 0;
const BACKEND = 1;
const WEB = 2;
const ALL = 3;
const LENSES: Lens[] = [
  [74, 56, 29],
  [41, 81, 22],
  [41, 37, 34],
  [50, 50, 48.5],
];
/** The phone, the API box and the browser window: left, top, right and bottom in percent of the stage. */
const PARTS = [
  [59.5, 28.2, 88.4, 84.7],
  [25, 71.6, 53.9, 91.3],
  [7.9, 15.8, 81.6, 62.9],
];
/** The last moment of the order: placed, stored and shown in the web app. */
const DONE = 5;
/** Each scene has the time it takes, and its moments: when each one starts, and its number. */
const STORY: { view: number; time: number; moments: [at: number, moment: number][] }[] = [
  { view: ALL, time: 3600, moments: [[0, DONE]] },
  {
    view: MOBILE,
    time: 3000,
    moments: [
      [0, 0],
      [1200, 1],
      [1650, 2],
    ],
  },
  { view: BACKEND, time: 2800, moments: [[0, 3]] },
  {
    view: WEB,
    time: 3200,
    moments: [
      [0, 4],
      [850, DONE],
    ],
  },
];
const LENGTH = STORY.reduce((sum, { time }) => sum + time, 0);
const TRAVEL = 900;
/** One percent of the drawing in its own units. In percent, Safari moves an SVG part to another place. */
const UNIT = 7.6;
/** The sketch draws itself and the lens opens before the story starts. */
const INTRO = 900;
/** The least space between the lens and the side of the window, in percent of the stage. The ring needs it. */
const RING = 1.5;
/** The story starts when this part of the drawing is on the screen, and rests when less than the second part is. */
const SHOWN = 0.6;
const HIDDEN = 0.15;

/** The radius of the lens under the mouse, and how fast it follows, in 1/s. */
const NEAR = 30;
/** The lens never goes lower than this, so it does not cover the line. That is also its place for the backend. */
const LOWEST = LENSES[BACKEND][1] + LENSES[BACKEND][2];
const FOLLOW = 10.5;
/**
 * The line under the drawing names the part below the lens. It changes when another part is closer by CLOSER percent
 * of the stage, or when the lens has been in it for HOLD ms, more than EDGE percent away from the border.
 */
const CLOSER = 2.5;
const HOLD = 120;
const EDGE = 1.5;
/** Where the story goes on after the mouse has left: the lens has a moment to open, then the full view rests. */
const AGAIN = 1000;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const mix = (from: Lens, to: Lens, part: number) =>
  from.map((start, i) => start + (to[i] - start) * part) as Lens;

/** How far a point is inside a part, or how far away from it, as a negative number. */
function depthIn([left, top, right, bottom]: number[], [x, y]: Lens) {
  const [across, down] = [Math.min(x - left, right - x), Math.min(y - top, bottom - y)];
  const inside = Math.min(across, down);
  return inside >= 0 ? inside : -Math.hypot(Math.min(across, 0), Math.min(down, 0));
}

/** The scene, its moment and the lens at a time of the story. */
function sceneAt(clock: number) {
  let time = Math.max(0, clock) % LENGTH;
  let i = 0;
  while (time >= STORY[i].time) time -= STORY[i++].time;
  const { view, moments } = STORY[i];
  // In the first scene of all, the lens is already there.
  const before = LENSES[clock < TRAVEL ? view : STORY.at(i - 1)!.view];
  const part = ease(Math.min(1, time / TRAVEL));
  return {
    view,
    lens: mix(before, LENSES[view], part),
    moment: moments.findLast(([at]) => time >= at)![1],
  };
}

/** One order runs through the app, the backend and the web app. The CSS classes s0 to s5 are its moments. */
export function Stage() {
  const drawing = useRef<HTMLDivElement>(null);
  const [{ view, moment }, setScene] = useState({ view: ALL, moment: DONE });

  useEffect(() => {
    const box = drawing.current!;
    const real = box.querySelector<SVGElement>(".real")!;
    const rims = box.querySelectorAll<SVGElement>(".rim-back circle, .rim");
    let clock = -INTRO;
    let last: number | null = null;
    let frame = 0;
    let shown = false;
    let at = LENSES[ALL];
    let mouse: Lens | null = null;
    /** The place that the lens comes back from after the mouse has left. */
    let left: Lens | null = null;
    /** The part that is closest to the lens, and since how many ms. */
    let near = ALL;
    let held = 0;
    let scene = { view: ALL, moment: DONE };
    /** The CSS animations and transitions that stopped halfway. */
    let halted: Animation[] = [];
    /** The side of the window, in percent of the stage. On a phone, the lens on the app would reach past it. */
    let side = Infinity;

    const move = (lens: Lens) => {
      if (lens.every((n, i) => n === at[i])) return;
      at = lens;
      const [x, y, radius] = lens.map((n) => Number(n.toFixed(3)));
      real.style.clipPath = `circle(${radius}% at ${x}% ${y}%)`;
      for (const rim of rims)
        rim.style.transform = `translate(${x * UNIT}px, ${y * UNIT}px) scale(${radius / 50})`;
    };
    const show = (view: number, moment: number) => {
      if (view === scene.view && moment === scene.moment) return;
      scene = { view, moment };
      setScene(scene);
    };
    const name = (time: number) => {
      const depths = PARTS.map((part) => depthIn(part, at));
      const away = depths.map((depth) => Math.max(0, -depth));
      // The phone lies over the browser window, so it comes first where the lens is in both.
      const best = away.indexOf(Math.min(...away));
      held = best === near ? held + time : 0;
      near = best;
      if (best === scene.view) return;
      const now = away[scene.view] ?? Infinity;
      const inside = !away[best] && Math.max(depths[best], now) > EDGE;
      const closer = now < Infinity && now - away[best] > CLOSER;
      if (closer || (held >= HOLD && (inside || now === Infinity))) show(best, DONE);
    };
    const paint = () => {
      const { lens, view, moment } = sceneAt(clock);
      lens[0] = Math.min(lens[0], side - RING - lens[2]);
      const back = left && (clock - AGAIN) / TRAVEL;
      if (back && back >= 1) left = null;
      move(left ? mix(left, lens, ease(Math.max(0, back!))) : lens);
      show(view, moment);
    };
    const tick = (now: number) => {
      const time = Math.max(0, now - (last ?? now));
      last = now;
      frame = requestAnimationFrame(tick);
      if (mouse) {
        move(mix(at, mouse, 1 - Math.exp((-FOLLOW * time) / 1000)));
        name(time);
      } else {
        clock += time;
        paint();
        update();
      }
    };
    const update = () => {
      const wants = shown || mouse || left;
      const plays = !!wants && !document.hidden && !isCalm();
      if (plays === !!frame) return;
      if (plays) {
        halted.forEach((animation) => animation.play());
        halted = [];
        last = null;
        frame = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        halted = box
          .closest(".stage")!
          .getAnimations({ subtree: true })
          .filter(({ playState }) => playState === "running");
        halted.forEach((animation) => animation.pause());
      }
    };
    /** Without animations the drawing shows the finished order. */
    const look = () => {
      update();
      if (!isCalm()) return;
      halted = [];
      mouse = left = null;
      clock = 0;
      paint();
    };
    const follow = (event: PointerEvent) => {
      // While the lens opens for the first time, its CSS animation has the lead.
      if (event.pointerType !== "mouse" || isCalm() || real.getAnimations().length) return;
      const area = box.getBoundingClientRect();
      const x = ((event.clientX - area.left) / area.width) * 100;
      const down = ((event.clientY - area.top) / area.height) * 100;
      const y = Math.min(down, LENSES[BACKEND][1]);
      if (!mouse) {
        near = ALL;
        show(scene.view, DONE);
      }
      mouse = [x, y, Math.min(NEAR, LOWEST - y)];
      left = null;
      update();
    };
    const release = () => {
      if (!mouse) return;
      mouse = null;
      left = at;
      clock = AGAIN;
      update();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        // On a busy page, the browser reports several changes in one call. Between the two limits, `shown` stays.
        for (const { intersectionRatio } of entries) {
          if (intersectionRatio >= SHOWN) shown = true;
          if (intersectionRatio < HIDDEN) shown = false;
        }
        if (!entries.at(-1)!.intersectionRatio) release();
        update();
      },
      { threshold: [0, HIDDEN, SHOWN] },
    );
    observer.observe(box);
    const sizes = new ResizeObserver(() => {
      const { left, width } = box.getBoundingClientRect();
      side = ((document.documentElement.clientWidth - left) / width) * 100;
    });
    sizes.observe(box);
    box.addEventListener("pointermove", follow);
    box.addEventListener("pointerleave", release);
    document.addEventListener("visibilitychange", update);
    const forget = onLook(look);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      sizes.disconnect();
      box.removeEventListener("pointermove", follow);
      box.removeEventListener("pointerleave", release);
      document.removeEventListener("visibilitychange", update);
      forget();
    };
  }, []);

  return (
    <div className={`stage s${moment}`}>
      <div ref={drawing} className="view">
        <StageArt />
      </div>
      {/* It changes by itself, so it must not be a live region. */}
      <p className="cap">
        {text.captions.map((caption, i) => (
          <span key={caption} className={view === i ? "on" : undefined}>
            {caption}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}
