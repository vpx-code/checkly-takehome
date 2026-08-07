# Checkly — Senior Sales Engineer Take-Home

This is the take-home assignment for the Senior Sales Engineer position at Checkly.

I'll be writing checks against the [OpenTelemetry Demo](https://github.com/open-telemetry/opentelemetry-demo) ("Astronomy Shop") to cover a handful of representative use cases.

I'll keep this updated as checks get added.

## Checks

Five API checks, deployed and running every minute from a private-location agent against the
Astronomy Shop's backend. Each one isolates a single service, so when something breaks, the check
names *which* service — not just "the site is slow." All five carry degraded/failed response-time
thresholds (800ms / 3000ms), not just pass/fail: the prospect's real incidents were slow, not down,
and alerting on errors alone would have missed every one of them.

| Check | What it hits | Question it answers |
|---|---|---|
| API - Product Catalog (list) | `GET /api/products` | Is the catalog serving products at all? |
| API - Product Catalog (detail) | `GET /api/products/{id}` | Can a customer open a specific product page? |
| API - Currency | `GET /api/currency` | Can customers see prices in their own currency? |
| API - Cart | `GET /api/cart` | Does the cart service respond for a session? |
| API - Recommendations | `GET /api/recommendations` | Is the recommendation engine populating the storefront? |

## How this repo is built

Monitoring here is **code**, not clicks — checks live in git, get reviewed in PRs, and deploy through the Checkly CLI. The working conventions follow suit, and are written down rather than held in anyone's head:

- **[CLAUDE.md](CLAUDE.md)** — project context and the git workflow: `vpj-*` branches off an up-to-date `master`, a draft PR opened right after the first commit so the team can see what's in flight, and [Conventional Commits](https://www.conventionalcommits.org/) PR titles matching [Checkly's own repo](https://github.com/checkly/checkly-cli/pulls).

### Claude skills

Both are committed so they travel with the repo — clone and they're already there, no setup:

- **[`checkly`](.claude/skills/checkly/SKILL.md)** — creating, testing and managing checks with the Checkly CLI; also covers alert channels, dashboards, status pages and account entitlements.
- **[`ship`](.claude/skills/ship/SKILL.md)** — runs the git workflow above end to end: sync `master`, cut the branch, commit, push, open the draft PR.
