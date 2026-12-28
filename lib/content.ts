import type { productArt } from "@/components/art/product-art";
import type { projectArt } from "@/components/art/project-art";
import type { serviceArt } from "@/components/art/service-art";

export const site = {
  name: "NixLab Technologies",
  url: "https://nixlab.co.in",
  title: "NixLab Technologies: mobile apps, web apps and backends",
  description:
    "NixLab Technologies designs and develops mobile apps, web apps and the systems behind them, from the first idea to the work after launch.",
  email: "contact@nixlab.co.in",
  place: { city: "Pune", region: "Maharashtra", country: "India", countryCode: "IN" },
  social: [
    { name: "LinkedIn", url: "https://www.linkedin.com/company/nixlab-technologies" },
    { name: "X", url: "https://x.com/nixlab_in" },
    { name: "Instagram", url: "https://www.instagram.com/nixlab.in" },
  ],
};

/**
 * The form sends straight to this mailbox, so it does not depend on the forwarding of `site.email`.
 * Only the mail code may use it. It must never be on a page or in a file for the browser.
 */
export const mailbox = "nixlab.in@gmail.com";

export const placeLine = `${site.place.city}, ${site.place.region}, ${site.place.country}`;

export const sections = {
  services: "Services",
  work: "Work",
  products: "Products",
  process: "Process",
  pricing: "Pricing",
  about: "About",
  contact: "Contact",
};

export const hero = {
  lines: ["We build the", "software your", "business", "runs on."],
  text: `${site.description} It is a software company in ${site.place.city}, ${site.place.country}.`,
};

/** The lines under the hero drawing: one for each part, and the last one for the whole view. */
export const stage = {
  captions: [
    "A customer orders in the mobile app.",
    "The backend saves the order and the payment.",
    "Your team sees it in the web app at once.",
    "From your sketch to a working system.",
  ],
};

/** The headings of the home page, and one line below a heading. */
export const titles = {
  services: "What we can do for you",
  work: "Projects you can open and check",
  workText:
    "Every project here is public. Read the code, or use the live version where there is one.",
  products: "Products we make and maintain",
  packages: "Packages other developers build with",
  process: "How a project runs",
  questions: "Questions clients ask",
  contact: "Tell us what you want to build",
};

export const promise = "The people who design it also build it, launch it and keep it running.";

type Service = {
  id: keyof typeof serviceArt;
  name: string;
  text: string;
  result: string;
  /** The page about this service, see lib/service-pages.ts. */
  path: string;
};

export const services: Service[] = [
  {
    id: "mobile",
    name: "Mobile apps",
    text: "Android and iPhone apps from one Flutter codebase, so both get every feature on the same day.",
    result: "You get: the design, the app in both stores, and the source code.",
    path: "/services/mobile-apps",
  },
  {
    id: "web",
    name: "Web apps and websites",
    text: "Fast sites, shops, dashboards and customer portals that work on a phone first.",
    result: "You get: the design, the live site, and a way to edit it yourself.",
    path: "/services/web-apps",
  },
  {
    id: "backend",
    name: "Backend and APIs",
    text: "The part nobody sees: databases, sign-in, payments, and links to the tools you already use.",
    result:
      "You get: a documented API, automatic tests and backups that we have restored once to be sure.",
    path: "/services/backend",
  },
  {
    id: "team",
    name: "A dedicated team",
    text: "People who work only on your product, in your tools and at your pace.",
    result: "You get: a fixed team, a weekly demo and one contact person.",
    path: "/services/dedicated-team",
  },
  {
    id: "strategy",
    name: "Product strategy",
    text: "You have an idea and a budget, but no plan yet. We help you find the smallest version worth building.",
    result: "You get: a written scope, a clickable mock-up and an estimate.",
    path: "/services/product-strategy",
  },
];

/** Where the numbers of a card come from: a repository of ours, its released files, a crate on crates.io or a package. */
export type Sources = { repo: string; releases?: boolean; crate?: string; package?: string };

type Project = {
  id: keyof typeof projectArt;
  name: string;
  text: string;
  link: { label: string; url: string };
  numbers: Sources;
};

