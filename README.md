# Checkly — Senior Sales Engineer Take-Home

Take-home assignment for the Senior Sales Engineer position at Checkly. The checks target the
[OpenTelemetry Demo](https://github.com/open-telemetry/opentelemetry-demo) ("Astronomy Shop"),
which runs locally in Docker and is monitored through a Checkly private-location agent.

## Checks

| Check | Type | Target | Assertion |
|---|---|---|---|
| API - Product Catalog (list) | API | `GET /api/products` | 200, `$[0].id` not null |
| API - Product Catalog (detail) | API | `GET /api/products/{id}` | 200, `$.name` matches the catalog entry |
| API - Currency | API | `GET /api/currency` | 200, body contains `USD` |
| API - Cart | API | `GET /api/cart` | 200, `$.items` present |
| API - Recommendations | API | `GET /api/recommendations` | 200, `$[0].id` not null |
| Payment - gRPC health | gRPC | `payment:50051`, `HEALTH` mode | health status is `SERVING` |
| Storefront - Uptime | URL | `GET /` | 200 |
| Checkout - Full purchase journey | Browser | Home, browse, add two products, place order | order confirmation renders |

All run every minute from the private location. The API checks are grouped under
`Backend Services`, which supplies the location and alert channel.

### Layering

The checks sit at three depths, which is what makes the failure modes distinguishable.

The `paymentFailure` flag causes `charge()` to throw in `src/payment/charge.js`. The payment
service is only exercised during checkout, so with that flag set the uptime monitor and all five
API checks continue to pass, and the journey is the only check that fails.

`Payment - gRPC health` continues to report `SERVING` under the same conditions.
`src/payment/index.js` registers the gRPC health service with `servingStatus.SERVING` at startup
and nothing sets `NOT_SERVING`, so the health status reflects process liveness rather than whether
charges succeed. The monitor asserts the same endpoint a Kubernetes readiness probe queries.

The API checks target the frontend's HTTP routes rather than the backing gRPC services directly,
since those routes are the path a browser takes. A gRPC monitor is used only where service-level
health is the thing being asserted.

### Degraded state

The journey measures its own elapsed time and calls
[`markCheckAsDegraded`](https://www.checklyhq.com/docs/detect/synthetic-monitoring/browser-checks/degraded/)
above a 20s budget, rather than asserting on duration. A failed assertion marks a check as failing
and overrides the degraded state, so the duration is branched on rather than asserted.

Measured against this stack: ~10s healthy across three consecutive runs, 28–31s with the
`imageSlowLoad` flag at `10sec`. The 20s budget sits between the two.

`degradedResponseTime` and `maxResponseTime` are not available on `BrowserCheck`. The API checks
use them directly (800ms / 3000ms).

## Dashboard and alerting

The dashboard is filtered to the `revenue-critical` tag and displays P95 rather than mean. Tags do
not cascade from a check group to its members, so they are set per check.

Alerting is email, attached to the backend group and the standalone checks. `sendDegraded` is set
explicitly because it defaults to `false`. A group requires `alertEscalationPolicy` alongside
`alertChannels`, or the group's channels are ignored and each check falls back to its own settings.

Check results are also exposed as
[Prometheus metrics](https://www.checklyhq.com/docs/integrations/prometheus/) —
`checkly_check_status`, `checkly_check_degraded_status`, `checkly_check_result`.

## Trace correlation

[`infra/otelcol-checkly.yml`](infra/otelcol-checkly.yml) adds a Checkly exporter to the
OpenTelemetry Collector, so a failed check links to the backend spans recorded during it. The trace
id also resolves in Jaeger. See
[Checkly's OpenTelemetry docs](https://www.checklyhq.com/docs/traces-open-telemetry/).

The OpenTelemetry Demo is not modified. The file is mounted over its `otelcol-config-extras.yml`,
which upstream ships empty as an extension seam. Details in [`infra/README.md`](infra/README.md).

## Repository conventions

Checks are defined in TypeScript, reviewed in pull requests and deployed with the Checkly CLI.
`npm run typecheck` runs `tsc --noEmit` over the check definitions; `npx checkly test` transpiles
without type checking, so an invalid construct property would otherwise deploy and do nothing.

- **[CLAUDE.md](CLAUDE.md)** — project context and the git workflow: `vpj/*` branches off an
  up-to-date `master`, a draft PR opened after the first commit, and
  [Conventional Commits](https://www.conventionalcommits.org/) titles following
  [checkly/checkly-cli](https://github.com/checkly/checkly-cli/pulls).

### Claude skills

Committed so they travel with the repository:

- **[`checkly`](.claude/skills/checkly/SKILL.md)** — creating, testing and managing checks with the
  Checkly CLI; also covers alert channels, dashboards, status pages and account entitlements.
- **[`ship`](.claude/skills/ship/SKILL.md)** — runs the git workflow: sync `master`, cut the branch,
  commit, push, open the draft PR.
