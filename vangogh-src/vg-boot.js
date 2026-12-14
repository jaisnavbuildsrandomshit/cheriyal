/* ===== PRESENTER CONFIG: speaker names (edit here; order = data-speaker 1..10) ===== */
var VG_SPEAKER_NAMES = ['Speaker 1','Speaker 2','Speaker 3','Speaker 4','Speaker 5',
                        'Speaker 6','Speaker 7','Speaker 8','Speaker 9','Speaker 10']; // "to be assigned"
/* ===== end config ===== */
(function () {
  'use strict';
  var W = window, D = document, root = D.documentElement;
  try {
    // ?speakers=A,B,C overrides config per position. Names are only ever inserted with textContent.
    var names = [], q = '';
    try { var m = /[?&]speakers=([^&#]*)/.exec(W.location.search); q = m ? m[1] : ''; } catch (e) {}
    var over = [];
    if (q) {
      q.split(',').slice(0, 10).forEach(function (s, i) {
        var v = ''; try { v = decodeURIComponent(s.replace(/\+/g, ' ')); } catch (e) { v = s; }
        over[i] = v.trim().slice(0, 40);
      });
    }
    for (var i = 0; i < 10; i++) {
      names[i] = over[i] || (VG_SPEAKER_NAMES[i] || '').trim() || ('Speaker ' + (i + 1));
    }
    W.VG_NAMES = names;
    W.SPEAKERS = names.map(function (n) { return { name: n, roll: '' }; });
  } catch (e) {}

  var probe = null;
  function layout() {
    try {
      if (!probe && D.body) {
        probe = D.createElement('div');
        probe.setAttribute('aria-hidden', 'true');
        probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100svh;visibility:hidden;pointer-events:none';
        D.body.appendChild(probe);
      }
      var Wd = W.innerWidth, H = (probe && probe.offsetHeight) || W.innerHeight;
      var mode, s, x = 0, y = 0, cl = function (a, v, b) { return Math.max(a, Math.min(b, v)); };
      if (Wd >= 700 && Wd / H >= 1.1 && H >= 500) {
        mode = 'wide';
        var R = cl(280, .21 * Wd, 400), B = cl(140, .18 * H, 220);
        s = Math.min(1 - R / Wd, 1 - B / H);
      } else if (Wd < 700 || Wd / H < 1.1) {
        mode = 'port';
        var Dd = cl(150, .19 * H, 200);
        s = 1 - Dd / H;
        x = (Wd - s * Wd) / 2;
      } else {
        mode = 'short';
        var R2 = cl(220, .28 * Wd, 300);
        s = 1 - R2 / Wd;
        y = (H - s * H) / 2;
      }
      var st = root.style;
      st.setProperty('--vg-s', s.toFixed(5));
      st.setProperty('--vg-x', x.toFixed(2) + 'px');
      st.setProperty('--vg-y', y.toFixed(2) + 'px');
      st.setProperty('--vg-sw', (s * Wd).toFixed(2) + 'px');
      st.setProperty('--vg-sh', (s * H).toFixed(2) + 'px');
      st.setProperty('--vg-dh', (H - s * H).toFixed(2) + 'px');
      root.setAttribute('data-vg', mode);
      W.VG_L = { mode: mode, s: s, x: x, y: y, W: Wd, H: H, sw: s * Wd, sh: s * H };
    } catch (e) {}
  }
  W.VG_layout = layout;
  var hidden = false; try { hidden = W.localStorage.getItem('vg-hidden') === '1'; } catch (e) {}
  root.classList.add(hidden ? 'vg-off' : 'vg');
  layout();
  W.addEventListener('resize', function () { layout(); if (W.VG && W.VG.onResize) W.VG.onResize(); });
})();
