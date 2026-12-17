import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const file = readdirSync(inDir)[0];
const rows = JSON.parse(readFileSync(inDir + '/' + file, 'utf8'));

const quoteRe = /[",\n\r]/;
function fmt(v) {
  if (v === null) return '';
  const t = typeof v;
  if (t === 'string') {
    if (!quoteRe.test(v)) return v;
    return v.indexOf('"') < 0 ? '"' + v + '"' : '"' + v.replaceAll('"', '""') + '"';
  }
  if (t === 'number' || t === 'boolean') return '' + v;
  const s = JSON.stringify(v);
  if (s.indexOf(',') < 0 && s.indexOf('"') < 0) return s;
  return s.indexOf('"') < 0 ? '"' + s + '"' : '"' + s.replaceAll('"', '""') + '"';
}

// Intern every key path in a trie: each distinct path is built and hashed
// once, however many rows repeat it. A dotted key and the nested path with
// the same joined name share a column through colMap.
const cols = [];
const colMap = Object.create(null);
const root = { kids: Object.create(null), name: '', col: -1 };
const outRows = [];
let cells = 0;

function walk(obj, node, idxs, texts) {
  for (const k in obj) {
    const v = obj[k];
    let ch = node.kids[k];
    if (ch === undefined) {
      ch = node.kids[k] = {
        kids: Object.create(null),
        name: node.name ? node.name + '.' + k : k,
        col: -1,
      };
    }
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, ch, idxs, texts);
    } else {
      if (ch.col < 0) {
        let c = colMap[ch.name];
        if (c === undefined) c = colMap[ch.name] = cols.length, cols.push(ch.name);
        ch.col = c;
      }
      idxs.push(ch.col);
      texts.push(fmt(v));
    }
  }
}

for (let i = 0; i < rows.length; i++) {
  const idxs = [], texts = [];
  walk(rows[i], root, idxs, texts);
  cells += idxs.length;
  outRows.push(idxs, texts);
}

const sorted = cols.slice().sort();
const rank = new Int32Array(cols.length);
for (let i = 0; i < sorted.length; i++) rank[colMap[sorted[i]]] = i;
const N = cols.length;
const header = sorted.map(fmt);
const outPath = outDir + '/' + file.slice(0, -3) + '.out';

if (N > 0 && cells * 3 < N * rows.length) {
  // Sparse table: the output is mostly commas. Prefill an exact-size
  // buffer with commas and write only the header names and cell texts
  // into it, so no joined string is built or re-encoded.
  let total = Math.max(0, N - 1) + 1;
  for (const s of header) total += Buffer.byteLength(s);
  const rowBytes = new Int32Array(rows.length);
  for (let r = 0; r < rows.length; r++) {
    let sum = 0;
    for (const s of outRows[r * 2 + 1]) sum += Buffer.byteLength(s);
    rowBytes[r] = N + sum;
    total += N + sum;
  }
  const buf = Buffer.alloc(total, 44);
  let off = 0;
  for (let i = 0; i < header.length; i++) {
    if (i) off++;
    off += buf.write(header[i], off);
  }
  buf[off++] = 10;
  for (let r = 0; r < rows.length; r++) {
    const idxs = outRows[r * 2], texts = outRows[r * 2 + 1];
    for (let i = 0; i < idxs.length; i++) idxs[i] = rank[idxs[i]];
    for (let i = 1; i < idxs.length; i++) {
      const a = idxs[i], b = texts[i];
      let j = i - 1;
      while (j >= 0 && idxs[j] > a) {
        idxs[j + 1] = idxs[j];
        texts[j + 1] = texts[j];
        j--;
      }
      idxs[j + 1] = a;
      texts[j + 1] = b;
    }
    let pos = 0, cur = off;
    for (let i = 0; i < idxs.length; i++) {
      cur += idxs[i] - pos + (pos ? 1 : 0);
      cur += buf.write(texts[i], cur);
      pos = idxs[i] + 1;
    }
    off += rowBytes[r];
    buf[off - 1] = 10;
  }
  writeFileSync(outPath, buf);
} else {
  let out = header.join(',');
  out += '\n';
  const dense = new Array(N);
  for (let r = 0; r < rows.length; r++) {
    const idxs = outRows[r * 2], texts = outRows[r * 2 + 1];
    dense.fill('');
    for (let i = 0; i < idxs.length; i++) dense[rank[idxs[i]]] = texts[i];
    out += dense.join(',');
    out += '\n';
  }
  writeFileSync(outPath, out);
}
