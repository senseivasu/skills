import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const args = { src: './src', out: './icon_options.json', style: 'outline', scope: '', icon: '' };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--src') args.src = argv[++i];
    else if (k === '--out') args.out = argv[++i];
    else if (k === '--style') args.style = argv[++i];
    else if (k === '--scope') args.scope = argv[++i];
    else if (k === '--icon') args.icon = argv[++i];
  }
  return args;
}

const NOISE_RE = /doner|shawarma|wine-list|spa-menu|garbage-truck|remove-follower|frost-date|bucket-notification|best-time|time-trial/i;

function walkFiles(targetPath) {
  const abs = path.resolve(targetPath);
  if (!fs.existsSync(abs)) return [];
  const stat = fs.statSync(abs);
  if (stat.isFile()) return /\.(js|jsx|ts|tsx)$/.test(abs) ? [abs] : [];
  let results = [];
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const full = path.join(abs, entry.name);
    if (entry.isDirectory()) results = results.concat(walkFiles(full));
    else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) results.push(full);
  }
  return results;
}

function getPageGroup(relPath) {
  const norm = relPath.replace(/\\/g, '/');
  if (norm.endsWith('App.jsx')) return 'Navigation / App';
  const m = norm.match(/components\/([^/]+)/);
  if (m) return m[1].replace(/\.(jsx|tsx|js|ts)$/, '');
  return 'Other';
}

function extractContextLabel(lines, lineIdx) {
  const window = lines.slice(Math.max(0, lineIdx - 4), Math.min(lines.length, lineIdx + 5)).join(' ');
  const labelMatch =
    window.match(/aria-label=["']([^"']+)["']/) ||
    window.match(/title=["']([^"']+)["']/) ||
    window.match(/label:\s*["']([^"']+)["']/) ||
    window.match(/>\s*([A-Za-z0-9 &/+-]{2,28})\s*<\/span>/) ||
    window.match(/>\s*([A-Za-z0-9 &/+-]{2,28})\s*<\/button>/);
  return labelMatch ? labelMatch[1].trim() : '';
}

function findLocations(files, iconName, srcRoot) {
  const locs = [];
  const tagRe = new RegExp(`<${iconName}\\b|icon:\\s*${iconName}\\b`);
  for (const f of files) {
    const rel = path.relative(path.dirname(path.resolve(srcRoot)), f).replace(/\\/g, '/');
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (tagRe.test(lines[i])) {
        const label = extractContextLabel(lines, i);
        locs.push({
          file: rel,
          page: getPageGroup(rel),
          line: i + 1,
          label,
        });
      }
    }
  }
  return locs;
}

let lastReqAt = 0;
let rpcId = 1;
async function mcpCall(toolName, args) {
  while (true) {
    const now = Date.now();
    const wait = Math.max(0, 1250 - (now - lastReqAt));
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    lastReqAt = Date.now();

    const res = await fetch('https://iconmcp.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: rpcId++, method: 'tools/call', params: { name: toolName, arguments: args } }),
    });
    const data = await res.json();
    if (data.error) {
      if (data.error.code === -32000 && String(data.error.message).includes('Too many requests')) {
        console.log('Rate limited, waiting 62s...');
        await new Promise(r => setTimeout(r, 62000));
        continue;
      }
      throw new Error(JSON.stringify(data.error));
    }
    const raw = data.result.content[0].text;
    try { return JSON.parse(raw); } catch { return raw; }
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const scanTarget = args.scope || args.src;
  const files = walkFiles(scanTarget);
  const iconSet = new Map();

  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    const rel = path.relative(path.dirname(path.resolve(args.src)), f).replace(/\\/g, '/');

    const lucideRe = /import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"]/g;
    let m;
    while ((m = lucideRe.exec(content)) !== null) {
      for (const item of m[1].split(',').map(s => s.trim()).filter(Boolean)) {
        const orig = item.split(/\s+as\s+/)[0].trim();
        if (!iconSet.has(orig)) iconSet.set(orig, { category: 'lucide-react', files: new Set() });
        iconSet.get(orig).files.add(rel);
      }
    }

    const appRe = /import\s*\{([^}]+)\}\s*from\s*['"][^'"]*AppIcons['"]/g;
    while ((m = appRe.exec(content)) !== null) {
      for (const item of m[1].split(',').map(s => s.trim()).filter(Boolean)) {
        const orig = item.split(/\s+as\s+/)[0].trim();
        if (!iconSet.has(orig)) iconSet.set(orig, { category: 'AppIcons', files: new Set() });
        iconSet.get(orig).files.add(rel);
      }
    }
  }

  let targets = Array.from(iconSet.keys()).sort();
  if (args.icon) {
    targets = [args.icon];
    if (!iconSet.has(args.icon)) {
      iconSet.set(args.icon, { category: 'custom', files: new Set() });
    }
  }

  fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
  const existingOut = fs.existsSync(args.out)
    ? new Map(JSON.parse(fs.readFileSync(args.out, 'utf8')).map(x => [x.existing, x]))
    : new Map();
  const svgCache = new Map();

  console.log(`Scanning ${files.length} files -> ${targets.length} icon(s)`);
  let done = 0;

  for (const name of targets) {
    if (existingOut.has(name)) { done++; continue; }
    const meta = iconSet.get(name);
    const locations = findLocations(files, name, args.src);
    const kebab = name.replace(/Icon$/, '').replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
    const query = kebab.replace(/-/g, ' ');

    const sr = await mcpCall('search_icons', { query, limit: 8 });
    const cands = [];
    const seen = new Set();

    // Prioritize exact base kebab-case match if present in search results
    const rawCands = (sr.icons || sr.results || []).filter(c => c?.name && !NOISE_RE.test(c.name));
    rawCands.sort((a, b) => (a.name === kebab ? -1 : b.name === kebab ? 1 : 0));

    for (const c of rawCands) {
      if (!seen.has(c.name)) {
        seen.add(c.name);
        cands.push(c);
      }
      if (cands.length >= 4) break;
    }

    const options = [];
    for (const c of cands) {
      let svg = svgCache.get(c.name);
      if (!svg) {
        const res = await mcpCall('get_icon', { name: c.name, format: 'svg', style: args.style, size: 24, stroke: 1.5 });
        svg = typeof res === 'string' ? res : (res.svg || res.code || '');
        if (svg && svg.includes('<svg')) svgCache.set(c.name, svg);
      }
      if (svg && svg.includes('<svg')) {
        options.push({
          id: `${c.name}:${args.style}`,
          name: c.name,
          style: args.style,
          label: c.label || c.name,
          set: c.set || '',
          svg,
          suggested: options.length === 0,
        });
      }
    }

    existingOut.set(name, {
      existing: name,
      category: meta.category,
      files: Array.from(meta.files),
      locations,
      defaultQuery: query,
      options,
    });

    done++;
    if (done % 5 === 0 || done === targets.length) {
      fs.writeFileSync(args.out, JSON.stringify(Array.from(existingOut.values()), null, 2));
      console.log(`Progress: ${done}/${targets.length}`);
    }
  }
}

main().catch(err => { console.error(err); process.exit(1); });
