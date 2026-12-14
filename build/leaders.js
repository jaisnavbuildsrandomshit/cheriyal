/* leaders.js — thin annotation lines from the floating words to the thing they explain: at
   s05 to the mask feature the painter is pointing at, elsewhere to the real object in the
   room. Warm ink over a cream casing so it reads on white wall and dark wood alike.
   Self-contained overlay; loads after airtype.js.
   Reads only: AirType.current(), .at-layer .at-w, VanGogh.state()/anchor(), __room.project(),
   __guide.keepouts(). The line stays hidden until the camera and the gesture have landed.
   Debug: window.__leaders.debug(). */
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc || !root.requestAnimationFrame) return;

  var NS = 'http://www.w3.org/2000/svg';
  var INK = '#241009', CASE = '#f7e3b4', ALPHA = 0.95, FADE_MS = 320;   // warm near-black, like the painted outlines

  // Held-mask outline in mask units (x: half-widths, y: half-heights, +y up), traced from the
  // hero mask. It is mapped to the screen each frame from three feature anchors.
  var FACE = [[-1.08, 0.6], [-1.14, 0.1], [-1.06, -0.4], [-0.8, -0.76], [-0.45, -0.98], [0, -1.05], [0.45, -0.98], [0.8, -0.76], [1.06, -0.4], [1.14, 0.1], [1.08, 0.6]];
  var CROWN = [[1.1, 0.6], [1.12, 1.02], [0.9, 1.36], [0.62, 1.6], [0.16, 1.76], [0, 1.88], [-0.16, 1.76], [-0.62, 1.6], [-0.9, 1.36], [-1.12, 1.02], [-1.1, 0.6]];

  // Small masks hanging on the s05 wall (static; world positions from the masks.js peg rail).
  // Only a soft routing preference, so the line prefers not to slash across their faces.
  var WALL = [];
  [[2.05, [-0.9, -0.45, 0, 0.45, 0.9]], [1.5, [-0.45, 0.45]], [0.95, [-0.45, 0, 0.45]]].forEach(function (row) {
    row[1].forEach(function (x) { WALL.push([-3.4, row[0], 0.5 - x]); });
  });

  var svg = null, line = null, under = null, dot = null, range = null, searchedAt = 0;
  var shown = false, readyAt = 0, key = '', route = null, searched = null, info = { visible: false, why: 'boot' };

  function el(name, attrs, parent) {
    var n = doc.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function ensure() {
    if (svg) return true;
    if (!doc.body) return false;
    svg = el('svg', { 'class': 'ld-layer', 'aria-hidden': 'true', focusable: 'false' });
    // z-index 5: above the canvas, below the .at-layer text (6).
    svg.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:5;display:none';
    under = el('path', { fill: 'none', stroke: CASE, 'stroke-width': '3.6', 'stroke-opacity': '.38', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    line = el('path', { fill: 'none', stroke: INK, 'stroke-width': '2.1', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    dot = el('circle', { fill: INK, stroke: CASE, 'stroke-width': '2', r: '4' }, svg);
    doc.body.appendChild(svg);
    range = doc.createRange();
    return true;
  }
  function hide(why) {
    info = { visible: false, why: why };
    readyAt = 0;
    if (shown) { svg.style.display = 'none'; shown = false; }
  }

  // ---------------------------------------------------------------- geometry
  // Tight box of the rendered text (the label element itself is much wider than its words).
  function textBox(label) {
    range.selectNodeContents(label.querySelector('.at-t') || label);
    var r = range.getBoundingClientRect();
    return r.width && r.height ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null;
  }
  function grow(b, m) { return [[b.l - m, b.t - m], [b.r + m, b.t - m], [b.r + m, b.b + m], [b.l - m, b.b + m]]; }
  function inside(x, y, P) {
    var c = false;
    for (var i = 0, j = P.length - 1; i < P.length; j = i++) {
      var a = P[i], b = P[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function bounds(P) {
    var x = P.map(function (p) { return p[0]; }), y = P.map(function (p) { return p[1]; });
    return [Math.min.apply(null, x), Math.min.apply(null, y), Math.max.apply(null, x), Math.max.apply(null, y)];
  }
  // Length of segment a→b lying inside polygon P.
  function lenIn(a, b, P) {
    if (!P) return 0;
    var box = P.box || (P.box = bounds(P)), i, j;
    if ((a[0] < box[0] && b[0] < box[0]) || (a[0] > box[2] && b[0] > box[2]) || (a[1] < box[1] && b[1] < box[1]) || (a[1] > box[3] && b[1] > box[3])) return 0;
    var dx = b[0] - a[0], dy = b[1] - a[1], ts = [0, 1];
    for (i = 0, j = P.length - 1; i < P.length; j = i++) {
      var p = P[j], ex = P[i][0] - p[0], ey = P[i][1] - p[1], den = dx * ey - dy * ex;
      if (!den) continue;
      var t = ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / den, u = ((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / den;
      if (t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t);
    }
    ts.sort(function (m, n) { return m - n; });
    var sum = 0;
    for (i = 1; i < ts.length; i++) {
      var mid = (ts[i - 1] + ts[i]) / 2;
      if (inside(a[0] + dx * mid, a[1] + dy * mid, P)) sum += ts[i] - ts[i - 1];
    }
    return sum * Math.hypot(dx, dy);
  }
  // Start points sit 8px outside the lead text box, at either side (the body text is below it).
  function starts(b, all) {
    var my = (b.t + b.b) / 2, out = { left: [b.l - 8, my], right: [b.r + 8, my] };
    if (all) {                       // outside the ceremony the words may sit above or below the object
      var x = (all.l + all.r) / 2;
      out.below = [x, all.b + 9]; out.above = [x, all.t - 9];
    }
    return out;
  }
  // S: start, B: list of bend points (0–2), T: target.
  function cost(S, B, T, G, limit) {
    var pts = [S].concat(B, [T]), c = 0, i, k, a, b;
    for (i = 1; i < pts.length; i++) c += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    for (i = 1; i < pts.length && c < limit; i++) {
      a = pts[i - 1]; b = pts[i];
      c += 14 * lenIn(a, b, G.face) + 2.5 * lenIn(a, b, G.crown) + 2 * lenIn(a, b, G.hud);
      for (k = 0; k < G.guide.length; k++) c += 12 * lenIn(a, b, G.guide[k]);
      for (k = 0; k < G.wall.length; k++) c += 3 * lenIn(a, b, G.wall[k]);
      for (k = 0; k < G.text.length; k++) c += 1e4 * lenIn(a, b, G.text[k]);
    }
    for (i = 1; i < pts.length - 1; i++) {
      var E = pts[i], P = pts[i - 1], N = pts[i + 1];
      if (E[0] < 14 || E[0] > G.w - 14 || E[1] < 14 || E[1] > G.h - 14) c += 1e7;
      var ux = E[0] - P[0], uy = E[1] - P[1], vx = N[0] - E[0], vy = N[1] - E[1];
      var turn = Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) * 180 / Math.PI;
      c += 40 + turn * 0.8 + (turn > 140 ? 900 : 0) + (i > 1 ? 250 : 0);
      if (Math.hypot(vx, vy) < 36 || Math.hypot(ux, uy) < 16) c += 500;
    }
    return c;
  }
  function pixels(route, W, H) { return route.b.map(function (p) { return [p[0] * W, p[1] * H]; }); }
  // Bends are stored as viewport fractions, so a route stays valid while the camera drifts.
  function search(SS, T, G) {
    var best = null, name, i, j;
    function tryOne(id, B) {
      var c = cost(SS[id], B, T, G, best ? best.c : Infinity);
      if (!best || c < best.c) best = { c: c, s: id, b: B.map(function (p) { return [p[0] / G.w, p[1] / G.h]; }) };
    }
    var xs = [16, G.w - 16], ys = [];
    for (i = 1; i < 24; i++) xs.push(G.w * i / 24);
    for (j = 1; j < 18; j++) ys.push(G.h * j / 18);
    for (name in SS) {
      tryOne(name, []);
      for (i = 0; i < xs.length; i++) {
        for (j = 0; j < ys.length; j++) tryOne(name, [[xs[i], ys[j]]]);
        tryOne(name, [[xs[i], T[1]]]);             // level approach into the feature
        tryOne(name, [[xs[i], SS[name][1]]]);      // level lead-out from the label
      }
      for (j = 0; j < ys.length; j++) tryOne(name, [[T[0], ys[j]]]);
    }
    // Two bends only when one bend still has to cut well into the face (narrow screens, where
    // the body text blocks the way down): level lead-out, down a side gutter, then in.
    var cut = 0, pts = [SS[best.s]].concat(pixels(best, G.w, G.h), [T]);
    for (i = 1; i < pts.length; i++) cut += lenIn(pts[i - 1], pts[i], G.face);
    if (G.face && cut > 40) {
      var fx = G.face.map(function (p) { return p[0]; }), fy = G.face.map(function (p) { return p[1]; });
      var side = [Math.max.apply(null, fx) + 20, Math.min.apply(null, fx) - 20, G.w - 16, G.w - 30, 16];
      var low = Math.max.apply(null, fy), level = [low + 16, low + 40, low + 72, T[1]];
      for (name in SS) {
        for (i = 0; i < side.length; i++) {
          for (j = 0; j < side.length; j++) {
            for (var k = 0; k < level.length; k++) tryOne(name, [[side[i], SS[name][1]], [side[j], level[k]]]);
          }
        }
      }
    }
    return best;
  }

  // Polyline with soft rounded bends.
  function path(pts) {
    var d = 'M' + pt(pts[0]);
    for (var i = 1; i < pts.length - 1; i++) {
      var P = pts[i - 1], E = pts[i], N = pts[i + 1];
      var a = Math.hypot(E[0] - P[0], E[1] - P[1]) || 1, b = Math.hypot(N[0] - E[0], N[1] - E[1]) || 1;
      var rad = Math.min(72, a * 0.5, b * 0.5);
      d += 'L' + pt([E[0] + (P[0] - E[0]) / a * rad, E[1] + (P[1] - E[1]) / a * rad]) +
        'Q' + pt(E) + ' ' + pt([E[0] + (N[0] - E[0]) / b * rad, E[1] + (N[1] - E[1]) / b * rad]);
    }
    return d + 'L' + pt(pts[pts.length - 1]);
  }
  function pt(p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }

  // ---------------------------------------------------------------- per frame
  function circlePoly(c) {
    var P = [];
    for (var k = 0; k < 10; k++) P.push([c.x + c.r * Math.cos(k * Math.PI / 5), c.y + c.r * Math.sin(k * Math.PI / 5)]);
    return P;
  }
  function frame(now) {
    var AT = root.AirType, beat = AT && AT.current && AT.current();
    if (!beat) return hide('no beat');
    var ceremony = !!beat.ceremony;
    if (!ceremony && !beat.feature) return hide('nothing to point at');
    var labels = doc.querySelectorAll('.at-layer .at-w'), lead = doc.querySelector('.at-layer .at-w.lead');
    if (!labels.length || !lead || !lead.classList.contains('on')) return hide('lead not showing');
    var alpha = +root.getComputedStyle(lead).opacity;
    if (!(alpha > 0.02)) return hide('lead invisible');

    var VG = root.VanGogh, room = root.__room;
    if (!room || room.fallback || !room.project) return hide('not mounted');
    var feature = null;
    if (ceremony || typeof beat.feature === 'string') {          // a part of the painter's mask
      if (!VG || !VG.state || !VG.anchor) return hide('not mounted');
      var st = VG.state();
      feature = ceremony ? st && st.feature : beat.feature;
      if (!feature) return hide('no feature');
      if (st.busy) return hide('gesture in motion');
    }
    if (!ceremony && !room.settled) return hide('camera moving');

    var W = root.innerWidth, H = root.innerHeight;
    function screenAt(p) {
      if (!p) return null;
      var q = room.project(p);
      return q && isFinite(q.x) && isFinite(q.y) && q.depth > 0 && q.x > -9999 ? q : null;
    }
    function screen(f) { return screenAt(VG.anchor(f)); }
    var target = feature ? screen(feature) : screenAt(beat.feature);
    if (!target || target.visible === false || target.x < 8 || target.x > W - 8 || target.y < 8 || target.y > H - 8) return hide('target off screen');
    var T = [target.x, target.y];

    var around = [];
    if (!ceremony && root.__guide) {
      try { around = root.__guide.keepouts(); } catch (e) { around = []; }
      for (var c = 0; c < around.length; c++) if (around[c].solid && !feature && Math.hypot(T[0] - around[c].x, T[1] - around[c].y) < around[c].r) return hide('object behind the guide');
    }
    var i;

    var lb = textBox(lead);
    if (!lb || lb.r < 0 || lb.l > W || lb.b < 0 || lb.t > H) return hide('label off screen');
    var G = { w: W, h: H, face: null, crown: null, hud: null, wall: [], guide: around.map(circlePoly), text: [grow(lb, 6)] };
    var all = { l: lb.l, t: lb.t, r: lb.r, b: lb.b };
    for (i = 0; i < labels.length; i++) {
      if (labels[i] === lead) continue;
      var ob = textBox(labels[i]);
      if (!ob) continue;
      G.text.push(grow(ob, 6));
      all = { l: Math.min(all.l, ob.l), t: Math.min(all.t, ob.t), r: Math.max(all.r, ob.r), b: Math.max(all.b, ob.b) };
    }
    if (T[0] > all.l - 6 && T[0] < all.r + 6 && T[1] > all.t - 6 && T[1] < all.b + 6) return hide('object under the words');
    var hud = doc.getElementById('hud');
    if (hud && hud.offsetWidth) { var hr = hud.getBoundingClientRect(); G.hud = grow({ l: hr.left, t: hr.top, r: hr.right, b: hr.bottom }, 4); }

    // Mask frame on screen: eyes give the horizontal axis, eyes→mouth the vertical one.
    var eL = ceremony && screen('eye.left'), eR = ceremony && screen('eye.right'), mo = ceremony && screen('mouth');
    if (eL && eR && mo) {
      var ux = (eL.x - eR.x) / 0.8, uy = (eL.y - eR.y) / 0.8, mx = (eL.x + eR.x) / 2, my = (eL.y + eR.y) / 2;
      var vx = (mx - mo.x) / 0.73, vy = (my - mo.y) / 0.73, ox = mx - 0.17 * vx, oy = my - 0.17 * vy;
      var map = function (p) { return [ox + p[0] * ux + p[1] * vx, oy + p[0] * uy + p[1] * vy]; };
      G.face = FACE.map(map); G.crown = CROWN.map(map);
    }

    var SS = starts(lb, ceremony ? null : all), k = beat.key + '|' + W + 'x' + H;
    var sig = [T[0], T[1], lb.l, lb.t, lb.r, G.face ? G.face[0][0] : 0, G.face ? G.face[5][1] : 0];
    var moved = !searched || sig.some(function (v, n) { return Math.abs(v - searched[n]) > 4; });
    if (k !== key || (moved && now - searchedAt > 150)) {      // bends are cached; ends stay live every frame
      for (i = 0; ceremony && i < WALL.length; i++) {
        var p0 = WALL[i], c0 = room.project(p0), c1 = room.project([p0[0], p0[1] + 0.17, p0[2]]);
        if (c0 && c1 && c0.visible) G.wall.push(grow({ l: c0.x, t: c0.y, r: c0.x, b: c0.y }, Math.hypot(c1.x - c0.x, c1.y - c0.y)));
      }
      var next = search(SS, T, G);
      // Hysteresis: keep the current route unless the new one is clearly better.
      if (k === key && route) {
        var keep = cost(SS[route.s], pixels(route, W, H), T, G, Infinity);
        if (keep <= next.c * 1.12 + 24) next = route;
      }
      route = next; key = k; searched = sig; searchedAt = now;
    }
    if (!route) return hide('no route');

    var S = SS[route.s], B = pixels(route, W, H);
    var from = B.length ? B[B.length - 1] : S, dx = T[0] - from[0], dy = T[1] - from[1], len = Math.hypot(dx, dy);
    var gap = Math.max(10, Math.min(18, W * 0.0075));
    if (len <= gap + 4) return hide('too short');
    var end = [T[0] - dx / len * gap, T[1] - dy / len * gap];
    var d = path([S].concat(B, [end]));
    var reduced = lead.parentNode.classList.contains('reduced');
    if (!readyAt) readyAt = now;
    var ramp = reduced ? 1 : Math.min(1, (now - readyAt) / FADE_MS);
    line.setAttribute('d', d);
    under.setAttribute('d', d);
    dot.setAttribute('cx', end[0].toFixed(1)); dot.setAttribute('cy', end[1].toFixed(1));
    svg.style.opacity = (ALPHA * alpha * ramp).toFixed(3);
    if (!shown) { svg.style.display = ''; shown = true; }
    info = { visible: true, feature: feature || beat.key, from: S.map(Math.round), bends: B.map(function (p) { return p.map(Math.round); }), end: end.map(Math.round), target: T.map(Math.round) };
  }
  function tick(now) {
    root.requestAnimationFrame(tick);
    try { if (ensure()) frame(now); } catch (e) { if (svg) hide('error: ' + (e && e.message)); }
  }
  root.__leaders = { debug: function () { return info; } };
  root.requestAnimationFrame(tick);
})(window);
