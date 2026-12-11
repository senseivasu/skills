import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

function parseArgs(argv) {
  const args = { data: './icon_options.json', src: './src', out: './icon-demo.html' };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--data') args.data = argv[++i];
    else if (argv[i] === '--src') args.src = argv[++i];
    else if (argv[i] === '--out') args.out = argv[++i];
  }
  return args;
}

const args = parseArgs(process.argv);
const pkgJson = path.resolve(path.dirname(path.resolve(args.src)), 'package.json');
const require = createRequire(fs.existsSync(pkgJson) ? pkgJson : import.meta.url);
let React, ReactDOMServer, Lucide;
try {
  React = require('react');
  ReactDOMServer = require('react-dom/server');
  Lucide = require('lucide-react');
} catch {}

const rawData = JSON.parse(fs.readFileSync(args.data, 'utf8'));

function getExistingSvg(item) {
  if (item.existingSvg) return item.existingSvg;
  if (React && ReactDOMServer && Lucide && Lucide[item.existing]) {
    return ReactDOMServer.renderToStaticMarkup(
      React.createElement(Lucide[item.existing], { size: 24, strokeWidth: 1.75 })
    );
  }
  return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="4" width="16" height="16" rx="3"/></svg>';
}

const enriched = rawData.map(item => ({
  ...item,
  existingSvg: getExistingSvg(item),
  pages: Array.from(new Set((item.locations || []).map(l => l.page))).sort(),
}));

const allPages = Array.from(new Set(enriched.flatMap(d => d.pages))).sort();

