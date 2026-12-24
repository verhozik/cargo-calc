import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const sw = readFileSync('sw.js', 'utf8');
const m = sw.match(/const FILES = \[([\s\S]*?)\];/);
if (!m) { console.error('sw.js: не найден список FILES'); process.exit(1); }
const list = m[1].match(/'([^']+)'/g).map(s => s.slice(1, -1));
const h = createHash('sha256');
for (const f of list) { try { h.update(readFileSync(f)); } catch (e) { h.update('missing:' + f); } }
const want = 'cargo-' + h.digest('hex').slice(0, 10);
const cur = (sw.match(/const CACHE = '([^']+)'/) || [])[1];
if (cur === want) { console.log('sw cache актуален:', cur); process.exit(0); }
writeFileSync('sw.js', sw.replace(/const CACHE = '[^']+'/, "const CACHE = '" + want + "'"));
console.log('sw cache обновлён:', cur, '→', want);
