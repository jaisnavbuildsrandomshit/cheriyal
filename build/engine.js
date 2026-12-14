/* engine.js — ArtisanRoom: dependency-free WebGL2 renderer, room shell, courtyard shell,
 * continuous camera. Owner: Opus (engine). Contract: artisan-room-contract.md v1 + BUILD-BRIEF.md.
 *
 * AUTHORING (backward compatible; new items are additive)
 *   ArtisanRoom.define(fn(A))   register a scene builder; runs once per mount
 *   A.box/cyl/lathe/ellipsoid/tube/extrude/relief/sheet/mesh/merge   geometry (metres)
 *   A.mat({color, rough, metal, paint(ctx,w,h,P), texSize, outline, side, emissive, alphaTest, repeat})
 *   A.add(geom, mat, opts) / A.group(opts)   opts: at, pos, rot, scale, parent, name, static, shadow, topShadow, visible
 *   A.on(surface, u, v) / A.anchor(name) / A.hide(name) / A.get(name) / A.room
 *   A.onFrame(fn(S))   S: time, reduced, G, id, step, at(id) -> {w, k}, outside (0..1 exterior presence)
 *   A.stop(id, {eye, target, fov, steps})
 *   NEW A.keepOut(name, [x0,y0,z0], [x1,y1,z1])   camera clearance volume, reported by room.clearance()
 *   NEW A.project([x,y,z], out?)   same as room.project, usable from onFrame
 *   Static nodes are merged; if a static node is later moved or hidden it is demoted automatically.
 *
 * MOUNT
 *   room = ArtisanRoom.mount({canvas, inset?, reduced?, quality?, onFallback?, initial?, dpr?, adaptive?, life?})
 *   room.seek(id, step, animate) / pause() / resume() / resize() / destroy() / settle()
 *   room.check() -> [{id, step, ok, lum, var}]   room.stats() -> perf + scene counters
 *   room.position / room.target / room.camera / room.settled / room.fallback
 *   room.project([x, y, z], out?) -> {x, y, depth, visible}
 *     x, y    CSS pixels from the canvas element's top-left. Uses exactly the camera pose, fov and
 *             inset lens shift of the frame rendered at document.timeline.currentTime, so a call
 *             from any requestAnimationFrame callback lines up with that frame's pixels, also
 *             while the camera is moving. No layout reads (canvas size is cached on resize).
 *     depth   metres along the view direction.
 *     visible false when behind the near plane or outside the canvas rectangle.
 *     Pass `out` to reuse an object; no other allocation per call.
 *   room.clearance() -> route clearance report against furniture and keep-out volumes.
 *   NEW room.floor() / A.floor() -> walkable-floor grid built from the scene's own triangles:
 *     { x0, z0, cell (0.05 m), nx, nz, occ, top, bot, dist (clearance m) }, computed once (~0.1 s).
 *   NEW room.projectStop(id, step, p) / A.projectStop: like project(), with the settled camera of a beat.
 *   NEW A.add/A.group opt `focus`: the caster gets a tight character shadow map (sun with
 *     contact-hardening penumbra, plus its own sky-occlusion/contact map) and leaves the room maps.
 *
 * PERFORMANCE MODEL
 *   Static geometry is merged into spatial clusters with per-vertex material ids and a texture
 *   atlas, so the whole room is a few dozen draws. lathe/cyl/ellipsoid/tube/relief/sheet and
 *   grid-shaped A.mesh build exact lower-resolution LODs; clusters pick a LOD by projected size.
 *   Shadow maps are cached; only dynamic casters re-composite them. Light shafts are analytic.
 *   Room maps filter with a 9-tap tent (smooth 5x5 texels, no noise). Focus casters (the painter)
 *   render only into their own 1024² (low: 768²) sun window and 512² top window, re-rendered when
 *   they move; the windows are fixed in light space and texel-snapped, so a walking shadow does not crawl.
 *   Exterior geometry only draws while an outside stop (s01, s14) is present.
 */
