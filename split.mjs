// One-time split of the published single-file page into build sources.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const html = readFileSync('index.html', 'utf8');
mkdirSync('build', { recursive: true });
const parts = html.split(/<script>/);
const head = parts[0];
const rest = parts.slice(1).map(s => s.replace(/<\/script>[\s\S]*$/, ''));
const tailIdx = html.lastIndexOf('</script>');
const app = html.slice(html.lastIndexOf('<script>') + 8, tailIdx);
const shell = head + '<!--@scripts-->\n</body></html>\n';
writeFileSync('build/shell.html', shell);
writeFileSync('build/engine.js', rest[0].trim() + '\n');
writeFileSync('build/masks.js', rest[1].trim() + '\n');
writeFileSync('build/dressing.js', rest[2].trim() + '\n');
writeFileSync('build/app.js', app.trim() + '\n');
console.log('shell', shell.length, 'engine', rest[0].length, 'masks', rest[1].length, 'dressing', rest[2].length, 'app', app.length);
