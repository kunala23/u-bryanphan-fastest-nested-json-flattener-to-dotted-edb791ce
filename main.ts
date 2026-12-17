import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, chmodSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const inName = readdirSync(inDir).find((n) => n.endsWith('.in'));
const rows = JSON.parse(readFileSync(join(inDir, inName), 'utf8'));

const flatRows = [];
const colSet = new Set();
function walk(obj, prefix, out) {
  for (const key of Object.keys(obj)) {
    const name = prefix ? prefix + '.' + key : key;
    const val = obj[key];
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      walk(val, name, out);
    } else {
      out.set(name, val);
      colSet.add(name);
    }
  }
}
for (const row of rows) {
  const out = new Map();
  walk(row, '', out);
  flatRows.push(out);
}

const cols = [...colSet].sort(); // JS default UTF-16 order, per brief
function cell(v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'string') return v;
  return JSON.stringify(v);
}
function quote(s) {
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}

const lines = [cols.map(quote).join(',')];
for (const out of flatRows) {
  lines.push(cols.map((c) => quote(cell(out.get(c)))).join(','));
}

mkdirSync(outDir, { recursive: true });
for (const name of readdirSync(outDir)) rmSync(join(outDir, name), { force: true });
const outPath = join(outDir, inName.replace(/\.in$/, '.out'));
writeFileSync(outPath, lines.join('\n') + '\n', 'utf8');
chmodSync(outPath, 0o644);
