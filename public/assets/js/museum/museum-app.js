/*
 * 3D Museum: the visit. Boots the building and the visitors, then runs the
 * loop: walking, the camera, close-ups, the auto tour, dancing, music, the
 * floors menu and the letter at the end.
 *
 * Config comes from window.__GIFT_CFG__ (DigitalGift::forExperience):
 *   to, from, museum_payload, museum_photos (slot => url), song_url, song_title, song_list
 *
 * The builder keeps this page in an iframe with #live in the URL and repaints
 * it with {type:'museum-live', payload, photos, names, hall}; the page answers
 * {type:'museum-ready'} once it can listen.
 */
(function (w, d) {
    'use strict';

    var T = w.THREE, M = w.M3D, K = M.K;
    var WX = K.WX, FH = K.FH, RUN = K.RUN, LAND = K.LAND, MID = K.MID, H = K.H;
    var cfg = w.__GIFT_CFG__ || {};
    var LIVE = location.hash.indexOf('live') > -1;
    var $ = function (id) { return d.getElementById(id); };

    var S = {
        mode: 'load', yaw: 0, pitch: 0.24, dist: 5.4, view: 'third', tier: 2, level: 0, reg: null, speed: 1,
        hero: { x: 0, y: 0, z: 0, yT: 0, head: Math.PI, moving: 0 }, joy: { x: 0, y: 0, on: false }, keys: {},
        tour: null, focus: null, near: null, dance: '', time: 0, hintGone: false, slowT: 0, fpsT: 0, fpsN: 0
    };
    var renderer, scene, camera, world = null, hemi, dir;
    var people = [], dust = null, hearts = [], heartPool = null;
    var camPos = new T.Vector3(), camLook = new T.Vector3(), tmp = new T.Vector3(), tmp2 = new T.Vector3();
    var payload = null, photos = {}, names = { to: '', from: '' };
    var raycaster = new T.Raycaster(), ndc = new T.Vector2();
    var audio = null;

    /* ---------------- words ---------------- */

    function fill(s) {
        return String(s == null ? '' : s).replace(/\{\{\s*NAME\s*\}\}/g, names.to || 'You').replace(/\{\{\s*SENDER_NAME\s*\}\}/g, names.from || 'Me');
    }
    function museumTitle() { return fill(payload.title || 'The Museum of {{NAME}}'); }

    /* ---------------- tier ---------------- */

    function pickTier() {
        var q = /[?&]q=(\d)/.exec(location.search);
        if (q) return Math.min(3, Math.max(1, +q[1]));
        var mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
        if (mem <= 2 || cores <= 4) return 1;
        if (mem >= 6 && cores >= 8) return 3;
        return 2;
    }
    var TIER = {
        1: { dpr: 1.3, mirror: 0, tex: 720, max: 22 },
        2: { dpr: 1.5, mirror: 0.32, tex: 960, max: 34 },
        3: { dpr: 2, mirror: 0.5, tex: 1280, max: 44 }
    };

    /* ---------------- photos onto the walls ---------------- */

    var queue = [], loading = 0, texCount = 0;
    function isNear(f) {
        var h = S.hero, hz = Math.min(h.z, world.plan.halls[0].len - 3);
        if (S.focus && Math.abs(f.idx - S.focus.f.idx) <= 3) return true;
        if (f.hall === S.level) return Math.abs(f.z - hz) < 46;
        return Math.abs(f.hall - S.level) === 1 && hz < 14 && f.z < 30;
    }
    function orderQueue() {
        if (!world) return;
        var h = S.hero;
        queue = world.frames.filter(function (f) { return !f.tex && !f.busy && !f.failed && f.url && isNear(f); }).sort(function (a, b) {
            return (Math.abs(a.z - h.z) + Math.abs(a.x - h.x)) - (Math.abs(b.z - h.z) + Math.abs(b.x - h.x));
        });
    }
    function loadPhoto(f, done) {
        var img = new Image(), wld = world;
        f.busy = true;
        if (/^https?:/i.test(f.url) && f.url.indexOf(location.origin) !== 0) img.crossOrigin = 'anonymous';
        img.onload = function () {
            f.busy = false;
            if (wld !== world) return done();
            // cut to the frame's shape and to what this phone can hold
            var edge = TIER[S.tier].tex, a = f.w / f.h, tw = a >= 1 ? edge : Math.round(edge * a), th = a >= 1 ? Math.round(edge / a) : edge;
            var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
            var c = d.createElement('canvas'); c.width = tw; c.height = th;
            var sa = iw / ih, sx = 0, sy = 0, sw = iw, sh = ih;
            if (sa > a) { sw = ih * a; sx = (iw - sw) / 2; } else { sh = iw / a; sy = (ih - sh) / 2.6; }
            var x = c.getContext('2d');
            x.imageSmoothingQuality = 'high';
            x.drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);
            var t = new T.CanvasTexture(c);
            t.colorSpace = T.SRGBColorSpace;
            t.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), S.tier > 1 ? 8 : 4);
            f.tex = t;
            f.canvas = c;
            f.mesh.material.map = t;
            f.mesh.material.color.set('#FFFFFF');
            f.mesh.material.needsUpdate = true;
            texCount++;
            done();
        };
        img.onerror = function () { f.busy = false; f.failed = true; done(); };
        img.src = f.url;
    }
    function pumpPhotos() {
        if (!world || loading >= 3) return;
        orderQueue();
        while (loading < 3 && queue.length) {
            loading++;
            loadPhoto(queue.shift(), function () { loading--; });
        }
        if (texCount > TIER[S.tier].max) {
            var far = world.frames.filter(function (f) { return f.tex && !isNear(f); })[0];
            if (far) {
                far.tex.dispose(); far.tex = null; far.canvas = null;
                far.mesh.material.map = null; far.mesh.material.color.set(world.theme.dark ? '#2A2630' : '#E9E3D8'); far.mesh.material.needsUpdate = true;
                texCount--;
            }
        }
    }

    /* ---------------- building and rebuilding ---------------- */

    function buildPeople() {
        people.forEach(function (p) { scene.remove(p.group); M.disposePerson(p); });
        people = [];
        var cast = payload.cast || {}, list = [];
        list.push({ spec: cast.a || M.DEFAULT_PERSON_A, name: cast.a && cast.a.name ? fill(cast.a.name) : names.to });
        if (cast.mode !== 'solo') list.push({ spec: cast.b || M.DEFAULT_PERSON_B, name: cast.b && cast.b.name ? fill(cast.b.name) : names.from });
        if (cast.mode === 'group') (cast.extra || []).slice(0, 3).forEach(function (x) { list.push({ spec: x, name: fill(x.name || '') }); });
        list.forEach(function (o, i) {
            var pr = M.buildPerson(o.spec, o.name);
            if (o.name) M.addTag(pr, o.name);
            M.addShadow(pr, heartPool.shadow);
            if (i === 1) pr.side = -1;
            scene.add(pr.group);
            people.push(pr);
        });
    }

    function regionAt(x, y, z) {
        var best = null, bd = 1e9, regs = world.regions;
        Object.keys(regs).forEach(function (k) {
            var r = regs[k];
            if (x < r.x0 - 0.02 || x > r.x1 + 0.02 || z < r.z0 - 0.02 || z > r.z1 + 0.02) return;
            var dy = Math.abs(r.y(x, z) - y);
            if (dy < bd) { bd = dy; best = r; }
        });
        return best;
    }

    function startSpot() {
        var hall = world.plan.halls[0];
        return { x: 0, y: 0, z: hall.len - 5.4 };
    }

    function buildWorld(keepSpot) {
        var keep = keepSpot && world ? { x: S.hero.x, y: S.hero.y, z: S.hero.z } : null;
        if (world) {
            world.dispose();
            world = null;
        }
        queue = []; texCount = 0;
        world = M.buildWorld({ payload: payload, photos: photos, title: museumTitle(), welcome: fill(payload.welcome || ''), tier: S.tier });
        scene.add(world.root);
        var th = world.theme;
        scene.background = new T.Color(th.dark ? '#0A0812' : '#F2EEE6');
        hemi.color.set(th.dark ? '#FFE9CC' : '#FFFFFF');
        hemi.groundColor.set(th.dark ? '#5A4A60' : '#D8CFC4');
        hemi.intensity = th.dark ? 2.3 : 2.5;
        dir.intensity = th.dark ? 1.0 : 0.9;

        var dustCol = new T.Color(); dustCol.setStyle(th.dust, T.SRGBColorSpace);
        if (dust) dust.material.color.copy(dustCol);
        d.documentElement.style.setProperty('--mu-accent', th.ui);
        buildPeople();

        var at = keep && regionAt(keep.x, keep.y, keep.z) ? keep : startSpot();
        moveHeroTo(at.x, at.y, at.z);
        world.doors.forEach(function (door) { door.piv.rotation.y = 0; });
        world.exterior.visible = false;
        paintHud();
        S.near = null;
    }

    function moveHeroTo(x, y, z, yaw) {
        var h = S.hero;
        h.x = x; h.y = y; h.z = z; h.yT = y;
        S.reg = regionAt(x, y, z);
        S.level = Math.max(0, Math.round((y - 0.2) / FH));
        if (yaw != null) { S.yaw = yaw; h.head = yaw + Math.PI; }
        snapPeople();
        world.show(S.level, z < 0.6);
    }

    /* Where everyone walks, relative to the first visitor: to the right, and behind. */
    var FORM = [null, { r: 0.64, b: 0 }, { r: -0.2, b: 1.3 }, { r: 0.86, b: 1.35 }, { r: 0.32, b: 2.3 }];
    function formSpot(i) {
        var h = S.hero, o = FORM[i], k = S.dance ? 1.3 : 1;
        return {
            x: h.x - Math.cos(h.head) * o.r * k - Math.sin(h.head) * o.b * k,
            z: h.z + Math.sin(h.head) * o.r * k - Math.cos(h.head) * o.b * k
        };
    }
    function snapPeople() {
        var h = S.hero;
        people.forEach(function (p, i) {
            if (!i) { p.group.position.set(h.x, h.y, h.z); return; }
            var q = formSpot(i);
            p.group.position.set(q.x, groundFor(q.x, q.z), q.z);
            p.group.rotation.y = h.head;
        });
    }
    function approachY(z) {
        var door = world.plan.halls[0].len, g = world.gate;
        var q = Math.max(0, Math.min(1, (door + 3.9 - z) / 2.4));
        return z > door ? g.y * (1 - q * q * (3 - 2 * q)) : 0;
    }
    function groundFor(x, z) {
        if (S.mode === 'intro' || S.mode === 'ticket') return approachY(z);
        var r = S.reg;
        if (!r) return S.hero.y;
        return r.y(Math.max(r.x0, Math.min(r.x1, x)), Math.max(r.z0, Math.min(r.z1, z)));
    }

    /* ---------------- walking ---------------- */

    function inside(r, x, z) { return x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1; }

    function pushOut(x, z) {
        var y = S.hero.y, cs = world.colliders, pad = 0.34, out = { x: x, z: z };
        for (var i = 0; i < cs.length; i++) {
            var c = cs[i];
            if (y < c.y0 || y > c.y1) continue;
            if (c.r) {
                var dx = out.x - c.cx, dz = out.z - c.cz, dd = Math.sqrt(dx * dx + dz * dz), min = c.r + pad;
                if (dd < min && dd > 0.0001) { out.x = c.cx + dx / dd * min; out.z = c.cz + dz / dd * min; }
            } else if (out.x > c.x0 - pad && out.x < c.x1 + pad && out.z > c.z0 - pad && out.z < c.z1 + pad) {
                var l = out.x - (c.x0 - pad), r = (c.x1 + pad) - out.x, n = out.z - (c.z0 - pad), f = (c.z1 + pad) - out.z, m = Math.min(l, r, n, f);
                if (m === l) out.x = c.x0 - pad; else if (m === r) out.x = c.x1 + pad; else if (m === n) out.z = c.z0 - pad; else out.z = c.z1 + pad;
            }
        }
        return out;
    }
    function step(nx, nz) {
        var r = S.reg, h = S.hero;
        if (!r) return false;
        var p = pushOut(nx, nz);
        if (inside(r, p.x, p.z)) { h.x = p.x; h.z = p.z; h.yT = r.y(p.x, p.z); return true; }
        for (var i = 0; i < r.links.length; i++) {
            var l = world.regions[r.links[i]];
            if (l && inside(l, p.x, p.z) && Math.abs(l.y(p.x, p.z) - h.y) < 0.7) {
                S.reg = l; h.x = p.x; h.z = p.z; h.yT = l.y(p.x, p.z);
                return true;
            }
        }
        return false;
    }

    function walk(dt) {
        var h = S.hero, jx = S.joy.x, jy = S.joy.y, k = S.keys;
        if (k.w || k.up) jy = -1;
        if (k.s || k.down) jy = 1;
        if (k.a || k.left) jx = -1;
        if (k.d || k.right) jx = 1;
        var mag = Math.min(1, Math.sqrt(jx * jx + jy * jy));
        h.moving = mag;
        if (mag < 0.05) return;
        if (S.dance) setDance('');
        if (!S.hintGone) { S.hintGone = true; var hint = $('muHint'); if (hint) hint.classList.add('is-gone'); }
        var fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw);
        var mx = fx * -jy + rx * jx, mz = fz * -jy + rz * jx, len = Math.sqrt(mx * mx + mz * mz) || 1;
        mx /= len; mz /= len;
        var speed = 3.2 * mag * dt, nx = h.x + mx * speed, nz = h.z + mz * speed;
        if (!step(nx, nz) && !step(nx, h.z)) step(h.x, nz);
        h.head = approachAngle(h.head, Math.atan2(mx, mz), dt * 10);
        // turning sideways slowly brings the camera round behind them
        if (S.view === 'third') S.yaw -= jx * dt * 0.75;
        else S.yaw -= jx * dt * 1.5;
    }
    function approachAngle(a, b, f) {
        var q = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        return a + q * Math.min(1, f);
    }

    /* ---------------- the people, each frame ---------------- */

    function updatePeople(dt, tourMoving) {
        var h = S.hero, a = people[0], speed = tourMoving ? tourMoving : h.moving, f = Math.min(1, dt * 9);
        h.y += (h.yT - h.y) * Math.min(1, dt * 12);
        a.group.position.set(h.x, h.y, h.z);
        a.group.rotation.y = h.head + (a.danceSpin || 0);
        var duet = (S.dance === 'sway' || S.dance === 'heart') && people[1];
        for (var i = 1; i < people.length; i++) {
            var p = people[i], gp = p.group.position, q = formSpot(i), ox = gp.x, oz = gp.z;
            if (S.reg && S.mode !== 'intro') q.x = Math.max(S.reg.x0 - 0.1, Math.min(S.reg.x1 + 0.1, q.x));
            gp.x += (q.x - gp.x) * f; gp.z += (q.z - gp.z) * f;
            var moved = Math.sqrt((gp.x - ox) * (gp.x - ox) + (gp.z - oz) * (gp.z - oz)) / Math.max(dt, 0.001);
            gp.y += (groundFor(gp.x, gp.z) - gp.y) * Math.min(1, dt * 12);
            p.yawBase = p.yawBase == null ? h.head : approachAngle(p.yawBase, i === 1 && duet ? Math.atan2(h.x - gp.x, h.z - gp.z) : h.head, dt * 8);
            p.group.rotation.y = p.yawBase + (p.danceSpin || 0);
            M.animatePerson(p, dt, i === 1 ? speed : Math.min(1.2, moved / 3), i === 1 && !S.dance ? 1 : 0);
        }
        if (duet) a.group.rotation.y = Math.atan2(people[1].group.position.x - h.x, people[1].group.position.z - h.z);
        M.animatePerson(a, dt, speed, people[1] && !S.dance ? -1 : 0);
        var first = S.view === 'first' && S.mode !== 'intro';
        people.forEach(function (pr) { pr.group.visible = !(first && pr === a) && S.mode !== 'focus'; });
    }

    /* ---------------- camera ---------------- */

    function airOK(x, y, z) {
        var lvl = S.level, hall = world.plan.halls[lvl];
        if (Math.abs(x) > WX - 0.22) return false;
        if (z >= 0.05) {
            var base = Math.floor((y + 0.1) / FH);
            var hg = world.plan.halls[Math.max(0, Math.min(world.plan.levels - 1, base))];
            return z < (hg ? hg.len : hall.len) - 0.22 && y > base * FH + 0.2 && y < base * FH + H - 0.25;
        }
        if (!world.plan.solo && z > -RUN - 0.1) {
            if (Math.abs(x) < MID + 0.15 || (x > 0) !== (S.hero.x > 0)) return false;
            // over a flight, the underside of the next flight is the ceiling and it slopes
            if (x > 0) {
                var t = -z / RUN * FH, k = Math.floor((S.hero.y + 1.8 - t) / FH);
                if (k + 1 < world.plan.levels - 1 && y > (k + 1) * FH + t - 0.6) return false;
            }
        }
        return z > -RUN - LAND + 0.22 && y > lvl * FH + 0.15;
    }

    function chaseCamera(dt) {
        var h = S.hero, first = S.view === 'first';
        var headY = h.y + (first ? 1.58 : 1.62);
        var look = tmp.set(h.x, headY, h.z);
        // on the stairs the camera drops behind them, under the flight above
        var stairs = !first && S.reg && S.reg.id.charAt(0) === 's';
        S.pitchNow = S.pitchNow == null ? S.pitch : S.pitchNow + ((stairs ? Math.min(S.pitch, -0.05) : S.pitch) - S.pitchNow) * Math.min(1, dt * 5);
        var cp = Math.cos(S.pitchNow), sp = Math.sin(S.pitchNow);
        if (first) {
            camPos.lerp(look, Math.min(1, dt * 16));
            tmp2.set(h.x - Math.sin(S.yaw) * cp, headY - sp, h.z - Math.cos(S.yaw) * cp);
            camLook.lerp(tmp2, Math.min(1, dt * 22));
            return;
        }
        var want = S.dist, dirx = Math.sin(S.yaw) * cp, diry = sp, dirz = Math.cos(S.yaw) * cp;
        var got = 0.7;
        for (var i = 1; i <= 10; i++) {
            var q = want * i / 10;
            if (!airOK(look.x + dirx * q, look.y + diry * q, look.z + dirz * q)) break;
            got = q;
        }
        // boxed in by a wall: swing round to wherever there is room behind them
        if (got < 2.4 && S.mode === 'walk') {
            var best = got, bestYaw = S.yaw;
            [-0.6, 0.6, -1.2, 1.2, -1.8, 1.8].forEach(function (off) {
                var ya = S.yaw + off, roomy = 0;
                for (var n = 1; n <= 8; n++) {
                    var r2 = want * n / 8;
                    if (!airOK(look.x + Math.sin(ya) * cp * r2, look.y + diry * r2, look.z + Math.cos(ya) * cp * r2)) break;
                    roomy = r2;
                }
                if (roomy > best + 0.3) { best = roomy; bestYaw = ya; }
            });
            S.yaw = approachAngle(S.yaw, bestYaw, dt * 2.4);
        }
        S.camDist = S.camDist == null ? got : S.camDist + (got - S.camDist) * Math.min(1, dt * (got < S.camDist ? 16 : 3));
        tmp2.set(look.x + dirx * S.camDist, look.y + diry * S.camDist, look.z + dirz * S.camDist);
        camPos.lerp(tmp2, Math.min(1, dt * 11));
        camLook.lerp(look, Math.min(1, dt * 13));
    }

    function fitDistance(fw, fh) {
        var v = Math.tan(camera.fov * Math.PI / 360);
        return Math.max(fh / (2 * v), fw / (2 * v * camera.aspect)) * 1.12;
    }
    function viewFrom(f) {
        var dd = fitDistance(f.frameW + 0.2, f.frameH + 0.5);
        dd = Math.min(dd, WX * 2 - 0.6);
        return { px: f.x + f.normal.x * dd, py: f.y - 0.02, pz: f.z + f.normal.z * dd };
    }

    /* ---------------- close-up ---------------- */

    function openFrame(f) {
        if (!f) return;
        if (S.mode === 'tour') tourStop();
        S.focus = { f: f, k: 0, from: camPos.clone(), fromLook: camLook.clone() };
        S.mode = 'focus';
        S.level = f.hall;
        world.show(S.level, false);
        $('muView').hidden = false;
        paintFocus();
        d.documentElement.classList.add('mu-focus');
    }
    function paintFocus() {
        var f = S.focus.f, list = world.frames, i = list.indexOf(f);
        $('muViewCap').textContent = f.caption || '';
        $('muViewCap').hidden = !f.caption;
        $('muViewDate').textContent = f.date || '';
        $('muViewDate').hidden = !f.date;
        $('muViewNum').textContent = (i + 1) + ' / ' + list.length;
        $('muViewHall').textContent = hallName(f.hall);
    }
    function closeFrame() {
        var f = S.focus && S.focus.f;
        if (!f) return;
        S.mode = 'walk';
        // they are standing in front of it when the camera comes back
        moveHeroTo(f.stand.x, f.stand.y, f.stand.z);
        S.hero.head = Math.atan2(f.normal.x * -1, f.normal.z * -1);
        S.yaw = Math.atan2(f.normal.x, f.normal.z);
        S.pitch = 0.2;
        S.focus = null;
        S.camDist = null;
        $('muView').hidden = true;
        d.documentElement.classList.remove('mu-focus');
    }
    function stepFrame(dir_) {
        if (!S.focus) return;
        var list = world.frames, i = list.indexOf(S.focus.f) + dir_;
        if (i < 0 || i >= list.length) return;
        S.focus = { f: list[i], k: 0, from: camPos.clone(), fromLook: camLook.clone() };
        S.level = list[i].hall;
        world.show(S.level, false);
        paintFocus();
    }
    function focusCamera(dt) {
        var o = S.focus, f = o.f, v = viewFrom(f);
        o.k = Math.min(1, o.k + dt / 0.75);
        var e = o.k * o.k * (3 - 2 * o.k);
        tmp.set(v.px, v.py, v.pz);
        tmp2.set(f.x, f.y, f.z);
        camPos.lerpVectors(o.from, tmp, e);
        camLook.lerpVectors(o.fromLook, tmp2, e);
    }

    /* ---------------- auto tour ---------------- */

    function stairPath(y) {
        var cx = (MID + WX) / 2;
        return [
            { x: cx, y: y, z: 1.3 }, { x: cx, y: y, z: 0 }, { x: cx, y: y + FH, z: -RUN },
            { x: cx, y: y + FH, z: -RUN - 1.3 }, { x: -cx, y: y + FH, z: -RUN - 1.3 }, { x: -cx, y: y + FH, z: -RUN }, { x: -cx, y: y + FH, z: 0 }, { x: -cx, y: y + FH, z: 1.6 }
        ];
    }
    function buildRoute(startIdx) {
        var legs = [], frames = world.frames, plan = world.plan, h = S.hero;
        var at = { x: h.x, y: h.y, z: h.z }, hall = S.level;
        for (var i = startIdx; i < frames.length; i++) {
            var f = frames[i], pts = [];
            while (hall < f.hall) { pts = pts.concat(stairPath(hall * FH)); at = pts[pts.length - 1]; hall++; }
            var s = f.stand;
            // along the wall first, so nobody walks through a bench
            if (Math.abs(at.z - s.z) > 0.4 && Math.abs(at.x - s.x) > 0.6) pts.push({ x: at.x, y: s.y, z: s.z });
            pts.push({ x: s.x, y: s.y, z: s.z });
            legs.push({ pts: pts, frame: f });
            at = pts[pts.length - 1];
        }
        var end = [], top = plan.levels - 1;
        while (hall < top) { end = end.concat(stairPath(hall * FH)); hall++; at = end[end.length - 1]; }
        if (plan.solo) {
            end.push({ x: at.x, y: 0, z: 1 }, { x: 0, y: 0, z: world.letter.stand.z });
        } else {
            var bx = -(MID + WX) / 2;
            end.push({ x: at.x, y: at.y, z: 1.6 }, { x: bx, y: at.y, z: 1.6 }, { x: bx, y: at.y, z: -RUN - 1.3 }, { x: 0, y: at.y, z: world.letter.stand.z });
        }
        legs.push({ pts: end, letter: true });
        return legs;
    }
    function tourStart(from) {
        if (S.mode === 'focus') closeFrame();
        setDance('');
        var idx = from != null ? from : nearestFrameIdx();
        // on the stairs: step off onto the next hall first
        if (S.hero.z < 0 && !world.plan.solo) {
            var next = Math.min(world.plan.levels - 1, S.level);
            var first = world.frames.filter(function (f) { return f.hall === next; })[0];
            if (first) { idx = first.idx; fade(function () { moveHeroTo(first.stand.x, first.stand.y, first.stand.z); }); }
        }
        S.tour = { legs: buildRoute(idx), leg: 0, pt: 0, pause: 0, paused: false, walking: 0 };
        S.mode = 'tour';
        S.view = 'third';
        d.documentElement.classList.add('mu-touring');
        paintTour();
        if (audio && audio.paused) playMusic();
    }
    function nearestFrameIdx() {
        var best = 0, bd = 1e9, h = S.hero;
        world.frames.forEach(function (f, i) {
            if (f.hall !== S.level) return;
            var dd = Math.abs(f.stand.x - h.x) + Math.abs(f.stand.z - h.z);
            if (dd < bd) { bd = dd; best = i; }
        });
        return best;
    }
    function tourStop() {
        if (S.mode !== 'tour') return;
        S.mode = 'walk';
        S.tour = null;
        S.hero.moving = 0;
        S.reg = regionAt(S.hero.x, S.hero.y, S.hero.z) || S.reg;
        S.hero.yT = S.hero.y;
        S.camDist = null;
        S.pitch = 0.2;
        d.documentElement.classList.remove('mu-touring');
        $('muCard').classList.remove('is-on');
    }
    function paintTour() {
        Array.prototype.forEach.call(d.querySelectorAll('[data-speed]'), function (b) { b.classList.toggle('is-on', +b.getAttribute('data-speed') === S.speed); });
        var p = $('muTourPause');
        if (p && S.tour) p.innerHTML = S.tour.paused ? ICON.play : ICON.pause;
    }
    function tourStep(dt) {
        var t = S.tour, h = S.hero, leg = t.legs[t.leg];
        if (t.paused) { t.walking = 0; return; }
        if (t.pause > 0) {
            t.pause -= dt * S.speed;
            t.walking = 0;
            if (t.pause <= 0) {
                $('muCard').classList.remove('is-on');
                t.leg++; t.pt = 0;
                if (t.leg >= t.legs.length) tourStop();
            }
            return;
        }
        if (!leg) { tourStop(); return; }
        var p = leg.pts[t.pt];
        if (!p) {
            if (leg.letter) { tourStop(); openLetter(); return; }
            // arrived: face the picture
            var f = leg.frame;
            h.head = approachAngle(h.head, Math.atan2(-f.normal.x, -f.normal.z), 1);
            S.level = f.hall;
            world.show(S.level, false);
            t.pause = 3.4;
            nearCard(f, true);
            return;
        }
        var dx = p.x - h.x, dy = p.y - h.y, dz = p.z - h.z, dist = Math.sqrt(dx * dx + dz * dz + dy * dy);
        var move = 3.1 * S.speed * dt;
        t.walking = 1;
        if (dist <= move || dist < 0.02) {
            h.x = p.x; h.y = p.y; h.z = p.z; h.yT = p.y;
            t.pt++;
        } else {
            h.x += dx / dist * move; h.y += dy / dist * move; h.z += dz / dist * move; h.yT = h.y;
            if (Math.abs(dx) + Math.abs(dz) > 0.02) h.head = approachAngle(h.head, Math.atan2(dx, dz), dt * 8 * S.speed);
        }
        var lvl = Math.max(0, Math.round((h.y - 0.2) / FH));
        var was = S.level;
        S.level = Math.floor((h.y + 0.1) / FH);
        S.level = Math.max(0, Math.min(world.plan.levels - 1, lvl >= S.level ? S.level : lvl));
        S.reg = regionAt(h.x, h.y, h.z) || S.reg;
        world.show(S.level, h.z < 0.6);
        if (was !== S.level) paintHud();
    }
    function tourCamera(dt) {
        var t = S.tour, leg = t.legs[t.leg], h = S.hero;
        if (leg && leg.frame && t.pause > 0) {
            var f = leg.frame, back = Math.min(4.1, fitDistance(f.frameW, f.frameH));
            tmp.set(h.x + f.normal.x * 2.1, f.y - 0.7, h.z + f.normal.z * 2.1);
            if (f.wall !== 'end') { tmp.x = f.x + f.normal.x * back; tmp.z = f.z + f.normal.z * back + 0.01; }
            else { tmp.set(0, f.y - 0.5, f.z + f.normal.z * back); }
            tmp2.set(f.x, f.y - 0.1, f.z);
            camPos.lerp(tmp, Math.min(1, dt * 3.4));
            camLook.lerp(tmp2, Math.min(1, dt * 4));
            S.yaw = Math.atan2(f.normal.x, f.normal.z);
            return;
        }
        S.yaw = approachAngle(S.yaw, h.head + Math.PI, dt * 2.6);
        S.pitch += (0.2 - S.pitch) * Math.min(1, dt * 2);
        chaseCamera(dt);
    }

    /* ---------------- bits of UI ---------------- */

    var ICON = {
        play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',
        pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>'
    };
    function hallName(i) {
        var h = world.plan.halls[i];
        return (h && fill(h.title)) || ('Hall ' + (i + 1));
    }
    function paintHud() {
        if (!world) return;
        var el = $('muHallName'), lv = $('muLevel');
        if (el) el.textContent = hallName(S.level);
        if (lv) lv.textContent = 'L' + (S.level + 1);
        Array.prototype.forEach.call(d.querySelectorAll('[data-hall]'), function (b) { b.classList.toggle('is-on', +b.getAttribute('data-hall') === S.level); });
    }
    function toast(msg) {
        var t = $('muToast');
        if (!t) return;
        t.textContent = msg;
        t.classList.add('is-on');
        clearTimeout(toast.t);
        toast.t = setTimeout(function () { t.classList.remove('is-on'); }, 2400);
    }
    function nearCard(f, sticky) {
        var card = $('muCard');
        if (!f || (!f.caption && !f.date && !sticky)) { card.classList.remove('is-on'); return; }
        if (!f.caption && !f.date) { card.classList.remove('is-on'); return; }
        $('muCardCap').textContent = f.caption || '';
        $('muCardDate').textContent = f.date || '';
        $('muCardDate').hidden = !f.date;
        card.classList.add('is-on');
    }
    function checkNear() {
        var h = S.hero, best = null, bd = 12;
        world.frames.forEach(function (f) {
            if (f.hall !== S.level) return;
            var dx = f.x - h.x, dz = f.z - h.z, dd = dx * dx + dz * dz;
            if (dd < bd) { bd = dd; best = f; }
        });
        if (best !== S.near) { S.near = best; nearCard(best); }
    }
    function fade(mid) {
        var f = $('muFade');
        f.classList.add('is-on');
        setTimeout(function () { mid(); setTimeout(function () { f.classList.remove('is-on'); }, 90); }, 330);
    }
    function closeSheets() {
        Array.prototype.forEach.call(d.querySelectorAll('.mu-sheet'), function (s) { s.hidden = true; });
    }
    function toggleSheet(id) {
        var s = $(id), was = s.hidden;
        closeSheets();
        s.hidden = !was;
    }

    function goHall(i) {
        closeSheets();
        if (S.mode === 'tour') tourStop();
        if (S.mode === 'focus') closeFrame();
        setDance('');
        var h = world.plan.halls[i];
        fade(function () {
            var f = h.frames[0];
            if (i === 0) moveHeroTo(0, 0, h.len - 5.4, 0);
            else moveHeroTo(-(MID + WX) / 2 + 0.6, h.y, 1.5, Math.PI);
            S.camDist = null;
            camPos.set(S.hero.x, S.hero.y + 2, S.hero.z + 3);
            paintHud();
            toast(hallName(i));
        });
    }
    function setDance(name) {
        S.dance = name;
        people.forEach(function (p, i) { p.dance = name; if (name === 'twirl' && i === 1) p.dance = 'sway'; p.danceT = 0; });
        if (name && audio && audio.paused) playMusic();
        Array.prototype.forEach.call(d.querySelectorAll('[data-dance]'), function (b) { b.classList.toggle('is-on', b.getAttribute('data-dance') === name); });
        var btn = $('muDance'); if (btn) btn.classList.toggle('is-on', !!name);
    }
    function emitHearts(dt) {
        S.heartT = (S.heartT || 0) - dt;
        if (S.dance === 'heart' && S.heartT < 0 && hearts.length < 16) {
            S.heartT = 0.28;
            var sp = new T.Sprite(heartPool.spriteMat);
            var a = people[(Math.random() * people.length) | 0].group.position;
            sp.position.set(a.x + (Math.random() - 0.5) * 0.9, a.y + 1.9, a.z + (Math.random() - 0.5) * 0.9);
            var s = 0.16 + Math.random() * 0.18;
            sp.scale.set(s, s, 1);
            sp.userData.v = 0.8 + Math.random() * 0.7;
            sp.userData.life = 2.4;
            scene.add(sp);
            hearts.push(sp);
        }
        for (var i = hearts.length - 1; i >= 0; i--) {
            var h = hearts[i];
            h.position.y += h.userData.v * dt;
            h.position.x += Math.sin(S.time * 3 + i) * dt * 0.2;
            h.userData.life -= dt;
            if (h.userData.life < 0) { scene.remove(h); hearts.splice(i, 1); }
        }
    }

    /* ---------------- letter ---------------- */

    function openLetter() {
        closeSheets();
        var el = $('muLetter');
        $('muLetterTo').textContent = 'Dear ' + (names.to || 'you') + ',';
        $('muLetterBody').textContent = fill(payload.letter || 'Thank you for walking through this with me.');
        $('muLetterFrom').textContent = names.from ? 'With all my heart, ' + names.from : '';
        el.hidden = false;
        d.documentElement.classList.add('mu-reading');
    }
    function closeLetter() {
        $('muLetter').hidden = true;
        d.documentElement.classList.remove('mu-reading');
    }

    /* ---------------- music ---------------- */

    function songList() {
        var list = Array.isArray(cfg.song_list) ? cfg.song_list.slice() : [];
        if (cfg.song_url && !list.some(function (s) { return s.url === cfg.song_url; })) list.unshift({ title: cfg.song_title || 'Our song', url: cfg.song_url });
        return list;
    }
    function paintSongs() {
        var box = $('muSongs'), list = songList();
        if (!box) return;
        box.innerHTML = '';
        list.forEach(function (s) {
            var b = d.createElement('button');
            b.type = 'button'; b.className = 'mu-row' + (audio && audio.dataset.src === s.url ? ' is-on' : '');
            var name = d.createElement('span'); name.textContent = s.title;
            b.appendChild(name);
            b.addEventListener('click', function () { setSong(s.url); paintSongs(); });
            box.appendChild(b);
        });
    }
    function setSong(url) {
        if (!audio) {
            audio = new Audio();
            audio.loop = true;
            audio.preload = 'auto';
            audio.addEventListener('play', paintMusic);
            audio.addEventListener('pause', paintMusic);
        }
        audio.dataset.src = url;
        audio.src = url;
        playMusic();
    }
    /** Phones only allow sound that starts inside a tap, so it starts there, quietly. */
    function musicFromTap(delay) {
        playMusic();
        if (!audio) return;
        audio.volume = 0.04;
        var steps = 0;
        setTimeout(function () {
            var up = setInterval(function () {
                steps++;
                audio.volume = Math.min(1, 0.04 + steps * 0.06);
                if (steps >= 16) clearInterval(up);
            }, 120);
        }, delay || 0);
    }
    function playMusic() {
        if (!audio) {
            var list = songList();
            if (list.length) { setSong(cfg.song_url || list[0].url); return; }
            return;
        }
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
    }
    function paintMusic() { var b = $('muMusic'); if (b) b.classList.toggle('is-on', !!audio && !audio.paused); }

    /* ---------------- snapshot ---------------- */

    function snap() {
        closeSheets();
        render(0);
        renderer.domElement.toBlob(function (blob) {
            if (!blob) return;
            var url = URL.createObjectURL(blob), box = $('muSnap'), im = $('muSnapImg');
            im.src = url;
            box.hidden = false;
            $('muSnapSave').onclick = function () {
                var a = d.createElement('a'); a.href = url; a.download = 'museum-memory.jpg'; a.click();
            };
            var share = $('muSnapShare');
            var file = w.File ? new File([blob], 'museum-memory.jpg', { type: 'image/jpeg' }) : null;
            var can = !!(navigator.canShare && file && navigator.canShare({ files: [file] }));
            share.hidden = !can;
            share.onclick = function () { navigator.share({ files: [file] }).catch(function () {}); };
        }, 'image/jpeg', 0.92);
    }

    /* ---------------- input ---------------- */

    function bindJoy() {
        var pad = $('muJoy'), knob = $('muKnob'), id = null, cx = 0, cy = 0, R = 46;
        function set(e) {
            var dx = e.clientX - cx, dy = e.clientY - cy, m = Math.sqrt(dx * dx + dy * dy);
            if (m > R) { dx = dx / m * R; dy = dy / m * R; }
            S.joy.x = dx / R; S.joy.y = dy / R;
            knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        }
        pad.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            if (S.mode === 'tour') tourStop();
            if (S.mode !== 'walk') return;
            id = e.pointerId;
            var r = pad.getBoundingClientRect();
            cx = r.left + r.width / 2; cy = r.top + r.height / 2;
            pad.setPointerCapture(id);
            pad.classList.add('is-on');
            set(e);
        });
        pad.addEventListener('pointermove', function (e) { if (e.pointerId === id) set(e); });
        function end(e) {
            if (e.pointerId !== id) return;
            id = null; S.joy.x = S.joy.y = 0;
            knob.style.transform = '';
            pad.classList.remove('is-on');
        }
        pad.addEventListener('pointerup', end);
        pad.addEventListener('pointercancel', end);
    }

    function bindLook() {
        var el = renderer.domElement, ptrs = {}, pinch = 0;
        el.addEventListener('pointerdown', function (e) {
            ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 };
            try { el.setPointerCapture(e.pointerId); } catch (err) {}
            closeSheets();
        });
        el.addEventListener('pointermove', function (e) {
            var p = ptrs[e.pointerId];
            if (!p) return;
            var ids = Object.keys(ptrs);
            if (ids.length === 2) {
                var a = ptrs[ids[0]], b = ptrs[ids[1]];
                p.x = e.clientX; p.y = e.clientY;
                var dd = Math.hypot(a.x - b.x, a.y - b.y);
                if (pinch) S.dist = Math.max(2, Math.min(8, S.dist * (pinch / dd)));
                pinch = dd;
                return;
            }
            var dx = e.clientX - p.x, dy = e.clientY - p.y;
            p.x = e.clientX; p.y = e.clientY;
            p.moved += Math.abs(dx) + Math.abs(dy);
            if (S.mode === 'walk' || S.mode === 'tour') {
                var turn = S.view === 'first' ? 0.0055 : 0.0065;
                S.yaw -= dx * turn;
                S.pitch = Math.max(S.view === 'first' ? -0.55 : -0.12, Math.min(0.85, S.pitch + dy * 0.004));
            }
        });
        function up(e) {
            var p = ptrs[e.pointerId];
            delete ptrs[e.pointerId];
            pinch = 0;
            if (!p) return;
            if (S.mode === 'focus') {
                // swipe to the next picture
                var sw = e.clientX - p.sx;
                if (Math.abs(sw) > 50) stepFrame(sw < 0 ? 1 : -1);
                else if (p.moved < 10) stepFrame(e.clientX > innerWidth / 2 ? 1 : -1);
                return;
            }
            if (p.moved < 10 && performance.now() - p.t < 450 && (S.mode === 'walk' || S.mode === 'tour')) tap(e.clientX, e.clientY);
        }
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', function (e) { delete ptrs[e.pointerId]; pinch = 0; });
        el.addEventListener('wheel', function (e) { e.preventDefault(); S.dist = Math.max(2, Math.min(9, S.dist + e.deltaY * 0.004)); }, { passive: false });

        var map = { w: 'w', a: 'a', s: 's', d: 'd', arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right' };
        w.addEventListener('keydown', function (e) {
            var k = map[(e.key || '').toLowerCase()];
            if (S.mode === 'focus') {
                if (e.key === 'Escape') closeFrame();
                if (e.key === 'ArrowRight') stepFrame(1);
                if (e.key === 'ArrowLeft') stepFrame(-1);
                return;
            }
            if (k) { S.keys[k] = true; e.preventDefault(); if (S.mode === 'tour') tourStop(); }
        });
        w.addEventListener('keyup', function (e) { var k = map[(e.key || '').toLowerCase()]; if (k) S.keys[k] = false; });
    }

    function tap(x, y) {
        ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        var hits = raycaster.intersectObjects(world.pick, true);
        for (var i = 0; i < hits.length; i++) {
            var u = hits[i].object.userData;
            if (u.frame && hits[i].object.visible && u.frame.hall === S.level) { openFrame(u.frame); return; }
            if (u.letter) { openLetter(); return; }
        }
    }

    function bindUi() {
        function on(id, fn) { var el = $(id); if (el) el.addEventListener('click', fn); }
        on('muTour', function () { closeSheets(); if (S.mode === 'tour') tourStop(); else tourStart(); });
        on('muTourStop', tourStop);
        on('muTourPause', function () { if (S.tour) { S.tour.paused = !S.tour.paused; paintTour(); } });
        Array.prototype.forEach.call(d.querySelectorAll('[data-speed]'), function (b) {
            b.addEventListener('click', function () { S.speed = +b.getAttribute('data-speed'); paintTour(); });
        });
        on('muHalls', function () { toggleSheet('muHallSheet'); });
        on('muHallChip', function () { toggleSheet('muHallSheet'); });
        on('muDance', function () { toggleSheet('muDanceSheet'); });
        on('muMusic', function () { paintSongs(); toggleSheet('muMusicSheet'); });
        on('muMusicOff', function () { if (audio) { if (audio.paused) playMusic(); else audio.pause(); } });
        Array.prototype.forEach.call(d.querySelectorAll('[data-dance]'), function (b) {
            b.addEventListener('click', function () {
                var n = b.getAttribute('data-dance');
                closeSheets();
                if (S.mode === 'tour') tourStop();
                setDance(S.dance === n ? '' : n);
            });
        });
        on('muEye', function () {
            S.view = S.view === 'first' ? 'third' : 'first';
            $('muEye').classList.toggle('is-on', S.view === 'first');
            S.pitch = S.view === 'first' ? 0 : 0.24;
            toast(S.view === 'first' ? 'Through their eyes' : 'Walking with you');
        });
        on('muSnapBtn', snap);
        on('muSnapClose', function () { $('muSnap').hidden = true; });
        on('muSkip', function () { if (S.mode === 'intro') fade(finishIntro); });
        on('muViewClose', closeFrame);
        on('muPrev', function () { stepFrame(-1); });
        on('muNext', function () { stepFrame(1); });
        on('muLetterClose', closeLetter);
        on('muLetterAgain', function () { closeLetter(); goHall(0); });
        on('muCard', function () { if (S.near) openFrame(S.near); });
        on('muFull', function () {
            var de = d.documentElement;
            if (d.fullscreenElement) { if (d.exitFullscreen) d.exitFullscreen(); return; }
            if (de.requestFullscreen) de.requestFullscreen().catch(function () {});
        });
    }

    function paintHallList() {
        var box = $('muHallList');
        box.innerHTML = '';
        world.plan.halls.forEach(function (h, i) {
            var b = d.createElement('button');
            b.type = 'button'; b.className = 'mu-row'; b.setAttribute('data-hall', i);
            var num = d.createElement('b'); num.textContent = 'L' + (i + 1);
            var name = d.createElement('span'); name.textContent = hallName(i);
            var count = d.createElement('small'); count.textContent = h.frames.length + (h.frames.length === 1 ? ' photo' : ' photos');
            b.appendChild(num); b.appendChild(name); b.appendChild(count);
            b.addEventListener('click', function () { goHall(i); });
            box.appendChild(b);
        });
        var chip = $('muHalls'); if (chip) chip.hidden = world.plan.levels < 2;
    }

    /* ---------------- the opening: the gate, the walk up, the doors ---------------- */

    var INTRO = 15;
    function ease(q) { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }
    function mix(a, b, q) { return a + (b - a) * q; }

    function standAtGate() {
        var g = world.gate;
        S.mode = 'ticket';
        world.exterior.visible = true;
        S.level = 0;
        S.yaw = 0;
        g.reset();
        S.hero.head = Math.PI;
        S.hero.moving = 0;
        S.hero.x = 0; S.hero.z = g.z + 4.6; S.hero.y = S.hero.yT = g.y;
        S.reg = null;
        snapPeople();
        world.show(0, false);
        camPos.set(0, 1.7, g.z + 10.6);
        camLook.set(0, 4.4, g.z);
    }
    function gateIdle(dt) {
        var g = world.gate;
        camPos.x = Math.sin(S.time * 0.3) * 0.28;
        camPos.y = 1.7 + Math.sin(S.time * 0.4) * 0.06;
        g.fx(S.time, dt, 0, 0.18 + Math.sin(S.time * 1.6) * 0.1);
    }
    function playIntro() {
        S.mode = 'intro';
        S.t0 = S.time;
        d.documentElement.classList.add('mu-intro');
        d.documentElement.classList.remove('mu-in');
    }
    function finishIntro() {
        var z = world.plan.halls[0].len;
        world.exterior.visible = false;
        world.gate.reset();
        world.doors.forEach(function (door) { door.piv.rotation.y = 0; });
        S.mode = 'walk';
        moveHeroTo(0, 0, z - 5.4, 0);
        S.hero.moving = 0;
        S.camDist = null;
        d.documentElement.classList.remove('mu-intro');
        d.documentElement.classList.add('mu-in');
        toast(hallName(0));
    }
    function introStep(dt) {
        var z = world.plan.halls[0].len, g = world.gate, t = S.time - S.t0, h = S.hero;
        var lock = ease(t / 1.1), open = ease((t - 1.1) / 2.6);
        g.fx(S.time, dt, open, lock * (1 - open));

        // an even walking pace, with a gentle start and stop
        var k = Math.max(0, Math.min(1, (t - 2.4) / (INTRO - 2.4))), a = 0.08, b = 0.1, v = 1 / (1 - a / 2 - b / 2);
        var kk = k < a ? v * k * k / (2 * a) : (k > 1 - b ? 1 - v * (1 - k) * (1 - k) / (2 * b) : v * (k - a / 2));
        h.z = mix(g.z + 4.6, z - 5.4, kk);
        h.x = 0;
        h.y = h.yT = approachY(h.z);
        S.introWalk = k > 0 && k < 1 ? 1 : 0;

        var doors = ease((z + 13 - h.z) / 6);
        world.doors.forEach(function (door) { door.piv.rotation.y = door.sd * doors * 1.8; });

        // low behind them at the gate, up over the court, settling behind their shoulders indoors
        var settle = ease((kk - 0.72) / 0.28);
        camPos.set(Math.sin(kk * Math.PI * 2) * 1.6 * (1 - kk), h.y + 2.34 + Math.sin(kk * Math.PI) * 1.5 + kk * 0.56, h.z + mix(6, 5.24, kk));
        camLook.set(0, mix(mix(4.4, 4.2, ease(kk / 0.4)), h.y + 1.62, settle), mix(h.z - 9, h.z, settle));
        world.exterior.visible = camPos.z > z - 0.4;
        if (t >= INTRO) finishIntro();
    }

    /** Clunk of the lock, the weight of the gate, then a soft chime. No files. */
    function gateSound() {
        var AC = w.AudioContext || w.webkitAudioContext;
        if (!AC) return;
        try {
            var ac = new AC(), now = ac.currentTime;
            var noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), data = noise.getChannelData(0);
            for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
            var hit = function (at, len, freq, vol) {
                var src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
                src.buffer = noise; fl.type = 'lowpass'; fl.frequency.value = freq;
                g.gain.setValueAtTime(0.0001, now + at);
                g.gain.exponentialRampToValueAtTime(vol, now + at + 0.03);
                g.gain.exponentialRampToValueAtTime(0.0001, now + at + len);
                src.connect(fl); fl.connect(g); g.connect(ac.destination);
                src.start(now + at); src.stop(now + at + len + 0.05);
            };
            hit(0.15, 0.22, 900, 0.5); hit(0.75, 0.3, 500, 0.6); hit(1.1, 2.7, 170, 0.34);
            [523.25, 659.25, 783.99, 1046.5].forEach(function (fr, n) {
                var o = ac.createOscillator(), g = ac.createGain(), at = 2.3 + n * 0.17;
                o.type = 'sine'; o.frequency.value = fr;
                g.gain.setValueAtTime(0.0001, now + at);
                g.gain.exponentialRampToValueAtTime(0.13, now + at + 0.04);
                g.gain.exponentialRampToValueAtTime(0.0001, now + at + 1.8);
                o.connect(g); g.connect(ac.destination);
                o.start(now + at); o.stop(now + at + 1.9);
            });
        } catch (e) {}
    }

    /* ---------------- loop ---------------- */

    function render(dt) {
        var scale = S.mode === 'intro' && camPos.z > world.plan.halls[0].len ? 0 : TIER[S.tier].mirror;
        var hide = [dust].concat(people.map(function (p) { return p.tag; }), people.map(function (p) { return p.shadow; })).filter(Boolean);
        hide = hide.concat(hearts);
        world.mirror(renderer, scene, camera, Math.max(0, Math.min(world.plan.levels - 1, S.level)), scale, hide);
        renderer.render(scene, camera);
    }

    var last = 0;
    function frame(ts) {
        requestAnimationFrame(frame);
        if (d.hidden || !world || S.held) { last = ts; return; }
        var dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
        last = ts;
        advance(dt);
    }
    function advance(dt) {
        S.time += dt;
        if (S.mode === 'walk') {
            walk(dt);
            var was = S.level;
            S.level = S.reg ? Math.max(0, Math.min(world.plan.levels - 1, Math.floor((S.hero.y + 0.6) / FH))) : S.level;
            world.show(S.level, S.hero.z < 0.8);
            if (was !== S.level) { paintHud(); toast(hallName(S.level)); }
            checkNear();
            chaseCamera(dt);
        } else if (S.mode === 'tour') {
            tourStep(dt);
            if (S.mode === 'tour') tourCamera(dt);
        } else if (S.mode === 'focus') {
            focusCamera(dt);
        } else if (S.mode === 'intro') {
            introStep(dt);
        } else if (S.mode === 'ticket') {
            gateIdle(dt);
        } else {
            chaseCamera(dt);
        }
        if (S.mode !== 'load') updatePeople(dt, S.mode === 'tour' && S.tour ? S.tour.walking * Math.min(1.3, S.speed) : (S.mode === 'intro' ? (S.introWalk || 0) : 0));
        emitHearts(dt);

        camera.position.copy(camPos);
        camera.lookAt(camLook);
        world.tick(S.time);
        if (dust) {
            var pos = dust.geometry.attributes.position, n = pos.count, hx = S.hero.x, hy = S.hero.y, hz = S.hero.z, arr = pos.array;
            for (var i = 0; i < n; i++) {
                arr[i * 3 + 1] += (0.05 + (i % 5) * 0.012) * dt;
                arr[i * 3] += Math.sin(S.time * 0.4 + i) * dt * 0.05;
                if (arr[i * 3 + 1] > 4.6) arr[i * 3 + 1] = 0.2;
            }
            pos.needsUpdate = true;
            dust.position.set(Math.round(hx / 16) * 16, hy, Math.round(hz / 16) * 16);
        }
        pumpTick(dt);
        render(dt);
        watchSpeed(dt);
    }
    function pumpTick(dt) {
        S.pumpT = (S.pumpT || 0) - dt;
        if (S.pumpT < 0) { S.pumpT = 0.18; pumpPhotos(); }
    }
    /** Steps the quality down if this phone cannot keep up. */
    function watchSpeed(dt) {
        S.fpsT += dt; S.fpsN++;
        if (S.fpsT < 2.5) return;
        var fps = S.fpsN / S.fpsT;
        S.fpsT = 0; S.fpsN = 0;
        if (/[?&]q=/.test(location.search) || S.mode === 'load') return;
        if (fps < 24 && S.tier > 1) {
            S.tier--;
            setPixels();
        }
    }
    function setPixels() {
        renderer.setPixelRatio(Math.min(w.devicePixelRatio || 1, TIER[S.tier].dpr));
        renderer.setSize(innerWidth, innerHeight);
    }
    function onResize() {
        camera.aspect = innerWidth / innerHeight;
        camera.fov = camera.aspect < 0.8 ? 72 : (camera.aspect < 1.2 ? 66 : 58);
        camera.updateProjectionMatrix();
        renderer.setSize(innerWidth, innerHeight);
    }

    /* ---------------- no WebGL: a plain gallery, never a blank page ---------------- */

    function fallback() {
        d.documentElement.classList.add('mu-flat');
        $('muLoad').hidden = true;
        var box = $('muFlat');
        box.hidden = false;
        var title = d.createElement('h1'); title.textContent = museumTitle();
        box.appendChild(title);
        if (payload.welcome) { var w0 = d.createElement('p'); w0.textContent = fill(payload.welcome); box.appendChild(w0); }
        (payload.halls || []).forEach(function (h, i) {
            var head = d.createElement('h2'); head.textContent = fill(h.title) || ('Hall ' + (i + 1));
            box.appendChild(head);
            (h.photos || []).forEach(function (p) {
                if (!photos[p.s]) return;
                var fig = d.createElement('figure'), im = d.createElement('img');
                im.src = photos[p.s]; im.loading = 'lazy'; im.alt = p.c || '';
                fig.appendChild(im);
                if (p.c || p.d) { var cap = d.createElement('figcaption'); cap.textContent = [p.c, p.d].filter(Boolean).join(' · '); fig.appendChild(cap); }
                box.appendChild(fig);
            });
        });
        if (payload.letter) {
            var note = d.createElement('blockquote'); note.textContent = fill(payload.letter); box.appendChild(note);
            if (names.from) { var by = d.createElement('p'); by.textContent = '— ' + names.from; box.appendChild(by); }
        }
    }

    /* ---------------- start ---------------- */

    function fonts() {
        if (!d.fonts || !d.fonts.load) return Promise.resolve();
        var wait = Promise.all([d.fonts.load('600 80px "Playfair Display"'), d.fonts.load('600 40px "DM Sans"'), d.fonts.load('500 30px "DM Sans"')]);
        return Promise.race([wait, new Promise(function (r) { setTimeout(r, 2500); })]).catch(function () {});
    }

    function readConfig() {
        names = { to: String(cfg.to || ''), from: String(cfg.from || '') };
        payload = cfg.museum_payload || { halls: [] };
        photos = cfg.museum_photos || {};
    }

    function setup() {
        var canvas = $('muStage');
        try {
            renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false, alpha: false });
        } catch (e) { return false; }
        if (!renderer.capabilities.isWebGL2 && !renderer.getContext()) return false;
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.toneMapping = T.NoToneMapping;
        scene = new T.Scene();
        camera = new T.PerspectiveCamera(70, 1, 0.08, 460);
        hemi = new T.HemisphereLight('#FFFFFF', '#D8CFC4', 2.5);
        dir = new T.DirectionalLight('#FFF4E2', 0.9);
        dir.position.set(1.5, 4, 3);
        scene.add(hemi, dir);
        heartPool = {
            shadow: M.softDot(128, [[0, 'rgba(0,0,0,.42)'], [0.55, 'rgba(0,0,0,.18)'], [1, 'rgba(0,0,0,0)']]),
            spriteMat: (function () {
                var c = d.createElement('canvas'); c.width = c.height = 64;
                var x = c.getContext('2d');
                x.fillStyle = '#FF5C7A'; x.font = '54px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
                x.beginPath(); x.moveTo(32, 54);
                x.bezierCurveTo(4, 34, 6, 10, 22, 10); x.bezierCurveTo(28, 10, 32, 14, 32, 20);
                x.bezierCurveTo(32, 14, 36, 10, 42, 10); x.bezierCurveTo(58, 10, 60, 34, 32, 54); x.fill();
                var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
                return new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false });
            })()
        };
        if (S.tier > 1) {
            var n = 90, arr = new Float32Array(n * 3);
            for (var i = 0; i < n; i++) { arr[i * 3] = (Math.random() - 0.5) * 22; arr[i * 3 + 1] = Math.random() * 4.5 + 0.2; arr[i * 3 + 2] = (Math.random() - 0.5) * 22; }
            var g = new T.BufferGeometry();
            g.setAttribute('position', new T.BufferAttribute(arr, 3));
            dust = new T.Points(g, new T.PointsMaterial({
                map: M.softDot(32, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]), size: 0.055, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending
            }));
            dust.frustumCulled = false;
            scene.add(dust);
        }
        setPixels();
        onResize();
        w.addEventListener('resize', onResize);
        return true;
    }

    function ticket() {
        $('muLoad').hidden = true;
        var t = $('muTicket');
        $('muTicketName').textContent = museumTitle();
        $('muTicketTo').textContent = names.to ? 'A private viewing for ' + names.to : 'A private viewing';
        $('muTicketFrom').textContent = names.from ? 'Made with love by ' + names.from : '';
        t.hidden = false;
        $('muEnter').addEventListener('click', function () {
            t.classList.add('is-gone');
            setTimeout(function () { t.hidden = true; }, 500);
            gateSound();
            musicFromTap(1700);
            playIntro();
        });
    }

    function afterBuild() {
        paintHallList();
        paintHud();
        if (LIVE) {
            $('muLoad').hidden = true;
            S.mode = 'walk';
            d.documentElement.classList.add('mu-in', 'mu-live');
            chaseSnap();
            return;
        }
        standAtGate();
        ticket();
    }
    function chaseSnap() {
        var h = S.hero;
        camPos.set(h.x + Math.sin(S.yaw) * 5.2, h.y + 2.6, h.z + Math.cos(S.yaw) * 5.2);
        camLook.set(h.x, h.y + 1.36, h.z);
        S.camDist = null;
    }

    /** The track the builder has picked: swap it in, keeping it playing if it was. */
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
        var pending = null, tm = 0, sample = { halls: payload.halls, photos: photos };
        $('muEmpty').hidden = false;
        w.addEventListener('message', function (e) {
            if (e.origin !== location.origin || !e.data) return;
            if (e.data.type === 'museum-intro') { standAtGate(); musicFromTap(1200); playIntro(); return; }
            if (e.data.type !== 'museum-live') return;
            pending = e.data;
            clearTimeout(tm);
            tm = setTimeout(function () {
                var m = pending;
                if (m.names) names = m.names;
                if (m.song) useSong(m.song);
                var own = (m.payload && m.payload.halls || []).some(function (h) { return h.photos && h.photos.length; });
                // nothing of theirs yet: their look, their words, the sample's pictures
                var sh = sample.halls;
                if (!own && m.relHalls) {
                    // not for a partner (2026-12-19): that pick's floor names, and none of the couple captions
                    sh = sample.halls.map(function (h, i) {
                        var r = m.relHalls[i] || {};
                        return { title: r.title || h.title, sub: r.sub || '', photos: (h.photos || []).map(function (p) { return { s: p.s, a: p.a, c: '', d: '' }; }) };
                    });
                }
                payload = own ? m.payload : Object.assign({}, m.payload, { halls: sh });
                photos = own ? (m.photos || {}) : sample.photos;
                $('muEmpty').hidden = own;
                buildWorld(true);
                paintHallList();
                if (m.hall != null && world.plan.halls[m.hall]) goHall(m.hall);
                $('muLoad').hidden = true;
            }, 120);
        });
        // the preview cannot make a sound until someone touches it
        var first = function () {
            d.removeEventListener('pointerdown', first, true);
            if (!audio || audio.paused) playMusic();
        };
        d.addEventListener('pointerdown', first, true);
        if (w.parent !== w) w.parent.postMessage({ type: 'museum-ready' }, location.origin);
    }

    function start() {
        readConfig();
        S.tier = pickTier();
        if (!setup()) { fallback(); return; }
        bindJoy(); bindLook(); bindUi();
        fonts().then(function () {
            try {
                buildWorld(false);
            } catch (e) {
                if (w.console) console.error(e);
                fallback();
                return;
            }
            afterBuild();
            if (LIVE) listenLive();
            last = performance.now();
            requestAnimationFrame(frame);
        });
    }

    M.app = {
        state: S, advance: advance, goHall: goHall, setDance: setDance, tour: tourStart, open: openFrame, closeFrame: closeFrame,
        enter: function () { $('muTicket').hidden = true; playIntro(); }, letter: openLetter, teleport: function (x, y, z, yaw) { moveHeroTo(x, y, z, yaw); chaseSnap(); },
        get world() { return world; }, get camera() { return camera; }, get renderer() { return renderer; }, snapCamera: chaseSnap,
        photosLoaded: function () { return texCount; }
    };

    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
