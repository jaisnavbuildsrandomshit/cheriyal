// Builds vangogh/index.html = ../index.html + injected presenter layer. Never modifies the deck.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const rd = f => readFileSync(join(here, f), 'utf8');
const sha = s => createHash('sha256').update(s).digest('hex');
const deck = readFileSync(join(root, 'index.html'), 'utf8');

const css = rd('vg.css'), boot = rd('vg-boot.js'), dock = rd('vg-dock.html');
const js = ['vg-script.js', 'vg-painter.js', 'vg.js'].map(f => [f, rd(f)]);
for (const [f, s] of [['vg-boot.js', boot], ...js, ['vg-dock.html', dock]]) if (/<\/script/i.test(s)) throw new Error(f + ' contains </script');
if (/<\/style/i.test(css)) throw new Error('vg.css contains </style');

if (deck.split('</head>').length !== 2) throw new Error('deck must contain exactly one </head>');
if (!/<\/body><\/html>\s*$/.test(deck)) throw new Error('deck must end with </body></html>');

// every scene needs a script with data-steps+1 beats
const script = {}; new Function('window', rd('vg-script.js'))(script);
const S = script.VG_SCRIPT, ids = [];
for (const m of deck.matchAll(/<section class="scene[^"]*"[^>]*>/g)) {
  const id = /\bid="([^"]+)"/.exec(m[0])?.[1], n = +(/data-steps="(\d+)"/.exec(m[0])?.[1] || 0);
  if (!id) continue; ids.push(id);
  if (!S[id]) throw new Error('no VG_SCRIPT for ' + id);
  if (S[id].length !== n + 1) throw new Error(`${id}: ${S[id].length} beats vs data-steps ${n}`);
}
for (const k of Object.keys(S)) if (!ids.includes(k)) throw new Error('VG_SCRIPT has unknown scene ' + k);

const head = `<style id="vg-css">\n${css}\n</style>\n<script id="vg-boot">\n${boot}\n</script>\n`;
const tail = `${dock}\n` + js.map(([f, s]) => `<script id="${f.replace(/\.js$/, '')}">\n${s}\n</script>\n`).join('');
const hi = deck.indexOf('</head>');
const bi = deck.lastIndexOf('</body>');
const out = deck.slice(0, hi) + head + deck.slice(hi, bi) + tail + deck.slice(bi);

// round trip: removing the injected blocks must give the deck back byte for byte
const back = out.replace(head, '').replace(tail, '');
if (back !== deck) throw new Error('round-trip mismatch: deck part was altered');
mkdirSync(join(root, 'vangogh'), { recursive: true });
writeFileSync(join(root, 'vangogh', 'index.html'), out);
const nb = Object.values(S).reduce((a, b) => a + b.length, 0);
console.log(`scenes ${ids.length}, beats ${nb}`);
console.log('deck sha256 ', sha(deck)); console.log('round-trip  ', sha(back));
console.log('vangogh/index.html', Buffer.byteLength(out), 'bytes');
