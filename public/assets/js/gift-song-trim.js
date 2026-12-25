/**
 * DilSeCraft — trim a song before it goes into a gift.
 *
 * An Instagram-style sheet: the buyer drags the waveform under a fixed window,
 * picks a length (15s … full song) and hears the part loop while choosing.
 * The cut and a short fade happen in the browser (Web Audio + an MP3 encoder
 * in a worker) because the web server cannot run ffmpeg; only the small MP3 is
 * uploaded afterwards. It also reads the sound out of a phone video, which the
 * server could not do.
 *
 *   DilSeSongTrim.supported()           → can this browser do it?
 *   DilSeSongTrim.prime()               → call inside a tap, so sound may autoplay
 *   DilSeSongTrim.open({ source, name, canKeepFull, encodeFull, start, length, onUse, onCancel })
 *       source: File | Blob | URL string
 *       encodeFull: "Full song" is also turned into an MP3 here (a video, or a
 *                   file too big to upload as it is)
 *       onUse(blob|null, info): blob = trimmed MP3, null = keep the full song
 */
(function (w, d) {
  'use strict';

  var RATE = 32000;            // MP3 at 128 kbps cuts off above ~16 kHz anyway
  var KBPS = 128;
  var ENV_HZ = 50;             // waveform envelope resolution (bins per second)
  var BAR = 3, GAP = 2;        // waveform bar width / gap in CSS px
  var LENGTHS = [15, 30, 60, 120];

  var script = d.currentScript;
  var workerUrl = script && script.src
    ? script.src.replace(/gift-song-trim\.js(\?.*)?$/, 'gift-song-trim-worker.js$1')
    : '/assets/js/gift-song-trim-worker.js';

  var AC = w.AudioContext || w.webkitAudioContext;
  var OAC = w.OfflineAudioContext || w.webkitOfflineAudioContext;
  var ctx = null;

  // sheet elements + state
  var root, sheet, strip, canvas, cv2d, win, timeL, timeR, chipsBox, fadeBox, fadeInput,
      doneBtn, playBtn, titleEl, durEl, msgEl, bodyEl, hintEl, disc;
  var opts = null;
  var cache = { src: null, buffer: null, env: null, peak: 1, lo: 0 };
  var st = { start: 0, len: 60, full: false, dur: 0, playing: false, src: null, t0: 0, raf: 0, busy: false };
  var geo = { W: 0, H: 0, winLeft: 0, winW: 0, pps: 1, dpr: 1 };

  function supported() {
    return !!(AC && OAC && w.Worker && w.Blob && w.Uint8Array && w.requestAnimationFrame);
  }

  function prime() {
    if (!AC) return;
    try {
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    } catch (e) {}
  }

  function fmt(s) {
    s = Math.max(0, Math.round(s));
    var m = Math.floor(s / 60), r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function el(tag, cls, html) {
    var n = d.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  // ------------------------------------------------------------------ DOM
  function build() {
    if (root) return;
    root = el('div', 'dst');
    root.hidden = true;
    root.innerHTML =
      '<div class="dst__backdrop" data-act="cancel"></div>' +
      '<div class="dst__sheet" role="dialog" aria-modal="true" aria-labelledby="dstTitle">' +
        '<div class="dst__grab" aria-hidden="true"></div>' +
        '<div class="dst__head">' +
          '<button type="button" class="dst__x" data-act="cancel" aria-label="Close">' +
            '<svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>' +
          '</button>' +
          '<h3 id="dstTitle">Trim your song</h3>' +
          '<button type="button" class="dst__done" data-act="done">Done</button>' +
        '</div>' +
        '<div class="dst__song">' +
          '<span class="dst__disc" aria-hidden="true"><i class="bi bi-music-note-beamed"></i><span class="dst__eq"><b></b><b></b><b></b><b></b></span></span>' +
          '<span class="dst__songcopy"><strong class="dst__name"></strong><small class="dst__dur"></small></span>' +
          '<button type="button" class="dst__play" data-act="play" aria-label="Play">' +
            '<svg class="dst__ic-play" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M5 3.2v9.6c0 .5.6.8 1 .5l7.2-4.8a.6.6 0 0 0 0-1L6 2.7c-.4-.3-1 0-1 .5z"/></svg>' +
            '<svg class="dst__ic-pause" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><rect x="4" y="3" width="3" height="10" rx="1"/><rect x="9" y="3" width="3" height="10" rx="1"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="dst__body">' +
          '<div class="dst__times"><span class="dst__tl">0:00</span><span class="dst__tr">0:00</span></div>' +
          '<div class="dst__strip" tabindex="0" role="slider" aria-label="Start of the part that plays" aria-valuemin="0">' +
            '<canvas class="dst__canvas"></canvas>' +
            '<div class="dst__win" aria-hidden="true"></div>' +
          '</div>' +
          '<p class="dst__hint"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5 2 8l3 3M11 5l3 3-3 3M2 8h12"/></svg><span>Drag the waveform to pick the part</span></p>' +
          '<div class="dst__chips" role="radiogroup" aria-label="How long it plays"></div>' +
          '<label class="dst__fade"><input type="checkbox" checked> <span class="dst__switch" aria-hidden="true"></span> Fade in &amp; out</label>' +
        '</div>' +
        '<div class="dst__msg" hidden></div>' +
      '</div>';
    d.body.appendChild(root);

    sheet = root.querySelector('.dst__sheet');
    strip = root.querySelector('.dst__strip');
    canvas = root.querySelector('.dst__canvas');
    cv2d = canvas.getContext('2d');
    win = root.querySelector('.dst__win');
    timeL = root.querySelector('.dst__tl');
    timeR = root.querySelector('.dst__tr');
    chipsBox = root.querySelector('.dst__chips');
    fadeBox = root.querySelector('.dst__fade');
    fadeInput = fadeBox.querySelector('input');
    doneBtn = root.querySelector('.dst__done');
    playBtn = root.querySelector('.dst__play');
    titleEl = root.querySelector('.dst__name');
    durEl = root.querySelector('.dst__dur');
    msgEl = root.querySelector('.dst__msg');
    bodyEl = root.querySelector('.dst__body');
    hintEl = root.querySelector('.dst__hint');
    disc = root.querySelector('.dst__disc');

    root.addEventListener('click', function (e) {
      var a = e.target.closest('[data-act]');
      if (!a) return;
      var act = a.getAttribute('data-act');
      if (act === 'cancel') cancel();
      else if (act === 'done') done();
      else if (act === 'play') { prime(); st.playing ? stop() : play(); }
      else if (act === 'keep') keepFull();
    });
    chipsBox.addEventListener('click', function (e) {
      var c = e.target.closest('[data-len]');
      if (!c || st.busy) return;
      var v = c.getAttribute('data-len');
      setLength(v === 'full' ? 'full' : parseInt(v, 10), true);
    });
    d.addEventListener('keydown', function (e) {
      if (root.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); cancel(); }
    });
    strip.addEventListener('keydown', function (e) {
      if (st.full || st.busy) return;
      var step = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveTo(st.start - step); replaySoon(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); moveTo(st.start + step); replaySoon(); }
    });
    bindDrag();
    w.addEventListener('resize', function () { if (!root.hidden && cache.buffer) layout(); });
  }

  // ------------------------------------------------------------------ open / close
  function open(o) {
    if (!supported()) return false;
    build();
    opts = o || {};
    st.busy = false;
    stop();
    titleEl.textContent = cleanName(opts.name) || 'Your song';
    durEl.textContent = '';
    showMsg('<span class="dst__spin" aria-hidden="true"></span> Reading your song…');
    bodyEl.classList.add('is-wait');
    doneBtn.disabled = true;
    root.hidden = false;
    d.documentElement.classList.add('dst-open');
    // next frame so the slide-up transition runs
    w.requestAnimationFrame(function () { root.classList.add('is-in'); });
    sheet.focus && sheet.setAttribute('tabindex', '-1');
    try { sheet.focus({ preventScroll: true }); } catch (e) {}

    load(opts.source).then(function () {
      bodyEl.classList.remove('is-wait');
      hideMsg();
      doneBtn.disabled = false;
      st.dur = cache.buffer.duration;
      durEl.textContent = fmt(st.dur);
      buildChips();
      var start = opts.start != null ? opts.start : null;
      var len = opts.length || (st.dur <= 75 ? 'full' : 60);
      if (len !== 'full' && len >= st.dur - 1) len = 'full';
      setLength(len, false, start);
      layout();
      play();
    }).catch(function () {
      bodyEl.classList.add('is-wait');
      doneBtn.disabled = true;
      showMsg('This file can’t be trimmed here.' +
        (opts.canKeepFull ? ' <button type="button" class="dst__keep" data-act="keep">Use the full song</button>' : ''));
    });
    return true;
  }

  function close() {
    stop();
    if (!root) return;
    root.classList.remove('is-in');
    d.documentElement.classList.remove('dst-open');
    w.setTimeout(function () { root.hidden = true; }, 220);
  }

  function cancel() {
    if (st.busy) return;
    var o = opts;
    close();
    if (o && o.onCancel) o.onCancel();
  }

  function keepFull() {
    var o = opts;
    close();
    if (o && o.onUse) o.onUse(null, { full: true });
  }

  function cleanName(n) {
    return String(n || '').replace(/\.(mp3|m4a|wav|ogg|webm|mp4|mov|m4v|aac)$/i, '').slice(0, 60);
  }

  function showMsg(html) { msgEl.innerHTML = html; msgEl.hidden = false; }
  function hideMsg() { msgEl.hidden = true; msgEl.innerHTML = ''; }

  // ------------------------------------------------------------------ decode
  function readSource(src) {
    if (typeof src === 'string') {
      return fetch(src, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('fetch');
        return r.arrayBuffer();
      });
    }
    if (src && src.arrayBuffer) return src.arrayBuffer();
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = rej;
      fr.readAsArrayBuffer(src);
    });
  }

  function decode(ab) {
    return new Promise(function (res, rej) {
      var oc;
      try { oc = new OAC(2, 1, RATE); } catch (e) { rej(e); return; }
      var p;
      try {
        p = oc.decodeAudioData(ab, res, rej);
      } catch (e) { rej(e); return; }
      if (p && p.then) p.then(res, rej);
    });
  }

  function load(src) {
    if (cache.src === src && cache.buffer) return Promise.resolve();
    cache = { src: null, buffer: null, env: null, peak: 1, lo: 0 };
    return readSource(src).then(decode).then(function (buf) {
      if (!buf || buf.duration < 1) throw new Error('empty');
      cache.src = src;
      cache.buffer = buf;
      envelope(buf);
    });
  }

  /**
   * Loudness (RMS) per 1/ENV_HZ s over both channels. Peaks look flat on
   * mastered songs, RMS shows the verses and the drops. lo/peak = the quiet and
   * loud ends of this song, so every song fills the strip.
   */
  function envelope(buf) {
    var n = Math.ceil(buf.duration * ENV_HZ);
    var env = new Float32Array(n);
    var per = buf.sampleRate / ENV_HZ;
    var chans = Math.min(2, buf.numberOfChannels);
    for (var c = 0; c < chans; c++) {
      var data = buf.getChannelData(c);
      for (var i = 0; i < n; i++) {
        var a = Math.floor(i * per), b = Math.min(data.length, Math.floor((i + 1) * per));
        var sum = 0, cnt = 0;
        for (var j = a; j < b; j += 4) { sum += data[j] * data[j]; cnt++; }   // every 4th sample is plenty
        env[i] += cnt ? sum / cnt : 0;
      }
    }
    for (var k = 0; k < n; k++) env[k] = Math.sqrt(env[k] / chans);
    var sorted = Array.prototype.slice.call(env).sort(function (x, y) { return x - y; });
    cache.env = env;
    cache.peak = Math.max(0.01, sorted[Math.floor(sorted.length * 0.98)] || 1);
    cache.lo = Math.min(cache.peak * 0.8, (sorted[Math.floor(sorted.length * 0.05)] || 0) * 0.7);
  }

  /** The loudest stretch of the given length, a fair guess at the hook. */
  function bestStart(len) {
    var env = cache.env, n = env.length, L = Math.round(len * ENV_HZ);
    if (L >= n) return 0;
    var from = Math.floor(n * 0.08), to = n - L;
    if (from > to) from = 0;
    var sum = 0, i;
    for (i = from; i < from + L; i++) sum += env[i];
    var best = sum, at = from;
    for (i = from + 1; i <= to; i++) {
      sum += env[i + L - 1] - env[i - 1];
      if (sum > best * 1.02) { best = sum; at = i; }   // prefer the earlier of near-equal parts
    }
    return Math.round(at / ENV_HZ);
  }

  // ------------------------------------------------------------------ chips + layout
  function buildChips() {
    var html = '';
    LENGTHS.forEach(function (s) {
      if (s < st.dur - 1) {
        html += '<button type="button" role="radio" class="dst__chip" data-len="' + s + '">' + (s < 60 ? s + 's' : (s / 60) + ' min') + '</button>';
      }
    });
    html += '<button type="button" role="radio" class="dst__chip" data-len="full">Full song</button>';
    chipsBox.innerHTML = html;
  }

  function setLength(len, user, start) {
    var wasPlaying = st.playing;
    stop();
    st.full = len === 'full';
    st.len = st.full ? st.dur : len;
    if (st.full) st.start = 0;
    else if (start != null) st.start = start;
    else if (!user) st.start = bestStart(st.len);
    // a user switching length keeps the start they chose, if it still fits
    st.start = Math.max(0, Math.min(st.start, st.dur - st.len));
    Array.prototype.forEach.call(chipsBox.children, function (c) {
      var on = c.getAttribute('data-len') === String(len);
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    fadeBox.hidden = st.full;
    hintEl.classList.toggle('is-full', st.full);
    hintEl.querySelector('span').textContent = st.full ? 'The whole song plays in your gift' : 'Drag the waveform to pick the part';
    strip.classList.toggle('is-full', st.full);
    layout();
    if (user || wasPlaying) play();
  }

  function layout() {
    var r = strip.getBoundingClientRect();
    geo.W = Math.max(200, r.width);
    geo.H = Math.max(48, r.height);
    geo.dpr = Math.min(2, w.devicePixelRatio || 1);
    canvas.width = Math.round(geo.W * geo.dpr);
    canvas.height = Math.round(geo.H * geo.dpr);
    canvas.style.width = geo.W + 'px';
    canvas.style.height = geo.H + 'px';
    geo.winW = st.full ? geo.W - 16 : Math.round(Math.min(geo.W * 0.62, 340));
    geo.winLeft = Math.round((geo.W - geo.winW) / 2);
    geo.pps = geo.winW / Math.max(1, st.len);
    win.style.left = geo.winLeft + 'px';
    win.style.width = geo.winW + 'px';
    var times = root.querySelector('.dst__times');
    times.style.paddingLeft = times.style.paddingRight = Math.max(2, geo.winLeft - 4) + 'px';
    strip.setAttribute('aria-valuemax', String(Math.max(0, Math.floor(st.dur - st.len))));
    draw();
  }

  function moveTo(s) {
    st.start = Math.max(0, Math.min(s, st.dur - st.len));
    draw();
  }

  // ------------------------------------------------------------------ drawing
  function draw() {
    if (!cache.env) return;
    var c = cv2d, dpr = geo.dpr, H = geo.H;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, geo.W, H);
    var env = cache.env, n = env.length, peak = cache.peak, lo = cache.lo, span = Math.max(1e-4, peak - lo);
    var step = BAR + GAP;
    var playedTo = st.playing ? st.start + progress() : -1;
    var mid = H / 2;
    // align bars to song time so they don't shimmer while dragging
    var tPerBar = step / geo.pps;
    var tLeft = st.start - geo.winLeft / geo.pps;
    var first = Math.floor(tLeft / tPerBar);
    var winA = st.start, winB = st.start + st.len;
    for (var k = first; ; k++) {
      var t = k * tPerBar;
      var x = geo.winLeft + (t - st.start) * geo.pps;
      if (x > geo.W) break;
      if (t < 0 || t >= st.dur) continue;
      var a = Math.floor(t * ENV_HZ), b = Math.min(n, Math.ceil((t + tPerBar) * ENV_HZ));
      var m = 0, sm = 0;
      for (var i = a; i < b; i++) { sm += env[i]; if (env[i] > m) m = env[i]; }
      m = b > a ? (m + sm / (b - a)) / 2 : 0;           // between average and loudest
      var v = Math.max(0, Math.min(1, (m - lo) / span));
      var hgt = Math.max(4, (0.14 + 0.86 * Math.pow(v, 1.3)) * (H - 16));
      var inside = t >= winA - 0.001 && t < winB;
      c.fillStyle = !inside ? 'rgba(255,255,255,0.26)' : (t < playedTo ? '#ff4d8d' : '#ffffff');
      roundBar(c, x, mid - hgt / 2, BAR, hgt);
    }
    timeL.textContent = fmt(st.start);
    timeR.textContent = fmt(st.start + st.len);
    strip.setAttribute('aria-valuenow', String(Math.floor(st.start)));
    strip.setAttribute('aria-valuetext', fmt(st.start) + ' to ' + fmt(st.start + st.len));
  }

  function roundBar(c, x, y, wd, h) {
    var r = Math.min(wd / 2, h / 2);
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, wd, h, r);
    else c.rect(x, y, wd, h);
    c.fill();
  }

  // ------------------------------------------------------------------ drag (with a little fling)
  function bindDrag() {
    var dragging = false, x0 = 0, s0 = 0, lastX = 0, lastT = 0, vel = 0, flingRaf = 0;

    strip.addEventListener('pointerdown', function (e) {
      if (st.full || st.busy || !cache.buffer) return;
      prime();
      dragging = true;
      w.cancelAnimationFrame(flingRaf);
      x0 = lastX = e.clientX;
      s0 = st.start;
      lastT = performance.now();
      vel = 0;
      stop();
      strip.classList.add('is-drag');
      try { strip.setPointerCapture(e.pointerId); } catch (err) {}
    });
    strip.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var now = performance.now();
      var dt = Math.max(1, now - lastT);
      vel = 0.8 * ((e.clientX - lastX) / dt) + 0.2 * vel;
      lastX = e.clientX;
      lastT = now;
      moveTo(s0 - (e.clientX - x0) / geo.pps);
    });
    function end() {
      if (!dragging) return;
      dragging = false;
      strip.classList.remove('is-drag');
      if (Math.abs(vel) < 0.15 || performance.now() - lastT > 80) { play(); return; }
      var v = vel;
      (function fling() {
        v *= 0.92;
        moveTo(st.start - (v * 16) / geo.pps);
        if (Math.abs(v) > 0.02 && st.start > 0 && st.start < st.dur - st.len) flingRaf = w.requestAnimationFrame(fling);
        else play();
      })();
    }
    strip.addEventListener('pointerup', end);
    strip.addEventListener('pointercancel', end);
    strip.addEventListener('wheel', function (e) {
      if (st.full || st.busy || !cache.buffer) return;
      var dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!dx) return;
      e.preventDefault();
      stop();
      moveTo(st.start + dx / geo.pps);
      replaySoon();
    }, { passive: false });
  }

  var replayT = 0;
  function replaySoon() {
    w.clearTimeout(replayT);
    replayT = w.setTimeout(play, 350);
  }

  // ------------------------------------------------------------------ preview playback
  function progress() {
    if (!st.playing || !ctx) return 0;
    var p = (ctx.currentTime - st.t0) % st.len;
    return p < 0 ? 0 : p;
  }

  function play() {
    if (!cache.buffer || st.busy) return;
    prime();
    if (!ctx) return;
    stopSource();
    try {
      var s = ctx.createBufferSource();
      s.buffer = cache.buffer;
      s.loop = true;
      s.loopStart = st.start;
      s.loopEnd = Math.min(st.dur, st.start + st.len);
      s.connect(ctx.destination);
      s.start(0, st.start);
      st.src = s;
      st.t0 = ctx.currentTime;
      st.playing = true;
    } catch (e) {
      st.playing = false;
    }
    paintPlay();
    // a phone that blocked autoplay keeps the context suspended: show "play"
    if (ctx.state !== 'running') {
      w.setTimeout(function () {
        if (ctx.state !== 'running') { stopSource(); st.playing = false; paintPlay(); }
      }, 300);
    }
    tick();
  }

  function tick() {
    w.cancelAnimationFrame(st.raf);
    if (!st.playing) return;
    draw();
    st.raf = w.requestAnimationFrame(tick);
  }

  function stopSource() {
    if (st.src) {
      try { st.src.stop(); } catch (e) {}
      try { st.src.disconnect(); } catch (e) {}
      st.src = null;
    }
  }

  function stop() {
    w.clearTimeout(replayT);
    stopSource();
    st.playing = false;
    w.cancelAnimationFrame(st.raf);
    if (root) { paintPlay(); draw(); }
  }

  function paintPlay() {
    playBtn.classList.toggle('is-playing', st.playing);
    playBtn.setAttribute('aria-label', st.playing ? 'Pause' : 'Play');
    disc.classList.toggle('is-playing', st.playing);
  }

  // ------------------------------------------------------------------ cut + encode
  function done() {
    if (st.busy || !cache.buffer) return;
    var o = opts;
    if (st.full && !(o && o.encodeFull)) {
      close();
      if (o && o.onUse) o.onUse(null, { full: true, start: 0, length: st.dur });
      return;
    }
    stop();
    st.busy = true;
    doneBtn.disabled = true;
    bodyEl.classList.add('is-wait');
    var word = st.full ? 'Preparing' : 'Cutting';
    showMsg('<span class="dst__spin" aria-hidden="true"></span> <span class="dst__pct">' + word + ' your song… 0%</span>');

    var buf = cache.buffer;
    var a = Math.floor(st.start * buf.sampleRate);
    var b = Math.min(buf.length, Math.floor((st.start + st.len) * buf.sampleRate));
    var left = buf.getChannelData(0).slice(a, b);
    var right = buf.numberOfChannels > 1 ? buf.getChannelData(1).slice(a, b) : null;
    if (fadeInput.checked && !st.full) {
      var fin = Math.floor(buf.sampleRate * (st.len > 8 ? 0.5 : 0.15));
      var fout = Math.floor(buf.sampleRate * (st.len > 8 ? 1.5 : 0.4));
      fade(left, fin, fout);
      if (right) fade(right, fin, fout);
    }

    var worker;
    try { worker = new Worker(workerUrl); } catch (e) { fail(); return; }
    worker.onmessage = function (e) {
      var m = e.data || {};
      if (m.type === 'progress') {
        var p = msgEl.querySelector('.dst__pct');
        if (p) p.textContent = word + ' your song… ' + m.p + '%';
      } else if (m.type === 'done') {
        worker.terminate();
        var blob = new Blob(m.parts, { type: 'audio/mpeg' });
        var info = { full: st.full, start: st.start, length: st.len, fade: fadeInput.checked && !st.full };
        st.busy = false;
        close();
        if (o && o.onUse) o.onUse(blob, info);
      } else if (m.type === 'error') {
        worker.terminate();
        fail();
      }
    };
    worker.onerror = function () { try { worker.terminate(); } catch (e) {} fail(); };
    var msg = { left: left, right: right, rate: buf.sampleRate, kbps: KBPS };
    worker.postMessage(msg, right ? [left.buffer, right.buffer] : [left.buffer]);

    function fail() {
      st.busy = false;
      doneBtn.disabled = false;
      bodyEl.classList.remove('is-wait');
      showMsg('Could not cut the song on this phone.' +
        (o && o.canKeepFull ? ' <button type="button" class="dst__keep" data-act="keep">Use the full song</button>' : ''));
    }
  }

  function fade(data, fin, fout) {
    var n = data.length, i;
    fin = Math.min(fin, n >> 1);
    fout = Math.min(fout, n >> 1);
    for (i = 0; i < fin; i++) data[i] *= i / fin;
    for (i = 0; i < fout; i++) data[n - 1 - i] *= i / fout;
  }

  w.DilSeSongTrim = { supported: supported, prime: prime, open: open };
})(window, document);
