/* presenter.js — the on-screen info layer of the 3D tour: info card (top), caption bar and controls (bottom).
   Van Gogh presents every beat in his own words (script.js): the caption shows the line he is saying, he
   talks and gestures in 3D (VanGogh.talk / VanGogh.gesture / VanGogh.pose) and the tour waits for the viewer's
   Next. Play starts an optional auto-tour (off at start). No speech synthesis: captions only.
   Keys (tour.js keeps arrows, space, PageUp/Down, Home/End, R): K = play / pause, H = hide / show this layer.
   Names: edit SPEAKER_NAMES below, or open the page with ?speakers=Ana,Ben,... (position = speaker number). */
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc || !doc.body) return;

  /* ===== PRESENTER CONFIG: speaker names (edit here; order = speaker 1..10) ===== */
  var SPEAKER_NAMES = ['Speaker 1', 'Speaker 2', 'Speaker 3', 'Speaker 4', 'Speaker 5',
                       'Speaker 6', 'Speaker 7', 'Speaker 8', 'Speaker 9', 'Speaker 10'];
  /* ===== end config ===== */

  var names = SPEAKER_NAMES.slice();
  try {
    var m = /[?&]speakers=([^&#]*)/.exec(root.location.search || '');
    if (m) m[1].split(',').slice(0, 10).forEach(function (s, i) {
      var v = ''; try { v = decodeURIComponent(s.replace(/\+/g, ' ')); } catch (e) { v = s; }
      v = v.trim().slice(0, 40); if (v) names[i] = v;
    });
  } catch (e) { /* defaults */ }
  for (var q = 0; q < 10; q++) names[q] = (names[q] || '').trim() || ('Speaker ' + (q + 1));
  root.VG_NAMES = names;

  // scene → [scene label, kicker, speaker (1..10 | 'all' | 'tba' | 0)]; the title comes from AirType.title(id)
  var META = {
    s01:['Scene 1 of 14','Front matter \u00B7 Executive summary and verified facts','all'],
    s02:['Scene 2 of 14','Concept 10 \u00B7 Material and non-material culture',1], s03:['Scene 3 of 14','Concept 2 \u00B7 Imagined communities',2],
    s04:['Scene 4 of 14','Concept 18 \u00B7 Syncretism',3], s05:['Scene 5 of 14','Concept 1 \u00B7 Symbolism',4],
    s06:['Scene 6 of 14','Concept 15 \u00B7 Family as deep root',5], s07:['Scene 7 of 14','Concept 6 \u00B7 Cultural iceberg',6],
    s08:['Scene 8 of 14','Concept 17 \u00B7 Three kinds of cultural diffusion',7], s09:['Scene 9 of 14','Concept 8 \u00B7 Glocalization',8],
    s10:['Scene 10 of 14','Concept 14 \u00B7 Status symbols and reverse status',9], s11:['Scene 11 of 14','Concept 20 \u00B7 Cross-cultural ethics',10],
    s12:['Scene 12 of 14','Deep-dive and future plan','tba'],
    s13:['Scene 13 of 14','Recommendations drawn from concepts 1, 6, 8, 14, 15, 17, 18, 20','all'],
    s13c:['Scene 14 of 14','Conclusion','all'], s14:['Appendix','Appendices \u00B7 Sources',0] };
  function titleOf(id) { return AT && AT.title ? AT.title(id) : id; }
  var ORDER = Object.keys(META);
  var FACING_VIEWER = [-0.65, 1.32, 3.21];       // the direction the painter module assumes at the bench

  // ------------------------------------------------------------------ DOM
  var CSS = '' +
    '.pv-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}' +
    '#pv-top,#hud{position:fixed;z-index:8;box-sizing:border-box;font:14px/1.3 Georgia,serif;color:#f4ead7}' +
    '#pv-top{left:0;right:0;top:0;display:flex;align-items:center;gap:6px 28px;padding:8px clamp(12px,2.2vw,32px) 12px;background:linear-gradient(rgba(23,16,13,.9),rgba(23,16,13,.7) 70%,rgba(23,16,13,0));pointer-events:none}' +
    '#pv-top a,#pv-top button{pointer-events:auto}' +
    '.pv-col{display:flex;flex-direction:column;gap:3px;min-width:0}' +
    '.pv-mid{flex:1 1 auto}' +
    '.pv-small{font:600 11px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;text-transform:uppercase;color:#e3b34d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.pv-title{font:700 clamp(16px,1.35vw,22px)/1.15 Georgia,serif;color:#fbf0d8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.pv-head{position:relative;font:700 clamp(13px,1.05vw,17px)/1.2 Georgia,serif;color:#fbf0d8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.pv-head.swap{animation:pv-swipe .4s ease-out}' +
    '@keyframes pv-swipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}' +
    '.pv-strip{display:flex;gap:4px;list-style:none;margin:0;padding:0}' +
    '.pv-strip li{width:22px;height:22px;box-sizing:border-box;border:1px solid rgba(227,179,77,.55);border-radius:50%;font:600 11px/20px ui-monospace,Menlo,Consolas,monospace;text-align:center;color:rgba(244,234,215,.6);background:rgba(23,16,13,.5)}' +
    '.pv-strip li.lit{background:#f2c12e;border-color:#f2c12e;color:#2a1209}' +
    '.pv-strip li.pulse{animation:pv-pulse 1.4s ease-out 1}' +
    '@keyframes pv-pulse{0%{box-shadow:0 0 0 0 rgba(242,193,46,.9)}100%{box-shadow:0 0 0 12px rgba(242,193,46,0)}}' +
    '.pv-strip-row{display:flex;align-items:center;gap:10px}' +
    '.pv-spname{font-size:13px;color:#f6d58c;white-space:nowrap}' +
    '.pv-right{display:flex;align-items:center;gap:14px;flex:0 0 auto}' +
    '.pv-step{display:flex;align-items:center;gap:8px;font:600 12px/1 ui-monospace,Menlo,Consolas,monospace;white-space:nowrap}' +
    '.pv-pips{display:flex;gap:3px}.pv-pips i{width:7px;height:7px;border-radius:50%;border:1px solid #e3b34d;box-sizing:border-box}.pv-pips i.on{background:#e3b34d}' +
    '.pv-link{color:#f2c12e;text-decoration:underline;text-underline-offset:3px;white-space:nowrap;padding:6px 2px}' +
    '#hud{left:50%;transform:translateX(-50%);bottom:max(12px,1.6vh);width:min(1040px,66vw);background:rgba(23,16,13,.86);border:1px solid #e3b34d;border-radius:8px;padding:9px 14px 10px}' +
    '#pv-cap{display:flex;gap:12px;align-items:baseline;min-height:2.7em}' +
    '.pv-cap-l{flex:0 0 auto;font:700 11px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;color:#e3b34d}' +
    '.pv-cap-l::after{content:"";display:inline-block;width:.55em;height:.55em;margin-left:.45em;border-radius:50%;background:#e3b34d;opacity:.25}' +
    '#hud.talking .pv-cap-l::after{animation:pv-talk .9s ease-in-out infinite}' +
    '@keyframes pv-talk{50%{opacity:1;transform:scale(1.2)}}' +
    '.pv-cap-t{margin:0;font-size:clamp(16px,.95vw + 5px,24px);line-height:1.3;color:#fbf0d8}' +
    '.pv-ctl{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:center}' +
    '.pv-ctl button,#pv-show{font:600 14px/1 Georgia,serif;background:#a9291d;color:#fff;border:0;padding:9px 14px;min-height:36px;border-radius:4px;cursor:pointer}' +
    '.pv-ctl button:hover,#pv-show:hover{background:#c23324}' +
    '.pv-ctl button[aria-pressed="true"]{background:#e3b34d;color:#2a1209}' +
    '.pv-ctl button:disabled{opacity:.45;cursor:default}' +
    '.pv-ctl .sp{flex:1}.pv-ctl .pv-quiet{background:transparent;border:1px solid #e3b34d;color:#f4ead7}' +
    '#pv-show{position:fixed;z-index:8;right:12px;bottom:12px;display:none}' +
    'html.pv-off #pv-top,html.pv-off #hud{display:none}html.pv-off #pv-show{display:block}' +
    '@media (max-aspect-ratio:4/5),(max-width:640px){' +
    '#pv-top{flex-wrap:wrap;gap:3px 10px;padding:6px 10px 10px}.pv-col.pv-lt{display:none}.pv-mid{flex:1 1 100%;order:1}.pv-right{order:2;flex:1 1 100%;justify-content:space-between;gap:8px}' +
    '.pv-small{font-size:10px}.pv-head{font-size:13px}.pv-strip li{width:18px;height:18px;font-size:10px;line-height:16px}.pv-strip{gap:3px}.pv-spname{display:none}' +
    '.pv-mid .pv-strip-row{display:none}.pv-right .pv-strip-mobile{display:flex}' +
    '#hud{left:8px;right:8px;width:auto;transform:none;bottom:8px;padding:7px 10px 8px}' +
    '#pv-cap{min-height:0;flex-direction:column;gap:3px}.pv-cap-t{font-size:15px}' +
    '.pv-ctl{gap:5px;margin-top:6px}.pv-ctl .sp{display:none}.pv-ctl button{padding:8px 7px;font-size:12px}}' +
    '.pv-strip-mobile{display:none;align-items:center;gap:8px}' +
    '@media (prefers-reduced-motion:reduce){.pv-head.swap,.pv-strip li.pulse{animation:none}#hud.talking .pv-cap-l::after{animation:none;opacity:1}}';

  var style = doc.createElement('style'); style.id = 'pv-style'; style.textContent = CSS; doc.head.appendChild(style);

  function el(tag, cls, parent, txt) { var e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
  var top = el('div', '', doc.body); top.id = 'pv-top'; top.setAttribute('role', 'region'); top.setAttribute('aria-label', 'Presenter: where we are in the talk');
  var colL = el('div', 'pv-col pv-lt', top), actEl = el('div', 'pv-small', colL), titleEl = el('div', 'pv-title', colL);
  var colM = el('div', 'pv-col pv-mid', top), headEl = el('div', 'pv-head', colM), stripRow = el('div', 'pv-strip-row', colM);
  var strip = el('ol', 'pv-strip', stripRow); strip.setAttribute('aria-label', 'Speakers');
  var slots = []; for (var si = 1; si <= 10; si++) { var li = el('li', '', strip, String(si)); li.title = names[si - 1]; slots.push(li); }
  var spnameEl = el('span', 'pv-spname', stripRow);
  var colR = el('div', 'pv-right', top);
  var mobStrip = el('div', 'pv-strip-mobile', colR), mobAct = el('span', 'pv-small', mobStrip);
  var stepEl = el('div', 'pv-step', colR), stepT = el('span', '', stepEl), pips = el('span', 'pv-pips', stepEl);
  var link = el('a', 'pv-link', colR, '← Slides'); link.href = '../'; link.title = 'Back to the slide deck';

  var hud = el('div', '', doc.body); hud.id = 'hud'; hud.setAttribute('aria-label', 'Van Gogh presenter controls');
  var cap = el('div', '', hud); cap.id = 'pv-cap'; cap.setAttribute('aria-hidden', 'true');
  el('span', 'pv-cap-l', cap, 'VAN GOGH'); var capT = el('p', 'pv-cap-t', cap);
  var ctl = el('div', 'pv-ctl', hud);
  function btn(id, label, aria, cls) { var b = el('button', cls || '', ctl, label); b.type = 'button'; b.id = 'pv-' + id; b.setAttribute('aria-label', aria); b.title = aria; return b; }
  var bPrev = btn('prev', '‹ Back', 'Previous step'), bPlay = btn('play', 'Play', 'Play the auto-tour (K)'), bNext = btn('next', 'Next ›', 'Next step');
  bPlay.setAttribute('aria-pressed', 'false');
  var bRe = btn('replay', '↻ Replay', 'Replay what he says at this step', 'pv-quiet');
  el('span', 'sp', ctl);
  var bRead = btn('read', 'Read (R)', 'Read the full text of this scene (R)', 'pv-quiet'), bHide = btn('hide', 'Hide', 'Hide the presenter panels (H)', 'pv-quiet');
  var bShow = el('button', '', doc.body, 'Show presenter'); bShow.id = 'pv-show'; bShow.type = 'button'; bShow.setAttribute('aria-label', 'Show presenter (H)');
  var live = el('div', 'pv-sr', doc.body); live.id = 'pv-live'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');

  // ------------------------------------------------------------------ state
  var T = null, G = null, AT = root.AirType, VG = root.VanGogh;
  var token = 0, timers = [], playing = false, ended = false, hidden = false, prevSpeaker = null, cur = null, liveTimer = 0, running = false;
  function reduced() { return !!(T && T.reduced && T.reduced()); }
  function later(fn, ms) { var t = root.setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(function (t) { root.clearTimeout(t); }); timers = []; }
  function sleep(ms, tok) { return new Promise(function (res) { later(function () { res(tok === token); }, Math.max(0, ms)); }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function portrait() { return root.innerWidth / root.innerHeight < 0.8; }
  function relayout() { if (AT && AT.relayout) { try { AT.relayout(); } catch (e) { /* the words stay where they were */ } } }

  // ------------------------------------------------------------------ card
  function updateCard(n, b) {
    var id = b[0], step = b[1], meta = META[id] || ['', '', 0], sv = meta[2], num = typeof sv === 'number' ? sv : 0, all = sv === 'all';
    var nm = num ? names[num - 1] : all ? 'All 10 speakers' : sv === 'tba' ? 'Speaker to be assigned' : '';
    var heading = (nm || meta[0]) + (meta[1] ? ' \u00B7 ' + meta[1] : '');
    var sChanged = prevSpeaker !== String(sv);
    if (headEl.textContent !== heading) {
      headEl.textContent = heading;
      if (sChanged && !reduced()) { headEl.classList.remove('swap'); void headEl.offsetWidth; headEl.classList.add('swap'); }
    }
    actEl.textContent = meta[0];
    titleEl.textContent = titleOf(id); titleEl.title = titleOf(id);
    spnameEl.textContent = nm || meta[0];
    var steps = 0; T.beats.forEach(function (x) { if (x[0] === id) steps++; });
    stepT.textContent = 'Step ' + (step + 1) + ' / ' + steps;
    mobAct.textContent = meta[0].replace('Scene ', '').replace(' of ', '/');
    while (pips.firstChild) pips.removeChild(pips.firstChild);
    for (var k = 0; k < steps; k++) { var p = doc.createElement('i'); if (k <= step) p.className = 'on'; pips.appendChild(p); }
    slots.forEach(function (li, i) {
      li.classList.toggle('lit', all || (num && i === num - 1));
      if (num && i === num - 1) li.setAttribute('aria-current', 'true'); else li.removeAttribute('aria-current');
      li.classList.remove('pulse');
    });
    if (num && step === 0 && sChanged && !reduced()) { var s = slots[num - 1]; void s.offsetWidth; s.classList.add('pulse'); }
    prevSpeaker = String(sv);
    bPrev.disabled = n === 0; bNext.disabled = n === T.count - 1;
  }

  function setCaption(t) {
    capT.textContent = t || '';
    capT.style.fontSize = '';
    try {
      var fs = parseFloat(root.getComputedStyle(capT).fontSize), maxH = () => fs * 1.3 * (portrait() ? 5.2 : 3.2), g = 0;
      while (g++ < 14 && capT.getBoundingClientRect().height > maxH() && fs > 14) { fs -= 1; capT.style.fontSize = fs + 'px'; }
    } catch (e) { /* default size */ }
    relayout();
  }
  function setLive(t) { root.clearTimeout(liveTimer); liveTimer = root.setTimeout(function () { live.textContent = t; }, 600); }
  function syncButtons() {
    bPlay.setAttribute('aria-pressed', playing ? 'true' : 'false');
    var lab = ended && !playing ? 'Replay tour' : playing ? 'Pause' : 'Play';
    bPlay.textContent = lab; bPlay.setAttribute('aria-label', lab === 'Pause' ? 'Pause the auto-tour (K)' : lab === 'Play' ? 'Play the auto-tour (K)' : 'Replay the tour from the start (K)');
  }

  // ------------------------------------------------------------------ talk
  function estimate(text) {                      // how long a caption line is on, by its length
    var words = 0, pauses = 0, re = /(\S+)/g, mm;
    while ((mm = re.exec(text))) { words++; var c = mm[1].slice(-1); if (c === ',') pauses += 160; else if ('.;:?!'.indexOf(c) > -1) pauses += 320; }
    return Math.max(1800, Math.min(14000, 300 * words + 600 + pauses));
  }
  function partsOf(b) {
    var id = b[0], step = b[1], beat = (root.VGScript && root.VGScript[id] || [])[step], meta = META[id] || ['', '', 0];
    if (!beat) return { parts: [{ g: 'open', text: titleOf(id) + '.', aim: '' }], min: 0 };
    var parts = beat.parts.map(function (p) { return { g: p[0] || 'point', text: p[1] || '', aim: p[2] || '' }; });
    if (beat.handoff && typeof meta[2] === 'number' && meta[2]) parts.unshift({ g: 'open', text: names[meta[2] - 1] + "'s part: " + titleOf(id) + '.', aim: '', handoff: true });
    return { parts: parts, min: beat.min || 0 };
  }
  function vgState() { try { return VG && VG.state ? VG.state() : null; } catch (e) { return null; } }
  function beatPoint(b) {
    var info = AT && AT.beatInfo ? AT.beatInfo(b[0], b[1]) : null, f = info ? (portrait() ? info.tall : info.wide) : null;
    return f && typeof f !== 'string' ? f : null;
  }
  // 'x:<exhibit>' (Exhibits.P) | 'p:<room point>' (AirType.point) | 'm:<mask feature>' (handled at the bench)
  function aimPoint(a) {
    if (!a) return null;
    var k = a.slice(0, 2), n = a.slice(2);
    return k === 'x:' ? (root.Exhibits && root.Exhibits.P && root.Exhibits.P[n]) || null : k === 'p:' ? (AT && AT.point ? AT.point(n) : null) : null;
  }
  function perform(part, b) {
    if (!VG) return;
    var s = vgState(), seated = !!(s && s.body && s.body.mode === 'seated'), p = aimPoint(part.aim);
    try {
      if (seated) {                              // at the bench the pose library owns his arms: 'm:' points at the mask in his hand, 'x:'/'p:' indicates it across the room
        if (part.aim.indexOf('m:') === 0) { VG.pose('point', { feature: part.aim.slice(2), toward: FACING_VIEWER }); if (G && G.forgetPose) G.forgetPose(); }
        else if (p) { VG.pose('indicate', { at: p, toward: FACING_VIEWER }); if (G && G.forgetPose) G.forgetPose(); }
      } else if (part.g === 'point') VG.gesture('point', p || beatPoint(b));
      else VG.gesture(part.g);
      if (p && AT && AT.aim) AT.aim(p);          // the leader line goes where his hand goes
      VG.talk(true);
      hud.classList.add('talking');
    } catch (e) { /* the caption still says it */ }
  }
  function silence() { try { if (VG) { VG.talk(false); } } catch (e) { /* ignore */ } hud.classList.remove('talking'); }

  async function runBeat(b, tok) {
    var t0 = Date.now(), pr = partsOf(b), last = T.index() === T.count - 1;
    running = true; ended = false; syncButtons();
    setLive(pr.parts.map(function (p) { return p.text; }).join(' '));
    for (var i = 0; i < pr.parts.length; i++) {
      var p = pr.parts[i];
      if (i && !(await sleep(reduced() ? 120 : 250, tok))) return;
      setCaption(p.text);
      var pi = i - (pr.parts[0] && pr.parts[0].handoff ? 1 : 0);      // the script's part index (the handoff line does not count)
      if (pi >= 0) { if (AT && AT.part) AT.part(pi); if (root.Exhibits && Exhibits.setPart) Exhibits.setPart(b[0], b[1], pi); }
      perform(p, b);
      if (!(await sleep(estimate(p.text), tok))) return;
      silence();
    }
    if (!(await sleep(Math.max(900, pr.min - (Date.now() - t0)), tok))) return;
    running = false;
    if (last) { try { VG && VG.gesture('bow'); } catch (e) { /* ignore */ } playing = false; ended = true; syncButtons(); return; }
    if (playing) T.next();
  }
  function cancel() { token++; clearTimers(); silence(); running = false; }

  // ------------------------------------------------------------------ tour events
  function onBeat(n, b) {
    cur = b; cancel();
    try { if (VG) VG.gesture(null); } catch (e) { /* ignore */ }
    updateCard(n, b);
    if (hidden) return;
    setCaption('…');                        // he is still arriving: the words come when he is there
    root.clearTimeout(liveTimer);
  }
  function onReveal(n, b) {
    if (hidden || !cur || cur !== b) return;
    var tok = token;
    runBeat(b, tok).catch(function (e) { if (root.console) console.warn('[presenter]', e); });
  }
  function replay() {
    if (!cur) return;
    cancel(); try { VG && VG.gesture(null); } catch (e) { /* ignore */ }
    if (G && G.forgetPose) G.forgetPose();
    var tok = token; runBeat(cur, tok).catch(function () { });
  }

  function setHidden(h) {
    hidden = h; doc.documentElement.classList.toggle('pv-off', h);
    if (h) { cancel(); playing = false; syncButtons(); setCaption(''); try { VG && VG.gesture(null); } catch (e) { /* ignore */ } }
    else { relayout(); replay(); }
    try { root.dispatchEvent(new Event('resize')); } catch (e) { /* ignore */ }
  }
  function togglePlay() {
    if (ended && !playing) { playing = true; ended = false; syncButtons(); T.go(0, true); return; }
    playing = !playing; syncButtons();
    if (playing && !running && cur && T.index() < T.count - 1) T.next();   // nothing is being said: carry on
  }

  bPrev.onclick = function () { T.prev(); };
  bNext.onclick = function () { T.next(); };
  bPlay.onclick = togglePlay;
  bRe.onclick = replay;
  bRead.onclick = function () { T.read(); };
  bHide.onclick = function () { setHidden(true); };
  bShow.onclick = function () { setHidden(false); };
  doc.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !T) return;
    var tg = e.target, tag = tg && tg.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (AT && AT.isReaderOpen && AT.isReaderOpen()) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'k') togglePlay(); else if (k === 'h') setHidden(!hidden);
  });
  root.addEventListener('resize', function () { root.setTimeout(relayout, 50); });

  root.Presenter = {
    attach: function (tour, guide) {
      T = tour; G = guide; VG = root.VanGogh; AT = root.AirType;
      T.on('beat', onBeat); T.on('reveal', onReveal); syncButtons();
    },
    names: names, replay: replay, setHidden: setHidden,
    debug: function () { return { playing: playing, running: running, ended: ended, hidden: hidden, caption: capT.textContent, key: cur && cur.join('.') }; }
  };
})(window);
