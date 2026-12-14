/* Van Gogh presenter: controller. Observes the deck (never alters it), runs the narration beats. */
(function () {
  'use strict';
  var W = window, D = document, root = D.documentElement, VG = W.VG = W.VG || {};
  var debug = VG.debug = VG.debug || { speed: 1 };
  if (!W.Deck || !W.VG_SCRIPT || !D.getElementById('vg')) return;
  var Deck = W.Deck, rig = VG.rig, SCRIPT = W.VG_SCRIPT;
  function sp() { return debug.speed > 0 ? debug.speed : 1; }
  function $(s, r) { return (r || D).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || D).querySelectorAll(s)); }
  function reduced() { return rig.reduced(); }
  var vg = $('#vg'), card = $('#vg-card'), cap = $('#vg-cap'), capT = $('.vg-cap-t', cap), live = $('#vg-live'), fig = $('#vg-fig');
  var ui = { act: $('.vg-act'), num: $('.vg-num'), spShort: $('.vg-sp-short'), spN: $('.vg-sp-n'), head: $('.vg-head'), headT: $('.vg-head-t'), title: $('.vg-title'),
    spname: $('.vg-spname'), slot: $('.vg-slot'), stepT: $('.vg-step-t'), pips: $('.vg-pips'), strip: $('.vg-strip'), more: $('#vg-more') };
  var btn = {}; $$('[data-vg]').forEach(function (b) { btn[b.getAttribute('data-vg')] = b; });
  var NS = 'http://www.w3.org/2000/svg';
  function names() { return W.VG_NAMES || []; }
  function spkName(v) { try { return Deck.speakerName(v); } catch (e) { return 'Speaker ' + v; } }

  /* ---------- state ---------- */
  var token = 0, curKey = '', curId = '', playing = false, ended = false, beatDone = true, voiceOn = false, hiddenUI = root.classList.contains('vg-off');
  var startTimer = 0, liveTimer = 0, prevSpeaker = null, A = null, lastPart = null, beatTarget = null;
  try { voiceOn = W.localStorage.getItem('vg-voice') === '1' && !!W.speechSynthesis; } catch (e) {}

  var ACT = { s01: 'Prologue · Meet the craft', s01z: 'Act I · The craft', s02: 'Act I · The craft', s04: 'Act I · The craft', s05: 'Act I · The craft',
    s05z: 'Act II · The people', s03: 'Act II · The people', s06: 'Act II · The people', s07: 'Act II · The people',
    s07z: 'Act III · The market', s08: 'Act III · The market', s09: 'Act III · The market', s10: 'Act III · The market', s11: 'Act III · The market',
    s11z: 'Act IV · The plan', s13: 'Act IV · The plan', s14: 'Reference · Sources & transparency' };

  /* ---------- card ---------- */
  function buildCard() {
    for (var i = 1; i <= 10; i++) { var li = D.createElement('li'); li.textContent = String(i); ui.strip.appendChild(li); }
    var nm = names(); $$('li', ui.strip).forEach(function (li, i) { li.title = nm[i] || ('Speaker ' + (i + 1)); });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function updateCard(c) {
    try {
      var r = Deck.scenes[c.index], sv = r.speaker || '', num = /^\d+$/.test(sv) ? parseInt(sv, 10) : 0, all = sv === 'all';
      var act = ACT[r.id] || '', nm = num ? spkName(sv) : (all ? 'All 10 speakers' : '');
      ui.act.textContent = act; ui.num.textContent = pad2(c.index + 1) + ' / ' + Deck.scenes.length;
      var heading = (nm || act) + (r.kicker ? ' · ' + r.kicker : '');
      var changed = ui.headT.textContent !== heading, sChanged = (prevSpeaker !== sv);
      ui.headT.textContent = heading;
      if (changed && sChanged && !reduced()) { ui.head.classList.remove('swap'); void ui.head.offsetWidth; ui.head.classList.add('swap'); }
      ui.title.textContent = r.title;
      ui.spname.textContent = nm; ui.spname.style.display = nm ? '' : 'none';
      ui.slot.textContent = num ? nm + "'s topic — presented by Van Gogh" : all ? "All presenters' topic — presented by Van Gogh" : (r.id === 's14' ? 'Appendix — hosted by Van Gogh' : 'Act opener — hosted by Van Gogh');
      ui.stepT.textContent = 'Step ' + (c.step + 1) + ' of ' + (c.steps + 1);
      while (ui.pips.firstChild) ui.pips.removeChild(ui.pips.firstChild);
      for (var i = 0; i <= c.steps; i++) { var p = D.createElement('i'); if (i <= c.step) p.className = 'on'; ui.pips.appendChild(p); }
      ui.spShort.textContent = ''; var b = D.createElement('b'); b.className = 'vg-sp-n'; b.textContent = nm || act;
      ui.spShort.appendChild(b); ui.spShort.appendChild(D.createTextNode(' · ' + (r.title.length > 28 ? r.title.slice(0, 27) + '…' : r.title) + (c.steps ? ' · ' + (c.step + 1) + '/' + (c.steps + 1) : '')));
      $$('li', ui.strip).forEach(function (li, i) {
        var lit = all || (num && i === num - 1);
        li.classList.toggle('lit', !!lit);
        if (num && i === num - 1) li.setAttribute('aria-current', 'true'); else li.removeAttribute('aria-current');
        li.classList.remove('pulse');
      });
      if (num && c.step === 0 && sChanged) {
        var li2 = ui.strip.children[num - 1]; if (li2 && !reduced()) { void li2.offsetWidth; li2.classList.add('pulse'); }
      }
      prevSpeaker = sv;
    } catch (e) {}
  }
  function setCaption(t) {
    capT.textContent = t || '';
    capT.style.fontSize = '';
    try {
      var min = 14, g = 0;
      while (g++ < 14 && (cap.scrollHeight > cap.clientHeight + 1 || (card.scrollHeight > card.clientHeight + 1 && root.getAttribute('data-vg') !== 'wide')) && parseFloat(getComputedStyle(capT).fontSize) > min) {
        capT.style.fontSize = (parseFloat(getComputedStyle(capT).fontSize) - 1) + 'px';
      }
    } catch (e) {}
  }
  function setLive(t) { clearTimeout(liveTimer); liveTimer = setTimeout(function () { live.textContent = t; }, 600); }
  function syncButtons() {
    btn.play.setAttribute('aria-pressed', playing ? 'true' : 'false');
    var lab = ended && !playing ? 'Replay tour' : (playing ? 'Pause' : 'Play');
    btn.play.textContent = lab; btn.play.setAttribute('aria-label', ended && !playing ? 'Replay tour' : (playing ? 'Pause tour' : 'Play tour'));
    btn.voice.setAttribute('aria-pressed', voiceOn ? 'true' : 'false'); btn.voice.setAttribute('aria-label', 'Voice ' + (voiceOn ? 'on' : 'off'));
    btn.voice.textContent = voiceOn ? 'Voice on' : 'Voice';
  }

  /* ---------- target resolution ---------- */
  function visRect(n) {
    if (n.checkVisibility && !n.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
    var r = n.getBoundingClientRect(), L = r.left, T = r.top, R = r.right, B = r.bottom;
    for (var a = n.parentElement; a && a !== D.body && a !== root; a = a.parentElement) {
      var cs = getComputedStyle(a);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { var q = a.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); }
    }
    L = Math.max(L, 0); T = Math.max(T, 0); R = Math.min(R, W.innerWidth); B = Math.min(B, W.innerHeight);
    if (R - L < 4 || B - T < 4) return null;
    // glyph box for text elements
    if (!(n instanceof SVGElement) && !/^(CANVAS|IMG|VIDEO|SVG)$/i.test(n.tagName)) {
      try {
        var rg = D.createRange(); rg.selectNodeContents(n); var g = rg.getBoundingClientRect();
        if (g.width >= 4 && g.height >= 4) {
          var gl = Math.max(L, g.left), gt = Math.max(T, g.top), gr = Math.min(R, g.right), gb = Math.min(B, g.bottom);
          if (gr - gl >= 4 && gb - gt >= 4) { L = gl; T = gt; R = gr; B = gb; }
        }
      } catch (e) {}
    }
    return { left: L, top: T, right: R, bottom: B };
  }
  function nodesFor(spec, scene) {
    var q = typeof spec === 'string' ? spec : spec.q, has = spec && spec.has, out = [];
    try { out = $$(q).filter(function (n) { return scene.contains(n) && (!has || n.textContent.toUpperCase().indexOf(has.toUpperCase()) > -1); }); } catch (e) {}
    return out;
  }
  function rectOf(nodes, all) {
    var u = null;
    for (var i = 0; i < nodes.length; i++) {
      var r = visRect(nodes[i]); if (!r) continue;
      u = u ? { left: Math.min(u.left, r.left), top: Math.min(u.top, r.top), right: Math.max(u.right, r.right), bottom: Math.max(u.bottom, r.bottom) } : r;
      if (!all) break;
    }
    return u;
  }
  function mkTarget(spec, scene) {
    var all = !!(spec && typeof spec === 'object' && spec.all), nodes = nodesFor(spec, scene), last = 0, cached = null;
    return {
      spec: spec, rect: function () {
        var now = performance.now();
        if (now - last > 250) { nodes = nodesFor(spec, scene); last = now; }
        cached = rectOf(nodes, all); return cached;
      }
    };
  }
  function headingTarget(scene) { return mkTarget('h1,h2,.az-title', scene); }

  /* ---------- ring and leader ---------- */
  var ringU = $('#vg-ring-u'), ringP = $('#vg-ring'), ldU = $('#vg-leader-u'), ldP = $('#vg-leader');
  var jit = []; (function () { var a = 7; for (var i = 0; i < 24; i++) { a = (a * 9301 + 49297) % 233280; jit.push((a / 233280 - .5) * 4); } })();
  var ringKey = '', ringVisible = false, leaderOn = false, leaderT0 = 0;
  function boxOf(rc) {
    var Lr = W.VG_L || { x: 0, y: 0, sw: W.innerWidth, sh: W.innerHeight }, pad = 10;
    var l = Math.max(rc.left - pad, Lr.x), t = Math.max(rc.top - pad, Lr.y), r = Math.min(rc.right + pad, Lr.x + Lr.sw), b = Math.min(rc.bottom + pad, Lr.y + Lr.sh);
    if (r - l < 12) { var m = (l + r) / 2; l = m - 6; r = m + 6; } if (b - t < 12) { var m2 = (t + b) / 2; t = m2 - 6; b = m2 + 6; }
    return { l: l, t: t, r: r, b: b };
  }
  function ringD(bx) {
    var w = bx.r - bx.l, h = bx.b - bx.t, rad = Math.min(18, w / 2, h / 2), pts = [], segs = [];
    function line(x0, y0, x1, y1) { segs.push([x0, y0, x1, y1]); }
    function arc(cx, cy, a0) { for (var i = 0; i < 6; i++) { var A0 = (a0 + i * 15) * Math.PI / 180, A1 = (a0 + (i + 1) * 15) * Math.PI / 180; segs.push([cx + rad * Math.cos(A0), cy + rad * Math.sin(A0), cx + rad * Math.cos(A1), cy + rad * Math.sin(A1)]); } }
    line(bx.l + rad, bx.t, bx.r - rad, bx.t); arc(bx.r - rad, bx.t + rad, -90);
    line(bx.r, bx.t + rad, bx.r, bx.b - rad); arc(bx.r - rad, bx.b - rad, 0);
    line(bx.r - rad, bx.b, bx.l + rad, bx.b); arc(bx.l + rad, bx.b - rad, 90);
    line(bx.l, bx.b - rad, bx.l, bx.t + rad); arc(bx.l + rad, bx.t + rad, 180);
    var lens = segs.map(function (s) { return Math.hypot(s[2] - s[0], s[3] - s[1]); }), tot = lens.reduce(function (a, b) { return a + b; }, 0);
    for (var i = 0; i < 24; i++) {
      var d = tot * i / 24, k = 0; while (k < segs.length - 1 && d > lens[k]) { d -= lens[k]; k++; }
      var s = segs[k], f = lens[k] ? d / lens[k] : 0, x = s[0] + (s[2] - s[0]) * f, y = s[1] + (s[3] - s[1]) * f;
      pts.push([x + jit[i], y + jit[(i * 7) % 24]]);
    }
    var n = pts.length, dd = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var j = 0; j < n; j++) {
      var p0 = pts[(j - 1 + n) % n], p1 = pts[j], p2 = pts[(j + 1) % n], p3 = pts[(j + 2) % n];
      dd += 'C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return dd + 'Z';
  }
  function setRing(rc) {
    var bx = boxOf(rc), key = [bx.l, bx.t, bx.r, bx.b].map(function (v) { return Math.round(v * 2); }).join();
    if (key !== ringKey) { ringKey = key; var d = ringD(bx); ringU.setAttribute('d', d); ringP.setAttribute('d', d); }
    return bx;
  }
  function showRing(rc) {
    ringKey = ''; setRing(rc); ringVisible = true;
    [ringU, ringP].forEach(function (p) {
      p.style.transition = 'none'; p.style.opacity = '1'; p.style.strokeDashoffset = reduced() ? '0' : '1'; void p.getBoundingClientRect();
      if (!reduced()) { p.style.transition = 'stroke-dashoffset ' + (.42 / sp()) + 's ease-out'; p.style.strokeDashoffset = '0'; }
    });
  }
  function hideRing(fast) {
    ringVisible = false;
    [ringU, ringP].forEach(function (p) { p.style.transition = fast ? 'none' : 'opacity .3s'; p.style.opacity = '0'; });
  }
  function hideLeader() { leaderOn = false; ldU.setAttribute('opacity', '0'); ldP.setAttribute('opacity', '0'); }
  function startLeader() { if (reduced()) return; leaderOn = true; leaderT0 = performance.now(); }
  function hideAll() { hideRing(true); hideLeader(); }
  function tickBeam(bx) {
    if (!leaderOn) return;
    var tip = rig.tip(); if (!tip || !bx) return;
    var now = performance.now(), age = (now - leaderT0) * sp(), p = Math.min(1, age / 380), op = age > 1600 ? Math.max(0, 1 - (age - 1600) / 300) : 1;
    if (op <= 0) { hideLeader(); return; }
    var x0 = tip.x, y0 = tip.y, L = W.VG_L;
    if (L && L.mode === 'port') { var fr = fig.getBoundingClientRect(); x0 = Math.max(fr.left + 4, Math.min(fr.right - 4, x0)); y0 = Math.max(fr.top + 4, Math.min(fr.bottom - 4, y0)); }
    var qx = Math.max(bx.l, Math.min(bx.r, x0)), qy = Math.max(bx.t, Math.min(bx.b, y0));
    if (x0 > bx.l && x0 < bx.r && y0 > bx.t && y0 < bx.b) { // tip already inside: nearest edge
      var dl = x0 - bx.l, dr = bx.r - x0, dt = y0 - bx.t, db = bx.b - y0, m = Math.min(dl, dr, dt, db);
      if (m === dl) qx = bx.l; else if (m === dr) qx = bx.r; else if (m === dt) qy = bx.t; else qy = bx.b;
    }
    var dx = qx - x0, dy = qy - y0, len = Math.hypot(dx, dy) || 1, cx = (x0 + qx) / 2 - dy / len * len * .12, cy = (y0 + qy) / 2 + dx / len * len * .12;
    // partial quadratic [0,p]
    var c1x = x0 + (cx - x0) * p, c1y = y0 + (cy - y0) * p, ex = (1 - p) * (1 - p) * x0 + 2 * (1 - p) * p * cx + p * p * qx, ey = (1 - p) * (1 - p) * y0 + 2 * (1 - p) * p * cy + p * p * qy;
    var d = 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'Q' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
    ldU.setAttribute('d', d); ldP.setAttribute('d', d); ldU.setAttribute('opacity', (.7 * op).toFixed(2)); ldP.setAttribute('opacity', (.9 * op).toFixed(2));
  }
  VG.onFrame = function () {
    if (!A || !A.target || !ringVisible) return;
    var rc = A.target.rect(); if (!rc) return;
    var bx = setRing(rc); tickBeam(bx);
  };

  /* ---------- speech ---------- */
  var voice = null;
  function pickVoice() {
    try {
      var vs = W.speechSynthesis.getVoices(), pick = function (re) { return vs.filter(function (v) { return re.test(v.lang) && v.localService; })[0] || vs.filter(function (v) { return re.test(v.lang); })[0]; };
      voice = pick(/^en[-_]GB/i) || pick(/^en[-_]IN/i) || pick(/^en[-_]US/i) || pick(/^en/i) || null;
    } catch (e) { voice = null; }
  }
  if (W.speechSynthesis) { pickVoice(); try { W.speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {} }
  function speakable(t) {
    return t.replace(/Rs\s?(\d)/g, 'rupees $1').replace(/\bc\.\s?(\d)/g, 'circa $1').replace(/\bno\.\s/gi, 'number ').replace(/(\d+)\s?x\s?(\d+)\s?in\b/g, '$1 by $2 inches')
      .replace(/\bvs\.?\s/gi, 'versus ').replace(/%/g, ' percent').replace(/(\d)\s?–\s?(\d)/g, '$1 to $2').replace(/\bGI\b/g, 'G.I.').replace(/\bDIY\b/g, 'D.I.Y.');
  }
  function stopSpeech() { try { if (W.speechSynthesis) W.speechSynthesis.cancel(); } catch (e) {} }
  function estimate(text) {
    var words = 0, pauses = 0, re = /(\S+)/g, m; while ((m = re.exec(text))) { words++; var c = m[1].slice(-1); if (c === ',') pauses += 180; else if ('.;:?!'.indexOf(c) > -1) pauses += 350; }
    return Math.max(1800, Math.min(14000, 330 * words + 600 + pauses));
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, Math.max(0, ms)); }); }
  function speakOrWait(text, tok) {
    var est = estimate(text) / sp();
    return new Promise(function (resolve) {
      var done = false, dog;
      function fin() { if (done) return; done = true; clearTimeout(dog); resolve(); }
      if (!(voiceOn && W.speechSynthesis && voice && sp() === 1)) { rig.talk(true, { text: text, voice: false }); dog = setTimeout(fin, est); return; }
      rig.talk(true, { text: text, voice: true });
      var sents = speakable(text).match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [text], i = 0;
      dog = setTimeout(function () { stopSpeech(); fin(); }, est * 2 + 2000);
      (function next() {
        if (done || tok !== token) return fin();
        if (i >= sents.length) return fin();
        try {
          var u = new SpeechSynthesisUtterance(sents[i++].trim()); u.voice = voice; u.lang = voice.lang; u.rate = .97; u.pitch = .9;
          u.onboundary = function () { rig.pulse(); }; u.onend = next; u.onerror = next;
          W.speechSynthesis.speak(u);
        } catch (e) { fin(); }
      })();
    });
  }

  /* ---------- beat runner ---------- */
  function buildParts(c) {
    var r = Deck.scenes[c.index], beat = (SCRIPT[c.id] || [])[c.step], parts = [];
    if (!beat) beat = { parts: [['h1,h2,.az-title', 'open', r.title + '.']] };
    beat.parts.forEach(function (p) { parts.push({ spec: p[0], g: p[1] || 'point', text: p[2] || '', at: p[3] || 0 }); });
    if (beat.handoff && /^\d+$/.test(r.speaker || '')) {
      parts.unshift({ spec: beat.parts[0][0], g: 'open', text: spkName(r.speaker) + "'s part: " + r.title + '.', at: 0, handoff: true });
    }
    return { parts: parts, min: beat.min || 0 };
  }
  async function until(t, tok) { var d = t - performance.now(); if (d > 0) await sleep(d); return tok === token; }

  async function runBeat(c, tok, settle) {
    var T0 = performance.now(), b = buildParts(c), scene = c.el;
    setLive(b.parts.map(function (p) { return p.text; }).join(' '));
    beatDone = false; ended = false; syncButtons();
    if (c.id === 's01' && c.step === 0) { while (root.classList.contains('s01-intro')) { await sleep(100); if (tok !== token) return; } T0 = performance.now(); }
    var prevEnd = 0, prevTarget = null, firstTarget = null, s = sp();
    for (var i = 0; i < b.parts.length; i++) {
      var p = b.parts[i];
      if (!(await until(Math.max(prevEnd ? prevEnd + 250 / s : 0, T0 + p.at / s, T0 + settle / s), tok))) return;
      // resolve target
      var tg = mkTarget(p.spec, scene), rc = tg.rect(), w0 = performance.now();
      while (!rc && performance.now() - w0 < 2500 / s) { await sleep(100); if (tok !== token) return; rc = tg.rect(); }
      if (!firstTarget && rc) firstTarget = tg;
      if (!rc) {
        if (prevTarget && prevTarget.rect()) tg = prevTarget; else if (firstTarget && firstTarget.rect()) tg = firstTarget;
        else { var ht = headingTarget(scene); if (ht.rect()) tg = ht; else tg = null; }
        rc = tg && tg.rect();
        VG.log && VG.log.push({ key: c.id + '.' + c.step, part: i, fallback: tg ? 'target' : 'none' });
      } else VG.log && VG.log.push({ key: c.id + '.' + c.step, part: i, fallback: '' });
      if (tg && rc) prevTarget = tg;
      var g = p.g, myPart = { target: rc ? tg : null };
      A = myPart; lastPart = p;
      hideRing(false); hideLeader();
      setCaption(p.text);
      var showR = !!rc && !p.handoff;
      if (showR) { if (!(await until(performance.now() + 60 / s, tok))) return; showRing(rc); }
      var aimFn = rc ? function () { return tg.rect(); } : null;
      if (g === 'wave') {
        rig.pose('wave', aimFn);
        (function (tk, pt) { setTimeout(function () { if (tk !== token || A !== pt) return; if (pt.target && pt.target.rect() && showR) { rig.pose('point', aimFn); startLeader(); } else rig.pose('open'); }, (reduced() ? 0 : 1900) / s); })(tok, myPart);
      } else if (g === 'point' && rc && !p.handoff) { rig.pose('point', aimFn); startLeader(); }
      else rig.pose('open');
      await speakOrWait(p.text, tok);
      rig.talk(false);
      if (tok !== token) return;
      if (g === 'bow') { await rig.bow(); if (tok !== token) return; }
      prevEnd = performance.now();
    }
    var el = performance.now() - T0, hold = Math.max(900, b.min - el) / s;
    await sleep(hold); if (tok !== token) return;
    rig.talk(false); beatDone = true;
    var last = c.index === Deck.scenes.length - 1 && c.step === c.steps;
    if (last) { if (!reduced()) { rig.pose('idle'); await rig.bow(); } playing = false; ended = true; syncButtons(); return; }
    if (playing) { try { Deck.next(); } catch (e) {} }
  }

  function cancelAll() { token++; clearTimeout(startTimer); stopSpeech(); rig.talk(false); rig.cancelBow && rig.cancelBow(); hideAll(); A = null; }
  function startBeat(c, force) {
    if (hiddenUI) return;
    var settle = (c.id !== curId) ? ((root.classList.contains('no-vt') || reduced()) ? 500 : 1200) : 300;
    var key = c.id + '.' + c.step; curKey = key; curId = c.id;
    cancelAll(); var tok = token; rig.pose('idle'); setCaption(''); hideAll(); beatDone = false;
    VG.log && VG.log.push({ key: key, start: true });
    runBeat(c, tok, force ? 0 : settle).catch(function (e) { try { console.warn('[VG]', e); } catch (x) {} });
  }
  var lastId = '', changeTimer = 0;
  function onDeck(c) {
    try {
      if (!c || !c.el) return;
      var key = c.id + '.' + c.step; if (key === curKey && !changeTimer) { /* repeat */ }
      updateCard(c);
      if (hiddenUI || blocked()) { curKey = key; curId = c.id; return; }
      if (key === curKey) return;
      var settle = (c.id !== curId); // decided in startBeat via curId, so compute before debounce
      clearTimeout(changeTimer); cancelAll(); hideAll(); setCaption('');
      changeTimer = setTimeout(function () { changeTimer = 0; var cc = Deck.current; if (cc) { startBeat2(cc, settle); } }, 120);
      curKey = key;
    } catch (e) { try { console.warn('[VG]', e); } catch (x) {} }
  }
  function startBeat2(c, sceneChange) {
    var settle = sceneChange ? ((root.classList.contains('no-vt') || reduced()) ? 500 : 1200) : 300;
    curId = c.id; curKey = c.id + '.' + c.step;
    cancelAll(); var tok = token; rig.pose('idle'); setCaption(''); beatDone = false;
    VG.log && VG.log.push({ key: curKey, start: true });
    runBeat(c, tok, settle - 120).catch(function (e) { try { console.warn('[VG]', e); } catch (x) {} });
  }
  function restart(force) { var c = Deck.current; if (!c) return; clearTimeout(changeTimer); changeTimer = 0; updateCard(c); startBeat2(c, false); }

  /* ---------- pause conditions ---------- */
  function blocked() { var b = D.body; return D.hidden || b.classList.contains('ov-open') || b.classList.contains('help-open') || b.classList.contains('reader-open') || b.classList.contains('blackout'); }
  var wasBlocked = false;
  function checkBlocked() {
    var bl = blocked();
    if (bl && !wasBlocked) { clearTimeout(changeTimer); changeTimer = 0; cancelAll(); playing = false; ended = ended && false; syncButtons(); }
    else if (!bl && wasBlocked && !hiddenUI) { restart(); }
    wasBlocked = bl;
  }
  new MutationObserver(checkBlocked).observe(D.body, { attributes: true, attributeFilter: ['class'] });
  D.addEventListener('visibilitychange', checkBlocked);

  /* ---------- controls ---------- */
  function togglePlay() {
    if (ended && !playing) { playing = true; ended = false; syncButtons(); try { Deck.go(0, 0, false); } catch (e) {} restart(); return; }
    playing = !playing; syncButtons();
    if (playing && beatDone) { var c = Deck.current; if (c && !(c.index === Deck.scenes.length - 1 && c.step === c.steps)) { try { Deck.next(); } catch (e) {} } else if (c) { ended = true; togglePlay(); } }
    if (!playing) { /* keep the line running, just stop auto advance */ }
  }
  function toggleVoice() {
    if (!W.speechSynthesis) { voiceOn = false; syncButtons(); return; }
    voiceOn = !voiceOn; try { W.localStorage.setItem('vg-voice', voiceOn ? '1' : '0'); } catch (e) {}
    if (!voiceOn) stopSpeech(); syncButtons();
    if (voiceOn) restart(); else restart();
  }
  function setHidden(h) {
    hiddenUI = h; root.classList.toggle('vg', !h); root.classList.toggle('vg-off', h);
    try { W.localStorage.setItem('vg-hidden', h ? '1' : '0'); } catch (e) {}
    if (h) { clearTimeout(changeTimer); cancelAll(); playing = false; syncButtons(); }
    else { W.VG_layout(); rig.fit(); restart(); }
    try { W.dispatchEvent(new Event('resize')); } catch (e) {}
  }
  vg.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-vg]'); if (!b) return;
    var k = b.getAttribute('data-vg');
    if (k === 'play') togglePlay(); else if (k === 'voice') toggleVoice(); else if (k === 'replay') restart(true);
    else if (k === 'prev') { try { Deck.prev(); } catch (x) {} } else if (k === 'next') { try { Deck.next(); } catch (x) {} }
    else if (k === 'hide') setHidden(true); else if (k === 'show') setHidden(false);
    else if (k === 'info') { var o = card.classList.toggle('open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); }
  });
  D.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    var t = e.target, tag = t && t.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (blocked() || hiddenUI) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'k') { togglePlay(); } else if (k === 'v') { toggleVoice(); }
  });

  /* ---------- layout hooks ---------- */
  function cardH() { try { vg.style.setProperty('--vg-card-h', card.offsetHeight + 'px'); rig.fit(); } catch (e) {} }
  if (W.ResizeObserver) new ResizeObserver(cardH).observe(card);
  VG.onResize = function () { cardH(); rig.fit(); var bg = $('.vg-bg', fig); };
  new MutationObserver(function () { if (!root.classList.contains('s01-intro')) { rig.fit(); } }).observe(root, { attributes: true, attributeFilter: ['class'] });

  /* ---------- boot ---------- */
  try {
    W.VG_layout();
    buildCard(); syncButtons();
    rig.build(); rig.start(); cardH();
    Deck.on('change', onDeck);
    var c0 = Deck.current; if (c0) { updateCard(c0); if (!hiddenUI) { curKey = ''; curId = ''; onDeck(c0); } }
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { cardH(); });
  } catch (e) { try { console.warn('[VG] boot', e); } catch (x) {} }
})();
