---
name: ship
description: Start a new piece of work following this repo's git convention — create a vpj/ branch off an up-to-date master, make the first commit, and open a draft PR with a Conventional Commits title. Use when beginning a feature, fix, or chore, or when the user says "ship it", "start a PR", "open a draft PR", or "branch for this".
allowed-tools: Bash(git:*) Bash(gh:*)
---

# Ship

Automates this repo's branch → commit → draft PR flow. See `CLAUDE.md` for the convention this implements.

## Steps

**1. Confirm the working tree state.**

```bash
git status --short
git branch --show-current
```

If there are uncommitted changes on `master` that belong to this work, they will move to the new branch — that is fine and expected. If they belong to something else, stop and ask.

**2. Sync `master` and branch from it.**

```bash
git checkout master
git pull --ff-only origin master
git checkout -b vpj/<goal-in-dashes>
```

Branch names are prefixed `vpj/` — a **slash** after the initials, dashes within the goal. They describe the goal, not the change: `vpj/add-api-checks`, not `vpj/new-files`.

**3. Commit.**

Use a Conventional Commits subject, same format as the PR title:

```bash
git add <paths>
git commit -m "type(scope): description"
```

Stage deliberately. Never `git add -A` without checking what it picks up.

**4. Push and open a draft PR immediately.**

```bash
git push -u origin vpj/<goal-in-dashes>
gh pr create --draft --title "type(scope): description" --body "<summary>"
```

The draft PR goes up after the *first* commit, not when the work is finished. Its purpose is to tell the team what is in progress.

## Naming

`type(scope): description`

- **Types**: `feat`, `fix`, `chore`, `docs`, `refactor`
- **Scopes**: module names — `checks`, `constructs`, `e2e`, `config`, `deps`
- Description is lowercase, imperative, no trailing period

When genuinely unsure, match the style in [checkly/checkly-cli PRs](https://github.com/checkly/checkly-cli/pulls).

## PR body

Keep it short and useful:

- What changed and why
- Anything reviewers should look at closely
- Verification actually run (`npx checkly test` output, not "should work")

## Notes

- Never push directly to `master` unless the user explicitly asks.
- If `git pull --ff-only` fails, `master` has diverged — report it rather than merging or rebasing unasked.
- Draft is the default. Only mark ready for review when the user says so.
