export const themes = ["system", "light", "dark"] as const;
export type Theme = (typeof themes)[number];
type Choice = ["theme", Theme] | ["motion" | "google", "on" | "off"];

/** The page background, `--n1` in globals.css. A browser cannot read a CSS variable in `theme-color`. */
export const pageColors = { light: "#fafcfa", dark: "#0d0f0e" };

/**
 * Runs in the head before the first paint, as text (see `lookScript`), so it must not use anything from outside.
 * It keeps `data-theme` and `data-motion` on <html>. Without a choice, the motion follows the system.
 * `data-google` is the switch on /privacy. It has no look, but it needs the same care with the storage.
 * It hears and shows every input with `data-choice`, because a visitor can use one before React runs.
 * Another tab, or a page from the back/forward cache, takes over the stored choice.
 */
function keepLook(colors: Record<string, string>) {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const allowed: Record<string, string[]> = {
    theme: ["system", "light", "dark"],
    motion: ["on", "off"],
    google: ["on", "off"],
  };
  const chosen: Record<string, string> = {};
  const read = () => {
    for (const key in allowed) {
      try {
        const value = localStorage.getItem(key) ?? "";
        if (allowed[key].includes(value)) chosen[key] = value;
        else delete chosen[key];
      } catch {}
    }
  };
  // A browser takes the first `theme-color` that fits, so this one wins over the two for the system theme.
  const bar = document.createElement("meta");
  bar.name = "theme-color";
  const show = () => {
    root.dataset.theme = chosen.theme ?? "system";
    root.dataset.motion = chosen.motion ?? (calm.matches ? "off" : "on");
    root.dataset.google = chosen.google ?? "on";
    const color = colors[root.dataset.theme];
    if (color) {
      bar.content = color;
      document.head.prepend(bar);
    } else {
      bar.remove();
    }
    for (const input of document.querySelectorAll<HTMLInputElement>("[data-choice]:enabled"))
      input.checked = input.value === root.dataset[input.dataset.choice!];
    dispatchEvent(new Event("look"));
  };
  const readAndShow = () => {
    read();
    show();
  };
  readAndShow();
  calm.addEventListener("change", show);
  addEventListener("storage", readAndShow);
  addEventListener("pageshow", (event) => {
    if (event.persisted) readAndShow();
  });
  const set = (key: string, value: string) => {
    // Switching the animations changes the height of the disc section, so the part in view is held in place.
    const middle = [...document.querySelectorAll("main > section")].find(
      (section) => section.getBoundingClientRect().bottom > innerHeight / 2,
    );
    const top = () => middle?.getBoundingClientRect().top ?? 0;
    const before = top();
    chosen[key] = value;
    try {
      localStorage.setItem(key, value);
    } catch {}
    show();
    const moved = top() - before;
    if (moved) scrollBy({ top: moved, behavior: "instant" });
  };
  addEventListener("choose", (event) =>
    set(...((event as CustomEvent<Choice>).detail as [string, string])),
  );
  // Not from `change`: a bare click while React hydrates makes it put the input back before that event.
  // In the capture phase, so before React. A click on a label comes again on the input, and only that one counts.
  addEventListener(
    "click",
    (event) => {
      const { dataset, checked, value } = event.target as HTMLInputElement;
      // A checkbox has the value "on".
      if (dataset.choice) set(dataset.choice, checked ? value : "off");
    },
    true,
  );
  addEventListener("DOMContentLoaded", show);
}

export const lookScript = `(${keepLook.toString()})(${JSON.stringify(pageColors)})`;

export const choose = (...choice: Choice) =>
  dispatchEvent(new CustomEvent("choose", { detail: choice }));

/** True when nothing may move by itself. */
export const isCalm = () => document.documentElement.dataset.motion === "off";

export function onLook(listener: () => void) {
  addEventListener("look", listener);
  return () => removeEventListener("look", listener);
}
