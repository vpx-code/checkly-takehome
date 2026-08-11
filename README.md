# Checkly — Senior Sales Engineer take-home

This is the repository for the **Senior Sales Engineer** position at Checkly.

It monitors the [OpenTelemetry Demo](https://github.com/open-telemetry/opentelemetry-demo)
("Astronomy Shop"), which runs locally in Docker and is reached through a Checkly
private-location agent. Everything is defined as code and deployed with the Checkly CLI.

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

All run every minute from the private location. The five API checks and the gRPC monitor sit in
the `Backend Services` group, which supplies their location and alert channel.

## What else is in here

- **Degraded alerting** — email channel with `sendDegraded`, plus failure and recovery.
  [alert-channels.ts](src/__checks__/alert-channels.ts)
- **Response-time tiers** — 800ms/3s on APIs, 3s/10s on uptime.
  [api-services.check.ts:16-17](src/__checks__/api-services.check.ts#L16-L17)
- **Self-degrading journey** — `markCheckAsDegraded` when a purchase exceeds 20s.
  [checkout-journey.spec.ts:71](src/e2e/checkout-journey.spec.ts#L71)
- **Dashboard** — public P95 board filtered to the `revenue-critical` tag.
  [dashboard.check.ts](src/__checks__/dashboard.check.ts)
- **Check group** — shared location, alert channel and escalation policy.
  [groups.ts](src/__checks__/groups.ts)
- **OTel trace exporter** — check-originated spans to Checkly, demo repo unmodified.
  [infra/otelcol-checkly.yml](infra/otelcol-checkly.yml)
- **Prometheus metrics** — check status, degraded status and results scraped as metrics.
  [Checkly docs](https://www.checklyhq.com/docs/integrations/prometheus/)
- **Private-location agent** — runs on the demo network, outbound connections only.
- **Environment-driven config** — location, alert email and dashboard URL from `.env`.
  [src/env.ts](src/env.ts)
- **Typed check definitions** — `npm run typecheck` catches what `checkly test` does not.
- **Claude skills** — `checkly` and `ship`, committed with the repo.
  [.claude/skills/](.claude/skills/)

## How to use this repo

Twelve steps from nothing to live checks.

**Prerequisites** — Docker with Compose, Node.js `^20.19.0 || >=22.12.0`, a Checkly account with
private locations enabled, and roughly 6GB of free RAM for the demo stack.

### 1. Lay out the directories

The compose file sits one level **above** this repo, because it references both the OTel demo and
this repo by relative path:

```
checkly-challenge/
├── compose.yaml            <- you create this in step 5
├── .env                    <- infrastructure keys, step 4
├── opentelemetry-demo/     <- upstream, unmodified
└── checks/                 <- this repo
    └── .env                <- your Checkly settings, step 8
```

There are two `.env` files and they hold different things. The one above this repo carries the
keys Docker needs; the one inside carries the settings the checks are deployed with. Both are
gitignored.

```bash
mkdir checkly-challenge && cd checkly-challenge
git clone git@github.com:vpx-code/checkly-takehome.git checks
git clone https://github.com/open-telemetry/opentelemetry-demo.git
```

### 2. Create a Checkly private location

In the Checkly UI, **Private Locations → New**. Name it whatever you like — you supply the slug
as `CHECKLY_PRIVATE_LOCATION` in step 8. Copy the `pl_...` key it gives you; that goes in the
infrastructure `.env` in step 4.

### 3. Copy the OpenTelemetry ingest key

From **Traces** in account settings, after enabling account-level tracing. Copy the `ot_...` key.
This is only needed for trace correlation; the checks themselves run without it.

### 4. Write the infrastructure `.env`

Beside `compose.yaml`, in `checkly-challenge/` — **not** in this repo.

```bash
CHECKLY_API_KEY=pl_...        # private-location key from step 2
CHECKLY_OTEL_API_KEY=ot_...   # OTel ingest key from step 3
```

Keep this file out of `checks/`. The CLI reads `CHECKLY_API_KEY` as a *user* API key, so a `pl_`
key sitting in `checks/.env` breaks authentication.

### 5. Create `compose.yaml`

Reproduced here in full. It has to live above this repo to reference the demo's own compose files
by relative path, which is why it is not a tracked file.

```yaml
# Match the project name `make` would use from the demo directory, so this
# adopts an already-running stack instead of colliding with it.
name: opentelemetry-demo

include:
  - path:
      - opentelemetry-demo/compose.yaml
      - opentelemetry-demo/compose.observability.yaml
      - opentelemetry-demo/compose.extras.yaml
      # Full stack (adds accounting, fraud-detection, kafka): uncomment to
      # match `make start` instead of `make start-minimal`.
      # - opentelemetry-demo/compose.full.yaml
    project_directory: opentelemetry-demo
    env_file:
      - opentelemetry-demo/.env
      - opentelemetry-demo/.env.override

services:
  checkly-agent:
    image: checkly/agent:latest
    container_name: checkly-agent
    restart: unless-stopped
    environment:
      - API_KEY=${CHECKLY_API_KEY:?set CHECKLY_API_KEY in .env beside this file}
    # Joins the project's default network, so the target is http://frontend-proxy:8080
    depends_on:
      frontend-proxy:
        condition: service_healthy
    logging:
      driver: "json-file"
      options:
        max-size: "5m"
        max-file: "2"

  # Ship Checkly-originated traces to Checkly by overriding the demo's
  # intentionally-empty otelcol-config-extras.yml, an upstream extension seam.
  otel-collector:
    volumes:
      - ./checks/infra/otelcol-checkly.yml:/etc/otelcol-config-extras.yml
    environment:
      - CHECKLY_OTEL_API_KEY=${CHECKLY_OTEL_API_KEY:?set CHECKLY_OTEL_API_KEY in .env beside this file}
```

### 6. Start the stack

```bash
docker compose up -d
```

Give it a few minutes on first run. Then confirm both halves are up:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080   # expect 200
docker logs checkly-agent | tail                                  # expect a successful registration
```

The private location should now show as online in the Checkly UI.

### 7. Install and authenticate

```bash
cd checks
npm install
npx checkly login
```

### 8. Configure the checks

Nothing account-specific is hardcoded. Copy the template and fill in three values:

```bash
cp .env.example .env
```

| Variable | What it is |
|---|---|
| `CHECKLY_PRIVATE_LOCATION` | the slug from step 2 |
| `CHECKLY_ALERT_EMAIL` | where failure, degradation and recovery alerts go |
| `CHECKLY_DASHBOARD_URL` | subdomain for the dashboard — globally unique, so pick your own |

[src/env.ts](src/env.ts) reads these at parse time and throws a named error if any is missing, so
a misconfigured project fails before it deploys rather than after. They are plain `process.env`
reads rather than Checkly's `{{VAR}}` syntax, which only interpolates inside a check's request at
run time — a `privateLocations` array would store it literally.

One value is still fixed: `projectName` / `logicalId` in
[checkly.config.ts:8-12](checkly.config.ts#L8-L12), both `checks`. Change them only if your
account already has a project by that name — the logical ID is what binds this code to its
deployed resources, so editing it later orphans everything it created.

Then type-check:

```bash
npm run typecheck
```

This exists because `npx checkly test` transpiles without type checking — an invalid construct
property would otherwise deploy silently and do nothing.

### 9. Dry run

```bash
npx checkly test              # creates nothing in your account
npx checkly test --record     # same, but records a shareable test session
```

Note that `checkly test` resolves **one** location for the entire session and applies it to every
check. Here that is the private location, set as `privateRunLocation` in
[checkly.config.ts:83](checkly.config.ts#L83). Deployed checks are unaffected — each one runs
wherever its own `locations` says.

### 10. Preview and deploy

```bash
npx checkly deploy --preview  # show the diff without applying
npx checkly deploy            # make the checks live
```

### 11. Verify

```bash
npx checkly checks list
```

Then open the dashboard at `https://<CHECKLY_DASHBOARD_URL>.checkly-dashboards.com`.

### 12. Tear down

```bash
npx checkly destroy           # remove the checks from your account
cd .. && docker compose down -v
```

## Design notes

The checks sit at three depths, which is what makes failure modes distinguishable. The demo's
`paymentFailure` flag makes `charge()` throw in `src/payment/charge.js`. Payment is only exercised
during checkout, so with that flag set the uptime monitor and all five API checks stay green and
the journey is the only check that fails.

`Payment - gRPC health` also keeps reporting `SERVING` under exactly those conditions.
`src/payment/index.js` registers the health service as `SERVING` at startup and nothing ever sets
`NOT_SERVING`, so it reflects process liveness rather than whether charges succeed. It asserts the
same endpoint a Kubernetes readiness probe queries, and it is here to be proven insufficient.

The journey measures its own elapsed time and calls
[`markCheckAsDegraded`](https://www.checklyhq.com/docs/detect/synthetic-monitoring/browser-checks/degraded/)
above a 20s budget rather than asserting on duration — a failed assertion marks a check as failing
and overrides the degraded state. Measured against this stack: ~10s healthy, 28–31s with the
`imageSlowLoad` flag at `10sec`.

## Repository conventions

Checks are defined in TypeScript, reviewed in pull requests and deployed with the Checkly CLI.
The runtime is pinned to `2026.04`, the only runtime the private-location agent advertises, and
`@playwright/test` is pinned to the version that runtime bundles.

- **[CLAUDE.md](CLAUDE.md)** — project context and the git workflow: `vpj/*` branches off an
  up-to-date `master`, a draft PR opened after the first commit, and
  [Conventional Commits](https://www.conventionalcommits.org/) titles following
  [checkly/checkly-cli](https://github.com/checkly/checkly-cli/pulls).
- **[`.claude/skills/checkly`](.claude/skills/checkly/SKILL.md)** — creating, testing and managing
  checks, alert channels, dashboards and status pages with the CLI.
- **[`.claude/skills/ship`](.claude/skills/ship/SKILL.md)** — runs the git workflow end to end:
  sync `master`, cut the branch, commit, push, open the draft PR.
