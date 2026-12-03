---
name: Test-Ninja
description: >-
  Modular, interactive, stack-adaptive multi-layer testing protocol. On first
  run, analyzes the complete codebase, recommends the best-suited test suites,
  and lets the user pick which ones to install and scaffold (saved in
  .test-ninja.json). On every subsequent run, asks the user which custom tests
  to run (by suite, specific spec/tag, or all) or whether to install new tests
  based on current code.
---

# Test-Ninja: Interactive & Modular Testing Protocol

**Test-Ninja** adapts to any codebase and puts the user in control at every stage—both during initial test setup and on every subsequent test run.

---

## Entry Point: Check Project State

Look for `.test-ninja.json` at the project root:
- **Not found** → Go to **Phase A: First Interaction (Analyze & Install)**.
- **Found** → Go to **Phase B: Subsequent Iterations (Custom Run & Expand)**.

*(On Windows PowerShell, use `npm.cmd` / `npx.cmd` if `npm.ps1` is blocked by execution policy.)*

> **Safety Rule**: Never run simulated E2E or API mutation tests against production URLs, live databases, or real third-party billing/auth endpoints. Always target local dev/preview servers, isolated/in-memory storage, or mocked backends.

---

## Phase A: First Interaction (Analyze & Install)

### 1. Complete Codebase Analysis
Inspect the codebase before asking the user anything:
- **Manifests & Tooling**: `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `tsconfig.json`, existing test configs, and `.gitignore`.
- **Already-Installed Suites**: Detect any test frameworks/scripts already configured (e.g. `vitest`, `jest`, `pytest`, `playwright`) so they can be registered in `.test-ninja.json` without reinstalling.
- **Architecture & Surfaces**:
  - **Core / Domain Logic**: Calculation engines, state machines, parsers, utils.
  - **Web UI**: Pages, routes, forms, modals, client-side storage (`IndexedDB`, `localStorage`).
  - **API / Backend / CLI**: Endpoints, schemas, auth guards, CLI entrypoints.
  - **Mobile / Hybrid**: `capacitor.config.*`, `android/`, `ios/`, React Native, Flutter.
- **Existing Coverage Gaps**: Note what tests already exist vs. what surfaces or edge cases are untested.

### 2. Recommend & Ask User What to Install
Summarize the detected **Codebase Test Profile** (including any already-installed suites) and why each recommended suite fits the project. Then call `ask_question` (`is_multi_select: true`) with the recommended suites tailored to the repo, marking the best fits `(Recommended)`:
- Already-installed suites can be offered as `Register existing <suite> in .test-ninja.json (Recommended)`
- Missing recommended suites:
  - **Static Analysis & Build** (typecheck, lint, build)
  - **Unit, Domain & Boundary Suite**
  - **Playwright E2E Simulations** (full user-flow matrix + negative/invalid-input guards + console/network hygiene + mobile viewport)
  - **API / CLI Contract Tests** (if backend/CLI detected)
  - **Mobile / Native Device Checks** (if Capacitor/RN/Flutter/native detected)

### 3. Install, Scaffold & Persist `.test-ninja.json`
- Load **only** the matching module(s) from `references/` for the user's selected suites:
  - [references/static-and-unit.md](references/static-and-unit.md)
  - [references/playwright-e2e.md](references/playwright-e2e.md)
  - [references/api-and-cli.md](references/api-and-cli.md)
  - [references/mobile-native.md](references/mobile-native.md)
- For newly selected suites, install missing dependencies/binaries, configure runner isolation (e.g., ensure unit runner excludes `e2e/`), ignore test artifacts in `.gitignore`, and scaffold starter tests tailored to the actual codebase.
- Run the selected suites to verify they work.
- Write `.test-ninja.json` at the project root (commit it if tests are team-shared, or add `.test-ninja.json` to `.gitignore` if local-only):
  ```json
  {
    "version": 1,
    "profile": {
      "runtime": "node-typescript",
      "surfaces": ["web-ui", "mobile-capacitor"]
    },
    "installedSuites": {
      "static": { "label": "Static & Build", "command": "npm.cmd run build" },
      "unit": { "label": "Unit & Boundary (Vitest)", "command": "npm.cmd test", "dir": "src" },
      "e2e": { "label": "Playwright E2E", "command": "npm.cmd run test:e2e", "dir": "e2e" }
    }
  }
  ```

---

## Phase B: Subsequent Iterations (Custom Run & Expand)

### 1. Ask User's Run Preference
Read `.test-ninja.json` and call `ask_question` (`is_multi_select: true`) so the user can choose what to run on this iteration:
- **`Run All Installed Suites`**
- One option per installed suite from `.test-ninja.json` (e.g., `Static & Build`, `Unit & Boundary`, `Playwright E2E`, `API / CLI`, `Mobile / Native`)
- **`Pick specific spec files or filter`** — if selected, list the discovered spec files/tags in a follow-up `ask_question` (`is_multi_select: true`). If there are more than ~8 spec files, group options by module/folder or tag (or accept a keyword/glob filter) instead of listing every file individually
- **`Install a new test based on current code`** — triggers **New-Test Expansion** below

### 2. New-Test Expansion (If Selected)
Re-analyze the current codebase (especially recent/untested modules, new routes, forms, endpoints, or edge cases), recommend new test suites or new spec files/cases, let the user select which ones to add via `ask_question`, scaffold and verify them, and update `.test-ninja.json`.

### 3. Execute Selected Tests (Fastest → Broadest)
Load the corresponding `references/*.md` rules for the selected suites and run them in order:
1. Static & Build
2. Unit, Domain & Boundary
3. Surface Simulations (Playwright E2E / API / CLI)
4. Mobile / Native Checks

---

## Failure Handling & Reporting

- **Do NOT modify app code automatically on failure** unless the user explicitly asked to auto-fix.
- Report results concisely with:
  1. **Detected / Active Profile** and suites executed.
  2. **Results Summary** (exact commands and pass/fail/skip counts).
  3. **Failures & Root Causes**: Exact file paths, reproduction steps, and observed error output—then ask the user if they want you to fix the uncovered flaws.
