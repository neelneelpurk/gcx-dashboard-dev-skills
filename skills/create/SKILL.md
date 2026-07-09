---
name: create
description: >
  Creates a new Grafana dashboard, gcx-first and purpose-first. Never designs
  or authors a single panel until the dashboard's purpose, audience, and
  driving question are understood. Discovers real datasources and metrics
  with the gcx CLI, produces a dashboard plan, and waits for explicit user
  approval before validating, pushing, or building anything. Verifies the
  result with gcx dashboard screenshots. Use when the user wants to
  create/build/design a new Grafana dashboard, or asks for "a dashboard for
  <service/team>". Triggers on "/gcx-dashboard-dev:create", "create
  dashboard", "new dashboard", "build a dashboard", "make me a dashboard".
---

# Create Dashboard (gcx-first)

The workflow is a strict, ordered loop and every stage gates the next one:

```text
understand purpose → discover data → ask open questions → write a plan
  → STOP for approval → author → validate/push → screenshot & verify → report
```

Do not skip stages and do not reorder them. Authoring (writing YAML/Go,
running `gcx resources push`, or anything that touches Grafana) may only
start after the user has explicitly approved a plan.

## Hard rules

- **Purpose before anything else.** A dashboard with no clear purpose is not
  a dashboard, it's a metric dump. Do not query data, draft panels, or write
  any dashboard source until you can state in one sentence what decision or
  question this dashboard exists to answer and who is asking it. If the
  request doesn't make that clear, ask before doing anything else.
- **Plan before build.** Once you understand the purpose and have looked at
  real data, write the plan down and present it. Do not call `gcx resources
  push`, `gcx dev generate`, or create any dashboard file in Grafana until
  the user has explicitly approved that plan. "Looks fine, go ahead" counts
  as approval; silence or a vague reply does not — ask again.
- **gcx for everything.** Use the `gcx` CLI for context/auth, datasource and
  metric discovery, authoring conventions, pushing, and screenshotting. Do
  not query Grafana's HTTP API directly, do not hand-roll PromQL/LogQL
  against label names you haven't verified, and do not invent datasource
  UIDs or folder UIDs. Fall back to `gcx api` only when a needed operation
  has no dedicated `gcx` command.
- **Verify visually, always.** The task is not complete after a successful
  push. Delegate to (or follow) the `verify` skill to render a `gcx
  dashboards snapshot` and inspect it before reporting success.
- **Ask one concise question at a time** when something blocking is
  ambiguous (folder, context, datasource choice). Don't run a long
  clarification interview when the user already gave you enough to proceed
  with a stated, reversible assumption.

## Stage 1 — Understand the purpose

Before touching gcx, get clear, explicit answers (inferred from the request
if already stated; otherwise ask):

| Question | Why it matters |
|---|---|
| What decision or question must this dashboard answer? | Determines which panels matter and which don't |
| Who looks at it, and when? (on-call triage, capacity planning, exec summary, deep-dive debugging) | Determines density, time range, and default variables |
| What does "this dashboard is working" look like to the user? | Gives you a concrete success criterion for the verify stage |

If the user's request already answers these clearly ("triage dashboard for
the checkout service, for on-call"), do not re-ask — restate your
understanding in the plan instead. If it doesn't, ask before proceeding
further. Do not move to Stage 2 until you can write this one-liner:

> This dashboard exists so `<audience>` can answer `<question>` about
> `<entity/service>`.

## Stage 2 — Discover real data with gcx

```bash
gcx config current-context
gcx config check
```

Classify failures before continuing: config/connectivity failure means gcx
itself isn't set up (point the user at the `setup-gcx` skill from the gcx
plugin if available); a 401/403 means missing read permissions; a write 403
surfaces later at push time.

Find the target folder and learn from similar live dashboards instead of
guessing conventions:

```bash
gcx resources get folders -o json
gcx dashboards search "<service-or-team-keyword>" -o json
gcx dashboards get <similar-dashboard-uid> -o json > /tmp/similar-dashboard.json
```

Discover the datasources and metrics that actually exist before designing a
single panel:

```bash
gcx datasources list -o json
```

| Datasource | List names | Values for a specific name |
|---|---|---|
| Prometheus | `gcx datasources prometheus labels -d <uid> --label __name__` | `gcx datasources prometheus labels -d <uid> --label <label>` |
| Loki | `gcx datasources loki labels -d <uid>` | `gcx datasources loki labels -d <uid> --label <label>` |
| Tempo | `gcx datasources tempo labels -d <uid>` | `gcx datasources tempo labels -d <uid> -l <attr>` |
| Pyroscope | `gcx datasources pyroscope profile-types -d <uid>` | `gcx datasources pyroscope labels -d <uid> --label <label>` |

`gcx datasources prometheus metadata -d <uid>` gives metric type and help
text. Check units, cardinality, and which labels actually scope the entity
from Stage 1.

## Stage 3 — Ask about datasources if it's still ambiguous

If more than one datasource plausibly serves the purpose (e.g. two
Prometheus instances, or metrics vs. logs both work), ask the user which one
to use — don't silently pick one. If there's exactly one reasonable choice
given what you found in Stage 2, state the assumption in the plan instead of
asking.

## Stage 4 — Write the dashboard plan

Produce a concise plan and present it to the user as a normal message (not
buried in a tool call). Cover:

- **Purpose**: the one-liner from Stage 1.
- **Audience & usage**: who, when, what "healthy" looks like.
- **gcx context, folder, and target Grafana instance.**
- **Datasource(s)** to be used, with UIDs.
- **Story / layout**: the top-to-bottom narrative (e.g. health → user impact
  → traffic/errors/latency → dependencies → resources → logs/traces links),
  and which panels serve which part of the story. Cut anything that doesn't
  serve the stated purpose.
- **Variables**: only the ones the audience will actually change.
- **Authoring mode**: whether this follows an existing resources-as-code
  project convention in the repo, or is a standalone manifest under
  `./resources/dashboards/`.

## Stage 5 — STOP and wait for approval

Do not proceed past this point without an explicit go-ahead from the user.
If they request changes, revise the plan and present it again — do not
build a "close enough" version in the meantime.

## Stage 6 — Author, validate, push

Once approved, follow the repo's existing convention if one exists
(grafana-foundation-sdk builders, generated manifests, a dashboards
registry). Otherwise start from the live schema instead of guessing fields:

```bash
gcx resources schemas dashboards -o json > /tmp/dashboard-schema.json
```

Use a stable slug for `metadata.name` and the human-readable title in
`spec.title`. Then:

```bash
gcx resources validate -p <dashboard-path> -o json
gcx resources push -p <dashboard-path> --dry-run
gcx resources push -p <dashboard-path>
gcx resources get dashboards/<name> -o json
```

If an existing dashboard is already managed by a different tool/annotation,
stop and explain rather than overwriting it.

## Stage 7 — Verify visually

Invoke the `verify` skill (or the `gcx-dashboard-builder` agent if you're
running this whole workflow as that agent) to render and inspect a
screenshot, using the plan's variables and time range. Iterate on real
problems it finds before reporting done.

## Stage 8 — Report

State the purpose this dashboard serves, the assumptions made, context and
folder, dashboard title/UID and source path, validate/push result, snapshot
path(s) and what you observed, iterations performed, and any remaining
issues.
