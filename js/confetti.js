
(function () {
  "use strict";
  var COLS = ["#e61f19", "#a8120d", "#ffb1ab", "#ffcfcb", "#e61f19", "#868686", "#c41a14"];
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function Confetti(canvas) {
    this.cv = canvas; this.cx = canvas.getContext("2d");
    var papers = [], ribbons = [];
    for (var i = 0; i < 220; i++) {
      var side = i % 2 ? 1 : -1, ang = (side < 0 ? -1.05 : -Math.PI + 1.05) + rnd(-0.38, 0.38), sp = rnd(2100, 3000);
      papers.push({ side: side, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, d: rnd(0, 0.22), w: rnd(9, 16), h: rnd(5, 9),
        col: COLS[i % COLS.length], flip: rnd(5, 11), rot: rnd(0, 6.28), spin: rnd(-4, 4), sway: rnd(18, 46), sf: rnd(1.6, 3.2), ph: rnd(0, 6.28) });
    }
    for (var j = 0; j < 28; j++) {
      var s2 = j % 2 ? 1 : -1, a2 = (s2 < 0 ? -1.0 : -Math.PI + 1.0) + rnd(-0.3, 0.3), v2 = rnd(2000, 2700);
      ribbons.push({ side: s2, vx: Math.cos(a2) * v2, vy: Math.sin(a2) * v2, d: rnd(0, 0.18), len: rnd(12, 18), wav: rnd(9, 16), wf: rnd(5, 8),
        col: COLS[(j * 3) % COLS.length], lw: rnd(4, 6), ph: rnd(0, 6.28) });
    }
    this.papers = papers; this.ribbons = ribbons;
  }
  var K = 3.0, G = 480; // 空気の抵抗・重さ（基準の座標で）。はじけは速く、落ちる時は 160px/秒ほどでひらひら
  function pos(p, tau, W, H) {
    var e = 1 - Math.exp(-K * tau);
    var x0 = p.side < 0 ? -20 : W + 20, y0 = H + 20;
    return [x0 + p.vx * e / K, y0 + (p.vy - G / K) * e / K + G * tau / K]; // 画面は下向きが +。重さは下へ
  }
  Confetti.prototype.size = function () {
    var dpr = Math.min(2, window.devicePixelRatio || 1), w = this.cv.clientWidth, h = this.cv.clientHeight;
    if (this.cv.width !== Math.round(w * dpr) || this.cv.height !== Math.round(h * dpr)) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); }
    var s = w / 1280; this.cx.setTransform(dpr * s, 0, 0, dpr * s, 0, dpr * (h - 720 * s) / 2);
  };
  Confetti.prototype.clear = function () { this.cx.setTransform(1, 0, 0, 1, 0, 0); this.cx.clearRect(0, 0, this.cv.width, this.cv.height); };
  Confetti.prototype.draw = function (t) { // t＝はじけてからの秒
    this.clear();
    if (t <= 0 || t > 9) return;
    this.size();
    var cx = this.cx, W = 1280, H = 720, fade = Math.min(1, (9 - t) / 1.6);
    cx.globalAlpha = fade;
    this.ribbons.forEach(function (r) {
      var tau = t - r.d; if (tau <= 0) return;
      cx.beginPath();
      for (var i = 0; i < r.len; i++) {
        var tt = Math.max(0, tau - i * 0.022), p = pos(r, tt, W, H);
        var off = Math.sin(tt * r.wf + i * 0.55 + r.ph) * r.wav * Math.min(1, tau * 2);
        if (i === 0) cx.moveTo(p[0] + off, p[1]); else cx.lineTo(p[0] + off, p[1]);
      }
      cx.strokeStyle = r.col; cx.lineWidth = r.lw; cx.lineCap = "round"; cx.lineJoin = "round"; cx.stroke();
    });
    this.papers.forEach(function (p) {
      var tau = t - p.d; if (tau <= 0) return;
      var q = pos(p, tau, W, H), fl = Math.cos(tau * p.flip + p.ph);
      var x = q[0] + Math.sin(tau * p.sf + p.ph) * p.sway * Math.min(1, tau), y = q[1];
      cx.save(); cx.translate(x, y); cx.rotate(p.rot + p.spin * tau); cx.scale(1, Math.max(0.08, Math.abs(fl)));
      cx.fillStyle = p.col; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      if (fl < 0) { cx.fillStyle = "rgba(26,26,26,.18)"; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      cx.restore();
    });
    cx.globalAlpha = 1;
  };
  window.MorichConfetti = Confetti;
})();
