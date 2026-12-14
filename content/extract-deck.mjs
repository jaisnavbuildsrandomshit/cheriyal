import fs from 'node:fs';

const SRC = 'C:/Users/icg50/cheriyal-workshop/index.html';
const OUT = 'C:/Users/icg50/AppData/Local/Temp/opencode/deck-content.txt';

const html = fs.readFileSync(SRC, 'utf8');

function decode(s) {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&mdash;/g, '\u2014')
    .replace(/&ndash;/g, '\u2013')
    .replace(/&hellip;/g, '\u2026')
    .replace(/&[a-z]+;/gi, ' ');
}

function tidy(s) {
  return decode(s.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

// scene boundaries
const idx = [];
const re = /<section class="scene[^"]*"[^>]*>/g;
let m;
while ((m = re.exec(html))) idx.push({ start: m.index, end: m.index + m[0].length, tag: m[0] });

const out = [];
const sources = new Map();

for (let i = 0; i < idx.length; i++) {
  const { end, tag } = idx[i];
  const stop = i + 1 < idx.length ? idx[i + 1].start : html.length;
  const body = html.slice(end, stop);

  const attr = (n) => {
    const mm = tag.match(new RegExp(`data-${n}="([^"]*)"`));
    return mm ? decode(mm[1]) : '';
  };
  const id = (tag.match(/id="([^"]+)"/) || [])[1] || '?';

  out.push('');
  out.push('='.repeat(70));
  out.push(`SCENE ${id}  |  ${attr('title')}  |  ${attr('kicker')}  |  steps=${attr('steps')} speaker=${attr('speaker')} time=${attr('time')}`);
  out.push('='.repeat(70));

  // template (notes) blocks
  const tpls = [...body.matchAll(/<template[^>]*>([\s\S]*?)<\/template>/g)];
  let rest = body;
  for (const t of tpls) rest = rest.replace(t[0], '');

  // headings + paragraphs + list items + captions, in document order
  const blockRe = /<(h1|h2|h3|h4|p|li|figcaption|blockquote|dt|dd)\b[^>]*>([\s\S]*?)<\/\1>/g;
  const lines = [];
  let b;
  while ((b = blockRe.exec(rest))) {
    const txt = tidy(b[2]);
    if (!txt) continue;
    if (/^[0-9]+$/.test(txt)) continue;
    const prefix = ['h1', 'h2', 'h3', 'h4'].includes(b[1]) ? '## ' : b[1] === 'li' ? '  - ' : '';
    if (lines[lines.length - 1] !== prefix + txt) lines.push(prefix + txt);
  }
  out.push(...lines);

  // citations
  const cites = [...body.matchAll(/data-cite="([^"]*)"(?:[^>]*data-url="([^"]*)")?/g)];
  const seen = new Set();
  const cs = [];
  for (const c of cites) {
    const k = decode(c[1]);
    if (seen.has(k)) continue;
    seen.add(k);
    cs.push(`  * ${k}${c[2] ? `\n      ${decode(c[2])}` : ''}`);
    sources.set(k, c[2] ? decode(c[2]) : '');
  }
  if (cs.length) out.push('SOURCES:', ...cs);

  // speaker notes
  for (const t of tpls) {
    const txt = tidy(t[1]);
    if (txt) out.push('NOTES:', '  ' + txt);
  }
}

// global source list
out.push('', '', '#'.repeat(70), 'ALL CITATIONS', '#'.repeat(70));
for (const [k, v] of [...sources.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  out.push(`- ${k}` + (v ? `\n    ${v}` : ''));
}

fs.writeFileSync(OUT, out.join('\n'), 'utf8');
console.log('wrote', OUT, out.join('\n').length, 'chars', idx.length, 'scenes');
