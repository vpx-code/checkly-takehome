# infra

Environment wiring for running the checks against a local OpenTelemetry Demo.

## `otelcol-checkly.yml`

Sends Checkly-originated traces to Checkly, so a failed check links to the backend spans that
caused it. Mounted over the demo's `otelcol-config-extras.yml`, which upstream ships **empty on
purpose** as an extension seam:

> *"This file is intentionally empty. It is always loaded last, giving forks a stable,
> well-defined seam to customize without touching upstream files."*

So the OTel demo repo is not modified at all — nothing forked, nothing patched.

**How the correlation works.** Checkly stamps `checkly=true` into the W3C tracestate on requests
its checks make. The demo already propagates tracecontext, so backend spans inherit it. The
`filter/checkly` processor forwards only those spans, which keeps normal traffic and
load-generator noise off the wire.

**Why a separate pipeline.** This adds `traces/checkly` alongside the existing `traces` pipeline
rather than editing it. The collector **replaces arrays when merging configs** rather than
appending, so editing the existing pipeline would have silently dropped Jaeger and `span_metrics`
unless every upstream exporter were repeated exactly. A parallel pipeline sidesteps that and
leaves the local observability stack untouched.

**Direction of travel is outbound only.** The collector pushes to Checkly. Checkly never reaches
into the network, so this works from a laptop behind NAT with no tunnel, no ingress and nothing
exposed.

```
agent → app → collector ─┬→ Jaeger    everything, stays local
                         └→ Checkly   check-originated spans only, outbound
```

## Compose wiring

The compose file that runs all this lives one directory up, beside the `opentelemetry-demo`
checkout, because it references the demo's own compose files by relative path:

```
checkly-challenge/
├── compose.yaml            <- brings up demo + agent + this config
├── .env                    <- CHECKLY_API_KEY, CHECKLY_OTEL_API_KEY (gitignored)
├── opentelemetry-demo/
└── checks/                 <- this repo
    └── infra/otelcol-checkly.yml
```

The collector override in that file is:

```yaml
services:
  otel-collector:
    volumes:
      - ./checks/infra/otelcol-checkly.yml:/etc/otelcol-config-extras.yml
    environment:
      - CHECKLY_OTEL_API_KEY=${CHECKLY_OTEL_API_KEY:?set CHECKLY_OTEL_API_KEY in .env}
```

The OTel ingest key comes from the Traces settings page in Checkly, which also shows the correct
regional endpoint. Account-level tracing has to be enabled there first.

## Verifying it works

"No errors in the collector log" is not proof — a filter that matches nothing also produces no
errors. Check the exporter's span counter instead:

```bash
curl -s 'http://localhost:9090/api/v1/query?query=otelcol_exporter_sent_spans_total'
```

Measured on this setup: `otlphttp/checkly` sent **4,075** spans while `otlp_grpc/jaeger` sent
**475,563** over the same period. Roughly 0.9% of trace volume, which is the filter working as
intended.
