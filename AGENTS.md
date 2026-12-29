# AI Agent Guidelines

Last updated: 2026-12-28

---

## Project

**nixlab-web-nextjs** is the website of NixLab Technologies, live at https://nixlab.co.in. It is built with Next.js, TypeScript and Tailwind CSS.

### Layout

`app/` has the pages, `components/` their parts, `lib/` the content and the logic, and `e2e/` the browser tests. The README describes [each file](README.md#project-structure), the [settings](README.md#settings) and [how the site works](README.md#how-it-works).

## Content rules

- Keep every text, link and list in `lib/content.ts`. The texts of the service pages are in `lib/service-pages.ts`.
- When you change the text of a page, change its date too: `homeUpdated`, `privacy.updated` or `updated` of the service page. The sitemap shows it.
- A service page says only what the owner has confirmed. It has 500 to 900 words of its own and repeats no sentence from another page.
- When you change the headline or the drawing of a service page, make its picture in `public/share/` again.
- The Markdown copies, `llms.txt` and the data for search engines come from the same content. Never write a fact only there, and never write a text for assistants that people cannot see.
- Do not add `FAQPage`, `LocalBusiness`, ratings or `SoftwareApplication` to the data for search engines.
- Never write a number by hand. Read it in `lib/stats.ts`, and leave it out when its source fails.
- Never add a fake timer, count or review.
- Never add a testimonial without a real quote from a real client. While `testimonials` is empty, the section is not on the page.
- Name only the projects and products that are already in `lib/content.ts`. Ask the owner before you name another one.
- Write British spelling in visible text.

## Privacy, mail and analytics

- Visitors see only `site.email` (contact@nixlab.co.in). The form sends to `mailbox` in `lib/content.ts`. Use that one only in the mail code, never on a page.
- Never write the address from `CONTACT_CC` anywhere in this repository. In tests, use `copy@example.test`.
- Never send a request to the mail service in a test. Unit tests stub `fetch`. The browser tests load `e2e/no-mail.mjs`.
- Use Google Analytics for page views only. Never add an event, a user ID or an advertising feature. Never let a test reach Google.
- If the form or the analytics change what they collect, change the privacy page in the same PR.

## Look and motion

- Take colours only from the variables in `app/globals.css`.
- With the switch "Animations" off, nothing moves by itself. `prefers-reduced-motion` sets its default. In scripts, ask `isCalm()` in `lib/look.ts`. In CSS, `[data-motion="off"]` stops every animation and transition.
- Only what is on the screen moves. Give a drawing with loops the attribute `data-moves`, and `components/live.tsx` pauses it off screen.
- Animate only `transform`, `opacity` and `clip-path`.
- On a phone, a target is at least 44 px high and wide, and a form field has text of at least 16 px.

## Code

- The page must read completely without JavaScript.
- Never write a value to React state in each animation frame. Change the style of the element instead.
- Write every link to another site with `components/out.tsx`. It opens a new tab and says so.
- Runtime dependencies are `next`, `react`, `react-dom`, `@vercel/analytics` and `@vercel/speed-insights`. Ask before you add one.
- Write comments that explain why, not what.

## Things that will bite you

- **Next.js drops the `signal` of a `fetch` when it refreshes an old answer.** The first request keeps it. So `AbortSignal.timeout` does not limit the refresh of a cached answer. `lib/stats.ts` races each source against its own timer instead.
- **GitHub allows 60 requests an hour without a key.** `lib/stats.test.ts` counts the requests, so a new card with downloads from GitHub changes that test.
- **The HTML of the home page must stay below 220,000 characters.** `e2e/layout.spec.ts` fails above that. A detailed new drawing adds to it.
- **`@property` counts for the whole page.** `app/globals.css` registers `--open` and `--filled` as numbers. Never use these names for a value of another kind.
- **Safari draws `inset(... round ...)` with square corners when the radius is half the height or more.** `components/nav.tsx` stays 0.1 px below that, and `e2e/bar.spec.ts` checks it.
- **Safari on a phone colours its own bars with the background of a fixed or sticky box at the edge of the window.** It keeps that colour after the box has gone. So `#menu` and the layers of `.pour` have the page colour, and `::before` has the fuchsine (`app/globals.css`, `e2e/menu.spec.ts`).
- **Making the page inert styles all of it again, which costs several frames on a phone.** `components/menu.tsx` waits until nothing moves. `e2e/menu.spec.ts` fails if the browser styles the whole page while the menu opens.
- **The script in `lib/look.ts` runs as text in the head.** `keepLook` must not use an import or a constant from outside. It gets its values as an argument.
- **A visitor can use a switch before React runs.** Give such an input `data-choice`, so the script in `lib/look.ts` hears it and shows the saved choice in it. With `onChange` alone, the choice is lost.
- **A browser cannot read a CSS variable in `theme-color`.** The page background is therefore in two places: `pageColors` in `lib/look.ts` and `--n1` in `app/globals.css`. Change both.
- **The width where the phone menu ends (`58.8125rem`) is in `components/menu.tsx`, many times in `app/globals.css`, and as a number in `e2e/layout.spec.ts`.** Change all of them together.
- **`next/script` loads its script even after the visitor has turned it off.** `addScript` in `lib/google.ts` adds the script itself, so the switch can still stop it.
- **Google's script takes only an `arguments` object as a command, not an array.** Keep the `function` in `lib/google.ts`. An arrow function has no `arguments`.
- **The bend of the glass bar needs its picture first.** Without `public/bend.png`, the filter moves everything to one side. `components/bar.tsx` turns it on after the picture has loaded.
- **One call of an `IntersectionObserver` can hold several entries for one element, the oldest first.** A busy page does this. For a plain state, read the last entry (`components/bar.tsx`, `components/count.tsx`). For a state with memory, read all of them in order (`components/stage.tsx`). `e2e/motion.spec.ts` checks all three.
- **`next dev` writes its own text into this file unless `agentRules` is off.** Keep that line in `next.config.ts`.

## Checks

Run `./check.sh` before you call a change done. CI runs the same script. When you add a lint, test or build command, add it to `check.sh`.

`lib/readme.test.ts` compares the contents of the README with its headings. When you add or remove a test, correct the two counts at the top of the README.

## CI

- The job `CI` in `.github/workflows/ci.yml` is the required check. When you add a job, add it to `needs` of that job.
- Pin each action to a full commit SHA, with the version in a comment.
- Give each workflow `permissions` and a `concurrency` group. Give each job `timeout-minutes`.
- Set `persist-credentials: false` on each checkout, unless a later step pushes.
- Never use `pull_request_target`.
- When you add a package manager, add an entry to `.github/dependabot.yml`.

## Conventions

- Write Conventional Commits. Use the imperative, at most 50 characters and no trailing period. `.gitmessage` has the format.
- The site has no versions and no releases.
- `master` changes only through a squash-merged PR. The PR title becomes the commit message.
- Write one line per paragraph and per list item in Markdown. Never wrap a paragraph at a fixed column.
- Never use an em dash. Use a hyphen or two sentences.
