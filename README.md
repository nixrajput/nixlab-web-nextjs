<div align="center">

<img src="https://raw.githubusercontent.com/nixrajput/nixlab-web-nextjs/master/app/icon.svg" width="76" alt="NixLab">

# NixLab Technologies · Website

<em>A sketch goes under the lens.</em>

<br />

[![CI](https://github.com/nixrajput/nixlab-web-nextjs/actions/workflows/ci.yml/badge.svg)][ci]
[![Stars](https://img.shields.io/github/stars/nixrajput/nixlab-web-nextjs?color=C10570)][repo]
[![Contributors](https://img.shields.io/github/contributors/nixrajput/nixlab-web-nextjs?color=C10570)][contributors]
[![License: MIT](https://img.shields.io/github/license/nixrajput/nixlab-web-nextjs?color=C10570)][license]
[![Last commit](https://img.shields.io/github/last-commit/nixrajput/nixlab-web-nextjs?label=last%20commit&color=C10570)][repo]
[![Issues](https://img.shields.io/github/issues/nixrajput/nixlab-web-nextjs?label=issues&color=C10570)][issues]
[![PRs](https://img.shields.io/github/issues-pr/nixrajput/nixlab-web-nextjs?label=PRs&color=C10570)][pulls]

<strong>Reads completely without JavaScript &middot; live numbers from their sources &middot; light and dark &middot; one switch for all motion &middot; a Markdown copy of every page</strong><br>
<sub>What you can check: <strong>147 unit tests</strong> in 12 files and <strong>288 browser tests</strong> in 8 files. Some of the browser tests turn JavaScript off and read the pages. Others turn the animations off and look for anything that still moves. <code>check.sh</code> sends no mail and no request to Google. What this page does not claim: there is no benchmark and no speed score, and the browser tests run in Google Chrome only. <a href="https://github.com/nixrajput/nixlab-web-nextjs/actions/workflows/ci.yml">See the runs</a>.</sub>

<br />

**[Live site][site]** &middot; [Getting started](#getting-started) &middot; [How it works](#how-it-works) &middot; [The checks](#the-checks-a-pr-must-pass) &middot; [Deployment](#deployment)

<sub><b>AI agents / LLMs:</b> the site is machine-readable at <a href="https://nixlab.co.in/llms.txt"><code>llms.txt</code></a>, which leads to the Markdown copy of each page, such as <a href="https://nixlab.co.in/index.md"><code>index.md</code></a>. The rules and traps of this repo are in <a href="AGENTS.md"><code>AGENTS.md</code></a>.</sub>

</div>

---

## Contents

- [NixLab Technologies · Website](#nixlab-technologies--website)
  - [Contents](#contents)
  - [Overview](#overview)
  - [Tech stack](#tech-stack)
  - [Getting started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Install](#install)
    - [Settings](#settings)
    - [Run](#run)
  - [How it works](#how-it-works)
  - [Project structure](#project-structure)
  - [The checks a PR must pass](#the-checks-a-pr-must-pass)
  - [Deployment](#deployment)
  - [Contributing](#contributing)
  - [Contributors](#contributors)
  - [License](#license)
  - [Support the project](#support-the-project)
  - [Connect](#connect)

## Overview

This is the website of [NixLab Technologies][site], a software company from Pune, India. It has a home page about what we do, what we have built and how to reach us, a page for each of five services, and a short privacy page.

## Tech stack

| Area       | Choice                                                                                         |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Framework  | [Next.js 16](https://nextjs.org/) (App Router)                                                 |
| UI         | [React 19](https://react.dev/)                                                                 |
| Language   | [TypeScript](https://www.typescriptlang.org/) (strict)                                         |
| Styling    | [Tailwind CSS 4](https://tailwindcss.com/)                                                     |
| Fonts      | Anybody and Archivo, served from this repo                                                     |
| Mail       | [Resend](https://resend.com)                                                                   |
| Analytics  | Vercel Web Analytics, Vercel Speed Insights and Google Analytics                               |
| Tests      | [Vitest](https://vitest.dev/) and [Playwright](https://playwright.dev/)                        |
| Code style | [ESLint](https://eslint.org/), [Prettier](https://prettier.io/), [CSpell](https://cspell.org/) |
| Hosting    | [Vercel](https://vercel.com/)                                                                  |

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) `26.x`
- [pnpm](https://pnpm.io/). It switches to the version that `package.json` pins.
- [Google Chrome](https://www.google.com/chrome/), for the browser tests
- [ShellCheck](https://www.shellcheck.net/), for `check.sh`

### Install

```bash
git clone https://github.com/nixrajput/nixlab-web-nextjs.git
cd nixlab-web-nextjs
pnpm install
```

### Settings

The site reads its settings from environment variables. A required one has no default. If one is missing, the site neither starts nor builds, and the error names it. Only a [Vercel preview](#deployment) goes on without them.

| Variable              | Required | What it is                                                                                               |
| --------------------- | -------- | -------------------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY`      | Yes      | A key of Resend, which delivers the messages of the contact form.                                        |
| `CONTACT_FROM`        | Yes      | The sender, such as `NixLab Technologies <noreply@example.test>`. Its domain must be verified in Resend. |
| `CONTACT_CC`          | Yes      | The address that gets a copy of every message. Keep it out of this public repository.                    |
| `NEXT_PUBLIC_GTAG_ID` | No       | The measurement ID of Google Analytics, such as `G-XXXXXXXXXX`. Only the live site uses it.              |

Dummy values are enough to work on the site and to run the checks. Only the contact form cannot send with them:

```bash
export RESEND_API_KEY=dummy CONTACT_CC=copy@example.test
export CONTACT_FROM="NixLab Technologies <noreply@example.test>"
```

### Run

```bash
pnpm dev
```

Open http://localhost:3000.

## How it works

- **Live numbers.** The server reads them from pub.dev, npm, crates.io and GitHub, and keeps each answer for a day. A source that fails, or gives no answer within 8 seconds, leaves out its own number. A sum with a missing part is left out too, and the rest of the page stays.
- **The contact form.** It also works without JavaScript. The server checks the fields and sends one mail through Resend. If the mail fails, the form says so and keeps the text, and the log never holds the details of the visitor.
- **The mail guard.** Playwright starts its own server with dummy settings and loads `e2e/no-mail.mjs` into it, which blocks the mail service. If the guard is not active, no browser test starts.
- **Google Analytics.** It is only in a build with an ID and with `VERCEL_ENV` set to `production`. In every other build, nothing of Google is on the site and the CSP allows none of its hosts. It never runs in a browser with a European time zone, Do Not Track or Global Privacy Control. A switch on the privacy page turns it off and removes its cookies.
- **Theme and motion.** A small script in the head sets both before the first paint and saves the visitor's choice in the browser. Without a choice, they follow the system. The switches work also before the other scripts of the page have arrived. With the switch "Animations" off, nothing moves by itself.
- **Markdown copies.** Each page also exists as Markdown (`/index.md`, `/services/<name>.md` and `/privacy.md`), and `/llms.txt` lists them. They come from the same content as the pages, and a header keeps them out of search results.

## Project structure

| Group            | Path                                        | What it holds                                                                                                                      |
| ---------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Content          | `lib/content.ts`                            | The company details, the main texts of the home page, the privacy text, and the lists of services, projects, products and packages |
|                  | `lib/service-pages.ts`                      | The texts of the service pages, and how each one is put together                                                                   |
| Pages            | `app/`                                      | The pages, the styles in `globals.css`, and the files for search engines and link previews                                         |
|                  | `components/`                               | The parts of the pages, with their labels. The drawings are in `components/art/`                                                   |
| Data             | `lib/stats.ts`, `lib/card-facts.ts`         | The live numbers, and the line of numbers on each card                                                                             |
|                  | `lib/markdown.ts`, `lib/structured-data.ts` | The Markdown copies with `llms.txt`, and the data for search engines (schema.org)                                                  |
| Contact          | `lib/contact.ts`, `lib/contact-mail.ts`     | The checks of the form with their error texts, the request to Resend, and the mail as HTML and plain text                          |
| Settings         | `lib/config.ts`                             | The environment variables                                                                                                          |
| In the browser   | `lib/look.ts`                               | The choice of theme and animations                                                                                                 |
|                  | `lib/google.ts`                             | When Google Analytics runs, and what it may do                                                                                     |
|                  | `lib/spy.ts`, `lib/clicks.ts`               | Which section the navigation marks, and which clicks stay on the page                                                              |
| Fonts and images | `fonts/`                                    | Subsets of the two fonts, with their licences                                                                                      |
|                  | `public/email-logo.png`                     | The logo in the mail                                                                                                               |
|                  | `public/share/`                             | The pictures for shared links to the service pages                                                                                 |
|                  | `public/bend.png`                           | The map that bends the page behind the lower edge of the glass bar in Chromium                                                     |
| Tests            | `e2e/`                                      | The browser tests. The unit tests are next to the code                                                                             |

## The checks a PR must pass

One script runs all of them, and CI runs the same script. It needs the three required [settings](#settings).

```bash
./check.sh
```

| What           | Command                                                                                         | What it protects                                                               |
| -------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Shell scripts  | `shellcheck check.sh`                                                                           | The script itself                                                              |
| Packages       | `pnpm install --frozen-lockfile`                                                                | The lockfile matches `package.json`                                            |
| Lint           | `pnpm lint`                                                                                     | Known mistakes in React, Next.js and TypeScript. A warning fails too           |
| Format         | `pnpm format:check`                                                                             | One format for every file. `pnpm format` repairs it                            |
| Types          | `pnpm typecheck`                                                                                | The types, also those of the routes                                            |
| Spelling       | `pnpm check:spell`                                                                              | Texts, code and documents. New words go into `cspell.json`                     |
| Unit tests     | `pnpm test`                                                                                     | The settings, the numbers, the mail, the texts and this README                 |
| Analytics      | `(export NEXT_PUBLIC_GTAG_ID=G-TEST VERCEL_ENV=production; pnpm build && pnpm test:e2e google)` | Consent, the switch and the CSP, as on the live site                           |
| The whole site | `pnpm build && pnpm test:e2e`                                                                   | Layout, contrast, keyboard, motion, the form, and the pages without JavaScript |

The browser tests use the last build, so run `pnpm build` again after each change.

## Deployment

The site runs on [Vercel](https://vercel.com/). The project needs:

1. The framework preset Next.js. Vercel takes the Node.js version from `engines` in `package.json`.
2. The three required [settings](#settings) for Production. Add them for Preview too if its form should send.
3. The option "Automatically expose System Environment Variables". The site uses `VERCEL` to load Vercel Web Analytics and Speed Insights, and `VERCEL_ENV` to tell a preview from the live site.
4. For Google Analytics, `NEXT_PUBLIC_GTAG_ID` for Production. In Google Analytics, turn off "Enhanced measurement" for the data stream. It also records scrolls, clicks and forms, and the privacy page does not name these for Google Analytics.

A preview (`VERCEL_ENV` is `preview`) also builds without the required settings. Its form then checks the fields as usual and says that it could not send the message, and the server log names the missing variables. A preview has no Google Analytics, and it tells search engines to stay away.

## Contributing

Contributions are welcome. Fork, branch, and open a PR. [CONTRIBUTING.md](CONTRIBUTING.md) has the workflow. Bugs and ideas go to [Issues][issues], and vulnerabilities follow the [security policy](https://github.com/nixrajput/.github/blob/main/SECURITY.md).

## Contributors

Thanks to everyone who has contributed to this website.

<a href="https://github.com/nixrajput/nixlab-web-nextjs/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=nixrajput/nixlab-web-nextjs" alt="Contributors" />
</a>

## License

The code is licensed under the **MIT** license, see [LICENSE](LICENSE). The fonts have their own licence, the SIL Open Font License 1.1: [Anybody](fonts/OFL-anybody.txt) and [Archivo](fonts/OFL-archivo.txt).

## Support the project

<div align="center">

The code of this website is MIT licensed and free to use. If it helps you with your own site, sponsorship is welcome.

<br />

<a href="https://github.com/sponsors/nixrajput">
  <img src="https://img.shields.io/badge/Sponsor_on_GitHub-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="GitHub Sponsors" />
</a>
<a href="https://ko-fi.com/nixrajput">
  <img src="https://img.shields.io/badge/Ko--fi-FF5E5B?style=for-the-badge&logo=kofi&logoColor=white" alt="Ko-fi" />
</a>
<a href="https://www.buymeacoffee.com/nixrajput">
  <img src="https://img.shields.io/badge/Buy_Me_a_Coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy Me a Coffee" />
</a>

</div>

## Connect

<div align="center">

**NixLab Technologies**

<a href="https://nixlab.co.in"><img src="https://img.shields.io/badge/Website-C10570?style=for-the-badge" alt="Website" /></a>
<a href="https://www.linkedin.com/company/nixlab-technologies"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" /></a>
<a href="https://x.com/nixlab_in"><img src="https://img.shields.io/badge/X-000000?style=for-the-badge&logo=x&logoColor=white" alt="X" /></a>
<a href="https://www.instagram.com/nixlab.in"><img src="https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white" alt="Instagram" /></a>
<a href="mailto:contact@nixlab.co.in"><img src="https://img.shields.io/badge/Email-333333?style=for-the-badge" alt="Email" /></a>

</div>

[ci]: https://github.com/nixrajput/nixlab-web-nextjs/actions/workflows/ci.yml
[site]: https://nixlab.co.in
[repo]: https://github.com/nixrajput/nixlab-web-nextjs
[issues]: https://github.com/nixrajput/nixlab-web-nextjs/issues
[pulls]: https://github.com/nixrajput/nixlab-web-nextjs/pulls
[contributors]: https://github.com/nixrajput/nixlab-web-nextjs/graphs/contributors
[license]: https://github.com/nixrajput/nixlab-web-nextjs/blob/master/LICENSE
