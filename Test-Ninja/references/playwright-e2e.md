# Module: Meticulous Playwright E2E Browser Simulations

Applicable to any **Web UI** (SPA, SSR, MPA, or PWA).

## 1. Setup Adaptation
- Check if `@playwright/test` is installed; if not, propose or install it with a dedicated `e2e/` directory and `playwright.config.ts` pointing `webServer` at the app's dev/preview server.
- Use a dedicated test port (e.g., `4173` instead of `3000`/`5173`) with `reuseExistingServer: !process.env.CI` so E2E runs don't collide with a dev server the user already has open.
- Ignore Playwright artifacts (`test-results/`, `playwright-report/`, `blob-report/`, `playwright/.cache/`) in `.gitignore`.

## 2. Five-Point E2E Coverage Checklist
A Playwright suite is only as meticulous as what it explicitly simulates and asserts:

1. **Full Multi-Step Feature Matrix**
   - Group realistic end-to-end user journeys so **every major route, module, and subtype** is exercised—not just a single landing-page smoke test.
   - Verify client-side persistence (`IndexedDB`, `localStorage`, cookies) across navigation and reload.
2. **Negative-Path & Input-Sanitization Tests**
   - Test invalid inputs explicitly: negative numbers (`-5`), decimals in integer-only fields (`12.5`), scientific notation (`1e5`), empty mandatory fields, and out-of-range values.
   - Test **both** keyboard typing (`pressSequentially`) and direct/autofill/paste (`fill`).
3. **Silent Error & Network Hygiene**
   - Attach `page.on('pageerror', ...)` and `page.on('console', ...)` (fail on `console.error` unless expected).
   - Assert no unexpected `4xx`/`5xx` API responses during normal flows.
4. **Responsive & Mobile Viewports**
   - Run key flows under a mobile viewport (e.g., `390x844`) as well as desktop to catch horizontal overflow, clipped modals, or overlapping sticky headers.
5. **Accessibility (a11y) Basics**
   - Prefer semantic locators (`getByRole`, `getByLabel`, `getByPlaceholder`); hard-to-target controls often indicate missing labels or ARIA roles.
   - Run `@axe-core/playwright` on primary views when available.
