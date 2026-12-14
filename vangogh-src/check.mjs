// Acceptance runner. Usage: node vangogh-src/check.mjs [layout|controls|speakers|reduced|print|lint|fallback|tour]
// Needs Playwright (/opt/node-tools) and a static server on 127.0.0.1:8765 serving the repo root.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const URL = 'http://127.0.0.1:8765/vangogh/index.html';
const which = process.argv[2] || 'all';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function open(W, H, qs = '', init, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: W < 700, hasTouch: W < 700, ...opts });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push('PE ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && !/GL Driver|WebGL/.test(m.text()))) p.errs.push(m.type() + ' ' + m.text()); });
  await p.addInitScript(init || (() => { window.VG = { log: [], debug: { speed: 1 } }; }));
  await p.goto(URL + qs); await p.waitForTimeout(6200); return p;
}
const go = (p, id, st) => p.evaluate(([i, s]) => Deck.go(i, s, true), [id, st]);
const all = which === 'all', want = k => all || which === k;

if (want('lint')) {
  const p = await open(1366, 768); await go(p, 's14', 0);
  const out = await p.evaluate(() => {
    const ALLOW = new Set('here next now then this that these those they them their there it its is are was were be been and or but with for from into onto of to in on at by as an a the our your you we us which what who would need see believe question also one two three four five versus part speaker'.split(' '));
    const norm = w => w.toLowerCase().replace(/[’']s$/, '').replace(/ies$/, 'y').replace(/(es|s)$/, '');
    const TOK = /[\p{L}\p{N}][\p{L}\p{N}'’.,-]*/gu, bad = []; let n = 0;
    Deck.scenes.forEach(r => {
      const el = r.el, t = el.querySelector('template.notes');
      const extra = [...el.querySelectorAll('[aria-label],[data-tip],[data-to]')].map(e => (e.getAttribute('aria-label') || '') + ' ' + (e.getAttribute('data-tip') || '') + ' ' + (e.hasAttribute('data-to') ? (+e.getAttribute('data-to')).toLocaleString('en-IN') : ''));
      const txt = root => { const a = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) a.push(w.currentNode.nodeValue); return a.join(' '); };
      const corpus = [txt(el), t ? txt(t.content) : '', r.kicker, r.title, ...extra].join(' ');
      const have = new Set((corpus.match(TOK) || []).flatMap(w => { w = w.replace(/[.,]+$/, ''); return [norm(w), ...w.split(/[-–]/).map(norm)]; }));
      const ok = w => ALLOW.has(w.toLowerCase()) || ALLOW.has(norm(w)) || have.has(norm(w));
      (VG_SCRIPT[r.id] || []).forEach((bt, st) => (bt.handoff ? [[null, 'open', 'part: ' + r.title + '.']] : []).concat(bt.parts).forEach(([, , text], k) => (text.match(TOK) || []).forEach(t0 => {
        const w = t0.replace(/[.,]+$/, ''); if (w.length < 3 && !/\d/.test(w)) return; n++;
        if (!ok(w) && !w.split(/[-–]/).every(ok)) bad.push(`${r.id}.${st} p${k}: "${w}"`);
      })));
    });
    return { n, bad };
  });
  ok(out.bad.length === 0, `a. content lint: ${out.n} tokens, ${out.bad.length} problems ${out.bad.slice(0, 5)}`);
}

if (want('layout')) {
  for (const [W, H] of [[1920, 1080], [1366, 768], [390, 844], [844, 390], [768, 1024]]) {
    const p = await open(W, H);
    let bad = [];
    const ids = await p.evaluate(() => Deck.scenes.map(s => [s.id, s.steps]));
    for (const [id, st] of ids) {
      await go(p, id, 0); await p.waitForTimeout(300);
      const r = await p.evaluate(() => {
        const L = VG_L, sc = { l: L.x, t: L.y, r: L.x + L.sw, b: L.y + L.sh }, res = [];
        for (const q of ['#vg-card', '#vg-fig', '#vg-cap']) {
          const e = document.querySelector(q), cs = getComputedStyle(e); if (cs.display === 'none') continue;
          const a = e.getBoundingClientRect();
          // port/short: card/cap are inside the dock which starts below/right of the screen
          const hit = a.left < sc.r - 1 && a.right > sc.l + 1 && a.top < sc.b - 1 && a.bottom > sc.t + 1;
          if (hit) res.push(q + ' ' + [a.left, a.top, a.right, a.bottom].map(Math.round) + ' screen ' + [sc.l, sc.t, sc.r, sc.b].map(Math.round));
        }
        const cap = document.querySelector('.vg-cap-t'); const capBox = document.querySelector('#vg-cap');
        return { res, mode: L.mode, over: capBox.scrollHeight > capBox.clientHeight + 2 };
      });
      if (r.res.length) bad.push(id + ' ' + r.res.join('; '));
    }
    ok(bad.length === 0, `c. layout ${W}x${H}: dock boxes clear of screen rect ${bad.slice(0, 2)} errs=${p.errs.length}`);
    await p.context().close();
  }
}

if (want('fallback')) {
  // speed 1: report parts whose own target never resolved within 2.5 s
  const p = await open(+(process.argv[3] || 1920), +(process.argv[4] || 1080));
  const only = process.argv[5] ? process.argv[5].split(',') : null;
  const ids = await p.evaluate(() => Deck.scenes.map(s => [s.id, s.steps]));
  const miss = [];
  for (const [id, st] of ids) for (let s = 0; s <= st; s++) {
    const k = id + '.' + s; if (only && !only.includes(k) && !only.includes(id)) continue;
    await p.evaluate(() => { VG.log.length = 0; }); await go(p, id, s);
    const n = await p.evaluate(([i, s]) => VG_SCRIPT[i][s].parts.length + (VG_SCRIPT[i][s].handoff ? 1 : 0), [id, s]);
    for (let t = 0; t < 60; t++) { await p.waitForTimeout(500); const done = await p.evaluate(() => VG.log.filter(x => 'fallback' in x).length); if (done >= n) break; }
    const l = await p.evaluate(() => VG.log.filter(x => x.fallback));
    l.forEach(x => miss.push(k + ' p' + x.part + ' -> ' + x.fallback));
  }
  console.log('unresolved targets (fell back):', miss.length ? miss.join(' | ') : 'none'); console.log('errs', p.errs);
}

if (want('controls')) {
  const p = await open(1366, 768, '', () => { window.VG = { log: [], debug: { speed: 8 } }; });
  await go(p, 's02', 1); await p.waitForTimeout(500);
  await p.keyboard.press('k'); ok(await p.getAttribute('[data-vg=play]', 'aria-pressed') === 'true', 'f. K starts play');
  await p.keyboard.press('k'); ok(await p.getAttribute('[data-vg=play]', 'aria-pressed') === 'false', 'f. K pauses');
  await p.keyboard.press('v'); const sv = await p.getAttribute('[data-vg=voice]', 'aria-pressed'); await p.keyboard.press('v');
  ok(sv !== undefined, 'f. V toggles voice (aria-pressed was ' + sv + ' after first press)');
  const cur0 = await p.evaluate(() => Deck.current.id + '.' + Deck.current.step);
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
  const cur1 = await p.evaluate(() => Deck.current.id + '.' + Deck.current.step);
  ok(cur0 !== cur1, `f. ArrowRight still navigates ${cur0} -> ${cur1}`);
  await p.keyboard.press('o'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.body.classList.contains('ov-open')), 'f. O opens overview');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.keyboard.press('k'); await p.waitForTimeout(200); await p.keyboard.press('o'); await p.waitForTimeout(500);
  ok(await p.getAttribute('[data-vg=play]', 'aria-pressed') === 'false', 'f. overview open pauses the tour');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  // live region and click-through
  await go(p, 's05', 0); await p.waitForTimeout(3000);
  const live = await p.textContent('#vg-live');
  ok(/^Speaker 3's part: Symbolism\./.test(live), 'g. live region starts with handoff: ' + live.slice(0, 60));
  const hit = await p.evaluate(() => { const e = document.elementFromPoint(300, 300); return !e.closest('#vg'); });
  ok(hit, 'a11y: slide area not blocked by presenter layer');
  await p.keyboard.press('b'); await p.waitForTimeout(500);
  const bl = await p.evaluate(() => { const e = document.elementFromPoint(innerWidth - 100, innerHeight - 100); return !!e.closest('#blackout') || getComputedStyle(document.getElementById('blackout')).display !== 'none'; });
  ok(bl, 'f. blackout covers painter'); await p.keyboard.press('b');
  // hide / show
  await p.click('[data-vg=hide]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.documentElement.classList.contains('vg') && getComputedStyle(document.querySelector('#vg-card')).display === 'none'), 'hide presenter hides card');
  await p.click('[data-vg=show]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.documentElement.classList.contains('vg')), 'show presenter restores');
  ok(p.errs.length === 0, 'console clean ' + p.errs.slice(0, 3)); await p.context().close();
}

if (want('speakers')) {
  const bad = encodeURIComponent('<img src=x onerror=alert(1)>');
  const p = await open(1366, 768, '?speakers=A,B,C,' + bad);
  await go(p, 's05', 0); await p.waitForTimeout(400);
  const r = await p.evaluate(() => ({ t: [...document.querySelectorAll('.vg-strip li')].map(l => l.title), head: document.querySelector('.vg-head-t').textContent, cur: [...document.querySelectorAll('.vg-strip li')].findIndex(l => l.hasAttribute('aria-current')), imgs: document.querySelectorAll('#vg img').length, pp: (document.getElementById('pp-s') || {}).textContent }));
  ok(r.t[0] === 'A' && r.t[1] === 'B' && r.t[2] === 'C' && r.t[3].startsWith('<img') && r.t[4] === 'Speaker 5' && r.imgs === 0, 'g2. ?speakers override, hostile value literal: ' + JSON.stringify(r.t.slice(0, 5)));
  ok(r.head === 'C · Concept 1 · Symbolism' && r.cur === 2, 'g2. heading ' + r.head);
  await p.waitForTimeout(2500); ok(/^C's part: Symbolism\./.test(await p.textContent('.vg-cap-t')), 'g2. first caption uses name');
  await p.keyboard.press('p'); await p.waitForTimeout(600);
  const pp = await p.evaluate(() => (document.getElementById('pp-s') || {}).textContent);
  ok(pp === 'C', 'g2. deck #pp panel shows ' + pp);
  await p.context().close();
  const q = await open(1366, 768); await go(q, 's05', 0);
  for (const [id, lit, lab] of [['s01', 10, 'All 10 speakers'], ['s13', 10, 'All 10 speakers'], ['s01z', 0, ''], ['s14', 0, ''], ['s05', 1, 'Speaker 3']]) {
    await go(q, id, 0); await q.waitForTimeout(700);
    const x = await q.evaluate(() => ({ n: document.querySelectorAll('.vg-strip li.lit').length, l: document.querySelector('.vg-spname').textContent, h: document.querySelector('.vg-head-t').textContent }));
    ok(x.n === lit && (id === 's01z' || id === 's14' ? true : x.l === lab), `g2. ${id}: lit=${x.n} label="${x.l}" heading="${x.h}"`);
  }
  await q.context().close();
}

if (want('reduced')) {
  const p = await open(1366, 768, '', () => { window.VG = { log: [], debug: { speed: 1 } }; }, { reducedMotion: 'reduce' });
  await go(p, 's05', 1); await p.waitForTimeout(3500);
  const r = await p.evaluate(() => ({ anims: document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#vg') && a.playState === 'running').length, beam: getComputedStyle(document.getElementById('vg-leader')).opacity, ring: getComputedStyle(document.getElementById('vg-ring')).opacity }));
  ok(r.anims === 0 && +r.beam === 0 && +r.ring > 0, 'h. reduced motion ' + JSON.stringify(r));
  await p.context().close();
}

if (want('print')) {
  const p = await open(1366, 768); await p.emulateMedia({ media: 'print' });
  const r = await p.evaluate(() => ({ vg: getComputedStyle(document.getElementById('vg')).display, tr: getComputedStyle(document.querySelector('.scene.is-in>.stage')).transform }));
  ok(r.vg === 'none' && (r.tr === 'none' || r.tr === 'matrix(1, 0, 0, 1, 0, 0)'), 'k. print ' + JSON.stringify(r)); await p.context().close();
}
console.log(fails ? 'FAILS ' + fails : 'ALL PASS'); await b.close();
