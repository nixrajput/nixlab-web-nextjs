# Contributing to nixlab-web-nextjs

Thanks for your interest in nixlab-web-nextjs. Please follow the [Code of Conduct](https://github.com/nixrajput/.github/blob/main/CODE_OF_CONDUCT.md).

## Set up

```bash
git clone https://github.com/nixrajput/nixlab-web-nextjs.git
cd nixlab-web-nextjs
git config commit.template .gitmessage
pnpm install
```

The README lists [what you need](README.md#prerequisites) and explains the [three variables](README.md#settings). Dummy values are enough for the checks:

```bash
export RESEND_API_KEY=dummy CONTACT_FROM=site@example.test CONTACT_CC=copy@example.test
```

## The checks

```bash
./check.sh
```

CI runs the same script. It must pass before a PR can merge.

## Workflow

1. Create a branch from `master` with a descriptive name, such as `feat/case-studies` or `fix/menu-focus`.
2. Write a test that fails without your change.
3. Change only what the PR is about.
4. If the setup, a setting or the structure changes, update the README in the same PR.
5. Open the PR. Its title becomes the commit message, so write it as a Conventional Commit: `feat: add case studies`.

## Report a problem

Bugs and ideas go to [Issues](https://github.com/nixrajput/nixlab-web-nextjs/issues). Never report a vulnerability in a public issue. Follow the [security policy](https://github.com/nixrajput/.github/blob/main/SECURITY.md) instead.
