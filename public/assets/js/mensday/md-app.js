/*
 * "My Hero, Always" — the 3D International Men's Day gift (type `mens-day`, models/MensDay.php).
 *
 * One rooftop award night above a city: he switches the lights on, a trophy rises with his
 * own title engraved on it, four medals come down to be flipped, his memories rise as a
 * ring of billboards, a cup of chai recharges his battery, a letter, and a drone light show
 * writes "Happy Men's Day" and then his name across the sky.
 *
 * Config comes from window.__GIFT_CFG__ (DigitalGift::forExperience): to (him), from,
 * photos[0..6] (0 = his poster on stage, 1..6 = memory billboards; '' = painted demo art),
 * md_payload {rel, theme, track, o}, words (the resolved words, see GiftController), song_url.
 * The builder repaints it with {type:'md-live'}.
 *
 * Colour is linear pass-through like the other 3D gifts: canvases are what shows.
 */
(function (w, d) {
    'use strict';
    var T = w.THREE;
    var cfg = w.__GIFT_CFG__ || {};
    var A = w.__MD_ASSETS__ || { demo: [], songs: {} };
    var LIVE = !!w.__GIFT_PREVIEW__ && w.parent !== w;
    function $(id) { return d.getElementById(id); }

    var THEMES = {
        midnight: { bg: '#070D1E', sky: ['#02040B', '#0B1530', '#22356A'], floor: '#0A1020', accent: '#F2C14E', deep: '#16264F', glass: 'rgba(8,14,32,.62)', beam: [255, 226, 150], win: [255, 214, 120], line: '#F2C14E' },
        ember:    { bg: '#120B09', sky: ['#050302', '#1A1210', '#55291A'], floor: '#140D0B', accent: '#FF8A3D', deep: '#5A2414', glass: 'rgba(26,14,10,.62)', beam: [255, 190, 130], win: [255, 180, 100], line: '#FF8A3D' },
        emerald:  { bg: '#04140F', sky: ['#010604', '#06201A', '#124D3C'], floor: '#06140F', accent: '#E9C46A', deep: '#0E3B2E', glass: 'rgba(4,24,18,.62)', beam: [240, 230, 170], win: [255, 220, 140], line: '#E9C46A' },
        sunset:   { bg: '#24142A', sky: ['#2A1B4E', '#D9634A', '#FFC27A'], floor: '#2A1A1C', accent: '#FFB347', deep: '#5A2440', glass: 'rgba(40,18,30,.6)', beam: [255, 200, 140], win: [255, 210, 150], line: '#FFB347', fx: 'sun', amb: 0.62, winOn: 0.25, stars: 0.12 },
        monsoon:  { bg: '#061017', sky: ['#04080C', '#0E1B26', '#29404F'], floor: '#0A1418', accent: '#6FE3D4', deep: '#113443', glass: 'rgba(6,20,28,.62)', beam: [190, 240, 235], win: [255, 220, 160], line: '#6FE3D4', fx: 'rain', stars: 0 },
        neon:     { bg: '#07020F', sky: ['#05010A', '#1A0533', '#43105E'], floor: '#0A0414', accent: '#FF3DCB', deep: '#2A0A4A', glass: 'rgba(16,4,30,.62)', beam: [255, 90, 220], beam2: [60, 235, 255], win: [255, 70, 210], win2: [60, 235, 255], line: '#28F0FF', fx: 'neon' },
        steel:    { bg: '#0A0F15', sky: ['#03050A', '#111821', '#2B4258'], floor: '#0B1118', accent: '#7FD3FF', deep: '#1B3247', glass: 'rgba(10,16,24,.62)', beam: [200, 235, 255], win: [200, 230, 255], line: '#7FD3FF' }
    };

    /* Beat numbers (the builder's data-step uses the same ones). */
    var K = { lights: 0, award: 1, card: 2, medals: 3, memories: 4, recharge: 5, coupons: 6, letter: 7, finale: 8 };
    var names = { to: '', from: '' }, P = {}, W = {}, photos = [], theme = THEMES.midnight;
    var renderer, scene, camera, raycaster, root;
    var S = {
        i: 0, did: false, busy: false, seen: 0, started: false,
        glow: 0, glowT: 0, t: 0, yaw: 0, yawT: 0,
        trophy: -1, engrave: 0, card: 0, cardFlip: 0, stats: 0, statsT: 0, coupon: 0, redeemed: -1, flashes: 0, flipped: [false, false, false, false], lastMedal: -1, medalsIn: 0,
        ring: -3.4, ringSpin: 0, ringVel: 0.12, charge: 0.12, chargeT: 0.12, cup: 0, recharge: -1,
        finale: -1, nextBurst: 0, hugged: false,
        cam: { from: null, to: null, k: 1, dur: 1 }
    };

    /* ---------------- helpers ---------------- */

    function canvas(wd, ht) { var c = d.createElement('canvas'); c.width = wd; c.height = ht; return c; }
    function tex(c) {
        var t = new T.CanvasTexture(c);
        t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
        return t;
    }
    function rgb(hex) {
        var n = parseInt(String(hex).replace('#', ''), 16);
        return new T.Color().setRGB((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
    }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function ease(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function sstep(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function him() { return names.to || 'Hero'; }
    function fill(s) {
        return String(s || '').replace(/\{\{\s*NAME\s*\}\}/gi, him()).replace(/\{\{\s*SENDER_NAME\s*\}\}/gi, names.from || 'me');
    }
    function word(k) { return fill(W[k] || ''); }
    function photoUrl(i) { return photos[i] || A.demo[i] || ''; }

    var imgs = {};
    function needImg(url, then) {
        if (!url) return;
        var r = imgs[url];
        if (r) { if (r.ok) then(r.img); else r.wait.push(then); return; }
        r = imgs[url] = { ok: false, wait: [then], img: new Image() };
        if (/^https?:/i.test(url) && url.indexOf(location.origin) !== 0) r.img.crossOrigin = 'anonymous';
        r.img.decoding = 'async';
        r.img.onload = function () { r.ok = true; var q = r.wait; r.wait = []; q.forEach(function (f) { f(r.img); }); };
        r.img.onerror = function () { r.failed = true; };
        r.img.src = url;
    }
    function cover(x, img, dx, dy, dw, dh) {
        var s = Math.max(dw / img.width, dh / img.height), sw = dw / s, sh = dh / s;
        x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, dx, dy, dw, dh);
    }
    function wrapText(x, text, maxW) {
        var out = [];
        String(text).split('\n').forEach(function (para) {
            var line = '';
            para.split(/\s+/).forEach(function (wd) {
                var test = line ? line + ' ' + wd : wd;
                if (x.measureText(test).width > maxW && line) { out.push(line); line = wd; } else line = test;
            });
            out.push(line);
        });
        return out;
    }
    function fitFont(x, text, weight, family, size, maxW, min) {
        x.font = weight + ' ' + size + 'px ' + family;
        while (x.measureText(text).width > maxW && size > (min || 12)) { size -= 2; x.font = weight + ' ' + size + 'px ' + family; }
        return size;
    }

    function matcap(base, hi, lo) {
        var c = canvas(256, 256), x = c.getContext('2d');
        x.fillStyle = lo; x.fillRect(0, 0, 256, 256);
        var g = x.createRadialGradient(100, 86, 6, 128, 128, 128);
        g.addColorStop(0, hi); g.addColorStop(0.3, base); g.addColorStop(0.86, lo); g.addColorStop(1, lo);
        x.fillStyle = g; x.beginPath(); x.arc(128, 128, 128, 0, Math.PI * 2); x.fill();
        var r = x.createRadialGradient(172, 192, 4, 172, 192, 70);
        r.addColorStop(0, 'rgba(255,240,200,.32)'); r.addColorStop(1, 'rgba(255,240,200,0)');
        x.fillStyle = r; x.fillRect(0, 0, 256, 256);
        return tex(c);
    }
    var MC = {}, TX = {};
    var lit = [];
    function litMat(m) { lit.push(m); return m; }
    function mcMat(kind) { return litMat(new T.MeshMatcapMaterial({ matcap: MC[kind] })); }
    function basic(map, extra) {
        var o = { map: map }; for (var k in extra) o[k] = extra[k];
        return litMat(new T.MeshBasicMaterial(o));
    }
    function glowTex(r, g, b) {
        var c = canvas(128, 128), x = c.getContext('2d');
        var gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)');
        gr.addColorStop(0.25, 'rgba(' + r + ',' + g + ',' + b + ',.42)');
        gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
        x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
        return tex(c);
    }
    function dotTex() {
        var c = canvas(64, 64), x = c.getContext('2d');
        var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        return tex(c);
    }
    function beamTex(b) {
        var c = canvas(64, 256), x = c.getContext('2d');
        b = b || theme.beam;
        var g = x.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, 'rgba(' + b + ',.55)'); g.addColorStop(0.5, 'rgba(' + b + ',.16)'); g.addColorStop(1, 'rgba(' + b + ',0)');
        x.fillStyle = g; x.fillRect(0, 0, 64, 256);
        var s = x.createLinearGradient(0, 0, 64, 0);
        s.addColorStop(0, 'rgba(0,0,0,.6)'); s.addColorStop(0.5, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.6)');
        x.globalCompositeOperation = 'destination-out'; x.fillStyle = s; x.fillRect(0, 0, 64, 256);
        return tex(c);
    }

    /* ---------------- audio ---------------- */

    var audio = null, actx = null, musicOn = true;
    function ac() {
        if (!actx) { try { actx = new (w.AudioContext || w.webkitAudioContext)(); } catch (e) { actx = null; } }
        return actx;
    }
    function ding(pitch, vol, kind) {
        var a = ac(); if (!a) return;
        if (a.state === 'suspended' && a.resume) a.resume();
        var now = a.currentTime, out = a.createGain();
        out.gain.value = vol || 0.1; out.connect(a.destination);
        [1, 2, 3.01].forEach(function (m, k) {
            var o = a.createOscillator(), g = a.createGain();
            o.type = kind || (k ? 'sine' : 'triangle'); o.frequency.value = (pitch || 880) * m;
            g.gain.setValueAtTime(k ? 0.3 / k : 1, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + (k ? 0.6 : 1.6));
            o.connect(g); g.connect(out); o.start(now); o.stop(now + 1.7);
        });
    }
    function whoosh(vol) {
        var a = ac(); if (!a) return;
        var n = a.sampleRate * 0.6, buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
        for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
        var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
        src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8; g.gain.value = vol || 0.08;
        src.connect(f); f.connect(g); g.connect(a.destination); src.start();
    }
    var noiseBuf = null;
    function clap(at, vol) {
        var a = ac(); if (!a) return;
        if (!noiseBuf) { var n = a.sampleRate * 0.12; noiseBuf = a.createBuffer(1, n, a.sampleRate); var ch = noiseBuf.getChannelData(0); for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6); }
        var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
        src.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 1100 + Math.random() * 1600; f.Q.value = 1.2; g.gain.value = vol;
        src.connect(f); f.connect(g); g.connect(a.destination); src.start(at);
    }
    /* A short crowd applause: lots of little claps, thinning out. */
    function applause(sec, vol) {
        var a = ac(); if (!a) return;
        if (a.state === 'suspended' && a.resume) a.resume();
        var now = a.currentTime, n = Math.round(sec * 70);
        for (var i = 0; i < n; i++) { var t = Math.pow(Math.random(), 1.4) * sec; clap(now + t, (vol || 0.05) * (1 - t / sec * 0.7)); }
    }
    function thunder() {
        var a = ac(); if (!a || !musicOn) return;
        var n = a.sampleRate * 2.2, buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
        for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.6);
        var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
        src.buffer = buf; f.type = 'lowpass'; f.frequency.value = 180; g.gain.value = 0.35;
        src.connect(f); f.connect(g); g.connect(a.destination); src.start();
    }
    function pour(sec) {
        var a = ac(); if (!a) return;
        var n = Math.round(a.sampleRate * sec), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
        for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.min(1, i / 2000, (n - i) / 4000) * (0.7 + 0.3 * Math.sin(i / 300));
        var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
        src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6; g.gain.value = 0.07;
        src.connect(f); f.connect(g); g.connect(a.destination); src.start();
    }
    function songUrl() { return cfg.song_url || (A.songs || {})[P.track] || (A.songs || {}).anthem || ''; }
    function playMusic() {
        var url = songUrl();
        if (!url || !musicOn) return;
        if (!audio) { audio = new Audio(); audio.loop = true; audio.preload = 'auto'; audio.volume = 0.5; }
        if (audio.dataset.src !== url) { audio.dataset.src = url; audio.src = url; }
        var p = audio.play(); if (p && p.catch) p.catch(function () {});
        $('mdMusic').classList.remove('is-off');
    }
    function toggleMusic() {
        musicOn = !musicOn;
        if (musicOn) playMusic(); else if (audio) audio.pause();
        $('mdMusic').classList.toggle('is-off', !musicOn);
    }

    /* ---------------- canvases ---------------- */

    function skyCanvas() {
        var c = canvas(64, 1024), x = c.getContext('2d');
        var g = x.createLinearGradient(0, 0, 0, 1024);
        g.addColorStop(0, theme.sky[0]); g.addColorStop(0.4, theme.sky[1]); g.addColorStop(0.6, theme.sky[2]); g.addColorStop(1, theme.sky[2]);
        x.fillStyle = g; x.fillRect(0, 0, 64, 1024);
        return c;
    }
    function starsPoints() {
        var n = 380, pos = new Float32Array(n * 3), colr = new Float32Array(n * 3);
        for (var i = 0; i < n; i++) {
            var th = Math.random() * Math.PI * 2, ph = Math.random() * 1.05, r = 40;
            pos[i * 3] = Math.cos(th) * Math.sin(ph) * r; pos[i * 3 + 1] = Math.cos(ph) * r + 2; pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
            var b = 0.3 + Math.random() * 0.7; colr[i * 3] = b * 0.9; colr[i * 3 + 1] = b * 0.95; colr[i * 3 + 2] = b;
        }
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(pos, 3));
        g.setAttribute('color', new T.BufferAttribute(colr, 3));
        return new T.Points(g, new T.PointsMaterial({ size: 0.24, map: TX.dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    }
    function floorCanvas() {
        var c = canvas(1024, 1024), x = c.getContext('2d');
        x.fillStyle = theme.floor; x.fillRect(0, 0, 1024, 1024);
        for (var i = 0; i < 2200; i++) {
            x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.025) + ')';
            x.fillRect(Math.random() * 1024, Math.random() * 1024, 2 + Math.random() * 3, 2 + Math.random() * 3);
        }
        // a rooftop helipad-style ring and a fine grid
        x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 2;
        for (var gx = 0; gx <= 1024; gx += 64) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, 1024); x.stroke(); x.beginPath(); x.moveTo(0, gx); x.lineTo(1024, gx); x.stroke(); }
        x.strokeStyle = theme.line; x.globalAlpha = 0.55; x.lineWidth = 5;
        x.beginPath(); x.arc(512, 512, 250, 0, 7); x.stroke();
        x.lineWidth = 2; x.setLineDash([18, 14]); x.beginPath(); x.arc(512, 512, 290, 0, 7); x.stroke(); x.setLineDash([]);
        x.globalAlpha = 1;
        var g = x.createRadialGradient(512, 512, 0, 512, 512, 512);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.62, 'rgba(0,0,0,.25)'); g.addColorStop(1, theme.sky[0]);
        x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
        return c;
    }
    function buildingCanvas(seed) {
        var c = canvas(128, 256), x = c.getContext('2d');
        x.fillStyle = theme.fx === 'sun' ? '#2A1E2C' : '#0D1018'; x.fillRect(0, 0, 128, 256);
        if (theme.fx === 'neon') { x.fillStyle = seed % 2 ? 'rgba(255,61,203,.9)' : 'rgba(40,240,255,.9)'; x.fillRect(0, 0, 128, 5); x.fillRect(0, 0, 4, 256); }
        var wc = theme.win, cols = 4 + (seed % 3), rows = 14, cw = 128 / cols, rh = 256 / rows;
        for (var r = 1; r < rows; r++) {
            for (var k = 0; k < cols; k++) {
                var on = Math.random() < (theme.winOn || 0.55);
                var a = on ? 0.55 + Math.random() * 0.45 : 0.05;
                var cc = theme.win2 && Math.random() < 0.45 ? theme.win2 : wc;
                x.fillStyle = 'rgba(' + cc[0] + ',' + cc[1] + ',' + cc[2] + ',' + a + ')';
                x.fillRect(k * cw + cw * 0.22, r * rh + rh * 0.25, cw * 0.56, rh * 0.48);
            }
        }
        x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(0, 0, 3, 256);
        return c;
    }
    function posterCanvas() {
        var c = canvas(640, 820), x = c.getContext('2d');
        function paint(img) {
            x.fillStyle = '#F7F1E3'; x.fillRect(0, 0, 640, 820);
            x.fillStyle = theme.deep; x.fillRect(0, 0, 640, 96);
            x.fillStyle = theme.accent; x.textAlign = 'center'; x.textBaseline = 'middle';
            x.font = '700 46px Oswald, sans-serif';
            x.fillText('HALL OF FAME', 320, 50);
            x.fillStyle = theme.deep; x.fillRect(36, 120, 568, 560);
            if (img) cover(x, img, 36, 120, 568, 560);
            var v = x.createLinearGradient(0, 520, 0, 680);
            v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
            x.fillStyle = v; x.fillRect(36, 520, 568, 160);
            x.fillStyle = '#2A2416';
            var nm = him();
            fitFont(x, nm, '600', 'Caveat, cursive', 78, 560, 30);
            x.fillText(nm, 320, 742);
            x.strokeStyle = theme.accent; x.lineWidth = 8; x.strokeRect(4, 4, 632, 812);
        }
        paint(null);
        return { c: c, paint: paint };
    }
    function plateCanvasDraw() {
        var x = plateCanvas.getContext('2d'), k = S.engrave;
        x.fillStyle = '#16120C'; x.fillRect(0, 0, 512, 128);
        var g = x.createLinearGradient(0, 0, 0, 128);
        g.addColorStop(0, '#F8DE8A'); g.addColorStop(0.5, '#C9952E'); g.addColorStop(1, '#8A5F16');
        x.fillStyle = g; x.fillRect(10, 10, 492, 108);
        x.fillStyle = '#3A2706'; x.textAlign = 'center'; x.textBaseline = 'middle';
        if (k <= 0) { x.font = '700 40px Oswald, sans-serif'; x.fillText('?  ?  ?', 256, 66); }
        else {
            var txt = word('award').toUpperCase();
            fitFont(x, txt, '700', 'Oswald, sans-serif', 52, 460, 20);
            x.save(); x.beginPath(); x.rect(10, 10, 492 * sstep(0, 1, k), 108); x.clip();
            x.fillText(txt, 256, 66); x.restore();
        }
        plateTex.needsUpdate = true;
    }
    function medalFront(i) {
        var c = canvas(256, 256), x = c.getContext('2d');
        var g = x.createRadialGradient(100, 90, 10, 128, 128, 128);
        g.addColorStop(0, '#FFF3C4'); g.addColorStop(0.45, '#E4B44A'); g.addColorStop(1, '#8A5C14');
        x.fillStyle = g; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill();
        x.strokeStyle = 'rgba(80,50,8,.55)'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.stroke();
        x.fillStyle = 'rgba(90,58,10,.85)';
        x.beginPath();
        for (var k = 0; k < 10; k++) { var r = k % 2 ? 30 : 70, a = -Math.PI / 2 + k * Math.PI / 5; x[k ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 120 + Math.sin(a) * r); }
        x.closePath(); x.fill();
        x.fillStyle = '#5A3A08'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = '700 28px Oswald, sans-serif'; x.fillText('NO. ' + (i + 1), 128, 212);
        return c;
    }
    function medalBack(i) {
        var c = canvas(256, 256), x = c.getContext('2d');
        x.fillStyle = theme.deep; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill();
        x.strokeStyle = theme.accent; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.stroke();
        x.fillStyle = '#F7F1E3'; x.textAlign = 'center'; x.textBaseline = 'middle';
        var t = word('m' + (i + 1) + 't').toUpperCase(), size = 36, lines;
        do { x.font = '700 ' + size + 'px Oswald, sans-serif'; lines = wrapText(x, t, 180); size -= 2; } while ((lines.length > 3 || lines.some(function (l) { return x.measureText(l).width > 190; })) && size > 16);
        var lh = size * 1.15, y0 = 128 - (lines.length - 1) * lh / 2;
        lines.forEach(function (l, k) { x.fillText(l, 128, y0 + k * lh); });
        return c;
    }
    function ribbonCanvas() {
        var c = canvas(64, 256), x = c.getContext('2d');
        x.fillStyle = theme.deep; x.fillRect(0, 0, 64, 256);
        x.fillStyle = theme.accent; x.fillRect(24, 0, 16, 256);
        x.fillStyle = '#F7F1E3'; x.fillRect(8, 0, 6, 256); x.fillRect(50, 0, 6, 256);
        return c;
    }
    function polaroidCanvas(slot) {
        var c = canvas(512, 620), x = c.getContext('2d');
        function paint(img) {
            x.fillStyle = '#F7F1E3'; x.fillRect(0, 0, 512, 620);
            x.fillStyle = theme.deep; x.fillRect(28, 28, 456, 456);
            if (img) cover(x, img, 28, 28, 456, 456);
            var cap = word('cap' + slot);
            x.fillStyle = '#2A2416'; x.textAlign = 'center'; x.textBaseline = 'middle';
            fitFont(x, cap, '600', 'Caveat, cursive', 46, 450, 24);
            x.fillText(cap, 256, 552);
            x.fillStyle = theme.accent; x.fillRect(0, 0, 512, 8); x.fillRect(0, 612, 512, 8);
        }
        paint(null);
        return { c: c, paint: paint };
    }
    function batteryDraw() {
        var pct = Math.round(S.charge * 100);
        if (batt.last === pct) return;
        batt.last = pct;
        var x = batt.c.getContext('2d');
        x.clearRect(0, 0, 512, 256);
        x.fillStyle = 'rgba(6,10,20,.78)'; x.beginPath(); x.roundRect ? x.roundRect(8, 40, 440, 176, 34) : x.rect(8, 40, 440, 176); x.fill();
        x.strokeStyle = '#F7F1E3'; x.lineWidth = 10; x.beginPath(); x.roundRect ? x.roundRect(20, 52, 416, 152, 26) : x.rect(20, 52, 416, 152); x.stroke();
        x.fillStyle = '#F7F1E3'; x.fillRect(448, 96, 34, 64);
        var col = S.charge < 0.25 ? '#FF5A4E' : (S.charge < 0.6 ? '#FFC23D' : theme.accent);
        x.fillStyle = col; x.fillRect(36, 68, 384 * S.charge, 120);
        x.fillStyle = S.charge > 0.55 ? '#14110A' : '#F7F1E3'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = '700 76px Oswald, sans-serif'; x.fillText(pct + '%', 228, 130);
        batt.tex.needsUpdate = true;
    }

    /* ---------------- the world ---------------- */

    var sky, floorGlow, stage, trophy, trophyGlow, plate, plateCanvas, plateTex, poster, posterTex, posterPaint, bulbs = null;
    var stars = null, fx = { kind: '' }, kettle = null, pourStream = null, carpet = null, heroCard = null, heroGroup, couponGroup, coupons = [], flashes = [];
    var beams = [], buildings = [], medals = [], medalRail, ring, ringFrames = [], rech, cup, steam = [], batt = {}, sparks, drones;
    var targets = { stage: [], trophy: [], medal: [], ring: [], cup: [], poster: [], card: [], coupon: [] };

    function lathe(pts, seg) { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 32); }

    function makeTrophy() {
        var g = new T.Group();
        var cupGeo = lathe([[0, 0], [0.34, 0], [0.34, 0.07], [0.24, 0.11], [0.2, 0.17], [0.07, 0.22], [0.055, 0.44], [0.1, 0.5], [0.16, 0.53], [0.31, 0.64], [0.37, 0.82], [0.39, 1.0], [0.36, 1.01], [0.33, 0.84], [0.27, 0.7], [0.0, 0.64]], 40);
        g.add(new T.Mesh(cupGeo, mcMat('gold')));
        // two matching handles: a half ring on each side, opening towards the cup
        [-1, 1].forEach(function (sd) {
            var h = new T.Mesh(new T.TorusGeometry(0.13, 0.026, 12, 32, Math.PI), mcMat('gold'));
            h.rotation.z = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
            h.scale.set(1, 1.25, 1);
            h.position.set(sd * 0.33, 0.76, 0);
            g.add(h);
            var cap = new T.Mesh(new T.SphereGeometry(0.03, 12, 10), mcMat('gold'));
            cap.position.set(sd * 0.33, 0.76 + 0.13 * 1.25, 0); g.add(cap);
        });
        var star = new T.Shape();
        for (var k = 0; k < 10; k++) { var r = k % 2 ? 0.05 : 0.12, a = Math.PI / 2 + k * Math.PI / 5; star[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
        var sm = new T.Mesh(new T.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }), mcMat('gold'));
        sm.position.set(0, 1.16, -0.015); g.add(sm);
        g.userData.star = sm;
        var base = new T.Mesh(new T.BoxGeometry(0.62, 0.22, 0.62), mcMat('ebony'));
        base.position.y = -0.11; g.add(base);
        plateCanvas = canvas(512, 128); plateTex = tex(plateCanvas);
        plate = new T.Mesh(new T.PlaneGeometry(0.56, 0.14), basic(plateTex));
        plate.position.set(0, -0.11, 0.312); g.add(plate);
        return g;
    }

    function makeMedal(i) {
        var g = new T.Group();
        var rib = new T.Mesh(new T.PlaneGeometry(0.12, 0.62), basic(TX.ribbon, { side: T.DoubleSide }));
        rib.position.y = -0.31; g.add(rib);
        var disc = new T.Group(); disc.position.y = -0.76; g.add(disc);
        var rim = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.035, 40, 1, true), mcMat('gold'));
        rim.rotation.x = Math.PI / 2; disc.add(rim);
        var front = new T.Mesh(new T.CircleGeometry(0.2, 40), basic(tex(medalFront(i))));
        front.position.z = 0.018; disc.add(front);
        var backC = medalBack(i), backT = tex(backC);
        var back = new T.Mesh(new T.CircleGeometry(0.2, 40), basic(backT));
        back.position.z = -0.018; back.rotation.y = Math.PI; disc.add(back);
        front.userData.medal = i; back.userData.medal = i;
        targets.medal.push(front, back);
        g.userData = { disc: disc, flip: 0, ph: Math.random() * 6, backC: backC, backT: backT, i: i };
        return g;
    }

    function makeRecharge() {
        var g = new T.Group();
        var table = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.05, 36), mcMat('ebony')); table.position.y = 0.72; g.add(table);
        var leg = new T.Mesh(new T.CylinderGeometry(0.04, 0.06, 0.7, 12), mcMat('steel')); leg.position.y = 0.36; g.add(leg);
        var foot = new T.Mesh(new T.CylinderGeometry(0.22, 0.24, 0.03, 28), mcMat('steel')); foot.position.y = 0.015; g.add(foot);
        cup = new T.Group(); cup.position.set(0, 0.745, 0); cup.scale.setScalar(1.45); g.add(cup);
        var glass = new T.Mesh(lathe([[0, 0], [0.085, 0], [0.11, 0.2], [0.104, 0.2], [0.08, 0.008], [0, 0.008]], 28), litMat(new T.MeshMatcapMaterial({ matcap: MC.glass, transparent: true, opacity: 0.42, depthWrite: false })));
        cup.add(glass);
        var chaiGeo = new T.CylinderGeometry(0.1, 0.083, 0.17, 28); chaiGeo.translate(0, 0.085, 0);
        var chai = new T.Mesh(chaiGeo, mcMat('chai')); chai.position.y = 0.01; chai.scale.y = 0.02; cup.add(chai); cup.userData.chai = chai;
        var foam = new T.Mesh(new T.CircleGeometry(0.098, 28), mcMat('foam')); foam.rotation.x = -Math.PI / 2; cup.add(foam); cup.userData.foam = foam;

        // a steel kettle that tilts over the glass and pours
        kettle = new T.Group(); kettle.position.set(0.26, 1.25, 0); kettle.scale.setScalar(1.25); g.add(kettle);
        var kb = new T.Mesh(lathe([[0, 0], [0.1, 0], [0.13, 0.05], [0.135, 0.13], [0.11, 0.19], [0.05, 0.215], [0, 0.22]], 28), mcMat('steel')); kb.position.y = -0.1; kettle.add(kb);
        var knob = new T.Mesh(new T.SphereGeometry(0.025, 12, 8), mcMat('ebony')); knob.position.y = 0.13; kettle.add(knob);
        var sp0 = new T.Vector3(-0.11, -0.03, 0), sp1 = new T.Vector3(-0.24, 0.06, 0), sd = sp1.clone().sub(sp0);
        var spout = new T.Mesh(new T.CylinderGeometry(0.012, 0.022, sd.length(), 10), mcMat('steel'));
        spout.position.copy(sp0).add(sp1).multiplyScalar(0.5); spout.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), sd.normalize()); kettle.add(spout);
        var hd = new T.Mesh(new T.TorusGeometry(0.08, 0.014, 8, 20, Math.PI), mcMat('ebony')); hd.position.set(0.12, 0.0, 0); hd.rotation.z = -Math.PI / 2; kettle.add(hd);
        kettle.userData.tip = sp1.clone();
        kettle.visible = false;
        var streamGeo = new T.CylinderGeometry(0.011, 0.014, 1, 8); streamGeo.translate(0, -0.5, 0);
        pourStream = new T.Mesh(streamGeo, mcMat('chai')); pourStream.visible = false; g.add(pourStream);
        for (var s = 0; s < 4; s++) {
            var sp = new T.Sprite(new T.SpriteMaterial({ map: TX.steam, transparent: true, depthWrite: false, opacity: 0 }));
            sp.userData = { ph: s / 4 }; cup.add(sp); steam.push(sp);
        }
        batt.c = canvas(512, 256); batt.tex = tex(batt.c); batt.last = -1;
        var bm = new T.Mesh(new T.PlaneGeometry(0.8, 0.4), new T.MeshBasicMaterial({ map: batt.tex, transparent: true, depthWrite: false }));
        bm.position.set(0, 1.8, 0); g.add(bm); batt.mesh = bm;
        targets.cup.push(table, glass, chai, bm, kb);
        return g;
    }

    function steamTex() {
        var c = canvas(64, 64), x = c.getContext('2d');
        var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        return tex(c);
    }

    function makeBulbs(parent, wd, ht, y0, z) {
        var pts = [], hw = wd / 2;
        function edge(x0, ya, x1, yb, k) { for (var i = 0; i < k; i++) pts.push([lerp(x0, x1, i / k), lerp(ya, yb, i / k)]); }
        edge(-hw, y0, -hw, y0 + ht, 14); edge(-hw, y0 + ht, hw, y0 + ht, 11); edge(hw, y0 + ht, hw, y0, 14); edge(hw, y0, -hw, y0, 11);
        var n = pts.length;
        var inst = new T.InstancedMesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial({ map: TX.dot, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), n);
        var mtx = new T.Matrix4(), c = new T.Color();
        pts.forEach(function (p, i) { mtx.makeTranslation(p[0], p[1], z); inst.setMatrixAt(i, mtx); c.setRGB(1, 0.85, 0.5); inst.setColorAt(i, c); });
        inst.instanceMatrix.needsUpdate = true;
        parent.add(inst);
        bulbs = { inst: inst, n: n };
    }


    /* ---------------- hero card, coupons, red carpet ---------------- */

    function statVal(i) { var v = parseInt(String(W['sv' + i] || '').replace(/\D/g, ''), 10); return isNaN(v) ? 90 : clamp(v, 1, 100); }
    function rr(x, X, Y, wd, ht, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + wd, Y, X + wd, Y + ht, r); x.arcTo(X + wd, Y + ht, X, Y + ht, r); x.arcTo(X, Y + ht, X, Y, r); x.arcTo(X, Y, X + wd, Y, r); x.closePath(); }
    function heroFrontDraw() {
        var x = heroCard.front.getContext('2d'), k = S.stats, cw = 640, ch = 960;
        var g = x.createLinearGradient(0, 0, cw, ch);
        g.addColorStop(0, theme.deep); g.addColorStop(0.55, '#0B0F1C'); g.addColorStop(1, theme.deep);
        x.fillStyle = g; x.fillRect(0, 0, cw, ch);
        // foil shine
        var sh = x.createLinearGradient(0, 0, cw, ch * 0.6);
        sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.45, 'rgba(255,255,255,.09)'); sh.addColorStop(0.55, 'rgba(255,255,255,0)');
        x.fillStyle = sh; x.fillRect(0, 0, cw, ch);
        x.strokeStyle = theme.accent; x.lineWidth = 14; rr(x, 12, 12, cw - 24, ch - 24, 34); x.stroke();
        x.lineWidth = 3; rr(x, 34, 34, cw - 68, ch - 68, 24); x.stroke();
        x.fillStyle = theme.accent; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = '700 30px Oswald, sans-serif';
        x.fillText('HERO CARD', 64, 78);
        x.textAlign = 'right'; x.fillText('19 · 11', cw - 64, 78);
        // photo
        x.save(); rr(x, 64, 110, cw - 128, 430, 18); x.clip();
        x.fillStyle = '#111'; x.fillRect(64, 110, cw - 128, 430);
        if (heroCard.img) cover(x, heroCard.img, 64, 110, cw - 128, 430);
        var v = x.createLinearGradient(0, 380, 0, 540); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)');
        x.fillStyle = v; x.fillRect(64, 380, cw - 128, 160);
        x.restore();
        x.fillStyle = '#fff'; x.textAlign = 'center';
        var nm = him().toUpperCase(); fitFont(x, nm, '700', 'Oswald, sans-serif', 70, cw - 160, 30);
        x.fillText(nm, cw / 2, 500);
        x.fillStyle = theme.accent; var ct = word('cardTitle'); fitFont(x, ct, '600', 'Caveat, cursive', 50, cw - 120, 26);
        x.fillText(ct, cw / 2, 590);
        // stats
        for (var i = 1; i <= 4; i++) {
            var y = 640 + (i - 1) * 72, val = statVal(i), show = Math.round(val * sstep((i - 1) * 0.12, 0.6 + (i - 1) * 0.12, k));
            x.textAlign = 'left'; x.fillStyle = '#F4F1E8'; fitFont(x, String(W['st' + i] || '').toUpperCase(), '600', 'Oswald, sans-serif', 30, 330, 16);
            x.fillText(String(W['st' + i] || '').toUpperCase(), 70, y);
            x.textAlign = 'right'; x.fillStyle = theme.accent; x.font = '700 34px Oswald, sans-serif';
            x.fillText(String(show), cw - 70, y);
            x.fillStyle = 'rgba(255,255,255,.12)'; rr(x, 70, y + 22, cw - 140, 14, 7); x.fill();
            if (show > 0) { x.fillStyle = theme.accent; rr(x, 70, y + 22, (cw - 140) * show / 100, 14, 7); x.fill(); }
        }
        heroCard.frontT.needsUpdate = true;
    }
    function heroBackCanvas() {
        var c = canvas(640, 960), x = c.getContext('2d');
        x.fillStyle = theme.deep; x.fillRect(0, 0, 640, 960);
        x.strokeStyle = theme.accent; x.lineWidth = 14; rr(x, 12, 12, 616, 936, 34); x.stroke();
        x.globalAlpha = 0.12; x.fillStyle = theme.accent;
        for (var r = 0; r < 12; r++) for (var q = 0; q < 8; q++) { x.save(); x.translate(40 + q * 80 + (r % 2) * 40, 60 + r * 80); x.rotate(0.3); x.font = '700 34px Oswald, sans-serif'; x.fillText('★', 0, 0); x.restore(); }
        x.globalAlpha = 1;
        x.fillStyle = theme.accent; x.beginPath(); x.arc(320, 420, 150, 0, 7); x.fill();
        x.fillStyle = theme.deep; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 64px Oswald, sans-serif';
        x.fillText('MY', 320, 380); x.fillText('HERO', 320, 455);
        x.fillStyle = theme.accent; x.font = '600 34px Oswald, sans-serif'; x.fillText('TAP TO REVEAL', 320, 700);
        return c;
    }
    function makeHeroCard() {
        var g = new T.Group();
        heroCard = { front: canvas(640, 960), img: null };
        heroCard.frontT = tex(heroCard.front);
        var f = new T.Mesh(new T.PlaneGeometry(1.3, 1.95), new T.MeshBasicMaterial({ map: heroCard.frontT }));
        f.position.z = 0.006; g.add(f);
        var b = new T.Mesh(new T.PlaneGeometry(1.3, 1.95), new T.MeshBasicMaterial({ map: tex(heroBackCanvas()) }));
        b.rotation.y = Math.PI; b.position.z = -0.006; g.add(b);
        var edge = new T.Mesh(new T.BoxGeometry(1.3, 1.95, 0.01), mcMat('gold')); g.add(edge);
        var halo = new T.Sprite(new T.SpriteMaterial({ map: TX.glow, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 }));
        halo.scale.set(3.6, 3.6, 1); halo.position.z = -0.3; g.add(halo);
        targets.card.push(f, b);
        heroCard.group = g;
        return g;
    }

    function ticketCanvas(i) {
        var c = canvas(768, 300), x = c.getContext('2d');
        function paint() {
            x.clearRect(0, 0, 768, 300);
            var g = x.createLinearGradient(0, 0, 768, 300);
            g.addColorStop(0, '#FFE9A6'); g.addColorStop(0.5, '#F2C14E'); g.addColorStop(1, '#D59A26');
            x.fillStyle = g; rr(x, 4, 4, 760, 292, 26); x.fill();
            x.globalCompositeOperation = 'destination-out';
            [[4, 150], [764, 150]].forEach(function (pt) { x.beginPath(); x.arc(pt[0], pt[1], 30, 0, 7); x.fill(); });
            x.globalCompositeOperation = 'source-over';
            x.setLineDash([10, 10]); x.strokeStyle = 'rgba(80,50,8,.55)'; x.lineWidth = 4;
            x.beginPath(); x.moveTo(588, 26); x.lineTo(588, 274); x.stroke(); x.setLineDash([]);
            x.strokeStyle = 'rgba(80,50,8,.35)'; x.lineWidth = 3; rr(x, 22, 22, 724, 256, 18); x.stroke();
            x.fillStyle = '#5A3A08'; x.textAlign = 'left'; x.textBaseline = 'middle';
            x.font = '700 26px Oswald, sans-serif'; x.fillText('COUPON 0' + (i + 1) + '  ·  FOR ' + him().toUpperCase(), 52, 64);
            var t = word('cp' + (i + 1)), size = 50, lines;
            do { x.font = '700 ' + size + 'px Oswald, sans-serif'; lines = wrapText(x, t, 500); size -= 2; } while (lines.length * size * 1.12 > 170 && size > 22);
            var lh = (size + 2) * 1.12, y0 = 170 - (lines.length - 1) * lh / 2;
            x.fillStyle = '#2A1A04'; lines.forEach(function (l, k2) { x.fillText(l, 52, y0 + k2 * lh); });
            x.save(); x.translate(676, 150); x.rotate(-Math.PI / 2); x.textAlign = 'center';
            x.fillStyle = '#5A3A08'; x.font = '700 28px Oswald, sans-serif'; x.fillText('VALID FOREVER', 0, 0); x.restore();
            if (S.redeemed === i) {
                x.save(); x.translate(380, 160); x.rotate(-0.18);
                x.strokeStyle = 'rgba(190,20,30,.85)'; x.lineWidth = 8; rr(x, -200, -52, 400, 104, 14); x.stroke();
                x.fillStyle = 'rgba(190,20,30,.88)'; x.textAlign = 'center'; x.font = '700 64px Oswald, sans-serif'; x.fillText('REDEEMED', 0, 4);
                x.restore();
            }
        }
        paint();
        return { c: c, paint: paint };
    }
    function makeCoupons() {
        var g = new T.Group();
        for (var i = 0; i < 3; i++) {
            var tc = ticketCanvas(i), tt = tex(tc.c);
            var m = new T.Mesh(new T.PlaneGeometry(1.25, 0.49), new T.MeshBasicMaterial({ map: tt, transparent: true, side: T.DoubleSide }));
            m.userData.coupon = i;
            var holder = new T.Group(); holder.add(m); g.add(holder);
            holder.userData = { paint: tc.paint, tex: tt, ph: Math.random() * 6, lift: 0 };
            coupons.push(holder); targets.coupon.push(m);
        }
        return g;
    }
    function layoutCoupons() {
        if (!coupons.length) return;
        var narrow = w.innerWidth / Math.max(1, w.innerHeight) < 0.8;
        coupons.forEach(function (c, k) {
            c.userData.home = narrow ? new T.Vector3(0, 0.62 - k * 0.6, 0) : new T.Vector3(-1.38 + k * 1.38, 0, 0);
            c.userData.tilt = narrow ? (k - 1) * 0.05 : (k - 1) * -0.08;
        });
    }
    function paintCoupons() { coupons.forEach(function (c) { c.userData.paint(); c.userData.tex.needsUpdate = true; }); }

    function carpetCanvas() {
        var c = canvas(128, 512), x = c.getContext('2d');
        x.fillStyle = '#8E1020'; x.fillRect(0, 0, 128, 512);
        for (var i = 0; i < 900; i++) { x.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.12 + ')'; x.fillRect(Math.random() * 128, Math.random() * 512, 2, 2); }
        x.fillStyle = '#E2B04C'; x.fillRect(0, 0, 8, 512); x.fillRect(120, 0, 8, 512);
        return c;
    }
    function makeCarpet() {
        var g = new T.Group();
        var ct = tex(carpetCanvas()); ct.wrapT = T.RepeatWrapping; ct.repeat.set(1, 3);
        var cp = new T.Mesh(new T.PlaneGeometry(1.3, 6), basic(ct)); cp.rotation.x = -Math.PI / 2; cp.position.set(0, 0.015, 4.75); ct.repeat.set(1, 3); g.add(cp);
        var posts = new T.Group(); g.add(posts); g.userData.posts = posts;
        [-0.95, 0.95].forEach(function (sx) {
            var prev = null;
            for (var k = 0; k < 3; k++) {
                var z = 2.3 + k * 1.3;
                var post = new T.Mesh(new T.CylinderGeometry(0.03, 0.05, 0.85, 12), mcMat('gold')); post.position.set(sx, 0.425, z); posts.add(post);
                var knob = new T.Mesh(new T.SphereGeometry(0.06, 14, 10), mcMat('gold')); knob.position.set(sx, 0.88, z); posts.add(knob);
                if (prev !== null) {
                    var rope = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 1.3, 8), mcMat('rope'));
                    rope.rotation.x = Math.PI / 2; rope.position.set(sx, 0.74, z - 0.65); posts.add(rope);
                }
                prev = z;
            }
        });
        return g;
    }
    function makeFlashes() {
        var arr = [];
        for (var i = 0; i < 10; i++) {
            var sp = new T.Sprite(new T.SpriteMaterial({ map: TX.dot, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
            var fx = (Math.random() < 0.5 ? -1 : 1) * (1.3 + Math.random() * 2.4);
            sp.position.set(fx, 0.7 + Math.random() * 1.5, -1.2 - Math.random() * 3.6);
            sp.scale.set(0.9, 0.9, 1); sp.userData = { at: -1 };
            root.add(sp); arr.push(sp);
        }
        return arr;
    }

    function build() {
        lit = []; beams = []; buildings = []; medals = []; ringFrames = []; steam = [];
        coupons = [];
        targets = { stage: [], trophy: [], medal: [], ring: [], cup: [], poster: [], card: [], coupon: [] };
        if (root) scene.remove(root);
        root = new T.Group(); scene.add(root);

        MC.gold = matcap('#E2B04C', '#FFF7D6', '#5E3A0A');
        MC.ebony = matcap('#2A2A30', '#8A8A96', '#08080A');
        MC.steel = matcap('#7C8794', '#E8EEF4', '#1C222A');
        MC.stage = matcap(theme.deep, '#9FB3D9', '#05070E');
        MC.glass = matcap('#C9D6E0', '#FFFFFF', '#3A4450');
        MC.foam = matcap('#D9B48A', '#FFF0DC', '#7A5230');
        MC.rope = matcap('#B0182A', '#FF8A8A', '#3A0610');
        MC.chai = matcap('#C08850', '#F2D2A8', '#5A3414');
        TX.dot = dotTex();
        TX.glow = glowTex(theme.beam[0], theme.beam[1], theme.beam[2]);
        TX.beam = beamTex(); TX.beam2 = theme.beam2 ? beamTex(theme.beam2) : TX.beam;
        TX.ribbon = tex(ribbonCanvas());
        TX.steam = steamTex();

        sky = new T.Mesh(new T.SphereGeometry(44, 32, 16), new T.MeshBasicMaterial({ map: tex(skyCanvas()), side: T.BackSide, depthWrite: false }));
        root.add(sky);
        stars = starsPoints(); root.add(stars);
        if (theme.stars != null) stars.material.opacity = theme.stars;
        fx = { kind: theme.fx || '' };
        if (fx.kind === 'sun') {
            var sunGlow = new T.Sprite(new T.SpriteMaterial({ map: glowTex(255, 170, 90), blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.9 }));
            sunGlow.scale.set(30, 30, 1); sunGlow.position.set(5, 9.5, -40); root.add(sunGlow);
            var discC = canvas(128, 128), dx = discC.getContext('2d'), dg = dx.createRadialGradient(64, 64, 0, 64, 64, 64);
            dg.addColorStop(0, 'rgba(255,248,220,1)'); dg.addColorStop(0.55, 'rgba(255,214,150,1)'); dg.addColorStop(0.62, 'rgba(255,190,120,0)');
            dx.fillStyle = dg; dx.fillRect(0, 0, 128, 128);
            var disc = new T.Sprite(new T.SpriteMaterial({ map: tex(discC), transparent: true, depthWrite: false }));
            disc.scale.set(7, 7, 1); disc.position.set(5, 9.5, -39.5); root.add(disc);
            // a few birds drifting across the sunset
            fx.birds = [];
            var bc = canvas(64, 32), bx = bc.getContext('2d'); bx.strokeStyle = '#2A1830'; bx.lineWidth = 4; bx.beginPath(); bx.moveTo(4, 20); bx.quadraticCurveTo(18, 4, 32, 18); bx.quadraticCurveTo(46, 4, 60, 20); bx.stroke();
            var bt2 = tex(bc);
            for (var bi2 = 0; bi2 < 7; bi2++) { var bd = new T.Sprite(new T.SpriteMaterial({ map: bt2, transparent: true, depthWrite: false })); bd.scale.set(0.9, 0.45, 1); bd.userData = { x: -20 + bi2 * 3.5, y: 9 + Math.random() * 4, ph: Math.random() * 6 }; root.add(bd); fx.birds.push(bd); }
        }
        if (fx.kind === 'rain') {
            var rn = 1400, rp = new Float32Array(rn * 3);
            for (var ri = 0; ri < rn; ri++) { rp[ri * 3] = (Math.random() - 0.5) * 18; rp[ri * 3 + 1] = Math.random() * 10; rp[ri * 3 + 2] = (Math.random() - 0.5) * 18 + 1; }
            var rgeo = new T.BufferGeometry(); rgeo.setAttribute('position', new T.BufferAttribute(rp, 3));
            var dc = canvas(16, 64), ddx = dc.getContext('2d'), drg = ddx.createLinearGradient(0, 0, 0, 64);
            drg.addColorStop(0, 'rgba(200,235,255,0)'); drg.addColorStop(1, 'rgba(200,235,255,.9)'); ddx.fillStyle = drg; ddx.fillRect(7, 0, 2, 64);
            fx.rain = new T.Points(rgeo, new T.PointsMaterial({ size: 0.3, map: tex(dc), transparent: true, depthWrite: false, opacity: 0.75 }));
            fx.rain.frustumCulled = false; root.add(fx.rain);
            fx.bolt = 0; fx.nextBolt = 5;
        }
        if (fx.kind === 'neon') {
            // a neon ring floating over the stage, and a glowing sign behind the poster
            var nr = new T.Mesh(new T.TorusGeometry(2.1, 0.025, 8, 96), new T.MeshBasicMaterial({ color: rgb('#28F0FF') }));
            nr.rotation.x = Math.PI / 2; nr.position.y = 3.6; root.add(nr); fx.ring = nr;
            var nr2 = new T.Mesh(new T.TorusGeometry(1.7, 0.02, 8, 96), new T.MeshBasicMaterial({ color: rgb('#FF3DCB') }));
            nr2.rotation.x = Math.PI / 2; nr2.position.y = 3.9; root.add(nr2); fx.ring2 = nr2;
            var sc = canvas(512, 128), sx2 = sc.getContext('2d');
            sx2.font = '700 96px Oswald, sans-serif'; sx2.textAlign = 'center'; sx2.textBaseline = 'middle';
            sx2.shadowColor = '#FF3DCB'; sx2.shadowBlur = 24; sx2.fillStyle = '#FFD6F6'; sx2.fillText('MY HERO', 256, 66);
            var sign = new T.Mesh(new T.PlaneGeometry(3.2, 0.8), new T.MeshBasicMaterial({ map: tex(sc), transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
            sign.position.set(0, 4.15, -3.6); root.add(sign); fx.sign = sign;
        }

        var floor = new T.Mesh(new T.CircleGeometry(18, 64), basic(tex(floorCanvas())));
        floor.rotation.x = -Math.PI / 2; root.add(floor);
        floorGlow = new T.Mesh(new T.PlaneGeometry(8, 8), new T.MeshBasicMaterial({ map: TX.glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }));
        floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = 0.012; root.add(floorGlow);

        // the city: a ring of towers below the rooftop edge, windows light up with the show
        var bmats = [0, 1, 2].map(function (k) { var t2 = tex(buildingCanvas(k)); t2.wrapS = T.RepeatWrapping; return basic(t2); });
        for (var b = 0; b < 46; b++) {
            var ang = b / 46 * Math.PI * 2 + Math.random() * 0.08, rad = 13 + Math.random() * 9;
            var hgt = 3 + Math.random() * 9 + (Math.abs(Math.sin(ang * 1.7)) * 4), wid = 1.4 + Math.random() * 1.6;
            var bm = new T.Mesh(new T.BoxGeometry(wid, hgt, wid), bmats[b % 3]);
            bm.position.set(Math.cos(ang) * rad, hgt / 2 - 4.2, Math.sin(ang) * rad);
            bm.rotation.y = -ang;
            root.add(bm); buildings.push(bm);
            if (b % 4 === 0) {
                var tip = new T.Sprite(new T.SpriteMaterial({ map: TX.dot, color: rgb('#FF4A3D'), blending: T.AdditiveBlending, transparent: true, depthWrite: false }));
                tip.scale.set(0.35, 0.35, 1); tip.position.set(bm.position.x, hgt - 4.0, bm.position.z); tip.userData.ph = Math.random() * 6;
                root.add(tip); bm.userData.tip = tip;
            }
        }
        // rooftop parapet
        var par = new T.Mesh(new T.CylinderGeometry(10.2, 10.2, 0.5, 72, 1, true), mcMat('ebony'));
        par.material.side = T.DoubleSide; par.position.y = 0.25; root.add(par);

        // three-tier stage with glowing rims
        stage = new T.Group(); root.add(stage);
        [[1.7, 0.16, 0.08], [1.3, 0.16, 0.24], [0.92, 0.16, 0.4]].forEach(function (tr) {
            var tier = new T.Mesh(new T.CylinderGeometry(tr[0], tr[0] + 0.03, tr[1], 56), mcMat('stage'));
            tier.position.y = tr[2]; stage.add(tier); targets.stage.push(tier);
            var rim = new T.Mesh(new T.TorusGeometry(tr[0] + 0.012, 0.012, 6, 72), new T.MeshBasicMaterial({ color: rgb(theme.accent) }));
            rim.rotation.x = Math.PI / 2; rim.position.y = tr[2] + tr[1] / 2; stage.add(rim); litMat(rim.material);
        });

        trophy = makeTrophy(); trophy.position.set(0, 0.7, 0); trophy.scale.setScalar(0.62); root.add(trophy);
        targets.trophy.push(trophy);
        trophyGlow = new T.Sprite(new T.SpriteMaterial({ map: TX.glow, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
        trophyGlow.scale.set(2.4, 2.4, 1); trophyGlow.position.set(0, 1.0, -0.1); root.add(trophyGlow);

        // his poster: a "Hall of Fame" billboard on a stand behind the stage, marquee bulbs around it
        poster = new T.Group(); poster.position.set(0, 0, -3.3); root.add(poster);
        var pc = posterCanvas(); posterPaint = pc.paint; posterTex = tex(pc.c);
        var board = new T.Mesh(new T.PlaneGeometry(1.9, 2.43), basic(posterTex)); board.position.y = 1.95; poster.add(board);
        var backing = new T.Mesh(new T.BoxGeometry(2.1, 2.63, 0.06), mcMat('ebony')); backing.position.set(0, 1.95, -0.04); poster.add(backing);
        [-0.7, 0.7].forEach(function (px) { var leg = new T.Mesh(new T.BoxGeometry(0.08, 0.7, 0.08), mcMat('steel')); leg.position.set(px, 0.35, -0.05); poster.add(leg); });
        makeBulbs(poster, 2.1, 2.63, 0.635, 0.03);
        targets.poster.push(board);

        // spotlights on poles at the rooftop edge
        [[-2.7, -3.7], [2.7, -3.7], [-3.3, 3.6], [3.3, 3.6]].forEach(function (p, k) {
            var pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, 4.2, 10), mcMat('steel')); pole.position.set(p[0], 2.1, p[1]); root.add(pole);
            var head = new T.Mesh(new T.CylinderGeometry(0.16, 0.22, 0.32, 16), mcMat('ebony')); head.position.set(p[0], 4.25, p[1]); root.add(head);
            var lens = new T.Sprite(new T.SpriteMaterial({ map: TX.glow, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
            lens.scale.set(1.3, 1.3, 1); lens.position.set(p[0], 4.2, p[1]); root.add(lens);
            var geo = new T.ConeGeometry(1.0, 6, 32, 1, true); geo.translate(0, -3, 0);
            var cone = new T.Mesh(geo, new T.MeshBasicMaterial({ map: k % 2 ? TX.beam2 : TX.beam, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, opacity: 0 }));
            cone.position.set(p[0], 4.2, p[1]); root.add(cone);
            beams.push({ cone: cone, lens: lens, ph: k * 1.7, base: new T.Vector3(p[0], 4.2, p[1]) });
        });

        // medals on a gold rail, lowered from above on their beat
        medalRail = new T.Group(); medalRail.position.set(0, 4.5, 1.3); root.add(medalRail);
        var bar = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 2.6, 10), mcMat('gold')); bar.rotation.z = Math.PI / 2; medalRail.add(bar);
        medalRail.userData.bar = bar;
        for (var m = 0; m < 4; m++) { var md = makeMedal(m); medalRail.add(md); medals.push(md); }
        layoutMedals();

        // memory billboards in a ring
        ring = new T.Group(); ring.position.y = -3.4; root.add(ring);
        for (var r = 1; r <= 6; r++) {
            var pcv = polaroidCanvas(r), pt = tex(pcv.c);
            var pg = new T.Group(), an = (r - 1) / 6 * Math.PI * 2;
            var pm = new T.Mesh(new T.PlaneGeometry(0.95, 1.15), basic(pt, { side: T.DoubleSide }));
            pm.userData.slot = r; pg.add(pm);
            var post = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 1.3, 8), mcMat('steel')); post.position.y = -1.2; pg.add(post);
            var lamp = new T.Sprite(new T.SpriteMaterial({ map: TX.glow, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 }));
            lamp.scale.set(0.9, 0.9, 1); lamp.position.set(0, 0.68, 0.05); pg.add(lamp);
            pg.position.set(Math.sin(an) * 2.8, 0, Math.cos(an) * 2.8);
            pg.rotation.y = an;
            pg.userData = { ph: Math.random() * 6, paint: pcv.paint, tex: pt, slot: r, rise: 1 };
            ring.add(pg); ringFrames.push(pg); targets.ring.push(pm);
        }

        rech = makeRecharge(); rech.position.set(-2.3, 0, 1.7); rech.rotation.y = 0.5; rech.scale.setScalar(0.001); root.add(rech);

        carpet = makeCarpet(); root.add(carpet);
        heroGroup = makeHeroCard(); heroGroup.position.set(0, 1.75, 1.7); heroGroup.scale.setScalar(0.001); root.add(heroGroup);
        couponGroup = makeCoupons(); couponGroup.position.set(0, 2.1, 1.7); couponGroup.scale.setScalar(0.001); root.add(couponGroup);
        layoutCoupons();
        flashes = makeFlashes();

        sparks = makeSparks(); root.add(sparks);
        drones = makeDrones(); root.add(drones);

        paintAll();
    }

    function layoutMedals() {
        if (!medals.length) return;
        var narrow = w.innerWidth / Math.max(1, w.innerHeight) < 0.8;
        medals.forEach(function (md, k) {
            if (narrow) { md.position.set((k % 2 ? 0.27 : -0.27), k < 2 ? 0 : -0.95, 0); md.userData.len = k < 2 ? 1 : 1; }
            else md.position.set(-0.93 + k * 0.62, 0, 0);
        });
        medalRail.userData.bar.scale.y = narrow ? 0.45 : 1;
        medalRail.userData.narrow = narrow;
    }

    /* ---------------- particles ---------------- */

    var SP = { n: 1000, i: 0 };
    function makeSparks() {
        var n = SP.n;
        SP.p = new Float32Array(n * 3); SP.v = new Float32Array(n * 3); SP.c = new Float32Array(n * 3); SP.base = new Float32Array(n * 3);
        SP.life = new Float32Array(n); SP.max = new Float32Array(n); SP.g = new Float32Array(n); SP.drag = new Float32Array(n);
        for (var i = 0; i < n; i++) SP.p[i * 3 + 1] = -50;
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(SP.p, 3));
        g.setAttribute('color', new T.BufferAttribute(SP.c, 3));
        var pts = new T.Points(g, new T.PointsMaterial({ size: 0.08, map: TX.dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
        pts.frustumCulled = false;
        SP.geo = g;
        return pts;
    }
    function spark(px, py, pz, vx, vy, vz, r, g, b, life, grav, drag) {
        var i = SP.i; SP.i = (SP.i + 1) % SP.n;
        SP.p[i * 3] = px; SP.p[i * 3 + 1] = py; SP.p[i * 3 + 2] = pz;
        SP.v[i * 3] = vx; SP.v[i * 3 + 1] = vy; SP.v[i * 3 + 2] = vz;
        SP.base[i * 3] = r; SP.base[i * 3 + 1] = g; SP.base[i * 3 + 2] = b;
        SP.life[i] = life; SP.max[i] = life; SP.g[i] = grav == null ? 0 : grav; SP.drag[i] = drag == null ? 1 : drag;
    }
    function burst(v, n, speed, colr, life, grav) {
        for (var k = 0; k < n; k++) {
            var th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), s = speed * (0.6 + Math.random() * 0.4);
            var cc = colr[k % colr.length];
            spark(v.x, v.y, v.z, Math.sin(ph) * Math.cos(th) * s, Math.cos(ph) * s, Math.sin(ph) * Math.sin(th) * s, cc[0], cc[1], cc[2], life * (0.7 + Math.random() * 0.5), grav, 0.975);
        }
    }
    function confetti(v, n) {
        var cols = [[1, 0.82, 0.35], [1, 1, 0.9], [rgb(theme.accent).r, rgb(theme.accent).g, rgb(theme.accent).b]];
        for (var k = 0; k < n; k++) {
            var cc = cols[k % 3];
            spark(v.x + (Math.random() - 0.5) * 0.3, v.y, v.z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 2.4, 2 + Math.random() * 2.4, (Math.random() - 0.5) * 2.4, cc[0], cc[1], cc[2], 1.8 + Math.random(), 3.2, 0.97);
        }
    }
    function stepSparks(dt) {
        for (var i = 0; i < SP.n; i++) {
            if (SP.life[i] <= 0) continue;
            SP.life[i] -= dt;
            var j = i * 3;
            if (SP.life[i] <= 0) { SP.p[j + 1] = -50; SP.c[j] = SP.c[j + 1] = SP.c[j + 2] = 0; continue; }
            var dr = Math.pow(SP.drag[i], dt * 60);
            SP.v[j] *= dr; SP.v[j + 1] = SP.v[j + 1] * dr - SP.g[i] * dt; SP.v[j + 2] *= dr;
            SP.p[j] += SP.v[j] * dt; SP.p[j + 1] += SP.v[j + 1] * dt; SP.p[j + 2] += SP.v[j + 2] * dt;
            var f = Math.min(1, SP.life[i] / SP.max[i] * 1.6);
            SP.c[j] = SP.base[j] * f; SP.c[j + 1] = SP.base[j + 1] * f; SP.c[j + 2] = SP.base[j + 2] * f;
        }
        SP.geo.attributes.position.needsUpdate = true;
        SP.geo.attributes.color.needsUpdate = true;
    }

    /* Drone light show: points that lift off the roof, then form words in the sky. */
    var DR = { n: 900 };
    function makeDrones() {
        var n = DR.n;
        DR.p = new Float32Array(n * 3); DR.c = new Float32Array(n * 3);
        DR.home = new Float32Array(n * 3); DR.cloud = new Float32Array(n * 3); DR.a = new Float32Array(n * 3); DR.b = new Float32Array(n * 3); DR.dl = new Float32Array(n);
        for (var i = 0; i < n; i++) {
            var an = Math.random() * Math.PI * 2, rr = 4 + Math.random() * 5;
            DR.home[i * 3] = Math.cos(an) * rr; DR.home[i * 3 + 1] = 0.6; DR.home[i * 3 + 2] = Math.sin(an) * rr * 0.6 - 3;
            DR.cloud[i * 3] = (Math.random() - 0.5) * 14; DR.cloud[i * 3 + 1] = 4 + Math.random() * 6; DR.cloud[i * 3 + 2] = -6 - Math.random() * 4;
            DR.dl[i] = Math.random();
            DR.p[i * 3 + 1] = -60;
        }
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(DR.p, 3));
        g.setAttribute('color', new T.BufferAttribute(DR.c, 3));
        var pts = new T.Points(g, new T.PointsMaterial({ size: 0.18, map: TX.dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
        pts.frustumCulled = false;
        DR.geo = g;
        return pts;
    }
    /* Samples text drawn on a canvas into n target points on the sky plane z = zPlane. */
    function textTargets(lines, out, zPlane, cy, widthWorld) {
        var cw = 900, lh = 170, c = canvas(cw, lh * lines.length + 40), x = c.getContext('2d');
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
        lines.forEach(function (l, k) {
            if (l === '♥') {
                x.save(); x.translate(cw / 2, 20 + lh * k + lh / 2); x.scale(5.5, 5.5);
                x.beginPath(); x.moveTo(0, 8); x.bezierCurveTo(-18, -4, -10, -18, 0, -8); x.bezierCurveTo(10, -18, 18, -4, 0, 8); x.fill(); x.restore();
                return;
            }
            fitFont(x, l, '700', 'Oswald, sans-serif', 150, cw - 40, 40);
            x.fillText(l, cw / 2, 20 + lh * k + lh / 2);
        });
        var data = x.getImageData(0, 0, c.width, c.height).data, pts = [];
        for (var yy = 0; yy < c.height; yy += 5) for (var xx = 0; xx < cw; xx += 5) if (data[(yy * cw + xx) * 4 + 3] > 128) pts.push([xx, yy]);
        for (var s = pts.length - 1; s > 0; s--) { var j = Math.floor(Math.random() * (s + 1)), tmp = pts[s]; pts[s] = pts[j]; pts[j] = tmp; }
        var scale = widthWorld / cw, hgt = c.height * scale;
        for (var i = 0; i < DR.n; i++) {
            var p = pts.length ? pts[i % pts.length] : [cw / 2, c.height / 2];
            var extra = i >= pts.length;
            out[i * 3] = (p[0] - cw / 2) * scale + (extra ? (Math.random() - 0.5) * 0.04 : 0);
            out[i * 3 + 1] = cy + hgt / 2 - p[1] * scale;
            out[i * 3 + 2] = zPlane + (extra ? -0.05 : 0);
        }
    }
    function droneLayout() {
        var pose = fitPose(POSES[K.finale]), zPlane = -7, dist = pose.p.z - zPlane;
        var asp = w.innerWidth / Math.max(1, w.innerHeight);
        var visW = 2 * dist * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * asp;
        var narrow = asp < 0.8, width = Math.min(visW * (narrow ? 0.92 : 0.7), 15);
        textTargets(narrow ? ['HAPPY', "MEN'S DAY"] : ["HAPPY MEN'S DAY"], DR.a, zPlane, 6.4, width);
        var nm = him().toUpperCase();
        textTargets(narrow ? [nm, '♥'] : [nm, '♥'], DR.b, zPlane, 6.2, Math.min(width, nm.length * (narrow ? 0.9 : 1.1) + 1.5));
    }
    function stepDrones(dt) {
        var f = S.finale, ac2 = rgb(theme.accent), n = DR.n, t = S.t;
        if (f < 0) { if (DR.p[1] > -50) { for (var q = 0; q < n; q++) DR.p[q * 3 + 1] = -60; DR.geo.attributes.position.needsUpdate = true; } return; }
        for (var i = 0; i < n; i++) {
            var j = i * 3, dl = DR.dl[i], px, py, pz, k;
            if (f < 2.2) {
                k = ease((f - dl * 0.6) / 1.6);
                px = lerp(DR.home[j], DR.cloud[j], k); py = lerp(DR.home[j + 1], DR.cloud[j + 1], k); pz = lerp(DR.home[j + 2], DR.cloud[j + 2], k);
            } else if (f < 7.5) {
                k = ease((f - 2.2 - dl * 0.8) / 1.8);
                px = lerp(DR.cloud[j], DR.a[j], k); py = lerp(DR.cloud[j + 1], DR.a[j + 1], k); pz = lerp(DR.cloud[j + 2], DR.a[j + 2], k);
            } else {
                k = ease((f - 7.5 - dl * 0.8) / 2);
                var mid = Math.sin(k * Math.PI) * 0.8;
                px = lerp(DR.a[j], DR.b[j], k); py = lerp(DR.a[j + 1], DR.b[j + 1], k) + mid; pz = lerp(DR.a[j + 2], DR.b[j + 2], k) - mid;
            }
            DR.p[j] = px + Math.sin(t * 1.3 + i) * 0.012; DR.p[j + 1] = py + Math.cos(t * 1.1 + i * 1.3) * 0.012; DR.p[j + 2] = pz;
            var tw = 0.75 + 0.25 * Math.sin(t * 4 + i * 2.3), white = (f > 7.5 && i % 5 === 0) ? 1 : 0;
            var lift = clamp(f / 0.6, 0, 1);
            DR.c[j] = lerp(ac2.r, 1, white * 0.6 + 0.15) * tw * lift; DR.c[j + 1] = lerp(ac2.g, 1, white * 0.6 + 0.15) * tw * lift; DR.c[j + 2] = lerp(ac2.b, 1, white * 0.6 + 0.15) * tw * lift;
        }
        DR.geo.attributes.position.needsUpdate = true;
        DR.geo.attributes.color.needsUpdate = true;
    }

    function paintAll() {
        if (posterPaint) {
            posterPaint(null); posterTex.needsUpdate = true;
            var u0 = photoUrl(0);
            needImg(u0, function (img) { if (photoUrl(0) !== u0) return; posterPaint(img); posterTex.needsUpdate = true; });
        }
        plateCanvasDraw();
        medals.forEach(function (md, k) {
            var bc = medalBack(k); md.userData.backC.getContext('2d').clearRect(0, 0, 256, 256); md.userData.backC.getContext('2d').drawImage(bc, 0, 0); md.userData.backT.needsUpdate = true;
        });
        ringFrames.forEach(function (f) {
            var url = photoUrl(f.userData.slot);
            f.userData.paint(null); f.userData.tex.needsUpdate = true;
            needImg(url, function (img) { if (photoUrl(f.userData.slot) !== url) return; f.userData.paint(img); f.userData.tex.needsUpdate = true; });
        });
        batt.last = -1; batteryDraw();
        if (heroCard) {
            heroCard.img = null; S.statsDrawn = -1; heroFrontDraw();
            var u1 = photoUrl(0);
            needImg(u1, function (img) { if (photoUrl(0) !== u1) return; heroCard.img = img; heroFrontDraw(); });
        }
        paintCoupons();
        if (drones) droneLayout();
    }

    /* ---------------- the beats ---------------- */

    var BEATS = [
        { k: 'lights', kick: 'Step 1 · Lights', title: function () { return 'Tonight, the spotlight is yours'; }, text: function () { return 'A rooftop, a stage and a whole city waiting. Tap the stage, ' + him() + '.'; },
          act: 'Switch on the lights', doneTitle: function () { return 'Happy Men\'s Day, ' + him() + '!'; }, doneText: function () { return word('greet'); } },
        { k: 'award', kick: 'Step 2 · The award', title: function () { return 'And the award goes to…'; }, text: function () { return 'One trophy, one winner. Tap the stage to reveal it.'; },
          act: 'Reveal the award', doneTitle: function () { return word('award'); }, doneText: function () { return word('awardLine'); } },
        { k: 'card', kick: 'Step 3 · Hero card', title: function () { return 'Every legend gets a card'; }, text: function () { return 'His official hero card just dropped. Tap it to flip.'; },
          act: 'Reveal his stats', doneTitle: function () { return word('cardTitle'); }, doneText: function () { return 'Stats verified by ' + (names.from || 'me') + '. No appeals.'; } },
        { k: 'medals', kick: 'Step 4 · Medals', title: function () { return 'Four medals, all earned'; }, text: function () { return 'Tap each medal to flip it.'; },
          act: 'Flip a medal', doneTitle: function () { return 'All four, fully earned.'; }, doneText: function () { return 'Honestly, there could have been forty.'; } },
        { k: 'memories', kick: 'Step 5 · Memories', title: function () { return 'The highlight reel'; }, text: function () { return 'Drag to spin. Tap a photo to see it close.'; }, act: null },
        { k: 'recharge', kick: 'Step 6 · Recharge', title: function () { return 'Battery low, hero'; }, text: function () { return 'You run on 12% most days. Time for a cup of chai.'; },
          act: 'Recharge with chai', doneTitle: function () { return '100% charged'; }, doneText: function () { return word('care'); } },
        { k: 'coupons', kick: 'Step 7 · Coupons', title: function () { return 'Three coupons, valid forever'; }, text: function () { return 'Tap a ticket to choose the one you want first.'; },
          act: 'Redeem this one', doneTitle: function () { return 'Coupon redeemed'; }, doneText: function () { return '"' + word('cp' + (S.redeemed + 1)) + '"\n' + (names.from || 'They') + ' will hear about it when you send a hug at the end.'; } },
        { k: 'letter', kick: 'Step 8 · Letter', title: function () { return 'A few words, just for you'; }, text: function () { return 'From ' + (names.from || 'me') + '. Read it slowly.'; },
          act: 'Read the letter', doneTitle: function () { return 'Read it?'; }, doneText: function () { return 'Good. Now look up.'; } },
        { k: 'finale', kick: 'Step 9 · Sky show', title: function () { return 'Look up, ' + him(); }, text: function () { return 'The city has one more thing to say.'; },
          act: 'Start the sky show', doneTitle: function () { return 'Happy Men\'s Day, ' + him(); }, doneText: function () { return word('finale') + (names.from ? '\n— ' + names.from : ''); } }
    ];

    var POSES = [
        { p: [0, 2.3, 6.6], t: [0, 1.2, -0.8] },
        { p: [0, 1.45, 2.5], t: [0, 0.95, 0] },
        { p: [0, 1.75, 4.3], t: [0, 1.7, 1.7] },
        { p: [0, 3.6, 3.9], t: [0, 3.5, 1.3] },
        { p: [0, 1.8, 5.8], t: [0, 1.35, 1.4] },
        { p: [-1.15, 1.65, 3.9], t: [-2.3, 1.25, 1.7] },
        { p: [0, 2.05, 4.3], t: [0, 1.95, 1.7], kmax: 1.6 },
        { p: [0, 2.6, 5.4], t: [0, 1.1, 0] },
        { p: [0, 1.6, 6.5], t: [0, 4.6, -6], kmax: 1.15 }
    ];
    var INTRO = { p: [0, 7.5, 14], t: [0, 1.2, 0] };
    function fitPose(pz) {
        var asp = w.innerWidth / Math.max(1, w.innerHeight), k = asp < 1 ? clamp(0.72 / Math.pow(asp, 0.8), 1, pz.kmax || 1.85) : 1;
        var t = new T.Vector3().fromArray(pz.t), p = new T.Vector3().fromArray(pz.p);
        return { p: t.clone().add(p.sub(t).multiplyScalar(k)), t: t };
    }
    function moveCam(pz, dur) {
        S.cam.from = { p: camera.position.clone(), t: S.look ? S.look.clone() : fitPose(pz).t };
        S.cam.to = pz; S.cam.k = 0; S.cam.dur = dur || 1.4;
    }

    function paintDots() {
        var box = $('mdDots');
        if (!box.children.length) BEATS.forEach(function () { box.appendChild(d.createElement('i')); });
        Array.prototype.forEach.call(box.children, function (el, k) { el.classList.toggle('on', k <= S.i); });
    }
    function flippedCount() { return S.flipped.filter(Boolean).length; }
    function paintCard(swap) {
        var b = BEATS[S.i], el = $('mdCard');
        function go() {
            $('mdKick').textContent = b.kick;
            var title = S.did && b.doneTitle ? b.doneTitle() : b.title();
            var text = S.did && b.doneText ? b.doneText() : b.text();
            if (b.k === 'medals' && !S.did && S.lastMedal >= 0) {
                title = word('m' + (S.lastMedal + 1) + 't');
                text = word('m' + (S.lastMedal + 1) + 'd');
                $('mdKick').textContent = 'Medal ' + (S.lastMedal + 1) + ' of 4';
            }
            if (b.k === 'coupons' && !S.did) {
                $('mdKick').textContent = 'Coupon ' + (S.coupon + 1) + ' of 3';
                title = word('cp' + (S.coupon + 1));
                text = 'Tap another ticket to change, or redeem this one.';
            }
            $('mdTitle').textContent = title;
            $('mdText').textContent = text;
            var btn = $('mdAct'), last = S.i === BEATS.length - 1;
            var label = !S.did && b.act ? b.act : (last ? (S.hugged ? 'Play it again' : 'Send a hug back') : 'Next  →');
            if (b.k === 'medals' && !S.did && flippedCount()) label = 'Flip the next one (' + flippedCount() + '/4)';
            btn.textContent = label;
            btn.classList.toggle('is-next', !!(S.did || !b.act) && !(last && !S.hugged));
            $('mdBack').hidden = S.i === 0;
            el.classList.remove('is-swap');
        }
        if (swap) { el.classList.add('is-swap'); setTimeout(go, 240); } else go();
        paintDots();
        hint(S.i === K.memories ? 'Drag to spin · tap a photo' : (S.i === K.medals && !S.did ? 'Tap a medal to flip it' : (S.i === K.coupons && !S.did ? 'Tap a ticket to choose it' : (S.i === K.card ? 'Drag to turn the card' : ''))));
    }
    var hintTm = 0;
    function hint(s) {
        var h = $('mdHint'); clearTimeout(hintTm);
        h.textContent = s; h.classList.toggle('on', !!s);
        if (s) hintTm = setTimeout(function () { h.classList.remove('on'); }, 4200);
    }

    function showBeat(i, snap) {
        S.i = clamp(i, 0, BEATS.length - 1);
        S.seen = Math.max(S.seen, S.i);
        S.did = !BEATS[S.i].act;
        if (snap) { var f = fitPose(POSES[S.i]); camera.position.copy(f.p); S.look = f.t.clone(); S.cam.to = POSES[S.i]; S.cam.k = 1; }
        else moveCam(POSES[S.i], S.i === K.memories || S.i === K.finale ? 2.2 : 1.6);
        if (S.i === K.memories) { S.ringVel = 0; S.dwell = 0; ringFrames.forEach(function (fr, k) { fr.userData.rise = -k * 0.18; }); }
        if ((S.i === K.medals || S.i === K.card || S.i === K.coupons) && !snap) whoosh(0.06);
        paintCard(!snap);
        post({ type: 'md-step', step: S.i });
    }

    /* Puts everything where it is after beats 0..n-1 have played, for jumps. */
    function settle(n) {
        timers = [];
        S.glow = S.glowT = n > 0 ? 1 : 0.08;
        S.trophy = n > 1 ? 9 : -1; S.engrave = n > 1 ? 1 : 0; plateCanvasDraw();
        S.cardFlip = S.cardFlipT = n > K.card ? 1 : 0; S.cardSpin = 0; S.stats = S.statsT = n > K.card ? 1 : 0; S.statsDrawn = -1;
        S.flipped = [n > K.medals, n > K.medals, n > K.medals, n > K.medals]; S.lastMedal = -1;
        medals.forEach(function (md) { md.userData.flip = n > K.medals ? 1 : 0; });
        S.ring = n === K.memories ? 1.35 : -3.4;
        ringFrames.forEach(function (f) { f.userData.rise = 1; });
        S.charge = S.chargeT = n > K.recharge ? 1 : 0.12; S.recharge = -1; S.chaiLevel = n > K.recharge ? 0.7 : 0; batteryDraw();
        S.redeemed = n > K.coupons ? (S.redeemed >= 0 ? S.redeemed : 0) : -1; S.coupon = S.redeemed >= 0 ? S.redeemed : 0; S.finale = -1; S.hugged = false;
        paintCoupons();
    }
    function jump(n) {
        closeOverlays();
        settle(n);
        showBeat(n, true);
    }

    var actions = {
        lights: function (done) {
            ding(523, 0.12); whoosh(0.1);
            S.glowT = 1;
            later(function () { ding(784, 0.08); }, 300);
            later(function () { confetti(new T.Vector3(0, 0.6, 0), 120); ding(1046, 0.09); }, 900);
            later(done, 1800);
        },
        award: function (done) {
            S.trophy = 0; whoosh(0.08); ding(659, 0.1);
            later(function () { confetti(new T.Vector3(0, 1.3, 0), 200); ding(1046, 0.12); ding(1318, 0.08); applause(3.2, 0.05); S.flashes = 2.6; }, 2000);
            later(done, 3300);
        },
        medals: function () { flipNext(); },
        card: function (done) {
            S.cardFlipT = 1; whoosh(0.08); ding(784, 0.08);
            later(function () { S.statsT = 1; ding(1175, 0.08); }, 900);
            later(function () { var v = new T.Vector3(); heroGroup.getWorldPosition(v); burst(v, 160, 1.5, [[1, 0.85, 0.4], [1, 1, 0.9]], 1.2, 0.3); ding(1568, 0.07); }, 2300);
            later(done, 2800);
        },
        coupons: function (done) {
            S.redeemed = S.coupon; paintCoupons(); ding(523, 0.12); ding(784, 0.08);
            var v = new T.Vector3(); coupons[S.coupon].getWorldPosition(v);
            confetti(v, 160); applause(1.6, 0.035);
            later(done, 1500);
        },
        recharge: function (done) {
            S.recharge = 0; S.chargeT = 1; S.chaiLevel = 0; ding(587, 0.08);
            later(function () { pour(1.7); }, 900);
            later(function () { ding(659, 0.05); }, 3700);
            S.rechDone = done;
        },
        letter: function (done) { openLetter(done); },
        finale: function (done) {
            droneLayout(); S.finale = 0; S.nextBurst = 3.2; whoosh(0.1); ding(523, 0.1);
            later(function () { ding(784, 0.1); }, 2400);
            later(function () { ding(1046, 0.1); }, 7800);
            later(done, 9800);
        }
    };
    function flipMedal(i) {
        if (S.flipped[i]) { S.lastMedal = i; paintCard(false); return; }
        S.flipped[i] = true; S.lastMedal = i;
        ding(880 + i * 110, 0.09);
        var v = new T.Vector3(); medals[i].userData.disc.getWorldPosition(v);
        burst(v, 50, 0.9, [[1, 0.85, 0.4], [1, 1, 0.85]], 0.9, 0.4);
        if (flippedCount() === 4) {
            later(function () { S.did = true; paintCard(true); }, 2600);
        }
        paintCard(false);
    }
    function flipNext() {
        for (var i = 0; i < 4; i++) if (!S.flipped[i]) { flipMedal(i); return; }
    }

    var timers = [];
    function later(fn, ms) { timers.push({ at: S.t + ms / 1000, fn: fn }); }

    function onAct() {
        if (S.busy) return;
        var b = BEATS[S.i];
        if (!S.did && b.act) {
            if (b.k === 'medals') { flipNext(); return; }
            S.busy = true; $('mdAct').disabled = true;
            actions[b.k](function () {
                S.busy = false; S.did = true; $('mdAct').disabled = false;
                paintCard(true);
            });
            return;
        }
        if (S.i === BEATS.length - 1) {
            if (!S.hugged) {
                S.hugged = true;
                if (typeof w.notifyGiftReply === 'function') w.notifyGiftReply('choice', 'Sent you a big hug back' + (S.redeemed >= 0 ? ' and redeemed: ' + word('cp' + (S.redeemed + 1)) : ''));
                burst(new T.Vector3(0, 2.5, 0), 140, 1.6, [[1, 0.5, 0.6], [1, 0.85, 0.9]], 1.4, 0.4);
                ding(1046, 0.1); hint((names.from || 'They') + ' will know you sent a hug back.');
                paintCard(false);
                return;
            }
            replay(); return;
        }
        showBeat(S.i + 1);
    }
    function onBack() { if (!S.busy && S.i > 0) jump(S.i - 1); }
    function replay() { settle(0); S.glow = 0.08; showBeat(0); }

    /* ---------------- overlays ---------------- */

    function openLetter(done) {
        $('mdLetterBody').textContent = word('letter');
        $('mdLetter').hidden = false;
        S.letterDone = done;
        ding(659, 0.06);
    }
    var view = { i: 1 };
    function openView(slot) {
        view.i = slot;
        $('mdViewImg').src = photoUrl(slot);
        $('mdViewCap').textContent = slot === 0 ? him() : word('cap' + slot);
        $('mdViewNum').textContent = slot === 0 ? '' : slot + ' / 6';
        $('mdViewPrev').hidden = $('mdViewNext').hidden = slot === 0;
        $('mdView').hidden = false;
        ding(1318, 0.04);
    }
    function closeOverlays() {
        $('mdView').hidden = true;
        if (!$('mdLetter').hidden) { $('mdLetter').hidden = true; var f = S.letterDone; S.letterDone = null; if (f) f(); }
    }

    /* ---------------- input ---------------- */

    var ptr = null;
    function bindInput() {
        var cv = renderer.domElement;
        cv.addEventListener('pointerdown', function (e) {
            ptr = { x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
            try { cv.setPointerCapture(e.pointerId); } catch (er) {}
        });
        cv.addEventListener('pointermove', function (e) {
            if (!ptr) return;
            var dx = e.clientX - ptr.x;
            ptr.moved += Math.abs(dx) + Math.abs(e.clientY - ptr.y);
            ptr.x = e.clientX; ptr.y = e.clientY;
            if (S.i === K.memories) { S.ringSpin += dx * 0.008; S.ringVel = dx * 0.24; }
            else if (S.i === K.card) { S.cardSpin = (S.cardSpin || 0) + dx * 0.012; }
            else S.yawT = clamp(S.yawT - dx * 0.004, -0.55, 0.55);
        });
        function up(e) {
            if (!ptr) return;
            var tap = ptr.moved < 10 && performance.now() - ptr.t < 600;
            ptr = null;
            if (tap) onTap(e.clientX, e.clientY);
        }
        cv.addEventListener('pointerup', up);
        cv.addEventListener('pointercancel', function () { ptr = null; });
    }
    function onTap(x, y) {
        var v = new T.Vector2(x / w.innerWidth * 2 - 1, -(y / w.innerHeight) * 2 + 1);
        raycaster.setFromCamera(v, camera);
        var b = BEATS[S.i];
        if (S.i === K.coupons) {
            var ch = raycaster.intersectObjects(targets.coupon, false)[0];
            if (ch && S.redeemed < 0) { S.coupon = ch.object.userData.coupon; ding(988 + S.coupon * 120, 0.06); paintCard(false); }
            return;
        }
        if (S.i === K.card) {
            if (raycaster.intersectObjects(targets.card, false).length && !S.did && !S.busy) onAct();
            return;
        }
        if (S.i === K.memories) {
            var hit = raycaster.intersectObjects(targets.ring, false)[0];
            if (hit) openView(hit.object.userData.slot);
            return;
        }
        if (S.i === K.medals) {
            var mh = raycaster.intersectObjects(targets.medal, false)[0];
            if (mh) flipMedal(mh.object.userData.medal);
            return;
        }
        if (S.did || !b.act || S.busy) {
            if (raycaster.intersectObjects(targets.poster, false).length && S.i !== K.finale) openView(0);
            return;
        }
        var pick = { lights: targets.stage.concat(targets.poster, targets.trophy), award: targets.stage.concat(targets.trophy), recharge: targets.cup }[b.k];
        if (!pick) return;
        if (raycaster.intersectObjects(pick, true).length) onAct();
    }
    function bindUi() {
        $('mdAct').addEventListener('click', onAct);
        $('mdBack').addEventListener('click', onBack);
        $('mdMusic').addEventListener('click', toggleMusic);
        $('mdFull').addEventListener('click', function () {
            var el = d.documentElement;
            if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
            var f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) f.call(el);
        });
        if (!(d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen)) $('mdFull').hidden = true;
        $('mdLetterX').addEventListener('click', closeOverlays);
        $('mdViewX').addEventListener('click', closeOverlays);
        $('mdViewPrev').addEventListener('click', function () { openView(view.i > 1 ? view.i - 1 : 6); });
        $('mdViewNext').addEventListener('click', function () { openView(view.i < 6 ? view.i + 1 : 1); });
        w.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeOverlays();
            if ((e.key === 'ArrowRight' || e.key === ' ') && $('mdGate').hidden && $('mdLetter').hidden && $('mdView').hidden) { e.preventDefault(); onAct(); }
            if (e.key === 'ArrowLeft') onBack();
        });
    }

    /* ---------------- the loop ---------------- */

    var tmpV = new T.Vector3(), up = new T.Vector3(0, -1, 0);
    function step(dt) {
        S.t += dt;
        var t = S.t;
        if (timers.length) {
            var due = timers.filter(function (x) { return x.at <= t; });
            timers = timers.filter(function (x) { return x.at > t; });
            due.forEach(function (x) { x.fn(); });
        }

        if (S.cam.to) {
            S.cam.k = Math.min(1, S.cam.k + dt / S.cam.dur);
            var to = fitPose(S.cam.to), e = ease(S.cam.k);
            var fp = S.cam.from ? S.cam.from.p : to.p, ft = S.cam.from ? S.cam.from.t : to.t;
            var pos = fp.clone().lerp(to.p, e), look = ft.clone().lerp(to.t, e);
            S.yaw += (S.yawT - S.yaw) * Math.min(1, dt * 4);
            if (!ptr) S.yawT *= Math.pow(0.35, dt);
            var off = pos.clone().sub(look), yaw = S.yaw + Math.sin(t * 0.21) * 0.04;
            off.applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
            off.y += Math.sin(t * 0.29) * 0.03;
            camera.position.copy(look).add(off);
            camera.lookAt(look);
            S.look = look;
        }

        // the lights
        S.glow += (S.glowT - S.glow) * Math.min(1, dt * 1.8);
        var amb = theme.amb || 0.22, v = amb + (1 - amb) * S.glow;
        if (fx.kind === 'rain') {
            if (S.t > fx.nextBolt && S.glow > 0.5) { fx.bolt = 1; fx.nextBolt = S.t + 7 + Math.random() * 8; later(thunder, 500 + Math.random() * 700); }
            fx.bolt = Math.max(0, fx.bolt - dt * 4);
            var flick = fx.bolt > 0 ? (Math.sin(S.t * 90) > 0 ? 1 : 0.4) * fx.bolt : 0;
            v *= 1 + flick * 1.4;
            var ra = fx.rain.geometry.attributes.position.array;
            for (var q = 0; q < ra.length; q += 3) { ra[q + 1] -= dt * 9; ra[q] -= dt * 0.8; if (ra[q + 1] < 0) { ra[q + 1] += 10; ra[q] = (Math.random() - 0.5) * 18; } }
            fx.rain.geometry.attributes.position.needsUpdate = true;
        }
        if (fx.kind === 'sun' && fx.birds) fx.birds.forEach(function (bd) { var u = bd.userData; u.x += dt * 0.9; if (u.x > 22) u.x = -22; bd.position.set(u.x, u.y + Math.sin(S.t * 0.8 + u.ph) * 0.3, -30); bd.scale.y = 0.45 * (0.6 + 0.4 * Math.abs(Math.sin(S.t * 5 + u.ph))); });
        if (fx.kind === 'neon' && fx.ring) {
            fx.ring.rotation.z = S.t * 0.3; fx.ring2.rotation.z = -S.t * 0.4;
            var on3 = (0.25 + 0.75 * S.glow) * (S.i === K.finale ? 0.25 : 1);
            fx.ring.material.color.setRGB(0.16 * on3, 0.94 * on3, 1 * on3); fx.ring2.material.color.setRGB(1 * on3, 0.24 * on3, 0.8 * on3);
            fx.sign.material.opacity = on3 * (0.85 + 0.15 * Math.sin(S.t * 13) * Math.sin(S.t * 3.1));
        }
        for (var i = 0; i < lit.length; i++) { var lb = lit[i].userData.base || (lit[i].userData.base = lit[i].color.clone()); lit[i].color.setRGB(lb.r * v, lb.g * v, lb.b * v); }
        floorGlow.material.opacity = S.glow * 0.5;
        beams.forEach(function (bm, k) {
            var on = sstep(0.2 + k * 0.12, 0.6 + k * 0.12, S.glow);
            var aimX = Math.sin(t * 0.5 + bm.ph) * 1.4, aimZ = Math.cos(t * 0.37 + bm.ph) * 1.1;
            if (S.i === K.award && S.trophy >= 0 && S.trophy < 4) { aimX = 0; aimZ = 0; }
            tmpV.set(aimX, 0, aimZ).sub(bm.base).normalize();
            bm.cone.quaternion.setFromUnitVectors(up, tmpV);
            bm.cone.material.opacity = on * (S.i === K.finale ? 0.12 : (S.i === K.card || S.i === K.coupons ? 0.4 : 0.75));
            bm.lens.material.opacity = on * 0.9;
        });
        buildings.forEach(function (bm) { if (bm.userData.tip) bm.userData.tip.material.opacity = 0.3 + 0.7 * Math.max(0, Math.sin(t * 2 + bm.userData.tip.userData.ph)); });

        // trophy: rises out of the stage spinning, then settles facing him
        var tr = S.trophy;
        if (tr >= 0 && tr < 9) S.trophy += dt;
        var riseK = tr < 0 ? 0 : sstep(0, 1.6, tr);
        trophy.position.y = lerp(-0.2, 0.7, riseK) + (tr >= 0 ? Math.sin(t * 1.4) * 0.012 : 0);
        trophy.rotation.y = tr < 0 ? 0 : (1 - sstep(0.2, 2.6, tr)) * Math.PI * 4 + Math.sin(t * 0.6) * 0.15 * sstep(2.6, 3.4, tr);
        trophy.visible = tr >= 0;
        trophy.userData.star.rotation.y = t * 1.2;
        trophyGlow.material.opacity = riseK * (0.45 + Math.sin(t * 2) * 0.08) * (0.4 + 0.6 * S.glow);
        if (tr >= 1.6 && S.engrave < 1) { S.engrave = Math.min(1, S.engrave + dt / 1.2); plateCanvasDraw(); }
        if (tr >= 0 && tr < 2.2 && Math.random() < 0.6) { trophy.getWorldPosition(tmpV); spark(tmpV.x + (Math.random() - 0.5) * 0.5, tmpV.y + 0.2, tmpV.z + (Math.random() - 0.5) * 0.5, 0, 0.4 + Math.random() * 0.4, 0, 1, 0.85, 0.4, 0.8, -0.1, 0.98); }

        // medals come down on beat 2 and stay up out of view otherwise
        var mIn = S.i === K.medals ? 1 : 0;
        S.medalsIn += (mIn - S.medalsIn) * Math.min(1, dt * 2.2);
        var narrow = medalRail.userData.narrow;
        medalRail.position.y = lerp(9, narrow ? 4.75 : 4.25, S.medalsIn);
        medalRail.visible = S.medalsIn > 0.01;
        medals.forEach(function (md, k) {
            var u = md.userData, tgt = S.flipped[k] ? 1 : 0;
            u.flip += (tgt - u.flip) * Math.min(1, dt * 5);
            u.disc.rotation.y = ease(u.flip) * Math.PI + Math.sin(t * 1.2 + u.ph) * 0.12;
            md.rotation.z = Math.sin(t * 0.9 + u.ph) * 0.04;
            md.scale.setScalar(narrow ? 0.9 : 1);
        });

        // hero card: spins in on its beat, flips to the front, stats fill
        var cIn = S.i === K.card ? 1 : 0;
        S.card += (cIn - S.card) * Math.min(1, dt * 2.6);
        heroGroup.visible = S.card > 0.01;
        heroGroup.scale.setScalar(Math.max(0.001, ease(S.card)));
        S.cardFlip += ((S.cardFlipT || 0) - S.cardFlip) * Math.min(1, dt * 3.2);
        if (!ptr) S.cardSpin = (S.cardSpin || 0) * Math.pow(0.2, dt);
        heroGroup.rotation.y = (1 - ease(S.cardFlip)) * Math.PI + (1 - S.card) * 2.5 + (S.cardSpin || 0) + Math.sin(t * 0.8) * 0.12;
        heroGroup.position.y = 1.75 + Math.sin(t * 1.3) * 0.04;
        if (S.statsT > S.stats) { S.stats = Math.min(S.statsT, S.stats + dt / 1.6); }
        if (heroGroup.visible && S.statsDrawn !== S.stats) { S.statsDrawn = S.stats; heroFrontDraw(); }

        carpet.userData.posts.visible = S.i !== K.recharge;

        // coupons
        var kIn = S.i === K.coupons ? 1 : 0;
        S.couponIn = (S.couponIn || 0) + (kIn - (S.couponIn || 0)) * Math.min(1, dt * 2.6);
        couponGroup.visible = S.couponIn > 0.01;
        couponGroup.scale.setScalar(Math.max(0.001, ease(S.couponIn)));
        coupons.forEach(function (c, k) {
            var u = c.userData, sel = (S.redeemed >= 0 ? S.redeemed : S.coupon) === k ? 1 : 0;
            u.lift += (sel - u.lift) * Math.min(1, dt * 6);
            if (!u.home) return;
            c.position.set(u.home.x, u.home.y + Math.sin(t * 1.4 + u.ph) * 0.025, u.lift * 0.3);
            c.rotation.set(Math.sin(t * 0.9 + u.ph) * 0.05, Math.sin(t * 0.7 + u.ph) * 0.12, u.tilt);
            c.scale.setScalar(1 + u.lift * 0.08);
            c.children[0].material.opacity = S.redeemed >= 0 && S.redeemed !== k ? 0.45 : 1;
        });

        // camera flashes from the crowd after the award
        if (S.flashes > 0) {
            S.flashes -= dt;
            flashes.forEach(function (f) {
                if (f.userData.at < 0 && Math.random() < dt * 2.2) f.userData.at = 0.12;
                if (f.userData.at >= 0) { f.userData.at -= dt; f.material.opacity = Math.max(0, f.userData.at / 0.12); if (f.userData.at < 0) f.material.opacity = 0; }
            });
        } else flashes.forEach(function (f) { f.material.opacity = 0; f.userData.at = -1; });

        // shooting stars once the lights are on
        if (S.glow > 0.5) {
            if (!S.star && S.t > (S.nextStar || 4)) {
                S.star = { p: new T.Vector3((Math.random() - 0.3) * 24, 16 + Math.random() * 6, -26 - Math.random() * 6), v: new T.Vector3(-14 - Math.random() * 6, -6, 0), life: 0.9 };
            }
            if (S.star) {
                S.star.life -= dt; S.star.p.addScaledVector(S.star.v, dt);
                for (var ss = 0; ss < 4; ss++) spark(S.star.p.x, S.star.p.y, S.star.p.z, 0, 0, 0, 0.9, 0.95, 1, 0.45, 0, 1);
                if (S.star.life <= 0) { S.star = null; S.nextStar = S.t + 5 + Math.random() * 7; }
            }
        }

        // memory billboards
        var ringT = S.i === K.memories ? 1.35 : -3.4;
        S.ring += (ringT - S.ring) * Math.min(1, dt * 1.4);
        ring.position.y = S.ring;
        ring.visible = S.ring > -3.2;
        if (S.i !== K.memories) S.ringSpin += 0.06 * dt;
        else if (!ptr) {
            if (Math.abs(S.ringVel) > 0.25) { S.ringSpin += S.ringVel * dt; S.ringVel *= Math.pow(0.15, dt); S.dwell = 0; }
            else {
                var seg = Math.PI / 3, near = Math.round(S.ringSpin / seg) * seg;
                S.ringVel = 0; S.ringSpin += (near - S.ringSpin) * Math.min(1, dt * 3);
                S.dwell = (S.dwell || 0) + dt;
                if (S.dwell > 3) { S.dwell = 0; S.ringVel = -1.6; }
            }
        }
        ring.rotation.y = S.ringSpin;
        ringFrames.forEach(function (f) {
            if (f.userData.rise < 1) f.userData.rise = Math.min(1, f.userData.rise + dt * 0.8);
            var rr = sstep(0, 1, f.userData.rise);
            f.position.y = (1 - rr) * -2.2 + Math.sin(t * 0.9 + f.userData.ph) * 0.04;
            f.children[0].rotation.y = Math.sin(t * 0.7 + f.userData.ph) * 0.1;
        });

        // recharge set: grows in on beat 4, stays after
        var rIn = S.i === K.recharge ? 1 : 0;
        S.cup += (rIn - S.cup) * Math.min(1, dt * 3);
        rech.scale.setScalar(Math.max(0.001, ease(S.cup)));
        rech.visible = S.cup > 0.01;
        /* Chai: the kettle comes in, tilts and pours, the glass fills and steams,
           then it lifts for a sip while the battery climbs in two steps. */
        if (S.recharge >= 0) {
            var R = S.recharge += dt;
            var kIn = sstep(0, 0.6, R) * (1 - sstep(2.9, 3.4, R));
            kettle.visible = kIn > 0.01;
            kettle.position.set(0.32 + (1 - kIn) * 0.5, 1.28 + (1 - kIn) * 0.25, 0);
            kettle.rotation.z = sstep(0.6, 1.0, R) * 0.9 * (1 - sstep(2.6, 3.0, R));
            var pouring = R > 0.95 && R < 2.65;
            S.chaiLevel = Math.max(S.chaiLevel || 0, sstep(1.0, 2.6, R));
            if (R > 3.7) S.chaiLevel = 1 - 0.3 * sstep(3.9, 4.6, R);
            if (pouring) {
                var tip = kettle.localToWorld(kettle.userData.tip.clone()); rech.worldToLocal(tip);
                var surf = 0.745 + (0.01 + 0.17 * S.chaiLevel) * 1.45;
                pourStream.visible = true; pourStream.position.copy(tip);
                pourStream.scale.set(1, Math.max(0.01, tip.y - surf), 1);
                pourStream.rotation.z = Math.sin(t * 40) * 0.02;
                if (Math.random() < 0.6) { var wp = rech.localToWorld(new T.Vector3(tip.x, surf, tip.z)); spark(wp.x, wp.y, wp.z, (Math.random() - 0.5) * 0.4, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.4, 0.85, 0.6, 0.35, 0.35, 2.5, 0.98); }
            } else pourStream.visible = false;
            // the sip: glass rises towards him and tips
            var sip = sstep(3.5, 3.9, R) * (1 - sstep(4.7, 5.2, R));
            cup.position.set(0, 0.745 + sip * 0.42, sip * 0.32);
            cup.rotation.x = sip * 0.55;
            S.charge = Math.min(S.chargeT, 0.12 + 0.48 * sstep(1.0, 2.6, R) + 0.4 * sstep(3.8, 4.9, R));
            if (R > 1.0 && R < 4.9 && Math.random() < 0.5) { batt.mesh.getWorldPosition(tmpV); spark(tmpV.x + (Math.random() - 0.5) * 0.7, tmpV.y - 0.25, tmpV.z, 0, 0.6 + Math.random() * 0.4, 0, 0.6, 1, 0.6, 0.7, -0.2, 0.98); }
            if (R >= 5.3) {
                S.recharge = -1; S.charge = 1; batt.mesh.getWorldPosition(tmpV);
                burst(tmpV, 120, 1.4, [[0.6, 1, 0.6], [1, 1, 0.85], [1, 0.85, 0.4]], 1.2, 0.5); ding(1046, 0.1); ding(1568, 0.06);
                var dn = S.rechDone; S.rechDone = null; later(function () { if (dn) dn(); }, 500);
            }
            batteryDraw();
        } else if (kettle) { kettle.visible = false; pourStream.visible = false; cup.position.set(0, 0.745, 0); cup.rotation.x = 0; }
        if (cup) {
            var lv = S.chaiLevel || 0, ch = cup.userData.chai;
            ch.scale.y = Math.max(0.02, lv); ch.visible = lv > 0.02;
            cup.userData.foam.position.y = 0.01 + 0.17 * lv + 0.001; cup.userData.foam.visible = lv > 0.05;
            var rr2 = 0.083 + 0.017 * lv; cup.userData.foam.scale.setScalar(rr2 / 0.098);
        }
        if (batt.mesh) batt.mesh.position.y = 1.8 + Math.sin(t * 1.5) * 0.03;
        steam.forEach(function (sp) {
            var k = (t * 0.32 + sp.userData.ph) % 1, lvl = S.chaiLevel || 0;
            sp.position.set(Math.sin(t * 1.3 + sp.userData.ph * 6) * 0.035, 0.2 + k * 0.32, 0);
            sp.scale.setScalar(0.07 + k * 0.16);
            sp.material.opacity = Math.sin(k * Math.PI) * 0.75 * sstep(0.3, 0.8, lvl);
        });

        // finale
        if (S.finale >= 0) {
            S.finale += dt;
            if (S.finale > S.nextBurst && S.finale < 18) {
                S.nextBurst = S.finale + 0.6 + Math.random() * 0.7;
                var hues = [[[1, 0.8, 0.35], [1, 0.95, 0.65]], [[0.5, 0.85, 1], [0.85, 0.95, 1]], [[1, 0.45, 0.4], [1, 0.8, 0.7]], [[0.6, 1, 0.7], [0.9, 1, 0.85]]];
                var side = Math.random() < 0.5 ? -1 : 1;
                burst(new T.Vector3(side * (4 + Math.random() * 4), 3 + Math.random() * 3, -9 - Math.random() * 3), 110, 2.2, hues[Math.floor(Math.random() * hues.length)], 1.6, 0.9);
            }
        }
        stepDrones(dt);

        if (bulbs) {
            var bc = new T.Color(), on2 = 0.2 + 0.8 * S.glow;
            for (var bi = 0; bi < bulbs.n; bi++) {
                var chase = (Math.floor(t * 6) + bi) % 3 === 0 ? 1 : 0.45;
                var tw = on2 * chase;
                bc.setRGB(1 * tw, 0.86 * tw, 0.55 * tw); bulbs.inst.setColorAt(bi, bc);
            }
            bulbs.inst.instanceColor.needsUpdate = true;
        }

        stepSparks(dt);
    }

    var last = 0;
    function loop(now) {
        var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
        last = now;
        if (!S.held) step(dt);
        renderer.render(scene, camera);
        requestAnimationFrame(loop);
    }

    function setPixels() {
        var dpr = Math.min(w.devicePixelRatio || 1, (navigator.hardwareConcurrency || 4) <= 4 ? 1.5 : 2);
        renderer.setPixelRatio(dpr);
    }
    function onResize() {
        renderer.setSize(w.innerWidth, w.innerHeight, false);
        camera.aspect = w.innerWidth / Math.max(1, w.innerHeight);
        camera.fov = camera.aspect < 1 ? 54 : 44;
        camera.updateProjectionMatrix();
        layoutMedals(); layoutCoupons();
        if (drones && S.finale < 0) droneLayout();
    }

    /* ---------------- config, boot, builder ---------------- */

    function applyTheme() {
        theme = THEMES[P.theme] || THEMES.midnight;
        var r = d.documentElement.style;
        r.setProperty('--md-bg', theme.bg); r.setProperty('--md-accent', theme.accent);
        r.setProperty('--md-deep', theme.deep); r.setProperty('--md-glass', theme.glass);
        var mt = d.querySelector('meta[name="theme-color"]'); if (mt) mt.content = theme.bg;
    }
    function readConfig(src) {
        names = { to: String(src.to || ''), from: String(src.from || '') };
        P = src.md_payload && typeof src.md_payload === 'object' ? src.md_payload : {};
        if (typeof P === 'string') { try { P = JSON.parse(P); } catch (e) { P = {}; } }
        W = src.md_words && typeof src.md_words === 'object' ? src.md_words : (W || {});
        photos = Array.isArray(src.photos) ? src.photos.map(function (p) { return typeof p === 'string' ? p : (p && p.url) || ''; }) : [];
    }
    function post(msg) { if (w.parent !== w) { try { w.parent.postMessage(msg, location.origin); } catch (e) {} } }

    function fallback() {
        $('mdLoad').hidden = true;
        var box = $('mdFlat'); box.hidden = false; box.innerHTML = '';
        $('mdCard').hidden = true;
        function add(tag, txt) { var el = d.createElement(tag); el.textContent = txt; box.appendChild(el); return el; }
        add('h1', 'Happy Men\'s Day, ' + him());
        add('p', word('greet'));
        var im = d.createElement('img'); im.src = photoUrl(0); im.alt = ''; box.appendChild(im);
        add('h1', word('award'));
        add('p', word('awardLine'));
        add('h1', word('cardTitle'));
        for (var st = 1; st <= 4; st++) add('p', (W['st' + st] || '') + ': ' + statVal(st));
        for (var m = 1; m <= 4; m++) add('p', word('m' + m + 't') + ': ' + word('m' + m + 'd'));
        for (var i = 1; i <= 6; i++) { var mi = d.createElement('img'); mi.src = photoUrl(i); mi.alt = ''; mi.loading = 'lazy'; box.appendChild(mi); add('p', word('cap' + i)); }
        add('p', word('care'));
        for (var cpn = 1; cpn <= 3; cpn++) add('p', 'Coupon: ' + word('cp' + cpn));
        add('p', word('letter'));
        add('p', word('finale'));
    }

    function gate() {
        $('mdLoad').hidden = true;
        $('mdGateName').textContent = him();
        $('mdGateTo').textContent = 'Presenting';
        $('mdGateFrom').textContent = names.from ? 'with love, ' + names.from : '';
        $('mdGate').hidden = false;
        $('mdCard').hidden = true;
        $('mdOpen').addEventListener('click', function () {
            $('mdGate').classList.add('is-gone');
            setTimeout(function () { $('mdGate').hidden = true; }, 600);
            ac(); playMusic(); ding(784, 0.08);
            begin();
        });
    }
    function begin() {
        $('mdCard').hidden = false;
        S.started = true;
        showBeat(0);
        S.cam.dur = 3.4;
    }

    function listenLive() {
        var tm = 0, pending = null;
        w.addEventListener('message', function (e) {
            if (e.origin !== location.origin || !e.data) return;
            if (e.data.type !== 'md-live') return;
            pending = e.data;
            clearTimeout(tm);
            tm = setTimeout(function () {
                var m = pending, pl = m.payload || {};
                var oldTheme = P.theme, oldTrack = P.track;
                if (pl.song_url !== undefined) cfg.song_url = pl.song_url;
                readConfig(pl);
                if (P.theme !== oldTheme) { applyTheme(); build(); settle(S.i); }
                else paintAll();
                if ((P.track !== oldTrack || pl.song_url !== undefined) && audio && !audio.paused) playMusic();
                if (typeof m.step === 'number') { $('mdGate').hidden = true; $('mdCard').hidden = false; jump(m.step); }
                else paintCard(false);
            }, 120);
        });
        var first = function () { d.removeEventListener('pointerdown', first, true); ac(); if (!audio || audio.paused) playMusic(); };
        d.addEventListener('pointerdown', first, true);
        post({ type: 'md-ready', variety: 'mens-day' });
    }

    function fonts() {
        if (!d.fonts || !d.fonts.load) return Promise.resolve();
        var wait = Promise.all([d.fonts.load('600 40px Caveat'), d.fonts.load('700 40px Oswald'), d.fonts.load('600 26px "DM Sans"')]);
        return Promise.race([wait, new Promise(function (r) { setTimeout(r, 2500); })]).catch(function () {});
    }

    function setup() {
        if (!T) return false;
        try {
            renderer = new T.WebGLRenderer({ canvas: $('mdStage'), antialias: true, alpha: false, powerPreference: 'high-performance' });
        } catch (e) { return false; }
        if (!renderer.getContext()) return false;
        renderer.outputColorSpace = T.LinearSRGBColorSpace;
        renderer.toneMapping = T.NoToneMapping;
        renderer.setClearColor(0x000000, 1);
        scene = new T.Scene();
        camera = new T.PerspectiveCamera(45, 1, 0.05, 120);
        raycaster = new T.Raycaster();
        setPixels(); onResize();
        w.addEventListener('resize', onResize);
        return true;
    }

    function start() {
        readConfig(cfg);
        var th = /theme=([a-z]+)/.exec(location.hash || '');
        if (th && THEMES[th[1]] && (w.__GIFT_DEMO__ || LIVE)) P.theme = th[1];
        applyTheme();
        if (!setup()) { fallback(); return; }
        bindInput(); bindUi();
        fonts().then(function () {
            try { build(); } catch (e) { if (w.console) console.error(e); fallback(); return; }
            var hs = /step=(\d+)/.exec(location.hash || '');
            var first = hs ? clamp(parseInt(hs[1], 10), 0, BEATS.length - 1) : -1;
            if (first >= 0) {
                $('mdLoad').hidden = true; $('mdCard').hidden = false; S.started = true;
                jump(first);
            } else {
                settle(0); S.glow = 0.08;
                var f = fitPose(INTRO); camera.position.copy(f.p); S.look = f.t; S.cam.to = INTRO; S.cam.k = 1;
                if (LIVE) { $('mdLoad').hidden = true; $('mdCard').hidden = false; S.started = true; jump(0); }
                else gate();
            }
            if (LIVE) listenLive();
            last = performance.now();
            requestAnimationFrame(loop);
        });
    }

    // the editor's "open a step → the preview turns to it" (config/gift-goto.php)
    w.__mdStep = function (n) { $('mdGate').hidden = true; $('mdCard').hidden = false; jump(parseInt(n, 10) || 0); };
    w.MD = {
        state: S, act: onAct, jump: jump, step: step, beats: BEATS, letter: openLetter, close: closeOverlays,
        song: function () { return songUrl(); },
        advance: function (dt) { step(dt); renderer.render(scene, camera); },
        enter: function () { $('mdGate').hidden = true; begin(); },
        theme: function (k) { if (THEMES[k]) { P.theme = k; applyTheme(); build(); settle(S.i); } }
    };

    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
