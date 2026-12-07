# Adapter: Node.js / TypeScript Backend & CLI

## 1. Release Tracking
- Resolve `releaseId` from `process.env.RELEASE_ID` or `package.json` `version` +
  `git rev-parse --short HEAD` (cached at startup or generated in `build` script).
- Include `environment: process.env.NODE_ENV || 'development'`.

## 2. Host & Runtime Info
Collect synchronously from built-in modules (no extra dependencies):
- `platform: process.platform`, `arch: process.arch`, `osRelease: os.release()`
- `nodeVersion: process.version`, `pid: process.pid`
- `hostname: os.hostname()` (redact if privacy-sensitive), `uptimeSec: Math.floor(process.uptime())`
- `memoryRssMb: Math.round(process.memoryUsage().rss / 1048576)`

## 3. Global & Framework Capture
- `process.on('uncaughtException', (err, origin) => { logError(err, { source: origin }); ... })`
- `process.on('unhandledRejection', (reason) => { logError(reason, { source: 'promise' }); })`
- Wrap `console.error` (with `isLogging` guard) or attach a custom transport to
  `pino` / `winston`.
- **Express / Fastify**: Add a 4-arg error-handling middleware `(err, req, res, next)`
  that calls `logError(err, { source: 'http', route: `${req.method} ${req.path}` })`
  (strip query strings and `Authorization` headers).

## 4. Bounded Persistence & Retrieval
- Store as a rolling JSON array or JSONL file (e.g. `.logs/error-log.json`,
  capped at `100` entries using atomic write or `fs.writeFileSync` inside `try/catch`).
- Provide retrieval via:
  - **CLI**: `<app> errors [--release <id>] [--clear] [--export <path>]`
  - **Admin/Settings API**: `GET /admin/errors?release=...` and `DELETE /admin/errors`
    (protected by existing auth middleware).
