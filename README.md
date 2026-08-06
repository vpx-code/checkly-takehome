# Checkly — Senior Sales Engineer Take-Home

This is the take-home assignment for the Senior Sales Engineer position at Checkly.

I'll be writing checks against the [OpenTelemetry Demo](https://github.com/open-telemetry/opentelemetry-demo) ("Astronomy Shop") to cover a handful of representative use cases.

I'll keep this updated as checks get added.

## Checks

TBD

## How this repo is built

Monitoring here is **code**, not clicks — checks live in git, get reviewed in PRs, and deploy through the Checkly CLI. The working conventions follow suit, and are written down rather than held in anyone's head:

- **[CLAUDE.md](CLAUDE.md)** — project context and the git workflow: `vpj-*` branches off an up-to-date `master`, a draft PR opened right after the first commit so the team can see what's in flight, and [Conventional Commits](https://www.conventionalcommits.org/) PR titles matching [Checkly's own repo](https://github.com/checkly/checkly-cli/pulls).
- **[.claude/skills/ship/](.claude/skills/ship/SKILL.md)** — a `/ship` skill that runs that flow end to end: sync `master`, cut the branch, commit, push, open the draft PR.

Both are committed deliberately so they travel with the repo instead of living on one laptop.

### On AI assistance

This project was built with [Claude Code](https://claude.com/claude-code) as a working partner, and I'd rather show that than hide it. The conventions above exist partly so an agent has the same context a new teammate would — what the project is, how work gets branched and reviewed, which runtime the private-location agent actually serves. `CLAUDE.md` is that onboarding doc; it just happens to be readable by both.

The judgment calls, the discovery framing, and the choice of what's worth monitoring are mine. The tooling helped me move faster and catch things I'd have missed — a runtime pin that would have failed silently on the private location, and a healthcheck cascade that turned out to be a monitoring tool starving the thing it was monitoring.