export const projects: Project[] = [
  {
    id: "shop",
    name: "NixLab Shop",
    text: "An online shop with accounts, a cart, checkout and product reviews, built with React and Node.js.",
    link: { label: "Open the live shop", url: "https://nixlab-shop.vercel.app" },
    numbers: { repo: "ecommerce-mern" },
  },
  {
    id: "video",
    name: "Video calling app",
    text: "An Android app for one-to-one and group video calls, built with Flutter and the Agora SDK.",
    link: { label: "Read the code", url: "https://github.com/nixrajput/video-calling-app-flutter" },
    numbers: { repo: "video-calling-app-flutter", releases: true },
  },
  {
    id: "study",
    name: "LearnBook",
    text: "A study app you host yourself. Read, highlight, make flashcards and quizzes with AI, and review them on schedule.",
    link: { label: "Read the code", url: "https://github.com/nixrajput/LearnBook" },
    numbers: { repo: "LearnBook" },
  },
  {
    id: "portfolio",
    name: "Portfolio platform",
    text: "A portfolio site you edit in an admin panel, not in the code.",
    link: { label: "Read the code", url: "https://github.com/nixrajput/portfolio-nextjs" },
    numbers: { repo: "portfolio-nextjs" },
  },
  {
    id: "grocery",
    name: "Grocery List Maker",
    text: "An Android app to make grocery lists and share them, built with Flutter.",
    link: {
      label: "Read the code",
      url: "https://github.com/nixrajput/grocery-list-maker-flutter",
    },
    numbers: { repo: "grocery-list-maker-flutter", releases: true },
  },
  {
    id: "analytics",
    name: "GitHub Analytics",
    text: "A dashboard for your GitHub profile: repositories, commits, pull requests and contributions in one place.",
    link: {
      label: "Open the live dashboard",
      url: "https://github-analytics-dashboard.vercel.app",
    },
    numbers: { repo: "github-analytics" },
  },
];

export type Product = {
  id: keyof typeof productArt;
  text: string;
  command?: string;
  link: { label: string; url: string };
  numbers: Sources;
};

export const products: Product[] = [
  {
    id: "siphon",
    text: "Back up, restore and sync PostgreSQL, MySQL and MariaDB databases with one command line tool. Every backup has a checksum, so you can prove that it is intact.",
    command: "siphon sync prod staging",
    link: { label: "Open the siphon site", url: "https://siphon.nixrajput.com" },
    numbers: { repo: "siphon", releases: true },
  },
  {
    id: "keepwake",
    text: "Keep your computer awake while a build, a download or an agent finishes. It works from the command line or the tray, on macOS, Linux and Windows.",
    command: "keepwake start 2h",
    link: { label: "Open keepwake on crates.io", url: "https://crates.io/crates/keepwake" },
    numbers: { repo: "keepwake", releases: true, crate: "keepwake" },
  },
  {
    id: "flutter_carousel_widget",
    text: "A carousel for Flutter apps with ten effects, autoplay and indicators. It works with a keyboard and a screen reader.",
    link: {
      label: "Try the live demo",
      url: "https://nixrajput.github.io/flutter_carousel_widget",
    },
    numbers: { repo: "flutter_carousel_widget", package: "flutter_carousel_widget" },
  },
  {
    id: "ai-sdk-threads",
    text: "Saves the chats of apps built with the Vercel AI SDK in Postgres or SQLite. Threads can branch, and after a reload an answer goes on where it was.",
    link: { label: "Open the ai-sdk-threads site", url: "https://ai-sdk-threads.nixrajput.com" },
    numbers: { repo: "ai-sdk-threads", package: "ai-sdk-threads" },
  },
  {
    id: "mcp-vitest",
    text: "Tests the servers that give AI assistants their tools, with ready-made checks for both major versions of the MCP SDK.",
    link: { label: "Open the mcp-vitest site", url: "https://mcp-vitest.nixrajput.com" },
    numbers: { repo: "mcp-vitest", package: "mcp-vitest" },
  },
];

