// Assemble the single-file page from build sources.
// Each module owns one file; nothing else edits index.html directly.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const ORDER = ['engine.js', 'masks.js', 'dressing.js', 'exhibits.js', 'exterior.js', 'vangogh.js', 'airtype.js', 'leaders.js', 'script.js', 'presenter.js', 'tour.js'];
const shell = readFileSync('build/shell.html', 'utf8');

let out = '';
for (const f of ORDER) {
  const p = 'build/' + f;
  if (!existsSync(p)) throw Error('Missing tour module ' + p);
  const src = readFileSync(p, 'utf8').trim();
  if (!src) throw Error('Empty tour module ' + p);
  if (/<\/script/i.test(src)) throw new Error(f + ': contains a closing script tag');
  out += `<script>/* ${f} */\n${src}\n</script>\n`;
}

if (out.includes("89%") || out.includes("20 million")) throw Error("Excluded figure in tour");
const html = shell.replace('<!--@scripts-->', out);
// NEVER write ./index.html: that is the slide deck. The 3D tour lives at vangogh/index.html.
mkdirSync('vangogh', { recursive: true });
writeFileSync('vangogh/index.html', html);
console.log('vangogh/index.html', html.length, 'bytes from', ORDER.filter(f => existsSync('build/' + f)).join(', '));
