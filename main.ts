import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, chmodSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function cellText(value) {
  if (value === null) return '';
  if (Array.isArray(value)) return JSON.stringify(value);
  if (typeof value === 'string') return value;
  return String(value);
}

function flattenInto(obj, prefix, row, columns) {
  for (const key of Object.keys(obj)) {
    const name = prefix ? prefix + '.' + key : key;
    const value = obj[key];
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      flattenInto(value, name, row, columns);
    } else {
      row.set(name, cellText(value));
      columns.add(name);
    }
  }
}

function csvField(text) {
  if (text.includes(',') || text.includes('"') || text.includes('\n') || text.includes('\r')) {
    return '"' + text.replaceAll('"', '""') + '"';
  }
  return text;
}

const inputName = readdirSync(inDir).filter((name) => name.endsWith('.in')).sort()[0];
const rows = JSON.parse(readFileSync(join(inDir, inputName), 'utf8'));
const columns = new Set();
const flatRows = rows.map((obj) => {
  const row = new Map();
  flattenInto(obj, '', row, columns);
  return row;
});
const header = [...columns].sort();
const lines = [header.map(csvField).join(',')];
for (const row of flatRows) {
  lines.push(header.map((name) => csvField(row.get(name) ?? '')).join(','));
}
mkdirSync(outDir, { recursive: true });
for (const name of readdirSync(outDir)) {
  rmSync(join(outDir, name), { force: true });
}
const target = join(outDir, inputName.slice(0, -3) + '.out');
writeFileSync(target, lines.join('\n') + '\n', 'utf8');
chmodSync(target, 0o644);
