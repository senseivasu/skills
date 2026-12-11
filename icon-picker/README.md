# `icon-picker`

An end-to-end Antigravity skill for auditing React app icons, comparing pragmatic replacements from [IconMCP](https://iconmcp.com/mcp) in an interactive side-by-side HTML demo, and implementing selected icons cleanly.

## Prerequisites
- **Node.js 18+** (uses built-in `fetch` and ES modules)
- **IconMCP** (`https://iconmcp.com/mcp`) configured in `~/.gemini/config/mcp_config.json` (optional for the scripts, which call the endpoint directly)

## Scripts

### 1. Inventory & Fetch Options
```bash
# Full app
node scripts/inventory_and_fetch.mjs --src ./src --out ./icon_options.json --style outline

# Single page / folder / card
node scripts/inventory_and_fetch.mjs --src ./src --scope ./src/components/Dashboard.jsx --out ./icon_options.json

# Single icon
node scripts/inventory_and_fetch.mjs --src ./src --icon ScheduleIcon --out ./icon_options.json
```

### 2. Build Interactive Comparison Demo
```bash
node scripts/build_demo.mjs --data ./icon_options.json --src ./src --out ./icon-demo.html
```
Open `icon-demo.html` in a browser to:
- Filter icons by **Page / Section**, status (`Unselected` / `Selected`), or search by label/file.
- Preview icons at `16px` (button), `20px` (sidebar), or `24px` (default).
- Click **+ More choices** on any card to search IconMCP live for 4 more options.
- Export selections with **Copy Selections JSON** or **Download JSON** (`localStorage` remembers choices across refreshes).

### 3. Apply Selections
```bash
# Full app
node scripts/apply_selections.mjs --selections ./iconmcp-selections.json --src ./src --cache ./icon_options.json

# Scoped (only updates targeted files/icons)
node scripts/apply_selections.mjs --selections ./iconmcp-selections.json --src ./src --cache ./icon_options.json --scope ./src/components/Dashboard.jsx
```
