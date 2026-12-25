/*
 * Bhai Dooj in 3D — "Roshni ka Tilak" (Bhai Dooj look `3d`, models/BhaiDooj3D.php).
 *
 * One night-time world: a rangoli on the floor, a ring of diyas, a chowki with
 * a brass thali and the brother's photo in a gold frame behind it. He plays the
 * rasam beat by beat: light the diya, aarti, tilak, mithai, the memories rise
 * as hanging frames, the shagun envelope opens, the letter, then lanterns and
 * fireworks.
 *
 * Config comes from window.__GIFT_CFG__ (DigitalGift::forExperience): to (brother),
 * from (sister), photos[0..6] (0 = his frame, 1..6 = memories; '' = the painted
 * demo picture), bd3_payload {theme, greeting, blessing, promise, letter,
 * captions[6], track}, song_url. The builder repaints it with {type:'bd3-live'}.
 *
 * Colour is linear pass-through (canvas textures, LinearSRGB output, Color only
 * through setRGB) like the 3D album: what the canvas draws is what shows.
 */
(function (w, d) {
    'use strict';
    var T = w.THREE;
    var cfg = w.__GIFT_CFG__ || {};
    var A = w.__BD3_ASSETS__ || { demo: [], songs: {} };
    var LIVE = !!w.__GIFT_PREVIEW__ && w.parent !== w;
    function $(id) { return d.getElementById(id); }

    var THEMES = {
        diya:     { bg: '#14080B', sky: ['#05030A', '#1E0A14', '#4A1622'], floor: '#1A0D0A', accent: '#F2B84B', deep: '#7A1F2B', glass: 'rgba(28,10,12,.62)', cloth: '#9E1B2A', flame: [255, 196, 92] },
        rose:     { bg: '#170A16', sky: ['#07040D', '#2A0F2A', '#6A2346'], floor: '#1C0E16', accent: '#FFA9C0', deep: '#8E2A52', glass: 'rgba(34,12,28,.6)', cloth: '#B4245E', flame: [255, 186, 140] },
        peacock:  { bg: '#061216', sky: ['#02060B', '#082430', '#0F4B53'], floor: '#0A1416', accent: '#5FE0C9', deep: '#0E5E66', glass: 'rgba(6,24,28,.6)', cloth: '#0F6B6E', flame: [255, 206, 120] },
        marigold: { bg: '#170C04', sky: ['#080402', '#2E1306', '#7A3410'], floor: '#1C1008', accent: '#FFC23D', deep: '#A0420E', glass: 'rgba(36,16,6,.6)', cloth: '#C4561A', flame: [255, 200, 90] }
    };

    var names = { to: '', from: '' }, P = {}, photos = [], theme = THEMES.diya;
    var renderer, scene, camera, raycaster, root;
    var S = {
        i: 0, did: false, busy: false, seen: 0, started: false,
        glow: 0, glowT: 0, tilak: 0, ate: 0, ring: -3.4, ringSpin: 0, ringVel: 0.12,
        yaw: 0, yawT: 0, pitch: 0, t: 0, shT: -1, aarti: -1, laddoo: -1, finale: -1, nextBurst: 0,
        cam: { from: null, to: null, k: 1, dur: 1 }
    };

    /* ---------------- small helpers ---------------- */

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
    function fill(s) {
        return String(s || '').replace(/\{\{\s*NAME\s*\}\}/gi, names.to || 'Bhai').replace(/\{\{\s*SENDER_NAME\s*\}\}/gi, names.from || 'your sister');
    }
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
            para.split(/\s+/).forEach(function (word) {
                var test = line ? line + ' ' + word : word;
                if (x.measureText(test).width > maxW && line) { out.push(line); line = word; } else line = test;
            });
            out.push(line);
        });
        return out;
    }

    /* Matcaps give round things their shading without any lights. */
    function matcap(base, hi, lo) {
        var c = canvas(256, 256), x = c.getContext('2d');
        x.fillStyle = lo; x.fillRect(0, 0, 256, 256);
        var g = x.createRadialGradient(100, 86, 6, 128, 128, 128);
        g.addColorStop(0, hi); g.addColorStop(0.32, base); g.addColorStop(0.86, lo); g.addColorStop(1, lo);
        x.fillStyle = g; x.beginPath(); x.arc(128, 128, 128, 0, Math.PI * 2); x.fill();
        var r = x.createRadialGradient(170, 196, 4, 170, 196, 70);
        r.addColorStop(0, 'rgba(255,220,160,.35)'); r.addColorStop(1, 'rgba(255,220,160,0)');
        x.fillStyle = r; x.fillRect(0, 0, 256, 256);
        return tex(c);
    }
    var MC = {};
    function mcMat(kind) {
        var m = new T.MeshMatcapMaterial({ matcap: MC[kind] });
        lit.push(m);
        return m;
    }
    function glowTex(r, g, b) {
        var c = canvas(128, 128), x = c.getContext('2d');
        var gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)');
        gr.addColorStop(0.25, 'rgba(' + r + ',' + g + ',' + b + ',.45)');
        gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
        x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
        return tex(c);
    }
    function flameTex() {
        var c = canvas(128, 256), x = c.getContext('2d');
        function drop(cx, cy, rw, rh, stops) {
            x.save(); x.translate(cx, cy); x.scale(rw / 100, rh / 100);
            var g = x.createRadialGradient(0, 40, 4, 0, 20, 100);
            stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
            x.fillStyle = g;
            x.beginPath(); x.moveTo(0, -100); x.bezierCurveTo(30, -40, 60, 10, 50, 50); x.bezierCurveTo(40, 95, -40, 95, -50, 50); x.bezierCurveTo(-60, 10, -30, -40, 0, -100); x.fill();
            x.restore();
        }
        drop(64, 140, 56, 108, [[0, 'rgba(255,190,80,.9)'], [0.6, 'rgba(255,120,30,.55)'], [1, 'rgba(255,80,10,0)']]);
        drop(64, 160, 30, 64, [[0, 'rgba(255,255,235,1)'], [0.5, 'rgba(255,230,150,.95)'], [1, 'rgba(255,200,90,0)']]);
        return tex(c);
    }
    function dotTex() {
        var c = canvas(64, 64), x = c.getContext('2d');
        var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        return tex(c);
    }
    function petalTex() {
        var c = canvas(64, 64), x = c.getContext('2d');
        x.fillStyle = '#fff';
        x.beginPath(); x.ellipse(32, 32, 26, 14, 0.6, 0, Math.PI * 2); x.fill();
        return tex(c);
    }

    /* ---------------- audio ---------------- */

    var audio = null, actx = null, musicOn = true;
    function ac() {
        if (!actx) { try { actx = new (w.AudioContext || w.webkitAudioContext)(); } catch (e) { actx = null; } }
        return actx;
    }
    function bell(pitch, vol) {
        var a = ac(); if (!a) return;
        if (a.state === 'suspended' && a.resume) a.resume();
        var now = a.currentTime, out = a.createGain();
        out.gain.value = vol || 0.12; out.connect(a.destination);
        [1, 2.76, 5.4].forEach(function (m, k) {
            var o = a.createOscillator(), g = a.createGain();
            o.type = 'sine'; o.frequency.value = (pitch || 1046) * m;
            g.gain.setValueAtTime(k ? 0.35 / k : 1, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + (k ? 0.9 : 2.4));
            o.connect(g); g.connect(out); o.start(now); o.stop(now + 2.5);
        });
    }
    function songUrl() { return cfg.song_url || (A.songs || {})[P.track] || (A.songs || {}).bansuri || ''; }
    function playMusic() {
        var url = songUrl();
        if (!url || !musicOn) return;
        if (!audio) { audio = new Audio(); audio.loop = true; audio.preload = 'auto'; audio.volume = 0.55; }
        if (audio.dataset.src !== url) { audio.dataset.src = url; audio.src = url; }
        var p = audio.play(); if (p && p.catch) p.catch(function () {});
        $('b3Music').classList.remove('is-off');
    }
    function toggleMusic() {
        musicOn = !musicOn;
        if (musicOn) playMusic(); else if (audio) audio.pause();
        $('b3Music').classList.toggle('is-off', !musicOn);
    }

    /* ---------------- the world ---------------- */

    var lit = [];            // materials that brighten when the diya is lit
    var frameTex, bulbs = null, floorDiyas = [], thali, mainFlame, mainGlow, frame, photoTex, photoCanvas, plaqueCanvas, plaqueTex, plaque, halo;
    var laddoos = [], envelope, flap, card, cardCanvas, cardTex, ring, ringFrames = [], petals, sparks, lanterns = [], rangoli, floorGlow, sky;
    var targets = { diya: [], thali: [], frame: [], laddoo: [], ring: [], envelope: [] };

    function skyCanvas() {
        var c = canvas(64, 1024), x = c.getContext('2d');
        var g = x.createLinearGradient(0, 0, 0, 1024);
        g.addColorStop(0, theme.sky[0]); g.addColorStop(0.42, theme.sky[1]); g.addColorStop(0.62, theme.sky[2]); g.addColorStop(1, theme.sky[2]);
        x.fillStyle = g; x.fillRect(0, 0, 64, 1024);
        return c;
    }
    function starsPoints() {
        var n = 420, pos = new Float32Array(n * 3), colr = new Float32Array(n * 3);
        for (var i = 0; i < n; i++) {
            var th = Math.random() * Math.PI * 2, ph = Math.random() * 1.15, r = 34;
            pos[i * 3] = Math.cos(th) * Math.sin(ph) * r; pos[i * 3 + 1] = Math.cos(ph) * r + 1; pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
            var b = 0.35 + Math.random() * 0.65; colr[i * 3] = b; colr[i * 3 + 1] = b * 0.92; colr[i * 3 + 2] = b * 0.8;
        }
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(pos, 3));
        g.setAttribute('color', new T.BufferAttribute(colr, 3));
        return new T.Points(g, new T.PointsMaterial({ size: 0.22, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    }

    function floorCanvas() {
        var c = canvas(1024, 1024), x = c.getContext('2d');
        x.fillStyle = theme.floor; x.fillRect(0, 0, 1024, 1024);
        for (var i = 0; i < 2600; i++) {
            x.fillStyle = 'rgba(255,230,200,' + (Math.random() * 0.03) + ')';
            x.fillRect(Math.random() * 1024, Math.random() * 1024, 2 + Math.random() * 3, 2 + Math.random() * 3);
        }
        var g = x.createRadialGradient(512, 512, 0, 512, 512, 512);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,.25)'); g.addColorStop(1, theme.sky[0]);
        x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
        return c;
    }
    function rangoliCanvas(img) {
        var c = canvas(768, 768), x = c.getContext('2d');
        x.save(); x.beginPath(); x.arc(384, 384, 372, 0, Math.PI * 2); x.clip();
        if (img) x.drawImage(img, img.width * 0.015, img.height * 0.015, img.width * 0.97, img.height * 0.97, 0, 0, 768, 768);
        else { x.fillStyle = theme.deep; x.fillRect(0, 0, 768, 768); }
        x.restore();
        // a ring of painted dots, the way rangolis are finished
        for (var k = 0; k < 72; k++) {
            var a = k / 72 * Math.PI * 2;
            x.fillStyle = k % 2 ? '#F7E7C4' : theme.accent;
            x.beginPath(); x.arc(384 + Math.cos(a) * 376, 384 + Math.sin(a) * 376, 5, 0, 7); x.fill();
        }
        return c;
    }
    function woodCanvas(base, dark) {
        var c = canvas(512, 256), x = c.getContext('2d');
        x.fillStyle = base; x.fillRect(0, 0, 512, 256);
        for (var i = 0; i < 40; i++) {
            x.strokeStyle = 'rgba(0,0,0,' + (0.05 + Math.random() * 0.12) + ')'; x.lineWidth = 1 + Math.random() * 2;
            var y = Math.random() * 256, ph = Math.random() * 6;
            x.beginPath(); for (var xx = 0; xx <= 512; xx += 16) x[xx ? 'lineTo' : 'moveTo'](xx, y + Math.sin(xx * 0.02 + ph) * 3); x.stroke();
        }
        x.fillStyle = dark; x.fillRect(0, 0, 512, 6); x.fillRect(0, 250, 512, 6);
        return c;
    }
    function clothCanvas() {
        var c = canvas(512, 512), x = c.getContext('2d');
        x.fillStyle = theme.cloth; x.fillRect(0, 0, 512, 512);
        var g = x.createRadialGradient(256, 256, 40, 256, 256, 360);
        g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
        x.fillStyle = g; x.fillRect(0, 0, 512, 512);
        x.strokeStyle = '#E8B85A'; x.lineWidth = 10; x.strokeRect(20, 20, 472, 472);
        x.lineWidth = 3; x.strokeRect(40, 40, 432, 432);
        x.fillStyle = '#E8B85A';
        for (var i = 0; i < 18; i++) {
            [[56 + i * 23.5, 56], [56 + i * 23.5, 456], [56, 56 + i * 23.5], [456, 56 + i * 23.5]].forEach(function (p) {
                x.beginPath(); x.arc(p[0], p[1], 3.2, 0, 7); x.fill();
            });
        }
        return c;
    }
    function thaliCanvas() {
        var c = canvas(768, 768), x = c.getContext('2d');
        var g = x.createRadialGradient(330, 300, 20, 384, 384, 384);
        g.addColorStop(0, '#FFF0B8'); g.addColorStop(0.35, '#E6B450'); g.addColorStop(0.8, '#A8742A'); g.addColorStop(1, '#6E4614');
        x.fillStyle = g; x.beginPath(); x.arc(384, 384, 384, 0, 7); x.fill();
        x.strokeStyle = 'rgba(90,50,10,.45)';
        [360, 330, 250, 120].forEach(function (r, k) { x.lineWidth = k ? 3 : 6; x.beginPath(); x.arc(384, 384, r, 0, 7); x.stroke(); });
        // engraved petals between the rings
        for (var i = 0; i < 24; i++) {
            x.save(); x.translate(384, 384); x.rotate(i / 24 * Math.PI * 2);
            x.strokeStyle = 'rgba(110,60,12,.35)'; x.lineWidth = 2.5;
            x.beginPath(); x.ellipse(0, -290, 14, 34, 0, 0, 7); x.stroke();
            x.restore();
        }
        // marigold petals and a few rose ones scattered on the plate
        for (var p = 0; p < 90; p++) {
            var a = Math.random() * Math.PI * 2, r = 140 + Math.random() * 180;
            x.save(); x.translate(384 + Math.cos(a) * r, 384 + Math.sin(a) * r); x.rotate(Math.random() * 6);
            x.fillStyle = p % 7 === 0 ? '#C2183A' : (p % 2 ? '#FFB12B' : '#FF8A1C');
            x.beginPath(); x.ellipse(0, 0, 9, 5, 0, 0, 7); x.fill();
            x.restore();
        }
        var sh = x.createRadialGradient(384, 384, 300, 384, 384, 384);
        sh.addColorStop(0, 'rgba(255,240,200,0)'); sh.addColorStop(1, 'rgba(255,240,200,.25)');
        x.fillStyle = sh; x.beginPath(); x.arc(384, 384, 384, 0, 7); x.fill();
        return c;
    }
    /* A cheerful photo card, not a garlanded gold frame: a framed photo with a
       haar reads as a memorial photo in India (owner, 2026-11-09). */
    function frameCanvas() {
        var c = canvas(512, 640), x = c.getContext('2d');
        x.fillStyle = '#FFF6E6'; x.fillRect(0, 0, 512, 640);
        x.clearRect(46, 46, 420, 500);
        var cols = ['#FF7A9C', '#FFC23D', '#5FD3C4', '#C084FC', '#FF9F43'];
        for (var i = 0; i < 70; i++) {
            var px = Math.random() * 512, py = Math.random() * 640;
            if (px > 40 && px < 472 && py > 40 && py < 552) continue;
            x.fillStyle = cols[i % cols.length];
            x.save(); x.translate(px, py); x.rotate(Math.random() * 6);
            if (i % 3) { x.beginPath(); x.arc(0, 0, 4 + Math.random() * 3, 0, 7); x.fill(); } else x.fillRect(-7, -2.5, 14, 5);
            x.restore();
        }
        x.fillStyle = theme.deep; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = '600 50px Caveat, cursive';
        x.fillText((names.to ? 'Mera ' + names.to : 'Mera Bhai') + ' \u2665', 256, 596);
        return c;
    }
    function drawPhoto() {
        var x = photoCanvas.getContext('2d');
        x.fillStyle = theme.deep; x.fillRect(0, 0, 640, 760);
        var url = photoUrl(0);
        needImg(url, function (img) {
            if (photoUrl(0) !== url) return;
            cover(x, img, 0, 0, 640, 760);
            var v = x.createRadialGradient(320, 360, 200, 320, 380, 520);
            v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)');
            x.fillStyle = v; x.fillRect(0, 0, 640, 760);
            photoTex.needsUpdate = true;
        });
        photoTex.needsUpdate = true;
    }
    function drawPlaque() {
        var x = plaqueCanvas.getContext('2d'), k = S.tilak;
        x.clearRect(0, 0, 256, 256);
        var g = x.createRadialGradient(110, 100, 10, 128, 128, 128);
        g.addColorStop(0, '#FFF8E6'); g.addColorStop(0.75, '#F3DDAF'); g.addColorStop(1, '#C8913A');
        x.fillStyle = g; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill();
        x.strokeStyle = '#B47A22'; x.lineWidth = 8; x.beginPath(); x.arc(128, 128, 118, 0, 7); x.stroke();
        x.strokeStyle = 'rgba(180,122,34,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 100, 0, 7); x.stroke();
        if (k <= 0) {
            x.setLineDash([6, 7]); x.strokeStyle = 'rgba(179,0,27,.45)'; x.lineWidth = 3;
            x.beginPath(); x.moveTo(116, 200); x.quadraticCurveTo(110, 125, 128, 50); x.quadraticCurveTo(146, 125, 140, 200); x.closePath(); x.stroke();
            x.setLineDash([]);
        } else {
            // the roli stroke goes on bottom to top, then the rice grains settle
            var len = 150 * sstep(0, 0.7, k), top = 200 - len;
            var rg = x.createLinearGradient(0, 200, 0, 50);
            rg.addColorStop(0, '#B3001B'); rg.addColorStop(1, '#E3203A');
            x.fillStyle = rg;
            x.beginPath(); x.moveTo(116, 200); x.quadraticCurveTo(110, (200 + top) / 2, 128, top); x.quadraticCurveTo(146, (200 + top) / 2, 140, 200); x.closePath(); x.fill();
            if (k > 0.55) {
                var n = Math.floor(9 * sstep(0.55, 1, k));
                x.fillStyle = '#FFF6DC'; x.strokeStyle = 'rgba(120,80,30,.6)'; x.lineWidth = 1.5;
                for (var i = 0; i < n; i++) {
                    var px = 118 + (i * 37 % 22), py = 80 + i * 13 + (i % 2) * 4;
                    x.save(); x.translate(px, py); x.rotate(0.5 + i);
                    x.beginPath(); x.ellipse(0, 0, 6, 3, 0, 0, 7); x.fill(); x.stroke();
                    x.restore();
                }
            }
        }
        plaqueTex.needsUpdate = true;
    }
    function polaroidCanvas(i) {
        var c = canvas(512, 620), x = c.getContext('2d');
        function paint(img) {
            x.fillStyle = '#FBF6EC'; x.fillRect(0, 0, 512, 620);
            x.fillStyle = theme.deep; x.fillRect(30, 30, 452, 452);
            if (img) cover(x, img, 30, 30, 452, 452);
            x.strokeStyle = 'rgba(0,0,0,.08)'; x.lineWidth = 2; x.strokeRect(30, 30, 452, 452);
            var cap = fill((P.captions || [])[i - 1] || '');
            x.fillStyle = '#5A2A1C'; x.textAlign = 'center'; x.textBaseline = 'middle';
            var size = 46; x.font = '600 ' + size + 'px Caveat, cursive';
            while (x.measureText(cap).width > 440 && size > 26) { size -= 2; x.font = '600 ' + size + 'px Caveat, cursive'; }
            x.fillText(cap, 256, 550);
        }
        paint(null);
        return { c: c, paint: paint };
    }
    function cardDraw() {
        var x = cardCanvas.getContext('2d');
        x.fillStyle = '#FFF6E3'; x.fillRect(0, 0, 512, 384);
        x.strokeStyle = theme.accent; x.lineWidth = 6; x.strokeRect(14, 14, 484, 356);
        x.fillStyle = theme.deep; x.textAlign = 'center'; x.textBaseline = 'top';
        x.font = '600 26px "DM Sans", sans-serif'; x.fillText('SHAGUN', 256, 34);
        var size = 38, lines;
        do { x.font = '600 ' + size + 'px Caveat, cursive'; lines = wrapText(x, fill(P.promise), 440); size -= 2; } while (lines.length * size * 1.1 > 270 && size > 20);
        var lh = (size + 2) * 1.12, y0 = 84 + (280 - lines.length * lh) / 2;
        lines.forEach(function (l, k) { x.fillText(l, 256, y0 + k * lh); });
        cardTex.needsUpdate = true;
    }

    function lathe(pts, seg) {
        return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 28);
    }
    function makeDiya(scale, withOil) {
        var g = new T.Group();
        var geo = lathe([[0, 0], [0.42, 0.02], [0.8, 0.14], [1, 0.36], [0.93, 0.42], [0.78, 0.3], [0.45, 0.24], [0, 0.24]]);
        var pa = geo.attributes.position;
        for (var v = 0; v < pa.count; v++) {
            var vx = pa.getX(v), vz = pa.getZ(v), an = Math.abs(Math.atan2(vz, vx));
            if (an < 0.55 && pa.getY(v) > 0.1) { var f = 1 + 0.5 * Math.pow(1 - an / 0.55, 2); pa.setX(v, vx * f); pa.setZ(v, vz * (1 - (f - 1) * 0.6)); }
        }
        geo.computeVertexNormals();
        var body = new T.Mesh(geo, mcMat('clay'));
        g.add(body);
        if (withOil) {
            var oil = new T.Mesh(new T.CircleGeometry(0.76, 24), new T.MeshBasicMaterial({ color: rgb('#5E3409') }));
            oil.rotation.x = -Math.PI / 2; oil.position.y = 0.33; g.add(oil); lit.push(oil.material);
            var wick = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.5, 6), new T.MeshBasicMaterial({ color: rgb('#F3E7CF') }));
            wick.position.set(1.02, 0.42, 0); wick.rotation.z = -1.0; g.add(wick); lit.push(wick.material);
        }
        var fl = new T.Sprite(new T.SpriteMaterial({ map: TX.flame, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
        fl.scale.set(0.5, 1, 1); fl.position.set(1.18, 0.86, 0);
        var gl = new T.Sprite(new T.SpriteMaterial({ map: TX.glow, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
        gl.scale.set(3.4, 3.4, 1); gl.position.set(1.15, 0.8, 0);
        g.add(fl); g.add(gl);
        g.scale.setScalar(scale);
        g.userData = { flame: fl, glow: gl, on: 0, onT: 0, ph: Math.random() * 10 };
        return g;
    }
    function granuleTex() {
        var c = canvas(256, 128), x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 128);
        for (var i = 0; i < 1400; i++) {
            var b = Math.random() < 0.5;
            x.fillStyle = b ? 'rgba(255,240,200,.9)' : 'rgba(150,80,10,.55)';
            x.beginPath(); x.arc(Math.random() * 256, Math.random() * 128, 1 + Math.random() * 2.2, 0, 7); x.fill();
        }
        return tex(c);
    }
    function laddooMat() { var m = new T.MeshMatcapMaterial({ matcap: MC.laddoo, map: TX.granule }); lit.push(m); return m; }
    function bowl(inner) {
        var g = new T.Group();
        g.add(new T.Mesh(lathe([[0, 0], [0.5, 0], [0.9, 0.25], [1, 0.55], [0.94, 0.56], [0.84, 0.3], [0, 0.22]]), mcMat('brass')));
        var top = new T.Mesh(new T.CircleGeometry(0.88, 24), new T.MeshMatcapMaterial({ matcap: MC[inner] }));
        lit.push(top.material);
        top.rotation.x = -Math.PI / 2; top.position.y = 0.42; g.add(top);
        return g;
    }

    var TX = {};
    function build() {
        lit = []; floorDiyas = []; laddoos = []; ringFrames = []; lanterns = [];
        targets = { diya: [], thali: [], frame: [], laddoo: [], ring: [], envelope: [] };
        if (root) scene.remove(root);
        root = new T.Group(); scene.add(root);

        MC.brass = matcap('#D9A441', '#FFF4C8', '#5C3A0E');
        MC.clay = matcap('#A9481F', '#E0915C', '#3E1608');
        MC.red = matcap('#C11A2E', '#FF8E8E', '#4A0610');
        MC.white = matcap('#EFE6D2', '#FFFFFF', '#8C7F66');
        MC.laddoo = matcap('#F2A030', '#FFD98A', '#8A4808');
        TX.granule = granuleTex();
        MC.marigold = matcap('#FF9F1C', '#FFE08A', '#8A3A00');
        MC.leaf = matcap('#3F8A3A', '#B8E39A', '#123A10');
        MC.gold = matcap('#E2B04C', '#FFF7D6', '#6A430E');
        TX.flame = flameTex();
        TX.glow = glowTex(theme.flame[0], theme.flame[1], theme.flame[2]);
        TX.dot = dotTex();

        // sky + stars
        var skyT = tex(skyCanvas());
        sky = new T.Mesh(new T.SphereGeometry(36, 32, 16), new T.MeshBasicMaterial({ map: skyT, side: T.BackSide, depthWrite: false }));
        root.add(sky);
        root.add(starsPoints());

        // floor, rangoli, a warm pool of light
        var floor = new T.Mesh(new T.CircleGeometry(16, 64), new T.MeshBasicMaterial({ map: tex(floorCanvas()) }));
        floor.rotation.x = -Math.PI / 2; root.add(floor); lit.push(floor.material);
        var rc = rangoliCanvas(null), rt = tex(rc);
        rangoli = new T.Mesh(new T.CircleGeometry(1.95, 64), new T.MeshBasicMaterial({ map: rt, transparent: true }));
        rangoli.rotation.x = -Math.PI / 2; rangoli.position.y = 0.004; root.add(rangoli); lit.push(rangoli.material);
        needImg(A.rangoli, function (img) { var c2 = rangoliCanvas(img); rc.getContext('2d').drawImage(c2, 0, 0); rt.needsUpdate = true; });
        floorGlow = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: TX.glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }));
        floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = 0.01; root.add(floorGlow);

        // ring of floor diyas on the rangoli's edge
        for (var i = 0; i < 12; i++) {
            var a = i / 12 * Math.PI * 2 + Math.PI / 12;
            var fd = makeDiya(0.13, true);
            fd.position.set(Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2);
            fd.rotation.y = -a;
            root.add(fd); floorDiyas.push(fd); targets.diya.push(fd);
        }

        // chowki with a red-gold cloth
        var wood = new T.MeshBasicMaterial({ map: tex(woodCanvas('#6B3A1E', '#3A1D0C')) }); lit.push(wood);
        var cloth = new T.MeshBasicMaterial({ map: tex(clothCanvas()) }); lit.push(cloth);
        var chowki = new T.Mesh(new T.BoxGeometry(1.7, 0.3, 1.25), [wood, wood, cloth, wood, wood, wood]);
        chowki.position.set(0, 0.15, 0.1); root.add(chowki);

        // the thali and what is on it
        thali = new T.Group(); thali.position.set(0, 0.3, 0.2); root.add(thali);
        var plate = new T.Mesh(new T.CylinderGeometry(0.58, 0.54, 0.035, 48), [mcMat('brass'), new T.MeshBasicMaterial({ map: tex(thaliCanvas()) }), mcMat('brass')]);
        lit.push(plate.material[1]);
        plate.position.y = 0.018; thali.add(plate);
        var rim = new T.Mesh(new T.TorusGeometry(0.58, 0.018, 8, 64), mcMat('brass'));
        rim.rotation.x = Math.PI / 2; rim.position.y = 0.036; thali.add(rim);
        var main = makeDiya(0.24, true); main.position.set(-0.05, 0.035, -0.22); thali.add(main);
        mainFlame = main; targets.diya.push(main);
        var roli = bowl('red'); roli.scale.setScalar(0.12); roli.position.set(-0.3, 0.035, 0.08); thali.add(roli);
        var chawal = bowl('white'); chawal.scale.setScalar(0.12); chawal.position.set(0.3, 0.035, 0.08); thali.add(chawal);
        thali.userData.chawal = chawal;
        for (var l = 0; l < 3; l++) {
            var ld = new T.Mesh(new T.SphereGeometry(0.065, 20, 14), laddooMat());
            ld.position.set(-0.13 + l * 0.13, 0.1, 0.33 - (l === 1 ? 0.04 : 0));
            ld.userData.home = ld.position.clone();
            thali.add(ld); laddoos.push(ld); targets.laddoo.push(ld);
        }
        var stack = new T.Mesh(new T.SphereGeometry(0.06, 20, 14), laddooMat()); stack.position.set(-0.065, 0.2, 0.31); thali.add(stack);
        for (var m = 0; m < 9; m++) {
            var mg = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), mcMat('marigold'));
            var ma = m / 9 * Math.PI * 2;
            mg.position.set(Math.cos(ma) * 0.5, 0.05, Math.sin(ma) * 0.5); mg.scale.y = 0.7;
            thali.add(mg);
        }
        targets.thali.push(thali);

        // shagun envelope, flap hinged on its top edge, a card inside
        envelope = new T.Group(); root.add(envelope);
        var envMat = new T.MeshBasicMaterial({ map: tex(envCanvas()) }); lit.push(envMat);
        var env = new T.Mesh(new T.BoxGeometry(0.36, 0.24, 0.012), [mcMat('red'), mcMat('red'), mcMat('red'), mcMat('red'), envMat, mcMat('red')]);
        envelope.add(env);
        cardCanvas = canvas(512, 384); cardTex = tex(cardCanvas);
        card = new T.Mesh(new T.PlaneGeometry(0.32, 0.24), new T.MeshBasicMaterial({ map: cardTex }));
        card.position.z = 0.002; envelope.add(card);
        var fg = new T.Shape(); fg.moveTo(-0.18, 0); fg.lineTo(0.18, 0); fg.lineTo(0, -0.14); fg.lineTo(-0.18, 0);
        flap = new T.Group(); flap.position.set(0, 0.12, 0.007);
        var fm = new T.Mesh(T.ShapeGeometry ? new T.ShapeGeometry(fg) : new T.ExtrudeGeometry(fg, { depth: 0.002, bevelEnabled: false }), new T.MeshBasicMaterial({ map: tex(flapCanvas()), side: T.DoubleSide }));
        lit.push(fm.material); flap.add(fm); envelope.add(flap);
        targets.envelope.push(envelope);

        // his photo in a gold frame, a tilak plaque on its crest, a garland
        frame = new T.Group(); frame.position.set(0, 0.05, -0.85); root.add(frame);
        var back = new T.Mesh(new T.BoxGeometry(1.08, 1.36, 0.04), mcMat('white')); back.position.y = 0.72; frame.add(back);
        photoCanvas = canvas(640, 760); photoTex = tex(photoCanvas);
        var ph = new T.Mesh(new T.PlaneGeometry(0.9, 1.07), new T.MeshBasicMaterial({ map: photoTex })); ph.position.set(0, 0.77, 0.022); frame.add(ph); lit.push(ph.material);
        frameTex = tex(frameCanvas());
        var fr = new T.Mesh(new T.PlaneGeometry(1.08, 1.36), new T.MeshBasicMaterial({ map: frameTex, transparent: true })); fr.position.set(0, 0.72, 0.025); frame.add(fr); lit.push(fr.material);
        var stand = new T.Mesh(new T.BoxGeometry(0.08, 0.9, 0.04), mcMat('white')); stand.position.set(0, 0.42, -0.2); stand.rotation.x = -0.35; frame.add(stand);
        plaqueCanvas = canvas(256, 256); plaqueTex = tex(plaqueCanvas);
        plaque = new T.Mesh(new T.CircleGeometry(0.16, 40), new T.MeshBasicMaterial({ map: plaqueTex, transparent: true })); plaque.position.set(0, 1.47, 0.07); frame.add(plaque); lit.push(plaque.material);
        halo = new T.Sprite(new T.SpriteMaterial({ map: TX.glow, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
        halo.scale.set(2.6, 2.6, 1); halo.position.set(0, 0.85, -0.1); frame.add(halo);
        fairyLights(frame);
        frame.rotation.z = -0.035;
        targets.frame.push(frame);

        // memory frames, hanging in a ring that rises out of the floor
        ring = new T.Group(); ring.position.y = -3.4; root.add(ring);
        for (var r = 1; r <= 6; r++) {
            var pc = polaroidCanvas(r), pt = tex(pc.c);
            var pg = new T.Group(), ang = (r - 1) / 6 * Math.PI * 2;
            var pm = new T.Mesh(new T.PlaneGeometry(0.95, 1.15), new T.MeshBasicMaterial({ map: pt, side: T.DoubleSide }));
            pm.userData.slot = r; pg.add(pm); lit.push(pm.material);
            var thread = new T.Mesh(new T.BoxGeometry(0.008, 2.4, 0.008), new T.MeshBasicMaterial({ color: rgb('#E8C27A') }));
            thread.position.y = 1.78; pg.add(thread);
            var bead = new T.Mesh(new T.SphereGeometry(0.05, 12, 10), mcMat('marigold')); bead.position.y = 0.64; pg.add(bead);
            var bl = makeDiya(0.09, true); bl.position.set(-0.06, -0.7, 0); bl.userData.on = 1; bl.userData.onT = 1; pg.add(bl); floorDiyas.push(bl);
            pg.position.set(Math.sin(ang) * 2.75, 0, Math.cos(ang) * 2.75);
            pg.rotation.y = ang;
            pg.userData = { ph: Math.random() * 6, paint: pc.paint, tex: pt, slot: r };
            ring.add(pg); ringFrames.push(pg); targets.ring.push(pm);
        }

        petals = makePetals(); root.add(petals);
        sparks = makeSparks(); root.add(sparks);

        paintAll();
    }
    function envCanvas() {
        var c = canvas(256, 170), x = c.getContext('2d');
        x.fillStyle = '#B5122A'; x.fillRect(0, 0, 256, 170);
        x.strokeStyle = '#F2C65A'; x.lineWidth = 5; x.strokeRect(8, 8, 240, 154);
        x.fillStyle = '#F2C65A'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = '700 26px "Playfair Display", serif'; x.fillText('शुभ', 128, 108);
        x.beginPath(); x.arc(128, 60, 16, 0, 7); x.fill();
        x.fillStyle = '#B5122A'; x.font = '700 20px serif'; x.fillText('₹', 128, 61);
        return c;
    }
    function flapCanvas() {
        var c = canvas(128, 128), x = c.getContext('2d');
        x.fillStyle = '#9E0E22'; x.fillRect(0, 0, 128, 128);
        x.strokeStyle = '#F2C65A'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 128); x.lineTo(128, 0); x.stroke();
        return c;
    }
    function fairyLights(parent) {
        var pts = [], hw = 0.58, top = 1.44, bot = 0.0, n = 0;
        function edge(x0, y0, x1, y1, k) { for (var i = 0; i < k; i++) pts.push([lerp(x0, x1, i / k), lerp(y0, y1, i / k)]); }
        edge(-hw, bot, -hw, top, 12); edge(-hw, top, hw, top, 10); edge(hw, top, hw, bot, 12); edge(hw, bot, -hw, bot, 10);
        n = pts.length;
        var inst = new T.InstancedMesh(new T.SphereGeometry(0.03, 8, 6), new T.MeshBasicMaterial({ map: TX.dot, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), n);
        var mtx = new T.Matrix4(), c = new T.Color();
        pts.forEach(function (p, i) { mtx.makeTranslation(p[0], p[1], 0.04); inst.setMatrixAt(i, mtx); c.setRGB(1, 0.8, 0.4); inst.setColorAt(i, c); });
        inst.instanceMatrix.needsUpdate = true;
        parent.add(inst);
        var wire = new T.MeshBasicMaterial({ color: rgb('#3A5A2A') }); lit.push(wire);
        [[0, top, 2 * hw, 0.006], [0, bot, 2 * hw, 0.006], [-hw, (top + bot) / 2, 0.006, top - bot], [hw, (top + bot) / 2, 0.006, top - bot]].forEach(function (w4) {
            var m = new T.Mesh(new T.PlaneGeometry(w4[2], w4[3]), wire); m.position.set(w4[0], w4[1], 0.035); parent.add(m);
        });
        bulbs = { inst: inst, n: n, cols: [[1, 0.78, 0.35], [1, 0.45, 0.6], [0.45, 0.95, 0.85], [1, 0.95, 0.7]] };
    }

    function makePetals() {
        var n = 260, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = [];
        for (var i = 0; i < n; i++) {
            seed.push({ x: (Math.random() - 0.5) * 9, z: (Math.random() - 0.5) * 9, y: Math.random() * 6, v: 0.18 + Math.random() * 0.25, ph: Math.random() * 6 });
            var red = Math.random() < 0.2;
            col[i * 3] = 1; col[i * 3 + 1] = red ? 0.16 : 0.5 + Math.random() * 0.3; col[i * 3 + 2] = red ? 0.2 : 0.05;
            pos[i * 3 + 1] = -5;
        }
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(pos, 3));
        g.setAttribute('color', new T.BufferAttribute(col, 3));
        var p = new T.Points(g, new T.PointsMaterial({ size: 0.06, map: petalTex(), vertexColors: true, transparent: true, depthWrite: false, opacity: 0 }));
        p.userData.seed = seed;
        p.frustumCulled = false;
        return p;
    }
    var SP = { n: 900, i: 0 };
    function makeSparks() {
        var n = SP.n;
        SP.p = new Float32Array(n * 3); SP.v = new Float32Array(n * 3); SP.c = new Float32Array(n * 3); SP.base = new Float32Array(n * 3);
        SP.life = new Float32Array(n); SP.max = new Float32Array(n); SP.g = new Float32Array(n); SP.drag = new Float32Array(n);
        for (var i = 0; i < n; i++) SP.p[i * 3 + 1] = -50;
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(SP.p, 3));
        g.setAttribute('color', new T.BufferAttribute(SP.c, 3));
        var pts = new T.Points(g, new T.PointsMaterial({ size: 0.07, map: TX.dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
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

    function lanternTex() {
        var c = canvas(128, 160), x = c.getContext('2d');
        var g = x.createLinearGradient(0, 0, 0, 160);
        g.addColorStop(0, '#FFE6A6'); g.addColorStop(0.6, '#FF9A2E'); g.addColorStop(1, '#C2410C');
        x.fillStyle = g;
        x.beginPath(); x.moveTo(30, 10); x.quadraticCurveTo(64, -6, 98, 10); x.lineTo(112, 130); x.quadraticCurveTo(64, 150, 16, 130); x.closePath(); x.fill();
        var inner = x.createRadialGradient(64, 118, 4, 64, 110, 60);
        inner.addColorStop(0, 'rgba(255,255,230,.95)'); inner.addColorStop(1, 'rgba(255,255,230,0)');
        x.fillStyle = inner; x.fillRect(0, 0, 128, 160);
        return tex(c);
    }
    function launchLanterns() {
        if (!TX.lantern) TX.lantern = lanternTex();
        for (var i = 0; i < 18; i++) {
            var sp = new T.Sprite(new T.SpriteMaterial({ map: TX.lantern, transparent: true, depthWrite: false, opacity: 0 }));
            var gl = new T.Sprite(new T.SpriteMaterial({ map: TX.glow, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
            var a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 3.2;
            sp.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r - 1);
            sp.scale.set(0.26, 0.33, 1); gl.scale.set(1.3, 1.3, 1);
            sp.userData = { t: -i * 0.22, v: 0.5 + Math.random() * 0.35, ph: Math.random() * 6, glow: gl };
            root.add(sp); root.add(gl); lanterns.push(sp);
        }
    }

    function paintAll() {
        if (frameTex) { frameTex.image.getContext('2d').drawImage(frameCanvas(), 0, 0); frameTex.needsUpdate = true; }
        drawPhoto(); drawPlaque(); cardDraw();
        ringFrames.forEach(function (f) {
            var url = photoUrl(f.userData.slot);
            f.userData.paint(null); f.userData.tex.needsUpdate = true;
            needImg(url, function (img) { if (photoUrl(f.userData.slot) !== url) return; f.userData.paint(img); f.userData.tex.needsUpdate = true; });
        });
    }

    /* ---------------- the beats ---------------- */

    var BEATS = [
        { k: 'diya', kick: 'Step 1 · Diya', title: function () { return 'Pehle, diya jalao'; }, text: function () { return 'It is Bhai Dooj, ' + (names.to || 'Bhai') + '. Tap the diya on the thali.'; },
          act: 'Light the diya', doneTitle: function () { return 'Happy Bhai Dooj, ' + (names.to || 'Bhai') + '!'; }, doneText: function () { return fill(P.greeting); } },
        { k: 'aarti', kick: 'Step 2 · Aarti', title: function () { return 'Ab aarti ki baari'; }, text: function () { return 'Three rounds of the thali, every bad nazar gone.'; },
          act: 'Do the aarti', doneTitle: function () { return 'Nazar utar di.'; }, doneText: function () { return 'Teen chakkar, poori raat roshan.'; } },
        { k: 'tilak', kick: 'Step 3 · Tilak', title: function () { return 'Roli, chawal… ready?'; }, text: function () { return 'Tap the frame to put his tilak.'; },
          act: 'Put the tilak', doneTitle: function () { return 'Tilak laga diya.'; }, doneText: function () { return fill(P.blessing); } },
        { k: 'mithai', kick: 'Step 4 · Mithai', title: function () { return 'Muh meetha karo!'; }, text: function () { return 'Tap a laddoo. Only one. Okay, maybe two.'; },
          act: 'Feed him a laddoo', doneTitle: function () { return 'Sabse meetha laddoo,'; }, doneText: function () { return 'for the sweetest (and most annoying) brother.'; } },
        { k: 'memories', kick: 'Step 5 · Yaadein', title: function () { return 'Hamari yaadein'; }, text: function () { return 'Drag to spin them. Tap a photo to see it close.'; },
          act: null },
        { k: 'shagun', kick: 'Step 6 · Shagun', title: function () { return 'Aur ab… shagun'; }, text: function () { return 'There is a red envelope next to the thali, and it has your name on it.'; },
          act: 'Open the shagun', doneTitle: function () { return 'Shagun mil gaya'; }, doneText: function () { return fill(P.promise); } },
        { k: 'letter', kick: 'Step 7 · Letter', title: function () { return 'Ek chitthi bhi hai'; }, text: function () { return 'From ' + (names.from || 'your sister') + ', for you to read slowly.'; },
          act: 'Read the letter', doneTitle: function () { return 'Padh li?'; }, doneText: function () { return 'Good. Now one last thing.'; } },
        { k: 'finale', kick: 'Step 8 · Roshni', title: function () { return 'Send the wishes up'; }, text: function () { return 'Let the lanterns carry them.'; },
          act: 'Light up the sky', doneTitle: function () { return 'Happy Bhai Dooj, ' + (names.to || 'Bhai') + ' ♡'; }, doneText: function () { return 'With all my love,\n' + (names.from || 'your sister'); } }
    ];

    /* Camera stations: where it sits and what it looks at. */
    var POSES = [
        { p: [0, 1.6, 2.5], t: [0, 0.55, 0] },
        { p: [0, 1.45, 2.9], t: [0, 0.85, -0.35] },
        { p: [0, 1.3, 1.45], t: [0, 1.0, -0.85] },
        { p: [0.3, 1.45, 2.3], t: [0, 0.65, -0.2] },
        { p: [0, 1.75, 5.6], t: [0, 1.4, 1.6] },
        { p: [0.25, 1.5, 2.35], t: [0.15, 0.62, 0.35] },
        { p: [0, 2.6, 5.2], t: [0, 0.9, 0] },
        { p: [0, 1.0, 6.0], t: [0, 3.4, -2.5] }
    ];
    var INTRO = { p: [0, 6.5, 11], t: [0, 0.5, 0] };
    function fitPose(pz) {
        var asp = w.innerWidth / Math.max(1, w.innerHeight), k = asp < 1 ? clamp(0.72 / Math.pow(asp, 0.8), 1, 1.85) : 1;
        var t = new T.Vector3().fromArray(pz.t), p = new T.Vector3().fromArray(pz.p);
        return { p: t.clone().add(p.sub(t).multiplyScalar(k)), t: t };
    }
    function moveCam(pz, dur) {
        S.cam.from = { p: camera.position.clone(), t: S.look ? S.look.clone() : fitPose(pz).t };
        S.cam.to = pz; S.cam.k = 0; S.cam.dur = dur || 1.4;
    }

    function paintDots() {
        var box = $('b3Dots');
        if (!box.children.length) BEATS.forEach(function () { box.appendChild(d.createElement('i')); });
        Array.prototype.forEach.call(box.children, function (el, k) { el.classList.toggle('on', k <= S.i); });
    }
    function paintCard(swap) {
        var b = BEATS[S.i], el = $('b3Card');
        function go() {
            $('b3Kick').textContent = b.kick;
            $('b3Title').textContent = S.did && b.doneTitle ? b.doneTitle() : b.title();
            $('b3Text').textContent = S.did && b.doneText ? b.doneText() : b.text();
            var btn = $('b3Act');
            var last = S.i === BEATS.length - 1;
            btn.textContent = !S.did && b.act ? b.act : (last ? 'Play it again' : 'Next  →');
            btn.classList.toggle('is-next', !!(S.did || !b.act));
            $('b3Back').hidden = S.i === 0;
            el.classList.remove('is-swap');
        }
        if (swap) { el.classList.add('is-swap'); setTimeout(go, 260); } else go();
        paintDots();
        hint(S.i === 4 ? 'Drag to spin · tap a photo' : '');
    }
    var hintTm = 0;
    function hint(s) {
        var h = $('b3Hint'); clearTimeout(hintTm);
        h.textContent = s; h.classList.toggle('on', !!s);
        if (s) hintTm = setTimeout(function () { h.classList.remove('on'); }, 4200);
    }

    function showBeat(i, snap) {
        S.i = clamp(i, 0, BEATS.length - 1);
        S.seen = Math.max(S.seen, S.i);
        S.did = !BEATS[S.i].act;
        if (snap) { var f = fitPose(POSES[S.i]); camera.position.copy(f.p); S.look = f.t.clone(); S.cam.to = POSES[S.i]; S.cam.k = 1; }
        else moveCam(POSES[S.i], S.i === 4 || S.i === 7 ? 2 : 1.5);
        if (S.i === 4) { S.ringVel = 0; S.dwell = 0; ringFrames.forEach(function (f, k) { f.userData.rise = -k * 0.18; }); }
        paintCard(!snap);
        post({ type: 'bd3-step', step: S.i });
    }

    /* Puts every object where it is after beats 0..n-1 have played — for jumps. */
    function settle(n) {
        timers = [];
        S.glow = S.glowT = n > 0 ? 1 : 0.06;
        floorDiyas.forEach(function (f) { if (!f.parent || f.parent === root || f.parent === thali) { f.userData.on = f.userData.onT = n > 0 ? 1 : 0; } });
        mainFlame.userData.on = mainFlame.userData.onT = n > 0 ? 1 : 0;
        S.tilak = n > 2 ? 1 : 0; drawPlaque();
        S.ate = n > 3 ? 1 : 0;
        laddoos.forEach(function (l, k) { l.visible = !(k === 0 && S.ate); l.position.copy(l.userData.home); l.scale.setScalar(1); });
        S.laddoo = -1; S.aarti = -1; S.finale = -1;
        S.shT = n > 5 ? 9 : -1;
        S.ring = n > 4 ? 3.5 : n === 4 ? 1.35 : -3.4;
        ringFrames.forEach(function (f) { f.userData.rise = 1; });
        halo.material.opacity = n > 2 ? 0.35 : 0;
    }
    function jump(n) {
        closeOverlays();
        settle(n);
        showBeat(n, true);
    }

    var actions = {
        diya: function (done) {
            bell(1046, 0.14);
            mainFlame.userData.onT = 1;
            var fp = worldOf(mainFlame, 1.18, 0.86);
            burst(fp, 40, 0.9, [[1, 0.8, 0.4], [1, 0.6, 0.2]], 0.9, -0.2);
            S.glowT = 1;
            var ordered = floorDiyas.filter(function (f) { return f.parent === root; });
            ordered.forEach(function (f, k) { later(function () { f.userData.onT = 1; if (k % 3 === 0) bell(1568 + k * 30, 0.03); }, 500 + k * 110); });
            later(done, 1900);
        },
        aarti: function (done) { S.aarti = 0; S.aartiDone = done; bell(988, 0.12); },
        tilak: function (done) {
            var from = worldOf(thali.userData.chawal, 0, 0.5), to = new T.Vector3(); plaque.getWorldPosition(to);
            for (var k = 0; k < 70; k++) {
                var tt = 0.75 + Math.random() * 0.3, g = 2.2;
                var vx = (to.x - from.x) / tt + (Math.random() - 0.5) * 0.3, vz = (to.z - from.z) / tt + (Math.random() - 0.5) * 0.3;
                var vy = (to.y - from.y + 0.5 * g * tt * tt) / tt;
                spark(from.x, from.y, from.z, vx, vy, vz, 1, 0.97, 0.85, tt + 0.2, g, 1);
            }
            S.tilakA = 0; bell(1175, 0.12);
            later(function () { burst(to, 60, 1.1, [[1, 0.2, 0.25], [1, 0.85, 0.5]], 1.1, 0.3); bell(1397, 0.1); }, 900);
            later(done, 2300);
        },
        mithai: function (done) { S.laddoo = 0; S.laddooDone = done; bell(1318, 0.08); },
        shagun: function (done) {
            S.shT = 0; bell(1046, 0.1);
            later(function () { var v = new T.Vector3(); card.getWorldPosition(v); burst(v, 80, 1.3, [[1, 0.85, 0.3], [1, 0.95, 0.7], [1, 0.4, 0.4]], 1.3, 0.6); bell(1568, 0.1); }, 2100);
            later(done, 2800);
        },
        letter: function (done) { openLetter(done); },
        finale: function (done) {
            S.finale = 0; S.nextBurst = 0.4; launchLanterns(); bell(784, 0.12);
            later(done, 2600);
        }
    };
    /* Timers on the scene's own clock, so a frame-stepped recording keeps the beats in time. */
    var timers = [];
    function later(fn, ms) { timers.push({ at: S.t + ms / 1000, fn: fn }); }
    function worldOf(obj, x, y) { var v = new T.Vector3(x || 0, y || 0, 0); return obj.localToWorld(v); }

    function onAct() {
        if (S.busy) return;
        var b = BEATS[S.i];
        if (!S.did && b.act) {
            S.busy = true; $('b3Act').disabled = true;
            actions[b.k](function () {
                S.busy = false; S.did = true; $('b3Act').disabled = false;
                paintCard(true);
            });
            return;
        }
        if (S.i === BEATS.length - 1) { replay(); return; }
        showBeat(S.i + 1);
    }
    function onBack() { if (!S.busy && S.i > 0) jump(S.i - 1); }
    function replay() {
        lanterns.forEach(function (l) { root.remove(l); root.remove(l.userData.glow); }); lanterns = [];
        settle(0); S.glow = 0.06; showBeat(0);
    }

    /* ---------------- overlays ---------------- */

    function openLetter(done) {
        $('b3LetterTo').textContent = 'Dear ' + (names.to || 'Bhai') + ',';
        $('b3LetterBody').textContent = fill(P.letter);
        $('b3LetterFrom').textContent = '— ' + (names.from || 'your sister');
        $('b3Letter').hidden = false;
        S.letterDone = done;
    }
    var view = { i: 1 };
    function openView(slot) {
        view.i = slot;
        $('b3ViewImg').src = photoUrl(slot);
        $('b3ViewCap').textContent = fill((P.captions || [])[slot - 1] || '');
        $('b3ViewNum').textContent = slot + ' / 6';
        $('b3View').hidden = false;
        bell(1568, 0.05);
    }
    function closeOverlays() {
        $('b3View').hidden = true;
        if (!$('b3Letter').hidden) { $('b3Letter').hidden = true; var f = S.letterDone; S.letterDone = null; if (f) f(); }
    }

    /* ---------------- input ---------------- */

    var ptr = null;
    function bindInput() {
        var cv = renderer.domElement;
        cv.addEventListener('pointerdown', function (e) {
            ptr = { x: e.clientX, y: e.clientY, sx: e.clientX, moved: 0, t: performance.now() };
            try { cv.setPointerCapture(e.pointerId); } catch (er) {}
        });
        cv.addEventListener('pointermove', function (e) {
            if (!ptr) return;
            var dx = e.clientX - ptr.x;
            ptr.moved += Math.abs(dx) + Math.abs(e.clientY - ptr.y);
            ptr.x = e.clientX; ptr.y = e.clientY;
            if (S.i === 4) { S.ringSpin += dx * 0.008; S.ringVel = dx * 0.24; }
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
        if (S.i === 4) {
            var hit = raycaster.intersectObjects(targets.ring, false)[0];
            if (hit) openView(hit.object.userData.slot);
            return;
        }
        if (S.did || !b.act || S.busy) return;
        var pick = { diya: targets.diya.concat(targets.thali), aarti: targets.thali.concat(targets.frame), tilak: targets.frame.concat(targets.thali), mithai: targets.laddoo.concat(targets.thali), shagun: targets.envelope.concat(targets.thali) }[b.k];
        if (!pick) return;
        if (raycaster.intersectObjects(pick, true).length) onAct();
    }
    function bindUi() {
        $('b3Act').addEventListener('click', onAct);
        $('b3Back').addEventListener('click', onBack);
        $('b3Music').addEventListener('click', toggleMusic);
        $('b3Full').addEventListener('click', function () {
            var el = d.documentElement;
            if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
            var f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) f.call(el);
        });
        if (!(d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen)) $('b3Full').hidden = true;
        $('b3LetterX').addEventListener('click', closeOverlays);
        $('b3ViewX').addEventListener('click', closeOverlays);
        $('b3ViewPrev').addEventListener('click', function () { openView(view.i > 1 ? view.i - 1 : 6); });
        $('b3ViewNext').addEventListener('click', function () { openView(view.i < 6 ? view.i + 1 : 1); });
        w.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeOverlays();
            if ((e.key === 'ArrowRight' || e.key === ' ') && $('b3Gate').hidden && $('b3Letter').hidden && $('b3View').hidden) { e.preventDefault(); onAct(); }
            if (e.key === 'ArrowLeft') onBack();
        });
    }

    /* ---------------- the loop ---------------- */

    function step(dt) {
        S.t += dt;
        var t = S.t;
        if (timers.length) {
            var due = timers.filter(function (x) { return x.at <= t; });
            timers = timers.filter(function (x) { return x.at > t; });
            due.forEach(function (x) { x.fn(); });
        }

        // camera
        if (S.cam.to) {
            S.cam.k = Math.min(1, S.cam.k + dt / S.cam.dur);
            var to = fitPose(S.cam.to), e = ease(S.cam.k);
            var fp = S.cam.from ? S.cam.from.p : to.p, ft = S.cam.from ? S.cam.from.t : to.t;
            var pos = fp.clone().lerp(to.p, e), look = ft.clone().lerp(to.t, e);
            S.yaw += (S.yawT - S.yaw) * Math.min(1, dt * 4);
            if (!ptr) S.yawT *= Math.pow(0.35, dt);
            var off = pos.clone().sub(look), yaw = S.yaw + Math.sin(t * 0.23) * 0.035;
            off.applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
            off.y += Math.sin(t * 0.31) * 0.03;
            camera.position.copy(look).add(off);
            camera.lookAt(look);
            S.look = look;
        }

        // light
        S.glow += (S.glowT - S.glow) * Math.min(1, dt * 1.6);
        var fl = 0.97 + Math.sin(t * 13.1) * 0.015 + Math.sin(t * 7.3) * 0.02;
        var v = (0.2 + 0.8 * S.glow) * (S.glow > 0.5 ? fl : 1);
        for (var i = 0; i < lit.length; i++) { var lb = lit[i].userData.base || (lit[i].userData.base = lit[i].color.clone()); lit[i].color.setRGB(lb.r * v, lb.g * v * 0.97, lb.b * v * 0.92); }
        floorGlow.material.opacity = S.glow * 0.55 * fl;

        // flames
        floorDiyas.concat([mainFlame]).forEach(function (f) {
            var u = f.userData;
            u.on += (u.onT - u.on) * Math.min(1, dt * 5);
            var flick = 1 + Math.sin(t * 17 + u.ph) * 0.08 + Math.sin(t * 29 + u.ph * 2) * 0.05;
            u.flame.material.opacity = u.on;
            u.flame.scale.set(0.5 * (2 - flick) * 0.95, 1 * flick, 1);
            u.glow.material.opacity = u.on * 0.5 * flick;
        });

        // aarti: rise, three circles in front of his frame, settle
        if (S.aarti >= 0) {
            S.aarti += dt / 4.2;
            var a = S.aarti, base = new T.Vector3(0, 0.3, 0.2);
            var lift = sstep(0, 0.12, a) * (1 - sstep(0.86, 1, a));
            var ang = sstep(0.1, 0.88, a) * Math.PI * 6;
            thali.position.set(base.x + Math.sin(ang) * 0.32 * lift, base.y + lift * (0.55 + (1 - Math.cos(ang)) * 0.22), base.z - lift * 0.15);
            thali.rotation.z = Math.sin(ang) * 0.12 * lift;
            if (lift > 0.3) {
                var fpw = worldOf(mainFlame, 1.18, 0.86);
                for (var s = 0; s < 3; s++) spark(fpw.x, fpw.y, fpw.z, (Math.random() - 0.5) * 0.2, 0.15 + Math.random() * 0.2, (Math.random() - 0.5) * 0.2, 1, 0.7 + Math.random() * 0.2, 0.3, 0.9, -0.05, 0.98);
            }
            var loop = Math.floor(ang / (Math.PI * 2));
            if (loop !== S.aartiLoop) { S.aartiLoop = loop; if (loop > 0 && loop < 3) bell(988 + loop * 60, 0.09); }
            halo.material.opacity = Math.max(halo.material.opacity, lift * 0.25);
            if (a >= 1) { S.aarti = -1; thali.position.copy(base); thali.rotation.z = 0; var dn = S.aartiDone; S.aartiDone = null; if (dn) dn(); }
        }

        // tilak stroke
        if (S.tilakA != null && S.tilakA >= 0) {
            S.tilakA += dt;
            if (S.tilakA > 0.7) { S.tilak = Math.min(1, (S.tilakA - 0.7) / 1.3); drawPlaque(); }
            halo.material.opacity = Math.max(halo.material.opacity, sstep(0.8, 1.8, S.tilakA) * 0.35);
            if (S.tilak >= 1) S.tilakA = -1;
        }

        // laddoo: hops off the plate into the frame, poof
        if (S.laddoo >= 0) {
            S.laddoo += dt / 1.1;
            var ld = laddoos[0], k = clamp(S.laddoo, 0, 1);
            var from = ld.userData.home, target = new T.Vector3(0, 0.82, -0.8);
            ld.position.set(lerp(from.x, target.x, k), lerp(from.y, target.y, k) + Math.sin(k * Math.PI) * 0.5, lerp(from.z, target.z, k));
            ld.scale.setScalar(1 - sstep(0.75, 1, k) * 0.9);
            if (S.laddoo >= 1) {
                ld.visible = false; S.laddoo = -1; S.ate = 1;
                var hp = new T.Vector3(0, 0.85, -0.72);
                burst(hp, 90, 1.2, [[1, 0.65, 0.15], [1, 0.9, 0.5], [1, 0.3, 0.45]], 1.2, 0.4);
                bell(1568, 0.1);
                var dn2 = S.laddooDone; S.laddooDone = null;
                later(function () { if (dn2) dn2(); }, 700);
            }
        }

        // shagun envelope: rests on the plate, rises to face him, flap opens, card slides up
        if (S.shT >= 0) S.shT += dt;
        var sh = S.shT < 0 ? 0 : S.shT;
        var rise = S.i === 5 ? sstep(0, 0.9, sh) : 0;
        var rest = { x: 0.44, y: 0.308, z: 0.64 }, show = { x: 0.05, y: 0.92, z: 0.7 };
        envelope.position.set(lerp(rest.x, show.x, rise), lerp(rest.y, show.y, rise) + (S.i === 5 && S.shT >= 0 ? Math.sin(t * 1.6) * 0.015 : 0), lerp(rest.z, show.z, rise));
        envelope.rotation.set(lerp(-Math.PI / 2, -0.1, rise), lerp(-0.3, 0.12, rise), 0);
        envelope.scale.setScalar(1 + rise * 0.3);
        var open = sstep(0.8, 1.4, sh);
        flap.rotation.x = open * Math.PI * 0.85;
        var out = sstep(2.0, 2.6, sh);
        card.position.y = sstep(1.1, 1.9, sh) * 0.3 - out * 0.12;
        card.position.z = 0.002 + open * 0.004 + out * 0.03;
        card.scale.setScalar(1 + out * 0.25);

        // memories ring
        var ringT = S.i === 4 ? 1.35 : (S.seen > 4 && S.i > 4 ? 3.5 : (S.i < 4 ? -3.4 : S.ring));
        S.ring += (ringT - S.ring) * Math.min(1, dt * 1.4);
        ring.position.y = S.ring;
        if (S.i !== 4) S.ringSpin += 0.06 * dt;
        else if (!ptr) {
            // coast, then settle with one photo facing him, then turn to the next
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
            f.position.y = (1 - rr) * -2.2 + Math.sin(t * 0.9 + f.userData.ph) * 0.05;
            f.children[0].rotation.y = Math.sin(t * 0.7 + f.userData.ph) * 0.12;
        });

        // petals once the diya is lit
        var pm = petals.material, seed = petals.userData.seed, pa = petals.geometry.attributes.position.array;
        pm.opacity += ((S.glow > 0.5 ? 0.9 : 0) - pm.opacity) * Math.min(1, dt);
        if (pm.opacity > 0.01) {
            for (var q = 0; q < seed.length; q++) {
                var sd = seed[q];
                sd.y -= sd.v * dt; if (sd.y < 0) sd.y += 6;
                pa[q * 3] = sd.x + Math.sin(t * 0.8 + sd.ph) * 0.3; pa[q * 3 + 1] = sd.y; pa[q * 3 + 2] = sd.z + Math.cos(t * 0.6 + sd.ph) * 0.3;
            }
            petals.geometry.attributes.position.needsUpdate = true;
        }

        // finale: lanterns rise, fireworks behind them
        if (S.finale >= 0) {
            S.finale += dt;
            if (S.finale > S.nextBurst && S.finale < 14) {
                S.nextBurst = S.finale + 0.45 + Math.random() * 0.6;
                var hues = [[[1, 0.75, 0.25], [1, 0.95, 0.6]], [[1, 0.3, 0.45], [1, 0.7, 0.8]], [[0.4, 1, 0.85], [0.8, 1, 0.95]], [[1, 0.55, 0.15], [1, 0.85, 0.3]]];
                burst(new T.Vector3((Math.random() - 0.5) * 9, 4.2 + Math.random() * 3.2, -5 - Math.random() * 4), 110, 2.3, hues[Math.floor(Math.random() * hues.length)], 1.7, 0.9);
            }
        }
        lanterns.forEach(function (l) {
            var u = l.userData; u.t += dt;
            if (u.t < 0) return;
            l.position.y += u.v * dt; l.position.x += Math.sin(t * 0.7 + u.ph) * 0.15 * dt;
            l.material.opacity = Math.min(1, u.t * 1.5) * (1 - sstep(10, 13, l.position.y));
            u.glow.position.copy(l.position); u.glow.material.opacity = l.material.opacity * 0.6;
        });

        if (bulbs) {
            var bc = new T.Color(), on = 0.25 + 0.75 * S.glow;
            for (var bi = 0; bi < bulbs.n; bi++) {
                var cc = bulbs.cols[bi % 4], tw = on * (0.55 + 0.45 * Math.max(0, Math.sin(t * 3 + bi * 1.7)));
                bc.setRGB(cc[0] * tw, cc[1] * tw, cc[2] * tw); bulbs.inst.setColorAt(bi, bc);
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
        camera.fov = camera.aspect < 1 ? 52 : 42;
        camera.updateProjectionMatrix();
    }

    /* ---------------- config, boot, builder ---------------- */

    function applyTheme() {
        theme = THEMES[P.theme] || THEMES.diya;
        var r = d.documentElement.style;
        r.setProperty('--b3-bg', theme.bg); r.setProperty('--b3-accent', theme.accent);
        r.setProperty('--b3-deep', theme.deep); r.setProperty('--b3-glass', theme.glass);
        var mt = d.querySelector('meta[name="theme-color"]'); if (mt) mt.content = theme.bg;
    }
    function readConfig(src) {
        names = { to: String(src.to || ''), from: String(src.from || '') };
        P = src.bd3_payload && typeof src.bd3_payload === 'object' ? src.bd3_payload : {};
        photos = Array.isArray(src.photos) ? src.photos.map(function (p) { return typeof p === 'string' ? p : ''; }) : [];
    }
    function post(msg) { if (w.parent !== w) { try { w.parent.postMessage(msg, location.origin); } catch (e) {} } }

    function fallback() {
        $('b3Load').hidden = true;
        var box = $('b3Flat'); box.hidden = false; box.innerHTML = '';
        $('b3Card').hidden = true;
        function add(tag, txt) { var el = d.createElement(tag); el.textContent = txt; box.appendChild(el); return el; }
        add('h1', 'Happy Bhai Dooj, ' + (names.to || 'Bhai'));
        add('p', fill(P.greeting));
        var im = d.createElement('img'); im.src = photoUrl(0); im.alt = ''; box.appendChild(im);
        add('p', fill(P.blessing));
        for (var i = 1; i <= 6; i++) { var m = d.createElement('img'); m.src = photoUrl(i); m.alt = ''; m.loading = 'lazy'; box.appendChild(m); add('p', fill((P.captions || [])[i - 1] || '')); }
        add('p', fill(P.promise));
        add('p', fill(P.letter));
        add('p', '— ' + (names.from || 'your sister'));
    }

    function gate() {
        $('b3Load').hidden = true;
        $('b3GateName').textContent = names.to || 'Bhai';
        $('b3GateTo').textContent = 'A Bhai Dooj for';
        $('b3GateFrom').textContent = names.from ? 'with love, ' + names.from : '';
        $('b3Gate').hidden = false;
        $('b3Card').hidden = true;
        $('b3Open').addEventListener('click', function () {
            $('b3Gate').classList.add('is-gone');
            setTimeout(function () { $('b3Gate').hidden = true; }, 600);
            ac(); playMusic(); bell(784, 0.1);
            begin();
        });
    }
    function begin() {
        $('b3Card').hidden = false;
        S.started = true;
        moveCam(POSES[0], 3.2);
        showBeat(0);
        S.cam.dur = 3.2;
    }

    function listenLive() {
        var tm = 0, pending = null;
        w.addEventListener('message', function (e) {
            if (e.origin !== location.origin || !e.data) return;
            if (e.data.type !== 'bd3-live') return;
            pending = e.data;
            clearTimeout(tm);
            tm = setTimeout(function () {
                var m = pending, pl = m.payload || {};
                var oldTheme = P.theme, oldTrack = P.track;
                readConfig(pl);
                if (P.theme !== oldTheme) { applyTheme(); build(); settle(S.i); }
                else paintAll();
                if (P.track !== oldTrack && audio && !audio.paused) playMusic();
                if (typeof m.step === 'number') { $('b3Gate').hidden = true; $('b3Card').hidden = false; jump(m.step); }
                else paintCard(false);
            }, 120);
        });
        var first = function () { d.removeEventListener('pointerdown', first, true); ac(); if (!audio || audio.paused) playMusic(); };
        d.addEventListener('pointerdown', first, true);
        post({ type: 'bd3-ready', variety: '3d' });
    }

    function fonts() {
        if (!d.fonts || !d.fonts.load) return Promise.resolve();
        var wait = Promise.all([d.fonts.load('600 40px Caveat'), d.fonts.load('600 40px "Playfair Display"'), d.fonts.load('600 26px "DM Sans"')]);
        return Promise.race([wait, new Promise(function (r) { setTimeout(r, 2500); })]).catch(function () {});
    }

    function setup() {
        if (!T) return false;
        try {
            renderer = new T.WebGLRenderer({ canvas: $('b3Stage'), antialias: true, alpha: false, powerPreference: 'high-performance' });
        } catch (e) { return false; }
        if (!renderer.getContext()) return false;
        renderer.outputColorSpace = T.LinearSRGBColorSpace;
        renderer.toneMapping = T.NoToneMapping;
        renderer.setClearColor(0x000000, 1);
        scene = new T.Scene();
        camera = new T.PerspectiveCamera(45, 1, 0.05, 80);
        raycaster = new T.Raycaster();
        setPixels(); onResize();
        w.addEventListener('resize', onResize);
        return true;
    }

    function start() {
        readConfig(cfg);
        applyTheme();
        if (!setup()) { fallback(); return; }
        bindInput(); bindUi();
        fonts().then(function () {
            try { build(); } catch (e) { if (w.console) console.error(e); fallback(); return; }
            var hs = /step=(\d+)/.exec(location.hash || '');
            var first = hs ? clamp(parseInt(hs[1], 10), 0, BEATS.length - 1) : -1;
            if (first >= 0) {
                $('b3Load').hidden = true;
                jump(first);
            } else {
                settle(0); S.glow = 0.06;
                var f = fitPose(INTRO); camera.position.copy(f.p); S.look = f.t; S.cam.to = INTRO; S.cam.k = 1;
                if (LIVE) { $('b3Load').hidden = true; $('b3Card').hidden = false; S.started = true; jump(0); }
                else gate();
            }
            if (LIVE) listenLive();
            last = performance.now();
            requestAnimationFrame(loop);
        });
    }

    // the editor's "open a step → the preview turns to it" (config/gift-goto.php)
    w.__bd3Step = function (n) { $('b3Gate').hidden = true; $('b3Card').hidden = false; jump(parseInt(n, 10) || 0); };
    w.BD3 = {
        state: S, act: onAct, jump: jump, step: step, beats: BEATS, letter: openLetter, close: closeOverlays,
        song: function () { return songUrl(); },
        // the gift-video recorder (scripts/record-gift-video.mjs) holds the clock and steps it
        advance: function (dt) { step(dt); renderer.render(scene, camera); },
        enter: function () { $('b3Gate').hidden = true; begin(); }
    };

    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
