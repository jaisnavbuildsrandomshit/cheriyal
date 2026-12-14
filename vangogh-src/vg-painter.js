/* Van Gogh presenter: painter rig. Original 2D SVG character, impasto strokes generated once (seeded). */
(function () {
  'use strict';
  var W = window, D = document;
  var VG = W.VG = W.VG || {};
  var debug = VG.debug = VG.debug || { speed: 1 };
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- seeded strokes ---------- */
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rnd = mulberry32(1888);
  function rr(a, b) { return a + (b - a) * rnd(); }
  function hex2rgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mix(h, amt) { // amt<0 toward black, >0 toward white
    var c = hex2rgb(h), t = amt < 0 ? 0 : 255, a = Math.abs(amt);
    return '#' + c.map(function (v) { v = Math.round(v + (t - v) * a); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }
  var DEG = Math.PI / 180, uid = 0;
  var half = false; // halve stroke budget in port/short
  function strokes(o) {
    var n = Math.round(o.n * (half ? .5 : 1)), sh = '', bo = '', hi = '', b = o.bbox, cols = o.cols || [o.base];
    for (var i = 0; i < n; i++) {
      var x = rr(b[0], b[2]), y = rr(b[1], b[3]), th = (o.flow(x, y) + rr(-12, 12)) * DEG;
      var L = rr(o.len[0], o.len[1]), w = rr(o.w[0], o.w[1]);
      var c = cols[(rnd() * cols.length) | 0], body = mix(c, rr(-.08, .08));
      var dx = Math.cos(th), dy = Math.sin(th), bend = rr(-.28, .28) * L;
      var seg = function (len, ox, oy) {
        var x0 = x - dx * len / 2 + ox, y0 = y - dy * len / 2 + oy, x1 = x + dx * len / 2 + ox, y1 = y + dy * len / 2 + oy;
        return 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'Q' + ((x0 + x1) / 2 - dy * bend).toFixed(1) + ' ' + ((y0 + y1) / 2 + dx * bend).toFixed(1) + ' ' + x1.toFixed(1) + ' ' + y1.toFixed(1);
      };
      sh += '<path d="' + seg(L, .8, 1.2) + '" stroke="' + mix(c, -.25) + '" stroke-width="' + w.toFixed(1) + '"/>';
      bo += '<path d="' + seg(L, 0, 0) + '" stroke="' + body + '" stroke-width="' + w.toFixed(1) + '"/>';
      hi += '<path d="' + seg(L * .6, -.5, -.7) + '" stroke="' + mix(c, .3) + '" stroke-width="' + (w * .35).toFixed(1) + '"/>';
    }
    return '<g fill="none" stroke-linecap="round"' + (o.clip ? ' clip-path="url(#' + o.clip + ')"' : '') + '>' + sh + bo + hi + '</g>';
  }
  function clip(id, shape) { return '<clipPath id="' + id + '">' + shape + '</clipPath>'; }
  function svg(inner, extra) { return '<svg xmlns="' + NS + '" viewBox="0 0 360 720" aria-hidden="true" focusable="false"' + (extra || '') + '>' + inner + '</svg>'; }
  function part(id, shape, base, n, flow, o) {
    o = o || {};
    var cid = 'vgc' + (++uid);
    var bb = o.bbox;
    return clip(cid, shape) + '<g clip-path="url(#' + cid + ')">' + shape.replace('<', '<').replace(/\/?>$/, ' fill="' + base + '"/>') + '</g>' +
      strokes({ clip: cid, base: base, cols: o.cols, n: n, bbox: bb, flow: flow, len: o.len || [8, 20], w: o.w || [3, 6] }) +
      (o.outline ? shape.replace(/\/?>$/, ' fill="none" stroke="' + o.outline + '" stroke-width="2"/>') : '');
  }
  function ang(cx, cy) { return function (x, y) { return Math.atan2(y - cy, x - cx) / DEG; }; }

  var C = { cob: '#1f4fbf', cobD: '#163a8c', cobL: '#5a86e6', ult: '#233a8e', chr: '#f2c12e', chrD: '#e0a226', chrL: '#fff0a8',
    gin: '#c8571f', ginL: '#e07a2e', ginD: '#9b3a12', skin: '#e9b48a', skinD: '#d9926a', skinL: '#f3caa0', vir: '#2f8f6f', ver: '#d23a1e',
    trs: '#2d3448', boot: '#5a3a22', ink: '#17100d', straw: '#e6c46a' };

  function paintParts() {
    var legs = '<ellipse cx="180" cy="712" rx="118" ry="8" fill="rgba(0,0,0,.28)"/>' +
      part('legA', '<path d="M120 462L186 462L182 700L124 700Z"/>', C.trs, 24, function () { return 88; }, { bbox: [118, 462, 188, 700], cols: [C.trs, '#3a4360', '#262c40'] }) +
      part('legB', '<path d="M190 462L252 462L248 700L194 700Z"/>', '#262c40', 24, function () { return 92; }, { bbox: [190, 462, 252, 700] }) +
      part('bootA', '<path d="M118 690L184 690L188 712L96 712Q94 698 118 690Z"/>', C.boot, 8, function () { return 0; }, { bbox: [96, 690, 188, 712] }) +
      part('bootB', '<path d="M192 690L250 690L254 712L182 712Z"/>', '#4a2e1a', 6, function () { return 0; }, { bbox: [182, 690, 254, 712] });

    var smockShape = '<path d="M104 252Q140 226 190 228Q245 226 272 252L288 400Q292 440 284 478Q190 494 98 478Q92 440 96 400Z"/>';
    var torso = '<path d="M176 212L206 212L208 246L174 246Z" fill="' + C.skinD + '"/>' +
      part('smock', smockShape, C.cob, 150, function (x, y) { return 60 + 28 * Math.sin(x / 26 + y / 38); }, { bbox: [92, 226, 292, 494], cols: [C.cob, C.cobL, C.cobD, C.ult, C.cob], len: [9, 22], w: [3.4, 6] }) +
      '<path d="M190 276Q184 380 192 482" stroke="' + C.cobD + '" stroke-width="2.4" fill="none" opacity=".8"/>' +
      '<path d="M120 420Q150 430 168 418" stroke="' + C.cobD + '" stroke-width="2" fill="none" opacity=".7"/>' +
      part('kerch', '<path d="M166 238L214 238L192 292Z"/>', C.chr, 16, function (x, y) { return 70; }, { bbox: [166, 238, 214, 292], cols: [C.chr, C.chrD, C.chrL], len: [6, 12], w: [2.5, 4] }) +
      '<circle cx="190" cy="248" r="9" fill="' + C.chrD + '"/><path d="M184 244Q190 240 196 246" stroke="' + C.chrL + '" stroke-width="2" fill="none" stroke-linecap="round"/>';

    var parm = part('parm', '<path d="M226 248Q262 244 270 264L276 372Q254 382 238 374L232 292Z"/>', C.cobD, 30, function () { return 78; }, { bbox: [226, 244, 276, 382], cols: [C.cobD, C.ult, C.cob], outline: C.ink }) +
      '<circle cx="258" cy="386" r="11" fill="' + C.skin + '"/>' +
      '<path d="M246 392Q258 366 292 376Q316 392 294 412Q270 424 256 408Q266 402 246 392Z" fill="#c89a56" stroke="' + C.ink + '" stroke-width="1.6"/>' +
      '<circle cx="276" cy="384" r="4.5" fill="' + C.cob + '"/><circle cx="289" cy="394" r="4.5" fill="' + C.chr + '"/><circle cx="281" cy="405" r="4.5" fill="' + C.ver + '"/><circle cx="268" cy="398" r="4" fill="' + C.vir + '"/><circle cx="296" cy="382" r="3.5" fill="#f4ead8"/>' +
      '<ellipse cx="262" cy="388" rx="7" ry="9" fill="' + C.skin + '"/>';

    var faceShape = '<ellipse cx="192" cy="168" rx="52" ry="64"/>';
    var headBack = part('hair', '<ellipse cx="192" cy="150" rx="62" ry="62"/>', C.gin, 36, ang(192, 150), { bbox: [130, 90, 254, 212], cols: [C.gin, C.ginL, C.ginD], len: [8, 16] }) +
      part('face', faceShape, C.skin, 40, function (x, y) { return ang(192, 168)(x, y) + 90; }, { bbox: [140, 104, 244, 232], cols: [C.skin, C.skinL, C.skinD], len: [6, 14], w: [3, 5] }) +
      part('ear', '<ellipse cx="228" cy="172" rx="9" ry="14"/>', C.skinD, 4, function () { return 90; }, { bbox: [219, 158, 237, 186], len: [4, 7], w: [2, 3] }) +
      '<path d="M224 166Q230 172 224 180" stroke="' + C.skinD + '" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>' +
      part('nose', '<path d="M154 166Q136 190 150 198Q162 200 166 190Z"/>', '#e0a07a', 6, function () { return 70; }, { bbox: [136, 166, 168, 200], len: [4, 8], w: [2.5, 4] }) +
      '<ellipse cx="178" cy="192" rx="14" ry="8" fill="' + C.ver + '" opacity=".13"/>';

    var dyn = '<ellipse cx="165" cy="160" rx="12" ry="6.5" fill="#f6efe2"/><ellipse cx="196" cy="158" rx="9.5" ry="5.5" fill="#f6efe2"/>' +
      '<g id="vg-iris"><circle cx="163" cy="160" r="4.6" fill="#3e7d6b"/><circle cx="163" cy="160" r="2" fill="' + C.ink + '"/><circle cx="194" cy="158" r="3.8" fill="#3e7d6b"/><circle cx="194" cy="158" r="1.7" fill="' + C.ink + '"/></g>' +
      '<ellipse id="vg-lidA" cx="165" cy="160" rx="13.5" ry="7.5" fill="' + C.skin + '"/><ellipse id="vg-lidB" cx="196" cy="158" rx="10.5" ry="6.5" fill="' + C.skin + '"/>' +
      '<path d="M153 160Q165 153 178 160M187 158Q196 152 205 158" stroke="' + C.ginD + '" stroke-width="1.4" fill="none" opacity=".55"/>' +
      '<ellipse id="vg-mouth" cx="163" cy="220" rx="9" ry="4" fill="#4a1a0e"/>';

    var headFront = '<path d="M150 147Q165 138 180 147" stroke="' + C.ginD + '" stroke-width="5.5" fill="none" stroke-linecap="round"/><path d="M186 145Q197 139 208 145" stroke="' + C.ginD + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      part('stash', '<path d="M142 206Q156 196 170 205Q184 199 198 206Q188 218 170 213Q154 218 142 206Z"/>', C.gin, 18, function (x) { return 20 + 20 * Math.sin(x / 10); }, { bbox: [142, 196, 198, 218], cols: [C.gin, C.ginL, C.ginD], len: [6, 12], w: [2.5, 4.5] }) +
      part('cheekR', '<path d="M224 140Q252 190 240 232Q222 248 204 240Q214 214 212 186Z"/>', C.gin, 26, function (x) { return 90 + 25 * Math.sin(x / 12); }, { bbox: [204, 140, 252, 248], cols: [C.gin, C.ginL, C.ginD], len: [8, 16] }) +
      part('cheekL', '<path d="M140 196Q134 224 150 240Q166 250 182 246L180 228Q162 232 152 214Z"/>', C.gin, 14, function (x) { return 90 + 25 * Math.sin(x / 12); }, { bbox: [134, 196, 182, 250], cols: [C.gin, C.ginL, C.ginD], len: [8, 14] });

    var jaw = part('jaw', '<path d="M146 226Q168 236 192 234Q222 232 240 224Q248 258 220 282Q190 302 164 284Q138 264 146 226Z"/>', C.gin, 70, function (x, y) { return 90 + 28 * Math.sin(x / 11 + y / 30); }, { bbox: [138, 224, 250, 304], cols: [C.gin, C.ginL, C.ginD, C.gin], len: [9, 20], w: [3.5, 6] });

    var hat = part('brim', '<ellipse cx="195" cy="112" rx="92" ry="20"/>', C.straw, 60, ang(195, 112), { bbox: [103, 92, 287, 132], cols: [C.straw, '#f0d584', '#c99d3f'], len: [10, 22] }) +
      part('crown', '<path d="M145 92Q146 58 195 56Q244 58 245 92L245 112Q195 126 145 112Z"/>', C.straw, 60, function (x, y) { return ang(195, 112)(x, y) + 90; }, { bbox: [145, 56, 245, 118], cols: [C.straw, '#f0d584', '#c99d3f'], len: [8, 18] }) +
      part('band', '<path d="M145 96Q195 110 245 96L245 112Q195 126 145 112Z"/>', C.cob, 14, function () { return 4; }, { bbox: [145, 96, 245, 124], cols: [C.cob, C.cobL, C.cobD], len: [10, 20], w: [3, 5] });

    var arm = part('uarm', '<path d="M110 248Q130 236 152 250L148 352Q130 360 112 352Z"/>', C.cob, 34, function () { return 80; }, { bbox: [110, 238, 152, 360], cols: [C.cob, C.cobL, C.cobD], outline: C.cobD });
    var farm = part('farm', '<path d="M113 338Q130 330 147 338L143 428Q130 436 117 428Z"/>', C.cob, 28, function () { return 84; }, { bbox: [113, 332, 147, 436], cols: [C.cob, C.cobL, C.cobD], outline: C.cobD }) +
      '<path d="M116 420Q130 428 144 420L144 432Q130 440 116 432Z" fill="' + C.chr + '" stroke="' + C.chrD + '" stroke-width="1.5"/>';
    var hand = '<rect x="127.5" y="434" width="5" height="88" rx="2" fill="#8b5a2b"/><rect x="126" y="516" width="8" height="14" rx="1.5" fill="#b8b8b0"/>' +
      '<path d="M126 530L134 530L132.5 550L127.5 550Z" fill="' + C.chr + '" stroke="' + C.chrD + '" stroke-width="1"/><circle cx="130" cy="550" r="3.6" fill="' + C.chr + '"/>' +
      '<ellipse cx="130" cy="440" rx="12" ry="13" fill="' + C.skin + '" stroke="' + C.skinD + '" stroke-width="1.5"/><path d="M122 446Q130 454 138 446" stroke="' + C.skinD + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    return { legs: legs, torso: torso, parm: parm, headBack: headBack, dyn: dyn, headFront: headFront, jaw: jaw, hat: hat, arm: arm, farm: farm, hand: hand };
  }

  function bgSvg(w, h, n) {
    var vort = [[w * .25, h * .3], [w * .75, h * .55], [w * .4, h * .85]], s = '', cols = ['#233a8e', '#1f4fbf', '#5a86e6', '#f2c12e', '#163a8c'];
    n = Math.round(n * (half ? .5 : 1));
    for (var i = 0; i < n; i++) {
      var x = rr(0, w), y = rr(0, h), v = vort[(rnd() * 3) | 0], th = Math.atan2(y - v[1], x - v[0]) + Math.PI / 2 + rr(-.3, .3), L = rr(14, 34), dx = Math.cos(th), dy = Math.sin(th), bend = rr(-.3, .3) * L;
      var c = cols[(rnd() * 5) | 0];
      s += '<path d="M' + (x - dx * L / 2).toFixed(0) + ' ' + (y - dy * L / 2).toFixed(0) + 'Q' + (x - dy * bend).toFixed(0) + ' ' + (y + dx * bend).toFixed(0) + ' ' + (x + dx * L / 2).toFixed(0) + ' ' + (y + dy * L / 2).toFixed(0) + '" stroke="' + c + '" stroke-width="' + rr(3, 6).toFixed(1) + '" opacity="' + (c === '#f2c12e' ? .25 : .5) + '"/>';
    }
    return '<svg xmlns="' + NS + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="100%" height="100%" fill="#1a2358"/><g fill="none" stroke-linecap="round">' + s + '</g></svg>';
  }

  /* ---------- rig ---------- */
  var rig = VG.rig = {}, el = {}, built = false;
  var mq = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!((W.Deck && W.Deck.reduced) || (mq && mq.matches)); }
  rig.reduced = reduced;

  function wrap(id, pivot, inner, kids) {
    return '<div class="w" id="' + id + '" style="transform-origin:' + pivot[0] + 'px ' + pivot[1] + 'px">' + inner + (kids || '') + '</div>';
  }
  rig.build = function () {
    if (built) return; built = true;
    var host = D.getElementById('vg-rig'); if (!host) return;
    half = (W.VG_L && W.VG_L.mode !== 'wide');
    var P = paintParts();
    host.innerHTML =
      wrap('vg-legs', [190, 470], svg(P.legs)) +
      wrap('vg-body', [190, 470], svg(P.torso),
        wrap('vg-parm', [240, 250], svg(P.parm)) +
        wrap('vg-head', [190, 228], svg(P.headBack) + '<div class="w" id="vg-dynw">' + svg(P.dyn) + '</div>' + svg(P.headFront) +
          wrap('vg-jaw', [205, 200], svg(P.jaw)) + wrap('vg-hat', [195, 112], svg(P.hat))) +
        '<div class="mk" id="vg-shoulder" style="left:130px;top:250px"></div>' +
        wrap('vg-arm', [130, 250], svg(P.arm),
          wrap('vg-farm', [130, 345], svg(P.farm),
            wrap('vg-hand', [130, 430], svg(P.hand) + '<div class="mk" id="vg-tip" style="left:130px;top:550px"></div>'))));
    ['legs', 'body', 'parm', 'head', 'jaw', 'hat', 'arm', 'farm', 'hand', 'shoulder', 'tip'].forEach(function (k) { el[k] = D.getElementById('vg-' + k); });
    el.mouth = D.getElementById('vg-mouth'); el.iris = D.getElementById('vg-iris'); el.lidA = D.getElementById('vg-lidA'); el.lidB = D.getElementById('vg-lidB');
    [el.mouth, el.lidA, el.lidB].forEach(function (n) { n.style.transformBox = 'fill-box'; n.style.transformOrigin = '50% 50%'; });
    [el.lidA, el.lidB].forEach(function (n) { n.style.transformOrigin = '50% 0%'; n.style.transform = 'scaleY(0)'; });
    var bg = D.querySelector('#vg-fig .vg-bg'); if (bg) { var r = bg.getBoundingClientRect(); bg.innerHTML = bgSvg(Math.max(100, r.width | 0 || 300), Math.max(100, r.height | 0 || 400), 90); }
    el.rig = host; el.fig = D.getElementById('vg-fig');
    snapIdle();
    rig.fit();
  };

  rig.fit = function () {
    if (!el.rig || !el.fig) return;
    var L = W.VG_L || {}, w = el.fig.clientWidth, h = el.fig.clientHeight, k, x, y;
    if (!w || !h) return;
    if (L.mode === 'port') { // bust crop
      var cx = 70, cy = 48, cw = 240, ch = 270; k = Math.min(w / cw, h / ch); x = -cx * k + (w - cw * k) / 2; y = -cy * k + (h - ch * k) / 2;
    } else {
      k = Math.min(w / 360, (h - 8) / 712) * .98; x = (w - 360 * k) / 2 - .06 * w; y = h - 8 - 712 * k;
    }
    rig.k = k; el.rig.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
  };

  /* ---------- animation state ---------- */
  var S = { a: [0, -70, -80], v: [0, 0, 0], t: [5, -70, -80], parm: 0, parmT: 0, head: 0, lean: 0, mouth: 0, bow: 0, look: 0, ix: 0, iy: 0, jaw: 0 };
  var mode = 'idle', modeT0 = 0, flourT0 = -1e9, getRect = null, talking = false, voiceMode = false, lastPulse = 0, closed = [], talkT0 = 0, bowState = null, hatExtra = 0;
  var cache = {}, aimInfo = null;
  function put(name, str) { if (cache[name] !== str) { cache[name] = str; el[name].style.transform = str; } }
  function snapIdle() { S.a = [5, -70, -80]; S.t = [5, -70, -80]; S.v = [0, 0, 0]; }

  rig.pose = function (name, rectFn) {
    if (!built) return;
    mode = name; modeT0 = performance.now(); getRect = rectFn || null;
    if (name === 'point') flourT0 = modeT0;
    if (name === 'idle') { S.t = [5, -70, -80]; S.parmT = 0; }
  };
  rig.aim = function (fn) { getRect = fn; };
  rig.talk = function (on, o) {
    talking = !!on; if (!on) return;
    o = o || {}; voiceMode = !!o.voice; talkT0 = performance.now(); closed = [];
    var text = o.text || '', words = 0, t = 0, re = /(\S+)/g, m;
    while ((m = re.exec(text))) { words++; t += 330; var last = m[1].slice(-1); if (last === ',') { closed.push([t, t + 180]); t += 180; } else if ('.;:?!'.indexOf(last) > -1) { closed.push([t, t + 350]); t += 350; } }
  };
  rig.pulse = function () { lastPulse = performance.now(); };
  rig.tip = function () { var r = el.tip && el.tip.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
  rig.shoulder = function () { var r = el.shoulder && el.shoulder.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
  rig.info = function () { return aimInfo; };
  rig.bow = function () {
    return new Promise(function (res) { var sp = debug.speed || 1; bowState = { t0: performance.now(), sp: sp, res: res }; });
  };
  rig.cancelBow = function () { if (bowState) { var r = bowState.res; bowState = null; S.bow = 0; r(); } };
  rig.state = function () { return { mode: mode, a: S.a.slice(), t: S.t.slice() }; };

  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function spring(i, dt, instant) {
    if (instant) { S.a[i] = S.t[i]; S.v[i] = 0; return; }
    var w = 14, d = S.a[i] - S.t[i], v = S.v[i], n = 4, h = dt / n;
    for (var k = 0; k < n; k++) { var acc = -w * w * d - 2 * w * v; v += acc * h; d += v * h; }
    S.a[i] = S.t[i] + d; S.v[i] = v;
  }
  function norm360(a) { while (a < -90) a += 360; while (a >= 270) a -= 360; return a; }
  var last = 0, nextBlink = 0, blinkEnd = 0;
  function frame(ts) {
    try { step(ts); } catch (e) { /* never throw */ }
    requestAnimationFrame(frame);
  }
  function step(ts) {
    if (!built) return;
    var dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts;
    var rd = reduced(), t = ts / 1000, now = performance.now(), L = W.VG_L || {}, mt = (now - modeT0);
    var wide = L.mode !== 'port';
    // targets
    var phi = null, ax = 0, ay = 0, rect = null;
    if (mode === 'point' && getRect) rect = getRect();
    if (mode === 'point' && rect) {
      var s = rig.shoulder();
      if (s) {
        var PD = 14, rl = rect.left - PD, rt = rect.top - PD, rrr = rect.right + PD, rb = rect.bottom + PD;
        var px = Math.max(rl, Math.min(rrr, s.x)), py = Math.max(rt, Math.min(rb, s.y)); ax = px; ay = py;
        phi = Math.atan2(py - s.y, px - s.x) / DEG;
        var k = rig.k || 1, L1 = 95, L2 = 205, dist = Math.hypot(px - s.x, py - s.y), ux = (px - s.x) / (dist || 1), uy = (py - s.y) / (dist || 1);
        var alp = norm360(phi - 90), cap = (L.mode === 'wide') ? (L.x + L.sw - 56) : -1e9, best = 1e18, al = 5, a2 = 8;
        for (var c1 = -60; c1 <= 215; c1 += 3) {
          var rel = alp - c1; if (rel < -15 || rel > 150) continue;
          var tx = k * (-L1 * Math.sin(c1 * DEG) - L2 * Math.sin(alp * DEG)), ty = k * (L1 * Math.cos(c1 * DEG) + L2 * Math.cos(alp * DEG));
          var along = tx * ux + ty * uy, perp = Math.abs(tx * uy - ty * ux), X = s.x + tx;
          var cost = perp * 3 + Math.max(0, dist - along) + Math.max(0, along - dist) * 5 + Math.max(0, cap - X) * 4 + Math.abs(rel) * .3;
          if (cost < best) { best = cost; al = c1; a2 = rel; }
        }
        var lo = wide ? -60 : 110, hi = wide ? 215 : 235;
        if (!wide) { al = norm360(phi - 90) - 4; a2 = 8; }
        al = Math.max(lo, Math.min(hi, al));
        S.t = [al, a2, 0]; S.parmT = 0;
        aimInfo = { phi: phi, a1: al, aim: [ax, ay], shoulder: [s.x, s.y] };
      }
    } else if (mode === 'wave') {
      var wt = mt / 1000, ph = Math.min(1, wt * 1.6 / 3);
      S.t = [170, wt * 1.6 < 3 ? 18 * Math.sin(2 * Math.PI * 1.6 * wt) : 0, 0]; S.parmT = 0; hatExtra = wt * 1.6 < 3 ? -8 : 0;
    } else if (mode === 'open') {
      S.t = [60, -20, 0]; S.parmT = -25; aimInfo = null;
    } else if (mode === 'idle') { S.t = [5, -70, -80]; S.parmT = 0; aimInfo = null; }
    if (mode !== 'wave') hatExtra = 0;
    var flour = 0;
    if (mode === 'point' && !rd) { var ft = now - flourT0; if (ft < 400) flour = 25 * Math.sin(ft / 400 * 4 * Math.PI) * (1 - ft / 400); }
    for (var i = 0; i < 3; i++) spring(i, dt, rd);
    S.parm += ((S.parmT + (rd ? 0 : 2 * Math.sin(t * .9))) - S.parm) * (rd ? 1 : Math.min(1, dt * 8));
    // head / look
    var lookT = 0, lean = 0;
    if (phi !== null) { var p2 = phi < 0 ? phi + 360 : phi; lookT = Math.max(-8, Math.min(8, (180 - p2) * .15)); lean = -2; }
    S.look += (lookT - S.look) * (rd ? 1 : Math.min(1, dt * 6)); S.lean += (lean - S.lean) * (rd ? 1 : Math.min(1, dt * 4));
    // bow
    var bowE = 0, bwHold = false;
    if (bowState) {
      var bt = (now - bowState.t0) * bowState.sp, d1 = 700, d2 = 900, d3 = 700;
      if (rd) { bowE = bt < d1 + d2 ? 1 : 0; if (bt > d1 + d2) { var r = bowState.res; bowState = null; r(); } }
      else if (bt < d1) bowE = ease(bt / d1); else if (bt < d1 + d2) bowE = 1; else if (bt < d1 + d2 + d3) bowE = 1 - ease((bt - d1 - d2) / d3);
      else { var r2 = bowState.res; bowState = null; r2(); }
    }
    S.bow = bowE;
    // mouth
    var o = 0;
    if (talking && !rd) {
      var tt = now - talkT0, inClosed = false;
      if (!voiceMode) for (var c = 0; c < closed.length; c++) if (tt >= closed[c][0] && tt < closed[c][1]) { inClosed = true; break; }
      var syl = .5 + .5 * Math.sin(2 * Math.PI * 5.5 * t + 1.6 * Math.sin(t * 3.1)) * (1 + .3 * Math.sin(t * 11.3));
      o = inClosed ? 0 : Math.max(0, Math.min(1, syl));
      if (voiceMode && now - lastPulse > 350) o *= .3;
    } else if (talking && rd) o = .35;
    S.mouth += (o - S.mouth) * Math.min(1, dt * 30);
    var m = S.mouth;
    // apply
    var breath = rd ? 0 : (Math.sin(t * Math.PI * 2 / 6.4) * .5 + .5) * .008;
    var lr = rd ? 0 : 1.2 * Math.sin(t * .5);
    put('body', 'rotate(' + (S.lean + lr - 18 * bowE).toFixed(2) + 'deg) scaleY(' + (1 + breath).toFixed(4) + ')');
    var nod = (talking && !rd) ? 2 * Math.sin(t * Math.PI * 2 * 1.5) : 0;
    put('head', 'rotate(' + (S.look + (rd ? 0 : 1.6 * Math.sin(t * .7)) + nod - 10 * bowE).toFixed(2) + 'deg)');
    put('hat', 'rotate(' + (hatExtra - 12 * bowE).toFixed(2) + 'deg)');
    put('arm', 'rotate(' + S.a[0].toFixed(2) + 'deg)');
    put('farm', 'rotate(' + S.a[1].toFixed(2) + 'deg)');
    put('hand', 'rotate(' + (S.a[2] + flour).toFixed(2) + 'deg)');
    put('parm', 'rotate(' + S.parm.toFixed(2) + 'deg)');
    put('jaw', 'rotate(' + (4.5 * m).toFixed(2) + 'deg)');
    var ms = (.15 + 1.05 * m).toFixed(2); if (cache.mouth !== ms) { cache.mouth = ms; el.mouth.style.transform = 'scaleY(' + ms + ')'; }
    // eyes
    var ix = 0, iy = 0; if (phi !== null) { ix = Math.cos(phi * DEG) * 2; iy = Math.sin(phi * DEG) * 2; }
    S.ix += (ix - S.ix) * Math.min(1, dt * 10); S.iy += (iy - S.iy) * Math.min(1, dt * 10);
    var is = 'translate(' + S.ix.toFixed(2) + 'px,' + S.iy.toFixed(2) + 'px)'; if (cache.iris !== is) { cache.iris = is; el.iris.style.transform = is; }
    var lid = 0;
    if (!rd) { if (now > nextBlink) { blinkEnd = now + 140; nextBlink = now + rr(2800, 6000); } lid = now < blinkEnd ? 1 : 0; }
    var ls = 'scaleY(' + lid + ')'; if (cache.lid !== ls) { cache.lid = ls; el.lidA.style.transform = ls; el.lidB.style.transform = ls; }
    if (VG.onFrame) VG.onFrame(ts);
  }
  rig.start = function () { requestAnimationFrame(frame); };
  VG.paintBg = bgSvg;
})();
