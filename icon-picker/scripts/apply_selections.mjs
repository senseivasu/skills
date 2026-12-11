import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const args = { selections: '', src: './src', cache: '', scope: '' };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--selections') args.selections = argv[++i];
    else if (argv[i] === '--src') args.src = argv[++i];
    else if (argv[i] === '--cache') args.cache = argv[++i];
    else if (argv[i] === '--scope') args.scope = argv[++i];
  }
  return args;
}

function svgToJsxInner(svgStr) {
  const m = svgStr.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  if (!m) throw new Error('Invalid SVG');
  let inner = m[1].trim();
  const attrMap = {
    'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin',
    'stroke-dasharray': 'strokeDasharray', 'stroke-dashoffset': 'strokeDashoffset', 'stroke-miterlimit': 'strokeMiterlimit',
    'stroke-opacity': 'strokeOpacity', 'fill-rule': 'fillRule', 'clip-rule': 'clipRule', 'fill-opacity': 'fillOpacity',
  };
  for (const [k, v] of Object.entries(attrMap)) inner = inner.replace(new RegExp(`\\b${k}=`, 'g'), `${v}=`);
  return inner;
}

async function getOutlineSvg(name, cacheMap) {
  if (cacheMap.has(name)) return cacheMap.get(name);
  const res = await fetch('https://iconmcp.com/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_icon', arguments: { name, format: 'svg', style: 'outline', size: 24, stroke: 1.5 } } }),
  });
  const data = await res.json();
  const raw = data.result.content[0].text;
  let svg = raw;
  try { svg = JSON.parse(raw).svg || raw; } catch {}
  cacheMap.set(name, svg);
  await new Promise(r => setTimeout(r, 1250));
  return svg;
}

function walkFiles(target) {
  const abs = path.resolve(target);
  if (fs.statSync(abs).isFile()) return [abs];
  let out = [];
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    const f = path.join(abs, e.name);
    if (e.isDirectory()) out = out.concat(walkFiles(f));
    else if (/\.(js|jsx|ts|tsx)$/.test(e.name)) out.push(f);
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv);
  const selections = JSON.parse(fs.readFileSync(args.selections, 'utf8')).filter(s => s.iconmcp);
  const cacheMap = new Map();
  if (args.cache && fs.existsSync(args.cache)) {
    for (const item of JSON.parse(fs.readFileSync(args.cache, 'utf8'))) {
      for (const o of item.options || []) if (o.name && o.svg) cacheMap.set(o.name, o.svg);
    }
  }

  const iconMcpPath = path.resolve(args.src, 'components/Shared/IconMcp.jsx');
  fs.mkdirSync(path.dirname(iconMcpPath), { recursive: true });

  const entries = [];
  for (const s of selections) {
    const svg = await getOutlineSvg(s.iconmcp, cacheMap);
    const indented = svgToJsxInner(svg).split('\n').map(l => '  ' + l).join('\n');
    entries.push(`/** IconMCP: ${s.iconmcp} (${s.style || 'outline'}) */\nexport const ${s.existing} = createIcon('${s.existing}', (\n${indented}\n));`);
  }

  const header = `/**\n * Creates a React icon component from IconMCP 16x16 outline SVG nodes.\n */\nfunction createIcon(displayName, nodes) {\n  const IconComponent = ({ size = 24, strokeWidth = 1.5, className = '', ...props }) => {\n    const scaledStroke = typeof strokeWidth === 'number' ? Number(((strokeWidth * 16) / 24).toFixed(3)) : 1;\n    return (\n      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={scaledStroke} strokeLinecap="round" strokeLinejoin="round" className={\`shrink-0 \${className}\`.trim()} {...props}>{nodes}</svg>\n    );\n  };\n  IconComponent.displayName = displayName;\n  return IconComponent;\n}\n\n`;

  if (args.scope && fs.existsSync(iconMcpPath)) {
    let existingCode = fs.readFileSync(iconMcpPath, 'utf8');
    for (const s of selections) {
      const re = new RegExp(`\\/\\*\\* IconMCP:[^*]+\\*\\/\\s*export const ${s.existing} = createIcon\\([\\s\\S]*?\\)\\);\\s*`, 'g');
      existingCode = existingCode.replace(re, '');
    }
    fs.writeFileSync(iconMcpPath, existingCode.trimEnd() + '\n\n' + entries.join('\n\n') + '\n');
  } else {
    fs.writeFileSync(iconMcpPath, header + entries.join('\n\n') + '\n');
  }

  const targetFiles = walkFiles(args.scope || args.src);
  const selectedNames = new Set(selections.map(s => s.existing));
  let updatedFiles = 0;

  for (const f of targetFiles) {
    if (path.resolve(f) === iconMcpPath) continue;
    const orig = fs.readFileSync(f, 'utf8');
    if (!orig.includes('lucide-react')) continue;
    let rel = path.relative(path.dirname(f), iconMcpPath.replace(/\.jsx$/, '')).replace(/\\/g, '/');
    if (!rel.startsWith('.')) rel = './' + rel;

    if (!args.scope) {
      const next = orig.replace(/(['"])lucide-react\1/g, `'${rel}'`);
      if (next !== orig) { fs.writeFileSync(f, next); updatedFiles++; }
    } else {
      const next = orig.replace(/import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"];?/g, (full, inner) => {
        const parts = inner.split(',').map(x => x.trim()).filter(Boolean);
        const moved = [], kept = [];
        for (const p of parts) {
          const origName = p.split(/\s+as\s+/)[0].trim();
          if (selectedNames.has(origName)) moved.push(p); else kept.push(p);
        }
        if (!moved.length) return full;
        const out = [];
        if (kept.length) out.push(`import { ${kept.join(', ')} } from 'lucide-react';`);
        out.push(`import { ${moved.join(', ')} } from '${rel}';`);
        return out.join('\n');
      });
      if (next !== orig) { fs.writeFileSync(f, next); updatedFiles++; }
    }
  }
  console.log(`Applied ${selections.length} icons across ${updatedFiles} file(s).`);
}

main().catch(err => { console.error(err); process.exit(1); });
