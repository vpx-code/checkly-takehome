# CLAUDE.md

Guidance for Claude Code (and any agent) working in this repository.

## What this is

A Checkly monitoring project targeting the [OpenTelemetry Demo](https://github.com/open-telemetry/opentelemetry-demo) ("Astronomy Shop"). Checks are defined as code and deployed with the Checkly CLI.

The demo app runs locally in Docker and is monitored through a Checkly **private location** agent, so checks reach it at `http://frontend-proxy:8080` — not `localhost:8080`, which from a Checkly runner resolves to the runner itself.

## Git workflow

Every feature gets its own local branch, cut from an up-to-date `master`.

**Branch names** — semantic, prefixed with the author's initials and a slash, dash-separated within the goal:

```
vpj/[goal-in-dashes]
```

Examples: `vpj/fix-installation-deps`, `vpj/store-heartbeat-monitor`.

**Open a draft PR right after the first commit.** This is the point of the convention, not a formality — the open PR is how the team sees what is being worked on and avoids duplicating effort or colliding on branches. Draft is the default. Reviewer assignment is deliberately loose.

**PR titles** — [Conventional Commits](https://www.conventionalcommits.org/), matching [Checkly's own repo](https://github.com/checkly/checkly-cli/pulls):

```
type(scope): description
```

Types in use: `feat`, `fix`, `chore`, `docs`, `refactor`. Scopes are module names — `checks`, `constructs`, `e2e`, `config`, `deps`.

Examples:
- `feat(checks): add heartbeat check`
- `fix(heartbeat): correct endpoint`
- `chore(deps): pin @playwright/test to runtime version`

When a name is genuinely ambiguous, defer to the branches and PRs in `checkly/checkly-cli`.

The `/ship` skill automates this flow end to end.

## Conventions

- **Runtime**: the private-location agent serves runtime `2026.04` only. Anything requesting an older runtime fails there.
- **Playwright version**: pin `@playwright/test` to the version bundled in the Checkly runtime (`1.58.2` for `2026.04`) so local, CI, and production all run identical Playwright.
- **Spec layout**: plain Playwright specs live in `src/e2e/`, deliberately outside `src/__checks__/`, so `browserChecks.testMatch` does not also auto-adopt them as Browser Checks. One spec, one owner.
- **Secrets** never go in checked-in files. Use Checkly environment variables (`npx checkly env add`) and reference them as `{{VAR}}`.

## Useful commands

```bash
npx checkly test              # run checks locally, creates nothing
npx checkly test --record     # run and record a shareable test session
npx checkly deploy --preview  # show the diff without applying
npx checkly deploy            # make checks live
npx checkly checks list       # current status of deployed checks
```
