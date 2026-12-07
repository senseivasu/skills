# Adapter: Python (CLI, FastAPI, Flask, Django)

## 1. Release Tracking
- Resolve `release_id` from `os.getenv("RELEASE_ID")`, `importlib.metadata.version(pkg)`,
  or `pyproject.toml` + `git rev-parse --short HEAD` (cached at module import).
- Include `environment = os.getenv("APP_ENV", "production")`.

## 2. Host & Runtime Info
Collect via standard library (`platform`, `sys`, `os`, `locale`):
- `os`: `f"{platform.system()} {platform.release()}"`
- `machine`: `platform.machine()`
- `python`: `platform.python_version()`
- `executable`: `os.path.basename(sys.executable)`

## 3. Global & Framework Capture
- **Main thread**: `sys.excepthook` (preserve and delegate to `sys.__excepthook__`).
- **Worker threads**: `threading.excepthook`.
- **Asyncio**: `loop.set_exception_handler(...)` for FastAPI/async scripts.
- **Logging**: Attach a custom `logging.Handler` (level `ERROR`) to the root
  logger with a `threading.local()` re-entrancy guard.
- **Web frameworks**:
  - FastAPI/Starlette: `@app.exception_handler(Exception)`
  - Flask: `@app.errorhandler(Exception)`
  - Django: Custom `process_exception` middleware

## 4. Bounded Persistence & Retrieval
- Store in a thread-safe (`threading.Lock`) rolling JSON file (e.g.
  `~/.local/share/<app>/error_log.json` or `./logs/error_log.json`), capped at
  `100` entries, with `collections.deque` or list slicing.
- Group consecutive identical `(source, message, traceback, release_id)` entries.
- Redact `Bearer ...` tokens and URL query strings via `re.sub`.
- Expose via CLI subcommand (`--errors`, `--clear-errors`, `--export-errors`) or
  an authenticated settings/admin endpoint.
