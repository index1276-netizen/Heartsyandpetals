/*
 * 3D Photo Album: the book. A real album on a table, pages that curl as they
 * turn (drag a page by its edge, tap, swipe or press Play), and a "3D mode"
 * where the photos on the open pages stand up like a pop-up book.
 *
 * Config comes from window.__GIFT_CFG__ (DigitalGift::forExperience):
 *   to, from, album_payload, album_photos (slot => url), song_url, song_title, song_list
 *
 * Builder preview: this page sits in an iframe with #live in the URL and is
 * repainted by {type:'album-live', payload, photos, names, song, chapter};
 * it answers {type:'album-ready'}. {type:'album-intro'} replays the opening.
 *
 * Colour: every texture is a canvas and every lit surface uses our own shader,
 * output is linear pass-through, so what is painted is what shows.
 * On a tall screen (phones held upright) the album turns so its spine runs
 * across the middle and pages flip upwards; page canvases are drawn for that.
 */
(function (w, d) {
    'use strict';

    var T = w.THREE;
    var cfg = w.__GIFT_CFG__ || {};
    var LIVE = location.hash.indexOf('live') > -1;
    // ?rec=1: no clock of its own; the recorder steps it with ALBUM3D.tick(frames)
    var REC = /[?&]rec=1/.test(location.search);
    var $ = function (id) { return d.getElementById(id); };
    var PI = Math.PI;

    var THEMES = {
        leather:  { cover: '#5B2F1F', cover2: '#3A1B11', foil: '#EBCB84', foilDeep: '#9C7430', paper: '#F7F0E3', paper2: '#EADFCB', ink: '#3B2A20', soft: '#8C6F57', accent: '#B5523B', corner: '#2B1A12', tape: ['#E7B9A0', '#C9D8C4', '#F1D58C'], table: 'wood', bg: ['#3A2418', '#0E0806'], pattern: 'stitch', end: '#8E3B2A' },
        rose:     { cover: '#D58C93', cover2: '#B4636D', foil: '#FFF3E8', foilDeep: '#C98B7B', paper: '#FFF7F4', paper2: '#F7E1DC', ink: '#6A3940', soft: '#B07E80', accent: '#D2556B', corner: '#B4636D', tape: ['#F6C1CB', '#FFE1B8', '#D9CFF0'], table: 'linen', bg: ['#5A2C38', '#1C0D12'], pattern: 'hearts', end: '#E8B4BA' },
        midnight: { cover: '#1B2448', cover2: '#0D1330', foil: '#EAD49C', foilDeep: '#A88B4A', paper: '#1F2644', paper2: '#161C36', ink: '#F3ECDA', soft: '#A9B0CF', accent: '#EAD49C', corner: '#EAD49C', tape: ['#3D4C86', '#7C6AA8', '#B79A57'], table: 'dark', bg: ['#1A2142', '#05070F'], pattern: 'stars', end: '#2B3566', dark: true },
        vintage:  { cover: '#2F2A26', cover2: '#1A1714', foil: '#DCC38D', foilDeep: '#8D7646', paper: '#262320', paper2: '#1B1917', ink: '#F5EFE0', soft: '#B9AE98', accent: '#E0B871', corner: '#E9E1CF', tape: ['#C9B48C', '#9FB0A0', '#B88E7A'], table: 'wood', bg: ['#2E271E', '#0C0A08'], pattern: 'plain', end: '#3E372F', dark: true },
        wedding:  { cover: '#7A1630', cover2: '#4D0B1C', foil: '#F1D07E', foilDeep: '#A47A2C', paper: '#FFFBF1', paper2: '#F4E8D0', ink: '#5A1426', soft: '#9A6B58', accent: '#B8862F', corner: '#7A1630', tape: ['#F1D07E', '#E9B7B7', '#C7D6B5'], table: 'marble', bg: ['#46101F', '#120307'], pattern: 'mandala', end: '#7A1630' }
    };

    var K = { PW: 1, CT: 0.024, DT: 0.0042, OVER: 0.035 };

    var S = {
        tier: 2, tall: false, cur: 0, pop: true, play: false, playT: 0, intro: 0, mode: 'load',
        az: 0, el: 1, dist: 4, zoom: 1, azT: 0, elT: 1, drag: null, idle: 0, time: 0, slowT: 0, fpsT: 0, fpsN: 0
    };
    var TIER = { 1: { dpr: 1.25, tex: 768 }, 2: { dpr: 1.6, tex: 1024 }, 3: { dpr: 2, tex: 1280 } };

    var renderer, scene, camera, book, theme, payload, photos = {}, names = { to: '', from: '' };
    var sides = [], sheets = [], cover = null, back = null, stackL, stackR, shadowMesh, table, bokeh = null, loose = [];
    var cards = [], hearts = [], heartMat = null;
    var imgs = {}, audio = null, actx = null;
    var raycaster = new T.Raycaster(), ndc = new T.Vector2();
    var PL = 1.25;

    /* ---------------- words ---------------- */

    function fill(s) {
        return String(s == null ? '' : s).replace(/\{\{\s*NAME\s*\}\}/g, names.to || 'You').replace(/\{\{\s*SENDER_NAME\s*\}\}/g, names.from || 'Me');
    }
    function albumTitle() { return fill(payload.title || 'Our Story'); }

    /* ---------------- tier ---------------- */

    function pickTier() {
        var q = /[?&]q=(\d)/.exec(location.search);
        if (q) return Math.min(3, Math.max(1, +q[1]));
        var mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
        if (mem <= 2 || cores <= 4) return 1;
        if (mem >= 6 && cores >= 8) return 3;
        return 2;
    }

    /* ---------------- colour + canvas helpers ---------------- */

    function rgb(hex) {
        var h = String(hex || '#000').replace('#', '');
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        var n = parseInt(h, 16);
        return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
    }
    function mix(a, b, t) {
        var x = rgb(a), y = rgb(b);
        var c = [0, 1, 2].map(function (i) { return Math.round((x[i] + (y[i] - x[i]) * t) * 255); });
        return 'rgb(' + c.join(',') + ')';
    }
    function canvas(wd, ht) { var c = d.createElement('canvas'); c.width = wd; c.height = ht; return c; }
    function tex(c, rep) {
        var t = new T.CanvasTexture(c);
        t.anisotropy = renderer ? Math.min(renderer.capabilities.getMaxAnisotropy(), S.tier > 1 ? 8 : 4) : 1;
        if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; }
        return t;
    }
    var grainCanvas = null;
    function grain() {
        if (grainCanvas) return grainCanvas;
        var c = canvas(256, 256), x = c.getContext('2d'), im = x.createImageData(256, 256);
        for (var i = 0; i < im.data.length; i += 4) {
            var v = 128 + (Math.random() - 0.5) * 60;
            im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
        }
        x.putImageData(im, 0, 0);
        x.globalAlpha = 0.18; x.strokeStyle = '#000';
        for (var k = 0; k < 140; k++) {
            x.beginPath();
            var px = Math.random() * 256, py = Math.random() * 256, a = Math.random() * PI;
            x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 14, py + Math.sin(a) * 14); x.stroke();
        }
        grainCanvas = c;
        return c;
    }
    function heartPath(x, cx, cy, s) {
        x.beginPath();
        x.moveTo(cx, cy + s * 0.35);
        x.bezierCurveTo(cx - s * 0.9, cy - s * 0.2, cx - s * 0.45, cy - s * 0.85, cx, cy - s * 0.38);
        x.bezierCurveTo(cx + s * 0.45, cy - s * 0.85, cx + s * 0.9, cy - s * 0.2, cx, cy + s * 0.35);
        x.closePath();
    }
    function starPath(x, cx, cy, r) {
        x.beginPath();
        for (var i = 0; i < 10; i++) {
            var rr = i % 2 ? r * 0.42 : r, a = -PI / 2 + i * PI / 5;
            x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        x.closePath();
    }
    function wrap(x, text, maxW) {
        var out = [];
        String(text).split('\n').forEach(function (para) {
            if (!para.trim()) { out.push(''); return; }
            var line = '';
            para.split(/\s+/).forEach(function (word) {
                var test = line ? line + ' ' + word : word;
                if (x.measureText(test).width > maxW && line) { out.push(line); line = word; } else line = test;
            });
            if (line) out.push(line);
        });
        return out;
    }
    function fitText(x, text, font, size, maxW, min) {
        var s = size;
        x.font = font.replace('%', s);
        while (s > min && x.measureText(text).width > maxW) { s -= 2; x.font = font.replace('%', s); }
        return s;
    }

    /* ---------------- shaders ---------------- */

    var LIGHT = new T.Vector3(-0.42, 1, 0.55).normalize();

    var PAGE_VS = [
        'uniform float uT; uniform float uCurl; uniform float uPW; uniform float uPL; uniform float uH0; uniform float uH1;',
        'varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying float vLift;',
        'void main(){',
        '  float u = uv.x * uPW; float vn = uv.y;',
        '  float s = sin(3.14159265 * uT);',
        '  float A = 3.14159265 * uT - uCurl * s * 0.5;',
        '  float B = (uCurl * s + 0.75 * uCurl * s * (vn - 0.5)) / uPW;',
        '  float th = A + B * u; float X; float Y;',
        '  if (abs(B) < 0.0005) { X = u * cos(A); Y = u * sin(A); }',
        '  else { X = (sin(A + B * u) - sin(A)) / B; Y = (cos(A) - cos(A + B * u)) / B; }',
        '  Y += mix(uH0, uH1, uT) + 0.012 * s;',
        '  vec3 p = vec3(X, Y, (vn - 0.5) * uPL);',
        '  vec3 n = vec3(-sin(th), cos(th), 0.0);',
        '  vec4 wp = modelMatrix * vec4(p, 1.0);',
        '  vW = wp.xyz; vN = normalize(mat3(modelMatrix) * n); vUv = uv; vLift = s;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
    ].join('\n');

    var PAGE_FS = [
        'uniform sampler2D uF; uniform sampler2D uB; uniform float uTall; uniform vec3 uL; uniform float uShade; uniform vec3 uBlank;',
        'uniform float uHasF; uniform float uHasB; uniform float uDark;',
        'varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying float vLift;',
        'void main(){',
        '  bool fr = gl_FrontFacing; float u = vUv.x; float v = vUv.y; vec2 c;',
        '  if (uTall < 0.5) { c = fr ? vec2(u, 1.0 - v) : vec2(1.0 - u, 1.0 - v); }',
        '  else { c = fr ? vec2(1.0 - v, 1.0 - u) : vec2(1.0 - v, u); }',
        '  vec3 col = fr ? (uHasF > 0.5 ? texture2D(uF, c).rgb : uBlank) : (uHasB > 0.5 ? texture2D(uB, c).rgb : uBlank);',
        '  vec3 n = normalize(vN); if (!fr) n = -n;',
        '  float dif = max(dot(n, uL), 0.0);',
        '  col *= 0.5 + 0.62 * dif;',
        '  vec3 V = normalize(cameraPosition - vW); vec3 H = normalize(uL + V);',
        '  col += vec3(1.0, 0.96, 0.88) * pow(max(dot(n, H), 0.0), 60.0) * (0.10 + 0.25 * vLift) * (1.0 - uDark * 0.5);',
        '  col *= mix(0.58, 1.0, smoothstep(0.0, 0.17, u));',
        '  col *= mix(0.93, 1.0, smoothstep(1.0, 0.94, u));',
        '  col *= 1.0 - uShade * (1.0 - smoothstep(0.0, 1.0, u) * 0.75);',
        '  float r = length(vW.xz); col *= mix(1.06, 0.8, smoothstep(0.3, 2.6, r));',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
    ].join('\n');

    var LIT_VS = [
        'varying vec2 vUv; varying vec3 vN; varying vec3 vW;',
        'void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * wp; }'
    ].join('\n');
    var LIT_FS = [
        'uniform sampler2D uMap; uniform vec3 uL; uniform float uGloss; uniform float uAlpha; uniform float uLamp;',
        'varying vec2 vUv; varying vec3 vN; varying vec3 vW;',
        'void main(){',
        '  vec4 t = texture2D(uMap, vUv); vec3 n = normalize(vN);',
        '  if (!gl_FrontFacing) n = -n;',
        '  float dif = max(dot(n, uL), 0.0); vec3 col = t.rgb * (0.5 + 0.62 * dif);',
        '  vec3 V = normalize(cameraPosition - vW); vec3 H = normalize(uL + V);',
        '  col += vec3(1.0, 0.95, 0.85) * pow(max(dot(n, H), 0.0), 36.0) * uGloss;',
        '  float r = length(vW.xz); col *= mix(1.0, mix(1.06, 0.8, smoothstep(0.3, 2.6, r)), uLamp);',
        '  gl_FragColor = vec4(col, t.a * uAlpha);',
        '}'
    ].join('\n');
    // Gold foil: the mask's alpha is the foil, the glint runs with the camera and a slow sweep.
    var FOIL_FS = [
        'uniform sampler2D uMap; uniform vec3 uL; uniform vec3 uA; uniform vec3 uB; uniform float uTime;',
        'varying vec2 vUv; varying vec3 vN; varying vec3 vW;',
        'void main(){',
        '  vec4 t = texture2D(uMap, vUv); if (t.a < 0.02) discard;',
        '  vec3 n = normalize(vN); vec3 V = normalize(cameraPosition - vW); vec3 H = normalize(uL + V);',
        '  float sp = pow(max(dot(n, H), 0.0), 18.0);',
        '  float sweep = smoothstep(0.16, 0.0, abs(fract(uTime * 0.12) * 2.6 - 0.8 - (vUv.x * 0.8 + vUv.y * 0.6)));',
        '  float k = clamp(0.35 + 0.55 * dot(n, uL) + 0.5 * sp + 0.65 * sweep + (t.r - 0.5) * 0.6, 0.0, 1.4);',
        '  vec3 col = mix(uB, uA, clamp(k, 0.0, 1.0)) + vec3(1.0, 0.97, 0.9) * max(k - 1.0, 0.0) * 1.2;',
        '  gl_FragColor = vec4(col, t.a);',
        '}'
    ].join('\n');

    function litMat(map, opts) {
        opts = opts || {};
        return new T.ShaderMaterial({
            uniforms: { uMap: { value: map }, uL: { value: LIGHT }, uGloss: { value: opts.gloss == null ? 0.06 : opts.gloss }, uAlpha: { value: opts.alpha == null ? 1 : opts.alpha }, uLamp: { value: opts.lamp == null ? 1 : opts.lamp } },
            vertexShader: LIT_VS, fragmentShader: LIT_FS, transparent: !!opts.transparent, depthWrite: opts.depthWrite !== false, side: opts.side || T.FrontSide
        });
    }
    function flatTex(col) { var c = canvas(4, 4), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 4, 4); return tex(c); }

    /* ---------------- pages: what goes on each side ---------------- */

    function orient(a) { return !a ? 'sq' : (a >= 1.05 ? 'land' : (a <= 0.95 ? 'port' : 'sq')); }

    function paginate() {
        var out = [{ kind: 'title' }], n = 0;
        (payload.chapters || []).forEach(function (ch, ci) {
            var list = (ch.photos || []).filter(function (p) { return photos[p.s]; });
            if (!list.length && !ch.title) return;
            out.push({ kind: 'chapter', ch: ci, title: ch.title, sub: ch.sub, items: list.length ? [list[0]] : [] });
            for (var i = 1; i < list.length;) {
                var p = list[i], q = list[i + 1];
                var pair = q && (orient(p.a) === orient(q.a) || orient(p.a) === 'sq' || orient(q.a) === 'sq') && (n % 3 !== 2);
                out.push({ kind: 'photos', ch: ci, items: pair ? [p, q] : [p] });
                i += pair ? 2 : 1; n++;
            }
        });
        var letter = fill(payload.letter || '').trim();
        if (letter) {
            // a long letter takes two pages
            if (letter.length > 900) {
                var cut = letter.lastIndexOf('\n', Math.floor(letter.length / 2) + 120);
                if (cut < letter.length * 0.3) cut = letter.lastIndexOf(' ', Math.floor(letter.length / 2));
                out.push({ kind: 'letter', text: letter.slice(0, cut).trim(), first: true });
                out.push({ kind: 'letter', text: letter.slice(cut).trim(), last: true });
            } else out.push({ kind: 'letter', text: letter, first: true, last: true });
        }
        out.push({ kind: 'end' });
        if (out.length % 2) out.splice(out.length - 1, 0, { kind: 'doodle' });
        out.forEach(function (sd, i) { sd.i = i; sd.layout = []; sd.canvas = null; sd.texture = null; });
        return out;
    }

    /* ---------------- drawing a side ---------------- */

    function sideSize() {
        var edge = TIER[S.tier].tex;
        // wide: canvas is page width (out from spine) x page length; tall: turned
        var cw = S.tall ? PL : K.PW, ch = S.tall ? K.PW : PL;
        var sc = edge / Math.max(cw, ch);
        return { w: Math.round(cw * sc), h: Math.round(ch * sc) };
    }

    function paper(x, W, H, sd) {
        var th = theme;
        var g = x.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, th.paper); g.addColorStop(1, th.paper2);
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.save(); x.globalAlpha = th.dark ? 0.08 : 0.06; x.globalCompositeOperation = 'multiply';
        x.fillStyle = x.createPattern(grain(), 'repeat'); x.fillRect(0, 0, W, H);
        x.restore();
        // a faint edge so the page has a border to it
        var v = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
        v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, th.dark ? 'rgba(0,0,0,.28)' : 'rgba(90,60,30,.14)');
        x.fillStyle = v; x.fillRect(0, 0, W, H);
        if (sd && sd.i != null) {
            x.save();
            x.font = '500 ' + Math.round(H * 0.022) + 'px "DM Sans", sans-serif';
            x.fillStyle = th.soft; x.globalAlpha = 0.7; x.textAlign = 'center';
            if (sd.i > 0 && sd.kind !== 'end') x.fillText(String(sd.i), W / 2, H - H * 0.03);
            x.restore();
        }
    }

    function doodle(x, kind, cx, cy, s, col, rot) {
        x.save(); x.translate(cx, cy); x.rotate(rot || 0);
        x.strokeStyle = col; x.fillStyle = col; x.lineWidth = Math.max(1.5, s * 0.08); x.lineCap = 'round'; x.lineJoin = 'round';
        if (kind === 'heart') { heartPath(x, 0, 0, s); x.globalAlpha = 0.9; x.stroke(); }
        else if (kind === 'heartf') { heartPath(x, 0, 0, s); x.globalAlpha = 0.85; x.fill(); }
        else if (kind === 'star') { starPath(x, 0, 0, s * 0.6); x.stroke(); }
        else if (kind === 'spark') {
            for (var i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(i * PI / 2) * s * 0.6, Math.sin(i * PI / 2) * s * 0.6); x.stroke(); }
            x.beginPath(); x.arc(0, 0, s * 0.08, 0, PI * 2); x.fill();
        } else if (kind === 'swirl') {
            x.beginPath();
            for (var t = 0; t < 9; t += 0.2) { var r = t * s * 0.06; x[t ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); }
            x.stroke();
        }
        x.restore();
    }

    function ornament(x, cx, cy, wd, col) {
        x.save(); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = Math.max(1.5, wd * 0.012); x.lineCap = 'round';
        x.beginPath(); x.moveTo(cx - wd / 2, cy); x.quadraticCurveTo(cx - wd / 4, cy - wd * 0.06, cx - wd * 0.08, cy); x.stroke();
        x.beginPath(); x.moveTo(cx + wd / 2, cy); x.quadraticCurveTo(cx + wd / 4, cy - wd * 0.06, cx + wd * 0.08, cy); x.stroke();
        heartPath(x, cx, cy - wd * 0.01, wd * 0.07); x.fill();
        x.restore();
    }

    /** Where photos go on a side: rects in canvas pixels, decided by the side's shape. */
    function placeItems(sd, W, H) {
        var items = sd.items || [], style = payload.style || 'corners';
        var m = Math.min(W, H) * 0.09, capH = H * (style === 'polaroid' ? 0.05 : 0.1);
        var top = m + (sd.kind === 'chapter' ? H * 0.26 : 0), boxW = W - m * 2, boxH = H - top - m - capH;
        var slots = [];
        if (items.length === 1) slots.push({ x: m, y: top, w: boxW, h: boxH });
        else if (items.length === 2) {
            var gap = Math.min(W, H) * 0.06;
            var fitArea = function (sl) {
                return sl.reduce(function (mn, s0, k) {
                    var a = items[k].a || 1.33, fw = Math.min(s0.w, s0.h * a);
                    return Math.min(mn, fw * fw / a);
                }, 1e12);
            };
            var vert = [{ x: m, y: top, w: boxW, h: (boxH - gap - capH) / 2 }, { x: m, y: top + (boxH - gap - capH) / 2 + gap + capH, w: boxW, h: (boxH - gap - capH) / 2 }];
            var hor = [{ x: m, y: top, w: (boxW - gap) / 2, h: boxH }, { x: m + (boxW - gap) / 2 + gap, y: top, w: (boxW - gap) / 2, h: boxH }];
            slots = fitArea(vert) >= fitArea(hor) ? vert : hor;
        }
        return items.map(function (it, k) {
            var sl = slots[k], a = it.a || 1.33;
            var padX = style === 'polaroid' ? 0.06 : (style === 'tape' ? 0.035 : 0), padB = style === 'polaroid' ? 0.22 : padX;
            // the frame's outer shape, photo inside
            var fa = 1 / (padX + padB + (1 - 2 * padX) / a);
            var fw = Math.min(sl.w, sl.h * fa) * (items.length === 1 ? 0.94 : 0.97), fh = fw / fa;
            var fx = sl.x + (sl.w - fw) / 2, fy = sl.y + (sl.h - fh) / 2;
            var rot = style === 'corners' ? 0 : ((it.s * 37 % 7) - 3) * (style === 'polaroid' ? 0.012 : 0.008);
            var pw = fw - fw * padX * 2;
            return {
                s: it.s, c: it.c || '', d: it.d || '', a: a, rot: rot,
                fx: fx, fy: fy, fw: fw, fh: fh,
                px: fx + fw * padX, py: fy + fw * padX, pw: pw, ph: pw / a,
                capY: fy + fh + capH * 0.55
            };
        });
    }

    function drawPhoto(x, img, a, px, py, pw, ph) {
        if (!img) {
            x.fillStyle = theme.dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.07)';
            x.fillRect(px, py, pw, ph);
            return;
        }
        var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, sa = iw / ih, sx = 0, sy = 0, sw = iw, sh = ih;
        if (sa > a) { sw = ih * a; sx = (iw - sw) / 2; } else { sh = iw / a; sy = (ih - sh) / 2.6; }
        x.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);
        // a little gloss across the print
        var g = x.createLinearGradient(px, py, px + pw, py + ph);
        g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.06)');
        x.fillStyle = g; x.fillRect(px, py, pw, ph);
    }

    /** One framed photo (frame, photo, corners or tape), drawn at the origin. */
    function drawFramed(x, it, ox, oy, withShadow) {
        var style = payload.style || 'corners', th = theme, img = imgFor(it.s);
        x.save();
        x.translate(ox + it.fw / 2, oy + it.fh / 2); x.rotate(it.rot); x.translate(-it.fw / 2, -it.fh / 2);
        if (withShadow) { x.shadowColor = 'rgba(0,0,0,' + (th.dark ? 0.55 : 0.3) + ')'; x.shadowBlur = it.fw * 0.04; x.shadowOffsetY = it.fw * 0.012; }
        if (style !== 'corners') { x.fillStyle = '#FFFDF8'; x.fillRect(0, 0, it.fw, it.fh); }
        else { x.fillStyle = '#000'; x.fillRect(0, 0, it.fw, it.fh); }
        x.shadowColor = 'transparent';
        drawPhoto(x, img, it.a, it.px - it.fx, it.py - it.fy, it.pw, it.ph);
        if (style === 'corners') {
            var c = it.fw * 0.09;
            x.fillStyle = th.corner;
            [[0, 0, 1, 1], [it.fw, 0, -1, 1], [0, it.fh, 1, -1], [it.fw, it.fh, -1, -1]].forEach(function (q) {
                x.beginPath(); x.moveTo(q[0] - q[2] * c * 0.12, q[1] - q[3] * c * 0.12); x.lineTo(q[0] + q[2] * c, q[1] - q[3] * c * 0.12); x.lineTo(q[0] - q[2] * c * 0.12, q[1] + q[3] * c); x.closePath(); x.fill();
            });
        } else if (style === 'tape') {
            var tw = it.fw * 0.3, tht = it.fw * 0.075;
            [[-0.02, -0.01, -0.7], [1.02, -0.01, 0.7]].forEach(function (q, k) {
                x.save(); x.translate(q[0] * it.fw, q[1] * it.fh); x.rotate(q[2]);
                x.fillStyle = th.tape[(it.s + k) % th.tape.length]; x.globalAlpha = 0.82;
                x.fillRect(-tw / 2, -tht / 2, tw, tht);
                x.globalAlpha = 0.25; x.fillStyle = '#fff'; x.fillRect(-tw / 2, -tht / 2, tw, tht * 0.3);
                x.restore();
            });
        } else if (style === 'polaroid' && it.c) {
            var fs = fitText(x, fill(it.c), '600 %px Caveat, cursive', Math.round(it.fw * 0.085), it.fw * 0.9, 12);
            x.fillStyle = '#3A2E28'; x.textAlign = 'center'; x.textBaseline = 'middle';
            x.font = '600 ' + fs + 'px Caveat, cursive';
            x.fillText(fill(it.c), it.fw / 2, it.ph + (it.py - it.fy) + (it.fh - it.ph - (it.py - it.fy)) / 2);
        }
        x.restore();
    }

    function drawCaption(x, it, W, n) {
        var style = payload.style || 'corners';
        if (style === 'polaroid' && !it.d) return;
        var txt = style === 'polaroid' ? '' : fill(it.c);
        x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = theme.ink;
        var cx = it.fx + it.fw / 2;
        if (txt) {
            var fs = fitText(x, txt, '600 %px Caveat, cursive', Math.round(W * 0.06), n > 1 ? it.fw * 1.04 : Math.max(it.fw, W * 0.6), 14);
            x.fillText(txt, cx, it.capY);
            if (it.d) { x.font = '500 ' + Math.round(fs * 0.5) + 'px "DM Sans", sans-serif'; x.fillStyle = theme.soft; x.fillText(it.d.toUpperCase(), cx, it.capY + fs * 0.75); }
        } else if (it.d) {
            x.font = '500 ' + Math.round(W * 0.026) + 'px "DM Sans", sans-serif'; x.fillStyle = theme.soft;
            x.fillText(it.d.toUpperCase(), cx, it.fy + it.fh + W * 0.04);
        }
        x.restore();
    }

    /** Where a photo stood up from: a cut outline and the shade it left. */
    function drawGhost(x, it) {
        x.save();
        x.translate(it.fx + it.fw / 2, it.fy + it.fh / 2); x.rotate(it.rot); x.translate(-it.fw / 2, -it.fh / 2);
        x.fillStyle = theme.dark ? 'rgba(0,0,0,.28)' : 'rgba(80,50,30,.08)';
        x.fillRect(0, 0, it.fw, it.fh);
        x.setLineDash([it.fw * 0.025, it.fw * 0.018]); x.lineWidth = Math.max(1.5, it.fw * 0.006);
        x.strokeStyle = theme.dark ? 'rgba(255,255,255,.22)' : 'rgba(80,50,30,.25)';
        x.strokeRect(0, 0, it.fw, it.fh);
        x.restore();
    }

    function drawSide(sd, popped) {
        var sz = sideSize(), W = sz.w, H = sz.h, th = theme;
        if (!sd.canvas || sd.canvas.width !== W || sd.canvas.height !== H) sd.canvas = canvas(W, H);
        var x = sd.canvas.getContext('2d');
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.clearRect(0, 0, W, H);
        paper(x, W, H, sd);
        sd.layout = [];
        sd.popped = !!popped;
        x.textAlign = 'center'; x.textBaseline = 'middle';

        if (sd.kind === 'title') {
            x.fillStyle = th.soft;
            x.font = '600 ' + Math.round(H * 0.026) + 'px "DM Sans", sans-serif';
            x.fillText('A PHOTO ALBUM FOR', W / 2, H * 0.3);
            x.fillStyle = th.ink;
            var nm = names.to || 'You';
            var fs = fitText(x, nm, 'italic 600 %px "Playfair Display", serif', Math.round(H * 0.11), W * 0.8, 20);
            x.fillText(nm, W / 2, H * 0.39);
            ornament(x, W / 2, H * 0.47, W * 0.42, th.accent);
            x.fillStyle = th.ink;
            var tl = wrap(x, albumTitle(), W * 0.74);
            x.font = '600 ' + Math.round(H * 0.045) + 'px "Playfair Display", serif';
            tl = wrap(x, albumTitle(), W * 0.74).slice(0, 3);
            tl.forEach(function (l, i) { x.fillText(l, W / 2, H * 0.56 + i * H * 0.055); });
            if (payload.welcome) {
                x.font = '600 ' + Math.round(H * 0.04) + 'px Caveat, cursive'; x.fillStyle = th.soft;
                wrap(x, fill(payload.welcome), W * 0.72).slice(0, 4).forEach(function (l, i) { x.fillText(l, W / 2, H * 0.71 + i * H * 0.045); });
            }
            if (names.from) {
                x.font = '500 ' + Math.round(H * 0.024) + 'px "DM Sans", sans-serif'; x.fillStyle = th.soft;
                x.fillText('made with love by ' + names.from, W / 2, H * 0.9);
            }
            doodle(x, 'spark', W * 0.2, H * 0.17, W * 0.07, th.accent, 0.3);
            doodle(x, 'heartf', W * 0.8, H * 0.2, W * 0.05, th.accent, -0.2);
            if (fs < 0) return;
        } else if (sd.kind === 'chapter') {
            var chn = (payload.chapters || []).filter(function (c) { return (c.photos || []).length || c.title; }).indexOf((payload.chapters || [])[sd.ch]);
            x.fillStyle = th.accent; x.font = '700 ' + Math.round(H * 0.022) + 'px "DM Sans", sans-serif';
            x.fillText('CHAPTER ' + (sd.ch + 1), W / 2, H * 0.085);
            x.fillStyle = th.ink;
            var ct = fill(sd.title) || 'Chapter ' + (sd.ch + 1);
            x.font = '600 ' + Math.round(H * 0.06) + 'px "Playfair Display", serif';
            var cl = wrap(x, ct, W * 0.82).slice(0, 2);
            if (cl.length > 1) x.font = '600 ' + Math.round(H * 0.05) + 'px "Playfair Display", serif';
            cl.forEach(function (l, i) { x.fillText(l, W / 2, H * 0.15 + i * H * 0.058 - (cl.length - 1) * H * 0.02); });
            if (sd.sub) { x.font = '600 ' + Math.round(H * 0.036) + 'px Caveat, cursive'; x.fillStyle = th.soft; x.fillText(fill(sd.sub), W / 2, H * 0.235); }
            if (chn < 0) chn = 0;
        } else if (sd.kind === 'letter') {
            var lx = W * 0.12, lw = W * 0.76, y0 = H * 0.11;
            if (sd.first) {
                x.textAlign = 'left'; x.fillStyle = th.ink;
                x.font = 'italic 600 ' + Math.round(H * 0.045) + 'px "Playfair Display", serif';
                x.fillText('Dear ' + (names.to || 'you') + ',', lx, y0);
                y0 += H * 0.07;
            }
            var size = Math.round(Math.min(H * 0.062, W * 0.06)), lines;
            for (;;) {
                x.font = '600 ' + size + 'px Caveat, cursive';
                lines = wrap(x, sd.text, lw);
                var room = H * (sd.last ? 0.74 : 0.82) - (y0 - H * 0.11);
                if (lines.length * size * 1.18 <= room || size <= 16) break;
                size -= 2;
            }
            x.textAlign = 'left'; x.fillStyle = th.ink;
            // ruled lines under the writing
            x.save(); x.strokeStyle = th.dark ? 'rgba(255,255,255,.08)' : 'rgba(120,80,40,.12)'; x.lineWidth = 1.5;
            for (var ly = y0 + size * 0.55; ly < H * 0.9; ly += size * 1.18) { x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + lw, ly); x.stroke(); }
            x.restore();
            lines.forEach(function (l, i) { x.fillText(l, lx, y0 + i * size * 1.18); });
            if (sd.last && names.from) {
                x.textAlign = 'right'; x.font = 'italic 600 ' + Math.round(H * 0.04) + 'px "Playfair Display", serif';
                x.fillText('— ' + names.from, lx + lw, H * 0.86);
                doodle(x, 'heartf', lx + lw - W * 0.02, H * 0.92, W * 0.04, th.accent, 0.15);
            }
            sd.layout.push({ letter: true, fx: 0, fy: 0, fw: W, fh: H, rot: 0 });
        } else if (sd.kind === 'end') {
            x.fillStyle = th.ink; x.font = 'italic 600 ' + Math.round(H * 0.07) + 'px "Playfair Display", serif';
            x.fillText('To be continued…', W / 2, H * 0.42);
            ornament(x, W / 2, H * 0.5, W * 0.4, th.accent);
            x.font = '600 ' + Math.round(H * 0.04) + 'px Caveat, cursive'; x.fillStyle = th.soft;
            x.fillText('so many pages still to fill, together', W / 2, H * 0.58);
            doodle(x, 'heartf', W / 2, H * 0.7, W * 0.07, th.accent, 0);
        } else if (sd.kind === 'doodle') {
            doodle(x, 'heart', W * 0.5, H * 0.45, W * 0.22, th.accent, -0.1);
            doodle(x, 'star', W * 0.28, H * 0.3, W * 0.1, th.soft, 0.2);
            doodle(x, 'spark', W * 0.72, H * 0.62, W * 0.1, th.soft, 0);
            x.font = '600 ' + Math.round(H * 0.04) + 'px Caveat, cursive'; x.fillStyle = th.soft;
            x.fillText('this page is for the next one', W / 2, H * 0.78);
        }

        if (sd.items && sd.items.length) {
            var placed = placeItems(sd, W, H);
            placed.forEach(function (it) {
                if (popped) drawGhost(x, it); else drawFramed(x, it, it.fx, it.fy, true);
                drawCaption(x, it, W, placed.length);
                sd.layout.push(it);
            });
            if (sd.kind === 'photos' && placed.length === 1) {
                doodle(x, (sd.i % 2) ? 'heart' : 'star', W * (sd.i % 2 ? 0.86 : 0.14), H * 0.07 + W * 0.02, W * 0.05, th.accent, 0.2);
            }
        }
        if (sd.texture) sd.texture.needsUpdate = true;
        else sd.texture = tex(sd.canvas);
    }

    /* ---------------- photos ---------------- */

    /** Pictures are cached by URL: in the builder a slot can change from the sample's photo to theirs. */
    function imgFor(s) { var r = imgs[photos[s]]; return r && r.ok ? r.img : null; }
    function needImg(s, then) {
        var url = photos[s];
        if (!url) return;
        var r = imgs[url];
        if (r) { if (r.ok) then(); else r.wait.push(then); return; }
        r = imgs[url] = { ok: false, wait: [then], img: new Image() };
        if (/^https?:/i.test(url) && url.indexOf(location.origin) !== 0) r.img.crossOrigin = 'anonymous';
        r.img.decoding = 'async';
        r.img.onload = function () { r.ok = true; var q = r.wait; r.wait = []; q.forEach(function (f) { f(); }); };
        r.img.onerror = function () { r.failed = true; };
        r.img.src = url;
    }

    /* ---------------- the table, the light, the air ---------------- */

    function tableCanvas() {
        var c = canvas(1024, 1024), x = c.getContext('2d'), kind = theme.table;
        var base = { wood: ['#6B4128', '#3E2416'], linen: ['#E9D9D2', '#BFA49C'], dark: ['#262B45', '#0F1226'], marble: ['#EFE9E1', '#C9BFB3'] }[kind] || ['#6B4128', '#3E2416'];
        x.fillStyle = base[0]; x.fillRect(0, 0, 1024, 1024);
        if (kind === 'wood') {
            for (var p = 0; p < 6; p++) {
                x.fillStyle = mix(base[0], base[1], 0.15 + (p % 3) * 0.18); x.fillRect(0, p * 171, 1024, 168);
                x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, p * 171 + 168, 1024, 3);
                for (var g = 0; g < 26; g++) {
                    x.strokeStyle = 'rgba(30,14,6,' + (0.05 + Math.random() * 0.1) + ')'; x.lineWidth = 1 + Math.random() * 2.5;
                    var yy = p * 171 + Math.random() * 168, amp = 2 + Math.random() * 6, ph = Math.random() * 6;
                    x.beginPath();
                    for (var xx = 0; xx <= 1024; xx += 16) x[xx ? 'lineTo' : 'moveTo'](xx, yy + Math.sin(xx * 0.008 + ph) * amp);
                    x.stroke();
                }
            }
        } else if (kind === 'marble') {
            for (var v = 0; v < 18; v++) {
                x.strokeStyle = 'rgba(120,100,90,' + (0.05 + Math.random() * 0.12) + ')'; x.lineWidth = 0.6 + Math.random() * 2.2;
                var mx = Math.random() * 1024, my = 0;
                x.beginPath(); x.moveTo(mx, my);
                while (my < 1024) { mx += (Math.random() - 0.4) * 60; my += 20 + Math.random() * 40; x.lineTo(mx, my); }
                x.stroke();
            }
        } else {
            x.globalAlpha = kind === 'dark' ? 0.08 : 0.1;
            for (var l = 0; l < 1024; l += 3) { x.fillStyle = l % 6 ? '#000' : '#fff'; x.fillRect(0, l, 1024, 1); x.fillRect(l, 0, 1, 1024); }
            x.globalAlpha = 1;
        }
        x.save(); x.globalAlpha = 0.12; x.globalCompositeOperation = 'multiply'; x.fillStyle = x.createPattern(grain(), 'repeat'); x.fillRect(0, 0, 1024, 1024); x.restore();
        // lamp light pooled on the middle, fading into the room
        var lg = x.createRadialGradient(512, 470, 40, 512, 512, 520);
        lg.addColorStop(0, 'rgba(255,236,200,.28)'); lg.addColorStop(0.45, 'rgba(255,236,200,0)'); lg.addColorStop(1, 'rgba(0,0,0,.6)');
        x.fillStyle = lg; x.fillRect(0, 0, 1024, 1024);
        // and an alpha fade at the edge so the table melts into the background
        x.globalCompositeOperation = 'destination-in';
        var fg = x.createRadialGradient(512, 512, 260, 512, 512, 512);
        fg.addColorStop(0, 'rgba(0,0,0,1)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = fg; x.fillRect(0, 0, 1024, 1024);
        return c;
    }

    function softDot(size, stops) {
        var c = canvas(size, size), x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
        x.fillStyle = g; x.fillRect(0, 0, size, size);
        return tex(c);
    }

    function buildRoom() {
        if (table) { scene.remove(table); table.geometry.dispose(); table.material.map.dispose(); table.material.dispose(); }
        var tm = new T.MeshBasicMaterial({ map: tex(tableCanvas()), transparent: true, depthWrite: false });
        table = new T.Mesh(new T.PlaneGeometry(9, 9), tm);
        table.rotation.x = -PI / 2;
        table.position.y = -0.002;
        table.renderOrder = -2;
        scene.add(table);
        d.documentElement.style.setProperty('--al-bg1', theme.bg[0]);
        d.documentElement.style.setProperty('--al-bg2', theme.bg[1]);
        d.documentElement.style.setProperty('--al-accent', theme.foil);

        if (bokeh) { scene.remove(bokeh); bokeh.geometry.dispose(); bokeh = null; }
        if (S.tier > 1) {
            var n = 46, arr = new Float32Array(n * 3);
            for (var i = 0; i < n; i++) {
                var a = Math.random() * PI * 2, r = 1.6 + Math.random() * 2.6;
                arr[i * 3] = Math.cos(a) * r; arr[i * 3 + 1] = 0.5 + Math.random() * 2.4; arr[i * 3 + 2] = Math.sin(a) * r - 1.2;
            }
            var g = new T.BufferGeometry();
            g.setAttribute('position', new T.BufferAttribute(arr, 3));
            var tint = theme.dark ? 'rgba(255,226,160,1)' : 'rgba(255,214,170,1)';
            bokeh = new T.Points(g, new T.PointsMaterial({ map: softDot(64, [[0, tint], [0.4, 'rgba(255,214,170,.35)'], [1, 'rgba(255,214,170,0)']]), size: 0.16, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending }));
            bokeh.frustumCulled = false;
            scene.add(bokeh);
        }
    }

    /** Two of their own prints lying loose on the table beside the album. */
    function buildLoose() {
        loose.forEach(function (m) { book.remove(m); m.geometry.dispose(); if (m.material.uniforms) m.material.uniforms.uMap.value.dispose(); m.material.dispose(); });
        loose = [];
        if (S.tier < 2) return;
        var pick = [];
        (payload.chapters || []).forEach(function (c) { (c.photos || []).forEach(function (p) { if (photos[p.s]) pick.push(p); }); });
        if (pick.length < 4) return;
        [[pick[pick.length - 1], -1], [pick[Math.floor(pick.length / 2)], 1]].forEach(function (o, k) {
            var p = o[0], a = p.a || 1.33, fw = 0.5, c = canvas(360, Math.round(360 * (0.3 + 0.88 / a)));
            var mesh = new T.Mesh(new T.PlaneGeometry(fw, fw * c.height / c.width), litMat(tex(c), { gloss: 0.12 }));
            mesh.rotation.x = -PI / 2;
            mesh.rotation.z = k ? -0.5 : 0.62;
            // beside the open album, out of the way of the pages
            if (S.tall) mesh.position.set(k ? 1.42 : -1.4, 0.003, k ? -0.32 : 0.3);
            else mesh.position.set(k ? 1.6 : -1.6, 0.003, k ? 0.32 : -0.28);
            book.add(mesh);
            loose.push(mesh);
            needImg(p.s, function () {
                var x = c.getContext('2d'), W = c.width, H = c.height;
                x.fillStyle = '#FFFDF8'; x.fillRect(0, 0, W, H);
                drawPhoto(x, imgFor(p.s), a, W * 0.06, W * 0.06, W * 0.88, W * 0.88 / a);
                if (p.c) {
                    x.fillStyle = '#3A2E28'; x.textAlign = 'center'; x.textBaseline = 'middle';
                    fitText(x, fill(p.c), '600 %px Caveat, cursive', 30, W * 0.86, 12);
                    x.fillText(fill(p.c), W / 2, W * 0.06 + W * 0.88 / a + (H - W * 0.06 - W * 0.88 / a) / 2);
                }
                mesh.material.uniforms.uMap.value.needsUpdate = true;
            });
        });
    }

    /* ---------------- covers ---------------- */

    function leather(x, W, H, col, col2) {
        var g = x.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, col); g.addColorStop(1, col2);
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.save(); x.globalAlpha = 0.22; x.globalCompositeOperation = 'overlay';
        x.fillStyle = x.createPattern(grain(), 'repeat'); x.fillRect(0, 0, W, H);
        x.restore();
        // pebbled grain
        x.save(); x.globalAlpha = 0.07;
        for (var i = 0; i < 2200; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.beginPath(); x.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 2.4, 0, PI * 2); x.fill(); }
        x.restore();
    }

    function coverPattern(x, W, H, col) {
        var p = theme.pattern;
        x.save(); x.strokeStyle = col; x.fillStyle = col;
        if (p === 'stitch' || p === 'plain') {
            x.setLineDash([W * 0.018, W * 0.012]); x.lineWidth = W * 0.006; x.globalAlpha = 0.6;
            x.strokeRect(W * 0.05, H * 0.04, W * 0.9, H * 0.92);
        } else if (p === 'hearts') {
            x.globalAlpha = 0.16;
            for (var r = 0; r < 9; r++) for (var c = 0; c < 6; c++) { heartPath(x, (c + (r % 2) * 0.5) * W / 5.5, r * H / 8.2, W * 0.04); x.fill(); }
        } else if (p === 'stars') {
            x.globalAlpha = 0.28;
            for (var s = 0; s < 70; s++) { starPath(x, Math.random() * W, Math.random() * H, W * (0.004 + Math.random() * 0.012)); x.fill(); }
        } else if (p === 'mandala') {
            x.globalAlpha = 0.18; x.lineWidth = W * 0.004;
            for (var ring = 1; ring <= 5; ring++) {
                x.beginPath(); x.arc(W / 2, H * 0.52, W * 0.09 * ring, 0, PI * 2); x.stroke();
                for (var k = 0; k < 12 + ring * 4; k++) {
                    var a = k / (12 + ring * 4) * PI * 2, rr = W * 0.09 * ring;
                    x.beginPath(); x.arc(W / 2 + Math.cos(a) * rr, H * 0.52 + Math.sin(a) * rr, W * 0.012 * ring * 0.6, 0, PI * 2); x.stroke();
                }
            }
        }
        x.restore();
    }

    /** The foil, as a mask: alpha = foil, red channel = a bevel for the sheen. */
    function foilCanvas(W, H) {
        var c = canvas(W, H), x = c.getContext('2d'), th = theme;
        var text = function (str, font, y, maxW) {
            x.font = font; var lines = wrap(x, str, maxW).slice(0, 3);
            lines.forEach(function (l, i) {
                var yy = y + (i - (lines.length - 1) / 2) * parseFloat(font.match(/(\d+)px/)[1]) * 1.08;
                x.fillStyle = 'rgb(90,0,0)'; x.fillText(l, W / 2 + W * 0.003, yy + W * 0.003);
                x.fillStyle = 'rgb(255,0,0)'; x.fillText(l, W / 2 - W * 0.002, yy - W * 0.002);
                x.fillStyle = 'rgb(170,0,0)'; x.fillText(l, W / 2, yy);
            });
            return lines.length;
        };
        x.textAlign = 'center'; x.textBaseline = 'middle';
        // frame
        x.strokeStyle = 'rgb(180,0,0)'; x.lineWidth = W * 0.008;
        x.strokeRect(W * 0.08, H * 0.065, W * 0.84, H * 0.87);
        x.lineWidth = W * 0.003; x.strokeRect(W * 0.1, H * 0.08, W * 0.8, H * 0.84);
        [[0.1, 0.08], [0.9, 0.08], [0.1, 0.92], [0.9, 0.92]].forEach(function (q) {
            x.fillStyle = 'rgb(200,0,0)'; starPath(x, W * q[0], H * q[1], W * 0.025); x.fill();
        });
        x.font = '700 ' + Math.round(H * 0.026) + 'px "DM Sans", sans-serif';
        x.fillStyle = 'rgb(200,0,0)';
        x.fillText('OUR PHOTO ALBUM', W / 2, H * 0.2);
        heartPath(x, W / 2, H * 0.34, W * 0.1); x.fillStyle = 'rgb(220,0,0)'; x.fill();
        var size = fitText(x, albumTitle(), '600 %px "Playfair Display", serif', Math.round(H * 0.085), W * 1.4, 26);
        text(albumTitle(), '600 ' + size + 'px "Playfair Display", serif', H * 0.52, W * 0.72);
        x.font = 'italic 500 ' + Math.round(H * 0.034) + 'px "Playfair Display", serif';
        var forLine = names.to ? 'for ' + names.to : '';
        if (forLine) text(forLine, x.font, H * 0.7, W * 0.7);
        ornament(x, W / 2, H * 0.79, W * 0.34, 'rgb(190,0,0)');
        if (!th) return c;
        return c;
    }

    function endpaper(W, H, inside) {
        var c = canvas(W, H), x = c.getContext('2d'), th = theme;
        x.fillStyle = th.end; x.fillRect(0, 0, W, H);
        x.save(); x.globalAlpha = 0.14; x.fillStyle = th.foil;
        for (var r = 0; r < 14; r++) for (var k = 0; k < 10; k++) {
            var cx = (k + (r % 2) * 0.5) * W / 9, cy = r * H / 13;
            if ((r + k) % 3) { heartPath(x, cx, cy, W * 0.025); x.fill(); } else { starPath(x, cx, cy, W * 0.014); x.fill(); }
        }
        x.restore();
        if (inside) {
            // a bookplate
            var bw = W * 0.62, bh = H * 0.36, bx = (W - bw) / 2, by = H * 0.32;
            x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = W * 0.03; x.fillStyle = th.dark ? '#F3ECDA' : th.paper; x.fillRect(bx, by, bw, bh); x.restore();
            x.strokeStyle = th.dark ? th.cover : th.accent; x.lineWidth = W * 0.004; x.strokeRect(bx + W * 0.02, by + W * 0.02, bw - W * 0.04, bh - W * 0.04);
            x.textAlign = 'center'; x.textBaseline = 'middle';
            var ink = th.dark ? '#2B2620' : th.ink;
            x.fillStyle = ink; x.font = '700 ' + Math.round(H * 0.02) + 'px "DM Sans", sans-serif';
            x.fillText(inside === 'end' ? 'THE LAST PAGE' : 'THIS ALBUM BELONGS TO', W / 2, by + bh * 0.22);
            x.font = 'italic 600 ' + Math.round(H * 0.06) + 'px "Playfair Display", serif';
            var who = inside === 'end' ? 'with love' : (names.to || 'You');
            fitText(x, who, 'italic 600 %px "Playfair Display", serif', Math.round(H * 0.06), bw * 0.85, 18);
            x.fillText(who, W / 2, by + bh * 0.48);
            x.font = '600 ' + Math.round(H * 0.034) + 'px Caveat, cursive';
            x.fillText(inside === 'end' ? (names.from ? names.from + ' ♡' : '♡') : (names.from ? 'from ' + names.from + ', with all my heart' : 'with all my heart'), W / 2, by + bh * 0.74);
        }
        return c;
    }

    function disposeObj(o) {
        o.traverse(function (m) {
            if (m.geometry) m.geometry.dispose();
            var mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
            mats.forEach(function (mt) {
                if (mt.uniforms && mt.uniforms.uMap && mt.uniforms.uMap.value) mt.uniforms.uMap.value.dispose();
                if (mt.map) mt.map.dispose();
                mt.dispose();
            });
        });
    }

    function buildCovers() {
        if (cover) { book.remove(cover.pivot); disposeObj(cover.pivot); }
        if (back) { book.remove(back); disposeObj(back); }
        var th = theme;
        var cw = K.PW + K.OVER, cl = PL + K.OVER * 2;

        // front cover: art on top, endpaper inside
        var art = canvas(S.tall ? Math.round(1024 * cl / cw) : 1024, S.tall ? 1024 : Math.round(1024 * cl / cw)), ax = art.getContext('2d');
        leather(ax, art.width, art.height, th.cover, th.cover2);
        coverPattern(ax, art.width, art.height, th.foil);
        // the cover's pressed panel
        ax.save(); ax.globalAlpha = 0.18; ax.fillStyle = '#000';
        ax.fillRect(art.width * 0.06, art.height * 0.05, art.width * 0.88, art.height * 0.9); ax.restore();
        var foilC = S.tall ? foilCanvas(Math.round(768 * cl / cw), 768) : foilCanvas(768, Math.round(768 * cl / cw));
        var inside = endpaper(S.tall ? Math.round(1024 * cl / cw) : 1024, S.tall ? 1024 : Math.round(1024 * cl / cw), 'front');
        var side = flatTex(th.cover2);
        var edgeMat = litMat(side, { gloss: 0.02 });
        var topMat = litMat(tex(art), { gloss: 0.16 }), botMat = litMat(tex(inside), { gloss: 0.02 });
        // Box faces: +x,-x,+y,-y,+z,-z. Top art must read upright for the camera; box uvs on +y run (x, -z).
        var geo = new T.BoxGeometry(cw, K.CT, cl);
        fixBoxUv(geo);
        var board = new T.Mesh(geo, [edgeMat, edgeMat, topMat, botMat, edgeMat, edgeMat]);
        board.position.set(cw / 2, K.CT / 2, 0);
        var fgeo = new T.PlaneGeometry(cw, cl), fuv = fgeo.attributes.uv, fpos = fgeo.attributes.position;
        for (var fi = 0; fi < fuv.count; fi++) {
            var fu = fpos.getX(fi) / cw + 0.5, fv = 0.5 + fpos.getY(fi) / cl;
            if (S.tall) fuv.setXY(fi, fv, 1 - fu); else fuv.setXY(fi, fu, fv);
        }
        var foil = new T.Mesh(fgeo, new T.ShaderMaterial({
            uniforms: { uMap: { value: tex(foilC) }, uL: { value: LIGHT }, uA: { value: new T.Vector3().fromArray(rgb(th.foil)) }, uB: { value: new T.Vector3().fromArray(rgb(th.foilDeep)) }, uTime: { value: 0 } },
            vertexShader: LIT_VS, fragmentShader: FOIL_FS, transparent: true, depthWrite: false
        }));
        foil.rotation.x = -PI / 2;
        foil.position.set(cw / 2, K.CT + 0.0015, 0);
        var pivot = new T.Group();
        pivot.add(board); pivot.add(foil);
        book.add(pivot);
        cover = { pivot: pivot, foil: foil, t: S.cur > 0 ? 1 : 0, target: S.cur > 0 ? 1 : 0, from: 0, at: 0 };
        // the inside endpaper of the back cover shows once every page is turned
        var backIn = endpaper(inside.width, inside.height, 'end');
        var bgeo = new T.BoxGeometry(cw, K.CT, cl);
        fixBoxUv(bgeo);
        back = new T.Mesh(bgeo, [edgeMat, edgeMat, litMat(tex(backIn), { gloss: 0.02 }), edgeMat, edgeMat, edgeMat]);
        back.position.set(cw / 2 - 0.004, K.CT / 2, 0);
        book.add(back);
        // spine
        var sp = new T.Mesh(new T.BoxGeometry(0.03, K.CT * 1.2, cl), edgeMat);
        sp.position.set(0, K.CT * 0.6, 0);
        back.add(sp); sp.position.x = -(cw / 2 - 0.004);
    }
    /** Box uvs so the +y and -y faces read as the camera sees them (tall mode turns the art itself). */
    function fixBoxUv(geo) {
        var uv = geo.attributes.uv, pos = geo.attributes.position, half = geo.parameters;
        for (var i = 0; i < uv.count; i++) {
            var y = pos.getY(i);
            if (Math.abs(Math.abs(y) - half.height / 2) < 1e-6 && Math.abs(geo.attributes.normal.getY(i)) > 0.9) {
                var u = pos.getX(i) / half.width + 0.5, v = 0.5 - pos.getZ(i) / half.depth;
                if (S.tall) uv.setXY(i, v, y > 0 ? 1 - u : u);
                else uv.setXY(i, y > 0 ? u : 1 - u, v);
            }
        }
        uv.needsUpdate = true;
    }

    /* ---------------- sheets ---------------- */

    function pageGeo() {
        var segU = S.tier > 1 ? 40 : 26, segV = S.tier > 1 ? 10 : 6;
        var g = new T.BufferGeometry(), pos = [], uvs = [], idx = [];
        for (var j = 0; j <= segV; j++) for (var i = 0; i <= segU; i++) { pos.push(0, 0, 0); uvs.push(i / segU, j / segV); }
        for (var jj = 0; jj < segV; jj++) for (var ii = 0; ii < segU; ii++) {
            var a = jj * (segU + 1) + ii, b = a + 1, c = a + segU + 1, e = c + 1;
            // counter-clockwise from above, so the front (recto) faces up before it turns
            idx.push(a, c, b, b, c, e);
        }
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
        g.setIndex(idx);
        return g;
    }
    var GEO = null;

    function buildSheets() {
        sheets.forEach(function (sh) { book.remove(sh.mesh); sh.mesh.material.dispose(); });
        sides.forEach(function (sd) { if (sd.texture) sd.texture.dispose(); sd.texture = null; sd.canvas = null; });
        if (GEO) GEO.dispose();
        GEO = pageGeo();
        sides = paginate();
        sheets = [];
        var blank = new T.Vector3().fromArray(rgb(theme.paper));
        for (var k = 0; k < sides.length / 2; k++) {
            var m = new T.ShaderMaterial({
                uniforms: {
                    uT: { value: 0 }, uCurl: { value: 1.05 }, uPW: { value: K.PW }, uPL: { value: PL }, uH0: { value: 0 }, uH1: { value: 0 },
                    uF: { value: null }, uB: { value: null }, uHasF: { value: 0 }, uHasB: { value: 0 }, uTall: { value: S.tall ? 1 : 0 },
                    uL: { value: LIGHT }, uShade: { value: 0 }, uBlank: { value: blank }, uDark: { value: theme.dark ? 1 : 0 }
                },
                vertexShader: PAGE_VS, fragmentShader: PAGE_FS, side: T.DoubleSide
            });
            var mesh = new T.Mesh(GEO, m);
            mesh.frustumCulled = false;
            book.add(mesh);
            sheets.push({ k: k, mesh: mesh, t: 0, target: 0, from: 0, at: 0, dur: 0.9, front: sides[k * 2], backSide: sides[k * 2 + 1] });
        }
        S.cur = Math.min(S.cur, sheets.length + 1);
        sheets.forEach(function (sh, k) { sh.t = sh.target = (k + 1) < S.cur ? 1 : 0; });
        if (cover) cover.t = cover.target = S.cur > 0 ? 1 : 0;

        // stacks: the page block under the top sheet on each side
        [stackL, stackR].forEach(function (s) { if (s) { book.remove(s); disposeObj(s); } });
        var ec = canvas(64, 64), ex = ec.getContext('2d');
        ex.fillStyle = theme.dark ? '#2A2A33' : '#F3EBDD'; ex.fillRect(0, 0, 64, 64);
        ex.fillStyle = theme.dark ? 'rgba(255,255,255,.08)' : 'rgba(120,90,60,.22)';
        for (var y = 0; y < 64; y += 4) ex.fillRect(0, y, 64, 1);
        var edgeT = tex(ec), topT = flatTex(theme.paper2);
        var mk = function () {
            var g = new T.BoxGeometry(K.PW - 0.008, 1, PL - 0.006);
            var em = litMat(edgeT, { gloss: 0 }), tm = litMat(topT, { gloss: 0 });
            var b = new T.Mesh(g, [em, em, tm, tm, em, em]);
            book.add(b);
            return b;
        };
        stackL = mk(); stackR = mk();
        assignTextures(true);
        buildLoose();
    }

    function sideAt(sheetIdx, back) { var sh = sheets[sheetIdx]; return sh ? (back ? sh.backSide : sh.front) : null; }

    /** Draw the sides that can be seen soon; drop the far ones. */
    function assignTextures(force) {
        var lo = Math.max(0, S.cur - 3), hi = Math.min(sheets.length - 1, S.cur + 2);
        sheets.forEach(function (sh, k) {
            var near = k >= lo && k <= hi, u = sh.mesh.material.uniforms;
            [['front', 'uF', 'uHasF'], ['backSide', 'uB', 'uHasB']].forEach(function (f) {
                var sd = sh[f[0]];
                if (near) {
                    if (!sd.texture || force) {
                        drawSide(sd, false);
                        (sd.items || []).forEach(function (it) {
                            needImg(it.s, function () { if (sd.texture && !sd.popped) drawSide(sd, false); else if (sd.texture && sd.popped) drawSide(sd, true); refreshCards(sd); });
                        });
                    }
                    u[f[1]].value = sd.texture; u[f[2]].value = 1;
                } else if (sd.texture && (k < lo - 2 || k > hi + 2)) {
                    sd.texture.dispose(); sd.texture = null; sd.canvas = null;
                    u[f[1]].value = null; u[f[2]].value = 0;
                }
            });
        });
    }

    /* ---------------- where everything sits ---------------- */

    function layoutBook() {
        var n = sheets.length, DT = K.DT, base = K.CT;
        var rightBelow = function (k) { var c = 0; for (var j = k + 1; j < n; j++) if (sheets[j].target === 0) c++; return c; };
        var leftBelow = function (k) { var c = 0; for (var j = 0; j < k; j++) if (sheets[j].target === 1) c++; return c; };
        var topR = -1, topL = -1, nR = 0, nL = 0;
        sheets.forEach(function (sh, k) {
            if (sh.t <= 0 && sh.target === 0) { nR++; if (topR < 0) topR = k; }
            if (sh.t >= 1 && sh.target === 1) { nL++; topL = k; }
        });
        var closed = cover.t < 1;
        sheets.forEach(function (sh, k) {
            var u = sh.mesh.material.uniforms;
            var h0 = base + (rightBelow(k) + 1) * DT, h1 = base + (leftBelow(k) + 1) * DT;
            u.uT.value = sh.t; u.uH0.value = h0; u.uH1.value = h1;
            var moving = (sh.t > 0 && sh.t < 1) || sh.t !== sh.target;
            sh.mesh.visible = moving || k === topR || k === topL;
            sh.mesh.renderOrder = moving ? 2 : 1;
            u.uShade.value = 0;
        });
        // the shadow a turning page throws on the page it uncovers
        var mv = sheets.filter(function (sh) { return sh.t > 0 && sh.t < 1; });
        if (mv.length) {
            var t = mv[0].t, s = Math.sin(PI * t);
            if (t < 0.5 && topR >= 0) { sheets[topR].mesh.material.uniforms.uShade.value = 0.42 * s; }
            if (t >= 0.5 && topL >= 0) { sheets[topL].mesh.material.uniforms.uShade.value = 0.42 * s; }
        }
        var hR = Math.max(0, nR - 1) * DT, hL = Math.max(0, nL - 1) * DT;
        stackR.visible = nR > 1; stackL.visible = nL > 1;
        stackR.scale.y = Math.max(hR, 0.0001); stackR.position.set(K.PW / 2, base + hR / 2, 0);
        stackL.scale.y = Math.max(hL, 0.0001); stackL.position.set(-K.PW / 2, base + hL / 2, 0);
        // front cover: shut on top of the block, or open flat on the left
        var allH = base + nR * DT + 0.002 + mv.length * DT;
        var ct = cover.t, ang = PI * easeInOut(ct);
        // the cover flips over to the left about the spine and ends face down on the table
        cover.pivot.rotation.z = ang;
        cover.pivot.position.y = allH + (K.CT - allH) * easeInOut(ct) + Math.sin(PI * ct) * 0.03;
        if (closed) cover.pivot.visible = true;
    }

    function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

    /* ---------------- turning ---------------- */

    function busyTurning() { return cover.t > 0 && cover.t < 1 || sheets.some(function (s) { return s.t > 0 && s.t < 1; }); }
    function maxCur() { return sheets.length + 1; }

    function turn(dir, quick) {
        var to = S.cur + dir;
        if (to < 0 || to > maxCur()) return false;
        foldCards(function () {
            if (dir > 0) {
                if (S.cur === 0) { cover.from = cover.t; cover.target = 1; cover.at = S.time; cover.dur = quick ? 0.4 : 1.25; }
                else { var sh = sheets[S.cur - 1]; sh.from = sh.t; sh.target = 1; sh.at = S.time; sh.dur = quick ? 0.42 : 0.95; }
            } else {
                if (S.cur === 1) { cover.from = cover.t; cover.target = 0; cover.at = S.time; cover.dur = quick ? 0.4 : 1.1; }
                else { var sb = sheets[S.cur - 2]; sb.from = sb.t; sb.target = 0; sb.at = S.time; sb.dur = quick ? 0.42 : 0.95; }
            }
            S.cur = to;
            assignTextures(false);
            swish(quick ? 0.4 : 1);
            paintHud();
        }, quick);
        return true;
    }

    /** Go straight to a spread, riffling through what is in between. */
    function goTo(cur, instant) {
        cur = Math.max(0, Math.min(maxCur(), cur));
        if (cur === S.cur && !instant) return;
        var old = S.cur;
        S.cur = cur;
        clearCards();
        var gap = 0;
        var step = function (o, target) {
            if (o.target === target && (o.t === target)) return;
            if (instant) { o.t = o.target = target; return; }
            o.from = o.t; o.target = target; o.at = S.time + gap; o.dur = 0.5; gap += 0.07;
        };
        step(cover, cur > 0 ? 1 : 0);
        if (cur < old) { for (var k = sheets.length - 1; k >= 0; k--) step(sheets[k], (k + 1) < cur ? 1 : 0); }
        else sheets.forEach(function (sh, k) { step(sh, (k + 1) < cur ? 1 : 0); });
        assignTextures(false);
        if (!instant) swish(0.6);
        paintHud();
    }

    function stepAnim(o, now) {
        if (o.t === o.target || o.grab) return false;
        var k = (now - o.at) / (o.dur || 0.9);
        if (k < 0) return true;
        if (k >= 1) { o.t = o.target; return true; }
        var e = easeInOut(k);
        o.t = o.from + (o.target - o.from) * e;
        return true;
    }

    /* ---------------- pop-up photos (3D mode) ---------------- */

    /** A canvas point on the visible side -> a point on the book (x, z). */
    function canvasToLocal(isRight, cx, cy) {
        if (!S.tall) return isRight ? { x: cx * K.PW, z: (cy - 0.5) * PL } : { x: -(1 - cx) * K.PW, z: (cy - 0.5) * PL };
        return isRight ? { x: cy * K.PW, z: (0.5 - cx) * PL } : { x: -(1 - cy) * K.PW, z: (0.5 - cx) * PL };
    }
    function localToCanvas(isRight, x, z) {
        if (!S.tall) return isRight ? { cx: x / K.PW, cy: z / PL + 0.5 } : { cx: 1 + x / K.PW, cy: z / PL + 0.5 };
        return isRight ? { cx: 0.5 - z / PL, cy: x / K.PW } : { cx: 0.5 - z / PL, cy: 1 + x / K.PW };
    }

    var cardShadowTex = null;
    function makeCard(sd, it, isRight, h, idx) {
        var sz = sideSize(), W = sz.w, H = sz.h;
        var c = canvas(Math.min(640, Math.round(it.fw)), Math.max(8, Math.round(Math.min(640, Math.round(it.fw)) * it.fh / it.fw)));
        var x = c.getContext('2d'), sc = c.width / it.fw;
        x.scale(sc, sc);
        var one = { s: it.s, a: it.a, c: it.c, rot: 0, fx: 0, fy: 0, fw: it.fw, fh: it.fh, px: it.px - it.fx, py: it.py - it.fy, pw: it.pw, ph: it.ph };
        drawFramed(x, one, 0, 0, false);
        // corners: of the frame, unrotated (the card stands straight; small tilt goes to its yaw)
        var bl = canvasToLocal(isRight, it.fx / W, (it.fy + it.fh) / H), br = canvasToLocal(isRight, (it.fx + it.fw) / W, (it.fy + it.fh) / H), tl = canvasToLocal(isRight, it.fx / W, it.fy / H);
        var X = new T.Vector3(br.x - bl.x, 0, br.z - bl.z), wLen = X.length(); X.normalize();
        var Y = new T.Vector3(tl.x - bl.x, 0, tl.z - bl.z), hLen = Y.length(); Y.normalize();
        var geo = new T.PlaneGeometry(wLen, hLen);
        geo.translate(0, hLen / 2, 0);
        var front = new T.Mesh(geo, litMat(tex(c), { gloss: 0.22, lamp: 0.6 }));
        var backM = new T.Mesh(geo, litMat(flatTex('#F4EFE6'), { gloss: 0.02, lamp: 0.6 }));
        backM.rotation.y = PI;
        var g = new T.Group();
        g.add(front); g.add(backM);
        if (!cardShadowTex) cardShadowTex = softDot(128, [[0, 'rgba(0,0,0,.55)'], [0.6, 'rgba(0,0,0,.2)'], [1, 'rgba(0,0,0,0)']]);
        var shm = new T.Mesh(new T.PlaneGeometry(wLen * 1.15, hLen), new T.MeshBasicMaterial({ map: cardShadowTex, transparent: true, depthWrite: false, opacity: 0 }));
        shm.rotation.x = -PI / 2;
        var holder = new T.Group();
        holder.add(shm);
        book.add(g); book.add(holder);
        var mid = { x: (bl.x + br.x) / 2, z: (bl.z + br.z) / 2 };
        var depth = (it.fy + it.fh) / H; // nearer the bottom of the page = nearer the viewer
        return {
            g: g, front: front, shadow: shm, holder: holder, X: X, Y: Y, mid: mid, h: h, hLen: hLen, sd: sd, it: it,
            a: 0, aT: 0.62 + (1 - depth) * 0.6, delay: idx * 0.09, at: S.time, phase: Math.random() * 6, canvas: c
        };
    }

    function placeCard(cd) {
        var up = new T.Vector3(0, 1, 0), a = cd.a + (cd.a > 0.05 ? Math.sin(S.time * 1.1 + cd.phase) * 0.025 : 0);
        var Y2 = cd.Y.clone().multiplyScalar(Math.cos(a)).add(up.clone().multiplyScalar(Math.sin(a)));
        var Z2 = new T.Vector3().crossVectors(cd.X, Y2);
        var m = new T.Matrix4().makeBasis(cd.X, Y2, Z2);
        cd.g.quaternion.setFromRotationMatrix(m);
        cd.g.position.set(cd.mid.x, cd.h + 0.004 + Math.sin(a) * 0.002, cd.mid.z);
        var s = Math.sin(a);
        cd.shadow.material.opacity = 0.55 * s;
        var len = cd.hLen * (0.25 + 0.55 * s);
        cd.shadow.scale.set(1, len / cd.hLen, 1);
        cd.holder.position.set(cd.mid.x + cd.Y.x * len * 0.5, cd.h + 0.002, cd.mid.z + cd.Y.z * len * 0.5);
        cd.holder.rotation.y = Math.atan2(cd.X.z, cd.X.x) * -1;
        cd.holder.visible = s > 0.02;
    }

    function clearCards() {
        cards.forEach(function (cd) { book.remove(cd.g); book.remove(cd.holder); disposeObj(cd.g); cd.shadow.geometry.dispose(); cd.shadow.material.dispose(); });
        cards = [];
        sides.forEach(function (sd) { if (sd.popped && sd.texture) drawSide(sd, false); });
    }

    /** Stand the open pages' photos up, once the spread is still. */
    function raiseCards() {
        if (!S.pop || cards.length || busyTurning() || S.cur < 1 || S.mode !== 'read') return;
        var list = [];
        var right = S.cur <= sheets.length ? sideAt(S.cur - 1, false) : null, left = S.cur >= 2 ? sideAt(S.cur - 2, true) : null;
        var topR = layoutTops();
        [[left, false, topR.hL], [right, true, topR.hR]].forEach(function (o) {
            var sd = o[0];
            if (!sd || !sd.texture || !(sd.items || []).length) return;
            if (!(sd.items || []).every(function (it) { return imgFor(it.s); })) return;
            drawSide(sd, true);
            sd.layout.forEach(function (it) { if (!it.letter) list.push(makeCard(sd, it, o[1], o[2], list.length)); });
        });
        cards = list;
        if (list.length) chime();
    }
    function layoutTops() {
        var nR = 0, nL = 0;
        sheets.forEach(function (sh) { if (sh.t <= 0) nR++; else if (sh.t >= 1) nL++; });
        return { hR: K.CT + nR * K.DT, hL: K.CT + nL * K.DT };
    }
    function refreshCards(sd) {
        cards.forEach(function (cd) {
            if (cd.sd !== sd) return;
            var x = cd.canvas.getContext('2d'), it = cd.it, sc = cd.canvas.width / it.fw;
            x.setTransform(sc, 0, 0, sc, 0, 0);
            drawFramed(x, { s: it.s, a: it.a, c: it.c, rot: 0, fx: 0, fy: 0, fw: it.fw, fh: it.fh, px: it.px - it.fx, py: it.py - it.fy, pw: it.pw, ph: it.ph }, 0, 0, false);
            cd.front.material.uniforms.uMap.value.needsUpdate = true;
        });
    }

    /** Lay the cards back down before a page moves. */
    function foldCards(then, quick) {
        if (!cards.length) { then(); return; }
        cards.forEach(function (cd) { cd.aT = 0; cd.at = S.time; cd.delay = 0; });
        // on the album's own clock, so a recording steps through it too
        if (S.fold) return;
        S.fold = { at: S.time + (quick ? 0.12 : 0.26), fn: function () { clearCards(); then(); } };
    }

    function stepCards(dt) {
        cards.forEach(function (cd) {
            if (S.time < cd.at + cd.delay) { placeCard(cd); return; }
            var k = cd.aT > cd.a ? 4.2 : 12;
            cd.a += (cd.aT - cd.a) * Math.min(1, dt * k);
            // a small overshoot as it stands
            if (cd.aT > 0 && !cd.bounced && cd.a > cd.aT * 0.96) { cd.bounced = true; cd.a = cd.aT * 1.06; }
            placeCard(cd);
        });
    }

    /* ---------------- hearts ---------------- */

    function burst(n, at) {
        if (!heartMat) {
            var c = canvas(64, 64), x = c.getContext('2d');
            x.fillStyle = '#FF5C7A'; heartPath(x, 32, 34, 30); x.fill();
            heartMat = new T.SpriteMaterial({ map: tex(c), transparent: true, depthWrite: false });
        }
        for (var i = 0; i < n; i++) {
            var sp = new T.Sprite(heartMat.clone());
            var s = 0.05 + Math.random() * 0.06;
            sp.scale.set(s, s, s);
            sp.position.set((at ? at.x : 0) + (Math.random() - 0.5) * 1.4, 0.15, (at ? at.z : 0) + (Math.random() - 0.5) * 0.9);
            sp.userData = { vy: 0.5 + Math.random() * 0.6, vx: (Math.random() - 0.5) * 0.3, life: 0, max: 2 + Math.random() * 1.5 };
            book.add(sp);
            hearts.push(sp);
        }
    }
    function stepHearts(dt) {
        hearts = hearts.filter(function (h) {
            var u = h.userData; u.life += dt;
            h.position.y += u.vy * dt; h.position.x += u.vx * dt + Math.sin(u.life * 3) * 0.002;
            h.material.opacity = Math.max(0, 1 - u.life / u.max);
            if (u.life > u.max) { book.remove(h); h.material.dispose(); return false; }
            return true;
        });
    }

    /* ---------------- sound ---------------- */

    function ac() {
        if (actx) return actx;
        var C = w.AudioContext || w.webkitAudioContext;
        if (!C) return null;
        try { actx = new C(); } catch (e) { actx = null; }
        return actx;
    }
    /** A page swish: filtered noise, no files. */
    function swish(amt) {
        var a = actx;
        if (!a || a.state !== 'running') return;
        var len = 0.42, buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate), ch = buf.getChannelData(0);
        for (var i = 0; i < ch.length; i++) { var t = i / ch.length; ch[i] = (Math.random() * 2 - 1) * Math.pow(Math.sin(PI * t), 1.6) * (0.6 + 0.4 * Math.sin(t * 40)); }
        var src = a.createBufferSource(); src.buffer = buf;
        var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.7;
        f.frequency.setValueAtTime(1600, a.currentTime); f.frequency.linearRampToValueAtTime(3800, a.currentTime + len);
        var g = a.createGain(); g.gain.value = 0.11 * (amt || 1);
        src.connect(f); f.connect(g); g.connect(a.destination);
        src.start();
    }
    function chime() {
        var a = actx;
        if (!a || a.state !== 'running') return;
        [880, 1320].forEach(function (fq, i) {
            var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.07;
            o.type = 'sine'; o.frequency.value = fq;
            g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.035, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
            o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.65);
        });
    }

    function setSong(url) {
        if (!audio) { audio = new Audio(); audio.loop = true; audio.preload = 'none'; }
        if (audio.src !== url) audio.src = url;
        audio.volume = 0.55;
        var p = audio.play(); if (p && p.catch) p.catch(function () {});
        paintSongs();
    }
    function playMusic() { if (cfg.song_url) setSong(cfg.song_url); }
    /** Phones only allow sound started inside a tap. */
    function musicFromTap() {
        var a = ac(); if (a && a.state === 'suspended' && a.resume) a.resume();
        if (!cfg.song_url) return;
        if (!audio) { audio = new Audio(); audio.loop = true; }
        audio.src = cfg.song_url; audio.volume = 0.12;
        var p = audio.play();
        var up = function () { var v = 0.12; var id = setInterval(function () { v = Math.min(0.55, v + 0.04); if (audio) audio.volume = v; if (v >= 0.55) clearInterval(id); }, 120); };
        if (p && p.then) p.then(up).catch(function () {}); else up();
        paintSongs();
    }
    function paintSongs() {
        var box = $('alSongs');
        if (!box) return;
        box.innerHTML = '';
        (cfg.song_list || []).forEach(function (s) {
            var b = d.createElement('button');
            b.type = 'button'; b.className = 'al-row' + (audio && audio.src === s.url && !audio.paused ? ' is-on' : '');
            b.innerHTML = '<span></span>';
            b.firstChild.textContent = s.title;
            b.addEventListener('click', function () { cfg.song_url = s.url; setSong(s.url); });
            box.appendChild(b);
        });
        $('alMusicBtn').classList.toggle('is-on', !!(audio && !audio.paused));
    }

    /* ---------------- camera ---------------- */

    function bookCenter() {
        // shut: just the right half; open: the whole spread
        var open = Math.min(1, Math.max(0, cover.t));
        var lx = (1 - open) * (K.PW / 2) + (S.cur > sheets.length ? -0.0 : 0);
        var p = new T.Vector3(lx, 0, 0);
        return p.applyMatrix4(book.matrixWorld);
    }
    function fitDist() {
        var open = Math.min(1, Math.max(0, cover.t)), aspect = camera.aspect, f = Math.tan(camera.fov * PI / 360);
        var wHalf, hHalf;
        var spreadOut = (K.PW + K.OVER) * (1 + open), along = PL + K.OVER * 2;
        if (!S.tall) { wHalf = spreadOut / 2 + 0.12; hHalf = along / 2 + 0.1; }
        else { wHalf = along / 2 + 0.08; hHalf = spreadOut / 2 + 0.1; }
        var tilt = 1 + (1 - Math.sin(S.el)) * 0.55;
        return Math.max(hHalf * tilt / f, wHalf / (f * aspect)) * 1.04;
    }
    function placeCamera(dt) {
        var c = bookCenter();
        // under the ticket the album sits higher on the screen
        if (S.mode === 'cover') c.z += 0.42;
        var base = S.pop ? 0.96 : 1.36;
        if (S.mode === 'intro') base = 0.9;
        var sway = S.pop && !S.drag && S.mode === 'read' ? Math.sin(S.time * 0.22) * 0.07 : 0;
        if (!S.drag) {
            S.idle += dt;
            if (S.idle > 3.5) { S.azT += (0 - S.azT) * Math.min(1, dt * 0.6); S.elT += (base - S.elT) * Math.min(1, dt * 0.6); }
        }
        var k = Math.min(1, dt * 5);
        S.az += (S.azT + sway - S.az) * k;
        S.el += (S.elT - S.el) * k;
        var want = fitDist() * S.zoom * (S.mode === 'intro' ? S.introZoom : 1);
        S.dist += (want - S.dist) * Math.min(1, dt * 3.2);
        camera.position.set(c.x + Math.sin(S.az) * Math.cos(S.el) * S.dist, c.y + Math.sin(S.el) * S.dist, c.z + Math.cos(S.az) * Math.cos(S.el) * S.dist);
        camera.lookAt(c.x, c.y + 0.02, c.z - (S.tall ? 0.02 : 0.0) * S.dist);
    }

    /* ---------------- input ---------------- */

    function rayToBook(cx, cy, h) {
        var r = renderer.domElement.getBoundingClientRect();
        ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        var inv = new T.Matrix4().copy(book.matrixWorld).invert();
        var o = raycaster.ray.origin.clone().applyMatrix4(inv), dv = raycaster.ray.direction.clone().transformDirection(inv);
        if (Math.abs(dv.y) < 1e-5) return null;
        var t = (h - o.y) / dv.y;
        if (t < 0) return null;
        return { x: o.x + dv.x * t, z: o.z + dv.z * t };
    }

    function pageHit(cx, cy) {
        var tops = layoutTops(), p = rayToBook(cx, cy, Math.max(tops.hR, tops.hL));
        if (!p || Math.abs(p.z) > PL / 2 + 0.02 || Math.abs(p.x) > K.PW + 0.02) return null;
        var isRight = p.x >= 0;
        var sd = isRight ? (S.cur >= 1 && S.cur <= sheets.length ? sideAt(S.cur - 1, false) : null) : (S.cur >= 2 ? sideAt(S.cur - 2, true) : null);
        var cc = localToCanvas(isRight, p.x, p.z), sz = sideSize();
        var hit = null;
        if (sd) sd.layout.forEach(function (it) {
            var px = cc.cx * sz.w, py = cc.cy * sz.h;
            if (px >= it.fx && px <= it.fx + it.fw && py >= it.fy && py <= it.fy + it.fh) hit = it;
        });
        return { right: isRight, x: p.x, z: p.z, side: sd, item: hit, u: Math.abs(p.x) / K.PW };
    }
    function cardHit(cx, cy) {
        if (!cards.length) return null;
        var r = renderer.domElement.getBoundingClientRect();
        ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        var hits = raycaster.intersectObjects(cards.map(function (c) { return c.front; }), false);
        if (!hits.length) return null;
        var m = hits[0].object;
        return cards.filter(function (c) { return c.front === m; })[0] || null;
    }

    function bindInput() {
        var el = renderer.domElement, pts = {}, start = null, pinch = 0;
        el.addEventListener('pointerdown', function (e) {
            el.setPointerCapture && el.setPointerCapture(e.pointerId);
            pts[e.pointerId] = { x: e.clientX, y: e.clientY };
            var ids = Object.keys(pts);
            if (ids.length === 2) {
                var a = pts[ids[0]], b = pts[ids[1]];
                pinch = Math.hypot(a.x - b.x, a.y - b.y); start = null; S.drag = null;
                releaseGrab(false);
                return;
            }
            S.idle = 0;
            if (S.mode !== 'read') return;
            start = { x: e.clientX, y: e.clientY, t: performance.now(), az: S.azT, el: S.elT, moved: false };
            var hit = pageHit(e.clientX, e.clientY);
            start.hit = hit;
            start.card = cardHit(e.clientX, e.clientY);
            // the outer part of a page: grab it and turn it by hand
            if (hit && !start.card && hit.u > 0.35 && !busyTurning()) start.grab = hit.right ? 1 : -1;
        });
        el.addEventListener('pointermove', function (e) {
            if (!pts[e.pointerId]) return;
            pts[e.pointerId] = { x: e.clientX, y: e.clientY };
            var ids = Object.keys(pts);
            if (ids.length === 2 && pinch) {
                var a = pts[ids[0]], b = pts[ids[1]], dd = Math.hypot(a.x - b.x, a.y - b.y);
                S.zoom = Math.max(0.5, Math.min(1.5, S.zoom * pinch / dd)); pinch = dd;
                return;
            }
            if (!start) return;
            var dx = e.clientX - start.x, dy = e.clientY - start.y;
            if (!start.moved && Math.hypot(dx, dy) > 8) {
                start.moved = true;
                if (start.grab) beginGrab(start.grab);
                else S.drag = true;
            }
            if (!start.moved) return;
            if (S.grab) { moveGrab(e.clientX, e.clientY); return; }
            S.azT = Math.max(-0.75, Math.min(0.75, start.az - dx * 0.005));
            S.elT = Math.max(0.5, Math.min(1.48, start.el + dy * 0.004));
            S.idle = 0;
        });
        var up = function (e) {
            delete pts[e.pointerId];
            if (Object.keys(pts).length < 2) pinch = 0;
            if (!start) return;
            var st = start; start = null; S.drag = null;
            if (S.grab) { releaseGrab(true); return; }
            if (st.moved) {
                // a quick flick across the book turns too
                var dx = e.clientX - st.x, dy = e.clientY - st.y, fast = performance.now() - st.t < 260;
                var along = S.tall ? -dy : -dx;
                if (fast && Math.abs(along) > 50 && Math.abs(along) > Math.abs(S.tall ? dx : dy)) { S.azT = st.az; S.elT = st.el; turn(along > 0 ? 1 : -1); stopPlay(); }
                return;
            }
            onTap(st, e);
        };
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        el.addEventListener('wheel', function (e) { e.preventDefault(); S.zoom = Math.max(0.5, Math.min(1.5, S.zoom * (1 + e.deltaY * 0.001))); }, { passive: false });
        w.addEventListener('keydown', function (e) {
            if (S.mode !== 'read' || !$('alView').hidden || !$('alLetter').hidden) {
                if (e.key === 'Escape') { closeView(); closeLetter(); }
                if (!$('alView').hidden && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) viewStep(e.key === 'ArrowRight' ? 1 : -1);
                return;
            }
            if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { turn(1); stopPlay(); }
            if (e.key === 'ArrowLeft' || e.key === 'PageUp') { turn(-1); stopPlay(); }
        });
    }

    function onTap(st) {
        if (S.mode !== 'read') return;
        if (st.card) { openView(st.card.it.s); return; }
        var hit = st.hit;
        if (S.cur === 0) { turn(1); return; }
        if (hit && hit.item && hit.item.letter) { openLetter(); return; }
        if (hit && hit.item && !S.pop) { openView(hit.item.s); return; }
        if (hit && hit.item && S.pop && !cards.length) { openView(hit.item.s); return; }
        if (hit) { turn(hit.right ? 1 : -1); stopPlay(); return; }
        // off the book: left or right half of the screen
        var r = renderer.domElement.getBoundingClientRect(), fwd = S.tall ? (st.y > r.top + r.height / 2) : (st.x > r.left + r.width / 2);
        turn(fwd ? 1 : -1); stopPlay();
    }

    /* the page follows the finger */
    function beginGrab(dir) {
        var o = dir > 0 ? (S.cur === 0 ? cover : sheets[S.cur - 1]) : (S.cur === 1 ? cover : sheets[S.cur - 2]);
        if (!o) return;
        stopPlay();
        if (cards.length) clearCards();
        S.grab = { o: o, dir: dir, from: o.t, last: o.t, v: 0, at: performance.now() };
        o.grab = true;
        swish(0.5);
    }
    function moveGrab(cx, cy) {
        var g = S.grab, p = rayToBook(cx, cy, layoutTops().hR);
        if (!p) return;
        var t = Math.max(0, Math.min(1, (K.PW - p.x) / (2 * K.PW)));
        var now = performance.now();
        g.v = (t - g.last) / Math.max(1, now - g.at) * 1000; g.last = t; g.at = now;
        g.o.t = t;
    }
    function releaseGrab(apply) {
        var g = S.grab;
        if (!g) return;
        S.grab = null;
        g.o.grab = false;
        var t = g.o.t, done = g.dir > 0 ? (t > 0.38 || g.v > 0.9) : (t < 0.62 || g.v < -0.9);
        if (!apply) done = false;
        g.o.from = t; g.o.at = S.time; g.o.dur = 0.55;
        if (done) {
            g.o.target = g.dir > 0 ? 1 : 0;
            S.cur += g.dir;
            assignTextures(false);
            paintHud();
            swish(0.6);
        } else g.o.target = g.dir > 0 ? 0 : 1;
    }

    /* ---------------- overlays ---------------- */

    function allPhotos() {
        var out = [];
        sides.forEach(function (sd) { (sd.items || []).forEach(function (it) { out.push({ s: it.s, c: it.c, d: it.d, ch: sd.ch }); }); });
        return out;
    }
    var viewIdx = 0;
    function openView(s) {
        var list = allPhotos();
        viewIdx = Math.max(0, list.map(function (p) { return p.s; }).indexOf(s));
        paintView();
        $('alView').hidden = false;
        d.documentElement.classList.add('al-viewing');
        stopPlay();
    }
    function paintView() {
        var list = allPhotos(), p = list[viewIdx];
        if (!p) return;
        $('alViewImg').src = photos[p.s] || '';
        $('alViewCap').textContent = fill(p.c || '');
        $('alViewDate').textContent = p.d || '';
        var ch = (payload.chapters || [])[p.ch];
        $('alViewCh').textContent = ch ? fill(ch.title || '') : '';
        $('alViewNum').textContent = (viewIdx + 1) + ' / ' + list.length;
    }
    function viewStep(dir) { var n = allPhotos().length; if (!n) return; viewIdx = (viewIdx + dir + n) % n; paintView(); }
    function closeView() { $('alView').hidden = true; d.documentElement.classList.remove('al-viewing'); }

    function openLetter() {
        var t = fill(payload.letter || '');
        if (!t) return;
        $('alLetterTo').textContent = 'Dear ' + (names.to || 'you') + ',';
        $('alLetterBody').textContent = t;
        $('alLetterFrom').textContent = names.from ? '— ' + names.from : '';
        $('alLetter').hidden = false;
        stopPlay();
        burst(14, { x: 0, z: 0 });
    }
    function closeLetter() { $('alLetter').hidden = true; }

    var toastT = 0;
    function toast(msg) {
        var el = $('alToast');
        el.textContent = msg; el.classList.add('is-on');
        clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('is-on'); }, 1700);
    }

    /* ---------------- HUD ---------------- */

    function chapterOf(cur) {
        var sd = cur >= 1 ? (sideAt(cur - 1, false) || sideAt(cur - 2, true)) : null;
        if (!sd) return '';
        for (var i = sd.i; i >= 0; i--) {
            var s = sides[i];
            if (s.kind === 'chapter') return fill(s.title) || 'Chapter ' + (s.ch + 1);
            if (s.kind === 'letter') return 'A letter for you';
        }
        return albumTitle();
    }
    function paintHud() {
        var total = sides.length;
        var label = S.cur === 0 ? albumTitle() : (S.cur > sheets.length ? 'The end' : chapterOf(S.cur));
        $('alChipName').textContent = label;
        $('alChipNum').textContent = S.cur === 0 ? '♡' : Math.min(total, Math.max(1, (S.cur - 1) * 2)) + '/' + total;
        $('alPrev').disabled = S.cur <= 0;
        $('alNext').disabled = S.cur >= maxCur();
        $('alAgain').hidden = S.cur < maxCur();
        var rows = $('alChList').children;
        Array.prototype.forEach.call(rows, function (r) { r.classList.toggle('is-on', +r.getAttribute('data-cur') === S.cur); });
        if (S.cur >= maxCur() - 1 && !S.endBurst) { S.endBurst = true; burst(18, { x: 0, z: 0 }); }
    }
    function paintChapters() {
        var box = $('alChList');
        box.innerHTML = '';
        var add = function (label, num, cur) {
            var b = d.createElement('button');
            b.type = 'button'; b.className = 'al-row'; b.setAttribute('data-cur', cur);
            b.innerHTML = '<b></b><span></span>';
            b.firstChild.textContent = num; b.lastChild.textContent = label;
            b.addEventListener('click', function () { $('alChSheet').hidden = true; $('alChBtn').classList.remove('is-on'); goTo(cur); stopPlay(); });
            box.appendChild(b);
        };
        add('The cover', '♡', 0);
        add(albumTitle(), '1', 1);
        sides.forEach(function (sd) {
            var cur = Math.floor(sd.i / 2) + 1 + (sd.i % 2);
            if (sd.kind === 'chapter') add(fill(sd.title) || 'Chapter ' + (sd.ch + 1), String(sd.i + 1), cur);
            if (sd.kind === 'letter' && sd.first) add('The letter', String(sd.i + 1), cur);
        });
    }

    function startPlay() {
        S.play = true; S.playT = S.time + 1.2;
        $('alPlayBtn').classList.add('is-on');
        if (S.cur >= maxCur()) goTo(0, true);
    }
    function stopPlay() { if (!S.play) return; S.play = false; $('alPlayBtn').classList.remove('is-on'); }
    function stepPlay() {
        if (!S.play || S.time < S.playT || busyTurning()) return;
        if (S.cur >= maxCur()) { stopPlay(); return; }
        turn(1);
        // longer on pages with photos standing up
        S.playT = S.time + (S.pop ? 4.6 : 3.6);
    }

    function setPop(on) {
        S.pop = on;
        $('alPopBtn').classList.toggle('is-on', on);
        S.elT = on ? 0.96 : 1.36;
        if (!on) clearCards();
        toast(on ? '3D pop-up on' : 'Reading view');
    }

    function bindUi() {
        $('alPrev').addEventListener('click', function () { turn(-1); stopPlay(); });
        $('alNext').addEventListener('click', function () { turn(1); stopPlay(); });
        $('alPlayBtn').addEventListener('click', function () { if (S.play) stopPlay(); else startPlay(); });
        $('alPopBtn').addEventListener('click', function () { setPop(!S.pop); });
        var sheet = function (btnId, sheetId) {
            $(btnId).addEventListener('click', function () {
                var sh = $(sheetId), open = sh.hidden;
                ['alChSheet', 'alMusicSheet'].forEach(function (id) { $(id).hidden = true; });
                ['alChBtn', 'alMusicBtn'].forEach(function (id) { if (id !== 'alMusicBtn') $(id).classList.remove('is-on'); });
                sh.hidden = !open;
                if (btnId === 'alChBtn') $(btnId).classList.toggle('is-on', open);
            });
        };
        sheet('alChBtn', 'alChSheet');
        sheet('alMusicBtn', 'alMusicSheet');
        $('alChip').addEventListener('click', function () { $('alChBtn').click(); });
        $('alMusicOff').addEventListener('click', function () {
            if (audio && !audio.paused) audio.pause(); else if (cfg.song_url) setSong(audio && audio.src ? audio.src : cfg.song_url);
            paintSongs();
        });
        $('alFull').addEventListener('click', function () {
            var el = d.documentElement;
            if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
            var f = el.requestFullscreen || el.webkitRequestFullscreen;
            if (f) { var p = f.call(el); if (p && p.catch) p.catch(function () {}); }
        });
        $('alViewClose').addEventListener('click', closeView);
        $('alViewPrev').addEventListener('click', function () { viewStep(-1); });
        $('alViewNext').addEventListener('click', function () { viewStep(1); });
        $('alView').addEventListener('click', function (e) { if (e.target === $('alView')) closeView(); });
        var sx = 0;
        $('alView').addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
        $('alView').addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) viewStep(dx < 0 ? 1 : -1); });
        $('alLetterClose').addEventListener('click', closeLetter);
        $('alAgain').addEventListener('click', function () { goTo(1); });
        d.addEventListener('pointerdown', function (e) {
            if (e.target.closest && (e.target.closest('.al-sheet') || e.target.closest('.al-dock'))) return;
            ['alChSheet', 'alMusicSheet'].forEach(function (id) { $(id).hidden = true; });
            $('alChBtn').classList.remove('is-on');
        }, true);
    }

    /* ---------------- frame loop ---------------- */

    var last = 0;
    function frame(now) {
        if (REC) return;
        requestAnimationFrame(frame);
        var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
        last = now;
        if (d.hidden) return;
        step(dt);
    }
    function step(dt) {
        S.time += dt;
        if (S.fold && S.time >= S.fold.at) { var f = S.fold.fn; S.fold = null; f(); }
        var moving = stepAnim(cover, S.time);
        sheets.forEach(function (sh) { if (stepAnim(sh, S.time)) moving = true; });
        layoutBook();
        if (!moving && !S.grab && !cards.length && S.pop && S.mode === 'read') {
            S.settle = (S.settle || 0) + dt;
            if (S.settle > 0.25) raiseCards();
        } else S.settle = 0;
        stepCards(dt);
        stepHearts(dt);
        stepPlay();
        if (cover.foil) cover.foil.material.uniforms.uTime.value = S.time;
        if (bokeh) { bokeh.rotation.y = S.time * 0.02; bokeh.position.y = Math.sin(S.time * 0.4) * 0.05; }
        if (S.mode === 'intro') stepIntro(dt);
        placeCamera(dt);
        renderer.render(scene, camera);
        watchFps(dt);
    }

    function watchFps(dt) {
        S.fpsT += dt; S.fpsN++;
        if (S.fpsT < 2.5) return;
        var fps = S.fpsN / S.fpsT;
        S.fpsT = 0; S.fpsN = 0;
        if (/[?&]q=/.test(location.search) || S.mode !== 'read') return;
        if (fps < 26 && S.tier > 1) {
            S.slowT++;
            if (S.slowT >= 2) { S.tier--; S.slowT = 0; setPixels(); }
        } else S.slowT = 0;
    }
    function setPixels() { renderer.setPixelRatio(Math.min(w.devicePixelRatio || 1, TIER[S.tier].dpr)); }

    function onResize() {
        var wd = w.innerWidth, ht = w.innerHeight;
        renderer.setSize(wd, ht, false);
        camera.aspect = wd / ht;
        camera.updateProjectionMatrix();
        var tall = wd / ht < 0.86;
        if (tall !== S.tall && world) {
            S.tall = tall;
            rebuild();
        }
    }

    /* ---------------- intro ---------------- */

    function stepIntro(dt) {
        S.intro += dt;
        var k = Math.min(1, S.intro / 2.6), e = 1 - Math.pow(1 - k, 3);
        S.introZoom = 1.9 - 0.9 * e;
        S.azT = 0.55 * (1 - e); S.elT = 0.62 + (0.96 - 0.62) * e;
        if (S.intro > 1.2 && !S.introOpened) { S.introOpened = true; turn(1); burst(16, { x: 0.4, z: 0 }); }
        if (S.intro > 2.7) { S.mode = 'read'; S.introZoom = 1; d.documentElement.classList.remove('al-intro'); hint(); }
    }
    function playIntro() {
        clearCards();
        goTo(0, true);
        S.mode = 'intro'; S.intro = 0; S.introOpened = false; S.introZoom = 1.9;
        S.az = S.azT = 0.55; S.el = S.elT = 0.62;
        d.documentElement.classList.add('al-in', 'al-intro');
    }
    function hint() {
        var h = $('alHint');
        if (!h || S.hinted) return;
        S.hinted = true;
        h.textContent = S.tall ? 'Swipe up or tap the page to turn · Drag the corner to turn it by hand · Tap a photo' : 'Tap or swipe to turn · Drag a page by its edge · Tap a photo to see it big';
        h.classList.add('is-on');
        setTimeout(function () { h.classList.remove('is-on'); }, 4800);
    }

    /* ---------------- build ---------------- */

    var world = false;
    function rebuild() {
        clearCards();
        theme = THEMES[payload.theme] || THEMES.leather;
        PL = S.tall ? 1.2 : 1.25;
        if (S.tall) { book.rotation.y = -PI / 2; } else book.rotation.y = 0;
        book.updateMatrixWorld(true);
        buildRoom();
        buildCovers();
        buildSheets();
        paintChapters();
        paintHud();
        world = true;
    }

    function fonts() {
        if (!d.fonts || !d.fonts.load) return Promise.resolve();
        var wait = Promise.all([d.fonts.load('600 80px "Playfair Display"'), d.fonts.load('italic 600 80px "Playfair Display"'), d.fonts.load('600 40px Caveat'), d.fonts.load('600 40px "DM Sans"')]);
        return Promise.race([wait, new Promise(function (r) { setTimeout(r, 2500); })]).catch(function () {});
    }

    function readConfig() {
        names = { to: String(cfg.to || ''), from: String(cfg.from || '') };
        payload = cfg.album_payload || { chapters: [] };
        photos = cfg.album_photos || {};
    }

    function setup() {
        var cv = $('alStage');
        try {
            renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
        } catch (e) { return false; }
        if (!renderer.getContext()) return false;
        renderer.outputColorSpace = T.LinearSRGBColorSpace;
        renderer.toneMapping = T.NoToneMapping;
        renderer.setClearColor(0x000000, 0);
        scene = new T.Scene();
        camera = new T.PerspectiveCamera(36, 1, 0.05, 60);
        book = new T.Group();
        scene.add(book);
        setPixels();
        S.tall = w.innerWidth / w.innerHeight < 0.86;
        onResize();
        w.addEventListener('resize', onResize);
        return true;
    }

    function fallback() {
        $('alLoad').hidden = true;
        d.documentElement.classList.add('al-flat');
        var box = $('alFlat');
        box.hidden = false;
        box.innerHTML = '';
        var h = d.createElement('h1'); h.textContent = albumTitle(); box.appendChild(h);
        (payload.chapters || []).forEach(function (c, i) {
            var hh = d.createElement('h2'); hh.textContent = fill(c.title) || ('Chapter ' + (i + 1)); box.appendChild(hh);
            (c.photos || []).forEach(function (p) {
                if (!photos[p.s]) return;
                var fig = d.createElement('figure'), im = d.createElement('img');
                im.src = photos[p.s]; im.loading = 'lazy'; im.alt = p.c || '';
                fig.appendChild(im);
                if (p.c || p.d) { var cap = d.createElement('figcaption'); cap.textContent = [fill(p.c), p.d].filter(Boolean).join(' · '); fig.appendChild(cap); }
                box.appendChild(fig);
            });
        });
        if (payload.letter) {
            var q = d.createElement('blockquote'); q.textContent = fill(payload.letter); box.appendChild(q);
            if (names.from) { var by = d.createElement('p'); by.textContent = '— ' + names.from; box.appendChild(by); }
        }
    }

    function ticket() {
        $('alLoad').hidden = true;
        var t = $('alTicket');
        $('alTicketName').textContent = albumTitle();
        $('alTicketTo').textContent = names.to ? 'A photo album for ' + names.to : 'A photo album for you';
        $('alTicketFrom').textContent = names.from ? 'Made with love by ' + names.from : '';
        t.hidden = false;
        $('alOpen').addEventListener('click', function () {
            t.classList.add('is-gone');
            setTimeout(function () { t.hidden = true; }, 500);
            musicFromTap();
            playIntro();
        });
    }

    function useSong(song) {
        var was = cfg.song_url;
        cfg.song_url = song.url || '';
        cfg.song_title = song.title || '';
        if (song.own && !(cfg.song_list || []).some(function (x) { return x.url === song.url; })) {
            cfg.song_list = [{ title: song.title, url: song.url }].concat(cfg.song_list || []);
        }
        if (was !== cfg.song_url && audio && !audio.paused && cfg.song_url) setSong(cfg.song_url);
        paintSongs();
    }

    function listenLive() {
        var tm = 0, pending = null, sample = { chapters: payload.chapters, photos: photos };
        $('alEmpty').hidden = false;
        w.addEventListener('message', function (e) {
            if (e.origin !== location.origin || !e.data) return;
            if (e.data.type === 'album-intro') { musicFromTap(); playIntro(); return; }
            if (e.data.type !== 'album-live') return;
            pending = e.data;
            clearTimeout(tm);
            tm = setTimeout(function () {
                var m = pending;
                if (m.names) names = m.names;
                if (m.song) useSong(m.song);
                var own = (m.payload && m.payload.chapters || []).some(function (c) { return c.photos && c.photos.length; });
                // nothing of theirs yet: their look and words over the sample's pictures
                payload = own ? m.payload : Object.assign({}, m.payload, { chapters: sample.chapters });
                photos = own ? (m.photos || {}) : sample.photos;
                $('alEmpty').hidden = own;
                rebuild();
                if (m.chapter != null) {
                    var sd = sides.filter(function (s) { return s.kind === 'chapter' && s.ch === m.chapter; })[0];
                    if (sd) goTo(Math.floor(sd.i / 2) + 1 + (sd.i % 2));
                } else if (m.page === 'letter') {
                    var ls = sides.filter(function (s) { return s.kind === 'letter'; })[0];
                    if (ls) goTo(Math.floor(ls.i / 2) + 1 + (ls.i % 2));
                } else if (m.page === 'cover') goTo(0);
                $('alLoad').hidden = true;
            }, 140);
        });
        var first = function () {
            d.removeEventListener('pointerdown', first, true);
            var a = ac(); if (a && a.resume) a.resume();
            if (!audio || audio.paused) playMusic();
        };
        d.addEventListener('pointerdown', first, true);
        if (w.parent !== w) w.parent.postMessage({ type: 'album-ready' }, location.origin);
    }

    function start() {
        readConfig();
        S.tier = pickTier();
        theme = THEMES[payload.theme] || THEMES.leather;
        if (!setup()) { fallback(); return; }
        bindInput(); bindUi();
        fonts().then(function () {
            try {
                S.cur = LIVE ? 1 : 0;
                rebuild();
            } catch (e) {
                if (w.console) console.error(e);
                fallback();
                return;
            }
            S.pop = true; $('alPopBtn').classList.add('is-on');
            S.el = S.elT = 0.96; S.dist = fitDist();
            if (LIVE) {
                $('alLoad').hidden = true;
                S.mode = 'read';
                d.documentElement.classList.add('al-in', 'al-live');
                listenLive();
            } else {
                S.mode = 'cover';
                S.az = S.azT = S.tall ? 0.12 : 0.3; S.el = S.elT = 0.7;
                d.documentElement.classList.add('al-in');
                ticket();
            }
            paintSongs();
            last = performance.now();
            requestAnimationFrame(frame);
        });
    }

    w.ALBUM3D = {
        state: S, turn: turn, goTo: goTo, setPop: setPop, intro: playIntro, view: openView, letter: openLetter,
        get sides() { return sides; }, get sheets() { return sheets; }, get cards() { return cards; },
        tick: function (n, fps) { for (var i = 0; i < (n || 1); i++) step(1 / (fps || 30)); },
        enter: function () { $('alTicket').hidden = true; playIntro(); }, read: function () { $('alTicket').hidden = true; S.mode = 'read'; S.az = S.azT = 0; S.el = S.elT = 0.96; goTo(1, true); }
    };

    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
