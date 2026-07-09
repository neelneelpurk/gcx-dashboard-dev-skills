---
name: update
description: >
  Updates an existing Grafana dashboard, purpose-first and gcx-first. Accepts
  either a local dashboard source file/code or a Grafana link/UID, re-checks
  the dashboard's purpose before changing anything, discovers any newly
  needed metrics/datasources with gcx, and waits for explicit plan approval
  before pushing. Verifies the result with a gcx dashboard screenshot. Use
  when the user wants to modify, extend, fix, or redesign a dashboard that
  already exists. Triggers on "/gcx-dashboard-dev:update", "update
  dashboard", "add a panel to", "change this dashboard", "improve this
  dashboard".
---

# Update Dashboard (gcx-first)

```text
resolve the dashboard → re-confirm its purpose → discover data → ask open
  questions → write an update plan → STOP for approval → edit → validate/push
  → screenshot & verify → report
```

Same gates as `create`: no editing before the purpose is re-confirmed, no
pushing before the plan is approved, no reporting done before a screenshot
has actually been looked at.

## Hard rules

- **Purpose before editing.** Read the dashboard's current purpose (from its
  title, description, tags, and panels) and re-confirm it with the user
  before making any change: is this update meant to extend the existing
  purpose, or change it? Don't add panels that drift from the dashboard's
  job without calling that out.
- **Plan before push.** Write the update as a plan — what changes, why, and
  how each change still serves the (possibly refined) purpose — and get
  explicit approval before touching `gcx resources push` or the source file
  in a way that would be pushed.
- **gcx for everything.** Pull the current state, discover any new
  datasources/metrics, validate, and push all through `gcx`. Don't invent
  PromQL/LogQL, label names, datasource UIDs, or folder UIDs without
  verifying them first.
- **Verify visually, always.** Re-screenshot after the change and confirm it
  actually looks right — a diff that "should" fix the problem is not the
  same as a diff that visibly did.

## 1. Resolve the dashboard

The user may hand you:

- **Local source** — a builder file or manifest path already in the repo.
  Read it directly.
- **A link or UID** — pull the live definition first:

```bash
gcx config current-context
gcx dashboards get <uid> -o json
```

If the live dashboard is already backed by a source file in this repo,
prefer editing that file over re-authoring from the pulled JSON.

## 2. Re-confirm the purpose

State back what you understand the dashboard is currently for, and ask what
the requested change is meant to accomplish:

- Does the request **extend** the existing purpose (add a related signal,
  another entity in scope) or **change** it (repurpose for a different
  audience/question)? Both are fine, but the plan must say which.
- If the requested change doesn't obviously serve the dashboard's purpose
  (e.g. "add a panel for X" where X is unrelated to the driving question),
  ask whether it belongs on this dashboard or a different one, rather than
  bolting it on silently.

## 3. Discover what the change needs

Only query what the update actually requires — don't re-run full discovery
if the existing dashboard's datasources already cover it.

```bash
gcx datasources list -o json
gcx datasources prometheus labels -d <uid> --label __name__
gcx datasources prometheus labels -d <uid> --label <label>
```

Use `gcx datasources prometheus metadata -d <uid>` to confirm metric type,
units, and check cardinality before adding a new panel.

## 4. Ask about datasources if ambiguous

If the update could reasonably use more than one datasource, or the request
implies a datasource not already on the dashboard, ask which one before
drafting the plan.

## 5. Write the update plan

Present, as a normal message:

- **Current purpose** and whether this update extends or changes it.
- **Exact diff**: panels/variables/layout added, removed, or modified, and
  the reason each change belongs on this dashboard.
- **Datasource(s)** involved, with UIDs, especially any new ones.
- **Source** being edited (file path, or "authoring fresh from pulled
  live JSON" if no local source exists yet).

## 6. STOP and wait for approval

Do not edit toward a push until the user has explicitly approved the plan.
If they push back, revise and re-present rather than compromising silently.

## 7. Edit, validate, push

```bash
gcx resources validate -p <dashboard-path> -o json
gcx resources push -p <dashboard-path> --dry-run
gcx resources push -p <dashboard-path>
gcx resources get dashboards/<name> -o json
```

If the project uses generated builder code, run its normal
generation/build step before validating.

## 8. Verify visually

Invoke the `verify` skill to snapshot the updated dashboard with variables
and time range matching real usage, and confirm the change is visible and
correct, not just that the push succeeded. Iterate on real problems before
reporting done.

## 9. Report

State: what changed and why, whether the dashboard's purpose was extended or
changed, gcx context/folder, source path, validate/push result, snapshot
observations, iterations performed, and remaining issues.
