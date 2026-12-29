"use client";

import { useEffect, useId, useSyncExternalStore } from "react";
import { addScript, googleState, measure } from "@/lib/google";
import { choose, onLook } from "@/lib/look";

/** Unknown (null) until React has started. */
const useGoogleState = () => useSyncExternalStore(onLook, googleState, () => null);

export function GoogleAnalytics({ id }: { id: string }) {
  const state = useGoogleState();
  useEffect(() => {
    if (state) measure(id, state === "on");
    if (state === "on") return addScript(id);
  }, [id, state]);
  return null;
}

export function GoogleSwitch() {
  const state = useGoogleState();
  const hint = useId();
  const blocked = state === "blocked";
  return (
    <div className="look mt-4 max-w-80">
      <label className="switch">
        Google Analytics
        <input
          type="checkbox"
          role="switch"
          className="disabled:cursor-default"
          data-choice="google"
          checked={state !== "off" && !blocked}
          disabled={blocked}
          aria-describedby={blocked ? hint : undefined}
          onChange={(event) => choose("google", event.target.checked ? "on" : "off")}
        />
        <i />
      </label>
      {blocked && (
        <p id={hint} className="text-mut mt-1 px-2.5">
          It never runs in this browser.
        </p>
      )}
    </div>
  );
}
