---
name: import
description: >
  Imports an existing Grafana dashboard into code using the gcx CLI, from a
  dashboard UID/name, a Grafana URL, or an already-exported JSON file.
  Reconstructs and confirms the dashboard's existing purpose before writing
  any files, and verifies the imported result with a gcx dashboard
  screenshot. Use when the user wants to bring a dashboard that already
  exists in Grafana under version control / dashboards-as-code, or says
  "import this dashboard", "convert this dashboard to code", or pastes a
  Grafana dashboard link. Triggers on "/gcx-dashboard-dev:import".
---

# Import Dashboard to Code (gcx-first)

```text
resolve the dashboard → understand its purpose → pull it → convert with gcx
  → place it in the project convention → verify → report
```

Importing is a mechanical conversion, but the dashboard still has to make
sense once it's code. Do not silently import a dashboard whose purpose is
unclear without saying so — a badly-scoped dashboard imported as-is just
becomes badly-scoped code.

## Hard rules

- **gcx for everything.** Resolve, pull, and convert through `gcx` commands.
  Do not hand-copy dashboard JSON from the Grafana UI or hit the raw HTTP API
  when a `gcx` command covers it.
- **Confirm the purpose you're importing, don't just guess it.** State back
  to the user what you believe this dashboard is for (inferred from title,
  tags, description, folder, and panels) before or alongside the import, so
  any follow-up `update` work starts from a shared understanding — not a
  blocking gate like `create`, but never skip stating it.
- **Follow existing project conventions.** If the repo already has
  grafana-foundation-sdk builders, a generated-manifest pipeline, or a
  dashboards registry, import into that pattern. Don't start a second,
  parallel convention without asking.
- **Verify the round trip.** After conversion, confirm the generated
  code/manifest reproduces the live dashboard by screenshotting both (or the
  regenerated one, if a snapshot of the live original already exists) and
  comparing.

## 1. Resolve what's being imported

The user may give you any of:

- A **dashboard UID or name** in a known gcx context.
- A **Grafana URL** — extract the UID from the URL path.
- An **already-exported JSON file** — use it directly instead of pulling.

If it's ambiguous which gcx context/Grafana instance the dashboard lives in,
ask once rather than guessing.

```bash
gcx config current-context
gcx dashboards search "<title-or-keyword>" -o json   # if you only have a name
gcx dashboards get <uid> -o json                       # inspect before importing
```

## 2. State the dashboard's purpose back to the user

Read the fetched JSON/manifest: title, description, tags, folder, template
variables, and panel titles. Summarize in one or two sentences what this
dashboard appears to be for and who it's for. If it's genuinely unclear or
looks like an unfocused metric dump, say so — the user may want to trim it
during `update` after import rather than faithfully preserving clutter.

## 3. Pull and convert with gcx

```bash
gcx resources pull -p ./resources -o yaml    # version-control the raw resource, if the project wants that
gcx dev import <uid-or-path> --output <target-file-or-dir>
```

Check `gcx dev import --help` for the current flags (source type, output
language/target, whether it emits a resource manifest or Go builder code) —
prefer whatever the repo's existing dashboards-as-code convention expects.
If no convention exists yet and the user wants one, use the `gcx dev
scaffold` flow first rather than dropping a one-off file into an unstructured
location.

## 4. Place and build

Put the generated file where the project's other dashboard sources live.
Run the project's normal build/generation step if the target is Go builder
code, so it's confirmed to compile before you report success.

## 5. Verify

Invoke the `verify` skill to snapshot the dashboard (the live one, or the
one regenerated from the freshly imported code — whichever proves the
import is faithful) and confirm nothing was lost or mis-rendered in the
conversion: variables, panel layout, thresholds, units.

## 6. Report

State: source dashboard (UID/title/URL), inferred purpose, gcx context and
folder, output file path(s), whether it followed an existing project
convention or started a new one, build/validate result, snapshot
observations, and anything that didn't convert cleanly (unsupported panel
types, plugin panels, mixed datasources) and needs manual attention.
