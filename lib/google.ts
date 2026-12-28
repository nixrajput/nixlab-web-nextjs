/** Places of the EEA whose time zone does not start with "Europe/". Chrome still says "Faeroe". */
const europe = [
  "Africa/Ceuta",
  "Arctic/Longyearbyen",
  "Asia/Famagusta",
  "Asia/Nicosia",
  "Atlantic/Azores",
  "Atlantic/Canary",
  "Atlantic/Faeroe",
  "Atlantic/Faroe",
  "Atlantic/Madeira",
  "Atlantic/Reykjavik",
];

/** The EEA, the UK and Switzerland. Google finds the country itself, so this helps when a time zone is wrong. */
const region =
  "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH";

const noAds = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };

/** "blocked": it never runs in this browser. "off": the visitor turned it off on /privacy. */
export function googleState() {
  const { doNotTrack, globalPrivacyControl } = navigator as Navigator & {
    globalPrivacyControl?: boolean;
  };
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (doNotTrack === "1" || globalPrivacyControl) return "blocked";
  if (zone.startsWith("Europe/") || europe.includes(zone)) return "blocked";
  return document.documentElement.dataset.google === "off" ? "off" : "on";
}

function removeCookies() {
  for (const cookie of document.cookie.split("; ")) {
    const [name] = cookie.split("=");
    if (!/^_ga(_|$)/.test(name)) continue;
    // A browser removes a cookie only with the domain that it was set for. Google sets the domain where it can.
    for (const domain of ["", `; domain=${location.hostname}`])
      document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
}

/** Google's script reads the flag before each cookie and each request, so turning it off works at once. */
export function measure(id: string, on: boolean) {
  const page = window as unknown as Record<string, unknown>;
  page[`ga-disable-${id}`] = !on;
  if (!on) return removeCookies();
  if (page.dataLayer) return;
  const queue: unknown[] = (page.dataLayer = []);
  // Google's script takes only an `arguments` object as a command, not an array.
  const gtag: (...command: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params
    queue.push(arguments);
  };
  gtag("consent", "default", {
    ...noAds,
    analytics_storage: "denied",
    region: region.split(" "),
  });
  gtag("consent", "default", { ...noAds, analytics_storage: "granted" });
  gtag("js", new Date());
  gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
}

let added = false;

/**
 * Waits for the load event and an idle moment, so it never competes with the page. The function that it returns stops
 * the wait. `next/script` cannot do that: it loads the script even after the visitor turned it off.
 */
export function addScript(id: string) {
  let wanted = true;
  const add = () => {
    if (!wanted || added) return;
    added = true;
    const script = document.createElement("script");
    script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.append(script);
  };
  const wait = () => {
    // Safari has no requestIdleCallback.
    const soon = window.requestIdleCallback ?? setTimeout;
    soon(add);
  };
  if (document.readyState === "complete") wait();
  else addEventListener("load", wait);
  return () => {
    wanted = false;
    removeEventListener("load", wait);
  };
}