const html = `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>IconMCP Interactive Selector (${enriched.length} Icons)</title>
  <style>
    :root {
      --bg: #f8fafc; --card: #ffffff; --surface: #f1f5f9; --border: #e2e8f0;
      --text: #0f172a; --muted: #64748b; --accent: #6366f1; --accent-soft: rgba(99,102,241,0.12);
      --green: #10b981; --green-soft: rgba(16,185,129,0.14); --amber: #f59e0b; --amber-soft: rgba(245,158,11,0.15);
      --icon-size: 24px;
    }
    html.dark {
      --bg: #09090b; --card: #18181b; --surface: #111113; --border: #27272a;
      --text: #f4f4f5; --muted: #a1a1aa; --accent: #818cf8; --accent-soft: rgba(129,140,248,0.16);
      --green: #34d399; --green-soft: rgba(52,211,153,0.14); --amber: #fbbf24; --amber-soft: rgba(251,191,36,0.14);
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Inter, system-ui, sans-serif; background: var(--bg); color: var(--text); padding: 20px 24px 64px; line-height: 1.4; }
    .topbar { position: sticky; top: 0; z-index: 20; background: var(--bg); border-bottom: 1px solid var(--border); padding: 14px 0; margin: -20px 0 20px; }
    .topbar-inner { max-width: 1400px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
    .title h1 { margin: 0 0 2px; font-size: 20px; font-weight: 700; }
    .title p { margin: 0; color: var(--muted); font-size: 12px; }
    .controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    input[type="search"], input[type="text"], select, button { background: var(--card); color: var(--text); border: 1px solid var(--border); border-radius: 9px; padding: 7px 11px; font-size: 12.5px; outline: none; }
    button { cursor: pointer; font-weight: 500; }
    button:hover { border-color: var(--accent); }
    button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
    .stats { max-width: 1400px; margin: 0 auto 14px; font-size: 12px; color: var(--muted); display: flex; gap: 16px; justify-content: space-between; flex-wrap: wrap; }
    .grid { max-width: 1400px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(430px, 1fr)); gap: 14px; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
    .card.has-selection { border-color: rgba(129,140,248,0.45); }
    .card-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .name-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .name { font-weight: 600; font-size: 14px; }
    .badge { font-size: 10px; font-weight: 600; padding: 2px 7px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); }
    .badge.picked { background: var(--accent); color: #fff; }
    .badge.unpicked { background: var(--surface); color: var(--muted); border: 1px solid var(--border); }
    .row-body { display: grid; grid-template-columns: 74px 1fr; gap: 10px; align-items: stretch; }
    .current-box { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 8px 4px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; }
    .current-box span { font-size: 9.5px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
    .options-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .opt-btn { background: var(--surface); border: 1.5px solid var(--border); border-radius: 10px; padding: 8px 9px; display: flex; align-items: center; gap: 8px; text-align: left; }
    .opt-btn.selected { border-color: var(--accent); background: var(--accent-soft); box-shadow: 0 0 0 1px var(--accent); }
    .opt-icon { width: 32px; height: 32px; border-radius: 7px; background: var(--card); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .opt-icon svg { width: var(--icon-size); height: var(--icon-size); }
    .opt-info { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .opt-name { font-size: 11.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sug-pill { font-size: 9.5px; padding: 1px 5px; border-radius: 4px; background: var(--green-soft); color: var(--green); font-weight: 600; }
    .new-pill { font-size: 9.5px; padding: 1px 5px; border-radius: 4px; background: var(--amber-soft); color: var(--amber); font-weight: 600; }
    .locs { display: flex; flex-wrap: wrap; gap: 4px; }
    .loc-pill { font-size: 10.5px; padding: 2px 7px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border); color: var(--muted); }
    .card-footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .more-bar { display: flex; gap: 6px; padding-top: 4px; }
    .more-bar input { flex: 1; font-size: 12px; padding: 5px 9px; }
    .toast { position: fixed; bottom: 20px; right: 20px; background: var(--accent); color: #fff; padding: 10px 16px; border-radius: 10px; font-size: 13px; font-weight: 600; opacity: 0; transition: all .2s; pointer-events: none; z-index: 50; }
    .toast.show { opacity: 1; }
  </style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-inner">
      <div class="title">
        <h1>IconMCP Interactive Selector (${enriched.length} Icons)</h1>
        <p>Nothing is pre-selected — pick your choice per icon (auto-saved) or click "+ More choices" to search IconMCP live.</p>
      </div>
      <div class="controls">
        <input id="search" type="search" placeholder="Search icon, page, or label..." />
        <select id="pageFilter">
          <option value="all">All Pages</option>
          ${allPages.map(p => `<option value="${p}">${p}</option>`).join('')}
        </select>
        <select id="filter">
          <option value="all">All Status</option>
          <option value="unselected">Unselected Only</option>
          <option value="selected">Selected Only</option>
        </select>
        <select id="sizeSelect" title="Preview Size">
          <option value="16px">16px (Button)</option>
          <option value="20px">20px (Sidebar)</option>
          <option value="24px" selected>24px (Default)</option>
        </select>
        <button id="useSuggestedBtn" type="button">Fill Unselected w/ Suggested</button>
        <button id="clearBtn" type="button">Clear All</button>
        <button id="themeBtn" type="button">Light / Dark</button>
        <button id="importBtn" type="button">Import JSON</button>
        <input id="importFile" type="file" accept="application/json" style="display:none" />
        <button id="copyBtn" type="button" class="primary">Copy Selections JSON</button>
        <button id="downloadBtn" type="button">Download JSON</button>
      </div>
    </div>
  </div>
  <div class="stats"><div id="statsText"></div><div id="summaryText"></div></div>
  <div class="grid" id="grid"></div>
  <div class="toast" id="toast"></div>

  <script>
    const BASE_DATA = ${JSON.stringify(enriched)};
    const SEL_KEY = 'iconmcp_sel_' + ${JSON.stringify(path.basename(path.resolve(args.src, '..')))};
    const EXTRA_KEY = 'iconmcp_extra_' + ${JSON.stringify(path.basename(path.resolve(args.src, '..')))};

    let selections = JSON.parse(localStorage.getItem(SEL_KEY) || '{}');
    let extraOptions = JSON.parse(localStorage.getItem(EXTRA_KEY) || '{}');
    const openMoreBox = new Set();
    const loadingIcons = new Set();

    function save() {
      localStorage.setItem(SEL_KEY, JSON.stringify(selections));
      localStorage.setItem(EXTRA_KEY, JSON.stringify(extraOptions));
    }
    function showToast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg; t.classList.add('show');
      setTimeout(() => t.classList.remove('show'), 2400);
    }
    function getOptions(d) { return [...d.options, ...(extraOptions[d.existing] || [])]; }

    let rpcId = 100;
    async function mcpCall(toolName, args) {
      const res = await fetch('https://iconmcp.com/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' },
        body: JSON.stringify({ jsonrpc: '2.0', id: rpcId++, method: 'tools/call', params: { name: toolName, arguments: args } }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message || 'IconMCP error');
      const raw = data.result.content[0].text;
      try { return JSON.parse(raw); } catch { return raw; }
    }

    async function fetchMoreChoices(existingName, query) {
      const d = BASE_DATA.find(x => x.existing === existingName);
      if (!d || loadingIcons.has(existingName)) return;
      loadingIcons.add(existingName); render();
      try {
        const sr = await mcpCall('search_icons', { query: query.trim() || d.defaultQuery, limit: 10 });
        const candidates = sr.icons || sr.results || [];
        const haveNames = new Set(getOptions(d).map(o => o.name));
        const toFetch = candidates.filter(c => c.name && !haveNames.has(c.name)).slice(0, 4);
        if (!toFetch.length) { showToast('No new icons found — try different keywords'); return; }
        const fetched = [];
        for (const c of toFetch) {
          const ir = await mcpCall('get_icon', { name: c.name, format: 'svg', style: 'outline', size: 24, stroke: 1.5 });
          const svg = typeof ir === 'string' ? ir : (ir.svg || ir.code || '');
          if (svg && svg.includes('<svg')) fetched.push({ id: c.name + ':outline', name: c.name, style: 'outline', label: c.label || c.name, svg, suggested: false, isNew: true });
        }
        if (!extraOptions[existingName]) extraOptions[existingName] = [];
        extraOptions[existingName].push(...fetched);
        save(); showToast('Added ' + fetched.length + ' more choices');
      } catch (err) { showToast('Error: ' + err.message); }
      finally { loadingIcons.delete(existingName); render(); }
    }

    const grid = document.getElementById('grid');
    const search = document.getElementById('search');
    const filter = document.getElementById('filter');
    const pageFilter = document.getElementById('pageFilter');

    function render() {
      const q = search.value.trim().toLowerCase();
      const cat = filter.value;
      const pg = pageFilter.value;
      const items = BASE_DATA.filter(d => {
        const picked = Boolean(selections[d.existing]);
        if (cat === 'selected' && !picked) return false;
        if (cat === 'unselected' && picked) return false;
        if (pg !== 'all' && !(d.pages || []).includes(pg)) return false;
        if (!q) return true;
        return d.existing.toLowerCase().includes(q)
          || getOptions(d).some(o => o.name.toLowerCase().includes(q))
          || (d.locations || []).some(l => (l.page + ' ' + l.label + ' ' + l.file).toLowerCase().includes(q));
      });
      const selectedCount = BASE_DATA.filter(d => Boolean(selections[d.existing])).length;
      document.getElementById('statsText').textContent = \`Showing \${items.length} of \${BASE_DATA.length} icons\`;
      document.getElementById('summaryText').textContent = \`\${selectedCount} / \${BASE_DATA.length} selected\`;

      grid.innerHTML = items.map(d => {
        const selId = selections[d.existing] || null;
        const opts = getOptions(d);
        const locs = (d.locations || []).slice(0, 4);
        return \`
          <div class="card \${selId ? 'has-selection' : ''}">
            <div class="card-top">
              <div class="name-row">
                <span class="name">\${d.existing}</span>
                \${selId ? \`<span class="badge picked">Picked: \${selId.split(':')[0]}</span>\` : '<span class="badge unpicked">Not selected</span>'}
              </div>
              <span class="badge">\${d.category}</span>
            </div>
            <div class="row-body">
              <div class="current-box"><span>Current</span><div class="opt-icon">\${d.existingSvg}</div></div>
              <div class="options-grid">
                \${opts.map(o => \`
                  <button type="button" class="opt-btn \${selId === o.id ? 'selected' : ''}" data-icon="\${d.existing}" data-opt="\${o.id}">
                    <div class="opt-icon">\${o.svg}</div>
                    <div class="opt-info">
                      <div class="opt-name" title="\${o.name}">\${o.name}</div>
                      <div>\${o.suggested ? '<span class="sug-pill">Suggested</span>' : ''}\${o.isNew ? '<span class="new-pill">New</span>' : ''}</div>
                    </div>
                  </button>
                \`).join('')}
              </div>
            </div>
            <div class="locs">
              \${locs.map(l => \`<span class="loc-pill" title="\${l.file}:\${l.line}">\${l.page}\${l.label ? ' → ' + l.label : ''} (:\${l.line})</span>\`).join('')}
              \${(d.locations || []).length > 4 ? \`<span class="loc-pill">+\${d.locations.length - 4} more</span>\` : ''}
            </div>
            <div class="card-footer">
              <span style="font-size:11px;color:var(--muted)">\${d.files.length} file(s)</span>
              <button type="button" data-more="\${d.existing}" \${loadingIcons.has(d.existing) ? 'disabled' : ''}>\${loadingIcons.has(d.existing) ? 'Searching...' : '+ More choices'}</button>
            </div>
            \${openMoreBox.has(d.existing) ? \`<form class="more-bar" data-form="\${d.existing}"><input type="text" name="query" value="\${d.defaultQuery}" /><button type="submit" class="primary">Find 4 More</button></form>\` : ''}
          </div>\`;
      }).join('');
    }

    grid.addEventListener('click', e => {
      const optBtn = e.target.closest('.opt-btn');
      if (optBtn) {
        const k = optBtn.dataset.icon, v = optBtn.dataset.opt;
        if (selections[k] === v) delete selections[k]; else selections[k] = v;
        save(); render(); return;
      }
      const moreBtn = e.target.closest('[data-more]');
      if (moreBtn) {
        const k = moreBtn.dataset.more;
        if (openMoreBox.has(k)) openMoreBox.delete(k); else openMoreBox.add(k);
        render();
      }
    });
    grid.addEventListener('submit', e => {
      const form = e.target.closest('.more-bar');
      if (!form) return;
      e.preventDefault();
      fetchMoreChoices(form.dataset.form, form.querySelector('input[name="query"]').value);
    });
    search.addEventListener('input', render);
    filter.addEventListener('change', render);
    pageFilter.addEventListener('change', render);
    document.getElementById('sizeSelect').addEventListener('change', e => document.documentElement.style.setProperty('--icon-size', e.target.value));
    document.getElementById('themeBtn').addEventListener('click', () => document.documentElement.classList.toggle('dark'));
    document.getElementById('clearBtn').addEventListener('click', () => { selections = {}; save(); render(); showToast('Cleared all selections'); });
    document.getElementById('useSuggestedBtn').addEventListener('click', () => {
      for (const d of BASE_DATA) if (!selections[d.existing]) { const s = d.options.find(o => o.suggested) || d.options[0]; if (s) selections[d.existing] = s.id; }
      save(); render(); showToast('Filled remaining with Suggested');
    });
    const buildExport = () => BASE_DATA.map(d => ({ existing: d.existing, iconmcp: (selections[d.existing] || '').split(':')[0] || null, style: 'outline' }));
    document.getElementById('copyBtn').addEventListener('click', async () => { await navigator.clipboard.writeText(JSON.stringify(buildExport(), null, 2)); showToast('Copied selections!'); });
    document.getElementById('downloadBtn').addEventListener('click', () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(buildExport(), null, 2)], { type: 'application/json' }));
      a.download = 'iconmcp-selections.json'; a.click(); showToast('Downloaded JSON');
    });
    document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
    document.getElementById('importFile').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        for (const item of JSON.parse(await f.text())) if (item.existing && item.iconmcp) selections[item.existing] = item.iconmcp + ':outline';
        save(); render(); showToast('Imported selections');
      } catch { showToast('Invalid JSON'); }
    });
    render();
  </script>
</body>
</html>`;

fs.writeFileSync(args.out, html);
console.log('Generated demo:', args.out);
