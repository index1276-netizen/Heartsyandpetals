/* ============================================================
   FX — sparkles, hearts, confetti, petals, and a soft chime
   One small canvas, no libraries. Particles only exist while
   something is celebrating; the loop sleeps otherwise.
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('fx');
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var W = 0, H = 0, DPR = 1;
  var parts = [];
  var emitters = [];
  var running = false;
  var last = 0;
  var MAX = 520;

  var PALETTE = {
    gold:   ['#D7AA55', '#E9C987', '#F4DDA2', '#C4933C'],
    pink:   ['#F3A9BA', '#D94F70', '#F7C6D2'],
    red:    ['#A91E3B', '#C12A4C', '#641525'],
    cream:  ['#FFFDFB', '#FFF3E0'],
    petal:  ['#C2213F', '#D94F70', '#E8768F', '#A91E3B']
  };
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function mix() {
    var all = [].concat(PALETTE.gold, PALETTE.gold, PALETTE.pink, PALETTE.red, PALETTE.cream);
    return pick(all);
  }
  function scale() { return reduce.matches ? 0.18 : 1; }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- shapes ---------- */
  function heart(s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 0.9, -s * 0.25, -s * 0.45, -s * 0.95, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.45, -s * 0.95, s * 0.9, -s * 0.25, 0, s * 0.35);
    ctx.fill();
  }
  function star(s) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 ? s * 0.42 : s, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  }
  function sparkle(s) {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.14, -s * 0.14, s, 0);
    ctx.quadraticCurveTo(s * 0.14, s * 0.14, 0, s);
    ctx.quadraticCurveTo(-s * 0.14, s * 0.14, -s, 0);
    ctx.quadraticCurveTo(-s * 0.14, -s * 0.14, 0, -s);
    ctx.fill();
  }
  function petal(s) {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.7, s * 0.7, 0, s);
    ctx.bezierCurveTo(-s * 0.7, s * 0.7, -s * 0.9, -s * 0.6, 0, -s);
    ctx.fill();
  }

  function draw(p) {
    var t = p.age / p.life;
    var alpha = t < 0.1 ? t / 0.1 : t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
    ctx.save();
    ctx.globalAlpha = alpha * (p.alpha || 1);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    switch (p.kind) {
      case 'rect':
        ctx.scale(1, Math.cos(p.flip));
        ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
        break;
      case 'ribbon':
        ctx.scale(Math.cos(p.flip), 1);
        ctx.fillRect(-p.size * 0.14, -p.size, p.size * 0.28, p.size * 2);
        break;
      case 'dot':
        ctx.beginPath(); ctx.arc(0, 0, p.size * 0.4, 0, Math.PI * 2); ctx.fill();
        break;
      case 'heart': heart(p.size); break;
      case 'star': star(p.size * 0.6); break;
      case 'petal':
        ctx.scale(Math.cos(p.flip) * 0.8 + 0.2, 1);
        petal(p.size * 0.6);
        break;
      case 'spark':
        ctx.shadowColor = p.color; ctx.shadowBlur = p.size * 1.2;
        var tw = 0.7 + 0.3 * Math.sin(p.age * 12 + p.seed);
        sparkle(p.size * 0.6 * tw);
        break;
    }
    ctx.restore();
  }

  function add(p) {
    if (parts.length >= MAX) parts.shift();
    p.age = 0; p.rot = p.rot || rnd(0, Math.PI * 2); p.flip = rnd(0, Math.PI * 2); p.seed = Math.random() * 10;
    parts.push(p);
    start();
  }

  function step(dt) {
    for (var e = emitters.length - 1; e >= 0; e--) {
      var em = emitters[e];
      em.acc += dt * em.rate * scale();
      while (em.acc >= 1) { em.acc -= 1; em.spawn(); }
      if (em.until && performance.now() > em.until) emitters.splice(e, 1);
    }
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.age += dt;
      if (p.age >= p.life || p.y > H + 60) { parts.splice(i, 1); continue; }
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.g * dt;
      if (p.sway) p.vx += Math.sin(p.age * p.sway + p.seed) * p.swayAmp * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
    }
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    step(dt);
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < parts.length; i++) draw(parts[i]);
    if (parts.length || emitters.length) requestAnimationFrame(frame);
    else { running = false; ctx.clearRect(0, 0, W, H); }
  }
  function start() {
    if (running) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }

  /* ---------- public effects ---------- */
  var FX = {};

  /* a soft radial burst — sparkles and a few hearts */
  FX.burst = function (x, y, o) {
    o = o || {};
    var n = Math.round((o.count || 26) * scale());
    var kinds = o.kinds || ['spark', 'spark', 'heart', 'dot'];
    for (var i = 0; i < n; i++) {
      var a = rnd(0, Math.PI * 2), sp = rnd(o.min || 90, o.max || 320);
      var k = pick(kinds);
      add({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.lift || 60),
        g: o.g == null ? 220 : o.g, drag: 0.93, vr: rnd(-3, 3), vf: rnd(2, 6),
        size: k === 'heart' ? rnd(7, 12) : rnd(6, 13), life: rnd(0.9, 1.6),
        kind: k, color: k === 'heart' ? pick(PALETTE.pink.concat(PALETTE.red)) : pick(o.colors || PALETTE.gold)
      });
    }
  };

  /* confetti from above: gold, pink, hearts, stars, rose petals */
  FX.rain = function (o) {
    o = o || {};
    var n = Math.round((o.count || 140) * scale());
    for (var i = 0; i < n; i++) {
      var k = pick(o.kinds || ['rect', 'rect', 'ribbon', 'petal', 'petal', 'heart', 'star', 'dot']);
      add({
        x: rnd(-20, W + 20), y: rnd(-H * 0.5, -10), vx: rnd(-30, 30), vy: rnd(40, 140),
        g: k === 'petal' ? 40 : 70, drag: 0.992, vr: rnd(-2.5, 2.5), vf: rnd(3, 8),
        sway: rnd(1.2, 2.4), swayAmp: k === 'petal' ? 70 : 40,
        size: k === 'petal' ? rnd(9, 15) : rnd(7, 12), life: rnd(4.5, 7),
        kind: k, color: k === 'petal' ? pick(PALETTE.petal) : k === 'heart' ? pick(PALETTE.pink.concat(PALETTE.red)) : mix()
      });
    }
  };

  /* gentle hearts drifting up from the bottom */
  FX.hearts = function (n) {
    n = Math.round((n || 14) * scale());
    for (var i = 0; i < n; i++) {
      add({
        x: rnd(W * 0.1, W * 0.9), y: H + rnd(10, 80), vx: rnd(-15, 15), vy: rnd(-160, -90),
        g: -8, drag: 0.998, vr: rnd(-0.6, 0.6), vf: 0, sway: rnd(1, 2), swayAmp: 20,
        size: rnd(8, 15), life: rnd(4, 6), alpha: 0.9,
        kind: 'heart', color: pick(PALETTE.pink.concat(PALETTE.red))
      });
    }
  };

  FX.clear = function () { parts.length = 0; emitters.length = 0; };

  /* ---------- sound — synthesised, tiny, only after a tap ---------- */
  var ac = null;
  function audio() {
    if (!ac) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ac = new C();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function bell(t, freq, vol, dur) {
    var a = audio(); if (!a) return;
    [1, 2.01].forEach(function (mult, i) {
      var o = a.createOscillator(), g = a.createGain();
      o.type = i ? 'sine' : 'triangle';
      o.frequency.value = freq * mult;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime((vol || 0.05) / (i ? 3 : 1), t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 1.4));
      o.connect(g); g.connect(a.destination);
      o.start(t); o.stop(t + (dur || 1.4) + 0.05);
    });
  }

  FX.sound = {
    chime: function () {
      var a = audio(); if (!a) return;
      var t = a.currentTime + 0.02;
      [783.99, 1046.5, 1318.5].forEach(function (f, i) { bell(t + i * 0.08, f, 0.035, 1); });
    },
    unlock: function () { audio(); } // call inside a tap so later sounds are allowed
  };

  window.FX = FX;
})();