(function (root) {
  'use strict';
  var D2R = Math.PI / 180;
  var INK = '#261710';
  var STEPS = { s01: 3, s02: 4, s03: 3, s04: 5, s05: 3, s06: 3, s07: 3, s08: 4, s09: 4, s10: 4, s11: 4, s12: 7, s13: 6, s13c: 3, s14: 0 };
  // s01 is now a genuine approach from the lane; s14 dollies back out through the door.
  var STOPS = [
    ['s01', [0.75, 1.64, 15.7], [-0.15, 1.45, 6.0], 42], ['s02', [1.05, 1.58, 3.05], [-1.0, 0.86, 2.8], 44],
    ['s03', [-0.6, 1.55, -1.8], [-1.8, 1.30, -5.0], 44], ['s04', [0.52, 1.60, 1.91], [-1.25, 0.98, 2.85], 44],
    // Fallback for the painter's held-mask shot (the rig's shot() refines it when available).
    ['s05', [-0.5523, 1.3234, 3.1631], [-1.1255, 1.0835, 2.9254], 36], ['s06', [-1.2, 1.50, -3.0], [-1.4, 1.80, -5.95], 40],
    ['s07', [-0.4, 0.95, -2.4], [-1.8, 0.25, -4.2], 44], ['s08', [1.4, 1.60, -3.2], [3.45, 1.6, -4.3], 42],
    ['s09', [1.2, 1.50, -0.6], [3.4, 1.15, -1.6], 42], ['s10', [0.6, 1.60, 2.6], [2.0, 1.0, 4.4], 44], ['s11', [1.6, 1.45, 3.2], [2.5, 1.05, 4.4], 38],
    ['s12', [3.1, 1.60, 2.6], [1.8, 1.25, 4.6], 46],      // NEW: counter from the east, front wall (film strip) behind
    ['s13', [0.6, 1.60, -2.6], [0.6, 1.7, -6.0], 46],
    ['s13c', [0.4, 1.65, 3.5], [0.3, 1.5, -5.0], 52],     // NEW: the old Act IV view, the whole room behind him
    ['s14', [0.35, 1.62, 11.15], [-0.15, 1.5, 0.0], 46]
  ];
  // via points walked after the stop named (safe corridors: gate, door, aisle)
  var VIAS = {
    s01: [[0.3, 1.63, 12.6], [0.04, 1.61, 10.2], [0.0, 1.6, 6.9], [0.0, 1.6, 5.4]],   // absorbs s01z's eye + via: through the door centre
    s04: [[0.45, 1.55, 2.4]],
    s05: [[0.5, 1.5, 3.3], [0.55, 1.58, 1.6]],                                 // NEW: out of the close-up round the bench's east end, not over it
    s13c: [[0.06, 1.61, 5.2], [0.03, 1.62, 6.7], [0.15, 1.62, 9.0]]               // was s13's exit corridor, minus the two aisle points
  };
  var OUTSIDE_STOPS = ['s01', 's14'];
  var ROOM = { x0: -3.5, x1: 3.5, z0: -6, z1: 6, h: 3.4, beamY: 3.1, door: { x0: -0.55, x1: 0.55, h: 2.2 }, window: { z0: 0.5, z1: 1.9, sill: 0.9, head: 2.3 } };
  var ANCHORS = {
    door: [0, 0, 6, 0], worktable: [-0.9, 0, 2.6, 0], stool: [-0.9, 0, 3.45, 0], maskwall: [-3.48, 0, 0.5, 90],
    stage: [-1.8, 0, -4.2, 0], scrollwall: [0, 0, -5.95, 0], mapwall: [3.45, 0, -4.2, -90], shelves: [3.28, 0, -1.6, -90],
    counter: [2.0, 0, 4.4, 180], chest: [-2.6, 0, -1.6, 90]
  };
  var SURFACES = { worktable: ['worktable', 0.78], counter: ['counter', 0.95], shelf0: ['shelves', 0.40], shelf1: ['shelves', 0.85], shelf2: ['shelves', 1.30], shelf3: ['shelves', 1.75], stage: ['stage', 0.32], chest: ['chest', 0.5] };
  // camera clearance volumes (furniture envelopes incl. props on top), [name, min, max]
  var OBSTACLES = [
    ['worktable', [-1.85, 0, 2.1], [0.05, 1.18, 3.1]], ['stool', [-1.1, 0, 3.25], [-0.7, 0.47, 3.65]], ['painter', [-1.55, 0, 2.95], [-0.75, 1.5, 3.75]],
    ['lamp', [-1.08, 2.0, 2.42], [-0.72, 3.4, 2.78]], ['counter', [1.05, 0, 4.05], [2.95, 1.35, 4.75]],
    ['stage', [-3.05, 0, -4.85], [-0.55, 0.36, -3.55]], ['stage-posts', [-3.0, 0, -4.8], [-0.6, 2.62, -4.6]], ['stage-step', [-1.5, 0, -3.6], [-0.9, 0.16, -3.25]],
    ['chest', [-3.1, 0, -2.1], [-2.1, 0.62, -1.1]], ['shelves', [3.06, 0, -2.85], [3.5, 2.05, -0.35]],
    ['stool-2', [-0.65, 0, -3.45], [-0.25, 0.36, -3.05]], ['door-jamb-l', [-0.72, 0, 5.9], [-0.55, 2.4, 6.3]], ['door-jamb-r', [0.55, 0, 5.9], [0.72, 2.4, 6.3]],
    ['gate-post-l', [-1.21, 0, 11.68], [-0.89, 1.5, 12.02]], ['gate-post-r', [0.89, 0, 11.68], [1.21, 1.5, 12.02]],
    ['rack-post-l', [-2.75, 0, 7.95], [-2.65, 2.2, 8.05]], ['rack-post-r', [-0.95, 0, 7.95], [-0.85, 2.2, 8.05]], ['rack-cloth', [-2.6, 1.05, 7.95], [-1.05, 2.05, 8.05]],
    ['shrine-out', [2.6, 0.7, 6.2], [3.2, 1.4, 6.5]],
    ['front-wall-l', [-3.5, 0, 5.88], [-0.62, 3.4, 6.12]], ['front-wall-r', [0.62, 0, 5.88], [3.5, 3.4, 6.12]], ['door-head', [-0.62, 2.2, 5.88], [0.62, 3.4, 6.12]]
  ];

  // ------------------------------------------------------------------ math
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function smoother(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function v3lerp(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function scl(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function len(a) { return Math.sqrt(dot(a, a)); }
  function norm(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function m4() { var m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; }
  function mulInto(o, a, b) { // o = a*b (column-major); o may alias neither a nor b
    var a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8], a9 = a[9], a10 = a[10], a11 = a[11], a12 = a[12], a13 = a[13], a14 = a[14], a15 = a[15];
    for (var c = 0; c < 4; c++) {
      var b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      o[c * 4] = a0 * b0 + a4 * b1 + a8 * b2 + a12 * b3; o[c * 4 + 1] = a1 * b0 + a5 * b1 + a9 * b2 + a13 * b3;
      o[c * 4 + 2] = a2 * b0 + a6 * b1 + a10 * b2 + a14 * b3; o[c * 4 + 3] = a3 * b0 + a7 * b1 + a11 * b2 + a15 * b3;
    }
    return o;
  }
  function mul(a, b) { return mulInto(new Float32Array(16), a, b); }
  function rot3(r) { // R = Ry·Rx·Rz, row-major 3x3
    var x = (r[0] || 0) * D2R, y = (r[1] || 0) * D2R, z = (r[2] || 0) * D2R;
    var cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
    var a = [cy, sy * sx, sy * cx, 0, cx, -sx, -sy, cy * sx, cy * cx];
    var Rz = [cz, -sz, 0, sz, cz, 0, 0, 0, 1], o = [];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * Rz[j] + a[i * 3 + 1] * Rz[3 + j] + a[i * 3 + 2] * Rz[6 + j];
    return o;
  }
  function composeInto(m, p, r, s) {
    var x = (r ? r[0] || 0 : 0) * D2R, y = (r ? r[1] || 0 : 0) * D2R, z = (r ? r[2] || 0 : 0) * D2R;
    var cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), ex, ey, ez;
    if (typeof s === 'number') ex = ey = ez = s; else { ex = s ? s[0] : 1; ey = s ? s[1] : 1; ez = s ? s[2] : 1; }
    // rows of Ry*Rx: [cy, sy*sx, sy*cx], [0, cx, -sx], [-sy, cy*sx, cy*cx]; times Rz
    var r00 = cy * cz + sy * sx * sz, r01 = -cy * sz + sy * sx * cz, r02 = sy * cx;
    var r10 = cx * sz, r11 = cx * cz, r12 = -sx;
    var r20 = -sy * cz + cy * sx * sz, r21 = sy * sz + cy * sx * cz, r22 = cy * cx;
    m[0] = r00 * ex; m[1] = r10 * ex; m[2] = r20 * ex; m[3] = 0;
    m[4] = r01 * ey; m[5] = r11 * ey; m[6] = r21 * ey; m[7] = 0;
    m[8] = r02 * ez; m[9] = r12 * ez; m[10] = r22 * ez; m[11] = 0;
    m[12] = p ? p[0] : 0; m[13] = p ? p[1] : 0; m[14] = p ? p[2] : 0; m[15] = 1;
    return m;
  }
  function compose(p, r, s) { return composeInto(new Float32Array(16), p, r, s); }
  function xform(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }
  function normalMatInto(o, m) { // inverse-transpose of upper 3x3 -> column-major mat3
    var a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
    var A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C || 1e-9;
    o[0] = A / det; o[1] = -(b * i - c * h) / det; o[2] = (b * f - c * e) / det;
    o[3] = B / det; o[4] = (a * i - c * g) / det; o[5] = -(a * f - c * d) / det;
    o[6] = C / det; o[7] = -(a * h - b * g) / det; o[8] = (a * e - b * d) / det;
    return o;
  }
  function normalMat(m) { return normalMatInto(new Float32Array(9), m); }
  function invert4(o, m) {
    var a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3], a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7], a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11], a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
    var b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    var b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    var det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!det) return null; det = 1 / det;
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return o;
  }
  function perspectiveInto(m, fovy, asp, n, f) {
    var t = 1 / Math.tan(fovy / 2); for (var i = 0; i < 16; i++) m[i] = 0;
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m;
  }
  function ortho(l, r, b, t, n, f) {
    var m = m4(); m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n);
    m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); return m;
  }
  function lookAtInto(m, e, t, up) {
    var zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], zl = Math.sqrt(zx * zx + zy * zy + zz * zz) || 1; zx /= zl; zy /= zl; zz /= zl;
    var ux = up ? up[0] : 0, uy = up ? up[1] : 1, uz = up ? up[2] : 0;
    var xx = uy * zz - uz * zy, xy = uz * zx - ux * zz, xz = ux * zy - uy * zx, xl = Math.sqrt(xx * xx + xy * xy + xz * xz) || 1; xx /= xl; xy /= xl; xz /= xl;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    m[0] = xx; m[4] = xy; m[8] = xz; m[1] = yx; m[5] = yy; m[9] = yz; m[2] = zx; m[6] = zy; m[10] = zz; m[3] = m[7] = m[11] = 0;
    m[12] = -(xx * e[0] + xy * e[1] + xz * e[2]); m[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); m[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); m[15] = 1;
    return m;
  }
  function lookAt(e, t, up) { return lookAtInto(new Float32Array(16), e, t, up); }
  function hex(c) {
    if (Array.isArray(c)) return c.slice(0, 3);
    c = String(c || '#ffffff').replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&');
    var n = parseInt(c, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function lin(c) { return hex(c).map(function (v) { return Math.pow(v, 2.2); }); }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // quaternions [x,y,z,w]
  function qMul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
  function qLook(dir) { // no-roll orientation whose -Z axis points along dir
    var d = norm(dir), yaw = Math.atan2(d[0], -d[2]), pitch = Math.asin(clamp(d[1], -1, 1));
    return qMul([0, Math.sin(-yaw / 2), 0, Math.cos(-yaw / 2)], [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)]);
  }
  function qSlerp(a, b, t) {
    var c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1;
    if (c < 0) { c = -c; s = -1; }
    var k0, k1;
    if (c > 0.9995) { k0 = 1 - t; k1 = t * s; }
    else { var th = Math.acos(c), sn = Math.sin(th); k0 = Math.sin((1 - t) * th) / sn; k1 = Math.sin(t * th) / sn * s; }
    var q = [a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1, a[3] * k0 + b[3] * k1], l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
  }
  function qFwd(q) { // rotate (0,0,-1)
    var x = q[0], y = q[1], z = q[2], w = q[3];
    return [-(2 * (x * z + w * y)), -(2 * (y * z - w * x)), -(1 - 2 * (x * x + y * y))];
  }
  function qAngle(a, b) { var c = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]); return 2 * Math.acos(clamp(c, -1, 1)); }

  // ------------------------------------------------------------------ geometry
  // Every parametric constructor also builds exact lower-resolution LODs (geom.lods = [L1, L2],
  // null entries mean "same as the level above"). Geom ops apply to the LODs as well.
  function Geom(p, n, uv, idx) { this.p = p; this.n = n || []; this.uv = uv || []; this.idx = idx; this.ver = 0; this.lods = null; }
  function eachLod(g, f) { if (g.lods) for (var i = 0; i < g.lods.length; i++) if (g.lods[i]) f(g.lods[i]); }
  function rawTranslate(g, x, y, z) { var p = g.p; for (var i = 0; i < p.length; i += 3) { p[i] += x; p[i + 1] += y || 0; p[i + 2] += z || 0; } g.ver++; }
  function rawRotate(g, R) {
    function ap(a) { for (var i = 0; i < a.length; i += 3) { var x = a[i], y = a[i + 1], z = a[i + 2]; a[i] = R[0] * x + R[1] * y + R[2] * z; a[i + 1] = R[3] * x + R[4] * y + R[5] * z; a[i + 2] = R[6] * x + R[7] * y + R[8] * z; } }
    ap(g.p); ap(g.n); g.ver++;
  }
  function rawScale(g, x, y, z) {
    var p = g.p, n = g.n;
    for (var i = 0; i < p.length; i += 3) {
      p[i] *= x; p[i + 1] *= y; p[i + 2] *= z;
      if (n.length) { var nx = n[i] / x, ny = n[i + 1] / y, nz = n[i + 2] / z, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; n[i] = nx / l; n[i + 1] = ny / l; n[i + 2] = nz / l; }
    }
    g.ver++;
  }
  function rawNormals(g, smoothN) {
    var p = g.p, idx = g.idx, i;
    if (smoothN === false) {
      var P = [], U = [], I = [];
      for (i = 0; i < idx.length; i++) { var v = idx[i]; P.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); U.push(g.uv[v * 2] || 0, g.uv[v * 2 + 1] || 0); I.push(i); }
      g.p = P; g.uv = U; g.idx = I; p = P; idx = I;
    }
    var n = new Array(p.length).fill(0);
    for (i = 0; i < idx.length; i += 3) {
      var a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      var e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2], e2x = p[c] - p[a], e2y = p[c + 1] - p[a + 1], e2z = p[c + 2] - p[a + 2];
      var fx = e1y * e2z - e1z * e2y, fy = e1z * e2x - e1x * e2z, fz = e1x * e2y - e1y * e2x;
      n[a] += fx; n[a + 1] += fy; n[a + 2] += fz; n[b] += fx; n[b + 1] += fy; n[b + 2] += fz; n[c] += fx; n[c + 1] += fy; n[c + 2] += fz;
    }
    for (i = 0; i < n.length; i += 3) { var l = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
    g.n = n; g.ver++;
  }
  function rawDeform(g, fn) {
    var q = [0, 0, 0], uv = [0, 0];
    for (var i = 0, k = 0; i < g.p.length; i += 3, k += 2) {
      q[0] = g.p[i]; q[1] = g.p[i + 1]; q[2] = g.p[i + 2]; uv[0] = g.uv[k] || 0; uv[1] = g.uv[k + 1] || 0;
      fn(q, uv);
      g.p[i] = q[0]; g.p[i + 1] = q[1]; g.p[i + 2] = q[2];
    }
    rawNormals(g, true);
  }
  Geom.prototype.vcount = function () { return this.p.length / 3; };
  Geom.prototype.translate = function (x, y, z) { rawTranslate(this, x, y, z); eachLod(this, function (l) { rawTranslate(l, x, y, z); }); return this; };
  Geom.prototype.rotate = function (rx, ry, rz) { var R = rot3([rx, ry, rz]); rawRotate(this, R); eachLod(this, function (l) { rawRotate(l, R); }); return this; };
  Geom.prototype.scale = function (x, y, z) { if (y == null) y = x; if (z == null) z = x; rawScale(this, x, y, z); eachLod(this, function (l) { rawScale(l, x, y, z); }); return this; };
  Geom.prototype.deform = function (fn) { rawDeform(this, fn); eachLod(this, function (l) { rawDeform(l, fn); }); return this; };
  Geom.prototype.normals = function (smoothN) { rawNormals(this, smoothN); eachLod(this, function (l) { rawNormals(l, smoothN); }); return this; };
  Geom.prototype.clone = function () {
    var g = new Geom(this.p.slice(), this.n.slice(), this.uv.slice(), this.idx.slice()); g.fn = this.fn; g.base = this.base && this.base.slice(); g.dims = this.dims; g.dynamic = this.dynamic;
    if (this.lods) g.lods = this.lods.map(function (l) { return l ? new Geom(l.p.slice(), l.n.slice(), l.uv.slice(), l.idx.slice()) : null; });
    return g;
  };
  Geom.prototype.bounds = function () {
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], p = this.p;
    for (var i = 0; i < p.length; i += 3) for (var k = 0; k < 3; k++) { var v = p[i + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
    var c = scl(add(mn, mx), 0.5); return { c: c, r: len(sub(mx, c)), mn: mn, mx: mx };
  };
  Geom.prototype.lod = function (level) { if (!level || !this.lods) return this; if (level === 1) return this.lods[0] || this; return this.lods[1] || this.lods[0] || this; };
  function tris(g) { return g.idx.length / 3; }
  function attachLods(g, l1, l2) {
    var t0 = tris(g);
    if (l1 && tris(l1) > t0 * 0.8) l1 = null;
    var ref = l1 ? tris(l1) : t0;
    if (l2 && tris(l2) > ref * 0.8) l2 = null;
    if (l1 || l2) g.lods = [l1, l2];
    return g;
  }
  function mergeRaw(list) {
    var nv = 0, ni = 0, i, j, k;
    for (i = 0; i < list.length; i++) { nv += list[i].p.length / 3; ni += list[i].idx.length; }
    var P = new Array(nv * 3), N = new Array(nv * 3), U = new Array(nv * 2), I = new Array(ni), vo = 0, io = 0;
    for (i = 0; i < list.length; i++) {
      var g = list[i], gv = g.p.length / 3, hasN = g.n.length === g.p.length;
      for (j = 0; j < gv * 3; j++) { P[vo * 3 + j] = g.p[j]; N[vo * 3 + j] = hasN ? g.n[j] : 0; }
      for (j = 0; j < gv * 2; j++) U[vo * 2 + j] = g.uv[j] || 0;
      for (k = 0; k < g.idx.length; k++) I[io + k] = g.idx[k] + vo;
      vo += gv; io += g.idx.length;
    }
    return new Geom(P, N, U, I);
  }
  function merge(list) {
    var g = mergeRaw(list), h1 = false, h2 = false;
    list.forEach(function (m) { if (m.lods) { if (m.lods[0]) h1 = true; if (m.lods[1] || m.lods[0]) h2 = true; } });
    if (h1 || h2) g.lods = [h1 ? mergeRaw(list.map(function (m) { return m.lod(1); })) : null, h2 ? mergeRaw(list.map(function (m) { return m.lod(2); })) : null];
    return g;
  }

  // Bevelled box (chamfered edges + corner facets), base-origin. LOD2 is the sharp box.
  function box(w, h, d, o) {
    o = o || {};
    var b = o.bevel == null ? Math.min(0.008, 0.15 * Math.min(w, h, d)) : Math.min(o.bevel, 0.45 * Math.min(w, h, d));
    if (!(b > 1e-5)) return boxSharp(w, h, d, o);
    var hx = w / 2, hy = h / 2, hz = d / 2, P = [], N = [], U = [], I = [], world = o.uv === 'world';
    function A(sx, sy, sz, ax) { return [sx * (ax === 0 ? hx : hx - b), sy * (ax === 1 ? hy : hy - b), sz * (ax === 2 ? hz : hz - b)]; }
    function poly(pts) {
      var c = [0, 0, 0]; pts.forEach(function (p) { c = add(c, p); }); c = scl(c, 1 / pts.length);
      var n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
      if (dot(n, c) < 0) { pts = pts.slice().reverse(); n = scl(n, -1); }
      var ax = Math.abs(n[0]) > Math.abs(n[1]) ? (Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2) : (Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2);
      var ua = ax === 0 ? 2 : 0, va = ax === 1 ? 2 : 1, size = [w, h, d], base = P.length / 3;
      pts.forEach(function (p) {
        P.push(p[0], p[1] + hy, p[2]); N.push(n[0], n[1], n[2]);
        var uu = p[ua] / size[ua] + 0.5, vv = p[va] / size[va] + 0.5;
        if (ax === 0 && n[0] > 0) uu = 1 - uu; if (ax === 2 && n[2] < 0) uu = 1 - uu; if (ax === 1 && n[1] > 0) vv = 1 - vv;
        U.push(world ? uu * size[ua] : uu, world ? vv * size[va] : vv);
      });
      for (var k = 1; k < pts.length - 1; k++) I.push(base, base + k, base + k + 1);
    }
    var s = [-1, 1];
    s.forEach(function (sx) { poly([A(sx, -1, -1, 0), A(sx, 1, -1, 0), A(sx, 1, 1, 0), A(sx, -1, 1, 0)]); });
    s.forEach(function (sy) { poly([A(-1, sy, -1, 1), A(1, sy, -1, 1), A(1, sy, 1, 1), A(-1, sy, 1, 1)]); });
    s.forEach(function (sz) { poly([A(-1, -1, sz, 2), A(1, -1, sz, 2), A(1, 1, sz, 2), A(-1, 1, sz, 2)]); });
    s.forEach(function (sx) { s.forEach(function (sy) { poly([A(sx, sy, -1, 0), A(sx, sy, -1, 1), A(sx, sy, 1, 1), A(sx, sy, 1, 0)]); }); });
    s.forEach(function (sx) { s.forEach(function (sz) { poly([A(sx, -1, sz, 0), A(sx, -1, sz, 2), A(sx, 1, sz, 2), A(sx, 1, sz, 0)]); }); });
    s.forEach(function (sy) { s.forEach(function (sz) { poly([A(-1, sy, sz, 1), A(-1, sy, sz, 2), A(1, sy, sz, 2), A(1, sy, sz, 1)]); }); });
    s.forEach(function (sx) { s.forEach(function (sy) { s.forEach(function (sz) { poly([A(sx, sy, sz, 0), A(sx, sy, sz, 1), A(sx, sy, sz, 2)]); }); }); });
    var g = new Geom(P, N, U, I);
    g.lods = [null, boxSharp(w, h, d, o)];
    return g;
  }
  function boxSharp(w, h, d, o) {
    o = o || {}; var x = w / 2, z = d / 2, world = o.uv === 'world', P = [], N = [], U = [], I = [];
    var faces = [
      [[1, 0, 0], [0, 0, -1], [0, 1, 0], d, h], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], d, h],
      [[0, 1, 0], [1, 0, 0], [0, 0, -1], w, d], [[0, -1, 0], [1, 0, 0], [0, 0, 1], w, d],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0], w, h], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], w, h]];
    var half = [x, h / 2, z], c = [0, h / 2, 0];
    faces.forEach(function (f) {
      var n = f[0], u = f[1], v = f[2], b = P.length / 3;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (cc) {
        var p = [0, 0, 0];
        for (var k = 0; k < 3; k++) p[k] = c[k] + (n[k] + u[k] * cc[0] + v[k] * cc[1]) * half[k];
        P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]);
        var uu = (cc[0] + 1) / 2, vv = (cc[1] + 1) / 2;
        U.push(world ? uu * f[3] : uu, world ? vv * f[4] : vv);
      });
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    return new Geom(P, N, U, I);
  }
  function latheRaw(prof, seg, o) {
    var phi0 = (o.phi0 || 0) * D2R, phi = (o.phi == null ? 360 : o.phi) * D2R, full = Math.abs(phi - 2 * Math.PI) < 1e-6;
    var m = prof.length, P = [], N = [], U = [], I = [], segN = [], L = [0], i, j;
    for (i = 0; i < m - 1; i++) {
      var dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.sqrt(dr * dr + dy * dy);
      segN.push(l < 1e-7 ? [0, 0] : [dy / l, -dr / l]); L.push(L[i] + l);
    }
    var total = L[m - 1] || 1;
    for (j = 0; j < m; j++) {
      var a = j > 0 ? segN[j - 1] : [0, 0], b = j < m - 1 ? segN[j] : [0, 0];
      if (j > 0 && j < m - 1 && segN[j - 1][0] === 0 && segN[j - 1][1] === 0) a = [0, 0];
      var nr = a[0] + b[0], ny = a[1] + b[1], nl = Math.sqrt(nr * nr + ny * ny) || 1; nr /= nl; ny /= nl;
      for (i = 0; i <= seg; i++) {
        var t = phi0 + phi * i / seg, c = Math.cos(t), s = Math.sin(t);
        P.push(prof[j][0] * s, prof[j][1], prof[j][0] * c); N.push(nr * s, ny, nr * c); U.push(i / seg, L[j] / total);
      }
    }
    for (j = 0; j < m - 1; j++) for (i = 0; i < seg; i++) { var A = j * (seg + 1) + i, B = A + seg + 1; I.push(A, A + 1, B + 1, A, B + 1, B); }
    var g = new Geom(P, N, U, I);
    if (o.caps !== false && full) {
      var caps = [];
      if (prof[0][0] > 1e-6) caps.push(disk(prof[0][0], seg, prof[0][1], -1));
      if (prof[m - 1][0] > 1e-6) caps.push(disk(prof[m - 1][0], seg, prof[m - 1][1], 1));
      if (caps.length) g = mergeRaw([g].concat(caps));
    }
    return g;
  }
  function lathe(prof, seg, o) {
    o = o || {}; seg = seg || 32;
    var g = latheRaw(prof, seg, o), s1 = Math.max(8, Math.round(seg / 2)), s2 = Math.max(6, Math.round(seg / 4));
    return attachLods(g, s1 < seg ? latheRaw(prof, s1, o) : null, s2 < s1 ? latheRaw(prof, s2, o) : null);
  }
  function disk(r, seg, y, dir) {
    var P = [0, y, 0], N = [0, dir, 0], U = [0.5, 0.5], I = [];
    for (var i = 0; i <= seg; i++) { var t = 2 * Math.PI * i / seg; P.push(r * Math.sin(t), y, r * Math.cos(t)); N.push(0, dir, 0); U.push(0.5 + 0.5 * Math.sin(t), 0.5 + 0.5 * Math.cos(t)); }
    for (i = 1; i <= seg; i++) dir > 0 ? I.push(0, i, i + 1) : I.push(0, i + 1, i);
    return new Geom(P, N, U, I);
  }
  function cyl(rt, rb, h, seg, o) { o = o || {}; return lathe([[rb, 0], [rt, h]], seg || 24, { caps: o.open ? false : o.caps !== false }); }
  function ellipsoidRaw(rx, ry, rz, seg, o) {
    var y0 = o.y0 == null ? -1 : o.y0, y1 = o.y1 == null ? 1 : o.y1, rings = Math.max(4, Math.round(seg / 2)), P = [], N = [], U = [], I = [], i, j;
    var th0 = Math.acos(clamp(y1, -1, 1)), th1 = Math.acos(clamp(y0, -1, 1));
    for (j = 0; j <= rings; j++) {
      var th = lerp(th0, th1, j / rings), st = Math.sin(th), ct = Math.cos(th);
      for (i = 0; i <= seg; i++) {
        var ph = 2 * Math.PI * i / seg, x = st * Math.sin(ph), z = st * Math.cos(ph);
        P.push(rx * x, ry * ct, rz * z); var n = norm([x / rx, ct / ry, z / rz]); N.push(n[0], n[1], n[2]); U.push(i / seg, 1 - j / rings);
      }
    }
    for (j = 0; j < rings; j++) for (i = 0; i < seg; i++) { var A = j * (seg + 1) + i, B = A + seg + 1; I.push(A, B, B + 1, A, B + 1, A + 1); }
    return new Geom(P, N, U, I);
  }
  function ellipsoid(rx, ry, rz, seg, o) {
    o = o || {}; seg = seg || 24;
    var s1 = Math.max(8, Math.round(seg / 2)), s2 = Math.max(6, Math.round(seg / 4));
    return attachLods(ellipsoidRaw(rx, ry, rz, seg, o), s1 < seg ? ellipsoidRaw(rx, ry, rz, s1, o) : null, s2 < s1 ? ellipsoidRaw(rx, ry, rz, s2, o) : null);
  }
  function catmull(pts, sub) {
    if (pts.length < 3) return pts.slice();
    var out = [], n = pts.length;
    for (var i = 0; i < n - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      for (var s = 0; s < sub; s++) {
        var t = s / sub, t2 = t * t, t3 = t2 * t, q = [];
        for (var k = 0; k < 3; k++) q[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
        out.push(q);
      }
    }
    out.push(pts[n - 1].slice()); return out;
  }
  function tubeRaw(pts, radius, seg, o, nsub) {
    var path = o.smooth === false ? pts : catmull(pts, nsub), m = path.length, P = [], N = [], U = [], I = [], i, j;
    var rf = typeof radius === 'function' ? radius : function () { return radius; };
    var T = path.map(function (p, i) { return norm(sub3(path[Math.min(m - 1, i + 1)], path[Math.max(0, i - 1)])); });
    var up = Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], Nn = norm(cross(cross(T[0], up), T[0])), frames = [];
    for (i = 0; i < m; i++) {
      if (i > 0) Nn = norm(sub(Nn, scl(T[i], dot(Nn, T[i]))));
      frames.push([Nn, cross(T[i], Nn)]);
    }
    for (i = 0; i < m; i++) {
      var r = rf(i / (m - 1)), F = frames[i];
      for (j = 0; j <= seg; j++) {
        var a = 2 * Math.PI * j / seg, ca = Math.cos(a), sa = Math.sin(a), dx = F[0][0] * ca + F[1][0] * sa, dy = F[0][1] * ca + F[1][1] * sa, dz = F[0][2] * ca + F[1][2] * sa;
        P.push(path[i][0] + dx * r, path[i][1] + dy * r, path[i][2] + dz * r); N.push(dx, dy, dz); U.push(j / seg, i / (m - 1));
      }
    }
    for (i = 0; i < m - 1; i++) for (j = 0; j < seg; j++) { var A = i * (seg + 1) + j, B = A + seg + 1; I.push(A, B, B + 1, A, B + 1, A + 1); }
    var g = new Geom(P, N, U, I), parts = [g];
    if (o.caps !== false && !o.closed) {
      [[0, -1], [m - 1, 1]].forEach(function (e) {
        var c = path[e[0]], t = scl(T[e[0]], e[1]), F = frames[e[0]], r = rf(e[0] / (m - 1));
        if (r <= 1e-6) return;
        var CP = [c[0], c[1], c[2]], CN = [t[0], t[1], t[2]], CU = [0.5, 0.5], CI = [];
        for (j = 0; j <= seg; j++) { var a = 2 * Math.PI * j / seg, d = add(scl(F[0], Math.cos(a)), scl(F[1], Math.sin(a))); CP.push(c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r); CN.push(t[0], t[1], t[2]); CU.push(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)); }
        for (j = 1; j <= seg; j++) e[1] > 0 ? CI.push(0, j, j + 1) : CI.push(0, j + 1, j);
        parts.push(new Geom(CP, CN, CU, CI));
      });
    }
    return parts.length > 1 ? mergeRaw(parts) : g;
  }
  function sub3(a, b) { var d = sub(a, b); return d[0] || d[1] || d[2] ? d : [0, 0, 1]; }
  function tube(pts, radius, seg, o) {
    o = o || {}; seg = seg || 10;
    var g = tubeRaw(pts, radius, seg, o, 8), sm = o.smooth !== false && pts.length > 2;
    var s1 = Math.max(5, Math.round(seg * 0.6)), s2 = Math.max(4, Math.round(seg * 0.4));
    return attachLods(g, (s1 < seg || sm) ? tubeRaw(pts, radius, Math.min(seg, s1), o, 4) : null, (s2 < s1 || sm) ? tubeRaw(pts, radius, Math.min(seg, s2), o, 2) : null);
  }
  function earclip(poly) {
    var n = poly.length, idx = [], area = 0, i;
    for (i = 0; i < n; i++) { var a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    var V = []; for (i = 0; i < n; i++) V.push(area > 0 ? i : n - 1 - i);
    function inside(p, a, b, c) {
      function s(p1, p2, p3) { return (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]); }
      var d1 = s(p, a, b), d2 = s(p, b, c), d3 = s(p, c, a);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    }
    var guard = 0;
    while (V.length > 3 && guard++ < 10000) {
      var cut = false;
      for (i = 0; i < V.length; i++) {
        var i0 = V[(i + V.length - 1) % V.length], i1 = V[i], i2 = V[(i + 1) % V.length], A = poly[i0], B = poly[i1], C = poly[i2];
        if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) <= 0) continue;
        var ok = true;
        for (var k = 0; k < V.length; k++) { var q = V[k]; if (q !== i0 && q !== i1 && q !== i2 && inside(poly[q], A, B, C)) { ok = false; break; } }
        if (!ok) continue;
        idx.push(i0, i1, i2); V.splice(i, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (V.length === 3) idx.push(V[0], V[1], V[2]);
    return { idx: idx, ccw: area > 0 };
  }
  function extrude(poly, depth, o) {
    o = o || {};
    var t = earclip(poly), n = poly.length, mn = [1e9, 1e9], mx = [-1e9, -1e9];
    poly.forEach(function (p) { mn[0] = Math.min(mn[0], p[0]); mn[1] = Math.min(mn[1], p[1]); mx[0] = Math.max(mx[0], p[0]); mx[1] = Math.max(mx[1], p[1]); });
    var P = [], N = [], U = [], I = [], i;
    function cap(z, dir) {
      var b = P.length / 3;
      poly.forEach(function (p) { P.push(p[0], p[1], z); N.push(0, 0, dir); U.push((p[0] - mn[0]) / (mx[0] - mn[0] || 1), (p[1] - mn[1]) / (mx[1] - mn[1] || 1)); });
      for (var k = 0; k < t.idx.length; k += 3) dir > 0 ? I.push(b + t.idx[k], b + t.idx[k + 1], b + t.idx[k + 2]) : I.push(b + t.idx[k], b + t.idx[k + 2], b + t.idx[k + 1]);
    }
    if (o.front !== false) cap(depth, 1);
    if (o.back !== false) cap(0, -1);
    var per = 0; for (i = 0; i < n; i++) per += Math.hypot(poly[(i + 1) % n][0] - poly[i][0], poly[(i + 1) % n][1] - poly[i][1]);
    var acc = 0, inward = !!o.inward;
    for (i = 0; i < n; i++) {
      var a = poly[i], c = poly[(i + 1) % n], e = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(e[0], e[1]) || 1;
      var nn = t.ccw ? [e[1] / l, -e[0] / l] : [-e[1] / l, e[0] / l], b = P.length / 3, fl = t.ccw !== inward;
      if (inward) nn = [-nn[0], -nn[1]];
      P.push(a[0], a[1], 0, c[0], c[1], 0, c[0], c[1], depth, a[0], a[1], depth);
      for (var k = 0; k < 4; k++) N.push(nn[0], nn[1], 0);
      U.push(acc / per, 0, (acc + l) / per, 0, (acc + l) / per, 1, acc / per, 1); acc += l;
      fl ? I.push(b, b + 1, b + 2, b, b + 2, b + 3) : I.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    return new Geom(P, N, U, I);
  }
  function grid(rx, ry, f) { // f(u,v) -> [x,y,z]
    var P = [], U = [], I = [];
    for (var j = 0; j <= ry; j++) for (var i = 0; i <= rx; i++) { var u = i / rx, v = j / ry, q = f(u, v); P.push(q[0], q[1], q[2]); U.push(u, v); }
    for (j = 0; j < ry; j++) for (i = 0; i < rx; i++) { var a = j * (rx + 1) + i, b = a + rx + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
    return new Geom(P, [], U, I);
  }
  function reliefRaw(w, h, res, fn, th) {
    var front = grid(res, res, function (u, v) { return [(u - 0.5) * w, v * h, fn(u, v)]; }); rawNormals(front, true);
    var back = grid(1, 1, function (u, v) { return [(0.5 - u) * w, v * h, -th]; }); rawNormals(back, true);
    var P = [], U = [], I = [], edge = [], i;
    for (i = 0; i <= res; i++) edge.push([i / res, 0]);
    for (i = 1; i <= res; i++) edge.push([1, i / res]);
    for (i = res - 1; i >= 0; i--) edge.push([i / res, 1]);
    for (i = res - 1; i >= 1; i--) edge.push([0, i / res]);
    edge.push([0, 0]);
    for (i = 0; i < edge.length - 1; i++) {
      var a = edge[i], b = edge[i + 1], k = P.length / 3;
      P.push((a[0] - .5) * w, a[1] * h, fn(a[0], a[1]), (b[0] - .5) * w, b[1] * h, fn(b[0], b[1]), (b[0] - .5) * w, b[1] * h, -th, (a[0] - .5) * w, a[1] * h, -th);
      U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k, k + 3, k + 2, k, k + 2, k + 1);
    }
    var side = new Geom(P, [], U, I); rawNormals(side, false);
    return mergeRaw([front, back, side]);
  }
  function relief(w, h, res, fn, o) {
    o = o || {}; res = res || 48; var th = o.thickness == null ? 0.01 : o.thickness;
    var r1 = Math.max(8, Math.round(res / 2)), r2 = Math.max(6, Math.round(res / 4));
    return attachLods(reliefRaw(w, h, res, fn, th), r1 < res ? reliefRaw(w, h, r1, fn, th) : null, r2 < r1 ? reliefRaw(w, h, r2, fn, th) : null);
  }
  function sheetRaw(w, h, rx, ry, fn) {
    var g = grid(rx, ry, function (u, v) { return [(u - 0.5) * w, -v * h, 0]; });
    for (var i = 1; i < g.uv.length; i += 2) g.uv[i] = 1 - g.uv[i];
    g.base = g.p.slice(); g.dims = [rx, ry];
    if (fn) { g.fn = fn; g.dynamic = fn.length >= 3; g.update(0); } else rawNormals(g, true);
    return g;
  }
  function sheet(w, h, rx, ry, fn) {
    rx = rx || 16; ry = ry || 24;
    var g = sheetRaw(w, h, rx, ry, fn);
    if (g.dynamic) return g;
    var a1 = Math.max(4, Math.round(rx / 2)), b1 = Math.max(4, Math.round(ry / 2)), a2 = Math.max(3, Math.round(rx / 4)), b2 = Math.max(3, Math.round(ry / 4));
    return attachLods(g, sheetRaw(w, h, a1, b1, fn), sheetRaw(w, h, a2, b2, fn));
  }
  Geom.prototype.update = function (t) {
    if (!this.fn || !this.base) return this;
    var rx = this.dims[0], ry = this.dims[1], k = 0;
    for (var j = 0; j <= ry; j++) for (var i = 0; i <= rx; i++, k += 3) {
      var d = this.fn(i / rx, j / ry, t || 0) || [0, 0, 0];
      this.p[k] = this.base[k] + d[0]; this.p[k + 1] = this.base[k + 1] + d[1]; this.p[k + 2] = this.base[k + 2] + d[2];
    }
    rawNormals(this, true); return this;
  };
  // A.mesh LOD: find runs of regular grid patches (consecutive (nu+1)x(nv+1) vertex blocks whose quads all
  // use the same two-triangle pattern, any winding or diagonal) and subsample them; other triangles are kept.
  var QOFF = [0, 1, 2, 3];
  function quadAt(idx, p) {
    var v = [idx[p], idx[p + 1], idx[p + 2], idx[p + 3], idx[p + 4], idx[p + 5]], u = v.slice().sort(function (a, b) { return a - b; }), w = [];
    for (var i = 0; i < 6; i++) if (!w.length || w[w.length - 1] !== u[i]) w.push(u[i]);
    if (w.length !== 4 || w[1] !== w[0] + 1 || w[3] !== w[2] + 1 || w[2] - w[0] < 2) return null;
    var s = w[2] - w[0], tpl = v.map(function (x) { var d = x - w[0]; return d === 0 ? 0 : d === 1 ? 1 : d === s ? 2 : 3; });
    return { v0: w[0], s: s, tpl: tpl };
  }
  function matchQuad(idx, p, a, s, tpl) { for (var k = 0; k < 6; k++) { var t = tpl[k]; if (idx[p + k] !== a + (t === 0 ? 0 : t === 1 ? 1 : t === 2 ? s : s + 1)) return false; } return true; }
  function scanPatches(idx) {
    var patches = [], left = [], pos = 0, n = idx.length;
    while (pos + 6 <= n) {
      var q = quadAt(idx, pos);
      if (!q) { left.push(pos); pos += 3; continue; }
      var s = q.s, nu = s - 1, rows = 0, p = pos, full = true;
      while (full) { for (var i = 0; i < nu; i++) { if (p + 6 > n || !matchQuad(idx, p, q.v0 + rows * s + i, s, q.tpl)) { full = false; break; } p += 6; } if (full) rows++; }
      if (rows >= 2 && nu * rows >= 4) { patches.push({ start: pos, base: q.v0, s: s, nu: nu, nv: rows, tpl: q.tpl }); pos += rows * nu * 6; }
      else { left.push(pos, pos + 3); pos += 6; }
    }
    while (pos + 3 <= n) { left.push(pos); pos += 3; }
    return { patches: patches, left: left };
  }
  function patchLod(g, scan, step) {
    var P = [], N = [], U = [], I = [], hasN = g.n.length === g.p.length, remap = new Map();
    function vert(v) { P.push(g.p[v * 3], g.p[v * 3 + 1], g.p[v * 3 + 2]); N.push(hasN ? g.n[v * 3] : 0, hasN ? g.n[v * 3 + 1] : 0, hasN ? g.n[v * 3 + 2] : 1); U.push(g.uv[v * 2] || 0, g.uv[v * 2 + 1] || 0); return P.length / 3 - 1; }
    function picks(n) { var a = []; for (var i = 0; i < n; i += step) a.push(i); if (a[a.length - 1] !== n) a.push(n); return a; }
    scan.patches.forEach(function (pt) {
      var cu = picks(pt.nu), cv = picks(pt.nv), S = cu.length, b = P.length / 3;
      for (var j = 0; j < cv.length; j++) for (var i = 0; i < S; i++) vert(pt.base + cv[j] * pt.s + cu[i]);
      for (j = 0; j < cv.length - 1; j++) for (i = 0; i < S - 1; i++) { var a = b + j * S + i; for (var k = 0; k < 6; k++) { var t = pt.tpl[k]; I.push(a + (t === 0 ? 0 : t === 1 ? 1 : t === 2 ? S : S + 1)); } }
    });
    scan.left.forEach(function (p) { for (var k = 0; k < 3; k++) { var v = g.idx[p + k], nv = remap.get(v); if (nv == null) { nv = vert(v); remap.set(v, nv); } I.push(nv); } });
    return new Geom(P, N, U, I);
  }
  function mesh(o) {
    var g = new Geom(Array.from(o.positions), o.normals ? Array.from(o.normals) : [], o.uvs ? Array.from(o.uvs) : [], Array.from(o.indices));
    if (!o.normals) rawNormals(g, true);
    if (g.idx.length >= 72) {
      var scan = scanPatches(g.idx), cover = 0;
      scan.patches.forEach(function (pt) { cover += pt.nu * pt.nv * 6; });
      if (cover > g.idx.length * 0.4) attachLods(g, patchLod(g, scan, 2), patchLod(g, scan, 4));
    }
    return g;
  }
  void QOFF;
  // Planar polygon fill in XY (z=0), facing +z.
  function planeFill(poly) {
    var t = earclip(poly), P = [], N = [], U = [], mn = [1e9, 1e9], mx = [-1e9, -1e9];
    poly.forEach(function (p) { mn[0] = Math.min(mn[0], p[0]); mn[1] = Math.min(mn[1], p[1]); mx[0] = Math.max(mx[0], p[0]); mx[1] = Math.max(mx[1], p[1]); });
    poly.forEach(function (p) { P.push(p[0], p[1], 0); N.push(0, 0, 1); U.push((p[0] - mn[0]) / (mx[0] - mn[0] || 1), (p[1] - mn[1]) / (mx[1] - mn[1] || 1)); });
    var I = [];
    for (var k = 0; k < t.idx.length; k += 3) I.push(t.idx[k], t.idx[k + 1], t.idx[k + 2]); // earclip emits CCW (+z) triangles
    return new Geom(P, N, U, I);
  }

  // ------------------------------------------------------------------ painting
  var matSeed = 1;
  function paintKit(ctx, w, h, seed) {
    var R = rng(seed);
    function X(u) { return u * w; } function Y(v) { return (1 - v) * h; }
    function css(c) { var q = hex(c); return 'rgb(' + Math.round(q[0] * 255) + ',' + Math.round(q[1] * 255) + ',' + Math.round(q[2] * 255) + ')'; }
    var P = {
      wash: function (color, vary) {
        vary = vary == null ? 0.06 : vary; ctx.fillStyle = css(color); ctx.fillRect(0, 0, w, h);
        var q = hex(color), bands = 14;
        for (var i = 0; i < bands; i++) {
          var dv = (R() - 0.5) * 2 * vary, y = R() * h, bh = h * (0.04 + R() * 0.12);
          ctx.fillStyle = 'rgba(' + Math.round(clamp(q[0] + dv, 0, 1) * 255) + ',' + Math.round(clamp(q[1] + dv, 0, 1) * 255) + ',' + Math.round(clamp(q[2] + dv * 0.8, 0, 1) * 255) + ',0.5)';
          ctx.beginPath(); ctx.moveTo(0, y);
          for (var x = 0; x <= w; x += w / 8) ctx.lineTo(x, y + Math.sin(x / w * 6 + i) * bh * 0.15);
          for (x = w; x >= 0; x -= w / 8) ctx.lineTo(x, y + bh + Math.sin(x / w * 5 + i * 2) * bh * 0.15);
          ctx.closePath(); ctx.fill();
        }
      },
      stroke: function (pts, width, color) {
        ctx.strokeStyle = css(color || INK); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        var path = pts.length > 2 ? catmull(pts.map(function (p) { return [p[0], p[1], 0]; }), 6) : pts.map(function (p) { return [p[0], p[1], 0]; });
        for (var i = 0; i < path.length - 1; i++) {
          var t = (i + 0.5) / (path.length - 1); ctx.lineWidth = Math.max(0.6, width * w * (0.35 + 0.65 * Math.sin(Math.PI * t)));
          ctx.beginPath(); ctx.moveTo(X(path[i][0]), Y(path[i][1])); ctx.lineTo(X(path[i + 1][0]), Y(path[i + 1][1])); ctx.stroke();
        }
      },
      fill: function (poly, color) { ctx.fillStyle = css(color); ctx.beginPath(); poly.forEach(function (p, i) { i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); }); ctx.closePath(); ctx.fill(); },
      ink: function (poly, width, color) { ctx.strokeStyle = css(color || INK); ctx.lineWidth = (width || 0.008) * w; ctx.lineJoin = 'round'; ctx.beginPath(); poly.forEach(function (p, i) { i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); }); ctx.closePath(); ctx.stroke(); },
      text: function (s, u, v, size, color) { ctx.fillStyle = css(color || INK); ctx.font = '600 ' + Math.round(size * h) + 'px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, X(u), Y(v)); },
      ctx: ctx, w: w, h: h, rand: R
    };
    return P;
  }
  function makeMat(o) {
    o = o || {};
    var m = {
      id: matSeed++, color: lin(o.color || '#ffffff'), rough: o.rough == null ? 0.7 : o.rough, metal: o.metal || 0,
      emissive: o.emissive ? scl(lin(o.emissive), o.emissiveStrength == null ? 1 : o.emissiveStrength) : [0, 0, 0],
      outline: o.outline == null ? 0.004 : o.outline, side: o.side || 'front', alphaTest: o.alphaTest || 0,
      repeat: o.repeat === 'x' || o.repeat === 'y' ? o.repeat : !!o.repeat, tex: null
    };
    if (o.map) m.tex = o.map;
    else if (o.paint && root.document) {
      var ts = o.texSize || 512, tw = Array.isArray(ts) ? ts[0] : ts, th = Array.isArray(ts) ? ts[1] : ts, cv = root.document.createElement('canvas'); cv.width = tw; cv.height = th;
      var ctx = cv.getContext('2d');
      try { o.paint(ctx, tw, th, paintKit(ctx, tw, th, m.id * 7919)); } catch (e) { console.warn('[ArtisanRoom] paint failed', e); }
      m.tex = cv;
    }
    return m;
  }

  // ------------------------------------------------------------------ scene graph
  var nodeSeed = 1;
  function Scene() { this.nodes = []; this.frames = []; this.stopOv = {}; this.named = {}; this.anchors = {}; this.keepOut = []; this.structDirty = true; this.projector = null; }
  function mkNode(sc, geom, mat, o) {
    o = o || {};
    var parent = o.parent || null;
    if (o.at) { parent = sc.anchors[o.at]; if (!parent) console.warn('[ArtisanRoom] unknown anchor', o.at); }
    var n = {
      uid: nodeSeed++, geom: geom, mat: mat, pos: (o.pos || [0, 0, 0]).slice(), rot: (o.rot || [0, 0, 0]).slice(),
      scale: o.scale == null ? 1 : (Array.isArray(o.scale) ? o.scale.slice() : o.scale), parent: parent || null,
      visible: o.visible !== false, shadow: o.shadow !== false, name: o.name || '', world: m4(), local: m4(), removed: false,
      static: o.static != null ? !!o.static : !!sc.staticDefault, topShadow: o.topShadow !== false, outside: !!o.outside, focus: !!o.focus,
      update: function (t) { if (geom && geom.fn) geom.update(t); return n; },
      _snap: null, _vis: true, _wv: 0
    };
    if (n.name) sc.named[n.name] = n;
    sc.structDirty = true;
    sc.nodes.push(n); return n;
  }
  function makeAPI(sc) {
    var A = {
      room: ROOM, STOPS: STOPS.map(function (s) { return s[0]; }),
      box: box, cyl: cyl, lathe: lathe, ellipsoid: ellipsoid, tube: tube, extrude: extrude, relief: relief, sheet: sheet, mesh: mesh, merge: merge,
      mat: makeMat,
      add: function (g, m, o) { return mkNode(sc, g, m, o); },
      group: function (o) { return mkNode(sc, null, null, o); },
      anchor: function (name) { var a = ANCHORS[name]; return a ? { pos: [a[0], a[1], a[2]], yaw: a[3] } : null; },
      on: function (name, u, v) {
        var s = SURFACES[name]; if (!s) return null; var a = ANCHORS[s[0]];
        var c = Math.cos(a[3] * D2R), sn = Math.sin(a[3] * D2R); u = u || 0; v = v || 0;
        return [a[0] + u * c + v * sn, s[1], a[2] - u * sn + v * c];
      },
      hide: function (name) { var n = sc.named[name]; if (n) { n.visible = false; n.removed = true; sc.structDirty = true; } },
      get: function (name) { return sc.named[name] || null; },
      onFrame: function (fn) { sc.frames.push(fn); },
      stop: function (id, o) { sc.stopOv[id] = o; sc.routeDirty = true; },
      keepOut: function (name, a, b) { sc.keepOut.push([name, a.slice(), b.slice()]); },
      project: function (p, out) { return sc.projector ? sc.projector(p, out) : null; },
      active: function (on) { sc.active = !!on; }
    };
    return A;
  }
  // ------------------------------------------------------------------ built-in shell, furniture, courtyard
  var VERM = '#b62f20', GOLD = '#e2ac43', INDIGO = '#284b60', LEAF = '#2f5a46', CREAM = '#ede1c4', LIME = '#efe4ca';
  function planarUV(g, fu, fv) {
    for (var i = 0, k = 0; i < g.p.length; i += 3, k += 2) {
      g.uv[k] = fu(g.p[i], g.p[i + 1], g.p[i + 2], g.n[i], g.n[i + 1], g.n[i + 2]);
      g.uv[k + 1] = fv(g.p[i], g.p[i + 1], g.p[i + 2], g.n[i], g.n[i + 1], g.n[i + 2]);
    }
    eachLod(g, function (l) { planarUV(l, fu, fv); });
    return g;
  }
  function css(c, a) { var q = hex(c); return 'rgba(' + Math.round(q[0] * 255) + ',' + Math.round(q[1] * 255) + ',' + Math.round(q[2] * 255) + ',' + (a == null ? 1 : a) + ')'; }
  // soft, broad lime-wash mottling: large low-contrast gradients, never grain
  function limeMottle(c, w, h, P, n, warm, cool, amt) {
    for (var i = 0; i < n; i++) {
      var x = P.rand() * w, y = P.rand() * h, rx = w * (0.08 + P.rand() * 0.22), ry = h * (0.03 + P.rand() * 0.09), col = P.rand() < 0.55 ? warm : cool, al = amt * (0.5 + P.rand() * 0.5);
      [x, x - w, x + w].forEach(function (cx) { // wrap so repeating walls stay seamless
        if (cx + rx < 0 || cx - rx > w) return;
        var g2 = c.createRadialGradient(cx, y, 0, cx, y, 1); g2.addColorStop(0, css(col, al)); g2.addColorStop(1, css(col, 0));
        c.save(); c.translate(cx, y); c.scale(rx, ry); c.translate(-cx, -y); c.fillStyle = g2; c.beginPath(); c.arc(cx, y, 1, 0, 6.3); c.fill(); c.restore();
      });
    }
  }
  function lotusFrieze(P, v, m0, m1, count, ground) {
    var base = v(m0 + 0.03 * (m1 - m0) / 0.21), top = v(m1 - 0.03 * (m1 - m0) / 0.21), mid = (base + top) / 2, pw = 0.028 * 8 / count;
    P.fill([[0, v(m0)], [1, v(m0)], [1, v(m1)], [0, v(m1)]], ground || GOLD);
    for (var i = 0; i < count; i++) {
      var cx = (i + 0.5) / count;
      var petal = function (dx, tilt) { return [[cx + dx, base], [cx + dx - pw * 0.7 + tilt, mid], [cx + dx + tilt * 2, top], [cx + dx + pw * 0.7 + tilt, mid]]; };
      [[-0.03 * 8 / count, -0.012], [0.03 * 8 / count, 0.012], [0, 0]].forEach(function (q) { var pp = petal(q[0], q[1]); P.fill(pp, VERM); P.ink(pp, 0.0022); });
      var lx = cx + 0.5 / count, lf = [[lx - 0.02 * 8 / count, mid], [lx, mid + (top - base) * 0.3], [lx + 0.02 * 8 / count, mid], [lx, mid - (top - base) * 0.3]];
      P.fill(lf, INDIGO); P.ink(lf, 0.002);
    }
  }
  function inkLine(P, v, m, wd, col) { P.stroke([[0, v(m)], [0.25, v(m) + 0.0004], [0.5, v(m) - 0.0003], [0.75, v(m) + 0.0003], [1, v(m)]], wd, col || INK); }
  function plasterPaint(H) {
    return function (c, w, h, P) {
      function v(m) { return m / H; }
      function band(m0, m1, col) { P.fill([[0, v(m0)], [1, v(m0)], [1, v(m1)], [0, v(m1)]], col); }
      P.wash(LIME, 0.02);
      limeMottle(c, w, h, P, 26, '#d9c69e', '#f6eedb', 0.16);
      for (var i = 0; i < 7; i++) { // faint trowel arcs (long, very low contrast)
        var y0 = 0.3 + P.rand() * 0.6, x0 = P.rand();
        c.globalAlpha = 0.08; P.stroke([[x0, y0], [x0 + 0.12, y0 + 0.03], [x0 + 0.25, y0 + 0.01]], 0.012, '#cdb88f'); c.globalAlpha = 1;
      }
      // dado: vermilion with brushed bands, ink border, then the lotus frieze
      band(0, 0.86, VERM);
      for (i = 0; i < 9; i++) { var y = 0.05 + i * 0.09; c.globalAlpha = 0.5; P.stroke([[0, v(y)], [0.3, v(y + 0.015)], [0.7, v(y - 0.012)], [1, v(y)]], 0.012, i % 2 ? '#9c2818' : '#c43a26'); c.globalAlpha = 1; }
      band(0, 0.09, '#7e2416'); inkLine(P, v, 0.09, 0.003);
      lotusFrieze(P, v, 0.86, 1.07, 8);
      inkLine(P, v, 0.86, 0.004); inkLine(P, v, 1.07, 0.004); inkLine(P, v, 0.885, 0.0018, VERM); inkLine(P, v, 1.045, 0.0018, VERM);
      // a hand-height scuff band just above the frieze, where shoulders and baskets brush
      var g = c.createLinearGradient(0, h * (1 - v(1.3)), 0, h * (1 - v(1.08))); g.addColorStop(0, 'rgba(150,120,80,0)'); g.addColorStop(1, 'rgba(150,120,80,0.12)');
      c.fillStyle = g; c.fillRect(0, h * (1 - v(1.3)), w, h * (v(1.3) - v(1.08)));
      // upper frieze below the beams
      band(3.0, 3.22, VERM); inkLine(P, v, 3.0, 0.004); inkLine(P, v, 3.22, 0.004);
      for (i = 0; i < 16; i++) { var a = i / 16, b = (i + 1) / 16, tri = [[a, v(3.025)], [(a + b) / 2, v(3.195)], [b, v(3.025)]]; P.fill(tri, i % 2 ? GOLD : INDIGO); P.ink(tri, 0.0018); }
      // soot bloom near the ceiling
      g = c.createLinearGradient(0, 0, 0, h * (1 - v(3.0))); g.addColorStop(0, 'rgba(70,50,35,0.18)'); g.addColorStop(1, 'rgba(70,50,35,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h * (1 - v(3.22)));
    };
  }
  function facadePaint(H) {
    return function (c, w, h, P) {
      function v(m) { return m / H; }
      function band(m0, m1, col) { P.fill([[0, v(m0)], [1, v(m0)], [1, v(m1)], [0, v(m1)]], col); }
      P.wash('#efe2c3', 0.02);
      limeMottle(c, w, h, P, 30, '#d8c39a', '#f8f0dc', 0.2);
      // rain streaks under the coping: soft vertical gradients
      for (var i = 0; i < 9; i++) {
        var x = P.rand() * w, sw = w * (0.01 + P.rand() * 0.025), L = h * (0.06 + P.rand() * 0.14), y0 = h * (1 - v(3.5));
        var g = c.createLinearGradient(0, y0, 0, y0 + L); g.addColorStop(0, 'rgba(120,98,70,0.16)'); g.addColorStop(1, 'rgba(120,98,70,0)');
        c.fillStyle = g; c.fillRect(x, y0, sw, L);
      }
      band(0, 0.44, '#7a2b1b'); for (i = 0; i < 4; i++) { c.globalAlpha = 0.35; P.stroke([[0, v(0.08 + i * 0.09)], [0.5, v(0.09 + i * 0.09)], [1, v(0.08 + i * 0.09)]], 0.01, '#5e1f12'); c.globalAlpha = 1; }
      band(0.44, 0.48, GOLD); inkLine(P, v, 0.44, 0.003); inkLine(P, v, 0.48, 0.003);
      band(0.48, 1.06, VERM);
      for (i = 0; i < 6; i++) { var y = 0.53 + i * 0.09; c.globalAlpha = 0.45; P.stroke([[0, v(y)], [0.35, v(y + 0.012)], [0.7, v(y - 0.01)], [1, v(y)]], 0.012, i % 2 ? '#9c2818' : '#c43a26'); c.globalAlpha = 1; }
      lotusFrieze(P, v, 1.06, 1.28, 8);
      inkLine(P, v, 1.06, 0.004); inkLine(P, v, 1.28, 0.004);
      // upper band with gold lozenges under the cornice
      band(3.3, 3.56, VERM); inkLine(P, v, 3.3, 0.004); inkLine(P, v, 3.56, 0.004);
      for (i = 0; i < 10; i++) { var cx = (i + 0.5) / 10, lz = [[cx - 0.035, v(3.43)], [cx, v(3.535)], [cx + 0.035, v(3.43)], [cx, v(3.325)]]; P.fill(lz, GOLD); P.ink(lz, 0.002); var d = [[cx - 0.012, v(3.43)], [cx, v(3.465)], [cx + 0.012, v(3.43)], [cx, v(3.395)]]; P.fill(d, INDIGO); }
      g = c.createLinearGradient(0, h * (1 - v(0.7)), 0, h); g.addColorStop(0, 'rgba(110,70,40,0)'); g.addColorStop(1, 'rgba(110,70,40,0.25)'); // splash-back dust
      c.fillStyle = g; c.fillRect(0, h * (1 - v(0.7)), w, h * v(0.7));
    };
  }
  function lowWallPaint(H) {
    return function (c, w, h, P) {
      function v(m) { return m / H; }
      P.wash('#e6d5b1', 0.025); limeMottle(c, w, h, P, 16, '#d0b98f', '#f3e8d0', 0.2);
      P.fill([[0, 0], [1, 0], [1, v(0.3)], [0, v(0.3)]], '#8e3a24');
      P.fill([[0, v(0.7)], [1, v(0.7)], [1, v(0.84)], [0, v(0.84)]], '#a93622'); P.fill([[0, v(0.84)], [1, v(0.84)], [1, v(0.875)], [0, v(0.875)]], '#dca43d');
      inkLine(P, v, 0.7, 0.003); inkLine(P, v, 0.875, 0.003); inkLine(P, v, 0.3, 0.003);
      var g = c.createLinearGradient(0, h * (1 - v(0.5)), 0, h); g.addColorStop(0, 'rgba(110,70,40,0)'); g.addColorStop(1, 'rgba(110,70,40,0.22)'); c.fillStyle = g; c.fillRect(0, h * (1 - v(0.5)), w, h * v(0.5));
    };
  }
  function grainPaint(base, dark, n, extra) {
    return function (c, w, h, P) {
      P.wash(base, 0.045);
      for (var i = 0; i < n; i++) { var y = i / n + P.rand() * 0.6 / n; P.stroke([[0, y], [0.33, y + (P.rand() - 0.5) * 0.02], [0.66, y + (P.rand() - 0.5) * 0.02], [1, y]], 0.0016 + P.rand() * 0.0025, dark); }
      if (P.rand() < 0.6) { var kx = 0.2 + P.rand() * 0.6, ky = P.rand(); c.strokeStyle = dark; c.lineWidth = 2; for (var r = 1; r < 4; r++) { c.beginPath(); c.ellipse(kx * w, (1 - ky) * h, r * 5, r * 2.2, 0, 0, 6.3); c.stroke(); } }
      // worn arrises: lighter rim where hands and feet rub
      var e = Math.max(3, w * 0.035);
      c.fillStyle = 'rgba(232,200,150,0.22)'; c.fillRect(0, 0, w, e); c.fillRect(0, h - e, w, e); c.fillRect(0, 0, e, h); c.fillRect(w - e, 0, e, h);
      if (extra) extra(c, w, h, P);
    };
  }
  function worn(base, edge) { // painted timber with wear through to wood at the edges
    return function (c, w, h, P) {
      P.wash(edge, 0.03);
      var m = w * 0.06, g = c.createLinearGradient(0, 0, w, 0);
      c.fillStyle = css(base); c.beginPath();
      c.moveTo(m * (0.6 + P.rand() * 0.6), m * (0.5 + P.rand())); c.lineTo(w - m * (0.6 + P.rand() * 0.6), m * (0.5 + P.rand()));
      c.lineTo(w - m * (0.5 + P.rand()), h - m * (0.6 + P.rand() * 0.6)); c.lineTo(m * (0.5 + P.rand()), h - m * (0.6 + P.rand() * 0.6)); c.closePath(); c.fill();
      for (var i = 0; i < 6; i++) { c.globalAlpha = 0.25; P.stroke([[0.1, P.rand()], [0.5, P.rand()], [0.9, P.rand()]], 0.01, P.rand() < 0.5 ? '#ffffff' : '#000000'); c.globalAlpha = 1; }
      for (i = 0; i < 5; i++) { var x = P.rand(), y = P.rand(), r = 0.01 + P.rand() * 0.03; c.fillStyle = css(edge, 0.85); c.beginPath(); c.ellipse(x * w, y * h, r * w, r * w * 0.6, P.rand() * 3, 0, 6.3); c.fill(); }
      void g;
    };
  }
  function lintelDepth(u, v) {
    if (v < 0.09 || v > 0.91) return 0.026;
    var d = 0.01, best = 0, nearR = false;
    [0.17, 0.5, 0.83].forEach(function (cx) {
      var dx = (u - cx) * 1.6, dy = (v - 0.5) * 0.34, r = Math.sqrt(dx * dx + dy * dy), th = Math.atan2(dy, dx), R = 0.12;
      if (r < R + 0.02) nearR = true;
      if (r < R) { var pet = Math.max(0, Math.cos(th * 8)); best = Math.max(best, 0.016 * (1 - r * r / (R * R)) * (0.35 + 0.65 * pet) + (r < 0.032 ? 0.012 * (1 - r / 0.032) + 0.006 : 0)); }
    });
    if (!nearR) { var wv = 0.5 + 0.2 * Math.sin(u * Math.PI * 12), dv = Math.abs(v - wv); if (dv < 0.06) best = Math.max(best, 0.009 * (1 - dv / 0.06)); }
    return d + best;
  }
  function vineDepth(u, v) { // carved jamb: a stem that wanders up the post with alternating leaves
    var s = 0.5 + 0.28 * Math.sin(v * Math.PI * 14), ds = Math.abs(u - s), d = 0.004;
    if (u < 0.08 || u > 0.92) return 0.012;
    if (ds < 0.07) d = Math.max(d, 0.004 + 0.006 * (1 - ds / 0.07));
    var k = Math.round(v * 14 - 0.25), vc = (k + 0.25) / 14, side = k % 2 ? 1 : -1, lx = s + side * 0.22, ly = vc + 0.012;
    var ex = (u - lx) / 0.2, ey = (v - ly) / 0.025, r = ex * ex + ey * ey;
    if (r < 1) d = Math.max(d, 0.004 + 0.007 * (1 - r));
    return d;
  }

  function buildShell(A, sc) {
    sc.staticDefault = true;
    var R = ROOM, T = 0.2, W = R.window, Dd = R.door, FH = 3.85, rnd = rng(1234), i, k, x, z;
    // ---------- materials
    var plaster = A.mat({ color: '#ffffff', rough: 0.93, outline: 0, texSize: [1024, 2048], repeat: 'x', paint: plasterPaint(R.h) });
    var facade = A.mat({ color: '#ffffff', rough: 0.92, outline: 0, texSize: [1024, 2048], repeat: 'x', paint: facadePaint(FH) });
    var lowWall = A.mat({ color: '#ffffff', rough: 0.93, outline: 0, texSize: [1024, 512], repeat: 'x', paint: lowWallPaint(2.1) });
    var reveal = A.mat({ color: '#ffffff', rough: 0.95, outline: 0, texSize: 256, paint: function (c, w, h, P) { P.wash('#e7d9bb', 0.03); limeMottle(c, w, h, P, 6, '#cbb48a', '#f4ead4', 0.2); } });
    var nicheMat = A.mat({ color: '#ffffff', rough: 0.95, outline: 0.0025, texSize: 256, paint: function (c, w, h, P) {
      P.wash('#d9c7a2', 0.03); var g = c.createLinearGradient(0, 0, 0, h * 0.55); g.addColorStop(0, 'rgba(60,40,25,0.45)'); g.addColorStop(1, 'rgba(60,40,25,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    } });
    var earth = A.mat({ color: '#ffffff', rough: 0.97, outline: 0, texSize: [1024, 512], paint: function (c, w, h, P) {
      P.wash('#b48858', 0.03); limeMottle(c, w, h, P, 30, '#9c7246', '#c9a274', 0.35);
      function U(xx) { return (xx + 6) / 12 * w; } function V(zz) { return (zz - 6.2) / 6 * h; }
      var g = c.createLinearGradient(U(-1), 0, U(1), 0); g.addColorStop(0, 'rgba(214,180,130,0)'); g.addColorStop(0.5, 'rgba(214,180,130,0.4)'); g.addColorStop(1, 'rgba(214,180,130,0)');
      c.fillStyle = g; c.fillRect(U(-1), 0, U(1) - U(-1), h); // the swept path from gate to door
      for (var i = 0; i < 26; i++) { // broom arcs: long, light, structured
        var cx = U(-5 + P.rand() * 10), cz = V(6.6 + P.rand() * 5.2), r = w * (0.03 + P.rand() * 0.04), a0 = P.rand() * 6;
        c.strokeStyle = 'rgba(205,168,118,0.32)'; c.lineWidth = 1.6; for (var q = 0; q < 4; q++) { c.beginPath(); c.arc(cx, cz, r + q * 3, a0, a0 + 1.2); c.stroke(); }
      }
      var dg = c.createRadialGradient(U(3.65), V(7.6), 0, U(3.65), V(7.6), w * 0.07); dg.addColorStop(0, 'rgba(70,45,25,0.45)'); dg.addColorStop(1, 'rgba(70,45,25,0)'); // damp ring by the water pot
      c.fillStyle = dg; c.fillRect(0, 0, w, h);
      [-5.75, 5.75].forEach(function (ex) { var eg = c.createLinearGradient(U(ex), 0, U(ex * 0.88), 0); eg.addColorStop(0, 'rgba(80,55,35,0.3)'); eg.addColorStop(1, 'rgba(80,55,35,0)'); c.fillStyle = eg; c.fillRect(Math.min(U(ex), U(ex * 0.88)), 0, Math.abs(U(ex * 0.88) - U(ex)), h); });
      var fg = c.createLinearGradient(0, V(6.2), 0, V(6.9)); fg.addColorStop(0, 'rgba(80,55,35,0.3)'); fg.addColorStop(1, 'rgba(80,55,35,0)'); c.fillStyle = fg; c.fillRect(0, V(6.2), w, V(6.9) - V(6.2));
    } });
    var stone = A.mat({ color: '#ffffff', rough: 0.78, outline: 0.004, texSize: 256, paint: function (c, w, h, P) { P.wash('#9d968a', 0.05); limeMottle(c, w, h, P, 8, '#7f786d', '#b9b2a4', 0.3); } });
    var granite = A.mat({ color: '#ffffff', rough: 0.55, outline: 0.004, texSize: [512, 128], paint: function (c, w, h, P) {
      P.wash('#77716a', 0.04); limeMottle(c, w, h, P, 10, '#5d5852', '#948d84', 0.35);
      var g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.3); g.addColorStop(0, 'rgba(190,180,165,0.45)'); g.addColorStop(1, 'rgba(190,180,165,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    } });
    var oxide = A.mat({ color: '#ffffff', rough: 0.9, outline: 0.003, texSize: [512, 128], repeat: 'x', paint: function (c, w, h, P) { P.wash('#7a2b1b', 0.04); P.fill([[0, 0.85], [1, 0.85], [1, 1], [0, 1]], GOLD); P.stroke([[0, 0.85], [1, 0.85]], 0.004, INK); } });
    var wood = A.mat({ color: '#ffffff', rough: 0.72, outline: 0.0045, paint: grainPaint('#8a5a33', '#5e3b20', 16) });
    var timber = A.mat({ color: '#ffffff', rough: 0.8, outline: 0.006, paint: grainPaint('#5f3b21', '#3f2614', 12, function (c, w, h, P) {
      for (var i = 0; i < 10; i++) { var x0 = P.rand(), y0 = P.rand(); c.globalAlpha = 0.25; P.stroke([[x0, y0], [x0 + 0.08, y0 + 0.01]], 0.012, '#2c1a0d'); c.globalAlpha = 1; } // adze facets
    }) });
    var top = A.mat({ color: '#ffffff', rough: 0.6, outline: 0.006, texSize: 1024, paint: grainPaint('#a06d3e', '#6b4424', 26, function (c, w, h, P) {
      var pig = ['#b62f20', '#e2ac43', '#2f5a46', '#284b60', '#261710', '#d8c7a0'];
      for (var i = 0; i < 9; i++) { var x = 0.1 + P.rand() * 0.8, y = 0.15 + P.rand() * 0.7, r = 10 + P.rand() * 14; c.strokeStyle = P.rand() < 0.5 ? 'rgba(80,40,20,0.45)' : pig[i % pig.length]; c.globalAlpha = 0.55; c.lineWidth = 2 + P.rand() * 2; c.beginPath(); c.arc(x * w, (1 - y) * h, r, P.rand() * 2, P.rand() * 2 + 4.2); c.stroke(); c.globalAlpha = 1; }
      for (i = 0; i < 14; i++) { var x0 = P.rand(), y0 = P.rand(), d = 0.03 + P.rand() * 0.08; c.globalAlpha = 0.75; P.stroke([[x0, y0], [x0 + d, y0 + (P.rand() - 0.5) * 0.04], [x0 + d * 1.6, y0 + (P.rand() - 0.5) * 0.03]], 0.006 + P.rand() * 0.008, pig[i % 5]); c.globalAlpha = 1; }
      for (i = 0; i < 4; i++) { var bx = 0.15 + P.rand() * 0.7, by = 0.2 + P.rand() * 0.6, pts = []; for (var a = 0; a < 9; a++) { var ang = a / 9 * 6.283, rr = 0.012 + P.rand() * 0.014; pts.push([bx + Math.cos(ang) * rr, by + Math.sin(ang) * rr * 2]); } c.globalAlpha = 0.6; P.fill(pts, pig[(i * 2) % 5]); c.globalAlpha = 1; }
      var g = c.createLinearGradient(0, h * 0.82, 0, h); g.addColorStop(0, 'rgba(235,205,160,0)'); g.addColorStop(1, 'rgba(235,205,160,0.35)'); c.fillStyle = g; c.fillRect(0, h * 0.82, w, h * 0.18); // forearm wear on the front edge
    }) });
    var dark = A.mat({ color: '#2a1b11', rough: 0.95, outline: 0 });
    var ceil = A.mat({ color: '#ffffff', rough: 0.95, outline: 0, repeat: true, texSize: 512, paint: function (c, w, h, P) { P.wash('#a88b62', 0.05); for (var i = 0; i < 6; i++) { P.stroke([[i / 6, 0], [i / 6, 1]], 0.006, '#4f3a25'); c.globalAlpha = 0.3; P.stroke([[i / 6 + 0.08, 0], [i / 6 + 0.085, 1]], 0.003, '#6b5034'); c.globalAlpha = 1; } } });
    function panelPaint(c, w, h, P) {
      P.wash(VERM, 0.04);
      var o = [[0.05, 0.1], [0.95, 0.1], [0.95, 0.9], [0.05, 0.9]]; P.fill(o, GOLD); P.ink(o, 0.008);
      var q = [[0.1, 0.2], [0.9, 0.2], [0.9, 0.8], [0.1, 0.8]]; P.fill(q, INDIGO); P.ink(q, 0.006);
      for (var i = 0; i < 5; i++) { var cx = 0.18 + i * 0.16; var pp = [[cx, 0.3], [cx - 0.045, 0.5], [cx, 0.7], [cx + 0.045, 0.5]]; P.fill(pp, VERM); P.ink(pp, 0.004); }
      for (i = 0; i < 6; i++) { c.fillStyle = 'rgba(138,90,51,0.7)'; c.beginPath(); c.ellipse(P.rand() * w, (P.rand() < 0.5 ? 0.06 : 0.94) * h, w * 0.04, h * 0.02, 0, 0, 6.3); c.fill(); } // chipped edges
    }
    var panel = A.mat({ color: '#ffffff', rough: 0.7, outline: 0.004, paint: panelPaint });
    var chestPanel = A.mat({ color: '#ffffff', rough: 0.75, outline: 0.004, texSize: [1024, 512], paint: function (c, w, h, P) {
      P.wash('#2f4a5e', 0.04);
      [[0.04, 0.47], [0.53, 0.96]].forEach(function (r) {
        var q = [[r[0], 0.12], [r[1], 0.12], [r[1], 0.88], [r[0], 0.88]]; P.fill(q, VERM); P.ink(q, 0.006);
        var cx = (r[0] + r[1]) / 2;
        for (var a = 0; a < 8; a++) { var t = a / 8 * 6.283, pp = [[cx, 0.5], [cx + Math.cos(t - 0.25) * 0.06, 0.5 + Math.sin(t - 0.25) * 0.22], [cx + Math.cos(t) * 0.11, 0.5 + Math.sin(t) * 0.36], [cx + Math.cos(t + 0.25) * 0.06, 0.5 + Math.sin(t + 0.25) * 0.22]]; P.fill(pp, GOLD); P.ink(pp, 0.003); }
        var cc = []; for (a = 0; a < 12; a++) { var tt = a / 12 * 6.283; cc.push([cx + Math.cos(tt) * 0.03, 0.5 + Math.sin(tt) * 0.1]); } P.fill(cc, CREAM); P.ink(cc, 0.003);
      });
      for (var i = 0; i < 9; i++) { c.fillStyle = 'rgba(120,80,45,0.75)'; c.beginPath(); c.ellipse(P.rand() * w, P.rand() * h, w * 0.025, h * 0.03, 0, 0, 6.3); c.fill(); }
    } });
    var skirt = A.mat({ color: '#ffffff', rough: 0.7, outline: 0.004, texSize: [1024, 128], paint: function (c, w, h, P) {
      P.wash(VERM, 0.03); for (var i = 0; i < 24; i++) { var a = i / 24, b = (i + 1) / 24, t = [[a, 0.15], [(a + b) / 2, 0.85], [b, 0.15]]; P.fill(t, i % 2 ? GOLD : INDIGO); P.ink(t, 0.0015); }
    } });
    var postPaint = A.mat({ color: '#ffffff', rough: 0.6, outline: 0.004, texSize: [128, 512], paint: function (c, w, h, P) {
      P.wash('#8a5a33', 0.04); [[0.04, 0.1], [0.46, 0.54], [0.9, 0.96]].forEach(function (b, i) { P.fill([[0, b[0]], [1, b[0]], [1, b[1]], [0, b[1]]], i === 1 ? VERM : GOLD); P.stroke([[0, b[0]], [1, b[0]]], 0.02, INK); P.stroke([[0, b[1]], [1, b[1]]], 0.02, INK); });
    } });
    var iron = A.mat({ color: '#38312c', rough: 0.42, metal: 0.65, outline: 0.0015 });
    var nailMat = A.mat({ color: '#2a2420', rough: 0.5, metal: 0.5, outline: 0 });
    var brass = A.mat({ color: '#b8913f', rough: 0.35, metal: 0.8, outline: 0.0015 });
    var lampMat = A.mat({ color: '#d79b3a', rough: 0.45, metal: 0.3, outline: 0.003 });
    var bulb = A.mat({ color: '#fff4d6', emissive: '#ffd89a', emissiveStrength: 2.2, outline: 0 });
    var flameMat = A.mat({ color: '#ffe0a0', emissive: '#ffb04a', emissiveStrength: 1.6, outline: 0 });
    var marigold = A.mat({ color: '#e8891f', rough: 0.8, outline: 0.0012 });
    var marigold2 = A.mat({ color: '#f2b62b', rough: 0.8, outline: 0.0012 });
    var cloth1 = A.mat({ color: '#ffffff', rough: 0.95, outline: 0.0025, side: 'double', texSize: 256, paint: function (c, w, h, P) { P.wash('#c9b48c', 0.04); for (var i = 0; i < 6; i++) P.stroke([[0, (i + 0.5) / 6], [1, (i + 0.5) / 6]], 0.03, i % 2 ? VERM : INDIGO); } });
    var cloth2 = A.mat({ color: '#ffffff', rough: 0.95, outline: 0.0025, side: 'double', texSize: 256, paint: function (c, w, h, P) { P.wash('#a63a24', 0.05); for (var i = 0; i < 9; i++) P.stroke([[(i + 0.5) / 9, 0], [(i + 0.5) / 9, 1]], 0.006, GOLD); } });
    var jute = A.mat({ color: '#a8885a', rough: 0.95, outline: 0.0015 });
    var lintelMat = A.mat({ color: '#ffffff', rough: 0.7, outline: 0.005, texSize: [1024, 256], paint: function (c, w, h, P) {
      P.wash(VERM, 0.03);
      P.fill([[0, 0], [1, 0], [1, 0.09], [0, 0.09]], GOLD); P.fill([[0, 0.91], [1, 0.91], [1, 1], [0, 1]], GOLD);
      for (var s = 0; s < 120; s++) { var u0 = s / 120, wv = 0.5 + 0.2 * Math.sin(u0 * Math.PI * 12), u1 = (s + 1) / 120, wv1 = 0.5 + 0.2 * Math.sin(u1 * Math.PI * 12); c.strokeStyle = CREAM; c.lineWidth = 7; c.beginPath(); c.moveTo(u0 * w, (1 - wv) * h); c.lineTo(u1 * w, (1 - wv1) * h); c.stroke(); }
      [0.17, 0.5, 0.83].forEach(function (cx) {
        var rx = 0.12 / 1.6 * w, ry = 0.12 / 0.34 * h; c.fillStyle = INDIGO; c.beginPath(); c.ellipse(cx * w, h / 2, rx * 1.1, ry * 1.1, 0, 0, 6.3); c.fill();
        for (var p = 0; p < 8; p++) { var a = p / 8 * 6.283; c.save(); c.translate(cx * w + Math.cos(a) * rx * 0.55, h / 2 - Math.sin(a) * ry * 0.55); c.scale(1, ry / rx); c.rotate(-a); c.fillStyle = GOLD; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, rx * 0.45, rx * 0.2, 0, 0, 6.3); c.fill(); c.stroke(); c.restore(); }
        c.fillStyle = VERM; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(cx * w, h / 2, 0.032 / 1.6 * w, 0.032 / 0.34 * h, 0, 0, 6.3); c.fill(); c.stroke();
      });
      c.strokeStyle = INK; c.lineWidth = 3; [0.09, 0.91].forEach(function (v) { c.beginPath(); c.moveTo(0, (1 - v) * h); c.lineTo(w, (1 - v) * h); c.stroke(); });
    } });
    var jambMat = A.mat({ color: '#ffffff', rough: 0.7, outline: 0.004, texSize: [128, 1024], paint: function (c, w, h, P) {
      P.wash('#6e4426', 0.04);
      for (var s = 0; s < 200; s++) { var v0 = s / 200, v1 = (s + 1) / 200, u0 = 0.5 + 0.28 * Math.sin(v0 * Math.PI * 14), u1 = 0.5 + 0.28 * Math.sin(v1 * Math.PI * 14); c.strokeStyle = GOLD; c.lineWidth = 6; c.beginPath(); c.moveTo(u0 * w, (1 - v0) * h); c.lineTo(u1 * w, (1 - v1) * h); c.stroke(); }
      for (var k2 = 0; k2 < 14; k2++) { var vc = (k2 + 0.25) / 14, sd = k2 % 2 ? 1 : -1, s0 = 0.5 + 0.28 * Math.sin(vc * Math.PI * 14), lx = s0 + sd * 0.22; c.fillStyle = k2 % 3 ? VERM : INDIGO; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.ellipse(lx * w, (1 - vc - 0.012) * h, 0.2 * w, 0.025 * h, 0, 0, 6.3); c.fill(); c.stroke(); }
      c.fillStyle = GOLD; c.fillRect(0, 0, w * 0.08, h); c.fillRect(w * 0.92, 0, w * 0.08, h);
    } });
    var shutterPaint = A.mat({ color: '#ffffff', rough: 0.7, outline: 0.003, texSize: 128, paint: worn('#2d5470', '#8a5a33') });
    var shutterPaintOut = A.mat({ color: '#ffffff', rough: 0.7, outline: 0.003, texSize: 128, paint: worn('#2f6a63', '#8a5a33') });
    var deity = A.mat({ color: '#ffffff', rough: 0.6, outline: 0.003, texSize: [256, 320], paint: function (c, w, h, P) {
      P.wash(VERM, 0.03); var b = [[0.05, 0.04], [0.95, 0.04], [0.95, 0.96], [0.05, 0.96]]; P.ink(b, 0.03, GOLD);
      var halo = []; for (var a = 0; a <= 24; a++) { var t = a / 24 * 6.283; halo.push([0.5 + Math.cos(t) * 0.2, 0.66 + Math.sin(t) * 0.16]); } P.fill(halo, GOLD); P.ink(halo, 0.008);
      var face = []; for (a = 0; a <= 20; a++) { t = a / 20 * 6.283; face.push([0.5 + Math.cos(t) * 0.11, 0.65 + Math.sin(t) * 0.1]); } P.fill(face, INDIGO); P.ink(face, 0.008);
      P.fill([[0.3, 0.12], [0.7, 0.12], [0.62, 0.52], [0.38, 0.52]], '#e9c46a'); P.ink([[0.3, 0.12], [0.7, 0.12], [0.62, 0.52], [0.38, 0.52]], 0.008);
      P.stroke([[0.44, 0.68], [0.47, 0.67]], 0.012, CREAM); P.stroke([[0.53, 0.67], [0.56, 0.68]], 0.012, CREAM); P.stroke([[0.5, 0.71], [0.5, 0.75]], 0.01, VERM);
      P.fill([[0.42, 0.75], [0.5, 0.86], [0.58, 0.75]], VERM); P.ink([[0.42, 0.75], [0.5, 0.86], [0.58, 0.75]], 0.006);
    } });

    var outside = A.group({ name: 'shell.outside', static: false, outside: true });
    sc.outsideGroup = outside;
    function addO(g, m, o) { o = o || {}; o.parent = outside; o.outside = true; if (o.shadow == null) o.shadow = true; o.topShadow = false; return A.add(g, m, o); }

    // ---------- plaster wall faces: gently uneven lime over a grid that respects openings
    // o: {O, N, W, H, holes:[[u0,v0,u1,v1]], u0 (texture offset m), texH, amp, seed}
    function wallFace(o) {
      var N = o.N, Y = [0, 1, 0], U = cross(Y, N), us = [0, o.W], vs = [0, o.H], step = o.step || 0.22, amp = o.amp == null ? 0.007 : o.amp, sd = o.seed || 1;
      (o.holes || []).forEach(function (h) { us.push(h[0], h[2]); vs.push(h[1], h[3]); });
      for (var u = step; u < o.W; u += step) us.push(u);
      for (var v = step; v < o.H; v += step) vs.push(v);
      function uniq(a) { a.sort(function (p, q) { return p - q; }); var r = [a[0]]; for (var i = 1; i < a.length; i++) if (a[i] - r[r.length - 1] > 0.02) r.push(a[i]); else if (a[i] === o.W || a[i] === o.H) r[r.length - 1] = a[i]; return r; }
      us = uniq(us); vs = uniq(vs);
      function inHole(uc, vc) { var hs = o.holes || []; for (var i = 0; i < hs.length; i++) { var h = hs[i]; if (uc > h[0] && uc < h[2] && vc > h[1] && vc < h[3]) return true; } return false; }
      function edgeD(uu, vv) {
        var d = Math.min(uu, o.W - uu, vv, o.H - vv);
        (o.holes || []).forEach(function (h) { var dx = Math.max(h[0] - uu, 0, uu - h[2]), dy = Math.max(h[1] - vv, 0, vv - h[3]); d = Math.min(d, Math.hypot(dx, dy)); });
        return d;
      }
      function disp(uu, vv) {
        var f = Math.sin(uu * 1.9 + sd) * Math.sin(vv * 2.3 + sd * 1.7) * 0.55 + Math.sin(uu * 4.7 + vv * 1.3 + sd * 3.1) * 0.3 + Math.sin(uu * 0.7 - vv * 3.9 + sd) * 0.25;
        return amp * f * smooth(edgeD(uu, vv) / 0.3);
      }
      var P = [], UV = [], I = [], nu = us.length;
      for (var j = 0; j < vs.length; j++) for (var i = 0; i < nu; i++) {
        var uu = us[i], vv = vs[j], d = disp(uu, vv);
        P.push(o.O[0] + U[0] * uu + N[0] * d, o.O[1] + vv, o.O[2] + U[2] * uu + N[2] * d);
        UV.push(((o.u0 || 0) + uu) / 2, vv / o.texH);
      }
      for (j = 0; j < vs.length - 1; j++) for (i = 0; i < nu - 1; i++) {
        if (inHole((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue;
        var a = j * nu + i, b = a + nu; I.push(a, a + 1, b + 1, a, b + 1, b);
      }
      var g = new Geom(P, [], UV, I); rawNormals(g, true); return g;
    }
    function wallPoint(O, N, uu, vv, d) { var U = cross([0, 1, 0], N); return [O[0] + U[0] * uu + N[0] * (d || 0), O[1] + vv, O[2] + U[2] * uu + N[2] * (d || 0)]; }
    // place local geometry (x across the wall, y up, z out of the wall toward N) at wall coords
    function onWall(g, O, N, uu, vv, d) {
      var U = cross([0, 1, 0], N), yaw = Math.atan2(N[0], N[2]) / D2R, p = wallPoint(O, N, uu, vv, d);
      void U; return g.rotate(0, yaw, 0).translate(p[0], p[1], p[2]);
    }
    var walls = {
      back: { O: [R.x0, 0, R.z0], N: [0, 0, 1], W: R.x1 - R.x0, u0: 0 },
      right: { O: [R.x1, 0, R.z0], N: [-1, 0, 0], W: R.z1 - R.z0, u0: 7 },
      front: { O: [R.x1, 0, R.z1], N: [0, 0, -1], W: R.x1 - R.x0, u0: 19 },
      left: { O: [R.x0, 0, R.z1], N: [1, 0, 0], W: R.z1 - R.z0, u0: 26 }
    };
    // niches: [wall, u-centre, sill height, width, height, depth]
    var niches = [['left', R.z1 - 4.5, 1.22, 0.46, 0.68, 0.14, 'shrine'], ['left', R.z1 - (-1.6), 1.24, 0.4, 0.56, 0.13, 'cloth'], ['right', 3.0 - R.z0, 1.3, 0.38, 0.52, 0.12, 'lota']];
    var holes = { back: [], right: [[W.z0 - R.z0 - 0.02, W.sill - 0.02, W.z1 - R.z0 + 0.02, W.head + 0.02]], front: [[R.x1 - 0.62, 0, R.x1 + 0.62, Dd.h + 0.12]], left: [] };
    niches.forEach(function (n) { holes[n[0]].push([n[1] - n[3] / 2, n[2], n[1] + n[3] / 2, n[2] + n[4]]); });
    Object.keys(walls).forEach(function (k2, wi) {
      var wl = walls[k2];
      A.add(wallFace({ O: wl.O, N: wl.N, W: wl.W, H: R.h, holes: holes[k2], u0: wl.u0, texH: R.h, amp: 0.008, seed: wi * 2.3 + 1 }), plaster, { name: 'wall-' + k2, topShadow: false });
    });
    // wall bodies above the ceiling line and behind the faces (shadow casters, never seen)
    // reveals: window opening, door top
    A.add(box(T, 0.02, W.z1 - W.z0, { bevel: 0 }).translate(R.x1 + T / 2, W.sill - 0.02, (W.z0 + W.z1) / 2), reveal, { name: 'window-reveal-sill' });
    A.add(box(T, 0.02, W.z1 - W.z0, { bevel: 0 }).translate(R.x1 + T / 2, W.head, (W.z0 + W.z1) / 2), reveal, {});
    [W.z0, W.z1].forEach(function (zz, s) { A.add(box(T, W.head - W.sill, 0.02, { bevel: 0 }).translate(R.x1 + T / 2, W.sill, zz + (s ? 0.01 : -0.01)), reveal, {}); });
    // niche cavities
    function archPoly(w, h, n) { var r = w / 2, pts = [[-r, 0], [r, 0], [r, h - r]]; for (var q = 1; q < n; q++) { var a = q / n * Math.PI; pts.push([r * Math.cos(a), h - r + r * Math.sin(a)]); } pts.push([-r, h - r]); return pts; }
    niches.forEach(function (n, ni) {
      var wl = walls[n[0]], w = n[3], h = n[4], d = n[5], poly = archPoly(w, h, 12);
      // cavity: inward-facing sides and a back panel facing the room (local +z points out of the wall)
      var g = mergeRaw([extrude(poly, d, { inward: true, front: false, back: false }).translate(0, 0, -d), planeFill(poly).translate(0, 0, -d)]);
      A.add(onWall(g, wl.O, wl.N, n[1], n[2], 0), nicheMat, { name: 'niche-' + ni });
      // spandrels: plaster between the arch and the rectangular hole in the wall face
      var r = w / 2;
      [1, -1].forEach(function (s) {
        var pts = [[s * r, h - r], [s * r, h], [0, h]];
        for (var q2 = 1; q2 < 8; q2++) { var a2 = Math.PI / 2 * (q2 / 8); pts.push([s * r * Math.sin(a2), h - r + r * Math.cos(a2)]); }
        var f = planeFill(pts);
        planarUV(f, function (xx) { return ((wl.u0 + n[1]) + xx) / 2; }, function (xx, yy) { return (n[2] + yy) / R.h; });
        A.add(onWall(f, wl.O, wl.N, n[1], n[2], 0.0005), plaster, {});
      });
      var q;
      // painted ink-and-gold arch ribbon and a timber sill
      var rib = []; for (q = 0; q <= 16; q++) { var a3 = q / 16 * Math.PI; rib.push([(r + 0.025) * Math.cos(a3), h - r + (r + 0.025) * Math.sin(a3), 0]); }
      rib.unshift([r + 0.025, 0.02, 0]); rib.push([-r - 0.025, 0.02, 0]);
      A.add(onWall(tube(rib, 0.009, 6, { smooth: false }), wl.O, wl.N, n[1], n[2], 0.004), lampMat, {});
      A.add(onWall(box(w + 0.1, 0.035, d + 0.05, { bevel: 0.006 }).translate(0, -0.035, (0.05 - d) / 2), wl.O, wl.N, n[1], n[2], 0), wood, { name: 'niche-sill-' + ni });
      n.place = function (geom, mat, lx, ly, lz, o) { return A.add(onWall(geom, wl.O, wl.N, n[1] + lx, n[2] + ly, -d / 2 + lz), mat, o || {}); };
    });
    // shrine niche contents: painted deity board, brass lamp, garland, kumkum
    var sh0 = niches[0];
    sh0.place(box(0.26, 0.33, 0.015, { bevel: 0.004 }).rotate(-6, 0, 0), deity, 0, 0.04, -0.035, { name: 'shrine-deity' });
    sh0.place(lathe([[0, 0], [0.035, 0], [0.05, 0.012], [0.045, 0.018], [0.03, 0.014], [0.012, 0.02], [0.008, 0.035], [0, 0.038]], 18), brass, 0.12, 0, 0.03, { name: 'shrine-lamp' });
    sh0.place(ellipsoid(0.007, 0.018, 0.007, 10), flameMat, 0.12, 0.05, 0.03, { shadow: false, name: 'shrine-flame' });
    sh0.place(lathe([[0, 0], [0.03, 0], [0.034, 0.01], [0.02, 0.016], [0, 0.016]], 14), brass, -0.12, 0, 0.035, {});
    [[-0.05, 0.045], [0.04, 0.05], [-0.02, 0.06]].forEach(function (q) { sh0.place(cyl(0.006, 0.006, 0.002, 10), q[0] < 0 ? marigold : A.mat({ color: '#a8121a', rough: 0.9, outline: 0 }), q[0], 0.001, q[1], {}); });
    (function garland() {
      var pts = [], w = sh0[3], h = sh0[4];
      for (var q = 0; q <= 18; q++) { var t = q / 18, xx = (t - 0.5) * (w + 0.06), yy = h - 0.2 - 0.16 * Math.sin(Math.PI * t) ; pts.push([xx, yy, 0.03]); }
      var g = tube(pts, function (t) { return 0.012 + 0.004 * Math.abs(Math.sin(t * Math.PI * 22)); }, 8);
      sh0.place(g, marigold, 0, 0, sh0[5] / 2 + 0.01, { name: 'shrine-garland' });
      [-1, 1].forEach(function (s) { sh0.place(tube([[s * (w / 2 + 0.03), h - 0.2, 0.03], [s * (w / 2 + 0.035), h - 0.42, 0.035]], function (t) { return 0.011 + 0.004 * Math.abs(Math.sin(t * Math.PI * 9)); }, 8), marigold2, 0, 0, sh0[5] / 2 + 0.01, {}); });
    })();
    // the other niches: a folded cloth stack, a brass lota and an oil can
    var n1 = niches[1]; [0, 1, 2].forEach(function (q) { n1.place(box(0.26, 0.035, 0.09, { bevel: 0.01 }).rotate(0, q * 7 - 6, 0), q % 2 ? cloth1 : cloth2, 0, q * 0.036, 0.0, {}); });
    var n2 = niches[2]; n2.place(lathe([[0, 0], [0.04, 0], [0.065, 0.05], [0.06, 0.09], [0.03, 0.12], [0.028, 0.14], [0.04, 0.15], [0, 0.15]], 22), brass, -0.07, 0, 0, { name: 'niche-lota' });
    n2.place(cyl(0.035, 0.035, 0.11, 16), iron, 0.08, 0, 0.0, {}); n2.place(tube([[0.08, 0.11, 0], [0.11, 0.14, 0], [0.13, 0.14, 0]], 0.004, 6), iron, 0, 0, 0, {});

    // ---------- floor: individual boards with gaps, nails, cupping, worn traffic lanes
    var boards = []; x = R.x0;
    while (x < R.x1 - 0.05) {
      var bw = Math.min(0.17 + rnd() * 0.06, R.x1 - x); z = R.z0; var first = true;
      while (z < R.z1 - 0.05) { var bl = first ? 0.5 + rnd() * 2.4 : 1.8 + rnd() * 1.4; first = false; bl = Math.min(bl, R.z1 - z); boards.push([x, z, bw, bl, rnd(), rnd(), rnd()]); z += bl; }
      x += bw;
    }
    var floorPaint = function (tintBase) {
      return function (c, w, h, P) {
        var tints = ['#86552f', '#7b4b2b', '#8f5d35', '#774728'];
        for (var s = 0; s < 4; s++) {
          var x0 = s / 4 * w, x1 = (s + 1) / 4 * w; c.fillStyle = tints[s]; c.fillRect(x0, 0, x1 - x0, h);
          c.strokeStyle = 'rgba(52,30,16,0.45)'; c.lineWidth = 1.2;
          for (var g = 0; g < 7; g++) { var gx = x0 + (x1 - x0) * (0.08 + g * 0.14 + (P.rand() - 0.5) * 0.04); c.beginPath(); c.moveTo(gx, 0); c.bezierCurveTo(gx + (P.rand() - 0.5) * 8, h * 0.33, gx + (P.rand() - 0.5) * 8, h * 0.66, gx, h); c.stroke(); }
          for (var kq = 0; kq < 2; kq++) { var kx = x0 + (x1 - x0) * (0.3 + P.rand() * 0.4), ky = h * (0.15 + P.rand() * 0.7); c.fillStyle = 'rgba(60,32,16,0.6)'; c.beginPath(); c.ellipse(kx, ky, 4, 9, 0, 0, 6.3); c.fill(); c.strokeStyle = 'rgba(52,30,16,0.5)'; for (var r = 1; r < 4; r++) { c.beginPath(); c.ellipse(kx, ky, 4 + r * 4, 9 + r * 9, 0, 0, 6.3); c.stroke(); } }
          var eg = c.createLinearGradient(x0, 0, x1, 0); eg.addColorStop(0, 'rgba(30,16,8,0.35)'); eg.addColorStop(0.08, 'rgba(30,16,8,0)'); eg.addColorStop(0.92, 'rgba(30,16,8,0)'); eg.addColorStop(1, 'rgba(30,16,8,0.35)'); c.fillStyle = eg; c.fillRect(x0, 0, x1 - x0, h);
        }
        if (tintBase) { c.fillStyle = tintBase; c.fillRect(0, 0, w, h); }
      };
    };
    var floorMats = [A.mat({ color: '#ffffff', rough: 0.62, outline: 0, texSize: [512, 1024], repeat: 'y', paint: floorPaint(null) }),
      A.mat({ color: '#ffffff', rough: 0.5, outline: 0, texSize: [512, 1024], repeat: 'y', paint: floorPaint('rgba(222,186,136,0.16)') }),
      A.mat({ color: '#ffffff', rough: 0.42, outline: 0, texSize: [512, 1024], repeat: 'y', paint: floorPaint('rgba(232,198,150,0.3)') })];
    function wearAt(px, pz) {
      var wv = 0;
      if (px > -0.35 && px < 1.35) wv += 0.9; // the aisle
      wv += 1.2 * Math.exp(-Math.pow((px + 0.9) / 0.6, 2) - Math.pow((pz - 3.4) / 0.4, 2)); // painter's stool
      wv += 1.1 * Math.exp(-Math.pow((px - 2.0) / 0.9, 2) - Math.pow((pz - 3.75) / 0.35, 2)); // counter front
      wv += 0.9 * Math.exp(-Math.pow((px - 0.0) / 0.8, 2) - Math.pow((pz - 5.6) / 0.5, 2)); // door
      wv += 0.7 * Math.exp(-Math.pow((px + 1.4) / 0.9, 2) - Math.pow((pz + 3.25) / 0.4, 2)); // stage front
      return wv;
    }
    var floorParts = [[], [], []], nails = [];
    var nailG = latheRaw([[0.0042, 0], [0, 0.0016]], 5, { caps: false });
    boards.forEach(function (b) {
      var gw = b[2] - 0.005, gl = b[3] - 0.005, cx = b[0] + b[2] / 2, cz = b[1] + b[3] / 2;
      var g = box(gw, 0.03, gl, { bevel: 0.003 }).rotate(0, 0, (b[5] - 0.5) * 0.5).translate(cx, -0.03 + (b[4] - 0.5) * 0.002, cz);
      var strip = Math.floor(b[6] * 4), off = b[5] * 3;
      planarUV(g, function (px) { return (strip + clamp((px - b[0]) / b[2], 0.02, 0.98)) / 4; }, function (px, py, pz) { return (pz + off) / 3; });
      var wv = wearAt(cx, cz), lvl = wv > 1.0 ? 2 : wv > 0.55 ? 1 : 0;
      floorParts[lvl].push(g);
      [b[1] + 0.035, b[1] + b[3] - 0.035].forEach(function (nz) { if (nz < R.z0 + 0.04 || nz > R.z1 - 0.04) return; [0.28, 0.72].forEach(function (f) { nails.push(nailG.clone().translate(b[0] + b[2] * f, 0.0, nz)); }); });
    });
    floorParts.forEach(function (list, lvl) { A.add(mergeRaw(list), floorMats[lvl], { name: lvl ? 'floor-worn-' + lvl : 'floor', topShadow: true }); });
    var nailAll = mergeRaw(nails); nailAll.lods = [null, new Geom([], [], [], [])]; // nail heads vanish where they would be sub-pixel
    A.add(nailAll, nailMat, { name: 'floor-nails', shadow: false });
    A.add(box(R.x1 - R.x0 + 2 * T, 0.1, R.z1 - R.z0 + 2 * T, { bevel: 0 }), dark, { pos: [0, -0.14, 0], name: 'subfloor' });

    // ---------- roof: planked ceiling, beams with carved brackets, wall plates, joists
    var noTop = { topShadow: false };
    var roofG = box(R.x1 - R.x0 + 2 * T, 0.2, R.z1 - R.z0 + 2 * T, { bevel: 0 });
    planarUV(roofG, function (px) { return px / 1.2; }, function (px, py, pz) { return pz / 1.2; });
    A.add(roofG, ceil, { pos: [0, R.h, 0], name: 'roof', topShadow: false });
    var bracket = extrude([[0, 0], [0.32, 0], [0.32, -0.05], [0.24, -0.07], [0.2, -0.12], [0.12, -0.13], [0.07, -0.2], [0.02, -0.26], [0, -0.26]], 0.1).translate(0, 0, -0.05);
    for (z = R.z0 + 0.75; z < R.z1; z += 1.5) {
      A.add(box(7.0, 0.22, 0.18, { bevel: 0.012 }), timber, { pos: [0, R.beamY - 0.04, z], name: 'beam', topShadow: false });
      A.add(bracket.clone().translate(R.x0, R.beamY - 0.04, z), timber, noTop);
      A.add(bracket.clone().rotate(0, 180, 0).translate(R.x1, R.beamY - 0.04, z), timber, noTop);
    }
    [R.x0 + 0.08, R.x1 - 0.08].forEach(function (px) { A.add(box(0.16, 0.16, 12, { bevel: 0.012 }), timber, { pos: [px, R.beamY - 0.06, 0], topShadow: false }); });
    for (x = R.x0 + 0.35; x < R.x1 - 0.2; x += 0.45) A.add(box(0.07, 0.08, 12, { bevel: 0.006 }), timber, { pos: [x, R.beamY + 0.18, 0], topShadow: false });

    // ---------- door: carved jambs, carved lintel, stone threshold, studded plank leaves
    [-1, 1].forEach(function (s) {
      var jx = s * (Dd.x1 + 0.07);
      A.add(box(0.14, Dd.h + 0.12, T + 0.08, { bevel: 0.01 }), timber, { pos: [jx, 0, R.z1 + T / 2], name: s < 0 ? 'door-jamb-l' : 'door-jamb-r' });
      var rel = relief(0.11, Dd.h + 0.02, 36, vineDepth, { thickness: 0.006 });
      addO(rel, jambMat, { pos: [jx, 0.04, R.z1 + T + 0.04], shadow: false });
      A.add(relief(0.11, Dd.h + 0.02, 28, vineDepth, { thickness: 0.006 }), jambMat, { pos: [jx, 0.04, R.z1 - 0.04], rot: [0, 180, 0] });
    });
    A.add(box(1.5, 0.12, T + 0.1, { bevel: 0.012 }), timber, { pos: [0, Dd.h, R.z1 + T / 2], name: 'door-head' });
    addO(relief(1.6, 0.34, 72, lintelDepth, { thickness: 0.03 }), lintelMat, { pos: [0, Dd.h + 0.14, R.z1 + T + 0.03], name: 'door-lintel-carved', shadow: false });
    addO(box(1.72, 0.045, 0.1, { bevel: 0.008 }), timber, { pos: [0, Dd.h + 0.48, R.z1 + T + 0.04] });
    A.add(box(1.4, 0.14, 0.08, { bevel: 0.01 }), timber, { pos: [0, Dd.h + 0.02, R.z1 - 0.04], name: 'door-lintel-in' });
    A.add(box(1.36, 0.035, T + 0.12, { bevel: 0.008 }), granite, { pos: [0, -0.012, R.z1 + T / 2], name: 'threshold' });
    var studs = [];
    [-1, 1].forEach(function (s) {
      var hg = A.group({ pos: [s * 0.53, 0.025, R.z1 - 0.01], rot: [0, s * -100, 0], name: s < 0 ? 'door-leaf-l' : 'door-leaf-r' });
      for (var p = 0; p < 3; p++) A.add(box(0.163, 2.1, 0.04, { bevel: 0.005 }).translate(-s * (0.085 + p * 0.166), 0, -0.02), wood, { parent: hg });
      [0.25, 1.05, 1.85].forEach(function (y) { A.add(box(0.46, 0.08, 0.025, { bevel: 0.005 }).translate(-s * 0.25, y, -0.052), wood, { parent: hg }); });
      [0.3, 1.8].forEach(function (y) { A.add(box(0.3, 0.035, 0.006, { bevel: 0.002 }).translate(-s * 0.15, y, 0.003), iron, { parent: hg }); A.add(cyl(0.012, 0.012, 0.12, 12).translate(0, y - 0.04, 0), iron, { parent: hg }); });
      for (var r2 = 0; r2 < 5; r2++) for (var c2 = 0; c2 < 3; c2++) studs.push([hg, ellipsoid(0.009, 0.009, 0.006, 8, { y0: 0 }).rotate(90, 0, 0).translate(-s * (0.085 + c2 * 0.166), 0.45 + r2 * 0.32, 0.001)]);
      A.add(tube(Array.from({ length: 17 }, function (_, q) { var a = q / 16 * 6.283; return [-s * 0.42 + Math.cos(a) * 0.045, 1.05 + Math.sin(a) * 0.045, -0.08]; }), 0.006, 8, { closed: true, caps: false }), iron, { parent: hg });
    });
    [0, 1].forEach(function (q) { var list = studs.filter(function (s2, i2) { return (i2 < 15) === !q; }); A.add(merge(list.map(function (s2) { return s2[1]; })), iron, { parent: list[0][0] }); });

    // ---------- window: frame, sill, turned bars, slatted shutters folded back on strap hinges
    var wz = (W.z0 + W.z1) / 2, wh = W.head - W.sill;
    A.add(box(0.32, 0.05, W.z1 - W.z0 + 0.24, { bevel: 0.008 }), wood, { pos: [R.x1 + 0.06, W.sill - 0.05, wz], name: 'window-sill' });
    A.add(box(0.26, 0.1, W.z1 - W.z0 + 0.2, { bevel: 0.01 }), timber, { pos: [R.x1 + 0.1, W.head, wz] });
    [W.z0, W.z1].forEach(function (zz) { A.add(box(0.22, wh, 0.06, { bevel: 0.008 }), timber, { pos: [R.x1 + 0.1, W.sill, zz + (zz === W.z0 ? 0.03 : -0.03)] }); });
    var bar = lathe([[0, 0], [0.03, 0], [0.03, 0.05], [0.021, 0.075], [0.019, 0.4], [0.03, 0.62], [0.021, 0.7], [0.03, 0.78], [0.019, 1.0], [0.021, 1.32], [0.03, 1.35], [0.03, wh], [0, wh]], 16);
    for (i = 1; i <= 5; i++) A.add(bar.clone(), wood, { pos: [R.x1 + 0.1, W.sill, W.z0 + (W.z1 - W.z0) * i / 6], name: 'window-bar' });
    function shutterLeaf(parent, lw, lh, sgn, paintM) {
      [0.025, lw - 0.025].forEach(function (zc) { A.add(box(0.032, lh, 0.05, { bevel: 0.004 }).translate(-0.02, 0, sgn * zc), paintM, { parent: parent }); });
      [0, lh - 0.06, lh / 2 - 0.03].forEach(function (y) { A.add(box(0.032, 0.06, lw - 0.06, { bevel: 0.004 }).translate(-0.02, y, sgn * lw / 2), paintM, { parent: parent }); });
      var slats = [];
      for (var s = 0; s < 14; s++) { var y = 0.09 + s * ((lh - 0.18) / 13); if (Math.abs(y - lh / 2) < 0.05) continue; slats.push(box(0.008, 0.07, lw - 0.1, { bevel: 0.002 }).translate(0, -0.035, 0).rotate(0, 0, 38).translate(-0.02, y, sgn * lw / 2)); }
      A.add(merge(slats), paintM, { parent: parent });
      [0.12, lh - 0.12].forEach(function (y) {
        A.add(box(0.005, 0.028, 0.22, { bevel: 0.0015 }).translate(-0.04, y, sgn * 0.11), iron, { parent: parent });
        A.add(cyl(0.009, 0.009, 0.07, 10).translate(-0.02, y - 0.02, 0), iron, { parent: parent });
      });
      A.add(cyl(0.012, 0.012, 0.03, 12).rotate(0, 0, 90).translate(-0.05, lh / 2, sgn * (lw - 0.04)), brass, { parent: parent });
    }
    [[W.z0 + 0.06, 1], [W.z1 - 0.06, -1]].forEach(function (e) {
      var hg = A.group({ pos: [R.x1 - 0.02, W.sill + 0.02, e[0]], rot: [0, e[1] * -148, 0], name: e[1] > 0 ? 'shutter-s' : 'shutter-n' });
      shutterLeaf(hg, (W.z1 - W.z0) / 2 - 0.07, wh - 0.06, e[1], shutterPaint);
    });

    // ---------- peg rails with everyday things hung up
    function pegRail(wl, u0, u1, y, n, items) {
      var len2 = u1 - u0, g = box(len2, 0.07, 0.03, { bevel: 0.006 }).translate(0, -0.035, 0.015);
      A.add(onWall(g, wl.O, wl.N, (u0 + u1) / 2, y, 0.003), timber, {});
      var pegG = lathe([[0, 0], [0.012, 0], [0.01, 0.06], [0.016, 0.07], [0.012, 0.078], [0, 0.078]], 12).rotate(80, 0, 0);
      var pegs = []; for (var q = 0; q < n; q++) { var uu = u0 + 0.12 + q * (len2 - 0.24) / (n - 1); pegs.push(uu); A.add(onWall(pegG.clone(), wl.O, wl.N, uu, y, 0.03), wood, {}); }
      items.forEach(function (it, q) { if (!it || q >= pegs.length) return; var g2 = it[0](), m = it[1]; A.add(onWall(g2, wl.O, wl.N, pegs[q], y + 0.01, 0.09), m, { name: it[2] || '' }); });
    }
    function bag() { return merge([lathe([[0, -0.36], [0.1, -0.35], [0.13, -0.28], [0.12, -0.12], [0.06, -0.04], [0.02, 0], [0, 0]], 16).scale(1, 1, 0.55), tube([[-0.05, -0.06, 0], [0, 0.015, 0.01], [0.05, -0.06, 0]], 0.006, 6)]); }
    function rope() { return lathe([[0.07, -0.03], [0.11, -0.012], [0.12, 0.03], [0.11, 0.07], [0.07, 0.085], [0.055, 0.03], [0.07, -0.03]], 18, { caps: false }).rotate(90, 0, 0).translate(0, -0.13, 0.03); }
    function apron() { return sheet(0.34, 0.5, 6, 8, function (u, v) { return [0, 0, 0.02 * Math.sin(u * Math.PI) * v]; }).translate(0, 0.0, 0.01); }
    function broom() { return merge([cyl(0.012, 0.012, 0.3, 8).translate(0, -0.32, 0), cyl(0.05, 0.016, 0.24, 12).translate(0, -0.56, 0)]); }
    pegRail(walls.front, 3.5 - 3.3, 3.5 - 1.15, 1.8, 5, [[bag, cloth1, 'peg-bag'], [rope, jute], null, [apron, cloth2], [broom, jute]]);
    pegRail(walls.left, 6 - 3.75, 6 - 2.3, 1.92, 4, [[rope, jute], null, [bag, cloth2], null]);

    // ---------- worktable (anchor-local), with through-tenons, wedges and pegged rails
    var wt = A.group({ at: 'worktable', name: 'worktable' });
    A.add(box(1.8, 0.05, 0.9, { bevel: 0.008 }), top, { parent: wt, pos: [0, 0.73, 0], name: 'worktable-top' });
    [[-0.82, -0.37], [0.82, -0.37], [-0.82, 0.37], [0.82, 0.37]].forEach(function (q) {
      A.add(box(0.075, 0.73, 0.075, { bevel: 0.008 }), wood, { parent: wt, pos: [q[0], 0, q[1]] });
      A.add(box(0.03, 0.05, 0.032, { bevel: 0.004 }), wood, { parent: wt, pos: [q[0] + Math.sign(q[0]) * 0.052, 0.6, q[1]] });
      A.add(box(0.03, 0.04, 0.032, { bevel: 0.004 }), wood, { parent: wt, pos: [q[0] + Math.sign(q[0]) * 0.052, 0.11, q[1]] });
      A.add(box(0.012, 0.045, 0.006, { bevel: 0.001 }), timber, { parent: wt, pos: [q[0] + Math.sign(q[0]) * 0.07, 0.6, q[1] + 0.012] }); // wedge
      A.add(box(0.06, 0.004, 0.06, { bevel: 0.001 }), timber, { parent: wt, pos: [q[0], 0.78, q[1]] }); // tenon end-grain through the top
      A.add(cyl(0.008, 0.008, 0.012, 10).rotate(90, 0, 0), timber, { parent: wt, pos: [q[0], 0.67, q[1] + Math.sign(q[1]) * 0.043] });
      A.add(cyl(0.008, 0.008, 0.012, 10).rotate(90, 0, 0), timber, { parent: wt, pos: [q[0], 0.15, q[1] + Math.sign(q[1]) * 0.043] });
    });
    A.add(box(1.57, 0.1, 0.03, { bevel: 0.005 }), wood, { parent: wt, pos: [0, 0.62, -0.37] }); A.add(box(1.57, 0.1, 0.03, { bevel: 0.005 }), wood, { parent: wt, pos: [0, 0.62, 0.37] });
    A.add(box(0.03, 0.1, 0.67, { bevel: 0.005 }), wood, { parent: wt, pos: [-0.82, 0.62, 0] }); A.add(box(0.03, 0.1, 0.67, { bevel: 0.005 }), wood, { parent: wt, pos: [0.82, 0.62, 0] });
    A.add(box(0.05, 0.05, 0.67, { bevel: 0.005 }), wood, { parent: wt, pos: [-0.82, 0.11, 0] }); A.add(box(0.05, 0.05, 0.67, { bevel: 0.005 }), wood, { parent: wt, pos: [0.82, 0.11, 0] });
    A.add(box(1.57, 0.05, 0.05, { bevel: 0.005 }), wood, { parent: wt, pos: [0, 0.11, -0.37] });
    for (i = 0; i < 6; i++) A.add(box(1.56, 0.018, 0.1, { bevel: 0.003 }), wood, { parent: wt, pos: [0, 0.16, -0.3 + i * 0.12], name: i ? '' : 'worktable-lowshelf' });
    var rk = A.group({ parent: wt, pos: [-0.15, 0.78, -0.37], name: 'tool-rack' });
    A.add(box(1.1, 0.05, 0.07, { bevel: 0.005 }), wood, { parent: rk });
    for (i = 0; i <= 12; i++) A.add(box(0.012, 0.03, 0.07, { bevel: 0.002 }), timber, { parent: rk, pos: [-0.54 + i * 0.09, 0.05, 0] });
    A.add(box(0.035, 0.36, 0.035, { bevel: 0.005 }), wood, { parent: rk, pos: [-0.56, 0, -0.045] }); A.add(box(0.035, 0.36, 0.035, { bevel: 0.005 }), wood, { parent: rk, pos: [0.56, 0, -0.045] });
    A.add(box(1.16, 0.12, 0.018, { bevel: 0.004 }), wood, { parent: rk, pos: [0, 0.22, -0.045] });
    for (i = 0; i < 9; i++) A.add(cyl(0.006, 0.007, 0.06, 8).rotate(90, 0, 0), timber, { parent: rk, pos: [-0.48 + i * 0.12, 0.27, -0.035] });
    var vs = A.group({ parent: wt, pos: [0.86, 0.63, 0.42], name: 'vise' });
    A.add(box(0.07, 0.14, 0.3, { bevel: 0.006 }), wood, { parent: vs, pos: [0.06, 0, 0] });
    A.add(cyl(0.016, 0.016, 0.22, 14).rotate(0, 0, 90).translate(0.2, 0.07, 0), wood, { parent: vs });
    A.add(tube([[0.2, 0.07, -0.13], [0.2, 0.07, 0.13]], 0.009, 8, { smooth: false }), wood, { parent: vs });
    // stools: three splayed legs, rungs, a seat worn pale in the middle
    var seatMat = A.mat({ color: '#ffffff', rough: 0.55, outline: 0.006, texSize: 256, paint: function (c, w, h, P) { P.wash('#9a6a3c', 0.04); for (var q = 0; q < 10; q++) P.stroke([[0, q / 10], [1, q / 10 + 0.02]], 0.004, '#6b4424'); var g = c.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.3, w * 0.4); g.addColorStop(0, 'rgba(230,200,150,0.35)'); g.addColorStop(1, 'rgba(230,200,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
    function stool(o, hgt) {
      var g = A.group(o);
      A.add(lathe([[0, hgt - 0.045], [0.155, hgt - 0.045], [0.17, hgt - 0.03], [0.17, hgt - 0.012], [0.155, hgt], [0, hgt]], 28), seatMat, { parent: g });
      var feet = [];
      for (var q = 0; q < 3; q++) { var a = (q * 120 + (o.twist || 0)) * D2R; feet.push([Math.sin(a), Math.cos(a)]); A.add(tube([[Math.sin(a) * 0.1, hgt - 0.04, Math.cos(a) * 0.1], [Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18]], function (t) { return 0.02 - 0.006 * t; }, 10, { smooth: false }), wood, { parent: g }); A.add(cyl(0.011, 0.011, 0.012, 8), timber, { parent: g, pos: [Math.sin(a) * 0.1, hgt - 0.001, Math.cos(a) * 0.1] }); }
      var rh = hgt * 0.35, rr = 0.1 + 0.08 * (1 - rh / hgt) * 0.98;
      for (q = 0; q < 3; q++) { var f0 = feet[q], f1 = feet[(q + 1) % 3]; A.add(tube([[f0[0] * rr, rh, f0[1] * rr], [f1[0] * rr, rh, f1[1] * rr]], 0.009, 8, { smooth: false }), wood, { parent: g }); }
      return g;
    }
    stool({ at: 'stool', name: 'stool' }, 0.45);
    stool({ pos: [-0.45, 0, -3.25], name: 'stool-2', twist: 40 }, 0.34);

    // ---------- shelves (local x along wall, +z toward room, wall at z=-0.2)
    var shv = A.group({ at: 'shelves', name: 'shelves' });
    [-1.2, 1.2].forEach(function (sx) { A.add(box(0.03, 2.0, 0.4, { bevel: 0.006 }), wood, { parent: shv, pos: [sx, 0, 0] }); A.add(box(0.05, 0.08, 0.42, { bevel: 0.006 }), timber, { parent: shv, pos: [sx, 0, 0.005] }); });
    A.add(box(2.46, 0.035, 0.43, { bevel: 0.008 }), wood, { parent: shv, pos: [0, 2.0, 0] });
    A.add(box(2.5, 0.05, 0.08, { bevel: 0.008 }), timber, { parent: shv, pos: [0, 2.035, 0.18] }); // crown
    A.add(box(2.37, 1.95, 0.012, { bevel: 0.002 }), wood, { parent: shv, pos: [0, 0.05, -0.19], name: 'shelves-back' });
    var brk = extrude([[0, 0], [0.19, 0], [0.19, -0.03], [0.05, -0.16], [0, -0.16]], 0.025).translate(0, 0, -0.0125).rotate(0, -90, 0);
    [0.40, 0.85, 1.30, 1.75].forEach(function (y, si) {
      A.add(box(2.37, 0.025, 0.38, { bevel: 0.004 }), wood, { parent: shv, pos: [0, y - 0.025, 0], name: 'shelf' + si });
      A.add(box(2.37, 0.04, 0.02, { bevel: 0.004 }), timber, { parent: shv, pos: [0, y - 0.04, 0.19] });
      [-0.6, 0.6].forEach(function (bx) { A.add(brk.clone(), timber, { parent: shv, pos: [bx, y - 0.025, -0.19] }); });
    });
    A.add(box(2.37, 0.08, 0.02, { bevel: 0.004 }), timber, { parent: shv, pos: [0, 0, 0.18] });

    // ---------- storyteller stage
    var sg = A.group({ at: 'stage', name: 'stage' });
    var deck = A.mat({ color: '#ffffff', rough: 0.66, outline: 0.005, paint: grainPaint('#a3713f', '#6e4626', 18) });
    for (i = 0; i < 8; i++) A.add(box(0.298, 0.04, 1.2, { bevel: 0.005 }), deck, { parent: sg, pos: [-1.05 + i * 0.3, 0.28, 0] });
    A.add(box(2.44, 0.035, 0.05, { bevel: 0.008 }), timber, { parent: sg, pos: [0, 0.285, 0.6] }); // nosing
    A.add(box(2.36, 0.01, 1.16, { bevel: 0 }), dark, { parent: sg, pos: [0, 0.005, 0] });
    [-1.15, 0, 1.15].forEach(function (x2) { [-0.55, 0.55].forEach(function (z2) { A.add(box(0.07, 0.28, 0.07, { bevel: 0.006 }), wood, { parent: sg, pos: [x2, 0, z2] }); }); });
    A.add(box(2.4, 0.28, 0.025, { bevel: 0.004 }), wood, { parent: sg, pos: [0, 0, -0.59] });
    A.add(box(0.025, 0.28, 1.2, { bevel: 0.004 }), wood, { parent: sg, pos: [-1.19, 0, 0] }); A.add(box(0.025, 0.28, 1.2, { bevel: 0.004 }), wood, { parent: sg, pos: [1.19, 0, 0] });
    A.add(box(2.42, 0.07, 0.03, { bevel: 0.005 }), skirt, { parent: sg, pos: [0, 0.21, 0.61], name: 'stage-skirt' });
    A.add(box(0.5, 0.14, 0.3, { bevel: 0.01 }), wood, { parent: sg, pos: [0.6, 0, 0.78], name: 'stage-step' });
    [-1.1, 1.1].forEach(function (x2) { var pg = lathe([[0, 0], [0.045, 0], [0.045, 0.06], [0.032, 0.09], [0.03, 2.2], [0.04, 2.25], [0.04, 2.3], [0, 2.3]], 16); planarUV(pg, function (a, b, c2) { return 0.5 + Math.atan2(a, c2) / 6.283; }, function (a, b) { return b / 2.3; }); A.add(pg, postPaint, { parent: sg, pos: [x2, 0.32, -0.5] }); });
    A.add(tube([[-1.15, 2.55, -0.5], [1.15, 2.55, -0.5]], 0.024, 12, { smooth: false }), wood, { parent: sg, name: 'stage-rail' });

    // ---------- back-wall scroll rail, map board, mask battens
    var sw = A.group({ at: 'scrollwall', name: 'scrollwall' });
    A.add(tube([[-3.2, 3.0, 0.1], [3.2, 3.0, 0.1]], 0.022, 12, { smooth: false }), wood, { parent: sw, name: 'scroll-rail' });
    [-3.0, -1.0, 1.0, 3.0].forEach(function (x2) { A.add(box(0.035, 0.05, 0.12, { bevel: 0.004 }), iron, { parent: sw, pos: [x2, 2.96, 0.06] }); A.add(tube(Array.from({ length: 13 }, function (_, q) { var a = q / 12 * 6.283; return [x2, 3.0 + Math.sin(a) * 0.03, 0.1 + Math.cos(a) * 0.03]; }), 0.005, 6, { closed: true, caps: false }), iron, { parent: sw }); });
    var mw = A.group({ at: 'mapwall', name: 'mapwall' });
    A.add(box(1.7, 1.5, 0.025, { bevel: 0.004 }), wood, { parent: mw, pos: [0, 0.95, 0] });
    [[0, 0.93, 1.78, 0.05], [0, 2.43, 1.78, 0.05]].forEach(function (f) { A.add(box(f[2], f[3], 0.05, { bevel: 0.006 }), timber, { parent: mw, pos: [f[0], f[1], 0.012] }); });
    [-0.88, 0.88].forEach(function (x2) { A.add(box(0.05, 1.55, 0.05, { bevel: 0.006 }), timber, { parent: mw, pos: [x2, 0.93, 0.012] }); });
    var mk = A.group({ at: 'maskwall', name: 'maskwall' });
    [1.2, 1.75, 2.3].forEach(function (y) {
      A.add(box(2.2, 0.06, 0.03, { bevel: 0.005 }), wood, { parent: mk, pos: [0, y - 0.03, 0.02] });
      for (var px = -0.9; px <= 0.91; px += 0.45) A.add(lathe([[0, 0], [0.013, 0], [0.011, 0.06], [0.018, 0.07], [0, 0.075]], 12).rotate(90, 0, 0), timber, { parent: mk, pos: [px, y + 0.05, 0.035] });
    });

    // ---------- dispatch counter (local +z faces the room)
    var ct = A.group({ at: 'counter', name: 'counter' });
    A.add(box(1.7, 0.86, 0.52, { bevel: 0.008 }), wood, { parent: ct, pos: [0, 0.06, 0] });
    A.add(box(1.72, 0.06, 0.5, { bevel: 0.006 }), dark, { parent: ct, pos: [0, 0, 0] });
    A.add(box(1.84, 0.05, 0.62, { bevel: 0.01 }), top, { parent: ct, pos: [0, 0.9, 0], name: 'counter-top' });
    [-0.86, 0.86].forEach(function (px) { A.add(box(0.04, 0.84, 0.56, { bevel: 0.006 }), timber, { parent: ct, pos: [px, 0.06, 0] }); });
    [-0.56, 0, 0.56].forEach(function (px) {
      A.add(box(0.5, 0.44, 0.02, { bevel: 0.006 }), panel, { parent: ct, pos: [px, 0.14, 0.265] });
      A.add(box(0.5, 0.17, 0.025, { bevel: 0.006 }), wood, { parent: ct, pos: [px, 0.66, 0.268] });
      A.add(lathe([[0, 0], [0.012, 0], [0.016, 0.012], [0.01, 0.022], [0, 0.024]], 12).rotate(90, 0, 0), brass, { parent: ct, pos: [px, 0.745, 0.28] });
    });
    // chest: painted panels, iron straps, feet, lock plate
    var ch = A.group({ at: 'chest', name: 'chest' });
    A.add(box(0.9, 0.4, 0.5, { bevel: 0.008 }), wood, { parent: ch, pos: [0, 0.04, 0] });
    A.add(box(0.84, 0.3, 0.008, { bevel: 0.002 }), chestPanel, { parent: ch, pos: [0, 0.09, 0.252] });
    A.add(box(0.94, 0.06, 0.54, { bevel: 0.008 }), top, { parent: ch, pos: [0, 0.44, 0], name: 'chest-lid' });
    [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]].forEach(function (q) { A.add(box(0.08, 0.04, 0.08, { bevel: 0.006 }), timber, { parent: ch, pos: [q[0], 0, q[1]] }); });
    [-0.3, 0.3].forEach(function (px) { A.add(box(0.04, 0.465, 0.545, { bevel: 0.002 }), iron, { parent: ch, pos: [px, 0.039, 0] }); });
    A.add(box(0.06, 0.1, 0.012, { bevel: 0.002 }), brass, { parent: ch, pos: [0, 0.36, 0.26] });
    [-0.46, 0.46].forEach(function (px) { A.add(tube([[px, 0.28, -0.07], [px + Math.sign(px) * 0.04, 0.3, 0], [px, 0.28, 0.07]], 0.007, 8), iron, { parent: ch }); });

    // ---------- hanging lamp over the worktable
    var lp = A.group({ pos: [-0.9, 0, 2.6], name: 'lamp' });
    A.add(tube([[0, R.h, 0], [0, 2.32, 0]], 0.005, 6, { smooth: false }), iron, { parent: lp });
    A.add(lathe([[0.02, 0.18], [0.06, 0.15], [0.16, 0.02], [0.17, 0], [0.165, 0], [0.155, 0.02], [0.05, 0.15], [0.015, 0.17]], 32, { caps: false }), lampMat, { parent: lp, pos: [0, 2.16, 0] });
    A.add(ellipsoid(0.035, 0.045, 0.035, 14), bulb, { parent: lp, pos: [0, 2.17, 0], shadow: false });

    // ======================================================= exterior shell (drawn only outside)
    var FZ = R.z1 + T; // facade plane
    var fac = wallFace({ O: [R.x0 - T, 0, FZ], N: [0, 0, 1], W: R.x1 - R.x0 + 2 * T, H: FH, holes: [[(Dd.x0 - 0.07) - (R.x0 - T), 0, (Dd.x1 + 0.07) - (R.x0 - T), Dd.h + 0.12]], u0: 12.4, texH: FH, amp: 0.009, seed: 7.7 });
    addO(fac, facade, { name: 'facade', shadow: false });
    // plinth band, quoins, cornice and parapet coping
    [[R.x0 - T - 0.01, Dd.x0 - 0.07], [Dd.x1 + 0.07, R.x1 + T + 0.01]].forEach(function (s) {
      var g = box(s[1] - s[0], 0.44, 0.06, { bevel: 0.01 }); planarUV(g, function (px) { return px / 2; }, function (px, py) { return py / 0.44; });
      addO(g.translate((s[0] + s[1]) / 2, 0, FZ + 0.03), oxide, { name: 'plinth' });
    });
    var quoin = A.mat({ color: '#ffffff', rough: 0.85, outline: 0.003, texSize: [128, 1024], paint: function (c, w, h, P) {
      P.wash('#eadcbc', 0.02); P.fill([[0, 0], [0.16, 0], [0.16, 1], [0, 1]], VERM); P.fill([[0.84, 0], [1, 0], [1, 1], [0.84, 1]], VERM);
      for (var q = 0; q < 12; q++) { var y0 = 0.14 + q * 0.065, lz = [[0.5, y0], [0.68, y0 + 0.022], [0.5, y0 + 0.044], [0.32, y0 + 0.022]]; P.fill(lz, q % 2 ? GOLD : INDIGO); P.ink(lz, 0.02); }
      P.stroke([[0.16, 0], [0.16, 1]], 0.03, INK); P.stroke([[0.84, 0], [0.84, 1]], 0.03, INK);
    } });
    [-1, 1].forEach(function (s) {
      addO(box(0.32, FH - 0.44, 0.05, { bevel: 0.008 }).translate(s * (R.x1 + T - 0.16), 0.44, FZ + 0.025), quoin, {});
      addO(box(0.05, FH - 0.44, 0.34, { bevel: 0.008 }).translate(s * (R.x1 + T + 0.025), 0.44, FZ - 0.12), quoin, {});
    });
    addO(box(R.x1 - R.x0 + 2 * T + 0.24, 0.09, 0.36, { bevel: 0.015 }), stone, { pos: [0, FH, FZ - 0.08], name: 'parapet-coping' });
    addO(box(R.x1 - R.x0 + 2 * T + 0.12, 0.07, 0.12, { bevel: 0.01 }), stone, { pos: [0, FH - 0.32, FZ + 0.06] });
    addO(box(R.x1 - R.x0 + 2 * T + 0.16, 0.05, 0.08, { bevel: 0.01 }), oxide, { pos: [0, FH - 0.25, FZ + 0.04] });
    // chajja: a thin stone sunshade over the door on carved brackets
    addO(box(2.1, 0.07, 0.56, { bevel: 0.012 }), stone, { pos: [0, 2.95, FZ + 0.28], name: 'chajja' });
    addO(box(2.0, 0.025, 0.5, { bevel: 0.006 }), oxide, { pos: [0, 2.925, FZ + 0.26] });
    var cb = extrude([[0, 0], [0.42, 0], [0.4, -0.04], [0.3, -0.07], [0.22, -0.13], [0.12, -0.17], [0.05, -0.3], [0, -0.32]], 0.07).translate(0, 0, -0.035).rotate(0, -90, 0);
    [-0.85, 0.85].forEach(function (bx) { addO(cb.clone().translate(bx, 2.95, FZ), timber, {}); });
    // blind window (left of the door): recessed frame with closed slatted shutters
    var bwx = -2.3, bwy = 1.3, bww = 0.9, bwh = 1.05;
    addO(box(bww + 0.16, 0.08, 0.14, { bevel: 0.01 }).translate(bwx, bwy - 0.08, FZ + 0.05), stone, {});
    addO(box(bww + 0.2, 0.1, 0.1, { bevel: 0.01 }).translate(bwx, bwy + bwh, FZ + 0.04), timber, {});
    [-1, 1].forEach(function (s) { addO(box(0.08, bwh, 0.09, { bevel: 0.008 }).translate(bwx + s * (bww / 2 + 0.04), bwy, FZ + 0.035), timber, {}); });
    var bl = A.group({ parent: outside, pos: [bwx - bww / 2, bwy + 0.01, FZ + 0.03], rot: [0, -90, 0], static: true, outside: true });
    shutterLeaf(bl, bww / 2 - 0.01, bwh - 0.02, -1, shutterPaintOut);
    var br = A.group({ parent: outside, pos: [bwx + bww / 2, bwy + 0.01, FZ + 0.03], rot: [0, -90, 0], static: true, outside: true });
    shutterLeaf(br, bww / 2 - 0.01, bwh - 0.02, 1, shutterPaintOut);
    addO(cyl(0.022, 0.022, 0.012, 12).rotate(90, 0, 0).translate(bwx, bwy + bwh / 2, FZ + 0.08), brass, {});
    // painted arch over the blind window
    var arch = []; for (i = 0; i <= 20; i++) { var a = i / 20 * Math.PI; arch.push([bwx + Math.cos(a) * (bww / 2 + 0.1), bwy + bwh + 0.1 + Math.sin(a) * 0.32, FZ + 0.012]); }
    addO(tube(arch, 0.018, 6, { smooth: false }), lampMat, {});
    addO(tube(arch.map(function (p) { return [bwx + (p[0] - bwx) * 0.86, bwy + bwh + 0.1 + (p[1] - bwy - bwh - 0.1) * 0.75, p[2]]; }), 0.01, 6, { smooth: false }), A.mat({ color: VERM, rough: 0.8, outline: 0.002 }), {});
    // stone step in front of the threshold
    addO(box(1.9, 0.06, 0.42, { bevel: 0.012 }), granite, { pos: [0, -0.045, FZ + 0.24], name: 'step' });
    // packed-earth courtyard, gently uneven, meeting the lane edge to edge at z=12.2
    var cy = grid(48, 24, function (u, v) { // v runs from the lane (z=12.2) to the facade so the surface faces up
      var px = -6 + u * 12, pz = R.z1 + T + (1 - v) * 6, e = Math.min(u, 1 - u, v, 1 - v);
      return [px, -0.02 + 0.012 * smooth(e * 10) * (Math.sin(px * 1.3 + pz * 0.7) * 0.6 + Math.sin(px * 3.1 - pz * 2.3) * 0.4) * (Math.abs(px) < 0.9 ? 0.3 : 1), pz];
    });
    rawNormals(cy, true);
    addO(cy, earth, { name: 'courtyard', shadow: false });
    // side boundary walls with coping; neighbours' houses rise behind them
    [-1, 1].forEach(function (s) {
      var wg = box(0.3, 2.1, 6.0, { bevel: 0.01 }); planarUV(wg, function (px, py, pz, nx) { return (Math.abs(nx) > 0.5 ? pz : px) / 2; }, function (px, py) { return py / 2.1; });
      addO(wg.translate(s * 5.85, 0, R.z1 + T + 3), lowWall, { name: s < 0 ? 'court-wall-l' : 'court-wall-r' });
      addO(box(0.42, 0.08, 6.1, { bevel: 0.015 }), stone, { pos: [s * 5.85, 2.1, R.z1 + T + 3.0] });
      var ng = box(3.2, s < 0 ? 3.3 : 3.0, 9, { bevel: 0.01 }); planarUV(ng, function (px, py, pz, nx) { return (Math.abs(nx) > 0.5 ? pz : px) / 2; }, function (px, py) { return py / FH; });
      addO(ng.translate(s * 7.9, 0, 6.6), facade, { name: s < 0 ? 'neighbour-l' : 'neighbour-r', shadow: false });
      addO(box(3.4, 0.1, 9.2, { bevel: 0.015 }), stone, { pos: [s * 7.9, s < 0 ? 3.3 : 3.0, 6.6], shadow: false });
    });
    sc.staticDefault = false;
  }
  // ------------------------------------------------------------------ registry
  var DEFINES = [], MOUNTS = [];
  function define(fn) { DEFINES.push(fn); MOUNTS.forEach(function (m) { m._runDefine(fn); }); }

  // ------------------------------------------------------------------ shaders
  var MAIN_VS = '#version 300 es\nprecision highp float;precision highp int;invariant gl_Position;\n' +
    'layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec2 aUV;layout(location=4) in uint aMat;\n' +
    'uniform mat4 uModel,uVP;uniform mat3 uNM;uniform highp sampler2D uMatTex;\n' +
    'out vec3 vW;out vec3 vN;out vec2 vUV;flat out vec4 vC;flat out vec4 vE;flat out vec4 vA;flat out vec4 vF;\n' +
    'void main(){int m=int(aMat);ivec2 b=ivec2((m&255)*4,m>>8);vC=texelFetch(uMatTex,b,0);vE=texelFetch(uMatTex,b+ivec2(1,0),0);vA=texelFetch(uMatTex,b+ivec2(2,0),0);vF=texelFetch(uMatTex,b+ivec2(3,0),0);\n' +
    ' vec4 w=uModel*vec4(aPos,1.);vW=w.xyz;vN=uNM*aNor;vUV=aUV;gl_Position=uVP*w;}';
  var MAIN_FS = 'precision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler2DArray;\n' +
    'in vec3 vW;in vec3 vN;in vec2 vUV;flat in vec4 vC;flat in vec4 vE;flat in vec4 vA;flat in vec4 vF;out vec4 o;\n' +
    'uniform sampler2DArray uAtlas;uniform float uPage;uniform sampler2DShadow uSunSM,uWideSM,uTopSM;uniform mat4 uSunVP,uWideVP,uTopVP;uniform vec3 uTx;uniform float uWideOn;\n' +
    'uniform vec3 uSunDir,uTopDir,uSunCol,uTopCol,uSkyCol,uGndCol,uLampPos,uLampCol,uFillPos,uFillCol,uWinPos,uWinCol,uCam,uRoomMin,uRoomMax,uHaze;uniform float uExposure,uShaft;\n' +
    'uniform mat3 uBeamM[2];uniform vec3 uBeamO[2];uniform float uBeamS[2];\n' +
    'const vec2 PD[8]=vec2[](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893));\n' +
    'const vec2 P5[5]=vec2[](vec2(0.),vec2(-.78,-.42),vec2(.78,.42),vec2(-.42,.78),vec2(.42,-.78));\n' +
    'float pcf(sampler2DShadow s,vec3 q,float r,float bias){float a=0.;for(int i=0;i<5;i++)a+=texture(s,vec3(q.xy+P5[i]*r,q.z-bias));return a*.2;}\n' +
    // 9 bilinear compare taps = a smooth 5x5-texel tent (no noise, no banding); t = texel size of the kernel grid
    'float pcf9(sampler2DShadow s,vec3 q,float t,float bias){vec2 uv=q.xy/t,b=floor(uv+.5),f=uv+.5-b;b=(b-.5)*t;float z=q.z-bias;\n' +
    ' vec3 w0=vec3(4.-3.*f.x,7.,1.+3.*f.x),w1=vec3(4.-3.*f.y,7.,1.+3.*f.y);vec3 o0=vec3((3.-2.*f.x)/w0.x-2.,(3.+f.x)/7.,f.x/w0.z+2.),o1=vec3((3.-2.*f.y)/w1.x-2.,(3.+f.y)/7.,f.y/w1.z+2.);\n' +
    ' float a=0.;for(int j=0;j<3;j++)for(int i=0;i<3;i++)a+=w0[i]*w1[j]*texture(s,vec3(b+vec2(o0[i],o1[j])*t,z));return a/144.;}\n' +
    'bool outQ(vec3 q){return q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.;}\n' +
    // Character focus maps: a tight light-space map around the painter only (he is left out of the room maps).
    // Sun: contact-hardening. A blocker search on raw depth gives the light-direction gap between blocker and
    // receiver; the tent kernel widens with it (fixed taps, no rotation noise). uFocTx: 1/res, m per texel, depth range m.
    'uniform sampler2DShadow uFocSM,uFocTopSM;uniform highp sampler2D uFocD;uniform mat4 uFocVP,uFocTopVP;uniform vec4 uFocTx,uFocTopTx;uniform float uFocOn;\n' +
    'const vec2 PV[12]=vec2[](vec2(.18,.08),vec2(-.27,.29),vec2(-.06,-.48),vec2(.5,-.17),vec2(-.6,-.22),vec2(.4,.6),vec2(-.42,.68),vec2(.83,.21),vec2(-.88,.3),vec2(.15,-.92),vec2(.78,-.62),vec2(-.62,-.79));\n' +
    // cost control: 4 compare taps at the widest kernel first; all lit (most pixels) or all dark (umbra) exits early
    'float focusSun(vec3 n,float c){if(uFocOn<.5||abs(uFocTx.w-1.)<.5)return 1.;vec3 p=vW+n*(uFocTx.y*1.6+.006*(1.-c));vec4 q4=uFocVP*vec4(p,1.);vec3 q=q4.xyz*.5+.5;if(outQ(q))return 1.;\n' +
    // (kept small on purpose: a long shader lowers occupancy for every pixel on integrated GPUs)
    ' float t=uFocTx.x,e=0.;for(int i=1;i<5;i++)e+=texture(uFocSM,vec3(q.xy+P5[i]*t*5.,q.z-.00025));\n' +
    ' float d=texture(uFocD,q.xy).r;bool b=d<q.z-.0003;if(e>3.995&&!b)return 1.;\n' +
    // blocker → receiver gap from the centre texel when it is shaded, else a mid value (penumbra rim)
    ' float r=clamp((b?(q.z-d)*uFocTx.z:.25)*.017/uFocTx.y,1.,6.);return pcf9(uFocSM,q,t*r*.7,.00025);}\n' +
    'uniform float uTent;\n' +
    // the room (static) term first: where the room already shades the point (most of the interior), the
    // painter's own map is never read
    'float sunShadow(vec3 n,float c){vec3 p=vW+n*(.004+.022*(1.-c));float r=1.;\n' +
    ' if(all(greaterThan(p,uRoomMin-vec3(.3)))&&all(lessThan(p,uRoomMax+vec3(.3)))){vec4 q4=uSunVP*vec4(p,1.);vec3 q=q4.xyz*.5+.5;if(!outQ(q))r=uTent>.5?pcf9(uSunSM,q,uTx.x,.0006):pcf(uSunSM,q,uTx.x*1.6,.0006);}\n' +
    ' else if(uWideOn>.5){vec4 q4=uWideVP*vec4(p,1.);vec3 q=q4.xyz*.5+.5;if(!outQ(q))r=uTent>.5?pcf9(uWideSM,q,uTx.y*.9,.0008):pcf(uWideSM,q,uTx.y*1.3,.0008);}\n' +
    ' return r<.02?r:r*focusSun(n,c);}\n' +
    // x: broad sky occlusion (0..1 lit); y: contact term, 1 = nothing close above (uContact = top-map depth of 0.3 m)
    'uniform float uContact;\n' +
    'vec2 topShadow(vec3 n){vec3 p=vW+n*.012;vec4 q4=uTopVP*vec4(p,1.);vec3 q=q4.xyz*.5+.5;if(outQ(q))return vec2(1.);float a=0.,b=0.;\n' +
    ' for(int i=0;i<4;i++)a+=texture(uTopSM,vec3(q.xy+PD[i*2]*uTx.z*5.,q.z-.0012));\n' +
    ' if(n.y>.35&&a<3.999){for(int i=0;i<4;i++)b+=texture(uTopSM,vec3(q.xy+PD[i*2]*uTx.z*5.,q.z-uContact));}else b=a;return vec2(a*.25,1.-max(b-a,0.)*.25);}\n' +
    // the painter's own sky occlusion and contact darkening (feet, chair legs, hands on the bench): 8 taps, ~3 cm
    // and ~1 cm radii, so the contact is defined under a sole yet stays soft. uFocTopTx: 1/res, tap radius, contact depth
    'vec2 focusTop(vec3 n){if(uFocOn<.5||uFocTx.w>1.5)return vec2(1.);vec3 p=vW+n*.006;vec4 q4=uFocTopVP*vec4(p,1.);vec3 q=q4.xyz*.5+.5;if(outQ(q))return vec2(1.);\n' +
    ' float a=0.,b=0.;for(int i=0;i<4;i++){a+=texture(uFocTopSM,vec3(q.xy+PD[i*2]*uFocTopTx.y,q.z-.0008));}\n' +
    ' if(a>3.995)return vec2(1.);if(n.y>.35){for(int i=0;i<4;i++)b+=texture(uFocTopSM,vec3(q.xy+PD[i*2]*uFocTopTx.y,q.z-uFocTopTx.z));}else b=a;\n' +
    ' return vec2(a*.25,1.-max(b-a,0.)*.25);}\n' +
    'float roomAO(vec3 p,vec3 n){if(any(lessThan(p,uRoomMin-.06))||any(greaterThan(p,uRoomMax+.06)))return 1.;vec3 a=p-uRoomMin,b=uRoomMax-p,m=1.-abs(n);\n' +
    ' float ao=1.;ao*=1.-.42*(1.-smoothstep(0.,.75,a.x))*m.x;ao*=1.-.42*(1.-smoothstep(0.,.75,b.x))*m.x;ao*=1.-.42*(1.-smoothstep(0.,.75,a.z))*m.z;ao*=1.-.42*(1.-smoothstep(0.,.75,b.z))*m.z;\n' +
    ' ao*=1.-.45*(1.-smoothstep(0.,.55,a.y))*m.y;ao*=1.-.35*(1.-smoothstep(0.,.7,b.y))*m.y;return ao;}\n' +
    'float beam(int i,vec3 ro,vec3 rd,float L){mat3 M=uBeamM[i];vec3 c0=M*(ro-uBeamO[i]),c1=M*rd,hi=vec3(1.,1.,uBeamS[i]);\n' +
    ' vec3 iv=1./(c1+vec3(1e-7)),t0=-c0*iv,t1=(hi-c0)*iv,tn=min(t0,t1),tf=max(t0,t1);float a=max(max(tn.x,tn.y),max(tn.z,0.)),b=min(min(tf.x,tf.y),min(tf.z,1.));if(b<=a)return 0.;\n' +
    ' vec3 m=c0+c1*(a+b)*.5;float e=smoothstep(0.,.12,m.x)*smoothstep(0.,.12,1.-m.x)*smoothstep(0.,.12,m.y)*smoothstep(0.,.12,1.-m.y)*(1.-.55*clamp(m.z/hi.z,0.,1.));\n' +
    ' float v=0.;for(int k=0;k<2;k++){vec3 p=ro+rd*mix(a,b,.3+.4*float(k));vec4 q4=uSunVP*vec4(p,1.);vec3 q=q4.xyz*.5+.5;v+=texture(uSunSM,vec3(q.xy,q.z-.002));}\n' +
    ' return (b-a)*L*v*.5*e;}\n' +
    'vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}\n' +
    'void main(){vec2 uv=vUV,dx=dFdx(uv),dy=dFdy(uv);int rep=int(vF.y+.5);\n' +
    ' vec2 f=vec2((rep&1)!=0?fract(uv.x):clamp(uv.x,0.,1.),(rep&2)!=0?fract(uv.y):clamp(uv.y,0.,1.));\n' +
    ' vec2 at=vec2(vA.x+f.x*vA.z,vA.y+(1.-f.y)*vA.w),gx=vec2(dx.x*vA.z,-dx.y*vA.w),gy=vec2(dy.x*vA.z,-dy.y*vA.w);\n' +
    ' float rho=max(length(gx),length(gy))*uPage,lim=exp2(vF.w);if(rho>lim){float k=lim/rho;gx*=k;gy*=k;}\n' +
    ' vec4 t=textureGrad(uAtlas,vec3(at,vF.x),gx,gy);\n' +
    '#ifdef ALPHA\n if(t.a<vF.z)discard;\n#endif\n' +
    ' vec3 alb=vC.rgb*t.rgb;float rough=vC.a,metal=vE.a;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(uCam-vW);\n' +
    ' float nl=dot(n,uSunDir);float sS=nl>0.?sunShadow(n,nl):0.;vec2 tsh=topShadow(n)*focusTop(n);float sT=tsh.x;float flatUp=smoothstep(.35,.9,n.y);float ct=mix(1.,tsh.y,flatUp);\n' +
    ' float rao=roomAO(vW,n);vec3 hemi=mix(uGndCol,uSkyCol,n.y*.5+.5);float ao=mix(.5,1.,sT)*mix(.42,1.,ct)*rao;\n' +
    ' vec3 lv=uLampPos-vW;float ld=length(lv);vec3 ll=lv/ld;\n' +
    ' vec3 diff=hemi*ao+uSunCol*max(nl,0.)*sS+uTopCol*max(dot(n,uTopDir),0.)*sT*rao+uLampCol*max(dot(n,ll),0.)/(1.+ld*ld*1.4)*rao;\n' +
    ' vec3 fv=uFillPos-vW;float fd=length(fv);diff+=uFillCol*(max(dot(n,fv/fd),0.)*.8+.2)/(1.+fd*fd*.22)*rao*mix(.6,1.,sT)*mix(.55,1.,ct);\n' +
    ' vec3 wv=uWinPos-vW;float wd=length(wv);float inr=step(vW.z,uRoomMax.z+.05)*step(vW.x,uRoomMax.x+.05);diff+=uWinCol*(max(dot(n,wv/wd),0.)*.9+.1)/(1.+wd*wd*.05)*rao*mix(.6,1.,sT)*mix(.6,1.,ct)*inr;\n' +
    ' diff*=mix(.6,1.,ct);\n' +
    ' vec3 h=normalize(uSunDir+v);float shin=mix(90.,6.,rough);float sp=pow(max(dot(n,h),0.),shin)*(1.-rough)*.6*sS;\n' +
    ' vec3 h2=normalize(ll+v);float sp2=pow(max(dot(n,h2),0.),shin)*(1.-rough)*.4/(1.+ld*ld);\n' +
    ' vec3 F0=mix(vec3(.04),alb,metal);vec3 col=alb*(1.-metal*.7)*diff+(uSunCol*sp+uLampCol*sp2)*F0*4.+vE.rgb;\n' +
    ' if(uShaft>0.){vec3 rd=vW-uCam;float L=length(rd);float s=beam(0,uCam,rd,L)+beam(1,uCam,rd,L);\n' +
    '  if(s>0.){vec3 r=rd/L;float ph=.25+1.6*pow(max(dot(r,uSunDir),0.),5.)+.25*pow(max(-dot(r,uSunDir),0.),2.);col+=uSunCol*vec3(1.,.93,.8)*s*ph*uShaft;}}\n' +
    ' if(vW.z>uRoomMax.z+.3){float d=length(vW-uCam);col=mix(col,uHaze,1.-exp(-max(d-7.,0.)*.035));}\n' +
    ' col=aces(col*uExposure);o=vec4(pow(col,vec3(1./2.2)),1.);\n' +
    ' if(uFocOn>1.5){vec4 q4=uFocVP*vec4(vW,1.);vec3 q=q4.xyz*.5+.5;float d=texture(uFocD,q.xy).r;o=vec4(focusSun(n,max(nl,.05)),outQ(q)?0.:1.,d<q.z-.0003?1.:0.,1.);}}';
  var INK_VS = '#version 300 es\nlayout(location=0) in vec3 aPos;layout(location=3) in vec3 aHull;uniform mat4 uModel,uVP;uniform mat3 uNM;uniform float uHullScale;\n' +
    'void main(){vec4 w=uModel*vec4(aPos,1.);vec3 h=uNM*aHull;float hl=length(h);if(hl>1e-7)w.xyz+=h/hl*length(aHull)*uHullScale;gl_Position=uVP*w;}';
  var INK_FS = '#version 300 es\nprecision mediump float;uniform vec3 uInk;out vec4 o;void main(){o=vec4(uInk,1.);}';
  var DEPTH_VS = '#version 300 es\nlayout(location=0) in vec3 aPos;uniform mat4 uModel,uVP;void main(){gl_Position=uVP*uModel*vec4(aPos,1.);}';
  // depth pre-pass: same position expression as MAIN_VS and invariant, so the colour pass tests LEQUAL and shades each pixel once
  var PRE_VS = '#version 300 es\nprecision highp float;invariant gl_Position;layout(location=0) in vec3 aPos;uniform mat4 uModel,uVP;void main(){vec4 w=uModel*vec4(aPos,1.);gl_Position=uVP*w;}';
  var DEPTH_FS = '#version 300 es\nprecision mediump float;void main(){}';
  // The prepass targets the colour framebuffer even with colour writes masked off;
  // WebGL still requires an output for its active colour attachment.
  var PRE_FS = '#version 300 es\nprecision mediump float;out vec4 o;void main(){o=vec4(0.);}';
  var SKY_VS = '#version 300 es\nout vec2 vP;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vP=p;gl_Position=vec4(p,1.,1.);}';
  var SKY_FS = '#version 300 es\nprecision highp float;in vec2 vP;out vec4 o;uniform mat4 uInvVP;uniform vec3 uCam;\n' +
    'void main(){vec4 w=uInvVP*vec4(vP,1.,1.);vec3 d=normalize(w.xyz/w.w-uCam);float e=d.y,az=atan(d.x,-d.z);\n' +
    ' vec3 hor=vec3(.94,.88,.76),mid=vec3(.78,.84,.86),zen=vec3(.5,.64,.76);vec3 c=mix(hor,mid,smoothstep(0.,.22,e));c=mix(c,zen,smoothstep(.22,.95,e));\n' +
    ' float y0=.16+.035*sin(az*3.+1.),bnd=smoothstep(0.,.03,e-y0)*(1.-smoothstep(.03,.1,e-y0));c=mix(c,vec3(.98,.95,.89),bnd*.42*(.55+.45*sin(az*4.+2.)));\n' +
    ' float y1=.33+.05*sin(az*2.-1.),b2=smoothstep(0.,.04,e-y1)*(1.-smoothstep(.04,.12,e-y1));c=mix(c,vec3(.95,.95,.92),b2*.3*(.5+.5*sin(az*3.+.5)));\n' +
    ' if(e<0.)c=mix(hor,vec3(.66,.55,.42),smoothstep(0.,-.25,e));o=vec4(c,1.);}';

  // ------------------------------------------------------------------ mount
  function mount(opts) {
    opts = opts || {};
    var canvas = opts.canvas, doc = root.document, perf = root.performance;
    function now() { return perf ? perf.now() : Date.now(); }
    if (!canvas) throw new Error('ArtisanRoom: canvas required');
    var mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
    function isReduced() { if (typeof opts.reduced === 'function') return !!opts.reduced(); if (typeof opts.reduced === 'boolean') return opts.reduced; return !!(mq && mq.matches); }
    var gl = null;
    try { gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { gl = null; }
    if (!gl) {
      if (opts.onFallback) try { opts.onFallback('webgl2-unavailable'); } catch (e) { }
      var noop = function () { return api0; }, api0 = { fallback: true, settled: true, seek: noop, pause: noop, resume: noop, resize: noop, destroy: noop, settle: noop, check: function () { return []; }, stats: function () { return null; }, project: function () { return null; }, clearance: function () { return []; } };
      return api0;
    }
    var T0 = now(), timing = {};

    // ---- scene
    var sc = new Scene(), A = makeAPI(sc), dirty = true;
    Object.keys(ANCHORS).forEach(function (k) { var a = ANCHORS[k]; sc.anchors[k] = mkNode(sc, null, null, { pos: [a[0], a[1], a[2]], rot: [0, a[3], 0], name: '@' + k, static: true }); });
    buildShell(A, sc);
    function runDefine(fn) { try { fn(A); } catch (e) { console.warn('[ArtisanRoom] define failed', e); } dirty = true; sc.routeDirty = true; schedule(); }

    // ---- quality
    var nav = root.navigator || {}, scr = root.screen || { width: 1920, height: 1080 };
    var vwMin = Math.min(root.innerWidth || scr.width, root.innerHeight || scr.height);
    var low = opts.quality === 'low' || (opts.quality !== 'high' && (vwMin < 600 || /Mobi|Android|iPhone|iPad/i.test(nav.userAgent || '')));
    var Q = { sun: low ? 1024 : 2048, wide: low ? 1024 : 2048, top: low ? 512 : 1024, focus: low ? 768 : 1024, focusTop: low ? 256 : 512, page: low ? 1024 : 2048, texScale: low ? 0.6 : 1, dprCap: low ? 1.5 : 1.75, pxCap: low ? 1.5e6 : 2.25e6, lodBias: low ? 1.3 : 1, texH: low ? 950 : 1080 };

    // ---- route
    var info = STOPS.map(function (s) {
      var el = doc && doc.getElementById(s[0]), n = el ? parseInt(el.getAttribute('data-steps'), 10) : NaN;
      return { id: s[0], eye: s[1], tgt: s[2], fov: s[3], n: isNaN(n) ? STEPS[s[0]] : n };
    });
    var SPAN = 0.5, NS = info.length;
    function span(i) { return info[i].n > 0 ? SPAN : 0; }
    function gMax() { return NS - 1 + span(NS - 1); }
    function gOf(i, k) { var n = info[i].n; return i + (n ? span(i) * clamp(k, 0, n) / n : 0); }
    function locate(G) {
      G = clamp(G, 0, gMax()); var i = Math.min(Math.floor(G), NS - 1), sp = span(i), u = G - i, n = info[i].n;
      if (u <= sp + 1e-9 || i === NS - 1) return { i: i, k: n ? clamp(u / (sp || 1), 0, 1) * n : 0, t: 0 };
      return { i: i, k: n, t: (u - sp) / (1 - sp) };
    }
    function stepShot(i, kk) {
      var s = info[i], ov = sc.stopOv[s.id] || {}, eye = ov.eye || s.eye, tgt = ov.target || s.tgt, fov = ov.fov || s.fov, n = s.n;
      var st = ov.steps && ov.steps[kk];
      if (st) return { eye: (st.eye || eye).slice(), tgt: (st.target || tgt).slice(), fov: st.fov || fov };
      if (s.id === 's05' && !ov.eye && !ov.target && !ov.fov) {
        var shot = null;
        try { if (root.VanGogh && root.VanGogh.ready && typeof root.VanGogh.shot === 'function') shot = root.VanGogh.shot(); } catch (e) { /* use the authored fallback */ }
        if (shot && shot.eye && shot.target) return { eye: shot.eye.slice(), tgt: add(shot.target, [0, 0.05, 0]), fov: 36 };
        return { eye: eye.slice(), tgt: tgt.slice(), fov: fov };
      }
      var f = n ? kk / n : 0, e = v3lerp(eye, tgt, 0.16 * f); e[1] += 0.04 * f;
      return { eye: e, tgt: tgt.slice(), fov: fov };
    }
    var route = null;
    // centripetal Catmull-Rom point on segment p1-p2
    function crPoint(p0, p1, p2, p3, t) {
      function tj(ti, a, b) { var d = Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])) || 1e-4; return ti + d; }
      var t0 = 0, t1 = tj(t0, p0, p1), t2 = tj(t1, p1, p2), t3 = tj(t2, p2, p3), tt = lerp(t1, t2, t), o = [];
      for (var k = 0; k < 3; k++) {
        var A1 = (t1 - tt) / (t1 - t0) * p0[k] + (tt - t0) / (t1 - t0) * p1[k], A2 = (t2 - tt) / (t2 - t1) * p1[k] + (tt - t1) / (t2 - t1) * p2[k], A3 = (t3 - tt) / (t3 - t2) * p2[k] + (tt - t2) / (t3 - t2) * p3[k];
        var B1 = (t2 - tt) / (t2 - t0) * A1 + (tt - t0) / (t2 - t0) * A2, B2 = (t3 - tt) / (t3 - t1) * A2 + (tt - t1) / (t3 - t1) * A3;
        o[k] = (t2 - tt) / (t2 - t1) * B1 + (tt - t1) / (t2 - t1) * B2;
      }
      return o;
    }
    function buildRoute() {
      var stops = [], i, k;
      for (i = 0; i < NS; i++) {
        var n = info[i].n, shots = [], qs = [], rel = [0];
        for (k = 0; k <= n; k++) { var s = stepShot(i, k); shots.push(s); qs.push(qLook(sub(s.tgt, s.eye))); }
        for (k = 1; k <= n; k++) rel.push(rel[k - 1] + len(sub(shots[k].eye, shots[k - 1].eye)) + 0.5 * qAngle(qs[k - 1], qs[k]) + 0.12);
        stops.push({ shots: shots, qs: qs, rel: rel });
      }
      for (i = 0; i < NS - 1; i++) {
        var a = stops[i], b = stops[i + 1], A1 = a.shots[a.shots.length - 1], B1 = b.shots[0];
        var pts = [A1.eye].concat((VIAS[info[i].id] || []).map(function (p) { return p.slice(); }), [B1.eye]);
        var prev = a.shots.length > 1 ? a.shots[a.shots.length - 2].eye : (i > 0 ? (function () { var pv = VIAS[info[i - 1].id]; return pv && pv.length ? pv[pv.length - 1] : stops[i - 1].shots[stops[i - 1].shots.length - 1].eye; })() : null);
        var next = b.shots.length > 1 ? b.shots[1].eye : (i + 2 < NS ? ((VIAS[info[i + 1].id] || [])[0] || stops[i + 2].shots[0].eye) : null);
        var ext = [prev && len(sub(prev, pts[0])) > 1e-3 ? prev : sub(scl(pts[0], 2), pts[1])].concat(pts, [next && len(sub(next, pts[pts.length - 1])) > 1e-3 ? next : sub(scl(pts[pts.length - 1], 2), pts[pts.length - 2])]);
        var samples = [], L = [0], tot = 0, SUB = 24;
        for (var p = 1; p < ext.length - 2; p++) for (var q = 0; q < SUB; q++) samples.push(crPoint(ext[p - 1], ext[p], ext[p + 1], ext[p + 2], q / SUB));
        samples.push(pts[pts.length - 1].slice());
        for (q = 1; q < samples.length; q++) { tot += len(sub(samples[q], samples[q - 1])); L.push(tot); }
        var qa = a.qs[a.qs.length - 1], qb = b.qs[0];
        a.walk = { samples: samples, L: L, len: tot, qa: qa, qb: qb, cost: tot + 0.55 * qAngle(qa, qb) + 0.05 };
      }
      var acc = 0; // cumulative route cost: steps, then the walk to the next stop
      for (i = 0; i < NS; i++) {
        var st2 = stops[i];
        st2.c0 = acc; st2.stepC = st2.rel.map(function (r) { return acc + r; });
        acc = st2.stepC[st2.stepC.length - 1] + (st2.walk ? st2.walk.cost : 0);
      }
      route = { stops: stops, cMax: acc };
      sc.routeDirty = false; poseCache.G = NaN; stopCams = {};
    }
    function ensureRoute() { if (!route || sc.routeDirty) buildRoute(); }
    function cOf(G) {
      ensureRoute(); var L = locate(G), st = route.stops[L.i], n = info[L.i].n;
      if (L.t <= 0) { if (!n) return st.stepC[0]; var k0 = Math.floor(L.k), k1 = Math.min(n, k0 + 1); return lerp(st.stepC[k0], st.stepC[k1], L.k - k0); }
      return st.stepC[n] + L.t * st.walk.cost;
    }
    function gOfC(c) {
      ensureRoute(); c = clamp(c, 0, route.cMax);
      var i = NS - 1; for (var j = 0; j < NS; j++) if (route.stops[j].c0 > c + 1e-12) { i = j - 1; break; }
      i = Math.max(0, i); var st = route.stops[i], n = info[i].n, end = st.stepC[n];
      if (c <= end || !st.walk) { if (!n) return i; for (var k = 0; k < n; k++) if (c <= st.stepC[k + 1]) return i + span(i) * (k + (c - st.stepC[k]) / ((st.stepC[k + 1] - st.stepC[k]) || 1)) / n; return gOf(i, n); }
      return i + span(i) + (1 - span(i)) * clamp((c - end) / st.walk.cost, 0, 1);
    }
    var poseCache = { G: NaN };
    function walkPoint(w, s) {
      var d = s * w.len, L = w.L, lo = 0, hi = L.length - 1;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (L[mid] <= d) lo = mid; else hi = mid; }
      var f = (d - L[lo]) / ((L[hi] - L[lo]) || 1); return v3lerp(w.samples[lo], w.samples[hi], clamp(f, 0, 1));
    }
    function poseAt(G) {
      if (G === poseCache.G) return poseCache;
      ensureRoute();
      var L = locate(G), st = route.stops[L.i], n = info[L.i].n, eye, q, fov, dist;
      if (L.t <= 0) {
        var k0 = Math.floor(clamp(L.k, 0, n)), k1 = Math.min(n, k0 + 1), f = L.k - k0, a = st.shots[k0], b = st.shots[k1];
        eye = v3lerp(a.eye, b.eye, f); q = qSlerp(st.qs[k0], st.qs[k1], f); fov = lerp(a.fov, b.fov, f); dist = lerp(len(sub(a.tgt, a.eye)), len(sub(b.tgt, b.eye)), f);
      } else {
        var w = st.walk, A0 = st.shots[n], B0 = route.stops[L.i + 1].shots[0], e = smooth(L.t);
        eye = walkPoint(w, L.t);
        q = qSlerp(w.qa, w.qb, e);
        var ahead = walkPoint(w, Math.min(1, L.t + 0.04)), behind = walkPoint(w, Math.max(0, L.t - 0.04)), mv = sub(ahead, behind); mv[1] = 0;
        if (len(mv) > 1e-3 && w.len > 0.8) {
          var qt = qLook([mv[0], -0.08 * len(mv), mv[2]]), fw = qFwd(q), tv = norm(mv), dh = Math.acos(clamp((fw[0] * tv[0] + fw[2] * tv[2]) / (Math.hypot(fw[0], fw[2]) || 1), -1, 1));
          if (dh < 2.0) q = qSlerp(q, qt, 0.28 * Math.sin(Math.PI * L.t) * (1 - dh / 2.0));
        }
        fov = lerp(A0.fov, B0.fov, e); dist = lerp(len(sub(A0.tgt, A0.eye)), len(sub(B0.tgt, B0.eye)), e);
      }
      var fwd = norm(qFwd(q));
      poseCache = { G: G, eye: eye, fwd: fwd, tgt: add(eye, scl(fwd, dist)), fov: fov, loc: L };
      return poseCache;
    }
    var Sat = { w: 0, k: 0 }, curLoc = null;
    function stopIndex(id) { for (var q = 0; q < NS; q++) if (info[q].id === id) return q; return -1; }
    var S = {
      time: 0, G: 0, id: 's01', step: 0, reduced: false, loc: null, outside: 0, project: function (p, out) { return project(p, out); },
      at: function (id) {
        var j = stopIndex(id), L = curLoc;
        if (j < 0 || !L) return { w: 0, k: 0 };
        if (j === L.i) return { w: L.t > 0 ? 1 - smooth(L.t) : 1, k: L.k };
        if (j === L.i + 1 && L.t > 0) return { w: smooth(L.t), k: 0 };
        return { w: 0, k: j < L.i ? info[j].n : 0 };
      }
    };
    void Sat;
    function fillState(G, time) {
      var L = locate(G), near = L.t > 0.5 ? L.i + 1 : L.i; curLoc = L;
      S.time = time; S.G = G; S.id = info[near].id; S.step = near === L.i ? Math.round(L.k) : 0; S.reduced = reduced; S.loc = L;
      var o = 0; OUTSIDE_STOPS.forEach(function (id) { o = Math.max(o, S.at(id).w); }); S.outside = o;
      return S;
    }

    // ---- GL resources
    var gen = 0, P = {}, matTex = null, atlas = null, emptyVAO = null, tq = null, lost = false;
    var SH = {
      sun: { res: Q.sun, box: [[-3.8, -0.25, -6.3], [3.8, 3.65, 6.45]] },
      wide: { res: Q.wide, box: [[-9.5, -0.3, -6.4], [9.5, 5.4, 18.5]] },
      top: { res: Q.top, box: [[-3.8, -0.25, -6.3], [3.8, 3.65, 6.45]] }
    };
    function compile(vs, fs) {
      function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; }
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
      return p;
    }
    function prog(vs, fs, names) { var p = compile(vs, fs), u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u }; }
    // character focus maps (see focusSun / focusTop in MAIN_FS)
    var FOC = { on: 0, sun: { res: Q.focus, snaps: null, key: '' }, top: { res: Q.focusTop, snaps: null, key: '' }, raw: null, metrics: null };
    var MAIN_U = ['uTent', 'uFocSM', 'uFocTopSM', 'uFocD', 'uFocVP', 'uFocTopVP', 'uFocTx', 'uFocTopTx', 'uFocOn',
      'uModel', 'uVP', 'uNM', 'uMatTex', 'uAtlas', 'uPage', 'uSunSM', 'uWideSM', 'uTopSM', 'uSunVP', 'uWideVP', 'uTopVP', 'uTx', 'uWideOn', 'uSunDir', 'uTopDir', 'uSunCol', 'uTopCol', 'uSkyCol', 'uGndCol', 'uLampPos', 'uLampCol', 'uFillPos', 'uFillCol', 'uWinPos', 'uWinCol', 'uContact', 'uCam', 'uRoomMin', 'uRoomMax', 'uHaze', 'uExposure', 'uShaft', 'uBeamM', 'uBeamO', 'uBeamS'];
    function shadowTarget(res) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, res, res);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { fb: fb, tex: t };
    }
    function initGL() {
      gen++;
      var t0 = now();
      P.main = prog(MAIN_VS, '#version 300 es\n' + MAIN_FS, MAIN_U);
      P.alpha = prog(MAIN_VS, '#version 300 es\n#define ALPHA 1\n' + MAIN_FS, MAIN_U);
      P.ink = prog(INK_VS, INK_FS, ['uModel', 'uVP', 'uNM', 'uHullScale', 'uInk']);
      P.depth = prog(DEPTH_VS, DEPTH_FS, ['uModel', 'uVP']);
      P.pre = prog(PRE_VS, PRE_FS, ['uModel', 'uVP']);
      P.sky = prog(SKY_VS, SKY_FS, ['uInvVP', 'uCam']);
      timing.compileMs = now() - t0;
      emptyVAO = gl.createVertexArray();
      Object.keys(SH).forEach(function (k) { var m = SH[k]; m.st = shadowTarget(m.res); m.wk = shadowTarget(m.res); m.staticVer = -1; m.snaps = null; m.vp = lightVP(m.box); });
      [FOC.sun, FOC.top].forEach(function (m) { m.t = shadowTarget(m.res); m.snaps = null; m.key = ''; m.vp = m4(); });
      FOC.raw = gl.createSampler();   // the same depth texture read raw (no compare) for the blocker search
      gl.samplerParameteri(FOC.raw, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.samplerParameteri(FOC.raw, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.samplerParameteri(FOC.raw, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(FOC.raw, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.samplerParameteri(FOC.raw, gl.TEXTURE_COMPARE_MODE, gl.NONE);
      tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      matTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, matTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      matCap = 0; atlas = null; groups = {}; structVer = -1; sc.structDirty = true; matDirty = true;
      gl.vertexAttribI4ui(4, 0, 0, 0, 0);
    }

    // ---- lighting (fixed sun so cached shadow maps stay valid)
    var SUN = norm([0.72, 0.55, 0.42]), TOP = norm([0.12, 1, 0.18]);
    var LIGHT = {
      sunCol: scl([1.0, 0.84, 0.64], 3.4), topCol: scl([0.85, 0.9, 1.0], 0.55), sky: scl([0.62, 0.66, 0.74], 0.62), gnd: scl([0.55, 0.38, 0.25], 0.5),
      fillPos: [1.3, 0.7, 1.4], fillCol: scl([1.0, 0.78, 0.55], 0.66),
      winCol: scl([0.52, 0.7, 1.0], 0.6), lampPos: [-0.9, 2.12, 2.6], lampCol: scl([1.0, 0.68, 0.38], 1.3),
      exposure: 1.05, ink: hex(INK), shaft: 0.045, haze: lin('#e6dcc6')
    };
    function lightVP(B) {
      var c = scl(add(B[0], B[1]), 0.5), eye = add(c, scl(SUN, 30)), V = lookAt(eye, c, [0, 1, 0]);
      if (B === SH.top.box) { eye = add(c, scl(TOP, 30)); V = lookAt(eye, c, [0, 0, -1]); }
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (var i = 0; i < 8; i++) { var p = xform(V, [B[i & 1][0], B[i >> 1 & 1][1], B[i >> 2 & 1][2]]); for (var k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } }
      return mul(ortho(mn[0], mx[0], mn[1], mx[1], -mx[2] - 0.5, -mn[2] + 0.5), V);
    }
    // analytic light shafts: aperture origin O, edges U, V, swept along -SUN
    function beamMat(O, U, V, h) {
      var Ld = scl(SUN, -1), M = [U[0], U[1], U[2], V[0], V[1], V[2], Ld[0], Ld[1], Ld[2]], inv = new Float32Array(9);
      // invert column-major 3x3
      var a = M[0], b = M[3], c = M[6], d = M[1], e = M[4], f = M[7], g = M[2], hh = M[5], i = M[8];
      var A1 = e * i - f * hh, B1 = -(d * i - f * g), C1 = d * hh - e * g, det = a * A1 + b * B1 + c * C1;
      var r = [A1, -(b * i - c * hh), b * f - c * e, B1, a * i - c * g, -(a * f - c * d), C1, -(a * hh - b * g), a * e - b * d]; // row-major inverse * det
      for (var k = 0; k < 9; k++) inv[(k % 3) * 3 + Math.floor(k / 3)] = r[k] / det;
      return { M: inv, O: O, S: h / 0.55 + 0.5 };
    }
    var BEAMS = [beamMat([ROOM.x1, ROOM.window.sill, ROOM.window.z0], [0, 0, ROOM.window.z1 - ROOM.window.z0], [0, ROOM.window.head - ROOM.window.sill, 0], ROOM.window.head),
      beamMat([ROOM.door.x0, 0, ROOM.z1], [ROOM.door.x1 - ROOM.door.x0, 0, 0], [0, ROOM.door.h, 0], ROOM.door.h)];
    var beamM = new Float32Array(18), beamO = new Float32Array(6), beamS = new Float32Array(2);
    BEAMS.forEach(function (b, i) { beamM.set(b.M, i * 9); beamO.set(b.O, i * 3); beamS[i] = b.S; });

    // ---- materials table
    var mats = [null], matSlot = new Map(), matCap = 0, matDirty = true, matData = null;
    var defaultMat = makeMat({ color: '#ffffff', outline: 0 });
    function slotOf(m) { m = m || defaultMat; var s = matSlot.get(m); if (s == null) { s = mats.length; mats.push(m); matSlot.set(m, s); matDirty = true; } return s; }
    function writeMat(i, m) {
      var o = (Math.floor(i / 256) * 1024 + (i % 256) * 4) * 4, d = matData, at = m._at || WHITE_AT;
      d[o] = m.color[0]; d[o + 1] = m.color[1]; d[o + 2] = m.color[2]; d[o + 3] = m.rough;
      d[o + 4] = m.emissive[0]; d[o + 5] = m.emissive[1]; d[o + 6] = m.emissive[2]; d[o + 7] = m.metal;
      d[o + 8] = at.ox; d[o + 9] = at.oy; d[o + 10] = at.sx; d[o + 11] = at.sy;
      d[o + 12] = at.layer; d[o + 13] = at.rep; d[o + 14] = m.alphaTest || 0; d[o + 15] = at.lod;
      m._k = [m.color[0], m.color[1], m.color[2], m.rough, m.emissive[0], m.emissive[1], m.emissive[2], m.metal, m.alphaTest || 0];
    }
    function matChanged(m) { var k = m._k; if (!k) return true; return k[0] !== m.color[0] || k[1] !== m.color[1] || k[2] !== m.color[2] || k[3] !== m.rough || k[4] !== m.emissive[0] || k[5] !== m.emissive[1] || k[6] !== m.emissive[2] || k[7] !== m.metal || k[8] !== (m.alphaTest || 0); }
    function syncMats() {
      var rows = Math.ceil(mats.length / 256) || 1;
      if (rows !== matCap) { matCap = rows; matData = new Float32Array(rows * 1024 * 4); matDirty = true; for (var i = 1; i < mats.length; i++) mats[i]._k = null; }
      for (var j = 1; j < mats.length; j++) if (matChanged(mats[j])) { writeMat(j, mats[j]); matDirty = true; }
      if (matDirty) {
        writeMat(0, defaultMat);
        gl.bindTexture(gl.TEXTURE_2D, matTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 1024, matCap, 0, gl.RGBA, gl.FLOAT, matData);
        matDirty = false; return true;
      }
      return false;
    }
    function atlasStale() { for (var i = 1; i < mats.length; i++) if (mats[i].tex && mats[i]._at === undefined) return true; return false; }

    // ---- texture atlas (TEXTURE_2D_ARRAY, sRGB, shelf-packed with wrap/extend gutters)
    var WHITE_AT = { ox: 0, oy: 0, sx: 0, sy: 0, layer: 0, rep: 0, lod: 0 }, GUT = 16, atlasItems = [];
    // Texel budget per texture: the densest texel/metre at which it is mapped, against the pixel/metre
    // its object reaches from the closest authored camera (every stop step; route samples at a lower weight).
    function texBudget() {
      ensureRoute();
      var shots = [], users = new Map(), out = new Map(), tmp = new Float32Array(16);
      route.stops.forEach(function (st) { st.shots.forEach(function (s) { shots.push([s.eye, Math.tan(s.fov * D2R / 2), 1.15]); }); });
      for (var q = 0; q <= 240; q++) { var p = poseAt(gMax() * q / 240); shots.push([p.eye, Math.tan(p.fov * D2R / 2), 0.55]); }
      function use(n, M) { var t = n.mat && n.mat.tex; if (!t) return; var a = users.get(t); if (!a) users.set(t, a = []); a.push([n.geom, M]); }
      groupList.forEach(function (g) { g.members.forEach(function (n) { use(n, g.kind === 'world' ? n.world : mulInto(new Float32Array(16), g.root.world, n._rel)); }); });
      dyn.forEach(function (n) { use(n, n.world); });
      users.forEach(function (list, tex) {
        var w = tex.width || 1, h = tex.height || 1, dens = 0, need = 0;
        list.forEach(function (u) {
          var g = u[0], M = u[1], I = g.idx, p = g.p, uv = g.uv, T = I.length / 3, step = Math.max(1, Math.floor(T / 160)), wa = 0, ua = 0;
          if (uv.length !== p.length / 3 * 2) return;
          for (var t = 0; t < T; t += step) {
            var a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
            var A = xform(M, [p[a * 3], p[a * 3 + 1], p[a * 3 + 2]]), B = xform(M, [p[b * 3], p[b * 3 + 1], p[b * 3 + 2]]), C = xform(M, [p[c * 3], p[c * 3 + 1], p[c * 3 + 2]]);
            wa += len(cross(sub(B, A), sub(C, A))) / 2;
            ua += Math.abs((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[c * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1])) / 2;
          }
          if (wa > 1e-9 && ua > 1e-9) dens = Math.max(dens, Math.sqrt(ua * w * h / wa));
          var ab = worldAABB(M, gBounds(g));
          shots.forEach(function (s) { need = Math.max(need, s[2] * Q.texH / (2 * s[1] * Math.max(boxDist(ab[0], ab[1], s[0]), 0.3))); });
        });
        void tmp;
        var sc2 = dens > 0 && need > 0 ? need / dens : 1;
        out.set(tex, clamp(Math.max(sc2, 160 / Math.max(w, h)), 0.125, 1) * Q.texScale);
      });
      return out;
    }
    function buildAtlas() {
      if (atlas && atlas.tex && !gl.isContextLost()) gl.deleteTexture(atlas.tex);
      var budget = texBudget();
      var t0 = now(), list = [], PG = Q.page, seen = new Set(), wraps = new Set();
      mats.forEach(function (m) { if (m && m.tex && !seen.has(m.tex)) { seen.add(m.tex); list.push(m.tex); } if (m && m.tex && m.repeat) wraps.add(m.tex); });
      var items = list.map(function (src) {
        var w0 = src.width || src.videoWidth || 0, h0 = src.height || src.videoHeight || 0, s = budget.has(src) ? budget.get(src) : Q.texScale;
        if (!w0 || !h0) return null;
        s = Math.min(s, (PG - 2 * GUT) / w0, (PG - 2 * GUT) / h0);
        return { src: src, w0: w0, h0: h0, w: Math.max(4, Math.round(w0 * s)), h: Math.max(4, Math.round(h0 * s)) };
      }).filter(Boolean);
      items.unshift({ src: null, w: 16, h: 16 }); // white tile
      items.sort(function (a, b) { return Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h; });
      // skyline bottom-left packing: each layer keeps a height profile; an item goes where it sits lowest
      var layers = [];
      function tryPlace(L, W2, H2) {
        var sk = L.sky, best = null;
        for (var i = 0; i < sk.length; i++) {
          var x = sk[i][0]; if (x + W2 > PG) break;
          var y = 0, wleft = W2, j = i;
          while (wleft > 0 && j < sk.length) { y = Math.max(y, sk[j][1]); wleft -= sk[j][2]; j++; }
          if (wleft > 0 || y + H2 > PG) continue;
          if (!best || y < best.y || (y === best.y && x < best.x)) best = { x: x, y: y };
        }
        return best;
      }
      function commit(L, x, y, W2, H2) { // replace the skyline span [x, x+W2) by one segment at y+H2
        var sk = L.sky, out = [], x1 = x + W2;
        sk.forEach(function (s) {
          var s0 = s[0], s1 = s[0] + s[2];
          if (s1 <= x || s0 >= x1) { out.push(s); return; }
          if (s0 < x) out.push([s0, s[1], x - s0]);
          if (s1 > x1) out.push([x1, s[1], s1 - x1]);
        });
        out.push([x, y + H2, W2]); out.sort(function (a, b) { return a[0] - b[0]; });
        L.sky = out;
      }
      items.forEach(function (it) {
        var W2 = it.w + 2 * GUT, H2 = it.h + 2 * GUT, spot = null, li;
        for (li = 0; li < layers.length; li++) { spot = tryPlace(layers[li], W2, H2); if (spot) break; }
        if (!spot) { layers.push({ sky: [[0, 0, PG]], items: [] }); li = layers.length - 1; spot = { x: 0, y: 0 }; }
        commit(layers[li], spot.x, spot.y, W2, H2);
        it.layer = li; it.x = spot.x + GUT; it.y = spot.y + GUT; layers[li].items.push(it);
      });
      var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
      var levels = 6; gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.SRGB8_ALPHA8, PG, PG, layers.length);
      var pc = doc.createElement('canvas'); pc.width = PG; pc.height = PG; var cx = pc.getContext('2d');
      var byTex = new Map();
      layers.forEach(function (L, li) {
        cx.clearRect(0, 0, PG, PG); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
        L.items.forEach(function (it) {
          var x = it.x, y = it.y, w = it.w, h = it.h, g = GUT;
          if (!it.src) { cx.fillStyle = '#ffffff'; cx.fillRect(x - g, y - g, w + 2 * g, h + 2 * g); WHITE_AT = { ox: (x + 4) / PG, oy: (y + 4) / PG, sx: (w - 8) / PG, sy: (h - 8) / PG, layer: li, rep: 0, lod: 0 }; return; }
          var s = it.src, sw = it.w0, sh2 = it.h0, kx = sw / w, ky = sh2 / h;
          cx.drawImage(s, 0, 0, sw, sh2, x, y, w, h);
          if (wraps.has(s)) { // wrapped gutters keep repeating tiles seamless under filtering and mips
            var gs = Math.max(1, Math.round(g * kx)), gt = Math.max(1, Math.round(g * ky));
            cx.drawImage(s, sw - gs, 0, gs, sh2, x - g, y, g, h); cx.drawImage(s, 0, 0, gs, sh2, x + w, y, g, h);
            cx.drawImage(s, 0, sh2 - gt, sw, gt, x, y - g, w, g); cx.drawImage(s, 0, 0, sw, gt, x, y + h, w, g);
            cx.drawImage(s, sw - gs, sh2 - gt, gs, gt, x - g, y - g, g, g); cx.drawImage(s, 0, sh2 - gt, gs, gt, x + w, y - g, g, g);
            cx.drawImage(s, sw - gs, 0, gs, gt, x - g, y + h, g, g); cx.drawImage(s, 0, 0, gs, gt, x + w, y + h, g, g);
          } else { // clamped tiles: stretch the edge texels outward
            cx.drawImage(s, 0, 0, 1, sh2, x - g, y, g, h); cx.drawImage(s, sw - 1, 0, 1, sh2, x + w, y, g, h);
            cx.drawImage(s, 0, 0, sw, 1, x, y - g, w, g); cx.drawImage(s, 0, sh2 - 1, sw, 1, x, y + h, w, g);
            cx.drawImage(s, 0, 0, 1, 1, x - g, y - g, g, g); cx.drawImage(s, sw - 1, 0, 1, 1, x + w, y - g, g, g);
            cx.drawImage(s, 0, sh2 - 1, 1, 1, x - g, y + h, g, g); cx.drawImage(s, sw - 1, sh2 - 1, 1, 1, x + w, y + h, g, g);
          }
          byTex.set(s, { x: x, y: y, w: w, h: h, layer: li });
        });
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, li, PG, PG, 1, gl.RGBA, gl.UNSIGNED_BYTE, pc);
      });
      pc.width = pc.height = 1;
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      var af = gl.getExtension('EXT_texture_filter_anisotropic'); if (af) gl.texParameterf(gl.TEXTURE_2D_ARRAY, af.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      mats.forEach(function (m) {
        if (!m) return; var r = m.tex && byTex.get(m.tex);
        if (!r) { m._at = null; return; }
        var rep = (m.repeat === true || m.repeat === 'x' ? 1 : 0) + (m.repeat === true || m.repeat === 'y' ? 2 : 0);
        // clamped tiles stop half a texel inside so bilinear never reads the wrapped gutter
        var hx = rep & 1 ? 0 : 0.5, hy = rep & 2 ? 0 : 0.5;
        m._at = { ox: (r.x + hx) / PG, oy: (r.y + hy) / PG, sx: (r.w - 2 * hx) / PG, sy: (r.h - 2 * hy) / PG, layer: r.layer, rep: rep, lod: 4 };
      });
      mats.forEach(function (m) { if (m) m._k = null; });
      defaultMat._at = null;
      var px0 = 0, px1 = 0; items.forEach(function (it) { if (it.src) { px0 += it.w0 * it.h0; px1 += it.w * it.h; } });
      atlasItems = items.filter(function (it) { return it.src; }).map(function (it) { var m = mats.filter(function (q) { return q && q.tex === it.src; })[0], nm = ''; sc.nodes.some(function (n) { if (n.mat === m && n.name) { nm = n.name; return true; } return false; }); return { w0: it.w0, h0: it.h0, w: it.w, h: it.h, layer: it.layer, name: nm }; });
      atlas = { tex: tex, layers: layers.length, page: PG, count: items.length, ms: now() - t0, mb: Math.round(layers.length * PG * PG * 4 * 1.333 / 1048576), srcMpx: +(px0 / 1e6).toFixed(1), usedMpx: +(px1 / 1e6).toFixed(1) };
      matDirty = true;
    }

    // ---- geometry upload
    var geoCache = new WeakMap();
    function hullOf(g) {
      if (g._hull && g._hullV === g.ver && g._hullN === g.p.length) return g._hull;
      var map = new Map(), p = g.p, n = g.n, V = p.length / 3, out = new Float32Array(p.length), key = new Float64Array(V), i;
      for (i = 0; i < V; i++) {
        var qx = Math.round(p[i * 3] * 2000) + 65536, qy = Math.round(p[i * 3 + 1] * 2000) + 65536, qz = Math.round(p[i * 3 + 2] * 2000) + 65536;
        var k = (qx * 131072 + qy) * 131072 + qz; key[i] = k;
        var a = map.get(k); if (!a) { a = [0, 0, 0]; map.set(k, a); } a[0] += n[i * 3] || 0; a[1] += n[i * 3 + 1] || 0; a[2] += n[i * 3 + 2] || 0;
      }
      for (i = 0; i < V; i++) { var s = map.get(key[i]), l = Math.hypot(s[0], s[1], s[2]) || 1; out[i * 3] = s[0] / l; out[i * 3 + 1] = s[1] / l; out[i * 3 + 2] = s[2] / l; }
      g._hull = out; g._hullV = g.ver; g._hullN = p.length; return out;
    }
    function gBounds(g) { if (g._bd && g._bdV === g.ver && g._bdN === g.p.length) return g._bd; g._bd = g.bounds(); g._bdV = g.ver; g._bdN = g.p.length; return g._bd; }
    function lodOk(g) { // LOD geometry must still match the full mesh (catches direct array edits)
      if (!g.lods) return false;
      if (g._lodOk != null && g._lodOkV === g.ver) return g._lodOk;
      // LODs lose peaks legitimately (a nose tip at quarter resolution); only gross mismatches mean stale data
      var b = gBounds(g), ok = true, tol = Math.max(0.01, 0.25 * b.r);
      g.lods.forEach(function (l) { if (!l || !ok || !l.idx.length) return; var c = l.bounds(); if (len(sub(c.c, b.c)) > tol || Math.abs(c.r - b.r) > tol) ok = false; });
      g._lodOk = ok; g._lodOkV = g.ver; return ok;
    }
    function lodGeom(g, level) { return level && lodOk(g) ? g.lod(level) : g; }
    function gpuGeom(g) { // individual (non-batched) nodes
      var G = geoCache.get(g);
      if (G && G.gen === gen && G.ver === g.ver && G.n === g.p.length) return G;
      if (!g.n.length) rawNormals(g, true);
      var V = g.p.length / 3, uv = g.uv.length === V * 2 ? g.uv : new Array(V * 2).fill(0);
      if (G && G.gen === gen && G.n === g.p.length) { // cloth: update in place
        G.f32 = G.f32 || new Float32Array(g.p.length);
        G.f32.set(g.p); gl.bindBuffer(gl.ARRAY_BUFFER, G.bufs[0]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, G.f32);
        G.f32.set(g.n); gl.bindBuffer(gl.ARRAY_BUFFER, G.bufs[1]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, G.f32);
        gl.bindBuffer(gl.ARRAY_BUFFER, G.bufs[3]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, hullOf(g));
        G.ver = g.ver; return G;
      }
      if (G && G.gen === gen) freeGpu(G);
      var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      var usage = g.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
      function buf(data, loc, size, u) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, u); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); return b; }
      var pb = buf(new Float32Array(g.p), 0, 3, usage), nb = buf(new Float32Array(g.n), 1, 3, usage), ub = buf(new Float32Array(uv), 2, 2, gl.STATIC_DRAW), hb = buf(hullOf(g), 3, 3, usage);
      var big = V > 65535, ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(g.idx) : new Uint16Array(g.idx), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      G = { gen: gen, ver: g.ver, n: g.p.length, vao: vao, bufs: [pb, nb, ub, hb, ib], count: g.idx.length, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, b: gBounds(g) };
      geoCache.set(g, G); return G;
    }
    function freeGpu(G) { if (!G || G.gen !== gen || gl.isContextLost()) return; gl.deleteVertexArray(G.vao); G.bufs.forEach(function (b) { gl.deleteBuffer(b); }); G.gen = -1; }

    // ---- static batching: spatial clusters (world) and rigid bodies (static parts under a moving root)
    var groups = {}, groupList = [], dyn = [], structVer = -1, staticVer = 0, demotions = 0, buildStats = {};
    function variantOf(m) { return (m.side === 'double' ? 'd' : 'f') + (m.alphaTest > 0 ? 'a' : 'o'); }
    function dynRoot(n) { var q = n; while (q) { if (!q.static) return q; q = q.parent; } return null; }
    function inRoom(c, pad) { return c[0] > ROOM.x0 - pad && c[0] < ROOM.x1 + pad && c[2] > ROOM.z0 - pad && c[2] < ROOM.z1 + pad && c[1] < ROOM.h + 0.6; }
    function worldAABB(M, b, out) {
      var mn = out ? out[0] : [0, 0, 0], mx = out ? out[1] : [0, 0, 0]; mn[0] = mn[1] = mn[2] = 1e9; mx[0] = mx[1] = mx[2] = -1e9;
      for (var i = 0; i < 8; i++) {
        var x = i & 1 ? b.mx[0] : b.mn[0], y = i & 2 ? b.mx[1] : b.mn[1], z = i & 4 ? b.mx[2] : b.mn[2];
        var wx = M[0] * x + M[4] * y + M[8] * z + M[12], wy = M[1] * x + M[5] * y + M[9] * z + M[13], wz = M[2] * x + M[6] * y + M[10] * z + M[14];
        if (wx < mn[0]) mn[0] = wx; if (wy < mn[1]) mn[1] = wy; if (wz < mn[2]) mn[2] = wz; if (wx > mx[0]) mx[0] = wx; if (wy > mx[1]) mx[1] = wy; if (wz > mx[2]) mx[2] = wz;
      }
      return [mn, mx];
    }
    function catOf(n) { var ink = n.mat && n.mat.outline > 0, c = n.shadow, t = n.topShadow; return !c ? (ink ? 0 : 5) : ink ? (t ? 2 : 1) : (t ? 3 : 4); }
    function classify() {
      var map = {}, nd = [];
      sc.nodes.forEach(function (n) {
        n._batched = false;
        if (!n.geom || n.removed || !n.mat || !n.geom.idx.length) return;
        if (n.geom.dynamic) { nd.push(n); return; }
        var r = dynRoot(n);
        if (r) {
          for (var q = n; q && q !== r; q = q.parent) if (!q.visible || q.removed) return; // hidden static parts rejoin on demotion
          var key = 'R' + r.uid + variantOf(n.mat); (map[key] || (map[key] = { key: key, kind: 'rigid', root: r, variant: variantOf(n.mat), members: [] })).members.push(n); return;
        }
        if (!n._vis) return; // hidden static nodes join later (demotion) if they appear
        var b = gBounds(n.geom), ab = worldAABB(n.world, b);
        var ext = Math.max(ab[1][0] - ab[0][0], ab[1][2] - ab[0][2]);
        // wide merged meshes (floor boards, nail heads, props merged across the room) are cut into per-cell
        // pieces by connected component so they cull and LOD with their neighbourhood
        (ext > 3.2 ? piecesOf(n) : [n]).forEach(function (m) { placeWorld(map, m); });
      });
      // a rigid group made only of its own moving root is drawn directly
      Object.keys(map).forEach(function (k) { var g = map[k]; if (g.kind === 'rigid' && g.members.length === 1 && g.members[0] === g.root) { nd.push(g.root); delete map[k]; } });
      return { map: map, dyn: nd };
    }
    function cellOf(c) { return Math.floor((c[0] + 12) / 1.75) + ',' + Math.floor((c[2] + 12) / 1.75); }
    function placeWorld(map, n) {
      var b = gBounds(n.geom), ab = worldAABB(n.world, b), c = [(ab[0][0] + ab[1][0]) / 2, (ab[0][1] + ab[1][1]) / 2, (ab[0][2] + ab[1][2]) / 2];
      var ext = Math.max(ab[1][0] - ab[0][0], ab[1][2] - ab[0][2]), inside = inRoom(c, 0.25), cell;
      if (ext > 3.2) cell = 'L' + (inside ? (c[2] > 0 ? 'f' : 'b') : 'o');
      else cell = cellOf(c) + (inside ? '' : 'o');
      // very dense meshes (hero masks, fine relief) get their own group so their LOD is chosen on its own
      var e0 = edgeOf(n.geom) * maxScale(n.world), dense = n.geom.lods && e0 < 0.0045 && n.geom.idx.length > 9000 ? 'h' : '';
      var k2 = 'W' + cell + dense + variantOf(n.mat);
      (map[k2] || (map[k2] = { key: k2, kind: 'world', variant: variantOf(n.mat), outside: !inside, members: [] })).members.push(n);
    }
    function maxScale(M) { return Math.max(Math.hypot(M[0], M[1], M[2]), Math.hypot(M[4], M[5], M[6]), Math.hypot(M[8], M[9], M[10])); }
    function edgeOf(g) { // lower-quartile triangle edge length (sampled): small features like bevels decide, not long faces
      if (g._edge != null && g._edgeV === g.ver && g._edgeN === g.idx.length) return g._edge;
      var I = g.idx, p = g.p, T = I.length / 3, step = Math.max(1, Math.floor(T / 256)), e = [];
      for (var t = 0; t < T; t += step) {
        var a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
        e.push(Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]), Math.hypot(p[b] - p[c], p[b + 1] - p[c + 1], p[b + 2] - p[c + 2]), Math.hypot(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]));
      }
      e.sort(function (x, y) { return x - y; });
      g._edge = e.length ? e[Math.floor(e.length * 0.25)] : 0; g._edgeV = g.ver; g._edgeN = I.length; return g._edge;
    }
    // connected components (welded by position) of a mesh, with local centroids
    function components(g) {
      var V = g.p.length / 3, par = new Int32Array(V), p = g.p, I = g.idx, map = new Map(), i;
      for (i = 0; i < V; i++) par[i] = i;
      function find(x) { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }
      function uni(a, b) { a = find(a); b = find(b); if (a !== b) par[a] = b; }
      for (i = 0; i < V; i++) { var k = (Math.round(p[i * 3] * 2000) + 65536) * 17179869184 + (Math.round(p[i * 3 + 1] * 2000) + 65536) * 131072 + (Math.round(p[i * 3 + 2] * 2000) + 65536), o = map.get(k); if (o == null) map.set(k, i); else uni(i, o); }
      for (i = 0; i < I.length; i += 3) { uni(I[i], I[i + 1]); uni(I[i], I[i + 2]); }
      var comp = new Map(), list = [];
      for (i = 0; i < I.length; i += 3) {
        var r = find(I[i]), c = comp.get(r);
        if (!c) { c = { tris: [], s: [0, 0, 0], n: 0 }; comp.set(r, c); list.push(c); }
        c.tris.push(i);
        for (var q = 0; q < 3; q++) { var v = I[i + q] * 3; c.s[0] += p[v]; c.s[1] += p[v + 1]; c.s[2] += p[v + 2]; c.n++; }
      }
      list.forEach(function (c) { c.c = [c.s[0] / c.n, c.s[1] / c.n, c.s[2] / c.n]; });
      return list;
    }
    function subGeom(g, comps) {
      var remap = new Map(), P = [], N = [], U = [], I = [], hasN = g.n.length === g.p.length;
      comps.forEach(function (c) { c.tris.forEach(function (t) { for (var q = 0; q < 3; q++) { var v = g.idx[t + q], nv = remap.get(v); if (nv == null) { nv = P.length / 3; remap.set(v, nv); P.push(g.p[v * 3], g.p[v * 3 + 1], g.p[v * 3 + 2]); N.push(hasN ? g.n[v * 3] : 0, hasN ? g.n[v * 3 + 1] : 0, hasN ? g.n[v * 3 + 2] : 1); U.push(g.uv[v * 2] || 0, g.uv[v * 2 + 1] || 0); } I.push(nv); } }); });
      return new Geom(P, N, U, I);
    }
    function piecesOf(n) {
      var g = n.geom, ck = g.ver + ':' + g.idx.length + ':' + n.world[12] + ':' + n.world[14];
      if (n._pieces && n._pieces.k === ck) return n._pieces.list;
      var ok = lodOk(g), levels = [g, ok && g.lods[0] ? g.lods[0] : null, ok ? (g.lods[1] || null) : null], cells = {}, keys = [];
      levels.forEach(function (lg, li) {
        if (!lg) return;
        components(lg).forEach(function (c) { var key = cellOf(xform(n.world, c.c)); if (!cells[key]) { cells[key] = [[], [], []]; keys.push(key); } cells[key][li].push(c); });
      });
      var list = keys.map(function (key, i) {
        var parts = cells[key], pg = subGeom(g, parts[0]);
        if (levels[1] || levels[2]) pg.lods = [levels[1] ? subGeom(levels[1], parts[1]) : null, levels[2] ? subGeom(levels[2], parts[2]) : null];
        pg.ver = g.ver;
        return { uid: -(n.uid * 4096 + i + 1), geom: pg, mat: n.mat, shadow: n.shadow, topShadow: n.topShadow, world: n.world, name: n.name + '#' + key, outside: n.outside, static: true, _vis: true, _src: n };
      }).filter(function (m) { return m.geom.idx.length; });
      n._pieces = { k: ck, list: list };
      return list;
    }
    function relMatrix(n, r) { // product of local matrices from just below r down to n
      var chain = [], q = n; while (q && q !== r) { chain.push(q); q = q.parent; }
      var M = m4(), tmp = new Float32Array(16);
      for (var i = chain.length - 1; i >= 0; i--) { mulInto(tmp, M, compose(chain[i].pos, chain[i].rot, chain[i].scale)); M.set(tmp); }
      return M;
    }
    function buildGroupLevel(grp, level) {
      var mem = grp.members.slice().sort(function (a, b) { return catOf(a) - catOf(b); }), chunks = [], cur3 = null, tris = 0;
      function open() { cur3 = { parts: [], v: 0, i: 0, cat: [0, 0, 0, 0, 0, 0] }; chunks.push(cur3); }
      mem.forEach(function (n) {
        var g = lodGeom(n.geom, level), V = g.p.length / 3;
        if (!cur3 || (cur3.v + V > 65535 && cur3.v > 0)) open();
        cur3.parts.push([n, g]); cur3.v += V; cur3.i += g.idx.length; cur3.cat[catOf(n)] += g.idx.length;
      });
      var out = chunks.map(function (ch) {
        var V = ch.v, vb = new Float32Array(V * 11), mb = new Uint16Array(V), big = V > 65535, ib = big ? new Uint32Array(ch.i) : new Uint16Array(ch.i), vo = 0, io = 0, NM = new Float32Array(9);
        ch.parts.forEach(function (pr) {
          var n = pr[0], g = pr[1], M = grp.kind === 'world' ? n.world : n._rel, hull = hullOf(g), th = n.mat.outline || 0, slot = slotOf(n.mat), gv = g.p.length / 3, p = g.p, nn = g.n, uv = g.uv, hasUV = uv.length === gv * 2;
          normalMatInto(NM, M);
          for (var i = 0; i < gv; i++) {
            var x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], o = (vo + i) * 11;
            vb[o] = M[0] * x + M[4] * y + M[8] * z + M[12]; vb[o + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; vb[o + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
            var a = nn[i * 3] || 0, b = nn[i * 3 + 1] || 0, c = nn[i * 3 + 2] || 0, nx = NM[0] * a + NM[3] * b + NM[6] * c, ny = NM[1] * a + NM[4] * b + NM[7] * c, nz = NM[2] * a + NM[5] * b + NM[8] * c, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            vb[o + 3] = nx / l; vb[o + 4] = ny / l; vb[o + 5] = nz / l;
            vb[o + 6] = hasUV ? uv[i * 2] : 0; vb[o + 7] = hasUV ? uv[i * 2 + 1] : 0;
            a = hull[i * 3]; b = hull[i * 3 + 1]; c = hull[i * 3 + 2]; nx = NM[0] * a + NM[3] * b + NM[6] * c; ny = NM[1] * a + NM[4] * b + NM[7] * c; nz = NM[2] * a + NM[5] * b + NM[8] * c; l = (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1) / th;
            if (!th) { vb[o + 8] = vb[o + 9] = vb[o + 10] = 0; } else { vb[o + 8] = nx / l; vb[o + 9] = ny / l; vb[o + 10] = nz / l; }
            mb[vo + i] = slot;
          }
          for (var j = 0; j < g.idx.length; j++) ib[io + j] = g.idx[j] + vo;
          vo += gv; io += g.idx.length;
        });
        var c6 = ch.cat, e0 = c6[0], e1 = e0 + c6[1], e2 = e1 + c6[2], e3 = e2 + c6[3], e4 = e3 + c6[4];
        var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        var vbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbuf); gl.bufferData(gl.ARRAY_BUFFER, vb, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 44, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 44, 12);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 44, 24);
        gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 44, 32);
        var mbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mbuf); gl.bufferData(gl.ARRAY_BUFFER, mb, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_SHORT, 0, 0);
        var ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ib, gl.STATIC_DRAW);
        gl.bindVertexArray(null);
        tris += ch.i / 3;
        var bs = big ? 4 : 2;
        return { gen: gen, vao: vao, bufs: [vbuf, mbuf, ibuf], count: ch.i, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, bs: bs, ink: e2, castS: e0, castE: e4, topS: e1, topE: e3 };
      });
      return { chunks: out, tris: tris };
    }
    function freeGroup(grp) { if (!grp || !grp.lv) return; grp.lv.forEach(function (L) { if (L) L.chunks.forEach(function (c) { if (c.gen === gen && !gl.isContextLost()) { gl.deleteVertexArray(c.vao); c.bufs.forEach(function (b) { gl.deleteBuffer(b); }); } }); }); grp.lv = null; }
    function buildGroup(grp) {
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], maxOut = 0, cast = false, topc = false, l0 = 0;
      grp.members.forEach(function (n) {
        if (grp.kind === 'rigid') n._rel = n === grp.root ? m4() : relMatrix(n, grp.root);
        var ab = worldAABB(grp.kind === 'world' ? n.world : n._rel, gBounds(n.geom));
        for (var k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], ab[0][k]); mx[k] = Math.max(mx[k], ab[1][k]); }
        maxOut = Math.max(maxOut, n.mat.outline || 0); if (n.shadow) { cast = true; if (n.topShadow) topc = true; }
        n._batched = true; n._grp = grp;
      });
      grp.aabb = [mn, mx]; grp.maxOut = maxOut; grp.cast = cast; grp.topc = topc; grp.wb = [[0, 0, 0], [0, 0, 0]];
      if (grp.kind === 'world') grp.wb = grp.aabb;
      var hasLod = grp.members.some(function (n) { return n.geom.lods && lodOk(n.geom); });
      grp.lv = [buildGroupLevel(grp, 0)];
      if (hasLod) { grp.lv.push(buildGroupLevel(grp, 1)); grp.lv.push(buildGroupLevel(grp, 2)); }
      // triangle-weighted mean edge (metres) of the LOD-capable members at each level: LOD is picked by projected size
      grp.edge = [0, 1, 2].map(function (L) {
        var s = 0, w = 0;
        grp.members.forEach(function (n) { if (!(n.geom.lods && lodOk(n.geom))) return; var g = lodGeom(n.geom, L), t = g.idx.length / 3; if (!t) return; s += edgeOf(g) * maxScale(grp.kind === 'world' ? n.world : n._rel) * t; w += t; });
        return w ? s / w : 1;
      });
      grp.lodLevel = 0; l0 = grp.lv[0].tris; return l0;
    }
    function sigOf(grp) { return grp.members.map(function (n) { return n.uid + ':' + n.geom.ver + ':' + n.mat.id; }).join(',') + '|' + (grp.kind === 'world' ? grp.members.map(function (n) { return n.world[12].toFixed(4) + n.world[13].toFixed(4) + n.world[14].toFixed(4); }).join('') : ''); }
    function rebuildStructure() {
      var t0 = now(), cl = classify(), next = {}, built = 0, kept = 0, tri0 = 0, staticChanged = false;
      Object.keys(cl.map).forEach(function (k) {
        var g = cl.map[k], sig = sigOf(g), old = groups[k];
        if (old && old.sig === sig) { next[k] = old; old.members.forEach(function (n) { n._batched = true; n._grp = old; }); kept++; tri0 += old.lv[0].tris; return; }
        if (old) freeGroup(old);
        g.sig = sig; tri0 += buildGroup(g); next[k] = g; built++;
        if (g.kind === 'world') staticChanged = true;
      });
      Object.keys(groups).forEach(function (k) { if (!next[k]) { if (groups[k].kind === 'world') staticChanged = true; freeGroup(groups[k]); } });
      groups = next; groupList = Object.keys(groups).map(function (k) { return groups[k]; });
      dyn = cl.dyn; dyn.forEach(function (n) { slotOf(n.mat); });
      sc.nodes.forEach(function (n) { if (n.static) snap(n); else n._snap = null; });
      if (staticChanged) staticVer++;
      sc.structDirty = false;
      buildStats = { ms: Math.round(now() - t0), groups: groupList.length, built: built, kept: kept, dynamic: dyn.length, trisL0: tri0, worldGroups: groupList.filter(function (g) { return g.kind === 'world'; }).length };
    }
    function snap(n) { var s = n.scale; n._snap = [n.pos[0], n.pos[1], n.pos[2], n.rot[0], n.rot[1], n.rot[2], typeof s === 'number' ? s : s[0], typeof s === 'number' ? s : s[1], typeof s === 'number' ? s : s[2], n.visible ? 1 : 0, n.parent ? n.parent.uid : 0]; }
    function violated(n) {
      var q = n._snap, s = n.scale; if (!q) return false;
      return q[0] !== n.pos[0] || q[1] !== n.pos[1] || q[2] !== n.pos[2] || q[3] !== n.rot[0] || q[4] !== n.rot[1] || q[5] !== n.rot[2] ||
        q[6] !== (typeof s === 'number' ? s : s[0]) || q[7] !== (typeof s === 'number' ? s : s[1]) || q[8] !== (typeof s === 'number' ? s : s[2]) || q[9] !== (n.visible ? 1 : 0) || q[10] !== (n.parent ? n.parent.uid : 0);
    }

    // ---- world matrices (in place; parents precede children in creation order)
    var frameNo = 0;
    function updateWorlds() {
      var changed = false, ns = sc.nodes;
      for (var i = 0; i < ns.length; i++) {
        var n = ns[i], p = n.parent, s = n.scale, c = n._lc;
        var same = c && c[0] === n.pos[0] && c[1] === n.pos[1] && c[2] === n.pos[2] && c[3] === n.rot[0] && c[4] === n.rot[1] && c[5] === n.rot[2] && (typeof s === 'number' ? c[6] === s && c[7] === s && c[8] === s : c[6] === s[0] && c[7] === s[1] && c[8] === s[2]);
        if (!same) { composeInto(n.local, n.pos, n.rot, n.scale); n._lc = [n.pos[0], n.pos[1], n.pos[2], n.rot[0], n.rot[1], n.rot[2], typeof s === 'number' ? s : s[0], typeof s === 'number' ? s : s[1], typeof s === 'number' ? s : s[2]]; }
        var pv = p ? p._wv : 0;
        if (!same || n._pwv !== pv || n._pp !== p) { if (p) mulInto(n.world, p.world, n.local); else n.world.set(n.local); n._wv = (n._wv || 0) + 1; n._pwv = pv; n._pp = p; changed = true; }
        var vis = n.visible && !n.removed && (!p || p._vis);
        if (vis !== n._vis) { n._vis = vis; changed = true; n._wv = (n._wv || 0) + 1; }
        if (n.static && n._snap && violated(n)) { n.static = false; n._snap = null; demotions++; sc.structDirty = true; }
      }
      return changed;
    }

    // ---- frame state
    var reduced = isReduced(), cur = 0, target = 0, tw = null, raf = 0, dead = false, paused = false, onScreen = true;
    var t0 = now(), lastLife = 0, W = 1, H = 1, cssW = 1, cssH = 1, frameMs = [], gapMs = [], gpuMs = [], lastFrameAt = 0, resScale = 1, resPending = 0;
    var life = opts.life !== false, tune = { shadows: true, ink: true, shaft: true, lod: true, prepass: true }, lastCam = null, lastG = NaN, lastStopAttr = '', lastGAttr = '';
    var built = false, warmed = false, frameInfo = { draws: 0, tris: 0, inkDraws: 0, shadowDraws: 0, shadowPasses: 0, preDraws: 0, lod: [0, 0, 0] }, totals = { shadowPasses: 0, composites: 0, skipped: 0 };
    function measureCss() { cssW = canvas.clientWidth || root.innerWidth || 1; cssH = canvas.clientHeight || root.innerHeight || 1; }
    measureCss();
    function size() {
      var dpr = Math.min(opts.dpr || root.devicePixelRatio || 1, Q.dprCap), px = cssW * cssH * dpr * dpr;
      if (px > Q.pxCap) dpr *= Math.sqrt(Q.pxCap / px);
      dpr *= resScale;
      W = Math.max(1, Math.round(cssW * dpr)); H = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    }
    function s05Weight(G) {
      var L = locate(G == null ? cur : G), id = info[L.i].id;
      if (id === 's05') return L.t > 0 ? 1 - smooth(L.t) : 1;
      return L.t > 0 && L.i + 1 < NS && info[L.i + 1].id === 's05' ? smooth(L.t) : 0;
    }
    function freeRect(cw, ch, G) {
      var portrait = cw / ch < 0.8, ins = opts.inset;
      if (typeof ins === 'function') ins = ins(cw, ch, portrait);
      if (!ins) ins = portrait ? { bottom: lerp(0.45, 0.25, s05Weight(G)) } : cw / ch > 1.15 ? { right: 0.42 } : {};
      function px(v, d) { v = +v || 0; return v > 0 && v < 1 ? v * d : v; }
      var l = px(ins.left, cw), r = px(ins.right, cw), t = px(ins.top, ch), b = px(ins.bottom, ch);
      return { x: l, y: t, w: Math.max(1, cw - l - r), h: Math.max(1, ch - t - b), cw: cw, ch: ch };
    }
    var NEAR = 0.05, FAR = 48;
    function projInto(Pm, fov, fr) {
      var h0 = Math.tan(fov * D2R / 2), sw = 1.15 * h0, sh = h0;
      var k = Math.min(fr.w / (2 * sw), fr.h / (2 * sh)), halfT = (fr.ch / 2) / k, fovy = clamp(2 * Math.atan(halfT), 10 * D2R, (fr.cw / fr.ch < .8 ? 112 : 82) * D2R);
      perspectiveInto(Pm, fovy, fr.cw / fr.ch, NEAR, FAR);
      var sx = ((fr.x + fr.w / 2) / fr.cw) * 2 - 1, sy = 1 - ((fr.y + fr.h / 2) / fr.ch) * 2;
      for (var c = 0; c < 4; c++) { Pm[c * 4] += sx * Pm[c * 4 + 3]; Pm[c * 4 + 1] += sy * Pm[c * 4 + 3]; }
      return fovy;
    }
    // camera matrices for a pose (shared by render and project)
    var CAM = { G: NaN, cw: 0, ch: 0, V: m4(), P: m4(), VP: m4(), inv: m4(), fovy: 1, eye: [0, 0, 0], fwd: [0, 0, -1], pose: null };
    function camFor(G) {
      var pose = poseAt(G);
      if (CAM.G === G && CAM.cw === cssW && CAM.ch === cssH && CAM.pose === pose) return CAM;
      var fov = cssW / cssH < 0.8 ? pose.fov * lerp(1, 28 / 36, s05Weight(G)) : pose.fov;
      lookAtInto(CAM.V, pose.eye, pose.tgt); CAM.fovy = projInto(CAM.P, fov, freeRect(cssW, cssH, G)); mulInto(CAM.VP, CAM.P, CAM.V); invert4(CAM.inv, CAM.VP);
      CAM.G = G; CAM.cw = cssW; CAM.ch = cssH; CAM.eye = pose.eye; CAM.fwd = pose.fwd; CAM.pose = pose;
      return CAM;
    }
    // ---- tween in route-cost space: quintic with continuous position, velocity, acceleration
    function twEval(t) {
      var s = clamp((t - tw.t0) / tw.T, 0, 1), T = tw.T / 1000, D = tw.c1 - tw.c0, V0 = tw.v0 * T, A0 = tw.a0 * T * T;
      var c3 = 10 * D - 6 * V0 - 1.5 * A0, c4 = -15 * D + 8 * V0 + 1.5 * A0, c5 = 6 * D - 3 * V0 - 0.5 * A0, s2 = s * s, s3 = s2 * s;
      return { c: tw.c0 + V0 * s + 0.5 * A0 * s2 + c3 * s3 + c4 * s3 * s + c5 * s3 * s2, v: (V0 + A0 * s + 3 * c3 * s2 + 4 * c4 * s3 + 5 * c5 * s3 * s) / T, a: (A0 + 6 * c3 * s + 12 * c4 * s2 + 20 * c5 * s3) / (T * T), done: s >= 1 };
    }
    function gAt(t) { if (!tw) return cur; var e = twEval(t); return e.done ? tw.G1 : gOfC(e.c); }
    function advance(t) {
      if (!tw) return false;
      var e = twEval(t);
      if (e.done) { cur = tw.G1; tw = null; return true; }
      cur = gOfC(e.c); return true;
    }
    function go(G, animate) {
      target = G; ensureRoute();
      if (!animate || reduced) { tw = null; cur = G; dirty = true; schedule(); return; }
      var t = now(), c, v = 0, a = 0;
      if (tw) { var e = twEval(t); c = e.c; v = e.v; a = e.a; if (e.done) { c = cOf(tw.G1); v = a = 0; } } else c = cOf(cur);
      var c1 = cOf(G), d = c1 - c;
      if (Math.abs(d) < 1e-6 && Math.abs(v) < 1e-3) { tw = null; cur = G; dirty = true; schedule(); return; }
      var T = clamp(0.75 + 0.62 * Math.sqrt(Math.abs(d)) + 0.18 * Math.abs(d), 0.8, 5.6);
      if (v * d < 0) T += Math.min(1.2, Math.abs(v) * 0.35);
      else if (Math.abs(v) > 1e-3 && Math.abs(v) * T > 1.5 * Math.abs(d)) T = Math.max(0.6, 1.5 * Math.abs(d) / Math.abs(v));
      tw = { c0: c, v0: v, a0: a, c1: c1, G1: G, T: T * 1000, t0: t };
      schedule();
    }
    function idx(id) { return stopIndex(id); }
    function seek(id, step, animate) {
      if (dead) return api; var i = idx(id); if (i < 0) return api;
      go(gOf(i, clamp(Math.round(+step || 0), 0, info[i].n)), !!animate);
      return api;
    }

    // ---- projection helper (exact for the frame being rendered at document.timeline.currentTime)
    var PJ = new Float32Array(4);
    function project(p, out) {
      out = out || { x: 0, y: 0, depth: 0, visible: false };
      var t = doc && doc.timeline && doc.timeline.currentTime != null ? doc.timeline.currentTime : now();
      var C = camFor(gAt(t)), m = C.VP, x = p[0], y = p[1], z = p[2];
      PJ[0] = m[0] * x + m[4] * y + m[8] * z + m[12]; PJ[1] = m[1] * x + m[5] * y + m[9] * z + m[13]; PJ[3] = m[3] * x + m[7] * y + m[11] * z + m[15];
      var depth = (x - C.eye[0]) * C.fwd[0] + (y - C.eye[1]) * C.fwd[1] + (z - C.eye[2]) * C.fwd[2];
      out.depth = depth;
      if (PJ[3] <= 1e-6 || depth <= NEAR) { out.x = -1e4; out.y = -1e4; out.visible = false; return out; }
      out.x = (PJ[0] / PJ[3] * 0.5 + 0.5) * cssW; out.y = (0.5 - PJ[1] / PJ[3] * 0.5) * cssH;
      out.visible = out.x >= 0 && out.x <= cssW && out.y >= 0 && out.y <= cssH && depth < FAR;
      return out;
    }
    sc.projector = project;

    // ---- culling helpers
    var PL = new Float32Array(24);
    function planesInto(m) {
      for (var r = 0; r < 3; r++) for (var s = 0; s < 2; s++) {
        var sg = s ? -1 : 1, o = (r * 2 + s) * 4, a = m[3] + sg * m[r], b = m[7] + sg * m[4 + r], c = m[11] + sg * m[8 + r], d = m[15] + sg * m[12 + r], l = Math.hypot(a, b, c) || 1;
        PL[o] = a / l; PL[o + 1] = b / l; PL[o + 2] = c / l; PL[o + 3] = d / l;
      }
    }
    function boxVisible(mn, mx) {
      for (var q = 0; q < 6; q++) { var o = q * 4, a = PL[o], b = PL[o + 1], c = PL[o + 2]; if (a * (a > 0 ? mx[0] : mn[0]) + b * (b > 0 ? mx[1] : mn[1]) + c * (c > 0 ? mx[2] : mn[2]) + PL[o + 3] < 0) return false; }
      return true;
    }
    function boxDist(mn, mx, e) { var dx = Math.max(mn[0] - e[0], 0, e[0] - mx[0]), dy = Math.max(mn[1] - e[1], 0, e[1] - mx[1]), dz = Math.max(mn[2] - e[2], 0, e[2] - mx[2]); return Math.sqrt(dx * dx + dy * dy + dz * dz); }
    function boxesOverlap(a, b) { return a[0][0] <= b[1][0] && a[1][0] >= b[0][0] && a[0][1] <= b[1][1] && a[1][1] >= b[0][1] && a[0][2] <= b[1][2] && a[1][2] >= b[0][2]; }
    function chainVisible(n) { return n._vis; }

    // ---- draw helpers
    var ID4 = m4(), ID3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), NM3 = new Float32Array(9), curModel = null, curProg = null;
    function setModel(u, M) {
      if (M === curModel) return;
      gl.uniformMatrix4fv(u.uModel, false, M);
      if (u.uNM) gl.uniformMatrix3fv(u.uNM, false, M === ID4 ? ID3 : normalMatInto(NM3, M));
      curModel = M;
    }
    function useProg(pr) { if (curProg !== pr) { gl.useProgram(pr.p); curProg = pr; curModel = null; } }
    function drawChunkRange(ch, s, e) { if (e > s) { gl.bindVertexArray(ch.vao); gl.drawElements(gl.TRIANGLES, e - s, ch.type, s * ch.bs); frameInfo.tris += (e - s) / 3; } }

    // ---- shadows: cached static layer + dynamic overlay, composited only on change
    function casterList(mapKey) {
      var m = SH[mapKey], out = [];
      groupList.forEach(function (g) { if (g.kind !== 'rigid' || !g.cast || !g.root._vis) return; if (FOC.on && g.root.focus) return; if (mapKey === 'top' && !g.topc) return; if (!boxesOverlap(g.wb, m.box)) return; out.push(g); });
      dyn.forEach(function (n) { if (!n.shadow || !n._vis || (mapKey === 'top' && !n.topShadow)) return; if (FOC.on && n.focus) return; var ab = n._ab || (n._ab = [[0, 0, 0], [0, 0, 0]]); worldAABB(n.world, gBounds(n.geom), ab); if (!boxesOverlap(ab, m.box)) return; out.push(n); });
      return out;
    }
    // ---- character focus maps: casters flagged `focus` (the painter, and what he holds) get their own
    // tight sun and top maps, re-rendered only when they move. The light view is fixed in world space and
    // the window is snapped to whole texels at a quantised size, so a walking figure's shadow does not crawl.
    var FOC_V = { sun: lookAt(scl(SUN_DIR(), 30), [0, 0, 0], [0, 1, 0]), top: lookAt(scl(TOP_DIR(), 30), [0, 0, 0], [0, 0, -1]) };
    function SUN_DIR() { return norm([0.72, 0.55, 0.42]); }
    function TOP_DIR() { return norm([0.12, 1, 0.18]); }
    function focusCasters(top) {
      var out = [];
      groupList.forEach(function (g) { if (g.kind === 'rigid' && g.cast && g.root._vis && g.root.focus && (!top || g.topc)) out.push(g); });
      dyn.forEach(function (n) { if (n.shadow && n._vis && n.focus && (!top || n.topShadow)) { var ab = n._ab || (n._ab = [[0, 0, 0], [0, 0, 0]]); worldAABB(n.world, gBounds(n.geom), ab); out.push(n); } });
      return out;
    }
    function focusWindow(m, V, list, pad, quant) {
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], zb = SH.wide.box, i, k, p;
      list.forEach(function (x) { var b = x.lv ? x.wb : x._ab; for (i = 0; i < 8; i++) { p = xform(V, [b[i & 1][0], b[i >> 1 & 1][1], b[i >> 2 & 1][2]]); for (k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } } });
      var z0 = mn[2], z1 = mx[2];
      for (i = 0; i < 8; i++) { p = xform(V, [zb[i & 1][0], zb[i >> 1 & 1][1], zb[i >> 2 & 1][2]]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
      var size = Math.ceil((Math.max(mx[0] - mn[0], mx[1] - mn[1]) + 2 * pad) / quant) * quant, tx = size / m.res;
      var cx = Math.round((mn[0] + mx[0]) / 2 / tx) * tx, cy = Math.round((mn[1] + mx[1]) / 2 / tx) * tx;
      var key = size.toFixed(3) + ',' + cx.toFixed(5) + ',' + cy.toFixed(5) + ',' + z0.toFixed(2) + ',' + z1.toFixed(2);
      if (key !== m.key) { m.key = key; m.vp = mul(ortho(cx - size / 2, cx + size / 2, cy - size / 2, cy + size / 2, -z1 - 0.5, -z0 + 0.5), V); m.changed = true; }
      m.size = size; m.tx = tx; m.depth = z1 - z0 + 1;
    }
    function lightExtent(V, B) { var mn = [1e9, 1e9], mx = [-1e9, -1e9]; for (var i = 0; i < 8; i++) { var p = xform(V, [B[i & 1][0], B[i >> 1 & 1][1], B[i >> 2 & 1][2]]); mn[0] = Math.min(mn[0], p[0]); mn[1] = Math.min(mn[1], p[1]); mx[0] = Math.max(mx[0], p[0]); mx[1] = Math.max(mx[1], p[1]); } return Math.max(mx[0] - mn[0], mx[1] - mn[1]); }
    function updateFocus() {
      var on = tune.shadows && tune.focus !== false, sl = on ? focusCasters(false) : [], tl = on ? focusCasters(true) : [];
      var was = FOC.on; FOC.on = sl.length ? 1 : 0;
      if (!FOC.on) { FOC.metrics = null; return was !== FOC.on; }
      focusWindow(FOC.sun, FOC_V.sun, sl, 0.06, 0.25); focusWindow(FOC.top, FOC_V.top, tl.length ? tl : sl, 0.3, 0.5);
      // while he moves, the sun window renders a coarser LOD (and the soft top window always does);
      // once he has been still for a moment the sun window is re-rendered once at full detail
      [[FOC.sun, sl, 'sun'], [FOC.top, tl, 'top']].forEach(function (e) {
        var m = e[0], moved = needsComposite(m, e[1]), lvl;
        m.still = moved ? 0 : (m.still || 0) + 1;
        if (!moved && !m.changed && !(e[2] === 'sun' && m.level > 0 && m.still === 12)) return;
        lvl = e[2] === 'top' ? 2 : (moved && m.streak > 1 ? 1 : 0);
        m.streak = moved ? (m.streak || 0) + 1 : 0; m.level = lvl;
        m.changed = false;
        useProg(P.depth); gl.uniformMatrix4fv(P.depth.u.uVP, false, m.vp);
        gl.bindFramebuffer(gl.FRAMEBUFFER, m.t.fb); gl.viewport(0, 0, m.res, m.res); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 2.0); gl.depthMask(true); gl.colorMask(false, false, false, false);
        drawCasters(e[2], e[1], false, lvl); totals.focusRenders = (totals.focusRenders || 0) + 1; frameInfo.shadowPasses++;
        gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      FOC.metrics = { sunMap: FOC.sun.res, sunWindowM: +FOC.sun.size.toFixed(2), sunTexelMM: +(FOC.sun.tx * 1000).toFixed(2), topMap: FOC.top.res, topWindowM: +FOC.top.size.toFixed(2), topTexelMM: +(FOC.top.tx * 1000).toFixed(2), casters: sl.length,
        roomSunTexelMM: +(1000 * lightExtent(FOC_V.sun, SH.sun.box) / SH.sun.res).toFixed(2), roomTopTexelMM: +(1000 * lightExtent(FOC_V.top, SH.top.box) / SH.top.res).toFixed(2) };
      return was !== FOC.on;
    }
    // A dynamic caster only forces a re-composite once it has moved visibly since the last one
    // (1 cm or ~1.2 deg), changed visibility, or its cloth bounds moved: tiny sways reuse the map.
    function needsComposite(m, list) {
      var prev = m.snaps, next = new Map(), need = !prev || prev.size !== list.length;
      for (var i = 0; i < list.length; i++) {
        var x = list[i], M = x.kind === 'rigid' ? x.root.world : x.world, b = x.geom ? gBounds(x.geom) : null, s = prev && prev.get(x);
        if (!need) {
          if (!s) need = true;
          else {
            for (var k = 0; k < 11 && !need; k++) { var j = k < 9 ? [0, 1, 2, 4, 5, 6, 8, 9, 10][k] : 0; if (k < 9 ? Math.abs(M[j] - s[k]) > 0.02 : false) need = true; }
            if (!need && (Math.abs(M[12] - s[9]) > 0.01 || Math.abs(M[13] - s[10]) > 0.01 || Math.abs(M[14] - s[11]) > 0.01)) need = true;
            if (!need && b && (Math.abs(b.c[0] - s[12]) > 0.01 || Math.abs(b.c[1] - s[13]) > 0.01 || Math.abs(b.c[2] - s[14]) > 0.01 || Math.abs(b.r - s[15]) > 0.01)) need = true;
          }
        }
        next.set(x, [M[0], M[1], M[2], M[4], M[5], M[6], M[8], M[9], M[10], M[12], M[13], M[14], b ? b.c[0] : 0, b ? b.c[1] : 0, b ? b.c[2] : 0, b ? b.r : 0]);
      }
      if (need) m.snaps = next;
      return need;
    }
    function drawCasters(mapKey, list, worldToo, level) {
      var u = P.depth.u;
      if (worldToo) groupList.forEach(function (g) {
        if (g.kind !== 'world' || !g.cast || !boxesOverlap(g.aabb, SH[mapKey].box)) return;
        if (mapKey === 'top' && !g.topc) return;
        setModel(u, ID4);
        var L = g.lv[0]; L.chunks.forEach(function (ch) { if (mapKey === 'top') drawChunkRange(ch, ch.topS, ch.topE); else drawChunkRange(ch, ch.castS, ch.castE); frameInfo.shadowDraws++; });
      });
      list.forEach(function (x) {
        if (x.kind === 'rigid') { setModel(u, x.root.world); var L = x.lv[Math.min(level, x.lv.length - 1)]; L.chunks.forEach(function (ch) { if (mapKey === 'top') drawChunkRange(ch, ch.topS, ch.topE); else drawChunkRange(ch, ch.castS, ch.castE); frameInfo.shadowDraws++; }); }
        else { var G = gpuGeom(lodGeom(x.geom, level)); setModel(u, x.world); gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, G.count, G.type, 0); frameInfo.shadowDraws++; frameInfo.tris += G.count / 3; }
      });
    }
    function updateShadows(wideOn) {
      if (!tune.shadows) { FOC.on = 0; return; }
      updateFocus();
      var keys = wideOn ? ['sun', 'top', 'wide'] : ['sun', 'top'];
      keys.forEach(function (k) {
        var m = SH[k], list = casterList(k);
        if (m.staticVer === staticVer && !needsComposite(m, list)) return;
        if (m.staticVer !== staticVer) needsComposite(m, list);
        useProg(P.depth); gl.uniformMatrix4fv(P.depth.u.uVP, false, m.vp);
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.0, 3.0); gl.depthMask(true); gl.colorMask(false, false, false, false);
        if (m.staticVer !== staticVer) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, m.st.fb); gl.viewport(0, 0, m.res, m.res); gl.clear(gl.DEPTH_BUFFER_BIT);
          drawCasters(k, [], true, 0); m.staticVer = staticVer; totals.shadowPasses++; frameInfo.shadowPasses++;
        }
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, m.st.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, m.wk.fb);
        gl.blitFramebuffer(0, 0, m.res, m.res, 0, 0, m.res, m.res, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, m.wk.fb); gl.viewport(0, 0, m.res, m.res);
        drawCasters(k, list, false, 1); totals.composites++; frameInfo.shadowPasses++;
        gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    // ---- main + ink passes
    var visList = [];
    // finest level whose mean triangle edge still projects to >= ~3 px; hysteresis avoids flicker at the switch
    var LOD_PX = 3;
    function lodPick(ppm, edge, levels, prev) {
      if (!tune.lod || levels < 2) return 0;
      var T = LOD_PX * Q.lodBias, l = levels - 1;
      for (var L = 0; L < levels; L++) if (ppm * edge[L] >= T) { l = L; break; }
      if (prev != null && prev < levels && l !== prev) {
        if (l < prev && ppm * edge[l] < T * 1.15) l = prev;          // refine only with margin
        else if (l > prev && ppm * edge[prev] >= T / 1.15) l = prev; // coarsen only with margin
      }
      return l;
    }
    function dynEdges(n) {
      var g = n.geom;
      if (n._edges && n._edgesV === g.ver) return n._edges;
      var s = maxScale(n.world), ok = !!(g.lods && lodOk(g));
      n._edges = [0, 1, 2].map(function (L) { return edgeOf(ok ? g.lod(L) : g) * s; }); n._edgesV = g.ver; n._nl = ok ? 3 : 1;
      return n._edges;
    }
    function collect(C, outsideOn) {
      visList.length = 0;
      var e = C.eye, ppmK = H / (2 * Math.tan(C.fovy / 2));
      for (var i = 0; i < groupList.length; i++) {
        var g = groupList[i];
        if (g.kind === 'world') { if (g.outside && !outsideOn) continue; }
        else if (!g.root._vis) continue;
        var wb = g.wb;
        if (!boxVisible(wb[0], wb[1])) continue;
        g._d = boxDist(wb[0], wb[1], e); g._ppm = ppmK / Math.max(g._d, 0.05); g.lodLevel = lodPick(g._ppm, g.edge, g.lv.length, g.lodLevel);
        visList.push(g);
      }
      for (i = 0; i < dyn.length; i++) {
        var n = dyn[i]; if (!n._vis) continue;
        if (n.outside && !outsideOn) continue;
        var ab = n._ab || (n._ab = [[0, 0, 0], [0, 0, 0]]); worldAABB(n.world, gBounds(n.geom), ab);
        if (!boxVisible(ab[0], ab[1])) continue;
        n._d = boxDist(ab[0], ab[1], e); n._ppm = ppmK / Math.max(n._d, 0.05); var ed = dynEdges(n); n.lodLevel = lodPick(n._ppm, ed, n._nl, n.lodLevel);
        visList.push(n);
      }
      visList.sort(function (a, b) { return a._d - b._d; });
    }
    function drawPre(C) { // depth only, opaque geometry at the same LOD the colour pass will use
      var u = P.pre.u, cullOn = true; useProg(P.pre); gl.uniformMatrix4fv(u.uVP, false, C.VP);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.colorMask(false, false, false, false); gl.depthMask(true); gl.depthFunc(gl.LESS);
      for (var i = 0; i < visList.length; i++) {
        var x = visList[i], isG = !!x.lv;
        if (isG ? x.variant[1] === 'a' : x.mat.alphaTest > 0) continue;
        // only surfaces that are cheap per covered pixel (walls, floor, furniture) go in: dense meshes would just double vertex work
        var bb = isG ? x.wb : x._ab, ext = Math.max(bb[1][0] - bb[0][0], bb[1][1] - bb[0][1], bb[1][2] - bb[0][2]) * x._ppm, tr = isG ? x.lv[x.lodLevel].tris : x.geom.idx.length / 3;
        if (tr / Math.max(1, ext * ext) > 0.06) continue;
        var dbl = isG ? x.variant[0] === 'd' : x.mat.side === 'double';
        if (dbl === cullOn) { cullOn = !dbl; if (cullOn) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE); }
        if (isG) { setModel(u, x.kind === 'world' ? ID4 : x.root.world); var L = x.lv[x.lodLevel]; for (var c = 0; c < L.chunks.length; c++) { var ch = L.chunks[c]; gl.bindVertexArray(ch.vao); gl.drawElements(gl.TRIANGLES, ch.count, ch.type, 0); frameInfo.preDraws++; } }
        else { var G = gpuGeom(lodGeom(x.geom, x.lodLevel)); setModel(u, x.world); gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, G.count, G.type, 0); frameInfo.preDraws++; }
      }
      if (!cullOn) gl.enable(gl.CULL_FACE);
      gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); prePassed = true;
    }
    var prePassed = false;
    function drawMain(C) {
      var cullOn = true;
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      for (var pass = 0; pass < 2; pass++) { // opaque first, alpha-tested after
        if (pass === 1 && prePassed) { gl.depthMask(true); gl.depthFunc(gl.LEQUAL); }
        for (var i = 0; i < visList.length; i++) {
          var x = visList[i], isG = !!x.lv, alpha = isG ? x.variant[1] === 'a' : x.mat.alphaTest > 0;
          if (alpha !== (pass === 1)) continue;
          var pr = alpha ? P.alpha : P.main; if (curProg !== pr) { useProg(pr); setFrameUniforms(pr, C); }
          var dbl = isG ? x.variant[0] === 'd' : x.mat.side === 'double';
          if (dbl === cullOn) { cullOn = !dbl; if (cullOn) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE); }
          if (isG) {
            setModel(pr.u, x.kind === 'world' ? ID4 : x.root.world);
            var L = x.lv[x.lodLevel]; frameInfo.lod[x.lodLevel]++;
            for (var c = 0; c < L.chunks.length; c++) { var ch = L.chunks[c]; gl.bindVertexArray(ch.vao); gl.drawElements(gl.TRIANGLES, ch.count, ch.type, 0); frameInfo.draws++; frameInfo.tris += ch.count / 3; }
          } else {
            var G = gpuGeom(lodGeom(x.geom, x.lodLevel));
            setModel(pr.u, x.world); gl.vertexAttribI4ui(4, slotOf(x.mat), 0, 0, 0);
            gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, G.count, G.type, 0); frameInfo.draws++; frameInfo.tris += G.count / 3;
          }
        }
      }
      if (!cullOn) gl.enable(gl.CULL_FACE);
    }
    function drawInk(C) {
      gl.depthMask(true); gl.depthFunc(gl.LESS); prePassed = false;
      if (!tune.ink) return;
      var u = P.ink.u; useProg(P.ink);
      gl.uniformMatrix4fv(u.uVP, false, C.VP); gl.uniform3fv(u.uInk, LIGHT.ink);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
      for (var i = 0; i < visList.length; i++) {
        var x = visList[i];
        if (x.lv) {
          if (!(x.maxOut > 0) || x._ppm * x.maxOut < 0.45) continue;
          gl.uniform1f(u.uHullScale, 1); setModel(u, x.kind === 'world' ? ID4 : x.root.world);
          var L = x.lv[x.lodLevel];
          for (var c = 0; c < L.chunks.length; c++) { var ch = L.chunks[c]; if (ch.ink > 0) { drawChunkRange(ch, 0, ch.ink); frameInfo.inkDraws++; } }
        } else {
          var th = x.mat.outline; if (!(th > 0) || x._ppm * th < 0.45) continue;
          var G = gpuGeom(lodGeom(x.geom, x.lodLevel)); gl.uniform1f(u.uHullScale, th); setModel(u, x.world);
          gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, G.count, G.type, 0); frameInfo.inkDraws++; frameInfo.tris += G.count / 3;
        }
      }
      gl.cullFace(gl.BACK);
    }
    var frameU = { wideOn: 0 };
    function setFrameUniforms(pr, C) {
      var u = pr.u;
      gl.uniformMatrix4fv(u.uVP, false, C.VP);
      gl.uniform1i(u.uMatTex, 0); gl.uniform1i(u.uAtlas, 1); gl.uniform1i(u.uSunSM, 2); gl.uniform1i(u.uTopSM, 3); gl.uniform1i(u.uWideSM, 4);
      gl.uniform1f(u.uPage, atlas.page);
      gl.uniformMatrix4fv(u.uSunVP, false, SH.sun.vp); gl.uniformMatrix4fv(u.uTopVP, false, SH.top.vp); gl.uniformMatrix4fv(u.uWideVP, false, SH.wide.vp);
      gl.uniform3f(u.uTx, 1 / SH.sun.res, 1 / SH.wide.res, 1 / SH.top.res); gl.uniform1f(u.uWideOn, frameU.wideOn);
      gl.uniform3fv(u.uSunDir, SUN); gl.uniform3fv(u.uTopDir, TOP); gl.uniform3fv(u.uSunCol, LIGHT.sunCol); gl.uniform3fv(u.uTopCol, LIGHT.topCol);
      gl.uniform3fv(u.uSkyCol, LIGHT.sky); gl.uniform3fv(u.uGndCol, LIGHT.gnd); gl.uniform3fv(u.uLampPos, LIGHT.lampPos); gl.uniform3fv(u.uLampCol, LIGHT.lampCol);
      gl.uniform3fv(u.uFillPos, LIGHT.fillPos); gl.uniform3fv(u.uFillCol, LIGHT.fillCol);
      gl.uniform3f(u.uWinPos, ROOM.x1, (ROOM.window.sill + ROOM.window.head) / 2, (ROOM.window.z0 + ROOM.window.z1) / 2); gl.uniform3fv(u.uWinCol, LIGHT.winCol);
      gl.uniform1f(u.uContact, 0.3 / (SH.top.box[1][1] - SH.top.box[0][1] + 1)); gl.uniform3fv(u.uCam, C.eye); gl.uniform3fv(u.uHaze, LIGHT.haze);
      gl.uniform3f(u.uRoomMin, ROOM.x0, 0, ROOM.z0); gl.uniform3f(u.uRoomMax, ROOM.x1, ROOM.h, ROOM.z1);
      gl.uniform1f(u.uExposure, LIGHT.exposure); gl.uniform1f(u.uShaft, tune.shaft ? LIGHT.shaft : 0);
      gl.uniformMatrix3fv(u.uBeamM, false, beamM); gl.uniform3fv(u.uBeamO, beamO); gl.uniform1fv(u.uBeamS, beamS);
      gl.uniform1f(u.uTent, tune.tent === false ? 0 : 1);
      gl.uniform1i(u.uFocSM, 5); gl.uniform1i(u.uFocD, 6); gl.uniform1i(u.uFocTopSM, 7); gl.uniform1f(u.uFocOn, FOC.on && tune.shadows && tune.focusShade !== false ? (tune.focusDebug ? 2 : 1) : 0);
      gl.uniformMatrix4fv(u.uFocVP, false, FOC.sun.vp); gl.uniformMatrix4fv(u.uFocTopVP, false, FOC.top.vp);
      var fs = FOC.sun.size || 1, ft = FOC.top.size || 1;
      gl.uniform4f(u.uFocTx, 1 / FOC.sun.res, fs / FOC.sun.res, FOC.sun.depth || 1, tune.focusPart || 0);   // w: 0 both, 1 top only, 2 sun only (measurement)
      gl.uniform4f(u.uFocTopTx, 1 / FOC.top.res, 0.03 / ft, 0.16 / (FOC.top.depth || 1), 0);
    }
    function bindFrameTextures() {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, matTex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, atlas.tex);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, SH.sun.wk.tex);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, SH.top.wk.tex);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, SH.wide.wk.tex);
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, FOC.sun.t.tex);
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, FOC.sun.t.tex); gl.bindSampler(6, FOC.raw);
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, FOC.top.t.tex);
      gl.activeTexture(gl.TEXTURE0);
    }
    function drawSky(C) {
      useProg(P.sky); gl.uniformMatrix4fv(P.sky.u.uInvVP, false, C.inv); gl.uniform3fv(P.sky.u.uCam, C.eye);
      gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); frameInfo.draws++;
      gl.depthMask(true); gl.depthFunc(gl.LESS); gl.enable(gl.CULL_FACE);
    }
    // one throwaway pass over every LOD of every batch and every program so first visits never compile or upload
    function prewarm() {
      var t0 = now(), C = camFor(cur);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, 1, 1); gl.enable(gl.DEPTH_TEST); bindFrameTextures();
      [P.main, P.alpha].forEach(function (pr) {
        useProg(pr); setFrameUniforms(pr, C);
        groupList.forEach(function (g) { setModel(pr.u, g.kind === 'world' ? ID4 : g.root.world); g.lv.forEach(function (L) { L.chunks.forEach(function (ch) { gl.bindVertexArray(ch.vao); gl.drawElements(gl.TRIANGLES, Math.min(ch.count, 3), ch.type, 0); }); }); });
        dyn.forEach(function (n) { [0, 1, 2].forEach(function (l) { var G = gpuGeom(lodGeom(n.geom, l)); setModel(pr.u, n.world); gl.vertexAttribI4ui(4, slotOf(n.mat), 0, 0, 0); gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, Math.min(G.count, 3), G.type, 0); }); });
      });
      useProg(P.pre); gl.uniformMatrix4fv(P.pre.u.uVP, false, C.VP); groupList.forEach(function (g) { g.lv.forEach(function (L) { L.chunks.forEach(function (ch) { gl.bindVertexArray(ch.vao); gl.drawElements(gl.TRIANGLES, Math.min(ch.count, 3), ch.type, 0); }); }); });
      useProg(P.ink); groupList.forEach(function (g) { g.lv.forEach(function (L) { L.chunks.forEach(function (ch) { gl.bindVertexArray(ch.vao); gl.drawElements(gl.TRIANGLES, Math.min(ch.count, 3), ch.type, 0); }); }); });
      drawSky(C);
      gl.bindVertexArray(null); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      timing.prewarmMs = now() - t0; warmed = true;
    }
    function pollQueries() {
      while (queries.length) {
        var q = queries[0];
        if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
        if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) { gpuMs.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); if (gpuMs.length > 240) gpuMs.shift(); }
        gl.deleteQuery(q); queries.shift();
      }
    }
    var queries = [];
    function render(tNow, force) {
      if (lost || dead) return;
      var c0 = now(), qq = null;
      frameNo++;
      var time = reduced ? 0 : ((tNow || c0) - t0) / 1000;
      fillState(cur, time);
      var outsideOn = S.outside > 0.001 || !inRoom(poseAt(cur).eye, 0.05);
      if (sc.outsideGroup) sc.outsideGroup.visible = outsideOn;
      for (var f = 0; f < sc.frames.length; f++) try { sc.frames[f](S); } catch (e) { console.warn('[ArtisanRoom] onFrame', e); sc.frames.splice(f--, 1); }
      for (var i = 0; i < dyn.length; i++) { var dn = dyn[i]; if (dn.geom.dynamic && !reduced && dn._vis) dn.geom.update(time); }
      var moved = updateWorlds(), mchg;
      if (!built || sc.structDirty) {
        var tb = now(); rebuildStructure(); syncMats(); if (!atlas || atlasStale()) buildAtlas(); syncMats(); timing.buildMs = (timing.buildMs || 0) + (now() - tb); moved = true; built = true;
        if (sc.structDirty) updateWorlds();
      }
      mchg = syncMats();
      refreshBounds();
      if (!warmed) prewarm();
      size();
      var C = camFor(cur);
      var camChanged = C.G !== lastG || lastCam !== C.pose;
      if (!camChanged && !moved && !force && !mchg) { totals.skipped++; return; }
      lastG = C.G; lastCam = C.pose;
      if (tq && queries.length < 6) { qq = gl.createQuery(); gl.beginQuery(tq.TIME_ELAPSED_EXT, qq); }
      frameInfo.draws = frameInfo.tris = frameInfo.inkDraws = frameInfo.shadowDraws = frameInfo.shadowPasses = frameInfo.preDraws = 0; frameInfo.lod[0] = frameInfo.lod[1] = frameInfo.lod[2] = 0;
      curProg = null; curModel = null;
      frameU.wideOn = outsideOn ? 1 : 0;
      updateShadows(outsideOn);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.clearColor(0.86, 0.85, 0.8, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      planesInto(C.VP); collect(C, outsideOn); bindFrameTextures();
      curProg = null; if (tune.prepass) drawPre(C); drawMain(C); drawInk(C); drawSky(C); gl.depthFunc(gl.LESS); gl.depthMask(true);
      gl.bindVertexArray(null);
      if (qq) { gl.endQuery(tq.TIME_ELAPSED_EXT); queries.push(qq); } if (tq) pollQueries();
      adapt();
      var c1 = now();
      frameMs.push(c1 - c0); if (frameMs.length > 240) frameMs.shift();
      if (!timing.firstFrameMs) timing.firstFrameMs = c1 - T0;
      if (S.id !== lastStopAttr) { canvas.setAttribute('data-room-stop', S.id); lastStopAttr = S.id; }
      var gs = cur.toFixed(3); if (gs !== lastGAttr || tw) { canvas.setAttribute('data-room-g', gs); lastGAttr = gs; }
    }
    function refreshBounds() {
      for (var i = 0; i < groupList.length; i++) { var g = groupList[i]; if (g.kind === 'rigid') worldAABB(g.root.world, { mn: g.aabb[0], mx: g.aabb[1] }, g.wb); }
    }
    // adaptive resolution: a safety net with a floor; changes apply when the camera is at rest
    var adaptAt = 0, pinRes = false, warmAt = 0;
    function adapt() {
      if (opts.adaptive === false || pinRes || frameNo - adaptAt < 45) return;
      // warm-up grace: the first seconds (shader and texture first use, atlas upload) are not representative;
      // they used to push every session to the 0.72 floor for good. Discard them once.
      var tn = now(); if (!warmAt) warmAt = tn + 4000;
      if (warmAt > 0 && tn < warmAt) return;
      if (warmAt > 0) { warmAt = -1; gpuMs.length = 0; gapMs.length = 0; return; }
      var src = gpuMs.length >= 12 ? gpuMs : gapMs, recent = src.slice(-24); if (recent.length < 12) return;
      var avg = recent.reduce(function (a, b) { return a + b; }, 0) / recent.length, useGpu = src === gpuMs;
      var hi = useGpu ? 14.5 : 19, lo = useGpu ? 8.5 : 15.5, want = resScale, up = Math.min(1, resScale + 0.14), grow = (up / resScale) * (up / resScale);
      if (avg > hi && resScale > 0.72) want = Math.max(0.72, resScale - 0.14);
      // step back up when the predicted cost at the next scale (pixels grow with its square) stays clear of `hi`
      else if (resScale < 1 && (avg < lo || (useGpu && avg * grow < hi * 0.88))) want = up;
      if (want !== resScale) { resPending = want; adaptAt = frameNo; }
      if (resPending && (!tw || avg > (useGpu ? 26 : 34))) { resScale = resPending; resPending = 0; gpuMs.length = 0; gapMs.length = 0; adaptAt = frameNo; dirty = true; }
    }

    // ---- scheduling
    function canRun() { return !dead && !lost && !paused && !(doc && doc.hidden) && onScreen; }
    function schedule() { if (!raf && canRun()) raf = root.requestAnimationFrame(tick); }
    function tick(t) {
      raf = 0; if (!canRun()) { lastFrameAt = 0; return; }
      // a character in motion (sc.active, set from onFrame via A.active) gets every frame, not the 30 fps idle rate
      var moving = advance(t), lifeOn = life && !reduced, draw = moving || dirty || (lifeOn && (sc.active || t - lastLife >= 33));
      if (draw) { var force = dirty; if (lifeOn) lastLife = t; dirty = false; render(t, force || moving); }
      // frame pacing is only sampled while the camera moves (idle life frames are throttled to 30 fps on purpose)
      if (moving && lastFrameAt) { gapMs.push(t - lastFrameAt); if (gapMs.length > 240) gapMs.shift(); }
      lastFrameAt = moving ? t : 0;
      if (moving || tw || lifeOn || dirty) raf = root.requestAnimationFrame(tick);
    }

    // ---- observers
    function onResize() { measureCss(); dirty = true; schedule(); }
    var ro = root.ResizeObserver ? new root.ResizeObserver(onResize) : null; if (ro) ro.observe(canvas); else root.addEventListener('resize', onResize);
    var io = root.IntersectionObserver ? new root.IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; if (onScreen) { dirty = true; schedule(); } }) : null; if (io) io.observe(canvas);
    function onVis() { if (doc.hidden) { if (raf) root.cancelAnimationFrame(raf); raf = 0; if (tw) { cur = tw.G1; tw = null; } } else { dirty = true; schedule(); } }
    if (doc) doc.addEventListener('visibilitychange', onVis);
    function onMQ() { reduced = isReduced(); if (reduced && tw) { cur = tw.G1; tw = null; } dirty = true; schedule(); }
    if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMQ); else if (mq.addListener) mq.addListener(onMQ); }
    function onLost(e) { e.preventDefault(); lost = true; if (raf) root.cancelAnimationFrame(raf); raf = 0; }
    function onRestored() {
      lost = false;
      try { Object.keys(groups).forEach(function (k) { groups[k].lv = null; }); groups = {}; groupList = []; geoCache = new WeakMap(); initGL(); built = false; warmed = false; staticVer++; dirty = true; schedule(); }
      catch (e) { console.warn('[ArtisanRoom] restore failed', e); if (opts.onFallback) opts.onFallback('context-restore-failed'); }
    }
    canvas.addEventListener('webglcontextlost', onLost, false); canvas.addEventListener('webglcontextrestored', onRestored, false);

    function readStats() {
      function pct(a, p) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }
      var avg = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; };
      var triTotal = 0; groupList.forEach(function (g) { triTotal += g.lv[0].tris; }); dyn.forEach(function (n) { triTotal += n.geom.idx.length / 3; });
      return {
        frames: frameMs.length, cpuAvg: avg(frameMs), cpuP95: pct(frameMs, 0.95), gpuAvg: gpuMs.length ? avg(gpuMs) : null, gpuP95: gpuMs.length ? pct(gpuMs, 0.95) : null,
        gapAvg: avg(gapMs), gapP95: pct(gapMs, 0.95), nodes: sc.nodes.length, batches: groupList.length, dynamic: dyn.length, quality: low ? 'low' : 'high', resScale: resScale, W: W, H: H,
        draws: frameInfo.draws, inkDraws: frameInfo.inkDraws, preDraws: frameInfo.preDraws, shadowDraws: frameInfo.shadowDraws, shadowPasses: frameInfo.shadowPasses, tris: Math.round(frameInfo.tris), lod: frameInfo.lod.slice(),
        trisTotal: triTotal, materials: mats.length - 1, atlas: atlas ? { layers: atlas.layers, page: atlas.page, tiles: atlas.count, ms: Math.round(atlas.ms), mb: atlas.mb, srcMpx: atlas.srcMpx, usedMpx: atlas.usedMpx } : null,
        shadowRenders: totals.shadowPasses, shadowComposites: totals.composites, skippedFrames: totals.skipped, demotions: demotions, build: buildStats,
        timing: { compileMs: Math.round(timing.compileMs || 0), buildMs: Math.round(timing.buildMs || 0), prewarmMs: Math.round(timing.prewarmMs || 0), firstFrameMs: timing.firstFrameMs ? Math.round(timing.firstFrameMs) : null },
        settled: !tw, outside: S.outside, focusShadow: FOC.metrics, focusRenders: totals.focusRenders || 0
      };
    }
    // ---- walkable floor, from the scene itself: every visible triangle that reaches into a standing
    // body's height band (9 cm .. 1.95 m) marks the 5 cm cells under its footprint; near-flat surfaces
    // below 25 cm (floor, ground, rugs, cloths, threshold) stay walkable. `top` is the tallest surface per
    // cell (below 2.2 m), for line-of-sight tests; `dist` is the clearance to the nearest blocked cell (m).
    var floorCache = null;
    function floorMap(o) {
      o = o || {};
      if (floorCache && !o.force) return floorCache;
      var t0 = now(), C = 0.05, X0 = -4.2, Z0 = -6.6, NX = 168, NZ = 464, occ = new Uint8Array(NX * NZ), top = new Float32Array(NX * NZ), bot = new Float32Array(NX * NZ).fill(9), seen = 0;
      var skip = o.skip || /^(vg-(?!chair)|mask-half-painted|@)/;
      updateWorlds();
      // the courtyard counts even while it is not drawn (it is hidden whenever the camera is indoors)
      function skipped(n) { for (var q = n; q; q = q.parent) { if ((q.name && (skip.test(q.name) || q.name === 'exterior.sky')) || q.removed || (!q.visible && q !== sc.outsideGroup && q.name !== 'exterior' && q.name !== 'exterior.content')) return true; } return false; }
      sc.nodes.forEach(function (n) {
        var g = n.geom; if (!g || n.removed || !g.idx || !g.idx.length || !g.p) return;
        if (skipped(n)) return;
        var M = n.world, p = g.p, I = g.idx, V = p.length / 3, wx = new Float32Array(V), wy = new Float32Array(V), wz = new Float32Array(V), i, j, t;
        for (i = 0; i < V; i++) { var x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; wx[i] = M[0] * x + M[4] * y + M[8] * z + M[12]; wy[i] = M[1] * x + M[5] * y + M[9] * z + M[13]; wz[i] = M[2] * x + M[6] * y + M[10] * z + M[14]; }
        for (t = 0; t < I.length; t += 3) {
          var a = I[t], b = I[t + 1], c = I[t + 2], ylo = Math.min(wy[a], wy[b], wy[c]), yhi = Math.max(wy[a], wy[b], wy[c]);
          if (ylo > 2.2 || yhi < 0.09) continue;
          var ux = wx[b] - wx[a], uy = wy[b] - wy[a], uz = wz[b] - wz[a], vx = wx[c] - wx[a], vy = wy[c] - wy[a], vz = wz[c] - wz[a];
          var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          var block = ylo < 1.95 && !(Math.abs(ny / nl) > 0.92 && yhi < 0.25);
          var i0 = Math.max(0, Math.floor((Math.min(wx[a], wx[b], wx[c]) - X0) / C)), i1 = Math.min(NX - 1, Math.floor((Math.max(wx[a], wx[b], wx[c]) - X0) / C));
          var j0 = Math.max(0, Math.floor((Math.min(wz[a], wz[b], wz[c]) - Z0) / C)), j1 = Math.min(NZ - 1, Math.floor((Math.max(wz[a], wz[b], wz[c]) - Z0) / C));
          if (i1 < i0 || j1 < j0 || (i1 - i0 + 1) * (j1 - j0 + 1) > 20000) continue;
          seen++;
          for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) { var k = j * NX + i; if (block) occ[k] = 1; if (yhi > top[k]) top[k] = yhi; if (yhi > 0.12 && ylo < bot[k]) bot[k] = ylo; }
        }
      });
      // clearance: exact-ish Euclidean distance transform (8SSEDT, two sweeps of nearest-site vectors)
      var BIG = 1e4, ox = new Float32Array(NX * NZ), oz = new Float32Array(NX * NZ), i2, j2;
      for (i2 = 0; i2 < NX * NZ; i2++) { ox[i2] = occ[i2] ? 0 : BIG; oz[i2] = occ[i2] ? 0 : BIG; }
      function d2(k) { return ox[k] * ox[k] + oz[k] * oz[k]; }
      function cmp(k, i, j, di, dj) { var ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) return; var q = jj * NX + ii, ax = ox[q] + di, az = oz[q] + dj; if (ax * ax + az * az < d2(k)) { ox[k] = ax; oz[k] = az; } }
      for (j2 = 0; j2 < NZ; j2++) { for (i2 = 0; i2 < NX; i2++) { var k1 = j2 * NX + i2; cmp(k1, i2, j2, -1, 0); cmp(k1, i2, j2, 0, -1); cmp(k1, i2, j2, -1, -1); cmp(k1, i2, j2, 1, -1); } for (i2 = NX - 1; i2 >= 0; i2--) cmp(j2 * NX + i2, i2, j2, 1, 0); }
      for (j2 = NZ - 1; j2 >= 0; j2--) { for (i2 = NX - 1; i2 >= 0; i2--) { var k2 = j2 * NX + i2; cmp(k2, i2, j2, 1, 0); cmp(k2, i2, j2, 0, 1); cmp(k2, i2, j2, 1, 1); cmp(k2, i2, j2, -1, 1); } for (i2 = 0; i2 < NX; i2++) cmp(j2 * NX + i2, i2, j2, -1, 0); }
      var dist = new Float32Array(NX * NZ); for (i2 = 0; i2 < NX * NZ; i2++) dist[i2] = occ[i2] ? 0 : Math.max(0, Math.sqrt(d2(i2)) - 0.5) * C;
      floorCache = { x0: X0, z0: Z0, cell: C, nx: NX, nz: NZ, occ: occ, top: top, bot: bot, dist: dist, tris: seen, ms: Math.round(now() - t0) };
      return floorCache;
    }
    // project a world point with the settled camera of a given beat (for placing the guide before the camera arrives)
    var stopCams = {};
    function projectStop(id, step, p, out) {
      var i = idx(id); if (i < 0) return null;
      ensureRoute();
      var k = clamp(Math.round(+step || 0), 0, info[i].n), key = id + '.' + k + '|' + cssW + 'x' + cssH, C = stopCams[key];
      if (!C || sc.routeDirty) {
        var G = gOf(i, k), pose = poseAt(G), fov = cssW / cssH < 0.8 ? pose.fov * lerp(1, 28 / 36, s05Weight(G)) : pose.fov;
        C = { V: m4(), P: m4(), VP: m4(), eye: pose.eye.slice(), fwd: pose.fwd.slice() };
        lookAtInto(C.V, pose.eye, pose.tgt); projInto(C.P, fov, freeRect(cssW, cssH, G)); mulInto(C.VP, C.P, C.V); stopCams[key] = C;
      }
      out = out || {};
      var m = C.VP, x = p[0], y = p[1], z = p[2], w = m[3] * x + m[7] * y + m[11] * z + m[15];
      var depth = (x - C.eye[0]) * C.fwd[0] + (y - C.eye[1]) * C.fwd[1] + (z - C.eye[2]) * C.fwd[2];
      out.depth = depth; out.eye = C.eye; out.w = cssW; out.h = cssH;
      if (w <= 1e-6 || depth <= NEAR) { out.x = out.y = -1e4; out.visible = false; return out; }
      out.x = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * cssW; out.y = (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * cssH;
      out.visible = out.x >= 0 && out.x <= cssW && out.y >= 0 && out.y <= cssH;
      return out;
    }
    A.floor = floorMap; A.projectStop = function (id, step, p, out) { return projectStop(id, step, p, out); };
    function check() {
      var res = [], keep = cur, keepTw = tw; tw = null;
      for (var i = 0; i < NS; i++) {
        var ks = info[i].n ? [0, info[i].n] : [0];
        for (var j = 0; j < ks.length; j++) {
          cur = gOf(i, ks[j]); render(undefined, true);
          var fr = freeRect(cssW, cssH), sx = W / fr.cw;
          var w = Math.min(W, Math.round(fr.w * sx * 0.6)), h = Math.min(H, Math.round(fr.h * sx * 0.6)), px = new Uint8Array(w * h * 4);
          var cx = Math.round((fr.x + fr.w / 2) * sx), cyy = H - Math.round((fr.y + fr.h / 2) * sx);
          gl.readPixels(clamp(cx - (w >> 1), 0, W - w), clamp(cyy - (h >> 1), 0, H - h), w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
          var s = 0, s2 = 0, n = 0;
          for (var q = 0; q < px.length; q += 4 * 7) { var l = (0.2126 * px[q] + 0.7152 * px[q + 1] + 0.0722 * px[q + 2]) / 255; s += l; s2 += l * l; n++; }
          var m = s / n, v = s2 / n - m * m;
          res.push({ id: info[i].id, step: ks[j], ok: m > 0.04 && m < 0.97 && v > 0.0008, lum: +m.toFixed(3), var: +v.toFixed(4) });
        }
      }
      cur = keep; tw = keepTw; dirty = true; schedule();
      return res;
    }
    // route clearance against furniture envelopes and keep-out volumes
    function clearance(step) {
      ensureRoute(); step = step || 0.01;
      var boxes = OBSTACLES.concat(sc.keepOut), out = [], worst = { d: 1e9 };
      for (var G = 0; G <= gMax() + 1e-9; G += step) {
        var e = poseAt(Math.min(G, gMax())).eye, best = { d: 1e9 };
        boxes.forEach(function (b) { var d = boxDist(b[1], b[2], e); if (d < best.d) best = { d: d, name: b[0] }; });
        if (best.d < worst.d) worst = { d: best.d, name: best.name, G: +G.toFixed(3), eye: e.map(function (v) { return +v.toFixed(3); }) };
        if (best.d < 0.3) out.push({ G: +G.toFixed(3), d: +best.d.toFixed(3), name: best.name, eye: e.map(function (v) { return +v.toFixed(3); }) });
      }
      return { worst: worst, under30cm: out };
    }
    function destroy() {
      if (dead) return; dead = true; if (raf) root.cancelAnimationFrame(raf); raf = 0;
      if (ro) ro.disconnect(); else root.removeEventListener('resize', onResize); if (io) io.disconnect();
      if (doc) doc.removeEventListener('visibilitychange', onVis);
      if (mq) { if (mq.removeEventListener) mq.removeEventListener('change', onMQ); else if (mq.removeListener) mq.removeListener(onMQ); }
      canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored);
      try {
        if (!gl.isContextLost()) {
          groupList.forEach(freeGroup); dyn.forEach(function (n) { [0, 1, 2].forEach(function (l) { var G = geoCache.get(lodGeom(n.geom, l)); if (G) freeGpu(G); }); });
          Object.keys(SH).forEach(function (k) { [SH[k].st, SH[k].wk].forEach(function (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }); });
          [FOC.sun, FOC.top].forEach(function (m) { if (m.t) { gl.deleteTexture(m.t.tex); gl.deleteFramebuffer(m.t.fb); } }); if (FOC.raw) gl.deleteSampler(FOC.raw);
          if (atlas) gl.deleteTexture(atlas.tex); gl.deleteTexture(matTex); gl.deleteVertexArray(emptyVAO);
          Object.keys(P).forEach(function (k) { gl.deleteProgram(P[k].p); });
        }
      } catch (e) { }
      var k = MOUNTS.indexOf(api); if (k >= 0) MOUNTS.splice(k, 1);
    }
    var api = {
      fallback: false, seek: seek, destroy: destroy, check: check, stats: readStats, project: project, clearance: clearance, floor: floorMap, projectStop: projectStop,
      pause: function () { paused = true; if (raf) root.cancelAnimationFrame(raf); raf = 0; return api; },
      resume: function () { paused = false; dirty = true; schedule(); return api; },
      resize: function () { onResize(); return api; },
      settle: function () { if (tw) { cur = tw.G1; tw = null; dirty = true; schedule(); } return api; },
      get position() { return cur; }, get target() { return target; }, get camera() { return lastCam ? { eye: lastCam.eye.slice(), tgt: lastCam.tgt.slice(), fov: lastCam.fov, loc: lastCam.loc } : null; }, get settled() { return !tw; },
      scene: A, _runDefine: runDefine,
      _tune: function (o) { o = o || {}; ['shadows', 'ink', 'shaft', 'lod', 'prepass', 'focusDebug', 'focus', 'tent', 'focusShade'].forEach(function (k) { if (o[k] != null) tune[k] = !!o[k]; }); if (o.steps != null) tune.shaft = o.steps > 0;
        if (o.focusPart != null) tune.focusPart = +o.focusPart;
        if (o.res != null) { pinRes = o.res > 0; if (o.res > 0) { resScale = o.res; resPending = 0; } } gpuMs.length = 0; frameMs.length = 0; gapMs.length = 0; dirty = true; schedule(); return readStats(); },
      _focus: function (p) { var q = p ? xform(FOC.sun.vp, p) : null; return { on: FOC.on, key: FOC.sun.key, size: FOC.sun.size, depth: FOC.sun.depth, q: q, qt: p ? xform(FOC.top.vp, p) : null, renders: totals.focusRenders }; },
      _tris: function () { var t = 0; groupList.forEach(function (g) { t += g.lv[0].tris; }); dyn.forEach(function (n) { t += n.geom.idx.length / 3; }); return t; },
      _renderAt: function (G) { cur = clamp(G, 0, gMax()); tw = null; render(undefined, true); },
      _texReport: function () { return atlasItems.slice().sort(function (a, b) { return b.w * b.h - a.w * a.h; }); },
      _lodDebug: function (key) { var g = groups[key]; if (!g) return null; var m = g.members.filter(function (q) { return q.geom.lods && !lodOk(q.geom); })[0]; if (!m) return null; var f = function (b) { return { mn: b.mn.map(function (v) { return +v.toFixed(4); }), mx: b.mx.map(function (v) { return +v.toFixed(4); }), r: +b.r.toFixed(4) }; }; return { full: f(m.geom.bounds()), lods: m.geom.lods.map(function (l) { return l ? [l.idx.length / 3, l.p.length / 3, f(l.bounds())] : null; }), v: m.geom.p.length / 3 }; },
      _members: function (key, n) { var g = groups[key]; if (!g) return null; return g.members.map(function (m) { return [m.name, m.geom.idx.length / 3, lodGeom(m.geom, 2).idx.length / 3, !!m.geom.lods, m.geom.lods ? lodOk(m.geom) : null]; }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, n || 12); },
      _groups: function () { return visList.map(function (x) { return x.lv ? { key: x.key, n: x.members.length, lvl: x.lodLevel, d: +x._d.toFixed(2), tris: x.lv.map(function (L) { return L.tris; }), e: x.edge ? x.edge.map(function (v) { return +(v * 1000).toFixed(1); }) : null, name: x.members.slice(0, 3).map(function (n) { return n.name; }).join('|') } : { key: 'dyn:' + x.name, lvl: x.lodLevel, d: +x._d.toFixed(2), tris: [x.geom.idx.length / 3] }; }); },
      _route: function (n) { ensureRoute(); var a = []; n = n || 200; for (var q = 0; q <= n; q++) { var G = gMax() * q / n, p = poseAt(G); a.push({ G: +G.toFixed(3), eye: p.eye.map(function (v) { return +v.toFixed(3); }), c: +cOf(G).toFixed(3) }); } return a; }
    };
    initGL();
    MOUNTS.push(api);
    // QA shim for the rehearsal/audit tools (cdp.mjs --rehearse, sol/audit.mjs), which read Deck.scenes /
    // Deck.current / Deck.room. Reports the beat the engine was last sent to; yields to a real Deck if one exists.
    if (!root.Deck) root.Deck = { room: api, shim: true, get scenes() { return info.map(function (s) { return { id: s.id, steps: s.n }; }); }, get current() { var L = locate(target); return { id: info[L.i].id, step: Math.round(L.k) }; } };
    DEFINES.forEach(runDefine);
    var i0 = idx(opts.initial || 's01'); cur = target = gOf(Math.max(0, i0), 0);
    timing.mountMs = now() - T0;
    schedule();
    return api;
  }

  // inline favicon so the page never requests /favicon.ico
  try {
    var d0 = root.document;
    if (d0 && d0.head && !d0.querySelector('link[rel~="icon"]')) {
      var ic = d0.createElement('link'); ic.rel = 'icon';
      ic.href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#b62f20"/><circle cx="32" cy="30" r="17" fill="#e2ac43" stroke="#261710" stroke-width="4"/><circle cx="26" cy="27" r="3" fill="#261710"/><circle cx="38" cy="27" r="3" fill="#261710"/><path d="M24 38q8 6 16 0" stroke="#261710" stroke-width="3" fill="none"/></svg>');
      d0.head.appendChild(ic);
    }
  } catch (e) { }

  root.ArtisanRoom = { define: define, mount: mount, STOPS: STOPS.map(function (s) { return { id: s[0], eye: s[1], target: s[2], fov: s[3], steps: STEPS[s[0]] }; }), ROOM: ROOM, ANCHORS: ANCHORS, OBSTACLES: OBSTACLES, version: 2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ArtisanRoom;
})(typeof window !== 'undefined' ? window : globalThis);


