---
name: error-catcher
description: >-
  Use this skill when the user asks to add, extend, or audit an in-app runtime
  error logger, global error catcher, release-correlated crash tracking, device
  diagnostics, or an Error Log viewer in any language, script, or framework.
---

# Error Catcher (Modular)

A stack-adaptive protocol for building a local-first runtime error logger with
**release tracking**, **device/host diagnostics**, **global + silent-failure
capture**, and a **local viewer/retrieval surface** in any project.

## Step 1: Detect Target Stack & Select Adapter

Inspect the project root to identify the language, runtime, and framework, then
read the matching adapter in `./references/`:

| Project Signals | Target Stack | Adapter |
| :--- | :--- | :--- |
| `package.json` with `react`, `vue`, `vite`, `next`, `@capacitor/*` | Web / SPA / Hybrid Mobile | [web-react-capacitor.md](./references/web-react-capacitor.md) |
| `package.json` with `express`, `fastify`, `nestjs`, CLI `bin`, or no DOM | Node.js / TypeScript Backend & CLI | [node-typescript.md](./references/node-typescript.md) |
| `pyproject.toml`, `requirements.txt`, `setup.py`, `manage.py`, `*.py` | Python (CLI, FastAPI, Flask, Django) | [python.md](./references/python.md) |
| `pubspec.yaml`, `build.gradle` (Kotlin/Java), `Package.swift` / `*.xcodeproj` | Flutter / Native Android / Native iOS | [mobile-flutter-native.md](./references/mobile-flutter-native.md) |

If a project combines multiple stacks (e.g. React frontend + Python/Node API),
apply both relevant adapters and correlate them via the same `releaseId`.

## Step 2: Core Pipeline (Stack-Agnostic Contract)

Every implementation must satisfy these five invariants regardless of language:

1. **Release Tracking**:
   - Compute a release identifier at build/startup time:
     `v<version>+<git_short_sha>` (fallback `nogit` if git is unavailable), plus
     `buildTime` (ISO 8601) and `environment` (`production`, `staging`, `development`).
   - Never merge duplicate errors across **different** `releaseId` values so
     regressions can be pinned to the exact deployment that introduced them.

2. **Device / Host Information**:
   - Attach lightweight, zero-secret environment context to every entry:
     `platform`, `os`, `runtime`/`browser`, `appVersion`, `nativeBuild` (if
     mobile), `screen`/`viewport` (if UI), `locale`/`timezone`, and `online`
     status (if applicable).
   - Keep `logError()` **synchronous** and non-blocking; cache any async native
     or OS lookups during initialization.

3. **Capture All Error Paths**:
   - **Uncaught exceptions & crashes** (framework boundary + global runtime hook).
   - **Unhandled async / promise / thread rejections**.
   - **Resource / asset / chunk load failures** (for web/UI apps, use capture-phase listeners).
   - **Error-level logs** (wrap `console.error` / root logger with a re-entrancy guard).
   - **Silent failure audit**: Search for warning logs or user-facing error
     toasts in critical subsystems (sync, auth, DB, storage, network, hardware/GPS)
     and wire `logError` into genuine system failures (skipping validation messages).

4. **Bounded Persistence, Deduplication & Redaction**:
   - Store locally (survives DB/network outages) with a rolling cap (default **100** entries, newest first).
   - Group **consecutive identical** errors (`source`, `message`, `stack`, `releaseId`)
     by incrementing `count` and updating `lastSeen`.
   - Redact `Bearer` tokens, API keys, and URL query strings (`?[REDACTED]`),
     handle circular objects safely, and truncate oversized messages/stacks.

5. **Viewer, Reassurance & Export**:
   - Surface logs in the project's native admin/settings/CLI interface with:
     **Release filter**, source badges, `×N` repeat count, expandable stack +
     device/release metadata, **Test** trigger, **Copy / Export** (`.txt` & `.json`),
     and **Clear**.
   - If the app has a crash/fallback screen, show a clear note that the error
     was **successfully logged** so users know reloading will not lose it.

## Step 3: Verification

1. Add unit tests for: capture normalization, circular/non-serializable payloads,
   consecutive deduplication, **release-boundary separation**, rolling cap
   eviction, corrupted storage recovery, and secret redaction.
2. Run the project's test runner, linter, and production build/syntax check.
