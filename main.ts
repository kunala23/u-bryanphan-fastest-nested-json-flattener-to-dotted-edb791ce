import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = readdirSync(inDir);
let inName = '';
for (let i = 0; i < files.length; i++) {
  if (files[i].endsWith('.in')) { inName = files[i]; break; }
}
const rows = JSON.parse(readFileSync(inDir + '/' + inName, 'utf8'));

const colIndex = Object.create(null);
const colNames = [];
const cellVals = [];
const cellCols = [];
const rowStarts = new Int32Array(rows.length + 1);
const NEEDS_QUOTE = /[",\n\r]/;

function escapeCell(s) {
  if (!NEEDS_QUOTE.test(s)) return s;
  return '"' + (s.indexOf('"') === -1 ? s : s.replaceAll('"', '""')) + '"';
}

function walk(obj, prefix) {
  for (const k in obj) {
    const v = obj[k];
    const name = prefix === '' ? k : prefix + '.' + k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, name);
    } else {
      let idx = colIndex[name];
      if (idx === undefined) {
        idx = colNames.length;
        colIndex[name] = idx;
        colNames.push(name);
      }
      let cell;
      if (v === null) cell = '';
      else if (typeof v === 'string') cell = escapeCell(v);
      else if (typeof v === 'object') cell = escapeCell(JSON.stringify(v));
      else cell = String(v);
      cellCols.push(idx);
      cellVals.push(cell);
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  rowStarts[r] = cellVals.length;
  walk(rows[r], '');
}
rowStarts[rows.length] = cellVals.length;

const n = colNames.length;
const sortedNames = colNames.slice().sort();
const rank = new Int32Array(n);
const header = new Array(n);
for (let i = 0; i < n; i++) {
  rank[colIndex[sortedNames[i]]] = i;
  header[i] = escapeCell(sortedNames[i]);
}

const pieces = [header.join(',') + '\n'];
for (let r = 0; r < rows.length; r++) {
  const arr = new Array(n).fill('');
  const end = rowStarts[r + 1];
  for (let j = rowStarts[r]; j < end; j++) {
    arr[rank[cellCols[j]]] = cellVals[j];
  }
  pieces.push(arr.join(',') + '\n');
}

writeFileSync(outDir + '/' + inName.slice(0, -3) + '.out', pieces.join(''));
