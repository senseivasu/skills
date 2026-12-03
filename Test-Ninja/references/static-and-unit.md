# Module: Static Analysis, Build & Unit / Boundary Tests

Applicable to **every** codebase regardless of language or UI.

## 1. Static Analysis & Build Integrity
Discover and run the project's native checks:
- **TypeScript / JS**: `tsc --noEmit`, ESLint/Biome, and production build (`npm run build`).
- **Python**: `mypy` / `pyright`, `ruff` / `flake8`.
- **Go / Rust**: `go vet ./...`, `cargo check` / `cargo clippy`.

## 2. Unit, Domain & Boundary Suites
Run existing unit tests first (e.g., `vitest run`, `jest`, `pytest`, `go test ./...`, `cargo test`), then audit for missing coverage in:
- **Golden / Reference Datasets**: Known-good domain scenarios with exact expected outputs.
- **Boundary & Extreme Inputs**:
  - `0`, negative numbers, `NaN`, `Infinity`, `MAX_SAFE_INTEGER`.
  - Empty strings `""`, whitespace-only, `null` / `undefined` / `None`.
  - Leap years, timezone/DST boundaries, min/max thresholds, and rounding edges.
- **Invariants**: Calculations must never emit `NaN`, unhandled exceptions, or out-of-range values.

## 3. Runner Isolation Hygiene
- Ensure unit test runners exclude E2E directories (e.g., `vitest run src` or `testPathIgnorePatterns`) so unit runners do not attempt to execute Playwright/Cypress specs.
