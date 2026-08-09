# Checkly — Senior Sales Engineer Take-Home

This is the take-home assignment for the Senior Sales Engineer position at Checkly.

I'll be writing checks against the [OpenTelemetry Demo](https://github.com/open-telemetry/opentelemetry-demo) ("Astronomy Shop") to cover a handful of representative use cases.

I'll keep this updated as checks get added.

## Checks

| Check | What it hits | Question it answers |
|---|---|---|
| API - Product Catalog (list) | `GET /api/products` | Is the catalog serving products at all? |
| API - Product Catalog (detail) | `GET /api/products/{id}` | Can a customer open a specific product page? |
| API - Currency | `GET /api/currency` | Can customers see prices in their own currency? |
| API - Cart | `GET /api/cart` | Does the cart service respond for a session? |
| API - Recommendations | `GET /api/recommendations` | Is the recommendation engine populating the storefront? |
| Storefront - Uptime | `GET /` | Is the site reachable at all? |
| Checkout - Full purchase journey | Home, browse, add two products, place order | Can a customer actually complete a purchase? |

The last two are the pair worth watching together. When the payment service fails, uptime stays
green and every API check stays green — none of them touch payment, which only runs when someone
actually checks out. The journey is the only thing that goes red. That gap between "the site is up"
and "people can buy things" is the reason this project exists.

The journey also marks itself **degraded** rather than failed when a purchase completes but takes
too long, using
[`markCheckAsDegraded`](https://www.checklyhq.com/docs/detect/synthetic-monitoring/browser-checks/degraded/).
Slow-but-working is its own state: every response is a 200, nothing errors, and error-rate alerting
sees nothing wrong.

## Dashboard and alerting

- **Dashboard** — filtered to the `revenue-critical` tag, so it answers a business question rather
  than listing infrastructure. Shows P95 rather than averages, because an average hides the slow
  tail and the slow tail is the incident shape this is built to catch.
- **Alerting** — email, wired to both standalone checks and the backend group. `sendDegraded` is on,
  so a slow checkout notifies someone rather than passing quietly. Swapping email for Slack or
  PagerDuty is a one-line change in [`alert-channels.ts`](src/__checks__/alert-channels.ts).

Checkly also exposes results as [Prometheus metrics](https://www.checklyhq.com/docs/integrations/prometheus/)
(`checkly_check_status`, `checkly_check_degraded_status`, `checkly_check_result`), so this data can
feed an existing Grafana rather than competing with it.

## Trace correlation

[`infra/otelcol-checkly.yml`](infra/otelcol-checkly.yml) adds a Checkly exporter to the demo's
OpenTelemetry Collector, so a failed check links to the backend spans that caused it and the same
trace id still resolves in Jaeger. See
[Checkly's OpenTelemetry docs](https://www.checklyhq.com/docs/traces-open-telemetry/).

Nothing in the OTel demo is modified: the file is mounted over its `otelcol-config-extras.yml`,
which upstream ships empty as an extension seam. Details in [`infra/README.md`](infra/README.md).

## How this repo is built

Monitoring here is **code**, not clicks — checks live in git, get reviewed in PRs, and deploy through the Checkly CLI. The working conventions follow suit, and are written down rather than held in anyone's head:

- **[CLAUDE.md](CLAUDE.md)** — project context and the git workflow: `vpj/*` branches off an up-to-date `master`, a draft PR opened right after the first commit so the team can see what's in flight, and [Conventional Commits](https://www.conventionalcommits.org/) PR titles matching [Checkly's own repo](https://github.com/checkly/checkly-cli/pulls).

### Claude skills

Both are committed so they travel with the repo — clone and they're already there, no setup:

- **[`checkly`](.claude/skills/checkly/SKILL.md)** — creating, testing and managing checks with the Checkly CLI; also covers alert channels, dashboards, status pages and account entitlements.
- **[`ship`](.claude/skills/ship/SKILL.md)** — runs the git workflow above end to end: sync `master`, cut the branch, commit, push, open the draft PR.
