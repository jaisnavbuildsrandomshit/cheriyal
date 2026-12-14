// Assemble the single-file page from build sources.
// Each module owns one file; nothing else edits index.html directly.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const ORDER = ['engine.js', 'masks.js', 'dressing.js', 'exterior.js', 'vangogh.js', 'airtype.js', 'leaders.js', 'tour.js'];
const shell = readFileSync('build/shell.html', 'utf8');

let out = '';
for (const f of ORDER) {
  const p = 'build/' + f;
  if (!existsSync(p)) continue;
  const src = readFileSync(p, 'utf8').trim();
  if (!src) continue;
  if (/<\/script/i.test(src)) throw new Error(f + ': contains a closing script tag');
  out += `<script>/* ${f} */\n${src}\n</script>\n`;
}

const html = shell.replace('<!--@scripts-->', out);
writeFileSync('index.html', html);
console.log('index.html', html.length, 'bytes from', ORDER.filter(f => existsSync('build/' + f)).join(', '));
