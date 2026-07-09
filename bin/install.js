#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const PKG_ROOT = path.resolve(__dirname, "..");
const SKILL_NAMES = ["create", "import", "update", "verify"];

function parseArgs(argv) {
  const args = { targets: [], dir: process.cwd(), force: false };
  for (const arg of argv) {
    if (arg === "--claude") args.targets.push("claude");
    else if (arg === "--agents") args.targets.push("agents");
    else if (arg === "--force" || arg === "-f") args.force = true;
    else if (arg.startsWith("--dir=")) args.dir = path.resolve(arg.slice(6));
    else if (arg === "--help" || arg === "-h") args.help = true;
    else {
      console.error(`Unknown argument: ${arg}`);
      process.exit(1);
    }
  }
  if (args.targets.length === 0) args.targets = ["claude", "agents"];
  return args;
}

function printHelp() {
  console.log(`gcx-dashboard-dev-skills installer

Installs the gcx-first dashboard create/import/update/verify skills and the
gcx-dashboard-builder agent as a portable, non-plugin skill bundle.

Usage:
  npx gcx-dashboard-dev-skills [options]

Options:
  --claude       Install into ./.claude/skills and ./.claude/agents
                 (Claude Code project-scope, no marketplace needed)
  --agents       Install into ./.agents/skills
                 (portable .agents-style convention for other harnesses)
  --dir=<path>   Project root to install into (default: current directory)
  --force, -f    Overwrite existing files at the destination
  --help, -h     Show this help

With no --claude/--agents flag, both targets are installed.

Prefer the Claude Code plugin instead when you're only using Claude Code:
  /plugin marketplace add neelneelpurk/gcx-dashboard-dev-skills
  /plugin install gcx-dashboard-dev@gcx-dashboard-dev-marketplace
`);
}

function readFileSafe(p) {
  return fs.readFileSync(p, "utf8");
}

function rewriteSkillName(content, shortName) {
  const prefixed = `gcx-dashboard-dev-${shortName}`;
  return content.replace(
    /^name:\s*.+$/m,
    `name: ${prefixed}`
  );
}

function copySkill(shortName, destSkillsDir, force) {
  const srcDir = path.join(PKG_ROOT, "skills", shortName);
  const destDir = path.join(destSkillsDir, `gcx-dashboard-dev-${shortName}`);
  fs.mkdirSync(destDir, { recursive: true });

  const srcSkillMd = path.join(srcDir, "SKILL.md");
  const destSkillMd = path.join(destDir, "SKILL.md");
  if (fs.existsSync(destSkillMd) && !force) {
    console.log(`  skip (exists): ${path.relative(process.cwd(), destSkillMd)} (use --force to overwrite)`);
    return;
  }
  const rewritten = rewriteSkillName(readFileSafe(srcSkillMd), shortName);
  fs.writeFileSync(destSkillMd, rewritten);
  console.log(`  wrote: ${path.relative(process.cwd(), destSkillMd)}`);
}

function copyAgent(destAgentsDir, force) {
  fs.mkdirSync(destAgentsDir, { recursive: true });
  const src = path.join(PKG_ROOT, "agents", "gcx-dashboard-builder.md");
  const dest = path.join(destAgentsDir, "gcx-dashboard-builder.md");
  if (fs.existsSync(dest) && !force) {
    console.log(`  skip (exists): ${path.relative(process.cwd(), dest)} (use --force to overwrite)`);
    return;
  }
  fs.copyFileSync(src, dest);
  console.log(`  wrote: ${path.relative(process.cwd(), dest)}`);
}

function install(args) {
  for (const target of args.targets) {
    if (target === "claude") {
      console.log("Installing into .claude/ (project-scope Claude Code skills)...");
      const skillsDir = path.join(args.dir, ".claude", "skills");
      const agentsDir = path.join(args.dir, ".claude", "agents");
      for (const name of SKILL_NAMES) copySkill(name, skillsDir, args.force);
      copyAgent(agentsDir, args.force);
    } else if (target === "agents") {
      console.log("Installing into .agents/ (portable skill bundle)...");
      const skillsDir = path.join(args.dir, ".agents", "skills");
      for (const name of SKILL_NAMES) copySkill(name, skillsDir, args.force);
    }
  }
  console.log("\nDone. Skills are invoked as gcx-dashboard-dev-create, gcx-dashboard-dev-import,");
  console.log("gcx-dashboard-dev-update, and gcx-dashboard-dev-verify.");
  console.log("These skills assume the gcx CLI is installed and configured (gcx login / gcx config).");
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  printHelp();
  process.exit(0);
}
install(args);
