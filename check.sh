#!/usr/bin/env bash
# The checks that CI runs. They need RESEND_API_KEY, CONTACT_FROM and CONTACT_CC. Any value will do, because no check sends a mail.
set -euo pipefail
cd "$(dirname "$0")"

scripts=$(git -c core.quotePath=false ls-files '*.sh')
while IFS= read -r script; do
  # The list still has a script that you deleted and did not commit yet.
  [ ! -f "$script" ] || shellcheck "$script"
done <<<"$scripts"

pnpm install --frozen-lockfile
pnpm lint
pnpm format:check
pnpm typecheck
pnpm check:spell
pnpm test

# Only a production build with an id has Google Analytics, so its tests need a build of their own.
(
  export NEXT_PUBLIC_GTAG_ID=G-TEST VERCEL_ENV=production
  pnpm build
  pnpm test:e2e google
)

pnpm build
pnpm test:e2e