export type Package = { name: string; registry: "pub.dev" | "npm" };

/** Packages without a card on the home page. The service pages show their numbers. */
export const morePackages: { id: string; numbers: Sources }[] = [
  { id: "get_time_ago", numbers: { repo: "get_time_ago", package: "get_time_ago" } },
  { id: "cloudinary", numbers: { repo: "cloudinary-dart", package: "cloudinary" } },
];

/** Everything of ours with numbers, see `readStats`. */
export const cards: { id: string; numbers: Sources }[] = [
  ...projects,
  ...products,
  ...morePackages,
];

export const packages: Package[] = [
  { name: "flutter_carousel_widget", registry: "pub.dev" },
  { name: "get_time_ago", registry: "pub.dev" },
  { name: "mcp-vitest", registry: "npm" },
  { name: "cloudinary", registry: "pub.dev" },
  { name: "ai-sdk-threads", registry: "npm" },
];

const COUNTS = ["no", "one", "two", "three", "four", "five", "six"];

export function factTexts(list: Package[]) {
  const dart = list.filter(({ registry }) => registry === "pub.dev").length;
  return {
    downloads: "downloads of our open-source packages in the last 30 days",
    points: `quality score on pub.dev, for all ${COUNTS[dart] ?? dart} of our Dart packages`,
    stars: "GitHub stars across our public projects",
  };
}

/** `level` is how full the drawing is, in percent. */
export const steps = [
  {
    name: "Talk",
    text: "We listen, ask questions and tell you if software is the wrong answer.",
    result: "a written scope and a price",
    level: 18,
  },
  {
    name: "Design",
    text: "You click through a mock-up before anyone writes code.",
    result: "a design you approved",
    level: 42,
  },
  {
    name: "Build",
    text: "You try a working version every week and change your mind while it is cheap.",
    result: "a tested product",
    level: 68,
  },
  {
    name: "Launch and care",
    text: "We put it live, watch it and fix what real use brings up.",
    result: "the code, the accounts and the docs, in your name",
    level: 100,
  },
];

/** The Cal.com page for a free call. With null, the site shows nothing about booking. */
export const bookingUrl: string | null = "https://cal.com/nixrajput/project-call";

export const pricing = {
  title: "How pricing works",
  parts: [
    {
      price: "Free",
      subject: "The first call",
      text: "Tell us what you want to build, and we tell you how we would do it.",
    },
    {
      price: "Fixed price",
      subject: "A project",
      text: "The price depends on scope and size, and you know it before we start. You pay a part upfront and the rest at agreed stages. Product strategy is an extra.",
    },
    {
      price: "Monthly rate",
      subject: "A dedicated team",
      text: "The rate depends on the size of the team and the scope of the work.",
    },
  ],
  action: { book: "Book the free call", ask: "Ask for the free call" },
};

export const about = {
  title: "A small lab for serious software",
  paragraphs: [
    `${site.name} is a software company from ${site.place.city}, ${site.place.country}. We build for clients, and we build products of our own. Both get the same care, because we live with the results of both.`,
    "You work directly with the people who design and write your software, from the first call on.",
  ],
  facts: [
    { name: "What we are", value: "A software company" },
    { name: "Based in", value: placeLine },
    { name: "We build", value: "Mobile apps, web apps, websites and backends" },
    { name: "We build for", value: "Clients, and ourselves" },
    {
      name: "How we charge",
      value:
        "A fixed price for a project, a monthly rate for a dedicated team. Product strategy has its own price.",
    },
    {
      name: "We build with",
      value: "Flutter, React, Next.js, Node.js, PostgreSQL, Go and Rust",
    },
    { name: "Our own tools", value: "siphon and keepwake" },
    {
      name: "Our open-source packages",
      value: "flutter_carousel_widget, get_time_ago, cloudinary, mcp-vitest and ai-sdk-threads",
    },
  ],
};

export type Question = { question: string; answer: string };

