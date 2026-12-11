---
name: icon-picker
description: >-
  End-to-end workflow for auditing existing app icons with UI location context,
  searching pragmatic replacements from IconMCP, generating an interactive
  side-by-side comparison demo, and implementing selected icons in React.
  Supports full-app revamps as well as scoped updates for a single page, card,
  or icon. Use when the user asks to update, revamp, compare, or replace icons
  using IconMCP.
---

# IconMCP Icon Revamp Workflow

Follow this 5-phase process whenever updating or replacing icons with IconMCP (`https://iconmcp.com/mcp`).

## 1. Determine Scope & Complete Icon Inventory
First determine whether the user wants a **Full App** revamp or a **Scoped** update:
- **Single Icon** (e.g., "update the Schedule icon"): pass `--icon <Name>`.
- **Single Card / Component / Page** (e.g., "update icons on the Dashboard" or "in ReminderCard"): pass `--scope <path_or_folder>`.
- **Full App**: omit `--scope` and `--icon` to scan all of `src/`.

Run [inventory_and_fetch.mjs](./scripts/inventory_and_fetch.mjs):
```bash
node "<skill_dir>/scripts/inventory_and_fetch.mjs" --src "./src" --out "<scratch_dir>/icon_options.json" [--scope "<path>"] [--icon "<Name>"] [--style outline]
```
This captures:
1. **Icon library imports** (e.g., `lucide-react`, including multi-line imports).
2. **Custom icon modules** (e.g., `src/components/Shared/AppIcons.jsx`).
3. **Inline `<svg>` UI icons** (excluding non-UI brand/auth logos and splash animations).
4. **UI Page & Position context**: page/component name, line number, and nearby visible label, `aria-label`, or `title`.

## 2. Style Confirmation & Pragmatic Search
1. Confirm target style upfront (`outline` vs `duotone`)—default to `outline` when matching line-icon sets.
2. `inventory_and_fetch.mjs` checks base kebab-case names first, filters novelty hits, throttles to `>= 1250ms` (under IconMCP's **60 req/min** limit), caches incrementally, and fetches **4–6 options** per icon.

## 3. Interactive Side-by-Side Demo
Run [build_demo.mjs](./scripts/build_demo.mjs) and open the resulting HTML in the user's browser:
```bash
node "<skill_dir>/scripts/build_demo.mjs" --data "<scratch_dir>/icon_options.json" --src "./src" --out "<scratch_dir>/icon-demo.html"
```
Features built into `icon-demo.html`:
- **Side-by-side layout:** Current SVG alongside 4–6 IconMCP options.
- **UI Location pills & Page filter:** Shows where each icon is used and lets the user filter by page/section.
- **Size preview:** `16px / 20px / 24px` toggle in the top bar.
- **Suggest, never pre-select:** Tags recommended picks as `Suggested`, leaving all icons unselected (`{}`) until clicked.
- **Remember selections:** Persists `selections` and extra options in `localStorage`, with **Copy Selections JSON**, **Download JSON**, and **Import JSON**.
- **Live "+ More choices":** Queries `https://iconmcp.com/mcp` directly from the browser to append 4 more options per icon.

## 4. Decision & Surgical Implementation
Once the user shares their exported JSON selections, run [apply_selections.mjs](./scripts/apply_selections.mjs):
```bash
node "<skill_dir>/scripts/apply_selections.mjs" --selections "<scratch_dir>/selections.json" --src "./src" --cache "<scratch_dir>/icon_options.json" [--scope "<path>"]
```
- **IconMcp.jsx:** Creates or merges selected icons using a `createIcon(displayName, nodes)` helper (`viewBox="0 0 16 16"`, `strokeWidth` scaled via `(strokeWidth * 16) / 24`, per-element `fill` preserved, no unused `React` import).
- **Respect scope:**
  - **Full App:** Updates all `lucide-react` imports across `src/` to `IconMcp` and re-exports custom icons from `AppIcons.jsx`.
  - **Scoped (Page / Card / Single Icon):** Updates **only** the targeted file(s)/icon(s); if a scoped file still uses untouched `lucide-react` icons, splits only the updated icon(s) into a separate `IconMcp` import without touching unrelated files.

## 5. Verification
1. For Full App revamps, verify 0 remaining `lucide-react` imports in `src/`.
2. Run ESLint on `IconMcp.jsx`, `AppIcons.jsx`, and modified files (`npx.cmd` on Windows PowerShell).
3. Run the production build (`npm.cmd run build` on Windows) and confirm 0 errors.
