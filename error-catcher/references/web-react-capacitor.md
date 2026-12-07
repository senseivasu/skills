# Adapter: Web / React / Vite / Capacitor

## 1. Build-Time Release Tracking (`vite.config.js`)
Inject `VITE_APP_VERSION`, `VITE_RELEASE_ID` (`v<version>+<gitSha>`), and
`VITE_BUILD_TIME` via Vite `define`:
- Read `package.json` version.
- Run `git rev-parse --short HEAD` inside `try/catch` (fallback `'nogit'`).
- For non-Vite bundlers (Webpack/Next/CRA), use `DefinePlugin` or `NEXT_PUBLIC_RELEASE_ID`.

## 2. Synchronous Logger (`src/utils/errorLogger.js`)
- **Storage**: `localStorage` under a versioned key (`app_error_log_v1`), capped
  at `100` entries. Dispatch a `CustomEvent` on write so open UI views update live.
- **Device Info**: Collect synchronously from `navigator.userAgentData` /
  `navigator.userAgent`, `window.screen`, `window.innerWidth x innerHeight`,
  `navigator.language`, `Intl.DateTimeFormat().resolvedOptions().timeZone`, and
  `navigator.onLine`. If `@capacitor/app` is installed, call `App.getInfo()`
  once asynchronously inside `initErrorLogger()` and cache `nativeBuild`.
- **Capture Hooks (`initErrorLogger`)**:
  - Wrap `console.error` with an `isLogging` re-entrancy guard.
  - `window.addEventListener('error', handler, true)` (**capture phase**) to
    catch both JS `ErrorEvent`s and failed `<script>`/`<link>`/`<img>` loads.
  - `window.addEventListener('unhandledrejection', handler)`.
  - Deduplicate shared events with a `WeakSet` (`handledEvents`).

## 3. Entry Point & Error Boundary
- Call `initErrorLogger()` in `main.jsx` **before** `createRoot(...)`.
- On React 19+, wire `onUncaughtError`, `onCaughtError`, and `onRecoverableError`
  in `createRoot(container, { ... })`.
- In `ErrorBoundary.componentDidCatch(error, errorInfo)`, call
  `logError(error, { source: 'react', stack: errorInfo?.componentStack || error?.stack })`.
- On `GlobalErrorScreen`, display a reassurance banner confirming the error was
  **successfully logged** and can be viewed in **Settings → Error Log**.

## 4. Settings UI Card (`ErrorLog.jsx`)
- Header with active `releaseId` pill and `N / 100` count.
- **Release filter** `<select>` dropdown (`All Releases` + per-release counts).
- Actions: **Test**, **Copy All**, **Export .txt**, **Export .json** (via
  `@capacitor/filesystem` + `@capacitor/share` on native, Blob download on web),
  and **Clear**.
- Expandable rows showing `Release`, `Device`, `Route`, and `Stack`, plus per-entry **Copy**.
