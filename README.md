# gcx-dashboard-dev-skills

Purpose-first, screenshot-verified Grafana dashboard development, built
entirely on [gcx](https://github.com/grafana/gcx) — Grafana's official CLI
for agentic and human use.

This is a Claude Code plugin (and a portable, npx-installable skill bundle)
that adds three dashboard workflows, each gcx-first from start to finish:

| Command | Does |
|---|---|
| `/gcx-dashboard-dev:create` | Design and build a new dashboard from scratch |
| `/gcx-dashboard-dev:import` | Convert an existing live dashboard into code |
| `/gcx-dashboard-dev:update` | Change an existing dashboard, given its code or a link |

## Philosophy

1. **Every dashboard serves a purpose.** No panels get designed, no queries
   get written, until the driving question and audience are understood. If
   that isn't clear from the request, the skill asks before doing anything
   else — including before it queries a single metric.
2. **Plan, then approve, then build.** `create` and `update` always produce
   a concrete dashboard plan — purpose, datasources, panel story, variables
   — and stop for explicit user approval before anything gets validated or
   pushed to Grafana.
3. **gcx for everything.** Context/auth, datasource and metric discovery,
   authoring conventions, pushing, and screenshotting all go through the
   `gcx` CLI. No raw Grafana HTTP calls, no hand-rolled PromQL against
   unverified labels, no invented datasource or folder UIDs.
4. **A dashboard isn't done until it's been looked at.** Every workflow ends
   by rendering a `gcx dashboards snapshot` screenshot and actually
   inspecting the image to judge whether the dashboard serves the purpose it
   was built for — not just whether the push succeeded.

## Install

### As a Claude Code plugin

```
/plugin marketplace add neelneelpurk/gcx-dashboard-dev-skills
/plugin install gcx-dashboard-dev@gcx-dashboard-dev-marketplace
```

Then use the commands directly, e.g. `/gcx-dashboard-dev:create a triage
dashboard for the checkout service`. Claude will also pick the right skill
up automatically from plain-language requests like "build me a dashboard for
checkout".

### Via npx (portable, non-plugin)

For Claude Code without adding a marketplace, or for other `.agents`-style
coding agents:

```bash
npx gcx-dashboard-dev-skills             # installs into ./.claude and ./.agents
npx gcx-dashboard-dev-skills --claude    # ./.claude/skills + ./.claude/agents only
npx gcx-dashboard-dev-skills --agents    # ./.agents/skills only
npx gcx-dashboard-dev-skills --dir=path/to/project
```

This copies the same skill content in as `gcx-dashboard-dev-create`,
`gcx-dashboard-dev-import`, `gcx-dashboard-dev-update`, and
`gcx-dashboard-dev-verify` (plus the `gcx-dashboard-builder` agent for
`--claude`), since portable installs don't get Claude Code's automatic
plugin namespacing.

### Prerequisite: gcx itself

All of this assumes the [`gcx` CLI](https://github.com/grafana/gcx) is
installed and pointed at a Grafana instance:

```bash
curl -fsSL https://raw.githubusercontent.com/grafana/gcx/main/scripts/install.sh | sh
gcx login
```

## What's in the plugin

```
.claude-plugin/
  plugin.json          # plugin manifest (name: gcx-dashboard-dev)
  marketplace.json      # single-plugin marketplace catalog
skills/
  create/SKILL.md        # /gcx-dashboard-dev:create
  import/SKILL.md        # /gcx-dashboard-dev:import
  update/SKILL.md        # /gcx-dashboard-dev:update
  verify/SKILL.md         # shared screenshot-verification step
agents/
  gcx-dashboard-builder.md  # executes an approved plan: author, push, screenshot, iterate
bin/install.js          # npx entry point for the portable skill bundle
```

`create` and `update` handle requirements-gathering, discovery, and planning
in the main conversation (so they can ask you questions and wait for
approval), then hand the approved plan to the `gcx-dashboard-builder`
subagent to author, push, screenshot, and iterate — keeping the raw `gcx`
command output out of the main thread. `verify` is the shared screenshot
procedure both `create`/`update` (via the builder agent) and `import` call
at the end of their workflow.

## Example

> "Create a checkout service triage dashboard for on-call."

The `create` skill first confirms the purpose and audience, then discovers
real Prometheus/Loki datasources and metrics with `gcx datasources ...`,
proposes a dashboard plan (folder, story, panels, variables), and waits.
Once you approve, it authors the dashboard, runs `gcx resources validate` /
`push`, renders a `gcx dashboards snapshot`, inspects the screenshot, fixes
anything that looks wrong, and reports back with the snapshot path and what
it observed.
