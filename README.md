# nixlab-web-nextjs

The website of [NixLab Technologies](https://nixlab.co.in), a software company from Pune, India. It has a home page about what we do, what we have built and how to reach us, a page for each of five services, and a short privacy page.

[![CI](https://github.com/nixrajput/nixlab-web-nextjs/actions/workflows/ci.yml/badge.svg)](https://github.com/nixrajput/nixlab-web-nextjs/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

The site uses Next.js 16, React 19, TypeScript and Tailwind CSS 4. The server renders the pages, and they read completely without JavaScript. The numbers on the pages come live from pub.dev, npm, crates.io and GitHub.

## Run it

You need Node.js 26, pnpm and Google Chrome (for the browser tests).

```bash
git clone https://github.com/nixrajput/nixlab-web-nextjs.git
cd nixlab-web-nextjs
pnpm install
export RESEND_API_KEY=dummy CONTACT_CC=copy@example.test
export CONTACT_FROM="NixLab Technologies <noreply@example.test>"
pnpm dev
```

With these dummy values everything works, except that the contact form cannot send.

## Settings

All three variables are required and have no default. A build without them stops and names the missing ones.

| Variable         | What it is                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY` | A key of [Resend](https://resend.com), which delivers the messages of the contact form.                  |
| `CONTACT_FROM`   | The sender, such as `NixLab Technologies <noreply@example.test>`. Its domain must be verified in Resend. |
| `CONTACT_CC`     | The address that gets a copy of every message. Keep it out of this public repository.                    |

`NEXT_PUBLIC_GTAG_ID` is optional. It is the measurement ID of Google Analytics, such as `G-XXXXXXXXXX`. The site uses it only when `VERCEL_ENV` is `production`. In every other build, nothing of Google is on the site and the CSP allows none of its hosts. In Google Analytics, turn off "Enhanced measurement" for the data stream. It records scrolls, clicks and forms too, and the privacy page names only page views.

There is one exception for the three variables. If `VERCEL_ENV` is `preview`, the build goes on without them. The form then checks the fields as usual, says that it could not send the message, and the server log names the missing variables.

A build with `VERCEL_ENV` set to `preview` also tells search engines to stay away. Every other build lets them in.

## Checks

```bash
./check.sh
```

The script installs the locked packages and runs ESLint, Prettier, TypeScript, the spell check, the unit tests, the production build and the browser tests. CI runs the same script. It builds the site twice, because Google Analytics is only in a production build with an id. No test can reach Google: `e2e/google.spec.ts` answers its requests. No test can send a mail: `e2e/no-mail.mjs` blocks the mail service in the test server.

## Structure

- `lib/content.ts`: every text, link and list on the site, except the next file.
- `lib/service-pages.ts`: the texts of the service pages, and how each one is put together.
- `lib/markdown.ts`: each page as Markdown (`/index.md`, `/services/<name>.md`, `/privacy.md`) and `/llms.txt`, for AI assistants. Search engines do not list them.
- `lib/structured-data.ts`: the data for search engines (schema.org).
- `lib/stats.ts`: the live numbers. A source that fails leaves out its own number and nothing else.
- `lib/contact.ts`: the checks of the contact form, and the request that sends the mail.
- `lib/contact-mail.ts`: the mail itself, as HTML and as plain text.
- `lib/config.ts`: the variables.
- `lib/look.ts`: the choice of theme and animations. It is saved in the browser and set before the first paint.
- `lib/google.ts`: when Google Analytics runs, and what it may do. The switch on the privacy page turns it off.
- `lib/spy.ts`: which section the navigation marks.
- `app/`: the pages, the styles in `globals.css`, and the files for search engines and link previews.
- `components/`: the parts of the page. The drawings are in `components/art/`.
- `public/email-logo.png`: the logo in that mail.
- `public/share/`: the pictures that show when somebody shares a link to a service page.
- `public/bend.png`: the map that bends the page behind the lower edge of the glass bar in Chromium.
- `fonts/`: subsets of Anybody and Archivo with their licences (SIL Open Font License 1.1).
- `e2e/`: the browser tests.

## Hosting

The site runs on Vercel. The project needs the framework preset Next.js, Node.js 26 (from `engines` in `package.json`), the three variables above for Production and Preview, and the setting "Automatically expose System Environment Variables" turned on. The site uses `VERCEL` to load Vercel Web Analytics and Vercel Speed Insights, and `VERCEL_ENV` for the rules above.

## Contributing

Contributions are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) lists the checks that a PR has to pass. Bugs and ideas go to [Issues](https://github.com/nixrajput/nixlab-web-nextjs/issues). Vulnerabilities follow the [security policy](https://github.com/nixrajput/.github/blob/main/SECURITY.md).

## License

The code is licensed under the **MIT** license. See [LICENSE](LICENSE). The fonts have their own licences in `fonts/`.
