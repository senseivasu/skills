# Agent Skills

A collection of modular, reusable skills for [Google Antigravity](https://antigravity.google) agents.

## Repository Structure

```text
skills/
├── batch-update-conclusion/
│   └── SKILL.md
├── Test-Ninja/
│   ├── SKILL.md
│   └── references/
│       ├── api-and-cli.md
│       ├── mobile-native.md
│       ├── playwright-e2e.md
│       └── static-and-unit.md
└── README.md
```

---

## Available Skills

### 1. `batch-update-conclusion`
**Path:** [`batch-update-conclusion/SKILL.md`](./batch-update-conclusion/SKILL.md)

An interactive release and batch-update finalization workflow (automatically triggered by the code phrase **`"wrap it up"`**, or when asking to finalize a release/version bump).

**Capabilities:**
- **Task Selection:** Prompts via multi-select checklist so you only run the steps you need.
- **Pre-Release Checks & Build:** Auto-detects `pnpm`, `yarn`, or `npm` from lockfiles and runs `lint`, `test`, and `build` scripts before releasing.
- **Version Bump:** Updates `"version"` in `package.json` and increments `versionCode` + updates `versionName` in `android/app/build.gradle`.
- **Changelogs & Documentation:** Updates `CHANGELOG.md` (Keep a Changelog format) and prompts for any in-app changelog or documentation updates.
- **Capacitor Sync:** Ensures a fresh web build and runs `npx cap sync android` when Capacitor is configured.
- **Graphify Update:** Incrementally updates `graphify-out/` via `graphify update .` when present in the workspace.
- **Git Release:** Checks `git status`, verifies the target tag doesn't already exist, commits (`chore: release vX.Y.Z`), tags (`vX.Y.Z`), and pushes the active branch and tag to `origin`.
- **Firebase Deployment:** Ensures fresh build assets and runs your specified `firebase deploy` command.

---

### 2. `Test-Ninja`
**Path:** [`Test-Ninja/SKILL.md`](./Test-Ninja/SKILL.md)

A modular, stack-adaptive, multi-layer testing protocol that adapts to any codebase and keeps the user in control at every stage.

**Capabilities:**
- **Phase A (First Run — Analyze & Install):**
  - Inspects project manifests, already-installed test suites, architecture surfaces (core logic, web UI, API/CLI, mobile/Capacitor/native), and coverage gaps.
  - Recommends tailored test suites and lets the user pick which ones to register or scaffold.
  - Loads only the matching reference modules (`static-and-unit.md`, `playwright-e2e.md`, `api-and-cli.md`, `mobile-native.md`) and persists configuration in `.test-ninja.json`.
- **Phase B (Subsequent Runs — Custom Run & Expand):**
  - Reads `.test-ninja.json` and lets the user run specific suites, specs/tags, or all suites, or install new tests as the codebase evolves.

---

## Installation

Copy any skill folder into your global Antigravity skills directory or a project's `.agents/skills/` directory:

```bash
# Global (Windows PowerShell)
Copy-Item -Recurse .\batch-update-conclusion "$env:USERPROFILE\.gemini\config\skills\batch-update-conclusion"

# Global (macOS / Linux)
cp -r ./batch-update-conclusion ~/.gemini/config/skills/batch-update-conclusion
```

Or clone the full repository and copy the desired skill folders into `~/.gemini/config/skills/`.
