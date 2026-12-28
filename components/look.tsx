"use client";

import { useId, useSyncExternalStore, type ReactNode } from "react";
import { choose, isCalm, onLook, themes, type Theme } from "@/lib/look";

const names: Record<Theme, string> = { system: "System", light: "Light", dark: "Dark" };
const icons: Record<Theme, ReactNode> = {
  system: (
    <>
      <rect x="2.5" y="4" width="19" height="13" rx="2.5" />
      <path d="M8.5 20.5h7" />
    </>
  ),
  light: (
    <>
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  dark: <path d="M20.5 14.3A8.8 8.8 0 0 1 9.7 3.5a8.8 8.8 0 1 0 10.8 10.8Z" />,
};

/** Switching the animations changes the height of the disc section, so the part in view has to be held in place. */
function setMotion(on: boolean) {
  const middle = [...document.querySelectorAll("main > section")].find(
    (section) => section.getBoundingClientRect().bottom > innerHeight / 2,
  );
  const before = middle?.getBoundingClientRect().top ?? 0;
  choose("motion", on ? "on" : "off");
  const after = middle?.getBoundingClientRect().top ?? 0;
  scrollBy({ top: after - before, behavior: "instant" });
}

export function Look() {
  const group = useId();
  const theme = useSyncExternalStore(
    onLook,
    () => document.documentElement.dataset.theme as Theme,
    () => "system",
  );
  const calm = useSyncExternalStore(onLook, isCalm, () => false);
  return (
    <div className="look">
      <fieldset>
        <legend className="sr-only">Theme</legend>
        {themes.map((name) => (
          <label key={name}>
            <input
              type="radio"
              name={group}
              checked={theme === name}
              onChange={() => choose("theme", name)}
            />
            <span>
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                {icons[name]}
              </svg>
              {names[name]}
            </span>
          </label>
        ))}
      </fieldset>
      <label className="switch">
        Animations
        <input
          type="checkbox"
          role="switch"
          checked={!calm}
          onChange={(event) => setMotion(event.target.checked)}
        />
        <i />
      </label>
    </div>
  );
}

export function LookButton() {
  return (
    <div className="flex-none">
      <button
        type="button"
        popoverTarget="look"
        aria-label="Theme and animations"
        className="look-button"
      >
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" />
        </svg>
      </button>
      <div id="look" popover="auto" className="frost">
        <Look />
      </div>
    </div>
  );
}
