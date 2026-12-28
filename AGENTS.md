# AI agent guidelines

## Project

**nixlab-web-nextjs**: Website of NixLab Technologies, built with Next.js, TypeScript and Tailwind CSS. The README describes the structure and the settings.

## Site rules

- Keep every text, link and list in `lib/content.ts`. The texts of the service pages are in `lib/service-pages.ts`.
- When you change the text of a page, change its date too: `homeUpdated`, `privacy.updated` or `updated` of the service page. The sitemap shows it.
- A service page says only what the owner has confirmed. It has 500 to 900 words of its own and repeats no sentence from another page.
- The Markdown copies, `llms.txt` and the data for search engines come from the same content. Never write a fact only there, and never write a text for assistants that people cannot see.
- Do not add `FAQPage`, `LocalBusiness`, ratings or `SoftwareApplication` to that data.
- When you change the headline or the drawing of a service page, make its picture in `public/share/` again.
- Never add a testimonial without a real quote from a real client. While `testimonials` is empty, the section is not on the page.
- Never write a number by hand. Read it in `lib/stats.ts`, and leave it out when its source fails.
- Never add a fake timer, count or review.
- Name only the projects and products that are already in `lib/content.ts`. Ask the owner before you name another one.
- Visitors see only `site.email` (contact@nixlab.co.in). The form sends to `mailbox` in `lib/content.ts`. Use that one only in the mail code, never on a page.
- Never write the address from `CONTACT_CC` anywhere in this repository. In tests, use `copy@example.test`.
- Never send a request to the mail service in a test. Unit tests stub `fetch`. The browser tests load `e2e/no-mail.mjs`.
- If the form or the analytics change what they collect, change the privacy page in the same PR.
- Google Analytics counts page views and nothing else. Never add an event, a user ID or an advertising feature. Never let a test reach Google.
- The page must read completely without JavaScript.
- With the switch "Animations" off, nothing moves by itself. `prefers-reduced-motion` sets its default. In scripts, ask `isCalm()` in `lib/look.ts`. In CSS, `[data-motion="off"]` stops every animation and transition.
- Only what is on the screen moves. Give a drawing with loops the attribute `data-moves`, and `components/live.tsx` pauses it off screen. Animate only `transform`, `opacity` and `clip-path`.
- On a phone, a target is at least 44 px high and wide, and a form field has text of at least 16 px.
- Never write a value to React state in each animation frame. Change the style of the element instead.
- Write every link to another site with `components/out.tsx`. It opens a new tab and says so.
- Take colours only from the variables in `app/globals.css`.
- Write British spelling in visible text.
- Runtime dependencies are `next`, `react`, `react-dom`, `@vercel/analytics` and `@vercel/speed-insights`. Ask before you add one.

## Checks

Run `./check.sh` before you call a change done. CI runs the same script. When you add a lint, test or build command, add it to `check.sh`.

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
- Write comments that explain why, not what.
