/* tour.js — navigation (arrows, space, back/next, hash deep links, queueing), the guide
   director that walks the painter from exhibit to exhibit, the control bar and the no-WebGL
   fallback. Loads last. See BUILD-BRIEF.md.

   The director decides where he goes and what he explains; the painter module does the
   getting up, walking, turning, gesturing and sitting (VanGogh.guide / pose / state).
   - Paths are planned with A* on the engine's walkable-floor grid (room.floor(): 5 cm cells
     built from the scene's own triangles, with clearance), string-pulled, and kept a body
     width (R_BODY) from furniture, walls, masks and the resting camera of the destination.
     A path that cannot be found is not walked: he stays and gestures from where he is.
   - Standing spots are scored against each stop's settled camera (room.projectStop): head
     and chest in frame and unoccluded, beside the exhibits rather than in front of them, on
     open floor, a stride or so from the main exhibit. Bench stops (s02, s04, s05) seat
     him at his own chair, which never moves.
*/
(function () {
  'use strict';
  var STOPS = [['s01', 3], ['s02', 4], ['s03', 3], ['s04', 5], ['s05', 3], ['s06', 3], ['s07', 3], ['s08', 4], ['s09', 4], ['s10', 4], ['s11', 4], ['s12', 7], ['s13', 6], ['s13c', 3], ['s14', 0]];
  var beats = [];
  STOPS.forEach(function (s) { for (var k = 0; k <= s[1]; k++) beats.push([s[0], k]); });

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reducedOn() { return !!(mq && mq.matches); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function now() { return window.performance ? performance.now() : Date.now(); }
  function portrait() { return window.innerWidth / window.innerHeight < 0.8; }
  function wrapA(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }

  var AT = window.AirType;

  // ------------------------------------------------------------------ guide: where he goes
  var SEATED = { s02: 1, s04: 1, s05: 1 };
  // At the bench: [pose, turn of the mask in degrees]. Pointing only where the words name a part.
  var BENCH = {
    s02: [['work'], ['work'], ['work'], ['present', 20], ['hold', 12]],
    s04: [['present', 26], ['hold', 10], ['hold', -8], ['point', 'crown'], ['hold', 16], ['present', 30]],
    s05: [['present', 26], ['present', 20], ['present', 30], ['hold', 12]]
  };
  var FACING_VIEWER = [-0.65, 1.32, 3.21];                     // the direction the painter module assumes at the bench
  // s01: he waits on the veranda beside his door (the doorway itself stays clear: it is the exhibit);
  // s14: he sees you out into the courtyard
  var REGION = {
    s01: function (x, z) { return z > 6.45 && z < 8.6 && Math.abs(x) > 0.8 && Math.abs(x) < 2.4; },
    s14: function (x, z) { return z > 6.8 && z < 10.4; }
  };
  // a guide spot fixed by hand (an aisle spot in front of the camera, clear of the worktable)
  var FIXED = { s13c: [0.15, 0.6] };
  function inRoom(x, z) { return z < 5.65; }
  // Several shots are pulled back a little so the guide fits beside the thing he is explaining.
  var SHOTS = {
    s02: { eye: [1.13, 1.58, 3.05], target: [-1.0, .92, 2.53], fov: 46 },
    s06: { eye: [-0.95, 1.55, -2.05], target: [-1.45, 1.14, -5.35], fov: 51 },
    s07: { eye: [-0.05, 1.45, -1.75], target: [-1.55, 0.45, -4.3], fov: 46 },
    s08: { eye: [0.75, 1.6, -2.75], target: [3.2, 1.45, -4.64], fov: 53 },
    s09: { eye: [0.45, 1.55, -0.3], target: [3.4, 1.15, -1.45], fov: 46 },
    // s11 stays on the counter's goods and scales but steps back far enough to keep the guide behind it
    s11: { eye: [1.3, 1.62, 2.7], target: [2.18, 1.18, 4.5], fov: 44 },
    // s03 step 3 tilts down to the river basin; s05 steps 2-3 pull back to the painter and the board (steps 0-1 keep the held-mask rig shot); s10 frames the price ladder and the scales
    s03: { steps: { 3: { eye: [-0.6, 1.5, -2.0], target: [-1.1, 1.0, -4.2], fov: 50 } } },
    s05: { steps: { 2: { eye: [0.1, 1.5, 3.6], target: [-2.6, 1.35, 2.3], fov: 50 }, 3: { eye: [0.1, 1.5, 3.6], target: [-2.6, 1.35, 2.3], fov: 50 } } },
    s10: { eye: [0.75, 1.6, 2.0], target: [3.1, 1.3, 3.28], fov: 54 },
    s12: { eye: [2.46, 1.6, 2.1], target: [2.12, 1.61, 4.9], fov: 51 },
    s13: { eye: [0.55, 1.6, -1.52], target: [0.63, 1.84, -5.8], fov: 56 }
  };
  var R_BODY = 0.3, R_SPOT = 0.36;

  // ------------------------------------------------------------------ walkable floor: A* + string pulling
  var Nav = (function () {
    var F = null;
    function grid() { if (!F && window.__room && window.__room.floor) { try { F = window.Exhibits && Exhibits.withAllShown ? Exhibits.withAllShown(function () { return window.__room.floor({ force: true }); }) : window.__room.floor(); } catch (e) { F = null; } } return F; }
    function cellOf(x, z) { var i = Math.floor((x - F.x0) / F.cell), j = Math.floor((z - F.z0) / F.cell); return i < 0 || j < 0 || i >= F.nx || j >= F.nz ? -1 : j * F.nx + i; }
    function clr(x, z) { if (!grid()) return 0; var k = cellOf(x, z); return k < 0 ? 0 : F.dist[k]; }
    function xzOf(k) { return [F.x0 + (k % F.nx + 0.5) * F.cell, F.z0 + (Math.floor(k / F.nx) + 0.5) * F.cell]; }
    function blockedBy(extra, x, z) { for (var i = 0; extra && i < extra.length; i++) { var e = extra[i]; if (Math.hypot(x - e[0], z - e[1]) < e[2]) return true; } return false; }
    function segMin(a, b, extra) {
      var L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.02)), m = 9;
      for (var q = 0; q <= n; q++) { var x = a[0] + (b[0] - a[0]) * q / n, z = a[1] + (b[1] - a[1]) * q / n; m = Math.min(m, blockedBy(extra, x, z) ? 0 : clr(x, z)); }
      return m;
    }
    function nearestFree(p, R, extra) {
      var best = null, bd = 9;
      for (var dx = -1.2; dx <= 1.2; dx += 0.05) for (var dz = -1.2; dz <= 1.2; dz += 0.05) {
        var x = p[0] + dx, z = p[1] + dz, d = Math.hypot(dx, dz);
        if (d < bd && clr(x, z) >= R && !blockedBy(extra, x, z) && segMin(p, [x, z], extra) >= Math.min(R, 0.17)) { bd = d; best = [x, z]; }
      }
      return best;
    }
    // binary heap on f
    function Heap() { this.k = []; this.f = []; }
    Heap.prototype.push = function (k, f) { var a = this.k, b = this.f, i = a.length; a.push(k); b.push(f); while (i > 0) { var p = (i - 1) >> 1; if (b[p] <= f) break; a[i] = a[p]; b[i] = b[p]; i = p; } a[i] = k; b[i] = f; };
    Heap.prototype.pop = function () {
      var a = this.k, b = this.f, top = a[0], lk = a.pop(), lf = b.pop(), n = a.length, i = 0;
      if (n) { while (true) { var l = 2 * i + 1, r = l + 1, m = i, mf = lf; if (l < n && b[l] < mf) { m = l; mf = b[l]; } if (r < n && b[r] < mf) { m = r; } if (m === i) break; a[i] = a[m]; b[i] = b[m]; i = m; } a[i] = lk; b[i] = lf; }
      return top;
    };
    function astar(a, b, R, extra) {
      var N = F.nx * F.nz, s = cellOf(a[0], a[1]), t = cellOf(b[0], b[1]);
      if (s < 0 || t < 0) return null;
      var G = new Float32Array(N).fill(1e9), came = new Int32Array(N).fill(-1), done = new Uint8Array(N), H = new Heap(), tx = t % F.nx, tz = Math.floor(t / F.nx);
      var DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1], DL = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];
      function ok(k) { if (F.dist[k] < R) return false; if (extra && extra.length) { var p = xzOf(k); if (blockedBy(extra, p[0], p[1])) return false; } return true; }
      function h(k) { var dx = Math.abs(k % F.nx - tx), dz = Math.abs(Math.floor(k / F.nx) - tz); return (Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz)); }
      G[s] = 0; H.push(s, h(s));
      var it = 0;
      while (H.k.length && it++ < 200000) {
        var k = H.pop(); if (done[k]) continue; done[k] = 1;
        if (k === t) break;
        var i = k % F.nx, j = Math.floor(k / F.nx);
        for (var d = 0; d < 8; d++) {
          var ii = i + DI[d], jj = j + DJ[d]; if (ii < 0 || jj < 0 || ii >= F.nx || jj >= F.nz) continue;
          var q = jj * F.nx + ii; if (done[q] || !ok(q)) continue;
          if (d >= 4 && (!ok(j * F.nx + ii) || !ok(jj * F.nx + i))) continue;          // no corner cutting
          var c = G[k] + DL[d] * (1 + 1.6 * Math.max(0, 0.65 - F.dist[q]) / 0.65);   // prefer the middle of an aisle
          if (c < G[q]) { G[q] = c; came[q] = k; H.push(q, c + h(q)); }
        }
      }
      if (!done[t]) return null;
      var out = []; for (var c2 = t; c2 !== -1; c2 = came[c2]) out.push(c2);
      return out.reverse();
    }
    // from, to: [x, z]. Returns { path (without `from`), minClear, len } or null.
    function plan(from, to, o) {
      o = o || {}; var R = o.R || R_BODY, extra = o.extra || [];
      if (!grid()) return null;
      var A0 = from, B0 = to, pre = null, post = null;
      if (clr(A0[0], A0[1]) < R || blockedBy(extra, A0[0], A0[1])) { pre = nearestFree(A0, R, extra); if (!pre) return null; A0 = pre; }
      if (clr(B0[0], B0[1]) < R || blockedBy(extra, B0[0], B0[1])) { post = nearestFree(B0, R, o.goalExtra || []); if (!post) return null; B0 = post; }
      var cells = astar(A0, B0, R, extra); if (!cells) return null;
      var pts = [A0].concat(cells.slice(1, -1).map(xzOf)).concat([B0]), out = [pts[0]], i = 0;
      while (i < pts.length - 1) { var j = pts.length - 1; while (j > i + 1 && segMin(pts[i], pts[j], extra) < R - 0.03) j--; out.push(pts[j]); i = j; }
      var full = [from].concat(out).concat(post ? [to] : []), path = [], len = 0, minC = 9;
      for (i = 0; i < full.length; i++) if (!path.length || Math.hypot(full[i][0] - path[path.length - 1][0], full[i][1] - path[path.length - 1][1]) > 0.01) path.push(full[i]);
      for (i = 1; i < path.length; i++) {
        len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
        var core = !((pre && i === 1) || (post && i === path.length - 1));      // the short legs to or from a chair-side spot
        if (core) minC = Math.min(minC, segMin(path[i - 1], path[i], []));
      }
      return { path: path.slice(1), minClear: +minC.toFixed(3), len: +len.toFixed(2), pre: !!pre, post: !!post };
    }
    // would something in the room hide p from the eye? (2.5D: blocked where the ray passes between
    // the lowest and highest surface of a cell; cells next to p itself are ignored)
    function occluded(E, p) {
      if (!grid()) return false;
      var dx = p[0] - E[0], dz = p[2] - E[2], L = Math.hypot(dx, dz), n = Math.ceil(L / 0.04);
      for (var q = 1; q < n; q++) {
        var t = q / n, x = E[0] + dx * t, z = E[2] + dz * t; if (Math.hypot(x - p[0], z - p[2]) < 0.3) break;
        var k = cellOf(x, z); if (k < 0) continue;
        var y = E[1] + (p[1] - E[1]) * t; if (F.top[k] > 0.12 && y <= F.top[k] && y >= F.bot[k] - 0.01) return true;
      }
      return false;
    }
    // the same test with a fat ray: a 2 cm step, and the 3x3 cells around every sample (a thin post across his face
    // cannot hide in the gaps of a thin ray)
    function occludedFat(E, p) {
      if (!grid()) return false;
      var dx = p[0] - E[0], dz = p[2] - E[2], L = Math.hypot(dx, dz), n = Math.ceil(L / 0.02);
      for (var q = 1; q < n; q++) {
        var t = q / n, x = E[0] + dx * t, z = E[2] + dz * t; if (Math.hypot(x - p[0], z - p[2]) < 0.3) break;
        var ci = Math.floor((x - F.x0) / F.cell), cj = Math.floor((z - F.z0) / F.cell), y = E[1] + (p[1] - E[1]) * t;
        for (var di = -1; di <= 1; di++) for (var dj = -1; dj <= 1; dj++) {
          var ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= F.nx || jj >= F.nz) continue;
          var k = jj * F.nx + ii; if (F.top[k] > 0.12 && y <= F.top[k] && y >= F.bot[k] - 0.01) return true;
        }
      }
      return false;
    }
    return { grid: grid, clr: clr, plan: plan, occluded: occluded, occludedFat: occludedFat, segMin: segMin };
  })();

  // ------------------------------------------------------------------ guide: standing spots
  function stepsOf(id) { for (var k = 0; k < STOPS.length; k++) if (STOPS[k][0] === id) return STOPS[k][1]; return 0; }
  function featureOf(id, step) { var b = AT && AT.beatInfo(id, step); if (!b) return null; var f = portrait() ? b.tall : b.wide; return f && typeof f !== 'string' ? f : null; }
  function eyeOf(id, step) { var r = window.__room; var q = r && r.projectStop ? r.projectStop(id, step, [0, 0, 0]) : null; return q ? q.eye.slice() : null; }
  var spotCache = {};
  var SAMP = [[0, 0.04, 0], [0, 0.5, 0], [0, 0.95, 0], [0.2, 1.3, 0], [-0.2, 1.3, 0], [0, 1.6, 0], [0, 1.8, 0]];
  // strict first (head and chest in frame and unoccluded, 1.5 m from the camera); if a close shot leaves
  // no such spot (s11: the counter and its goods hide his chest), head-and-shoulders behind the counter
  function chooseSpot(id) {
    var W = window.innerWidth, H = window.innerHeight, key = id + ':' + W + 'x' + H;
    if (key in spotCache) return spotCache[key];
    if (FIXED[id]) { var E = eyeOf(id, 0), fx = FIXED[id]; return (spotCache[key] = { x: fx[0], z: fx[1], face: Math.atan2(E[0] - fx[0], E[2] - fx[1]), score: 0 }); }
    var s = chooseSpotWith(id, false, true) || chooseSpotWith(id, false, false) || chooseSpotWith(id, true, false);
    spotCache[key] = s;
    return s;
  }
  var WHY = {};
  function chooseSpotWith(id, relaxed, fat) {
    var W = window.innerWidth, H = window.innerHeight;
    WHY = { behind: 0, head: 0, chest: 0, fat: 0, relaxed: relaxed }; window.__spotWhy = window.__spotWhy || {}; window.__spotWhy[id + (relaxed ? '*' : fat ? '#' : '')] = WHY;
    var room = window.__room; if (!room || !room.projectStop || !Nav.grid()) return null;
    var n = stepsOf(id), ks = n ? [0, n] : [0], feats = [], k;
    for (k = 0; k <= n; k++) { var f0 = featureOf(id, k); if (f0) feats.push(f0); }
    if (window.Exhibits && Exhibits.pointsFor) Exhibits.pointsFor(id).forEach(function (p) { feats.push(p); });
    if (!feats.length) return null;
    var F0 = feats[0], eyes = ks.map(function (kk) { return eyeOf(id, kk); }), region = REGION[id] || inRoom, best = null, tall = portrait(), seen = 0;
    var freeX = !tall && W / H > 1.15 ? W * 0.58 : W, freeY = tall ? H * 0.55 : H;
    for (var dx = -2.6; dx <= 2.6001; dx += 0.1) for (var dz = -2.6; dz <= 2.6001; dz += 0.1) {
      var x = F0[0] + dx, z = F0[2] + dz, dF = Math.hypot(dx, dz);
      if (dF < 0.55 || dF > 2.6 || !region(x, z) || Nav.clr(x, z) < R_SPOT) continue;
      var bad = false, score = 0, c, e;
      for (e = 0; e < eyes.length; e++) if (Math.hypot(x - eyes[e][0], z - eyes[e][2]) < (relaxed ? 1.2 : 1.5)) bad = true;
      if (bad) continue;
      seen++;
      for (c = 0; c < ks.length && !bad; c++) {
        var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, vis = 0, headOK = false, chestOK = false, headFree = false, q;
        for (var s = 0; s < SAMP.length; s++) {
          var p = [x + SAMP[s][0], SAMP[s][1], z + SAMP[s][2]]; q = room.projectStop(id, ks[c], p);
          if (!q || q.depth < 0.4) { bad = true; break; }
          minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x); minY = Math.min(minY, q.y); maxY = Math.max(maxY, q.y);
          var inside = q.x > W * 0.03 && q.x < W * 0.97 && q.y > H * 0.03 && q.y < H * 0.97 && !(fat && s >= 3 ? Nav.occludedFat(q.eye, p) : Nav.occluded(q.eye, p));
          if (fat && s >= 3 && !inside) { bad = true; WHY.fat++; break; }                  // chest and both head samples must be seen
          if (inside) { vis++; if (s >= 5) { headOK = true; if (q.x < freeX && q.y < freeY) headFree = true; } if (s === 3 || s === 4) chestOK = true; }
        }
        if (fat && !bad) {                                        // two more at head height, 12 cm either side of the line of sight
          var ex = x - eyes[c][0], ez = z - eyes[c][2], el = Math.hypot(ex, ez) || 1;
          for (var sd = -1; sd <= 1 && !bad; sd += 2) {
            var pp = [x - ez / el * 0.12 * sd, 1.7, z + ex / el * 0.12 * sd], qq = room.projectStop(id, ks[c], pp);
            if (!qq || Nav.occludedFat(qq.eye, pp)) { bad = true; WHY.fat++; }
          }
        }
        if (relaxed && c > 0 && !bad && vis >= 1) { headOK = true; chestOK = true; }
        if (bad || !headOK || (!chestOK && !relaxed)) { WHY[bad ? 'behind' : !headOK ? 'head' : 'chest']++; bad = true; break; }
        // The narrow post may fall between floor samples. Reject its projected
        // silhouette even when a relaxed sightline would otherwise pass.
        if (id === 's03') {
          const pole = room.projectStop(id, ks[c], [-.7, 1.65, -4.7]);
          if (pole.x >= minX - W*.035 && pole.x <= maxX + W*.035) { bad = true; break; }
          if (maxX < pole.x) score += 6;
        }
        score += vis * 0.6 + (headFree ? 2 : 0);
        var hFrac = (maxY - minY) / H;
        score -= Math.max(0, 0.28 - hFrac) * 10 + Math.max(0, hFrac - 0.8) * 6;
        var pad = W * 0.035;
        feats.forEach(function (f) {
          var pf = room.projectStop(id, ks[c], f);
          if (pf && pf.x > minX - pad && pf.x < maxX + pad && pf.y > minY - pad && pf.y < maxY + pad) score -= 4;
          // not on the line of sight to it, either
          var E = eyes[c], sx = f[0] - E[0], sz = f[2] - E[2], L2 = sx * sx + sz * sz || 1, t = clamp(((x - E[0]) * sx + (z - E[2]) * sz) / L2, 0, 1);
          if (t > 0.04 && t < 0.97 && E[1] + (f[1] - E[1]) * t < 1.9 && Math.hypot(E[0] + sx * t - x, E[2] + sz * t - z) < 0.4) score -= 4;
        });
        score += Math.min(Math.abs((minX + maxX) / 2 / W - 0.5), 0.3) * 2;
      }
      if (bad) continue;
      score -= Math.abs(dF - 1.25) * 1.2;
      score += Math.min(Nav.clr(x, z), 0.7) * 2;
      if (!best || score > best.score) best = { x: +x.toFixed(3), z: +z.toFixed(3), score: score };
    }
    if (!best) return null;
    // facing: between the visitor and the exhibit, the exhibit on his right or ahead (he points with
    // his right hand), and never turned so far that the visitor loses his face
    var E0 = eyes[0], toE = Math.atan2(E0[0] - best.x, E0[2] - best.z), toF = Math.atan2(F0[0] - best.x, F0[2] - best.z);
    var face = toE + wrapA(toF - toE) * 0.42, rel = wrapA(toF - face);
    if (rel > 0.35) face += rel - 0.35;
    var relE = wrapA(toE - face); if (Math.abs(relE) > 1.2) face += relE - (relE > 0 ? 1.2 : -1.2);
    best.face = wrapA(face); best.candidates = seen; best.relaxed = relaxed;
    return best;
  }

  var Guide = (function () {
    var A = null, nodes = null, last = { id: '', spot: null }, poseKey = '', log = [], fails = [];
    var vg = function () { return window.VanGogh; };
    function st() { try { return vg().state() || {}; } catch (e) { return {}; } }
    function request(name, o) {
      var key = name + JSON.stringify(o);
      if (key === poseKey || !vg() || !vg().pose) return;
      poseKey = key;
      try { vg().pose(name, o); } catch (e) { /* the words still explain the stop */ }
    }
    // the destination's own camera positions are kept clear (he never stands where the camera will be)
    function cameraDiscs(id) {
      var out = [], n = stepsOf(id);
      for (var k = 0; k <= n; k++) { var e = eyeOf(id, k); if (e && e[1] < 2.4) out.push([e[0], e[2], 0.55]); }
      return out;
    }
    function record(entry) { log.push(entry); if (log.length > 120) log.shift(); }
    function set(id, step, instant) {
      if (!vg() || !vg().guide || !window.__room || window.__room.fallback) return;
      var info = AT && AT.beatInfo(id, step), s = st(), from = s.nav ? s.nav.from : null, t0 = now();
      if (SEATED[id]) {
        var pl = null;
        if (!instant && from && s.body && s.body.mode === 'stand') { pl = Nav.plan(from, s.nav.leave, { extra: [] }); if (!pl) fails.push({ id: id, step: step, from: from, to: 'bench' }); }
        vg().guide({ seat: true, path: pl ? pl.path : [], instant: !!instant });
        if (last.id !== id || instant) record({ id: id, step: step, seat: true, from: from, path: pl && pl.path, minClear: pl && pl.minClear, len: pl && pl.len, ms: Math.round(now() - t0) });
        last = { id: id, spot: 'bench' };
        if (info && info.ceremony) request('point', { feature: info.ceremony, toward: FACING_VIEWER });
        else {
          var p = (BENCH[id] && BENCH[id][step]) || ['work'];
          if (p[0] === 'point') request('point', { feature: p[1], toward: FACING_VIEWER });
          else if (p[0] === 'work') request('work', { toward: FACING_VIEWER });
          else request(p[0], { angle: p[1], toward: FACING_VIEWER });
        }
        return;
      }
      poseKey = '';
      var spot = chooseSpot(id), feat = featureOf(id, step), look = eyeOf(id, step);
      if (!spot) { vg().guide({ point: feat, look: look }); fails.push({ id: id, step: step, reason: 'no spot' }); return; }
      if (last.id === id && last.spot === spot && !instant) { vg().guide({ point: feat, look: look }); return; }
      last = { id: id, spot: spot };
      if (instant || !from) { vg().guide({ path: [[spot.x, spot.z]], yaw: spot.face * 180 / Math.PI, point: feat, look: look, instant: true }); record({ id: id, step: step, place: [spot.x, spot.z] }); return; }
      var plan = Nav.plan(from, [spot.x, spot.z], { extra: cameraDiscs(id) });
      if (!plan) plan = Nav.plan(from, [spot.x, spot.z], {});            // the camera disc may close a narrow aisle: try once without it
      if (!plan) { fails.push({ id: id, step: step, from: from, to: [spot.x, spot.z] }); vg().guide({ point: feat, look: look }); return; }
      vg().guide({ path: plan.path, yaw: spot.face * 180 / Math.PI, point: feat, look: look });
      record({ id: id, step: step, from: from, spot: [spot.x, spot.z], face: +(spot.face * 180 / Math.PI).toFixed(1), path: plan.path.map(function (q) { return [+q[0].toFixed(2), +q[1].toFixed(2)]; }), minClear: plan.minClear, len: plan.len, ms: Math.round(now() - t0) });
    }

    // Screen circles around his face, hands and mask, so words and lines stay off them.
    function keepouts() {
      var out = [], room = window.__room;
      if (!room || room.fallback || !nodes) return out;
      function circle(p, r, solid) {
        if (!p) return;
        var a = room.project(p), b = room.project([p[0], p[1] + r, p[2]]);
        if (a && b && a.visible && a.depth > 0.1) out.push({ x: a.x, y: a.y, solid: !!solid, r: Math.min(window.innerHeight * 0.3, Math.hypot(b.x - a.x, b.y - a.y)) });
      }
      var head = nodes['vg-head'];
      if (head) circle([head.pos[0], head.pos[1] + 0.11, head.pos[2]], 0.19, true);
      var hand = nodes['vg-hand-l']; if (hand) circle(hand.pos, 0.11);
      var mask = nodes['mask-half-painted']; if (mask && mask.visible) circle(mask.pos, 0.17);
      var s = st(); if (s.handPoint) circle(s.handPoint, 0.09);
      return out;
    }

    function register() {
      if (!window.ArtisanRoom || !window.ArtisanRoom.define) return;
      window.ArtisanRoom.define(function (api) {
        A = api;
        Object.keys(SHOTS).forEach(function (id) { A.stop(id, SHOTS[id]); });
        nodes = {};
        ['vg-head', 'vg-hand-l', 'mask-half-painted'].forEach(function (name) { var n = A.get(name); if (n) nodes[name] = n; });
      });
    }
    function debug() { return { last: last.id, spot: last.spot, log: log.slice(-30), fails: fails.slice(-20), state: st() }; }
    // is the guide in place to explain stop `id`?
    function present(id) {
      var b = st().body; if (!b) return true;
      if (SEATED[id]) return b.seated;
      if (last.id !== id || !last.spot) return true;            // nothing to wait for (no spot found)
      return b.mode === 'stand' && b.arrived && Math.hypot(b.x - last.spot.x, b.z - last.spot.z) < 0.25;
    }
    function forgetPose() { poseKey = ''; }                      // the presenter changed his pose: let the next beat re-request its own
    return { register: register, set: set, keepouts: keepouts, debug: debug, nav: Nav, chooseSpot: chooseSpot, present: present, forgetPose: forgetPose };
  })();

  // ------------------------------------------------------------------ mount
  var canvas = document.getElementById('c');
  Guide.register();                                            // must precede mount
  var room = window.ArtisanRoom ? window.ArtisanRoom.mount({ canvas: canvas, reduced: reducedOn, onFallback: onFallback }) : null;
  window.__room = room;                                        // debug handle: room.stats()
  window.__guide = Guide;
  if (AT) { AT.mount(room); AT.setKeepouts(Guide.keepouts); window.__air = AT; }

  var i = 0, gen = 0, poll = 0;
  var labEl = document.getElementById('lab'), posEl = document.getElementById('pos');
  var nextBtn = document.getElementById('next'), prevBtn = document.getElementById('prev');
  function idOf(n) { return beats[clamp(n, 0, beats.length - 1)]; }

  // Compatibility handle for the rehearsal script.
  var listeners = { beat: [], reveal: [] };
  function emit(k, a, b) { listeners[k].forEach(function (f) { try { f(a, b); } catch (e) { if (window.console) console.warn('[tour]', e); } }); }
  window.Deck = { scenes: STOPS.map(function (s) { return { id: s[0], steps: s[1] }; }), current: { id: 's01', step: 0 } };

  function updateHud(n) {
    var b = idOf(n);
    window.Deck.current = { id: b[0], step: b[1] };
    if (labEl) labEl.textContent = AT ? AT.title(b[0]) : b[0];
    if (posEl) posEl.textContent = '(' + (n + 1) + ' / ' + beats.length + ')';
    if (prevBtn) prevBtn.disabled = n === 0;
    if (nextBtn) nextBtn.disabled = n === beats.length - 1;
    history.replaceState(null, '', '#' + b[0] + (b[1] ? '.' + b[1] : ''));

  }

  // Words appear once the camera has arrived.
  function reveal(b, myGen) {
    var started = now();
    function tick() {
      poll = 0;
      if (myGen !== gen) return;
      if (room && !room.fallback && !room.settled && now() - started < 6500) { poll = requestAnimationFrame(tick); return; }
      // the guide speaks once he is there: standing at his spot (turned and still) or seated at the bench.
      // A cap keeps the words from ever being held back for long (30 s), and reduced motion never waits.
      if (room && !room.fallback && !reducedOn() && !Guide.present(b[0]) && now() - started < 30000) { poll = requestAnimationFrame(tick); return; }
      if (AT) AT.enter(b[0], b[1]);
      emit('reveal', i, b);
    }
    poll = requestAnimationFrame(tick);
  }

  // Every press moves the index at once; the camera and the guide retarget from wherever
  // they are, so rapid presses and reversals stay continuous.
  function go(n, animate) {
    n = clamp(n, 0, beats.length - 1);
    var b = idOf(n), fly = !!animate && !reducedOn();
    i = n; gen++;
    if (poll) { cancelAnimationFrame(poll); poll = 0; }
    if (AT) { AT.closeReader(); AT.leave(); }
    if (room) room.seek(b[0], b[1], fly);
    Guide.set(b[0], b[1], !fly);
    updateHud(i);
    emit('beat', i, b);
    reveal(b, gen);
  }

  function onFallback() { setTimeout(buildStaticFallback, 0); }

  // ------------------------------------------------------------------ keyboard / controls
  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var open = AT && AT.isReaderOpen();
    if (open) {
      if (e.key === 'r' || e.key === 'R' || e.key === 'Escape') { e.preventDefault(); AT.closeReader(); }
      return;                                                  // arrows and space scroll the reader
    }
    if (e.key === ' ' && e.target && e.target.tagName === 'BUTTON') return;   // the button handles it
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); go(i + 1, true); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(i - 1, true); }
    else if (e.key === 'Home') { e.preventDefault(); go(0, true); }
    else if (e.key === 'End') { e.preventDefault(); go(beats.length - 1, true); }
    else if (e.key === 'r' || e.key === 'R') { if (AT) AT.toggleReader(idOf(i)[0]); }
  });
  if (nextBtn) nextBtn.onclick = function () { go(i + 1, true); };
  if (prevBtn) prevBtn.onclick = function () { go(i - 1, true); };

  var ALIAS = { s01z: 's02', s05z: 's03', s07z: 's08', s11z: 's13' };      // the dropped act dividers
  function indexOfHash() {
    var m = /^#([a-z0-9]+)(?:\.(\d+))?$/i.exec(location.hash || '');
    if (!m) return -1;
    var id = m[1].toLowerCase(), step = +(m[2] || 0);
    id = ALIAS[id] || id;
    var k = beats.findIndex(function (b) { return b[0] === id && b[1] === step; });
    return k >= 0 ? k : beats.findIndex(function (b) { return b[0] === id; });
  }
  window.addEventListener('hashchange', function () { var k = indexOfHash(); if (k >= 0) go(k, false); });

  // ------------------------------------------------------------------ the presenter layer (presenter.js) drives the UI
  // Tour: navigation + events for the presenter. 'beat' fires at once on every move; 'reveal' fires when the camera
  // has settled and the guide is in place (he starts speaking then), right after the floating words enter.
  window.Tour = {
    beats: beats, count: beats.length, index: function () { return i; },
    go: function (n, animate) { go(n, animate !== false); },
    next: function () { go(i + 1, true); }, prev: function () { go(i - 1, true); },
    on: function (k, f) { if (listeners[k]) listeners[k].push(f); },
    read: function () { if (AT) AT.toggleReader(idOf(i)[0]); },
    settledNow: function () { return !room || room.fallback || (room.settled && Guide.present(idOf(i)[0])); },
    reduced: reducedOn
  };
  var hud = null;

  // ------------------------------------------------------------------ no-WebGL fallback: readable static page
  function buildStaticFallback() {
    if (document.getElementById('at-fallback') || !AT) return;
    if (canvas) canvas.style.display = 'none';
    document.documentElement.style.height = document.body.style.height = 'auto';
    var air = document.querySelector('.at-layer');
    if (air) air.style.display = 'none';
    ['hud', 'pv-top'].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.display = 'none'; });
    var main = document.createElement('main');
    main.id = 'at-fallback'; main.className = 'at-fallback at-reader-page';
    main.style.cssText = 'max-width:760px;margin:0 auto;padding:40px 20px 80px;font:16px/1.6 Georgia,serif;color:#f4ead7;overflow-wrap:anywhere';
    var html = '<h1 style="font-size:28px">Cheriyal Workshop — reader version</h1>' +
      '<p style="opacity:.8">3D is unavailable here, so this is the same tour as plain text, stop by stop.</p>' +
      '<style>#at-fallback a{color:#e3b34d;display:block}#at-fallback .at-src span{display:block;font-style:italic;opacity:.75}#at-fallback h2{margin-top:40px}</style>';
    AT.allStops().forEach(function (s) { html += '<section>' + AT.readerHTML(s.id) + '</section>'; });
    main.innerHTML = html;
    document.body.appendChild(main);
  }

  // ------------------------------------------------------------------ boot: deep link, settled, no flight
  if (window.Presenter && window.Presenter.attach) window.Presenter.attach(window.Tour, Guide);
  var start = indexOfHash();
  i = start >= 0 ? start : 0;
  if (AT) AT.setReduced(reducedOn());
  if (!room || room.fallback) buildStaticFallback();
  go(i, false);
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (AT) AT.setReduced(reducedOn()); });
  var wasPortrait = portrait(), resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (portrait() !== wasPortrait) { wasPortrait = portrait(); Guide.set(idOf(i)[0], idOf(i)[1], false); }
    }, 200);
  });
})();
