---
name: verify
description: >
  Visually verifies a gcx-managed Grafana dashboard by rendering screenshots
  with `gcx dashboards snapshot` and inspecting the images to judge whether
  the dashboard serves the purpose it was built for. Shared by
  gcx-dashboard-dev's create, import, and update skills as the final step of
  every dashboard change. Use whenever a dashboard has just been pushed and
  needs to be visually checked, or when the user asks "does this dashboard
  look right", "check the dashboard", or "verify the dashboard". Triggers on
  "/gcx-dashboard-dev:verify".
---

# Verify Dashboard (gcx-first, screenshot-based)

A dashboard change is not done when `gcx resources push` (or a builder push)
succeeds. It is done only when a screenshot has been taken with gcx, looked
at, and judged against the dashboard's stated purpose — or when this skill
reports exactly why that could not happen.

Never report a dashboard as verified based on push success, schema
validation, or query syntax alone. Those checks catch broken YAML/Go, not a
dashboard that fails to answer the question it exists to answer.

## Inputs required before starting

- The dashboard's stated **purpose** (the decision or question it must
  answer) and intended **audience**, as established by the calling skill.
- The dashboard name/UID and the gcx context it lives in.
- The variables and time range a real user of this dashboard would actually
  use (not arbitrary defaults).

If any of these are missing, get them from the calling skill/conversation
first — a screenshot without a purpose to judge it against is not a
verification.

## 1. Render a full-dashboard snapshot

```bash
mkdir -p ./snapshots
GCX_AGENT_MODE=true gcx dashboards snapshot <dashboard-name-or-uid> \
  --output-dir ./snapshots \
  --since <time-range-that-matches-real-usage> \
  --var <name>=<value> \
  --width 1920 \
  --theme dark
```

Omit or replace `--var` flags to match the variables actually defined on the
dashboard. Use `--context <name>` if the calling skill was operating against
a non-default gcx context.

## 2. Inspect the image — do not just report the file path

Read the PNG returned in `file_path` with the image/read tool available to
you. Looking at the file path or trusting that the command exited 0 is not
inspection.

Judge the screenshot against the dashboard's stated purpose:

- **Purpose check**: does the first screen actually answer the question this
  dashboard was built to answer? If the driving panel is empty, buried, or
  answering a different question, this is a failure even if every panel
  "looks fine" individually.
- **Rendering check**: login/error page instead of the dashboard, wrong
  dashboard, wrong folder, wrong time range, or wrong variables.
- **Data check**: empty top-row panels from bad queries or labels, "No data"
  where data should exist, obviously wrong units or magnitudes.
- **Layout check**: title truncation, legends consuming the panel, overlapping
  panels, gaps, poor row order, unreadable high-cardinality series.
- **Completeness check**: missing units, thresholds, or descriptions on
  panels where they encode an operational decision.

## 3. Render individual panels when one is suspect

```bash
GCX_AGENT_MODE=true gcx dashboards snapshot <dashboard-name-or-uid> --panel <panel-id> \
  --output-dir ./snapshots --since <time-range> --width 1200 --height 700
```

## 4. Iterate

If the screenshot reveals a problem, hand the specific, concrete issue back
to the calling skill (or fix it directly if you own the source): edit the
source, validate, push, and snapshot again. Do this at least once whenever
the first snapshot shows an obvious problem. A successful push with an
unusable dashboard is not an acceptable end state. Keep the loop short but
real.

## 5. Report

State plainly, in terms of the dashboard's purpose:

- Whether the dashboard, as screenshotted, actually serves its stated
  purpose — yes/no, not just "rendered successfully".
- Snapshot path(s) and what was observed in each.
- Iterations performed and what changed between them.
- Any remaining issues or blockers, and their exact failure class if
  verification itself could not run: missing image renderer, auth/RBAC,
  bad variables, rendering timeout, or command error.

Never claim a dashboard was visually verified when the screenshot step did
not run or the image was not actually inspected.
