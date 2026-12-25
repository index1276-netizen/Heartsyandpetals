/*
 * 3D Museum: the building.
 *
 * One hall per floor, stacked over each other, all opening onto one tall
 * atrium with a grand staircase and a glass wall at the back. Hall 1 is walked
 * end to end; every hall above is a loop that starts and ends at the stairs.
 *
 * There are no real lights on the building. Walls, floors and ceilings get
 * their light painted into canvases when the museum is built, and everything
 * static is merged per hall, so a cheap phone draws a few dozen calls a frame.
 * Only the polished floor does real work (a low-res mirror pass, high tier).
 */
(function (w) {
    'use strict';

    var T = w.THREE;
    var M = w.M3D = w.M3D || {};

    /* metres */
    var WX = 5.6;       // half the hall width
    var H = 5.2;        // floor to ceiling
    var FH = 5.8;       // floor to floor
    var RUN = 9.6;      // length of one flight of stairs
    var LAND = 3.4;     // depth of the landing in front of the glass wall
    var SP = 4.6;       // one frame every SP along a wall
    var MID = 0.55;     // half the gap between the stairs and the bridge
    var ENTRY = 6.5;    // empty floor behind the doors in hall 1
    var DOOR_W = 2.3;   // half the door
    var DOOR_H = 3.9;

    M.K = { WX: WX, H: H, FH: FH, RUN: RUN, LAND: LAND, SP: SP, MID: MID };

    M.THEMES = {
        gallery: {
            label: 'Modern Gallery', dark: false, wall: '#F3EFE8', wallTop: '#FAF7F2', wallLow: '#E8E2D8', panel: '#2F3B46',
            ceiling: '#FBF9F5', beam: '#ECE6DC', strip: '#FFF8E8', trim: '#D8D0C3', frame: '#1F1C1A', mat: '#FFFFFF', accent: '#B08D57',
            ink: '#2A2622', sub: '#7B7268', bench: '#3A332D', pot: '#EFEAE2', leaf: '#3F7D4E', tread: '#B98B5E', riser: '#F6F2EB',
            floor: 'marble', floorLight: 0.9, reflect: 0.34, sky: 'city', pool: 0.34, cone: 0.03, dust: '#FFFFFF', rail: '#5A3E28', ui: '#B08D57'
        },
        royal: {
            label: 'Royal Palace', dark: true, wall: '#6E1B2A', wallTop: '#84253A', wallLow: '#4F111D', panel: '#3B0D18',
            ceiling: '#2A0A12', beam: '#C9A24B', strip: '#FFD98A', trim: '#C9A24B', frame: '#C9A24B', mat: '#FBF3E2', accent: '#E0B75C',
            ink: '#FBE9C1', sub: '#E3B98C', bench: '#7A1F2B', pot: '#C9A24B', leaf: '#2F6B48', tread: '#6A1A28', riser: '#C9A24B',
            floor: 'checker', floorLight: 0.86, reflect: 0.42, sky: 'palace', pool: 0.5, cone: 0.11, dust: '#FFD98A', rail: '#3A1810', ui: '#E0B75C'
        },
        midnight: {
            label: 'Midnight Stars', dark: true, wall: '#141A2E', wallTop: '#1D2540', wallLow: '#0C1020', panel: '#232C4D',
            ceiling: '#0A0E1E', beam: '#2B3560', strip: '#BFD0FF', trim: '#C7A964', frame: '#C7A964', mat: '#F4EFE3', accent: '#D8BC78',
            ink: '#F3E7C9', sub: '#A6AFD0', bench: '#222B4A', pot: '#2B3560', leaf: '#3C7A70', tread: '#1C2340', riser: '#C7A964',
            floor: 'obsidian', floorLight: 0.8, reflect: 0.62, sky: 'stars', pool: 0.6, cone: 0.14, dust: '#CFE0FF', rail: '#3A2A1E', ui: '#D8BC78'
        },
        blush: {
            label: 'Rose Blush', dark: false, wall: '#F8E4E0', wallTop: '#FDF1EE', wallLow: '#EFD0CB', panel: '#C97F7B',
            ceiling: '#FFF6F3', beam: '#F4D9D4', strip: '#FFF0E6', trim: '#E9BDB4', frame: '#C98B7B', mat: '#FFFFFF', accent: '#C98B7B',
            ink: '#6A3338', sub: '#A5696B', bench: '#D69A92', pot: '#FFFFFF', leaf: '#6F9C76', tread: '#E8C2BA', riser: '#FFFFFF',
            floor: 'terrazzo', floorLight: 0.92, reflect: 0.3, sky: 'clouds', pool: 0.3, cone: 0.03, dust: '#FFD6DC', rail: '#8A5A52', ui: '#C4716F'
        },
        garden: {
            label: 'Garden House', dark: false, wall: '#E4EADB', wallTop: '#EFF3E7', wallLow: '#D2DBC6', panel: '#3F5D49',
            ceiling: '#F7F5EC', beam: '#A98B66', strip: '#FFF9E3', trim: '#A98B66', frame: '#7A5A3A', mat: '#FBF8EF', accent: '#8A6E46',
            ink: '#2E3D2F', sub: '#6B7A62', bench: '#8A6E46', pot: '#C98F63', leaf: '#3E8A52', tread: '#A98B66', riser: '#F4F0E4',
            floor: 'wood', floorLight: 0.9, reflect: 0.16, sky: 'hills', pool: 0.3, cone: 0.03, dust: '#FFF6C8', rail: '#6B4A2C', ui: '#5E8A5A'
        }
    };
    M.DEFAULT_THEME = 'gallery';

    M.themeOf = function (key) { return M.THEMES[key] || M.THEMES[M.DEFAULT_THEME]; };

    /* ---------------- little helpers ---------------- */

    function canvas(cw, ch) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(cw)); c.height = Math.max(1, Math.round(ch)); return c; }
    function texture(c, opt) {
        opt = opt || {};
        var t = new T.CanvasTexture(c);
        if (!opt.linear) t.colorSpace = T.SRGBColorSpace;
        t.anisotropy = opt.aniso || 2;
        if (opt.repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
        return t;
    }
    function rgba(hex, a) {
        var c = new T.Color(); c.setStyle(hex, T.SRGBColorSpace);
        var o = {}; c.getRGB(o, T.SRGBColorSpace);
        return 'rgba(' + Math.round(o.r * 255) + ',' + Math.round(o.g * 255) + ',' + Math.round(o.b * 255) + ',' + a + ')';
    }
    function rng(seed) { var s = seed || 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
    function wrapText(ctx, text, max) {
        var out = [];
        String(text || '').split('\n').forEach(function (line) {
            var words = line.split(/\s+/), cur = '';
            words.forEach(function (wd) {
                var t = cur ? cur + ' ' + wd : wd;
                if (ctx.measureText(t).width > max && cur) { out.push(cur); cur = wd; } else cur = t;
            });
            out.push(cur);
        });
        return out;
    }
    M.wrapText = wrapText;

    function Batch() { this.solid = []; this.metal = []; this.glass = []; this.glow = []; }
    Batch.prototype.push = function (geo, hex, kind) {
        // the light on a solid is baked per vertex: tops bright, undersides dim
        var col = new T.Color(); col.setStyle(hex, T.SRGBColorSpace);
        var nor = geo.attributes.normal, n = nor.count, arr = new Float32Array(n * 3);
        var plain = kind === 'metal' || kind === 'glow';
        for (var i = 0; i < n; i++) {
            var s = plain ? 1 : 0.72 + 0.24 * (nor.getY(i) * 0.5 + 0.5) + 0.05 * nor.getZ(i) + 0.03 * nor.getX(i);
            arr[i * 3] = col.r * s; arr[i * 3 + 1] = col.g * s; arr[i * 3 + 2] = col.b * s;
        }
        geo.setAttribute('color', new T.BufferAttribute(arr, 3));
        this[kind || 'solid'].push(geo);
    };
    var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(1, 1, 1);
    function place(geo, x, y, z, ry, rx, rz) {
        _e.set(rx || 0, ry || 0, rz || 0);
        _q.setFromEuler(_e);
        _p.set(x, y, z);
        _m.compose(_p, _q, _s);
        geo.applyMatrix4(_m);
        return geo;
    }
    /** A box centred at x,y,z. */
    function bx(b, sx, sy, sz, x, y, z, hex, kind, ry, rx, rz) {
        b.push(place(new T.BoxGeometry(sx, sy, sz), x, y, z, ry, rx, rz), hex, kind);
    }
    function cyl(b, rt, rb, h, x, y, z, hex, kind, seg) {
        b.push(place(new T.CylinderGeometry(rt, rb, h, seg || 12), x, y, z), hex, kind);
    }
    function ball(b, r, x, y, z, hex, kind, sy) {
        var g = new T.SphereGeometry(r, 10, 8);
        if (sy) g.scale(1, sy, 1);
        b.push(place(g, x, y, z), hex, kind);
    }
    /** Flat quad from p0 to p1 between two heights; u runs p0 -> p1. */
    function wallQuad(x0, z0, x1, z1, y0, y1) {
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute([x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0], 3));
        g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        return g;
    }
    /** Horizontal rectangle at height y; uv is 0..1 over the rectangle. */
    function flat(x0, z0, x1, z1, y, down) {
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute([x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1], 3));
        g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
        g.setIndex(down ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
        return g;
    }
    /** The same rectangle as a fine grid: long thin triangles running past the camera shade badly. */
    function flatGrid(x0, z0, x1, z1, y, cell) {
        var nx = Math.max(1, Math.ceil(Math.abs(x1 - x0) / cell)), nz = Math.max(1, Math.ceil(Math.abs(z1 - z0) / cell));
        var pos = [], uv = [], idx = [], i, j;
        for (j = 0; j <= nz; j++) {
            for (i = 0; i <= nx; i++) {
                pos.push(x0 + (x1 - x0) * i / nx, y, z0 + (z1 - z0) * j / nz);
                uv.push(i / nx, j / nz);
            }
        }
        for (j = 0; j < nz; j++) {
            for (i = 0; i < nx; i++) {
                var a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d2 = c + 1;
                idx.push(a, c, b, b, c, d2);
            }
        }
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        return g;
    }
    function mergeInto(group, list, mat, order) {
        if (!list.length) return null;
        var mesh = new T.Mesh(T.mergeGeometries(list, false), mat);
        list.forEach(function (g) { g.dispose(); });
        mesh.matrixAutoUpdate = false;
        if (order) mesh.renderOrder = order;
        group.add(mesh);
        return mesh;
    }

    /* ---------------- painted surfaces ---------------- */

    function paintSky(kind) {
        var c = canvas(2048, 1024), x = c.getContext('2d'), r = rng(kind.length * 977), g, i;
        x.scale(2, 2);
        function grad(stops) {
            g = x.createLinearGradient(0, 0, 0, 512);
            stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
            x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
        }
        function glow(cx, cy, rad, col) {
            g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
            g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
            x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
        }
        if (kind === 'city') {
            grad([[0, '#2C2A5A'], [0.32, '#6B3F86'], [0.58, '#D9688A'], [0.78, '#F7A96B'], [1, '#FFD59A']]);
            glow(512, 380, 300, 'rgba(255,214,150,.75)');
            x.fillStyle = '#FFEFD0'; x.beginPath(); x.arc(512, 372, 34, 0, 7); x.fill();
            [['#3A2B55', 300, 1], ['#231B3C', 360, 2]].forEach(function (lay) {
                x.fillStyle = lay[0];
                for (var px = 0; px < 1024;) {
                    var bw = 28 + r() * 54, bh = 70 + r() * (lay[2] === 1 ? 170 : 120), top = 512 - bh;
                    x.fillRect(px, top, bw, bh);
                    if (lay[2] === 2) {
                        x.save(); x.fillStyle = 'rgba(255,214,140,.8)';
                        for (var wy = top + 8; wy < 505; wy += 12) for (var wx = px + 5; wx < px + bw - 6; wx += 10) if (r() > 0.6) x.fillRect(wx, wy, 4, 6);
                        x.restore();
                    }
                    px += bw + r() * 6;
                }
            });
        } else if (kind === 'palace') {
            grad([[0, '#141238'], [0.42, '#3E1F5E'], [0.72, '#B14E62'], [1, '#F6B26B']]);
            for (i = 0; i < 90; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.25 + r() * 0.7) + ')'; x.fillRect(r() * 1024, r() * 230, 1.6, 1.6); }
            x.fillStyle = '#FFF2C9'; x.beginPath(); x.arc(760, 96, 26, 0, 7); x.fill();
            x.fillStyle = '#2C1B4A'; x.beginPath(); x.arc(772, 90, 24, 0, 7); x.fill();
            x.fillStyle = '#26142F';
            x.fillRect(0, 410, 1024, 110);
            function dome(cx, base, rad) {
                x.beginPath(); x.moveTo(cx - rad, base);
                x.bezierCurveTo(cx - rad * 1.25, base - rad * 1.0, cx - rad * 0.2, base - rad * 1.25, cx, base - rad * 1.9);
                x.bezierCurveTo(cx + rad * 0.2, base - rad * 1.25, cx + rad * 1.25, base - rad * 1.0, cx + rad, base);
                x.fill();
            }
            x.fillRect(372, 318, 280, 110); dome(512, 322, 94); dome(404, 322, 36); dome(620, 322, 36);
            [262, 762].forEach(function (mx) { x.fillRect(mx - 9, 214, 18, 210); dome(mx, 216, 14); });
            x.fillStyle = 'rgba(255,205,120,.9)';
            for (i = 0; i < 7; i++) { x.beginPath(); x.arc(400 + i * 37, 372, 9, Math.PI, 0); x.lineTo(409 + i * 37, 400); x.lineTo(391 + i * 37, 400); x.fill(); }
        } else if (kind === 'stars') {
            grad([[0, '#050818'], [0.55, '#0E1638'], [1, '#27325F']]);
            glow(740, 130, 200, 'rgba(120,150,255,.28)');
            glow(250, 300, 260, 'rgba(180,90,220,.16)');
            for (i = 0; i < 420; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.8) + ')'; var sr = r() * 1.5 + 0.3; x.beginPath(); x.arc(r() * 1024, r() * 470, sr, 0, 7); x.fill(); }
            glow(240, 120, 90, 'rgba(255,245,215,.55)');
            x.fillStyle = '#FFF6DF'; x.beginPath(); x.arc(240, 120, 36, 0, 7); x.fill();
            x.fillStyle = '#0B1130';
            x.beginPath(); x.moveTo(0, 512);
            for (i = 0; i <= 12; i++) x.lineTo(i * 92, 440 - (i % 2 ? 52 : 12) - r() * 22);
            x.lineTo(1024, 512); x.fill();
        } else if (kind === 'clouds') {
            grad([[0, '#F9B4C4'], [0.5, '#FBD3C6'], [1, '#FFEBD6']]);
            glow(650, 300, 300, 'rgba(255,255,235,.8)');
            for (i = 0; i < 26; i++) {
                var cx = r() * 1024, cy = 110 + r() * 300, sc = 0.6 + r() * 1.1;
                x.fillStyle = 'rgba(255,255,255,' + (0.35 + r() * 0.4) + ')';
                for (var k = 0; k < 6; k++) { x.beginPath(); x.arc(cx + (k - 3) * 30 * sc, cy + Math.sin(k * 2) * 10, (22 + r() * 22) * sc, 0, 7); x.fill(); }
            }
        } else {
            grad([[0, '#7CC4E8'], [0.6, '#CDE9F2'], [1, '#FDF4D7']]);
            glow(800, 130, 240, 'rgba(255,250,215,.9)');
            ['#9CC48B', '#6FA66F', '#4E8A58'].forEach(function (col, li) {
                x.fillStyle = col;
                x.beginPath(); x.moveTo(0, 512);
                for (var hx = 0; hx <= 1024; hx += 32) x.lineTo(hx, 345 + li * 46 + Math.sin(hx / (130 - li * 22) + li * 2) * (34 - li * 6));
                x.lineTo(1024, 512); x.fill();
                for (var tr = 0; tr < 24; tr++) { x.beginPath(); x.arc(r() * 1024, 390 + li * 46 + r() * 30, 6 + r() * 14, 0, 7); x.fill(); }
            });
        }
        return c;
    }

    function paintFloor(kind, th) {
        var c = canvas(512, 512), x = c.getContext('2d'), r = rng(kind.length * 311), i, g;
        if (kind === 'marble') {
            x.fillStyle = '#EFEAE2'; x.fillRect(0, 0, 512, 512);
            for (i = 0; i < 26; i++) {
                x.strokeStyle = 'rgba(150,140,125,' + (0.05 + r() * 0.13) + ')';
                x.lineWidth = 0.6 + r() * 2.2;
                x.beginPath();
                var px = r() * 512, py = r() * 512; x.moveTo(px, py);
                for (var k = 0; k < 5; k++) { px += (r() - 0.4) * 130; py += (r() - 0.4) * 130; x.lineTo(px, py); }
                x.stroke();
            }
            x.strokeStyle = 'rgba(120,110,95,.24)'; x.lineWidth = 2;
            x.strokeRect(0, 0, 512, 512); x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 512); x.moveTo(0, 256); x.lineTo(512, 256); x.stroke();
        } else if (kind === 'checker') {
            for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) {
                x.fillStyle = (a + b) % 2 ? '#2A1016' : '#EADBC1';
                x.fillRect(a * 256, b * 256, 256, 256);
            }
            for (i = 0; i < 26; i++) {
                x.strokeStyle = 'rgba(180,150,110,' + (0.06 + r() * 0.14) + ')'; x.lineWidth = 0.8 + r() * 1.6;
                x.beginPath(); x.moveTo(r() * 512, r() * 512); x.lineTo(r() * 512, r() * 512); x.stroke();
            }
            x.strokeStyle = 'rgba(201,162,75,.8)'; x.lineWidth = 3;
            x.strokeRect(0, 0, 512, 512); x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 512); x.moveTo(0, 256); x.lineTo(512, 256); x.stroke();
        } else if (kind === 'obsidian') {
            x.fillStyle = '#0B0E1B'; x.fillRect(0, 0, 512, 512);
            for (i = 0; i < 700; i++) { x.fillStyle = 'rgba(190,205,255,' + (r() * 0.5) + ')'; x.fillRect(r() * 512, r() * 512, 1.3, 1.3); }
            x.strokeStyle = 'rgba(200,170,100,.32)'; x.lineWidth = 2; x.strokeRect(0, 0, 512, 512);
        } else if (kind === 'terrazzo') {
            x.fillStyle = '#FBEDE8'; x.fillRect(0, 0, 512, 512);
            var cols = ['#E9B8AE', '#F6D8CE', '#D99C93', '#FFFFFF', '#C9A98B'];
            for (i = 0; i < 520; i++) {
                x.fillStyle = cols[Math.floor(r() * cols.length)];
                x.beginPath();
                var tx = r() * 512, ty = r() * 512, rad = 2 + r() * 7;
                x.moveTo(tx + rad, ty);
                for (var s = 1; s < 6; s++) x.lineTo(tx + Math.cos(s * 1.26) * rad * (0.6 + r() * 0.6), ty + Math.sin(s * 1.26) * rad * (0.6 + r() * 0.6));
                x.fill();
            }
        } else {
            for (var row = 0; row < 8; row++) {
                for (var col = -1; col < 5; col++) {
                    var base = 122 + r() * 46, offs = row % 2 ? 64 : 0;
                    x.fillStyle = 'rgb(' + Math.round(base + 44) + ',' + Math.round(base + 2) + ',' + Math.round(base - 44) + ')';
                    x.fillRect(col * 128 + offs, row * 64, 127, 63);
                    x.strokeStyle = 'rgba(70,40,20,.18)'; x.lineWidth = 1;
                    for (var ln = 0; ln < 5; ln++) { x.beginPath(); var ly = row * 64 + r() * 62; x.moveTo(col * 128 + offs, ly); x.lineTo(col * 128 + offs + 127, ly + (r() - 0.5) * 6); x.stroke(); }
                }
            }
        }
        var t = texture(c, { repeat: true, aniso: 4 });
        return t;
    }

    /** The light that falls on a wall, including its frames' pools. */
    function paintWall(th, lenM, frames, decor) {
        var ppm = Math.min(40, 2048 / lenM);
        var c = canvas(lenM * ppm, H * ppm), x = c.getContext('2d'), cw = c.width, ch = c.height, g, i;
        g = x.createLinearGradient(0, 0, 0, ch);
        g.addColorStop(0, th.wallTop); g.addColorStop(0.55, th.wall); g.addColorStop(1, th.wallLow);
        x.fillStyle = g; x.fillRect(0, 0, cw, ch);

        if (decor === 'royal') {
            // a band of jali along the top
            x.strokeStyle = rgba(th.accent, 0.5); x.lineWidth = 1.2;
            for (i = 0; i < cw; i += ppm * 0.8) {
                x.beginPath(); x.arc(i, ch * 0.075, ppm * 0.28, 0, 7); x.stroke();
                x.beginPath(); x.moveTo(i, ch * 0.075 - ppm * 0.28); x.lineTo(i + ppm * 0.4, ch * 0.075); x.lineTo(i, ch * 0.075 + ppm * 0.28); x.lineTo(i - ppm * 0.4, ch * 0.075); x.closePath(); x.stroke();
            }
            x.fillStyle = rgba(th.accent, 0.8); x.fillRect(0, ch * 0.135, cw, 2.4); x.fillRect(0, ch * 0.005, cw, 2.4);
        } else if (decor === 'blush') {
            // wainscot panels
            x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3;
            for (i = 0; i < lenM; i += 1.5) x.strokeRect(i * ppm + 8, ch * 0.76, 1.5 * ppm - 16, ch * 0.19);
            x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, ch * 0.74, cw, 3);
        } else if (decor === 'garden') {
            // a faint leaf print
            var r = rng(Math.round(lenM * 41) + 7);
            x.fillStyle = rgba(th.panel, 0.05);
            for (i = 0; i < lenM * 11; i++) {
                x.save(); x.translate(r() * cw, r() * ch); x.rotate(r() * 6.3);
                x.beginPath(); x.ellipse(0, 0, ppm * 0.09, ppm * 0.26, 0, 0, 7); x.fill(); x.restore();
            }
        } else if (decor === 'midnight') {
            x.strokeStyle = rgba(th.accent, 0.35); x.lineWidth = 1.6;
            x.beginPath(); x.moveTo(0, ch * 0.09); x.lineTo(cw, ch * 0.09); x.moveTo(0, ch * 0.93); x.lineTo(cw, ch * 0.93); x.stroke();
        } else {
            x.strokeStyle = 'rgba(120,110,95,.09)'; x.lineWidth = 1.5;
            for (i = 0; i < lenM; i += SP / 2) { x.beginPath(); x.moveTo(i * ppm, 0); x.lineTo(i * ppm, ch); x.stroke(); }
        }

        frames.forEach(function (f) {
            var cx = f.t * ppm, cy = ch - f.cy * ppm, w2 = (f.w / 2 + 0.55) * ppm, h2 = (f.h / 2 + 0.6) * ppm;
            if (decor === 'royal') {
                // a Mughal arch behind each frame
                x.fillStyle = rgba(th.panel, 0.62); x.strokeStyle = rgba(th.accent, 0.95); x.lineWidth = 2.6;
                x.beginPath();
                x.moveTo(cx - w2, ch - 0.15 * ppm); x.lineTo(cx - w2, cy - h2 * 0.5);
                x.bezierCurveTo(cx - w2, cy - h2 * 1.05, cx - w2 * 0.3, cy - h2 * 1.1, cx, cy - h2 * 1.45);
                x.bezierCurveTo(cx + w2 * 0.3, cy - h2 * 1.1, cx + w2, cy - h2 * 1.05, cx + w2, cy - h2 * 0.5);
                x.lineTo(cx + w2, ch - 0.15 * ppm); x.closePath(); x.fill(); x.stroke();
            }
            x.save();
            x.globalCompositeOperation = 'screen';
            x.translate(cx, cy - h2 * 0.25); x.scale(1, 1.25);
            var rad = (f.w * 0.5 + 1.5) * ppm;
            g = x.createRadialGradient(0, 0, rad * 0.1, 0, 0, rad);
            var hot = th.dark ? '#FFE9BD' : '#FFFBEF';
            g.addColorStop(0, rgba(hot, th.pool)); g.addColorStop(0.6, rgba(hot, th.pool * 0.4)); g.addColorStop(1, rgba(hot, 0));
            x.fillStyle = g; x.beginPath(); x.arc(0, 0, rad, 0, 7); x.fill();
            x.restore();
            // the frame's own soft shadow, a little below it
            x.fillStyle = 'rgba(0,0,0,.14)';
            x.filter = 'blur(' + Math.round(ppm * 0.07) + 'px)';
            x.fillRect(cx - f.w / 2 * ppm, cy - f.h / 2 * ppm + ppm * 0.09, f.w * ppm, f.h * ppm);
            x.filter = 'none';
        });

        // the fine grain of real plaster
        var grain = rng(Math.round(lenM * 7) + 3);
        for (i = 0; i < lenM * 90; i++) { x.fillStyle = 'rgba(' + (grain() > 0.5 ? '255,255,255' : '0,0,0') + ',.018)'; x.fillRect(grain() * cw, grain() * ch, 2, 2); }
        // corners and the wall's foot fall off into shade
        g = x.createLinearGradient(0, 0, 0, ch);
        g.addColorStop(0, 'rgba(0,0,0,.16)'); g.addColorStop(0.08, 'rgba(0,0,0,0)'); g.addColorStop(0.88, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.22)');
        x.fillStyle = g; x.fillRect(0, 0, cw, ch);
        return texture(c, { aniso: 2 });
    }

    function paintCeiling(th, lenM) {
        var c = canvas(256, Math.min(1024, lenM * 24)), x = c.getContext('2d'), g, i;
        x.fillStyle = th.ceiling; x.fillRect(0, 0, c.width, c.height);
        if (th.sky === 'stars') {
            var r = rng(Math.round(lenM * 13) + 3);
            for (i = 0; i < lenM * 24; i++) { x.fillStyle = 'rgba(220,230,255,' + (0.2 + r() * 0.8) + ')'; var q = r() * 1.6 + 0.3; x.beginPath(); x.arc(r() * 256, r() * c.height, q, 0, 7); x.fill(); }
        }
        [0.25, 0.75].forEach(function (u) {
            g = x.createLinearGradient((u - 0.22) * 256, 0, (u + 0.22) * 256, 0);
            var glow = rgba(th.strip, th.dark ? 0.32 : 0.6);
            g.addColorStop(0, rgba(th.strip, 0)); g.addColorStop(0.5, glow); g.addColorStop(1, rgba(th.strip, 0));
            x.fillStyle = g; x.fillRect(0, 0, 256, c.height);
        });
        g = x.createLinearGradient(0, 0, 256, 0);
        g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(0.12, 'rgba(0,0,0,0)'); g.addColorStop(0.88, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)');
        x.fillStyle = g; x.fillRect(0, 0, 256, c.height);
        return texture(c);
    }

    /** Light and shade on a hall's floor, grey, 0..1 is multiplied over the stone. */
    function paintFloorLight(th, lenM, frames, spots) {
        var ppm = 12, c = canvas(WX * 2 * ppm, Math.min(1024, lenM * ppm)), x = c.getContext('2d'), g;
        var sy = c.height / lenM, v = Math.round(th.floorLight * 255);
        x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(0, 0, c.width, c.height);
        x.globalCompositeOperation = 'lighter';
        frames.forEach(function (f) {
            if (f.wall === 'end') return;
            var cx = (f.side * (WX - 1.5) + WX) * ppm, cy = f.z * sy, rad = 2.6 * ppm;
            g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
            g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        });
        x.globalCompositeOperation = 'multiply';
        g = x.createLinearGradient(0, 0, c.width, 0);
        g.addColorStop(0, 'rgb(150,150,150)'); g.addColorStop(0.1, 'rgb(255,255,255)'); g.addColorStop(0.9, 'rgb(255,255,255)'); g.addColorStop(1, 'rgb(150,150,150)');
        x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
        spots.forEach(function (s) {
            var cx = (s.x + WX) * ppm, cy = s.z * sy, rx = s.rx * ppm, rz = s.rz * sy;
            x.save(); x.translate(cx, cy); x.scale(1, rz / rx);
            g = x.createRadialGradient(0, 0, rx * 0.35, 0, 0, rx);
            g.addColorStop(0, 'rgb(120,120,120)'); g.addColorStop(1, 'rgb(255,255,255)');
            x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, 7); x.fill(); x.restore();
        });
        var t = texture(c, { linear: true });
        t.flipY = false; // z = 0 is the top of this canvas
        return t;
    }

    function makeMatcap(hex, dark) {
        var c = canvas(128, 128), x = c.getContext('2d'), base = new T.Color(); base.setStyle(hex, T.SRGBColorSpace);
        var g = x.createRadialGradient(46, 40, 4, 64, 64, 78);
        g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.2, hex); g.addColorStop(0.62, rgba(hex, 1));
        g.addColorStop(0.86, dark || '#3B2A16'); g.addColorStop(1, '#120C06');
        x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128);
        x.fillStyle = g; x.beginPath(); x.arc(64, 64, 64, 0, 7); x.fill();
        g = x.createRadialGradient(84, 96, 2, 84, 96, 26);
        g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, 128, 128);
        return texture(c);
    }

    function softDot(size, stops) {
        var c = canvas(size, size), x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
        x.fillStyle = g; x.fillRect(0, 0, size, size);
        return texture(c);
    }
    M.softDot = softDot;

    /* ---------------- floor material with the mirror ---------------- */

    function floorMaterial(base, light, shared, th) {
        return new T.ShaderMaterial({
            uniforms: {
                tBase: { value: base }, tLight: { value: light }, tMirror: shared.tMirror, texM: shared.texM,
                uMirror: { value: 0 }, uTile: { value: 1 / 4 }, uStrength: { value: th.reflect }, uView: shared.uView
            },
            vertexShader: [
                'varying vec3 vW; varying vec2 vL; varying vec4 vR;',
                'uniform mat4 texM;',
                'void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vL = uv; vR = texM * wp; gl_Position = projectionMatrix * viewMatrix * wp; }'
            ].join('\n'),
            fragmentShader: [
                'uniform sampler2D tBase; uniform sampler2D tLight; uniform sampler2D tMirror;',
                'uniform float uMirror; uniform float uTile; uniform float uStrength; uniform vec3 uView;',
                'varying vec3 vW; varying vec2 vL; varying vec4 vR;',
                'void main(){',
                '  vec3 col = texture2D(tBase, vW.xz * uTile).rgb * texture2D(tLight, vL).r;',
                '  if (uMirror > 0.5) {',
                '    vec2 p = vR.xy / vR.w;',
                '    float d = clamp(distance(vW, uView) / 40.0, 0.0, 1.0);',
                '    float b = 0.0028 + 0.004 * (1.0 - d);',
                '    vec3 m = texture2D(tMirror, p).rgb * 0.4;',
                '    m += texture2D(tMirror, p + vec2(b, 0.0)).rgb * 0.15;',
                '    m += texture2D(tMirror, p - vec2(b, 0.0)).rgb * 0.15;',
                '    m += texture2D(tMirror, p + vec2(0.0, b * 2.2)).rgb * 0.15;',
                '    m += texture2D(tMirror, p - vec2(0.0, b * 2.2)).rgb * 0.15;',
                '    vec3 v = normalize(uView - vW);',
                '    float f = uStrength * (0.55 + 0.75 * pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0));',
                '    col = mix(col, m, clamp(f, 0.0, 0.92));',
                '  }',
                '  gl_FragColor = vec4(col, 1.0);',
                '  #include <colorspace_fragment>',
                '}'
            ].join('\n')
        });
    }

    /* ---------------- the plan ---------------- */

    function frameSize(aspect, big) {
        var maxW = big ? 4.2 : 3.2, maxH = big ? 2.9 : 2.5, a = aspect > 0.2 ? aspect : 1.33;
        a = Math.max(0.5, Math.min(2.4, a));
        var fw = maxW, fh = fw / a;
        if (fh > maxH) { fh = maxH; fw = fh * a; }
        return { w: fw, h: fh, a: a };
    }

    /** Works out every hall's length and where each photo hangs. Pure maths. */
    M.plan = function (payload, photos) {
        var src = (payload.halls || []).map(function (h) {
            return {
                title: h.title || '', sub: h.sub || '',
                photos: (h.photos || []).filter(function (p) { return photos[p.s]; })
            };
        }).filter(function (h, i) { return h.photos.length > 0 || i === 0; });
        if (!src.length) src = [{ title: '', sub: '', photos: [] }];

        var solo = src.length === 1, frames = [], plan = { halls: [], frames: frames, levels: src.length };
        src.forEach(function (hall, i) {
            var n = hall.photos.length, y0 = i * FH, list = [], len;
            function hang(p, x, z, side, wall, big) {
                var size = frameSize(p.a, big), f = {
                    hall: i, idx: frames.length, slot: p.s, url: photos[p.s], caption: p.c || '', date: p.d || '',
                    w: size.w, h: size.h, side: side, wall: wall, big: !!big,
                    x: x, y: y0 + 2.75, z: z, cy: 2.75
                };
                frames.push(f); list.push(f);
                return f;
            }
            if (i === 0) {
                var secs = Math.max(1, Math.ceil(n / 2));
                len = ENTRY + secs * SP + 2.5;
                hall.photos.forEach(function (p, j) {
                    var s = Math.floor(j / 2), side = j % 2 ? 1 : -1;
                    hang(p, side * WX, len - ENTRY - (s + 0.5) * SP, side, side < 0 ? 'left' : 'right', (s + 1) % 3 === 0);
                });
            } else {
                var rest = Math.max(0, n - 1), left = Math.ceil(rest / 2), right = rest - left;
                var secsU = Math.max(1, left);
                len = 3 + secsU * SP + 3;
                hall.photos.slice(0, left).forEach(function (p, j) { hang(p, -WX, 3 + (j + 0.5) * SP, -1, 'left', (j + 1) % 3 === 0); });
                if (n) hang(hall.photos[left], 0, len, 0, 'end', true);
                hall.photos.slice(left + 1).forEach(function (p, j) {
                    hang(p, WX, 3 + (right - 1 - j + 0.5) * SP * (left / Math.max(1, right)), 1, 'right', (j + 1) % 3 === 0);
                });
            }
            list.forEach(function (f) {
                f.stand = f.wall === 'end' ? { x: 0, y: y0, z: len - 3 } : { x: f.side * (WX - 2.7), y: y0, z: f.z };
                f.t = f.wall === 'left' ? len - f.z : (f.wall === 'right' ? f.z : WX - f.x);
            });
            plan.halls.push({ i: i, y: y0, len: len, title: hall.title, sub: hall.sub, frames: list });
        });

        // where you can walk: rectangles joined by links
        var regs = plan.regions = {}, R = WX - 0.4, last = plan.levels - 1;
        function reg(id, x0, x1, z0, z1, y, links) { regs[id] = { id: id, x0: x0, x1: x1, z0: z0, z1: z1, y: y, links: links }; }
        plan.halls.forEach(function (h, i) {
            var y = h.y, flat = function () { return y; };
            if (solo) {
                reg('h0', -R, R, 0, h.len - 0.5, flat, ['a0']);
                reg('a0', -R, R, -RUN - LAND + 0.4, 0, flat, ['h0']);
                return;
            }
            reg('h' + i, -R, R, 0, h.len - 0.5, flat, i < last ? ['b' + i, 's' + i] : ['b' + i]);
            reg('b' + i, -R, -MID - 0.15, -RUN, 0, flat, ['h' + i, 'l' + i]);
            reg('l' + i, -R, R, -RUN - LAND + 0.4, -RUN, flat, i ? ['b' + i, 's' + (i - 1)] : ['b' + i]);
            if (i < last) {
                reg('s' + i, MID + 0.15, R, -RUN, 0, function (x, z) { return y + FH * Math.min(1, Math.max(0, -z / RUN)); }, ['h' + i, 'l' + (i + 1)]);
            }
        });
        plan.solo = solo;
        return plan;
    };

    /* ---------------- building it ---------------- */

    function buildFrame(b, f, th, group, shared) {
        // everything in the frame's own axes (+z out of the wall), then swung onto it
        var parts = new Batch(), bar = 0.1, mat = f.big ? 0.26 : 0.2, w = f.w, h = f.h, d = 0.09;
        var W2 = w / 2 + mat, H2 = h / 2 + mat, kind = th.frame === th.accent || th.frame === th.trim ? 'metal' : 'solid';
        bx(parts, W2 * 2 + bar * 2, bar, d, 0, H2 + bar / 2, d / 2, th.frame, kind);
        bx(parts, W2 * 2 + bar * 2, bar, d, 0, -H2 - bar / 2, d / 2, th.frame, kind);
        bx(parts, bar, H2 * 2, d, -W2 - bar / 2, 0, d / 2, th.frame, kind);
        bx(parts, bar, H2 * 2, d, W2 + bar / 2, 0, d / 2, th.frame, kind);
        bx(parts, W2 * 2, H2 * 2, 0.02, 0, 0, 0.02, th.mat, 'solid');
        // the bevel cut around the photo
        bx(parts, w + 0.05, h + 0.05, 0.012, 0, 0, 0.033, '#D9D2C4', 'solid');
        f.frameW = W2 * 2 + bar * 2; f.frameH = H2 * 2 + bar * 2;
        var ry = f.wall === 'left' ? Math.PI / 2 : (f.wall === 'right' ? -Math.PI / 2 : Math.PI);
        f.ry = ry;
        var off = f.wall === 'end' ? new T.Vector3(f.x, f.y, f.z) : new T.Vector3(f.x, f.y, f.z);
        ['solid', 'metal'].forEach(function (k) {
            parts[k].forEach(function (g) { place(g, off.x, off.y, off.z, ry); b[k].push(g); });
        });

        var photo = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: th.dark ? '#2A2630' : '#E9E3D8' }));
        var n = new T.Vector3(0, 0, 1).applyAxisAngle(new T.Vector3(0, 1, 0), ry);
        photo.position.set(off.x + n.x * 0.05, off.y, off.z + n.z * 0.05);
        photo.rotation.y = ry;
        photo.updateMatrix(); photo.matrixAutoUpdate = false;
        photo.userData.frame = f;
        f.mesh = photo; f.normal = n;
        group.add(photo);
    }

    function plaqueAtlas(frames, th) {
        var list = frames.filter(function (f) { return f.caption || f.date; });
        if (!list.length) return null;
        var cols = 3, cw = 340, ch = 102, c = canvas(cols * cw, Math.ceil(list.length / cols) * ch), x = c.getContext('2d');
        list.forEach(function (f, i) {
            var px = (i % cols) * cw, py = Math.floor(i / cols) * ch, cap = String(f.caption || '');
            x.fillStyle = th.dark ? '#1A1416' : '#FFFFFF';
            x.fillRect(px + 2, py + 2, cw - 4, ch - 4);
            x.strokeStyle = rgba(th.accent, 0.8); x.lineWidth = 2; x.strokeRect(px + 7, py + 7, cw - 14, ch - 14);
            x.fillStyle = th.dark ? '#F4E7CB' : '#2B2622';
            x.textAlign = 'center'; x.textBaseline = 'middle';
            x.font = '600 25px "Playfair Display", Georgia, serif';
            var lines = wrapText(x, cap, cw - 40).slice(0, 2), top = py + (f.date ? 34 : 50) - (lines.length - 1) * 13;
            lines.forEach(function (l, li) { x.fillText(l, px + cw / 2, top + li * 27); });
            if (f.date) {
                x.font = '500 17px "DM Sans", Arial, sans-serif';
                x.fillStyle = th.dark ? '#D5B97A' : '#8A7A62';
                x.fillText(String(f.date), px + cw / 2, py + ch - 22);
            }
            f.plaque = { u0: px / c.width, u1: (px + cw) / c.width, v0: 1 - (py + ch) / c.height, v1: 1 - py / c.height };
        });
        var quads = [];
        list.forEach(function (f) {
            var pw = 1.34, ph = 0.4, cy = f.y - f.frameH / 2 - 0.36, g = new T.PlaneGeometry(pw, ph), uv = g.attributes.uv, q = f.plaque;
            uv.setXY(0, q.u0, q.v1); uv.setXY(1, q.u1, q.v1); uv.setXY(2, q.u0, q.v0); uv.setXY(3, q.u1, q.v0);
            quads.push(place(g, f.x + f.normal.x * 0.035, cy, f.z + f.normal.z * 0.035, f.ry));
        });
        return { quads: quads, map: texture(c, { aniso: 4 }) };
    }

    function lettering(world, group, text, sub, th, x0, z0, x1, z1, y, wide) {
        var c = canvas(1024, 320), x = c.getContext('2d');
        x.textAlign = 'center'; x.textBaseline = 'middle';
        var size = 104, tt = String(text || '');
        x.font = '600 ' + size + 'px "Playfair Display", Georgia, serif';
        while (x.measureText(tt).width > 960 && size > 40) { size -= 4; x.font = '600 ' + size + 'px "Playfair Display", Georgia, serif'; }
        x.fillStyle = th.ink; x.fillText(tt, 512, 110);
        x.fillStyle = th.accent; x.fillRect(452, 186, 120, 3);
        if (sub) {
            x.fillStyle = th.sub;
            x.font = '500 38px "DM Sans", Arial, sans-serif';
            var lines = wrapText(x, sub, 940).slice(0, 2);
            lines.forEach(function (l, i) { x.fillText(l, 512, 234 + i * 46); });
        }
        var t = texture(c, { aniso: 4 });
        var h = wide / 3.2;
        var mesh = new T.Mesh(wallQuad(x0, z0, x1, z1, y - h / 2, y + h / 2), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false }));
        mesh.matrixAutoUpdate = false;
        mesh.renderOrder = 2;
        group.add(mesh);
        world.mats.push(mesh.material); world.texs.push(t);
        return mesh;
    }

    function plant(b, x, y, z, th, scale) {
        var s = scale || 1, r = rng(Math.round((x + 20) * 13 + (z + 90) * 7));
        cyl(b, 0.34 * s, 0.25 * s, 0.56 * s, x, y + 0.28 * s, z, th.pot);
        cyl(b, 0.32 * s, 0.32 * s, 0.02, x, y + 0.56 * s, z, '#4A3A2C');
        for (var i = 0; i < 13; i++) {
            var a = r() * 6.3, tilt = 0.25 + r() * 0.72, len = (0.75 + r() * 0.75) * s;
            var g = new T.SphereGeometry(0.15 * s, 6, 5);
            g.scale(1, len / 0.3, 0.3);
            g.translate(0, len / 2, 0);
            place(g, x, y + 0.55 * s, z, a, 0, 0);
            var q = new T.Matrix4().makeRotationAxis(new T.Vector3(Math.cos(a), 0, -Math.sin(a)).normalize(), tilt);
            var back = new T.Matrix4().makeTranslation(x, y + 0.55 * s, z);
            var fwd = new T.Matrix4().makeTranslation(-x, -y - 0.55 * s, -z);
            g.applyMatrix4(fwd); g.applyMatrix4(q); g.applyMatrix4(back);
            b.push(g, i % 3 ? th.leaf : '#5FA368');
        }
    }

    function bench(b, x, y, z, th) {
        bx(b, 0.74, 0.13, 2.1, x, y + 0.47, z, th.bench);
        bx(b, 0.78, 0.04, 2.14, x, y + 0.39, z, th.trim, 'metal');
        [-0.86, 0.86].forEach(function (dz) {
            bx(b, 0.62, 0.38, 0.06, x, y + 0.2, z + dz, th.trim, 'metal');
        });
    }

    function heartGeometry() {
        var s = new T.Shape();
        s.moveTo(0, 0.25);
        s.bezierCurveTo(0, 0.42, -0.2, 0.52, -0.34, 0.42);
        s.bezierCurveTo(-0.56, 0.26, -0.42, 0.0, 0, -0.34);
        s.bezierCurveTo(0.42, 0.0, 0.56, 0.26, 0.34, 0.42);
        s.bezierCurveTo(0.2, 0.52, 0, 0.42, 0, 0.25);
        var g = new T.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 4, curveSegments: 14 });
        g.center();
        return g;
    }
    M.heartGeometry = heartGeometry;

    function balustrade(b, th, x0, y0, z0, x1, y1, z1) {
        // glass between posts, a timber rail on top
        var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, lenXZ = Math.sqrt(dx * dx + dz * dz), len = Math.sqrt(lenXZ * lenXZ + dy * dy);
        var ry = Math.atan2(dx, dz), rx = -Math.atan2(dy, lenXZ), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
        var mk = function (sx, sy, sz, ox, oy, hex, kind) {
            var g = new T.BoxGeometry(sx, sy, sz);
            g.translate(ox, oy, 0);
            _e.set(rx, ry, 0, 'YXZ'); _q.setFromEuler(_e); _p.set(cx, cy, cz); _m.compose(_p, _q, _s);
            g.applyMatrix4(_m);
            _e.set(0, 0, 0, 'XYZ');
            b.push(g, hex, kind);
        };
        mk(0.025, 0.96, len - 0.1, 0, 0.56, '#FFFFFF', 'glass');
        mk(0.09, 0.06, len + 0.06, 0, 1.08, th.rail, 'solid');
        mk(0.05, 0.05, len, 0, 0.06, th.accent, 'metal');
        var posts = Math.max(1, Math.round(len / 1.5));
        for (var n = 0; n <= posts; n++) {
            var q = n / posts;
            cyl(b, 0.028, 0.028, 1.06, x0 + dx * q, y0 + dy * q + 0.53, z0 + dz * q, th.accent, 'metal', 8);
        }
    }

    /** A rail fixed to a wall, following the stairs. */
    function wallRail(b, th, x, y0, z0, y1, z1) {
        var dy = y1 - y0, dz = z1 - z0, len = Math.sqrt(dy * dy + dz * dz), rx = Math.atan2(dy, -dz);
        var g = new T.CylinderGeometry(0.035, 0.035, len, 8);
        g.rotateX(Math.PI / 2 + rx);
        g.translate(x, (y0 + y1) / 2 + 1, (z0 + z1) / 2);
        b.push(g, th.rail, 'solid');
        var side = x > 0 ? 1 : -1;
        for (var n = 0; n <= 6; n++) {
            var q = n / 6;
            bx(b, 0.14, 0.03, 0.03, x + side * 0.07, y0 + dy * q + 0.97, z0 + dz * q, th.accent, 'metal');
        }
    }

    function buildAtrium(world, plan, th, group) {
        var b = new Batch(), top = (plan.levels - 1) * FH + H + 1.4, zb = -RUN - LAND, i;
        // tall walls painted floor by floor, so each level reads like the hall beside it
        var sideTex = (function () {
            var ch = 2048, c = canvas(512, ch), x = c.getContext('2d'), g, r = rng(19), scale = ch / top;
            for (var lvl = plan.levels; lvl >= 0; lvl--) {
                var y0 = ch - lvl * FH * scale, y1 = y0 - FH * scale;
                g = x.createLinearGradient(0, y1, 0, y0);
                g.addColorStop(0, th.wallTop); g.addColorStop(0.6, th.wall); g.addColorStop(1, th.wallLow);
                x.fillStyle = g; x.fillRect(0, y1, 512, y0 - y1);
                x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(0, y1, 512, 7);
                g = x.createLinearGradient(0, y0 - 40, 0, y0);
                g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.2)');
                x.fillStyle = g; x.fillRect(0, y0 - 40, 512, 40);
                x.fillStyle = rgba(th.accent, 0.75); x.fillRect(0, y0 - 5, 512, 3);
                x.save(); x.globalCompositeOperation = 'screen';
                var cy = y0 - 2.8 * scale;
                g = x.createRadialGradient(256, cy, 10, 256, cy, 340);
                g.addColorStop(0, rgba(th.dark ? '#FFE9BD' : '#FFFBEF', th.pool)); g.addColorStop(1, rgba('#FFFBEF', 0));
                x.fillStyle = g; x.fillRect(0, y1, 512, y0 - y1);
                x.restore();
            }
            for (i = 0; i < 2400; i++) { x.fillStyle = 'rgba(' + (r() > 0.5 ? '255,255,255' : '0,0,0') + ',.018)'; x.fillRect(r() * 512, r() * ch, 2, 2); }
            var t = texture(c, { aniso: 4 });
            return t;
        })();
        world.texs.push(sideTex);
        var sideMat = new T.MeshBasicMaterial({ map: sideTex, side: T.DoubleSide });
        world.mats.push(sideMat);
        var tall = [[-WX, zb, -WX, 0], [WX, zb, WX, 0]];
        if (!plan.solo) tall.push([-MID, -RUN, -MID, 0], [MID, -RUN, MID, 0]);
        tall.forEach(function (q) {
            var m = new T.Mesh(wallQuad(q[0], q[1], q[2], q[3], 0, top), sideMat);
            m.matrixAutoUpdate = false; group.add(m);
        });
        if (!plan.solo) {
            // the end of the spine faces the hall: which floor, which way
            var spine = canvas(170, 1024), sx = spine.getContext('2d'), sc = 1024 / top;
            sx.fillStyle = th.panel; sx.fillRect(0, 0, 170, 1024);
            sx.textAlign = 'center'; sx.textBaseline = 'middle';
            for (i = 0; i < plan.levels; i++) {
                var cyy = 1024 - (i * FH + 2.7) * sc;
                sx.fillStyle = th.dark ? th.ink : '#FFFFFF';
                sx.font = '600 58px "Playfair Display", Georgia, serif';
                sx.fillText('L' + (i + 1), 85, cyy);
                sx.fillStyle = rgba(th.accent, 0.9); sx.fillRect(50, cyy + 38, 70, 3);
            }
            var spineTex = texture(spine, { aniso: 4 });
            var capMat = new T.MeshBasicMaterial({ map: spineTex, side: T.DoubleSide });
            var cap = new T.Mesh(wallQuad(-MID, 0, MID, 0, 0, top), capMat);
            cap.matrixAutoUpdate = false; group.add(cap);
            world.texs.push(spineTex); world.mats.push(capMat);
            bx(b, MID * 2, top, 0.04, 0, top / 2, -RUN, th.wallLow);
        }

        // the view
        var skyTex = texture(paintSky(th.sky), { aniso: 4 });
        world.texs.push(skyTex);
        var skyMat = new T.MeshBasicMaterial({ map: skyTex, side: T.DoubleSide, fog: false });
        world.mats.push(skyMat);
        var skyW = 230, skyH = Math.max(115, top + 40);
        // hung so the skyline sits at eye height from the ground floor
        var sky = new T.Mesh(wallQuad(-skyW / 2, zb - 70, skyW / 2, zb - 70, -62, -62 + skyH), skyMat);
        sky.matrixAutoUpdate = false; group.add(sky);
        world.skyMat = skyMat;

        // the glass wall and its bars
        bx(b, 0.14, top, 0.14, 0, top / 2, zb, th.dark ? th.trim : '#2B2622', th.dark ? 'metal' : 'solid');
        for (i = -2; i <= 2; i++) if (i) bx(b, 0.1, top, 0.1, i * WX / 2.5, top / 2, zb, th.dark ? th.trim : '#2B2622', th.dark ? 'metal' : 'solid');
        for (i = 0; i < plan.levels; i++) {
            bx(b, WX * 2, 0.5, 0.2, 0, i * FH - 0.1, zb, th.dark ? th.trim : '#2B2622', th.dark ? 'metal' : 'solid');
            bx(b, WX * 2, 0.08, 0.1, 0, i * FH + H * 0.55, zb, th.dark ? th.trim : '#2B2622', th.dark ? 'metal' : 'solid');
        }
        // skylight
        var skylight = new T.Mesh(flat(-WX, zb, WX, 0, top, true), new T.MeshBasicMaterial({ color: th.dark ? th.ceiling : '#FFFDF6', side: T.DoubleSide }));
        skylight.matrixAutoUpdate = false; group.add(skylight); world.mats.push(skylight.material);
        for (i = 0; i <= 5; i++) bx(b, WX * 2, 0.2, 0.14, 0, top - 0.1, zb + (i / 5) * (RUN + LAND), th.trim);

        // floors, flights, railings
        var woody = rng(41);
        plan.halls.forEach(function (hall, lvl) {
            var y = hall.y;
            if (plan.solo) return;
            if (lvl > 0) {
                // the passage back to the hall and the landing under the glass; stone tops, plaster edges
                bx(b, WX - MID, 0.36, RUN, -(WX + MID) / 2, y - 0.2, -RUN / 2, th.wallLow);
                bx(b, WX * 2, 0.36, LAND, 0, y - 0.2, -RUN - LAND / 2, th.wallLow);
                bx(b, WX * 2, 0.05, 0.05, 0, y - 0.06, -RUN - LAND + 0.05, th.accent, 'metal');
            }
            if (lvl < plan.levels - 1) {
                var steps = 20, rise = FH / steps, run = RUN / steps, cx = (MID + WX) / 2, sw = WX - MID;
                for (var s = 0; s < steps; s++) {
                    var sy = y + s * rise, sz = -s * run;
                    var tint = new T.Color(); tint.setStyle(th.tread, T.SRGBColorSpace); tint.multiplyScalar(0.92 + woody() * 0.14);
                    bx(b, sw, 0.05, run + 0.03, cx, sy + rise - 0.03, sz - run / 2, '#' + tint.getHexString(T.SRGBColorSpace));
                    bx(b, sw, rise, 0.03, cx, sy + rise / 2, sz - 0.015, th.riser);
                    bx(b, sw, 0.014, 0.05, cx, sy + rise - 0.012, sz - 0.01, th.accent, 'metal');
                    if (s % 2 === 0) bx(b, sw - 0.3, 0.015, 0.02, cx, sy + rise * 0.1, sz + 0.012, th.strip, 'glow');
                }
                // the slab under the flight, and the strings that hide the step ends
                var slabLen = Math.sqrt(RUN * RUN + FH * FH), ang = Math.atan2(FH, RUN);
                var slab = new T.BoxGeometry(sw, 0.3, slabLen);
                place(slab, cx, y + FH / 2 - 0.26, -RUN / 2, 0, ang);
                b.push(slab, th.wallLow);
                [MID + 0.05, WX - 0.05].forEach(function (rx2) {
                    var str = new T.BoxGeometry(0.1, 0.62, slabLen + 0.3);
                    place(str, rx2, y + FH / 2 + 0.06, -RUN / 2, 0, ang);
                    b.push(str, th.trim);
                    wallRail(b, th, rx2 > 2 ? rx2 - 0.1 : rx2 + 0.1, y, 0, y + FH, -RUN);
                });
                // a light under the passage above
                bx(b, 0.26, 0.04, RUN - 1.4, -(WX + MID) / 2, y + FH - 0.4, -RUN / 2, th.strip, 'glow');
                bx(b, WX * 2 - 1, 0.04, 0.26, 0, y + FH - 0.4, -RUN - LAND / 2, th.strip, 'glow');
            } else if (lvl > 0) {
                // top floor: nothing above the last flight, so rail off the drop
                balustrade(b, th, MID, y, 0, WX, y, 0);
                balustrade(b, th, MID, y, -RUN, WX, y, -RUN);
            }
        });

        // which floor you are on, and what is up the stairs
        plan.halls.forEach(function (hall, lvl) {
            if (plan.solo) return;
            if (lvl > 0) lettering(world, group, 'Floor ' + (lvl + 1), hall.title || '', th, -MID - 0.02, -RUN + 1.2, -MID - 0.02, -1.6, hall.y + 2.9, 5.6);
            var next = plan.halls[lvl + 1];
            if (next) lettering(world, group, 'Up to floor ' + (lvl + 2), next.title || '', th, MID + 0.02, -0.5, MID + 0.02, -5, hall.y + 3.6, 4.4);
        });

        if (plan.solo) {
            // one hall: the glass wall closes the hall with a seating bay
            bench(b, -3.2, 0, -RUN + 1, th);
            bench(b, 3.2, 0, -RUN + 1, th);
            plant(b, -WX + 0.8, 0, -1, th, 1.2);
            plant(b, WX - 0.8, 0, -1, th, 1.2);
            world.colliders.push({ x0: -3.7, x1: -2.7, z0: -RUN - 0.2, z1: -RUN + 2.2, y0: 0, y1: 1 });
            world.colliders.push({ x0: 2.7, x1: 3.7, z0: -RUN - 0.2, z1: -RUN + 2.2, y0: 0, y1: 1 });
        } else {
            plant(b, -WX + 0.9, 0, -RUN - 1.6, th, 1.25);
            plant(b, WX - 0.9, 0, -RUN - 1.6, th, 1.25);
            world.colliders.push({ cx: -WX + 0.9, cz: -RUN - 1.6, r: 0.55, y0: 0, y1: 1 });
            world.colliders.push({ cx: WX - 0.9, cz: -RUN - 1.6, r: 0.55, y0: 0, y1: 1 });
        }

        // the letter waits on a stand at the very end of the visit
        var endY = plan.solo ? 0 : plan.halls[plan.levels - 1].y, endZ = plan.solo ? -RUN - 0.7 : -RUN - 1.7;
        bx(b, 0.74, 0.08, 0.74, 0, endY + 0.04, endZ, th.accent, 'metal');
        bx(b, 0.56, 1.0, 0.56, 0, endY + 0.56, endZ, th.dark ? th.panel : '#FFFFFF');
        bx(b, 0.7, 0.05, 0.7, 0, endY + 1.08, endZ, th.accent, 'metal');
        world.colliders.push({ cx: 0, cz: endZ, r: 0.6, y0: endY - 0.5, y1: endY + 1 });

        var env = new T.Group();
        var letter = new T.Mesh(new T.BoxGeometry(0.46, 0.015, 0.32), new T.MeshBasicMaterial({ color: '#FFFBF0' }));
        letter.position.set(0, 1.135, 0); letter.rotation.y = 0.25;
        var seal = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.02, 14), new T.MeshBasicMaterial({ color: '#C8384E' }));
        seal.position.set(0, 1.15, 0);
        var halo = new T.Sprite(new T.SpriteMaterial({ map: M.softDot(128, [[0, rgba(th.strip, 0.9)], [0.35, rgba(th.strip, 0.28)], [1, rgba(th.strip, 0)]]), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
        halo.scale.set(2.2, 2.2, 1); halo.position.y = 1.3;
        env.add(letter, seal, halo);
        env.position.set(0, endY, endZ);
        env.userData.letter = true;
        letter.userData.letter = true;
        group.add(env);
        world.letter = { group: env, halo: halo, x: 0, y: endY, z: endZ, stand: { x: 0, y: endY, z: endZ + 1.5 } };
        world.pick.push(letter);
        world.texs.push(halo.material.map); world.mats.push(halo.material, letter.material, seal.material);

        var parts = new T.Group();
        mergeInto(parts, b.solid, world.solidMat);
        mergeInto(parts, b.metal, world.metalMat);
        mergeInto(parts, b.glow, world.glowMat);
        mergeInto(parts, b.glass, world.glassMat, 3);
        group.add(parts);
    }

    function buildHall(world, plan, hall, th, base) {
        var g = new T.Group(), b = new Batch(), y = hall.y, len = hall.len, i;
        var frames = hall.frames, photos = new T.Group();
        var decor = th.sky === 'palace' ? 'royal' : (th.sky === 'stars' ? 'midnight' : (th.sky === 'clouds' ? 'blush' : (th.sky === 'hills' ? 'garden' : 'plain')));
        g.name = 'hall' + hall.i;

        var spots = [], colls = [];
        var sectionCount = Math.floor((len - 2) / SP);
        for (i = 1; i < sectionCount; i += 2) {
            var bz = len - (hall.i === 0 ? ENTRY : 3) - i * SP;
            if (bz < 3.5) continue;
            if (i % 4 === 1) {
                bench(b, 0, y, bz, th);
                spots.push({ x: 0, z: bz, rx: 0.95, rz: 1.5 });
                colls.push({ x0: -0.5, x1: 0.5, z0: bz - 1.2, z1: bz + 1.2, y0: y - 0.5, y1: y + 1.2 });
            } else {
                bx(b, 0.78, 1.05, 0.78, 0, y + 0.525, bz, th.dark ? th.panel : '#FFFFFF');
                bx(b, 0.94, 0.07, 0.94, 0, y + 1.08, bz, th.accent, 'metal');
                bx(b, 0.94, 0.07, 0.94, 0, y + 0.035, bz, th.accent, 'metal');
                var heart = new T.Mesh(world.heartGeo, world.heartMat);
                heart.position.set(0, y + 1.68, bz); heart.scale.setScalar(0.62);
                g.add(heart);
                world.spin.push(heart);
                spots.push({ x: 0, z: bz, rx: 0.9, rz: 0.9 });
                colls.push({ cx: 0, cz: bz, r: 0.68, y0: y - 0.5, y1: y + 1.2 });
            }
        }
        // corner plants, clear of the stairs
        plant(b, -WX + 0.8, y, len - 0.9, th, 1.1); plant(b, WX - 0.8, y, len - 0.9, th, 1.1);
        colls.push({ cx: -WX + 0.8, cz: len - 0.9, r: 0.5, y0: y - 0.5, y1: y + 1.2 }, { cx: WX - 0.8, cz: len - 0.9, r: 0.5, y0: y - 0.5, y1: y + 1.2 });
        spots.push({ x: -WX + 0.8, z: len - 0.9, rx: 1, rz: 1 }, { x: WX - 0.8, z: len - 0.9, rx: 1, rz: 1 });
        world.colliders = world.colliders.concat(colls);

        // floor
        var light = paintFloorLight(th, len, frames, spots);
        var floorMat = floorMaterial(base.floor, light, base.shared, th);
        var floorGeos = [flatGrid(-WX, 0, WX, len, y, 2)];
        if (!plan.solo) {
            var lb = flatGrid(-WX, -RUN, -MID, 0, y, 2), ll = flatGrid(-WX, -RUN - LAND, WX, -RUN, y, 2);
            [lb, ll].forEach(function (q) { var uv = q.attributes.uv; for (var u = 0; u < uv.count; u++) uv.setXY(u, 0.5, 0.5); });
            floorGeos.push(lb, ll);
        } else {
            var la = flatGrid(-WX, -RUN - LAND, WX, 0, y, 2), uvA = la.attributes.uv;
            for (var u = 0; u < uvA.count; u++) uvA.setXY(u, 0.5, 0.5);
            floorGeos.push(la);
        }
        var floor = new T.Mesh(T.mergeGeometries(floorGeos, false), floorMat);
        floorGeos.forEach(function (q) { q.dispose(); });
        floor.matrixAutoUpdate = false;
        g.add(floor);
        world.floors[hall.i] = floor;
        world.texs.push(light); world.mats.push(floorMat);
        // the walkable slab has a bottom and an edge for the floor beneath
        if (hall.i > 0) bx(b, WX * 2, 0.34, len, 0, y - 0.2, len / 2, th.trim);

        // walls
        var mk = function (x0, z0, x1, z1, list, lenM) {
            var tex = paintWall(th, lenM, list, decor);
            var mat = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
            var m = new T.Mesh(wallQuad(x0, z0, x1, z1, y, y + H), mat);
            m.matrixAutoUpdate = false; g.add(m);
            world.texs.push(tex); world.mats.push(mat);
        };
        var side = function (s) { return frames.filter(function (f) { return f.wall === s; }); };
        mk(-WX, len, -WX, 0, side('left'), len);
        mk(WX, 0, WX, len, side('right'), len);
        if (hall.i === 0) {
            // the wall with the front doors in it
            var endTex = paintWall(th, WX * 2, [], decor), endMat = new T.MeshBasicMaterial({ map: endTex, side: T.DoubleSide });
            var piece = function (x0, x1, y0, y1) {
                var q = wallQuad(x0, len, x1, len, y0, y1), uv2 = q.attributes.uv;
                uv2.setXY(0, (WX - x0) / (WX * 2), y0 / H); uv2.setXY(1, (WX - x1) / (WX * 2), y0 / H);
                uv2.setXY(2, (WX - x1) / (WX * 2), y1 / H); uv2.setXY(3, (WX - x0) / (WX * 2), y1 / H);
                return q;
            };
            var parts = [piece(WX, DOOR_W, 0, H), piece(-DOOR_W, -WX, 0, H), piece(DOOR_W, -DOOR_W, DOOR_H, H)];
            var em = new T.Mesh(T.mergeGeometries(parts, false), endMat);
            parts.forEach(function (q) { q.dispose(); });
            em.matrixAutoUpdate = false; g.add(em);
            world.texs.push(endTex); world.mats.push(endMat);
        } else {
            mk(WX, len, -WX, len, side('end'), WX * 2);
        }

        // ceiling, beams, light strips
        var ceilTex = paintCeiling(th, len);
        var ceilMat = new T.MeshBasicMaterial({ map: ceilTex, side: T.DoubleSide });
        var ceil = new T.Mesh(flat(-WX, 0, WX, len, y + H, true), ceilMat);
        ceil.matrixAutoUpdate = false; g.add(ceil);
        world.texs.push(ceilTex); world.mats.push(ceilMat);
        [-WX / 2, WX / 2].forEach(function (sx) {
            bx(b, 0.34, 0.05, len - 1.6, sx, y + H - 0.03, len / 2, th.strip, 'glow');
        });
        for (var bz2 = SP / 2; bz2 < len; bz2 += SP) {
            bx(b, WX * 2, 0.2, 0.22, 0, y + H - 0.1, bz2, th.beam);
            if (th.sky === 'palace' && Math.round(bz2 / SP) % 2 === 0) {
                // a chandelier every other beam
                cyl(b, 0.012, 0.012, 0.9, 0, y + H - 0.55, bz2, th.accent, 'metal', 6);
                b.push(place(new T.TorusGeometry(0.55, 0.03, 6, 20), 0, y + H - 1.05, bz2, 0, Math.PI / 2), th.accent, 'metal');
                for (i = 0; i < 8; i++) {
                    var a = i / 8 * 6.283;
                    ball(b, 0.075, Math.cos(a) * 0.55, y + H - 0.98, bz2 + Math.sin(a) * 0.55, th.strip, 'glow');
                }
            }
        }
        if (!plan.solo) {
            // a lintel where the hall opens onto the stairs
            bx(b, WX * 2, 0.56, 0.3, 0, y + H - 0.28, 0, th.wall);
            bx(b, WX * 2, 0.04, 0.34, 0, y + H - 0.56, 0, th.accent, 'metal');
        }
        // skirting and a cornice round the room
        [[-WX + 0.03, 0], [WX - 0.03, 0]].forEach(function (s) {
            bx(b, 0.07, 0.18, len, s[0], y + 0.09, len / 2, th.trim);
            bx(b, 0.14, 0.12, len, s[0], y + H - 0.06, len / 2, th.trim);
        });
        if (hall.i === 0) {
            [-1, 1].forEach(function (sd) { bx(b, WX - DOOR_W, 0.18, 0.07, sd * (WX + DOOR_W) / 2, y + 0.09, len - 0.03, th.trim); });
            // a frame round the doors, inside
            bx(b, 0.2, DOOR_H + 0.1, 0.1, -DOOR_W - 0.1, DOOR_H / 2, len - 0.04, th.accent, 'metal');
            bx(b, 0.2, DOOR_H + 0.1, 0.1, DOOR_W + 0.1, DOOR_H / 2, len - 0.04, th.accent, 'metal');
            bx(b, DOOR_W * 2 + 0.4, 0.2, 0.1, 0, DOOR_H + 0.1, len - 0.04, th.accent, 'metal');
        } else {
            bx(b, WX * 2, 0.18, 0.07, 0, y + 0.09, len - 0.03, th.trim);
        }

        frames.forEach(function (f) {
            buildFrame(b, f, th, photos, base);
            // a track light over each frame
            var lx = f.x + f.normal.x * 1.1, lz = f.z + f.normal.z * 1.1, ly = y + H - 0.26;
            cyl(b, 0.06, 0.09, 0.2, lx, ly, lz, th.dark ? th.trim : '#26221E', th.dark ? 'metal' : 'solid', 8);
        });

        // the feature panel behind a big frame
        var panelMat = world.panelMat;
        frames.forEach(function (f) {
            if (!f.big || f.wall === 'end') return;
            var pw = f.frameW + 1.3, dz = pw / 2;
            var q = f.wall === 'left'
                ? wallQuad(-WX + 0.012, f.z + dz, -WX + 0.012, f.z - dz, y, y + H - 0.12)
                : wallQuad(WX - 0.012, f.z - dz, WX - 0.012, f.z + dz, y, y + H - 0.12);
            var m = new T.Mesh(q, panelMat);
            m.matrixAutoUpdate = false; g.add(m);
        });

        var plaques = plaqueAtlas(frames, th);
        if (plaques) {
            var pm = new T.MeshBasicMaterial({ map: plaques.map });
            world.mats.push(pm); world.texs.push(plaques.map);
            mergeInto(g, plaques.quads, pm);
        }

        // the cones of light, on the better phones only
        if (world.tier > 1) {
            var cones = [];
            frames.forEach(function (f) {
                var lx = f.x + f.normal.x * 1.1, lz = f.z + f.normal.z * 1.1, top = y + H - 0.3;
                var dy = top - f.y, length = Math.sqrt(dy * dy + 1.1 * 1.1);
                var c = new T.ConeGeometry(Math.max(f.w, f.h) * 0.42, length, 14, 1, true);
                c.rotateZ(0);
                var tilt = Math.atan2(1.1, dy);
                var m4 = new T.Matrix4();
                var ax = new T.Vector3(-f.normal.z, 0, f.normal.x);
                m4.makeRotationAxis(ax, tilt);
                c.translate(0, -length / 2, 0);
                c.applyMatrix4(m4);
                c.translate(lx, top, lz);
                cones.push(c);
            });
            var cm = mergeInto(g, cones, world.coneMat, 4);
            if (cm) world.cones.push(cm);
        }

        mergeInto(g, b.solid, world.solidMat);
        mergeInto(g, b.metal, world.metalMat);
        mergeInto(g, b.glow, world.glowMat);
        g.add(photos);
        hall.group = g; hall.photos = photos;
        world.pick.push(photos);
        return g;
    }

    /* ---------------- the approach: gate, carpet, lanterns, the front of the building ---------------- */

    var GATE_Z = 37;    // how far the gate stands in front of the doors
    var GATE_W = 3.95;  // one gate leaf
    M.K.GATE_Z = GATE_Z;

    function halfHeart(dir) {
        var s = new T.Shape();
        s.moveTo(0, 0.25);
        s.bezierCurveTo(0, 0.42, -0.2, 0.52, -0.34, 0.42);
        s.bezierCurveTo(-0.56, 0.26, -0.42, 0, 0, -0.34);
        s.lineTo(0, 0.25);
        var g = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 10 });
        if (dir > 0) g.scale(-1, 1, 1);
        return g;
    }

    function gateLeaf(world, sd, gz, th) {
        // built from the hinge towards the middle; the two leaves meet in one heart
        var piv = new T.Group(), dir = -sd, list = [], bars = 15, i;
        piv.position.set(sd * GATE_W, -0.64, gz);
        var add = function (g) { list.push(g.index ? g.toNonIndexed() : g); };
        for (i = 0; i <= bars; i++) {
            var x = dir * (i + 0.5) * GATE_W / (bars + 1), u = GATE_W - Math.abs(x);
            var top = 5.3 + 1.55 * Math.sqrt(Math.max(0, 1 - (u / GATE_W) * (u / GATE_W)));
            var bar = new T.CylinderGeometry(0.035, 0.035, top, 8);
            bar.translate(x, top / 2, 0);
            add(bar);
            var tip = new T.ConeGeometry(0.075, 0.26, 8);
            tip.translate(x, top + 0.12, 0);
            add(tip);
        }
        [0.3, 1.25, 2.9, 5.1].forEach(function (y) {
            var rail = new T.BoxGeometry(GATE_W, 0.09, 0.08);
            rail.translate(dir * GATE_W / 2, y, 0);
            add(rail);
        });
        for (i = 0; i < 6; i++) {
            var ring = new T.TorusGeometry(0.3, 0.03, 6, 20);
            ring.translate(dir * (0.33 + i * 0.66), 0.78, 0);
            add(ring);
            var ring2 = new T.TorusGeometry(0.3, 0.03, 6, 20);
            ring2.translate(dir * (0.33 + i * 0.66), 4.0, 0);
            add(ring2);
        }
        var hinge = new T.BoxGeometry(0.1, 6.7, 0.12);
        hinge.translate(0, 3.35, 0); add(hinge);
        var meet = new T.BoxGeometry(0.08, 5.9, 0.1);
        meet.translate(dir * GATE_W, 2.95, 0); add(meet);
        var crest = halfHeart(sd);
        crest.scale(2.2, 2.2, 1.6);
        crest.translate(dir * GATE_W, 3.0, -0.04);
        add(crest);
        var clean = list.map(function (g) { g.deleteAttribute('uv'); return g; });
        var leaf = new T.Mesh(T.mergeGeometries(clean, false), world.gateMat);
        clean.forEach(function (g) { g.dispose(); });
        piv.add(leaf);
        return { piv: piv, sd: sd };
    }

    function paintFront(th, title) {
        // stone courses, tall arched windows, warm light rising from the ground; the door is cut out
        var c = canvas(1400, 512), x = c.getContext('2d'), W = 60, Hh = 22, ppm = 1400 / W, g, i;
        g = x.createLinearGradient(0, 0, 0, 512);
        g.addColorStop(0, '#D9CFBE'); g.addColorStop(0.55, '#EEE5D6'); g.addColorStop(1, '#F8EEDC');
        x.fillStyle = g; x.fillRect(0, 0, 1400, 512);
        x.strokeStyle = 'rgba(120,100,70,.14)'; x.lineWidth = 1;
        for (i = 0; i < 26; i++) {
            var yy = i * 20; x.beginPath(); x.moveTo(0, yy); x.lineTo(1400, yy); x.stroke();
            for (var k = (i % 2) * 34; k < 1400; k += 68) { x.beginPath(); x.moveTo(k, yy); x.lineTo(k, yy + 20); x.stroke(); }
        }
        [-1, 1].forEach(function (sd) {
            for (var n = 0; n < 6; n++) {
                var cx = 700 + sd * (330 + n * 62), wx = 19, top = 210, bottom = 408;
                x.fillStyle = '#FFD99A';
                x.beginPath(); x.moveTo(cx - wx, bottom); x.lineTo(cx - wx, top); x.arc(cx, top, wx, Math.PI, 0); x.lineTo(cx + wx, bottom); x.closePath(); x.fill();
                x.strokeStyle = 'rgba(90,60,30,.65)'; x.lineWidth = 3; x.stroke();
                x.beginPath(); x.moveTo(cx, top - wx); x.lineTo(cx, bottom); x.moveTo(cx - wx, 300); x.lineTo(cx + wx, 300); x.stroke();
            }
        });
        // warm wash from the ground lights
        x.globalCompositeOperation = 'screen';
        g = x.createRadialGradient(700, 512, 20, 700, 512, 620);
        g.addColorStop(0, 'rgba(255,214,150,.65)'); g.addColorStop(1, 'rgba(255,214,150,0)');
        x.fillStyle = g; x.fillRect(0, 0, 1400, 512);
        x.globalCompositeOperation = 'source-over';
        g = x.createLinearGradient(0, 0, 1400, 0);
        g.addColorStop(0, 'rgba(20,14,28,.55)'); g.addColorStop(0.3, 'rgba(20,14,28,0)'); g.addColorStop(0.7, 'rgba(20,14,28,0)'); g.addColorStop(1, 'rgba(20,14,28,.55)');
        x.fillStyle = g; x.fillRect(0, 0, 1400, 512);
        // the doorway
        x.clearRect(700 - DOOR_W * ppm, 512 - (DOOR_H / Hh) * 512, DOOR_W * 2 * ppm, (DOOR_H / Hh) * 512 + 2);
        return texture(c, { aniso: 4 });
    }

    function paintGround(th) {
        var c = canvas(512, 1024), x = c.getContext('2d'), g, i, r = rng(77);
        var base = th.sky === 'hills' ? '#6F9E67' : (th.dark ? '#1A1A28' : '#B8AE9E');
        x.fillStyle = base; x.fillRect(0, 0, 512, 1024);
        for (i = 0; i < 2600; i++) { x.fillStyle = 'rgba(' + (r() > 0.5 ? '255,255,255' : '0,0,0') + ',.05)'; x.fillRect(r() * 512, r() * 1024, 2, 2); }
        // the paved court down the middle
        x.fillStyle = th.dark ? '#34303E' : '#D7CCBB';
        x.fillRect(256 - 20, 0, 40, 1024);
        x.globalCompositeOperation = 'lighter';
        for (i = 0; i < 11; i++) {
            [-1, 1].forEach(function (sd) {
                var cx = 256 + sd * 8, cy = 60 + i * 46, rad = 46;
                g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
                g.addColorStop(0, 'rgba(255,190,110,.28)'); g.addColorStop(1, 'rgba(255,190,110,0)');
                x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
            });
        }
        return texture(c, { aniso: 4 });
    }

    function paintCarpet(th) {
        var col = th.sky === 'stars' ? '#2A3468' : (th.sky === 'clouds' ? '#C4716F' : '#8E1B2F');
        var c = canvas(128, 512), x = c.getContext('2d');
        x.fillStyle = col; x.fillRect(0, 0, 128, 512);
        x.fillStyle = 'rgba(255,255,255,.05)';
        for (var i = 0; i < 512; i += 4) x.fillRect(0, i, 128, 1);
        x.fillStyle = '#E0B75C'; x.fillRect(6, 0, 5, 512); x.fillRect(117, 0, 5, 512);
        x.fillStyle = 'rgba(224,183,92,.55)';
        for (var j = 16; j < 512; j += 64) { x.beginPath(); x.moveTo(64, j); x.lineTo(84, j + 22); x.lineTo(64, j + 44); x.lineTo(44, j + 22); x.closePath(); x.fill(); }
        var t = texture(c, { aniso: 4 });
        t.wrapT = T.RepeatWrapping;
        return t;
    }

    function buildEntrance(world, plan, th) {
        var hall = plan.halls[0], z = hall.len, b = new Batch(), g = new T.Group(), out = new T.Group(), e = new Batch(), i;
        var stone = th.dark ? '#D9CFC0' : '#EFE9DF', gz = z + GATE_Z, gy = -0.64;

        // the wall around the doors
        bx(b, 60, 16, 0.4, 0, 8 + DOOR_H, z + 0.4, '#F5F1EA');
        bx(b, 60 / 2 - DOOR_W, DOOR_H, 0.4, -(60 / 2 + DOOR_W) / 2, DOOR_H / 2, z + 0.4, '#F5F1EA');
        bx(b, 60 / 2 - DOOR_W, DOOR_H, 0.4, (60 / 2 + DOOR_W) / 2, DOOR_H / 2, z + 0.4, '#F5F1EA');
        for (i = 0; i < 5; i++) bx(e, 28 + i * 2.4, 0.14, 2.2 + i * 0.9, 0, -0.07 - i * 0.14, z + 1.6 + i * 0.45, stone);

        // the front of the building, a dome over it
        var front = paintFront(th);
        var frontMat = new T.MeshBasicMaterial({ map: front, alphaTest: 0.5, side: T.DoubleSide });
        var fm = new T.Mesh(wallQuad(-30, z + 0.62, 30, z + 0.62, 0, 22), frontMat);
        fm.matrixAutoUpdate = false; out.add(fm);
        world.texs.push(front); world.mats.push(frontMat);
        bx(e, 62, 0.5, 1.6, 0, 7.6, z + 1.2, '#E6DECF');
        bx(e, 63, 0.18, 1.9, 0, 7.92, z + 1.25, th.accent, 'metal');
        bx(e, 62, 0.8, 1.2, 0, 22.3, z + 0.9, '#E6DECF');
        var drum = new T.CylinderGeometry(9.2, 9.6, 5.5, 30);
        e.push(place(drum, 0, 25.4, z - 8), '#EDE4D4');
        var domeG = new T.SphereGeometry(9.3, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2);
        e.push(place(domeG, 0, 28.1, z - 8), th.sky === 'stars' ? '#5D6CA8' : (th.sky === 'palace' ? '#C9A24B' : '#B99A62'), th.sky === 'palace' ? 'metal' : 'solid');
        cyl(e, 0.14, 0.36, 3.6, 0, 39, z - 8, th.accent, 'metal', 10);
        ball(e, 0.42, 0, 37.2, z - 8, th.accent, 'metal');
        // pediment over the porch
        var ped = new T.Shape();
        ped.moveTo(-12, 0); ped.lineTo(12, 0); ped.lineTo(0, 3.9); ped.closePath();
        var pedG = new T.ExtrudeGeometry(ped, { depth: 1.2, bevelEnabled: false });
        e.push(place(pedG, 0, 8.05, z + 0.5), '#EFE7D8');
        var heart = world.heartGeo.clone();
        heart.scale(1.1, 1.1, 0.5);
        e.push(place(heart, 0, 9.5, z + 1.8), th.accent, 'metal');
        for (i = -1; i <= 1; i += 2) {
            [3.6, 6.8, 10, 13.2].forEach(function (cx) {
                cyl(e, 0.34, 0.42, 7.3, i * cx, 3.65, z + 1.5, '#F4EEDF', 'solid', 18);
                bx(e, 1.0, 0.22, 1.0, i * cx, 0.11, z + 1.5, '#E2D9C9');
                bx(e, 1.05, 0.26, 1.05, i * cx, 7.28, z + 1.5, th.accent, 'metal');
            });
        }

        // ground, carpet, sky
        var groundTex = paintGround(th);
        var ground = new T.Mesh(flatGrid(-150, z - 3, 150, z + 150, gy, 30), new T.MeshBasicMaterial({ map: groundTex }));
        ground.matrixAutoUpdate = false; out.add(ground);
        world.texs.push(groundTex); world.mats.push(ground.material);
        var carpetTex = paintCarpet(th);
        var carpet = new T.Mesh(flat(-1.85, z + 3.9, 1.85, gz + 11, gy + 0.03), new T.MeshBasicMaterial({ map: carpetTex }));
        var cuv = carpet.geometry.attributes.uv;
        cuv.setY(2, GATE_Z / 3); cuv.setY(3, GATE_Z / 3);
        carpet.matrixAutoUpdate = false; out.add(carpet);
        world.texs.push(carpetTex); world.mats.push(carpet.material);

        var sky = new T.Mesh(wallQuad(-240, z - 40, 240, z - 40, -8, 160), world.skyMat);
        sky.matrixAutoUpdate = false; out.add(sky);

        // lanterns and clipped hedges up both sides of the path
        var lamps = [];
        for (var lz = z + 7; lz < gz - 1; lz += 5) {
            [-1, 1].forEach(function (sd) {
                cyl(e, 0.05, 0.08, 2.5, sd * 3.4, gy + 1.25, lz, '#2B2622', 'solid', 8);
                bx(e, 0.34, 0.06, 0.34, sd * 3.4, gy + 2.52, lz, th.accent, 'metal');
                ball(e, 0.17, sd * 3.4, gy + 2.74, lz, '#FFE3AE', 'glow');
                lamps.push(sd * 3.4, gy + 2.74, lz);
                bx(e, 0.9, 1.0, 4.2, sd * 5.2, gy + 0.5, lz + 2.5, th.leaf);
            });
        }
        for (var tz = z + 9; tz < gz - 2; tz += 10) {
            [-1, 1].forEach(function (sd) {
                [[7.8, 0], [12, 4]].forEach(function (o) {
                    cyl(e, 0.14, 0.2, 1.1, sd * o[0], gy + 0.55, tz + o[1], '#5A4030', 'solid', 7);
                    var tree = new T.ConeGeometry(1.25, 4.6, 9);
                    e.push(place(tree, sd * o[0], gy + 3.3, tz + o[1]), '#2F6B48');
                    var tree2 = new T.ConeGeometry(0.9, 3.2, 9);
                    e.push(place(tree2, sd * o[0], gy + 5, tz + o[1]), '#3E8A52');
                });
            });
        }
        // the boundary wall
        [-1, 1].forEach(function (sd) {
            bx(e, 90, 4.6, 0.7, sd * (6.3 + 45), gy + 2.3, gz, '#E9E1D2');
            bx(e, 90, 0.2, 0.95, sd * (6.3 + 45), gy + 4.68, gz, th.accent, 'metal');
            bx(e, 0.7, 4.6, GATE_Z + 3, sd * 34, gy + 2.3, gz - GATE_Z / 2, '#E9E1D2');
        });

        // the gate: two stone piers and an arch with the museum's name
        [-1, 1].forEach(function (sd) {
            bx(e, 1.7, 7.8, 1.7, sd * 5.05, gy + 3.9, gz, '#EDE5D6');
            bx(e, 2, 0.26, 2, sd * 5.05, gy + 7.9, gz, th.accent, 'metal');
            bx(e, 2.05, 0.26, 2.05, sd * 5.05, gy + 0.13, gz, th.accent, 'metal');
            bx(e, 1.1, 0.5, 0.06, sd * 5.05, gy + 3, gz + 0.86, th.accent, 'metal');
            cyl(e, 0.42, 0.56, 0.9, sd * 5.05, gy + 8.45, gz, '#2B2622', 'solid', 8);
            ball(e, 0.36, sd * 5.05, gy + 9.15, gz, '#FFE3AE', 'glow');
            lamps.push(sd * 5.05, gy + 9.15, gz + 0.1);
        });
        var arch = new T.TorusGeometry(4.65, 0.2, 10, 44, Math.PI);
        e.push(place(arch, 0, gy + 7.8, gz), th.accent, 'metal');
        var arch2 = new T.TorusGeometry(4.2, 0.09, 8, 44, Math.PI);
        e.push(place(arch2, 0, gy + 7.8, gz), th.accent, 'metal');
        for (i = 0; i <= 16; i++) {
            var ang = i / 16 * Math.PI;
            ball(e, 0.1, Math.cos(ang) * 4.92, gy + 7.8 + Math.sin(ang) * 4.92, gz, '#FFF0C8', 'glow');
        }
        // the name, gold on a dark board
        var c = canvas(1024, 180), x = c.getContext('2d'), title = world.title;
        var plate = x.createLinearGradient(0, 0, 0, 180);
        plate.addColorStop(0, '#2A1A14'); plate.addColorStop(1, '#17100C');
        x.fillStyle = plate; x.fillRect(0, 0, 1024, 180);
        x.strokeStyle = '#E0B75C'; x.lineWidth = 6; x.strokeRect(12, 12, 1000, 156);
        x.textAlign = 'center'; x.textBaseline = 'middle';
        var size = 92; x.font = '600 ' + size + 'px "Playfair Display", Georgia, serif';
        while (x.measureText(title).width > 930 && size > 36) { size -= 3; x.font = '600 ' + size + 'px "Playfair Display", Georgia, serif'; }
        x.shadowColor = 'rgba(255,200,110,.75)'; x.shadowBlur = 20;
        x.fillStyle = '#F4D58A'; x.fillText(title, 512, 94);
        var signTex = texture(c, { aniso: 4 });
        var sign = new T.Mesh(wallQuad(-3.9, gz + 0.16, 3.9, gz + 0.16, gy + 7.75, gy + 9.12), new T.MeshBasicMaterial({ map: signTex, side: T.DoubleSide }));
        sign.matrixAutoUpdate = false; out.add(sign);
        bx(e, 8.2, 0.12, 0.18, 0, gy + 7.68, gz, th.accent, 'metal');
        world.texs.push(signTex); world.mats.push(sign.material);

        // the leaves, the lock's glow and the light that pours through
        world.gateMat = world.metalMat;
        var leaves = [gateLeaf(world, -1, gz, th), gateLeaf(world, 1, gz, th)];
        leaves.forEach(function (l) { out.add(l.piv); });
        var flareTex = softDot(256, [[0, 'rgba(255,240,205,1)'], [0.35, 'rgba(255,214,150,.5)'], [1, 'rgba(255,190,110,0)']]);
        var flareMat = new T.SpriteMaterial({ map: flareTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
        var flare = new T.Sprite(flareMat);
        flare.position.set(0, gy + 3.6, gz - 0.5); flare.scale.set(3, 3, 1);
        out.add(flare);
        var rayMat = new T.SpriteMaterial({ map: flareTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
        var ray = new T.Sprite(rayMat);
        ray.position.set(0, gy + 4.4, gz - 2); ray.scale.set(0.5, 13, 1);
        out.add(ray);
        world.texs.push(flareTex); world.mats.push(flareMat, rayMat);

        var dotTex = softDot(64, [[0, 'rgba(255,240,205,1)'], [0.4, 'rgba(255,214,150,.45)'], [1, 'rgba(255,190,110,0)']]);
        var lg = new T.BufferGeometry();
        lg.setAttribute('position', new T.Float32BufferAttribute(lamps, 3));
        var lampGlow = new T.Points(lg, new T.PointsMaterial({ map: dotTex, size: 1.9, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending }));
        lampGlow.frustumCulled = false; out.add(lampGlow);
        world.texs.push(dotTex); world.mats.push(lampGlow.material);

        // petals on the air, and a burst of gold when the gate gives way
        var N = 220, pArr = new Float32Array(N * 3), r = rng(5);
        for (i = 0; i < N; i++) { pArr[i * 3] = (r() - 0.5) * 26; pArr[i * 3 + 1] = r() * 12; pArr[i * 3 + 2] = z + 4 + r() * (GATE_Z + 12); }
        var pg = new T.BufferGeometry();
        pg.setAttribute('position', new T.BufferAttribute(pArr, 3));
        var petalTex = softDot(32, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]);
        var petals = new T.Points(pg, new T.PointsMaterial({ map: petalTex, color: th.sky === 'stars' ? '#CFE0FF' : (th.sky === 'hills' ? '#FFF6C8' : '#FFB6C6'), size: 0.11, transparent: true, depthWrite: false }));
        petals.frustumCulled = false; out.add(petals);
        world.texs.push(petalTex); world.mats.push(petals.material);

        mergeInto(g, b.solid, world.solidMat);
        var eg = new T.Group();
        // ExtrudeGeometry comes unindexed, so the approach is merged unindexed too
        ['solid', 'metal', 'glow'].forEach(function (k) { e[k] = e[k].map(function (q) { return q.index ? q.toNonIndexed() : q; }); });
        mergeInto(eg, e.solid, world.solidMat);
        mergeInto(eg, e.metal, world.metalMat);
        mergeInto(eg, e.glow, world.glowMat);
        out.add(eg);

        // doors
        var doorMat = new T.MeshBasicMaterial({ color: th.dark ? '#3A1C14' : '#3B2A1F' });
        var trim = new T.MeshBasicMaterial({ color: th.accent });
        var geo = new T.BoxGeometry(DOOR_W, DOOR_H, 0.12);
        var ringG = new T.CylinderGeometry(0.035, 0.035, 0.9, 10);
        [-1, 1].forEach(function (sd) {
            var piv = new T.Group();
            piv.position.set(sd * DOOR_W, DOOR_H / 2, z + 0.36);
            var leaf = new T.Mesh(geo, doorMat);
            leaf.position.x = -sd * DOOR_W / 2;
            var h1 = new T.Mesh(ringG, trim);
            h1.position.set(-sd * (DOOR_W - 0.2), 0, 0.12);
            var h2 = h1.clone(); h2.position.z = -0.12;
            piv.add(leaf, h1, h2);
            g.add(piv);
            world.doors.push({ piv: piv, sd: sd });
        });
        world.mats.push(doorMat, trim);

        g.add(out);
        world.exterior = out;
        world.hallGroup0.add(g);

        var bursts = 90, sArr = new Float32Array(bursts * 3), sVel = new Float32Array(bursts * 3);
        var sg = new T.BufferGeometry();
        sg.setAttribute('position', new T.BufferAttribute(sArr, 3));
        var sparks = new T.Points(sg, new T.PointsMaterial({ map: dotTex, size: 0.22, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
        sparks.frustumCulled = false; out.add(sparks);
        world.mats.push(sparks.material);

        world.gate = {
            z: gz, y: gy, leaves: leaves,
            /** t = seconds since the tap (negative while waiting); open = 0..1 */
            fx: function (now, dt, open, lock) {
                var pos = pg.attributes.position, a = pos.array;
                for (var n = 0; n < N; n++) {
                    a[n * 3 + 1] -= (0.5 + (n % 5) * 0.14) * dt;
                    a[n * 3] += Math.sin(now * 0.8 + n) * dt * 0.5;
                    if (a[n * 3 + 1] < gy) a[n * 3 + 1] = 12;
                }
                pos.needsUpdate = true;
                leaves.forEach(function (l) { l.piv.rotation.y = l.sd * open * 1.95; });
                var breath = Math.sin(Math.min(1, open * 1.5) * Math.PI);
                flareMat.opacity = Math.min(1, lock * 0.55 + breath * 0.9);
                var sc = 2.4 + lock * 1.4 + breath * 11;
                flare.scale.set(sc, sc, 1);
                rayMat.opacity = Math.min(1, lock * 0.7 + breath * 0.8) * (open < 0.96 ? 1 : 0);
                ray.scale.set(0.35 + open * 9, 13, 1);
                if (open > 0.02 && !sparks.userData.fired) {
                    sparks.userData.fired = true;
                    for (var q = 0; q < bursts; q++) {
                        sArr[q * 3] = (Math.random() - 0.5) * 0.5; sArr[q * 3 + 1] = gy + 3 + Math.random() * 1.5; sArr[q * 3 + 2] = gz;
                        sVel[q * 3] = (Math.random() - 0.5) * 7; sVel[q * 3 + 1] = Math.random() * 5.5; sVel[q * 3 + 2] = 2 + Math.random() * 4;
                    }
                    sparks.material.opacity = 1;
                }
                if (sparks.userData.fired && sparks.material.opacity > 0) {
                    for (var w2 = 0; w2 < bursts; w2++) {
                        sVel[w2 * 3 + 1] -= 3.4 * dt;
                        sArr[w2 * 3] += sVel[w2 * 3] * dt; sArr[w2 * 3 + 1] += sVel[w2 * 3 + 1] * dt; sArr[w2 * 3 + 2] += sVel[w2 * 3 + 2] * dt;
                    }
                    sg.attributes.position.needsUpdate = true;
                    sparks.material.opacity = Math.max(0, sparks.material.opacity - dt * 0.42);
                }
            },
            reset: function () { sparks.userData.fired = false; sparks.material.opacity = 0; leaves.forEach(function (l) { l.piv.rotation.y = 0; }); flareMat.opacity = 0; rayMat.opacity = 0; }
        };
    }

    function wallWords(world, plan, th) {
        // the museum's name on the first wall, each hall's name where you come in
        var first = plan.halls[0], len = first.len;
        lettering(world, first.group, world.title, world.welcome, th, -WX + 0.03, len - 0.6, -WX + 0.03, len - 5.6, 3.1, 5);
        lettering(world, first.group, first.title || '', first.sub || '', th, WX - 0.03, len - 5.6, WX - 0.03, len - 0.6, 3.1, 5);
        plan.halls.forEach(function (h, i) {
            if (!i) return;
            lettering(world, h.group, h.title || ('Hall ' + (i + 1)), h.sub || '', th, -WX + 0.03, 3, -WX + 0.03, 0.2, 4.3 + h.y, 2.8);
        });
    }

    /**
     * world = M3D.buildWorld({ payload, photos, title, welcome, tier })
     * Returns { root, plan, frames, regions, update(), place(), mirror(), dispose() }.
     */
    M.buildWorld = function (o) {
        var th = M.themeOf(o.payload.theme), plan = M.plan(o.payload, o.photos), root = new T.Group();
        var world = {
            root: root, plan: plan, theme: th, frames: plan.frames, regions: plan.regions, tier: o.tier,
            title: o.title, welcome: o.welcome, mats: [], texs: [], pick: [], floors: [], colliders: [], spin: [],
            doors: [], cones: [], letter: null, exterior: null, hallGroup0: null
        };

        var shared = { tMirror: { value: null }, texM: { value: new T.Matrix4() }, uView: { value: new T.Vector3() } };
        var floorTex = paintFloor(th.floor, th);
        var base = { floor: floorTex, shared: shared };
        world.shared = shared;
        world.texs.push(floorTex);

        var heartCap = makeMatcap(th.sky === 'clouds' ? '#D98A8F' : (th.sky === 'stars' ? '#C8B9F0' : '#E8BE63'), th.sky === 'clouds' ? '#7D3A44' : null);
        var goldCap = makeMatcap(th.accent);
        world.texs.push(heartCap, goldCap);
        world.heartGeo = heartGeometry();
        world.heartMat = new T.MeshMatcapMaterial({ matcap: heartCap });
        world.solidMat = new T.MeshBasicMaterial({ vertexColors: true });
        world.metalMat = new T.MeshMatcapMaterial({ matcap: goldCap, vertexColors: false });
        world.glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
        world.glassMat = new T.MeshBasicMaterial({ color: th.dark ? '#BFD0E8' : '#DDEBEC', transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide });

        var coneTex = (function () {
            var c = canvas(8, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
            var col = th.strip;
            g.addColorStop(0, rgba(col, th.cone * 2.4)); g.addColorStop(0.5, rgba(col, th.cone)); g.addColorStop(1, rgba(col, 0));
            x.fillStyle = g; x.fillRect(0, 0, 8, 128);
            return texture(c);
        })();
        world.coneMat = new T.MeshBasicMaterial({ map: coneTex, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
        world.texs.push(coneTex);

        var panelTex = (function () {
            var c = canvas(256, 512), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
            g.addColorStop(0, th.panel); g.addColorStop(1, th.panel);
            x.fillStyle = g; x.fillRect(0, 0, 256, 512);
            g = x.createRadialGradient(128, 215, 10, 128, 215, 250);
            g.addColorStop(0, 'rgba(255,240,215,.34)'); g.addColorStop(1, 'rgba(255,240,215,0)');
            x.fillStyle = g; x.fillRect(0, 0, 256, 512);
            g = x.createLinearGradient(0, 0, 0, 512);
            g.addColorStop(0, 'rgba(0,0,0,.2)'); g.addColorStop(0.1, 'rgba(0,0,0,0)'); g.addColorStop(0.86, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)');
            x.fillStyle = g; x.fillRect(0, 0, 256, 512);
            return texture(c);
        })();
        world.panelMat = new T.MeshBasicMaterial({ map: panelTex, side: T.DoubleSide });
        world.texs.push(panelTex);
        world.mats.push(world.heartMat, world.solidMat, world.metalMat, world.glowMat, world.glassMat, world.coneMat, world.panelMat);

        plan.halls.forEach(function (h) {
            var g = buildHall(world, plan, h, th, base);
            root.add(g);
        });
        world.hallGroup0 = plan.halls[0].group;

        var atrium = new T.Group();
        root.add(atrium);
        buildAtrium(world, plan, th, atrium);
        world.atrium = atrium;

        buildEntrance(world, plan, th);
        wallWords(world, plan, th);

        /* mirror for the polished floor */
        var mirrorCam = new T.PerspectiveCamera();
        var rt = null, rPos = new T.Vector3(), cPos = new T.Vector3(), rot = new T.Matrix4(), look = new T.Vector3(), view = new T.Vector3(), target = new T.Vector3();
        var plane = new T.Plane(), clip = new T.Vector4(), q = new T.Vector4(), N = new T.Vector3(0, 1, 0);

        world.mirror = function (renderer, scene, camera, level, scale, hide) {
            var floor = world.floors[level];
            world.floors.forEach(function (f, i) { f.material.uniforms.uMirror.value = (i === level && scale > 0) ? 1 : 0; });
            shared.uView.value.setFromMatrixPosition(camera.matrixWorld);
            if (!(scale > 0) || !floor) return;
            var size = renderer.getDrawingBufferSize(new T.Vector2());
            var rw = Math.max(64, Math.round(size.x * scale)), rh = Math.max(64, Math.round(size.y * scale));
            if (!rt || rt.width !== rw || rt.height !== rh) {
                if (rt) rt.dispose();
                rt = new T.WebGLRenderTarget(rw, rh, { depthBuffer: true, samples: 0 });
                rt.texture.colorSpace = T.LinearSRGBColorSpace;
                shared.tMirror.value = rt.texture;
            }
            rPos.set(0, level * FH, 0);
            cPos.setFromMatrixPosition(camera.matrixWorld);
            rot.extractRotation(camera.matrixWorld);
            view.subVectors(rPos, cPos);
            if (view.dot(N) > 0) return;
            view.reflect(N).negate().add(rPos);
            look.set(0, 0, -1).applyMatrix4(rot).add(cPos);
            target.subVectors(rPos, look).reflect(N).negate().add(rPos);
            mirrorCam.position.copy(view);
            mirrorCam.up.set(0, 1, 0).applyMatrix4(rot).reflect(N);
            mirrorCam.lookAt(target);
            mirrorCam.near = camera.near; mirrorCam.far = camera.far;
            mirrorCam.updateMatrixWorld();
            mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
            shared.texM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
            shared.texM.value.multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);

            // oblique near plane, so nothing under the floor shows up in it
            plane.setFromNormalAndCoplanarPoint(N, rPos).applyMatrix4(mirrorCam.matrixWorldInverse);
            clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
            var pm = mirrorCam.projectionMatrix, e = pm.elements;
            q.x = (Math.sign(clip.x) + e[8]) / e[0];
            q.y = (Math.sign(clip.y) + e[9]) / e[5];
            q.z = -1;
            q.w = (1 + e[10]) / e[14];
            clip.multiplyScalar(2 / clip.dot(q));
            e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w;

            var keep = renderer.getRenderTarget();
            world.floors.forEach(function (f) { f.visible = false; });
            world.cones.forEach(function (c) { c.visible = false; });
            (hide || []).forEach(function (o) { o.__was = o.visible; o.visible = false; });
            renderer.setRenderTarget(rt);
            renderer.clear();
            renderer.render(scene, mirrorCam);
            renderer.setRenderTarget(keep);
            world.floors.forEach(function (f) { f.visible = true; });
            world.cones.forEach(function (c) { c.visible = true; });
            (hide || []).forEach(function (o) { o.visible = o.__was; });
        };

        /** Which floors to draw from where the visitor stands. */
        world.show = function (level, inAtrium) {
            plan.halls.forEach(function (h, i) {
                var near = Math.abs(i - level) <= 1;
                h.group.visible = near;
                h.photos.visible = i === level || (inAtrium && near);
            });
        };

        world.tick = function (t) {
            world.spin.forEach(function (m) {
                m.rotation.y = t * 0.7;
                m.position.y += Math.sin(t * 1.4) * 0.0009;
            });
            if (world.letter) {
                var s = 2.1 + Math.sin(t * 1.8) * 0.3;
                world.letter.halo.scale.set(s, s, 1);
            }
        };

        world.dispose = function () {
            root.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
            world.mats.forEach(function (m) { m.dispose(); });
            world.texs.forEach(function (t) { t.dispose(); });
            world.frames.forEach(function (f) {
                if (f.tex) f.tex.dispose();
                if (f.mesh) f.mesh.material.dispose();
            });
            if (rt) rt.dispose();
            if (root.parent) root.parent.remove(root);
        };
        return world;
    };
})(window);
