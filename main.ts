// Fastest Nested JSON Flattener to Dotted CSV (make.fun entry).
// Reads the single /input/<id>.in file (or $MAKEFUN_INPUT_DIR), flattens
// nested plain objects into dotted column names, keeps arrays as compact
// JSON, and writes /output/<id>.out (or $MAKEFUN_OUTPUT_DIR) as CSV with
// columns sorted in JavaScript's default (UTF-16 code unit) order.
// Falls back to stdin -> stdout only when no input directory exists
// (the listing's public sample check pipes stdin; grading uses /input).

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const NEEDS_QUOTES = /[",\r\n]/;

function quoteField(s) {
  if (!NEEDS_QUOTES.test(s)) return s;
  return '"' + s.replaceAll('"', '""') + '"';
}

// Column registry: name -> discovery index. A null-prototype object keeps
// names like "__proto__" and "constructor" ordinary.
const colIndex = Object.create(null);
const colNames = [];

// Flatten one object into `pairs`, an interleaved [columnIndex, cell, ...]
// array. `prefix` is the dotted path so far ('' at the row root).
function flatten(obj, prefix, pairs) {
  for (const key in obj) {
    const v = obj[key];
    const name = prefix === '' ? key : prefix + '.' + key;
    const t = typeof v;
    if (t === 'string') {
      pairs.push(columnOf(name), quoteField(v));
    } else if (t === 'number') {
      pairs.push(columnOf(name), String(v));
    } else if (t === 'boolean') {
      pairs.push(columnOf(name), v ? 'true' : 'false');
    } else if (v === null) {
      pairs.push(columnOf(name), '');
    } else if (Array.isArray(v)) {
      pairs.push(columnOf(name), quoteField(JSON.stringify(v)));
    } else {
      // Nested plain object: recurse. An empty object names no column.
      flatten(v, name, pairs);
    }
  }
}

function columnOf(name) {
  let idx = colIndex[name];
  if (idx === undefined) {
    idx = colNames.length;
    colIndex[name] = idx;
    colNames.push(name);
  }
  return idx;
}

function convert(text) {
  const rows = JSON.parse(text);
  const flatRows = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const pairs = [];
    flatten(rows[i], '', pairs);
    flatRows[i] = pairs;
  }

  const n = colNames.length;
  const sorted = colNames.slice().sort(); // default sort: UTF-16 code units
  // position[discoveryIndex] = index in sorted order
  const position = new Int32Array(n);
  for (let i = 0; i < n; i++) position[colIndex[sorted[i]]] = i;

  const lines = new Array(rows.length + 1);
  const header = new Array(n);
  for (let i = 0; i < n; i++) header[i] = quoteField(sorted[i]);
  lines[0] = header.join(',');

  // One reusable cell buffer: wide sparse tables would otherwise pay a
  // full fill of every column for every row. Only the slots a row used
  // are reset afterwards.
  const cells = new Array(n).fill('');
  for (let i = 0; i < rows.length; i++) {
    const pairs = flatRows[i];
    for (let j = 0; j < pairs.length; j += 2) {
      cells[position[pairs[j]]] = pairs[j + 1];
    }
    lines[i + 1] = cells.join(',');
    for (let j = 0; j < pairs.length; j += 2) {
      cells[position[pairs[j]]] = '';
    }
  }
  return lines.join('\n') + '\n';
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let inputName = null;
try {
  const names = readdirSync(inputDir);
  for (const name of names) {
    if (name.endsWith('.in')) { inputName = name; break; }
  }
  if (inputName === null && names.length > 0) inputName = names[0];
} catch {
  inputName = null;
}

if (inputName !== null) {
  const text = readFileSync(inputDir + '/' + inputName, 'utf8');
  const outName = inputName.endsWith('.in')
    ? inputName.slice(0, -3) + '.out'
    : inputName + '.out';
  writeFileSync(outputDir + '/' + outName, convert(text));
} else {
  // No input directory (public sample check): stdin -> stdout.
  const text = readFileSync(0, 'utf8');
  process.stdout.write(convert(text));
}