export const questions: Question[] = [
  {
    question: "What happens in the first call?",
    answer:
      "You tell us what you want to build, and we tell you how we would do it. The call is free and takes 30 minutes. If software is the wrong answer, we say so.",
  },
  {
    question: "How do you work out the price of a project?",
    answer:
      "From its scope and its size. A project has a fixed price, and you know it before we start. That is why the first step is a written scope.",
  },
  {
    question: "When do I pay?",
    answer:
      "For a project, you pay a part upfront and the rest at agreed stages. A dedicated team has a monthly rate.",
  },
  {
    question: "Who owns the code and the accounts?",
    answer: "You do. You get the code, the accounts and the documents in your own name.",
  },
  {
    question: "How often can I see something?",
    answer:
      "Every week. First you click through a mock-up, before anyone writes code. Then you get a working version to try each week, until the launch.",
  },
  {
    question: "What happens after the launch?",
    answer: "We watch the software and fix what real use brings up.",
  },
  {
    question: "Can I have a team instead of a project?",
    answer:
      "Yes. A dedicated team works only on your product, in your tools and at your pace. You get a demo every week and one contact person.",
  },
  {
    question: "Where are you based?",
    answer: `In ${placeLine}. The first call is online, on Google Meet.`,
  },
];

/** The day of the last change of the text on the home page, for the sitemap. */
export const homeUpdated = "2026-12-28";

export const privacy = {
  updated: "2026-12-28",
  parts: [
    {
      title: "Who we are",
      text: `${site.name}, ${placeLine}. Write to ${site.email} about anything on this page.`,
    },
    {
      title: "What the form collects",
      text: "Your name, your email address, the kind of work you need and your message. We use them to answer you and to discuss the project. We do not sell them, and we do not send a newsletter.",
    },
    {
      title: "Who handles your message",
      text: "Resend delivers it, and Gmail, our mail provider, stores it. If you write to our address yourself, Cloudflare forwards that mail to Gmail. Vercel hosts this site. These companies may process data outside India.",
    },
    {
      title: "Visits to this site",
      text: "Vercel Web Analytics counts page views without cookies. For each view it can record the time, the page, the page you came from, your approximate location, and your browser, operating system and type of device. It tells visits apart with a code made from the request and discards that session after 24 hours. Vercel Speed Insights measures how fast the pages are. For each measurement it can record the time, the speed values, the part of the page that was slow, the page, your network speed, browser, operating system, type of device and country, and a device code that changes every 24 hours.",
    },
    {
      title: "Google Analytics",
      text: "Google Analytics also counts visits here, so that we see how many people come and how they find us. It records the pages you view, the page you came from, how long you stay, your approximate location, your language, and your browser, device and screen size. Google may process this outside your country. It sets two cookies, _ga and one that starts with _ga_, to tell visitors and visits apart. They last up to 2 years after your last visit. It does not run if the time zone of your browser is in Europe, or if your browser sends Do Not Track or Global Privacy Control. Its advertising features are off. With this switch you turn it off in this browser, which also removes its cookies. This site saves your choice in this browser.",
    },
    {
      title: "Your settings",
      text: "If you choose a theme or turn the animations on or off, this site saves that choice in your browser. It sends the choice nowhere. To remove it, clear the data of this site in your browser.",
    },
    {
      title: "How long we keep it",
      text: "We keep your message for as long as we need it to answer you and to work together. To get a copy, a correction or a deletion, send us an email.",
    },
  ],
};

const bookingFact =
  "If you book a call, Cal.com handles the booking and gets the details you enter there.";

export const privacyParts = (booking: string | null) =>
  privacy.parts.map((part) =>
    booking && part.title === "Who handles your message"
      ? { ...part, text: `${part.text} ${bookingFact}` }
      : part,
  );

export type Testimonial = { quote: string; name: string; role: string; company: string };

/** Real quotes from real clients only. The section stays off the page while this is empty. */
export const testimonials: Testimonial[] = [];

export const needs = ["Mobile app", "Website or web app", "Backend", "A team", "Not sure yet"];

/** People do not see this form field. If a bot fills it, the form reports success and sends no mail. */
export const trapField = "homepage";
