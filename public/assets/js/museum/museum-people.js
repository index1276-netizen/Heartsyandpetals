/*
 * 3D Museum: the two little visitors.
 *
 * Made from primitives, no model files: each body part is one merged mesh with
 * vertex colours, hung on a small joint tree, and every move is a few sine
 * waves. They are lit by a hemisphere light, the only real light in the scene.
 */
(function (w) {
    'use strict';

    var T = w.THREE;
    var M = w.M3D = w.M3D || {};

    M.PEOPLE = {
        skin: ['#F6D3B3', '#E8B48C', '#CF9468', '#A86F47', '#7C4E31'],
        hair: ['short', 'side', 'curly', 'long', 'bun', 'pony', 'braid', 'safa'],
        outfit: ['casual', 'kurta', 'suit', 'sherwani', 'dress', 'saree', 'lehenga'],
        hairColor: ['#1E1612', '#3A2418', '#6A3E21', '#A9743C', '#6B6B70']
    };
    M.DEFAULT_PERSON_A = { skin: '#E8B48C', hair: 'long', hairColor: '#1E1612', outfit: 'dress', top: '#D6365F', bottom: '#2F3C63', specs: false };
    M.DEFAULT_PERSON_B = { skin: '#CF9468', hair: 'short', hairColor: '#1E1612', outfit: 'casual', top: '#3E6A5F', bottom: '#2A2A33', specs: false };

    var HIP = 0.92; // height of the hips
    var _c = new T.Color();
    function paint(geo, hex) {
        var n = geo.attributes.position.count, a = new Float32Array(n * 3);
        _c.setStyle(hex, T.SRGBColorSpace);
        for (var i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
        geo.setAttribute('color', new T.BufferAttribute(a, 3));
        return geo;
    }
    function mesh(list, mat) {
        var clean = list.map(function (g) { return g.index ? g.toNonIndexed() : g; });
        var m = new T.Mesh(T.mergeGeometries(clean, false), mat);
        list.forEach(function (g) { g.dispose(); });
        clean.forEach(function (g) { g.dispose(); });
        return m;
    }
    function cap(r, h, hex, x, y, z, sx, sz) {
        var g = new T.CapsuleGeometry(r, h, 4, 12);
        if (sx || sz) g.scale(sx || 1, 1, sz || 1);
        g.translate(x || 0, y || 0, z || 0);
        return paint(g, hex);
    }
    function sph(r, hex, x, y, z, sx, sy, sz) {
        var g = new T.SphereGeometry(r, 16, 12);
        g.scale(sx || 1, sy || 1, sz || 1);
        g.translate(x || 0, y || 0, z || 0);
        return paint(g, hex);
    }
    function cone(rt, rb, h, hex, x, y, z, sz) {
        var g = new T.CylinderGeometry(rt, rb, h, 18, 3, true);
        if (sz) g.scale(1, 1, sz);
        g.translate(x || 0, y || 0, z || 0);
        return paint(g, hex);
    }
    function group(parent, x, y, z) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; }

    function lighter(hex, f) {
        _c.setStyle(hex, T.SRGBColorSpace);
        var o = {}; _c.getRGB(o, T.SRGBColorSpace);
        var mix = function (v) { return Math.round(Math.min(1, v + (1 - v) * f) * 255); };
        return 'rgb(' + mix(o.r) + ',' + mix(o.g) + ',' + mix(o.b) + ')';
    }
    function darker(hex, f) {
        _c.setStyle(hex, T.SRGBColorSpace);
        var o = {}; _c.getRGB(o, T.SRGBColorSpace);
        return 'rgb(' + Math.round(o.r * (1 - f) * 255) + ',' + Math.round(o.g * (1 - f) * 255) + ',' + Math.round(o.b * (1 - f) * 255) + ')';
    }

    function hairParts(p, list, back) {
        var c = p.hairColor, shade = darker(c, 0.18);
        // a whole sphere set up and back from the head, so the hairline falls on the forehead
        list.push(sph(0.264, c, 0, 0.056, -0.046));
        if (p.hair === 'short') {
            list.push(sph(0.1, c, 0.07, 0.21, 0.13, 1.5, 0.55, 0.8));
            list.push(sph(0.09, c, -0.09, 0.2, 0.14, 1.4, 0.5, 0.7));
        } else if (p.hair === 'side') {
            list.push(sph(0.16, c, 0.09, 0.21, 0.1, 1.25, 0.55, 0.85));
        } else if (p.hair === 'curly') {
            for (var i = 0; i < 16; i++) {
                var a = i / 16 * 6.283, rr = 0.2 + (i % 3) * 0.03;
                list.push(sph(0.09, i % 2 ? c : shade, Math.cos(a) * rr, 0.14 + Math.abs(Math.sin(a * 2)) * 0.09, Math.sin(a) * rr - 0.02));
            }
            list.push(sph(0.13, c, 0, 0.25, 0));
        } else {
            // long styles share a soft fringe
            list.push(sph(0.12, c, 0.09, 0.2, 0.13, 1.2, 0.55, 0.7));
            list.push(sph(0.12, c, -0.09, 0.2, 0.13, 1.2, 0.55, 0.7));
            list.push(sph(0.06, c, 0.232, -0.04, -0.03, 0.5, 1.5, 1));
            list.push(sph(0.06, c, -0.232, -0.04, -0.03, 0.5, 1.5, 1));
        }
        if (p.hair === 'long') {
            back.push(cap(0.19, 0.44, c, 0, -0.34, 0, 1.15, 0.45));
        } else if (p.hair === 'bun') {
            list.push(sph(0.115, c, 0, 0.3, -0.11));
            list.push(sph(0.05, '#D6365F', 0, 0.21, -0.08, 1.8, 0.5, 1));
        } else if (p.hair === 'pony') {
            list.push(sph(0.05, '#D6365F', 0, 0.08, -0.25));
            back.push(cap(0.085, 0.36, c, 0, -0.24, 0, 1, 0.9));
        } else if (p.hair === 'safa') {
            // a wedding turban: wound bands, a gold brooch and the tail down the back
            list.push(sph(0.275, p.top, 0, 0.1, -0.03, 1.02, 0.78, 1));
            for (var w2 = 0; w2 < 3; w2++) {
                var band = new T.TorusGeometry(0.255 - w2 * 0.03, 0.03, 8, 22);
                band.rotateX(Math.PI / 2 + 0.28);
                band.translate(0, 0.1 + w2 * 0.07, -0.02 - w2 * 0.012);
                list.push(paint(band, w2 % 2 ? lighter(p.top, 0.3) : p.top));
            }
            list.push(sph(0.042, '#E2B85C', 0, 0.13, 0.25, 1, 1.25, 0.5));
            list.push(sph(0.018, '#FFFFFF', 0, 0.21, 0.235));
            back.push(paint(new T.BoxGeometry(0.1, 0.5, 0.025).translate(0, -0.3, 0), p.top));
        } else if (p.hair === 'braid') {
            for (var b = 0; b < 5; b++) back.push(sph(0.075 - b * 0.006, b % 2 ? shade : c, b % 2 ? 0.015 : -0.015, -0.1 - b * 0.11, 0));
            back.push(sph(0.03, '#D6365F', 0, -0.66, 0));
        }
    }

    /** Builds one person; every moving part hangs off a joint in `j`. */
    M.buildPerson = function (spec, name, matOpt) {
        var p = {};
        ['skin', 'hair', 'hairColor', 'outfit', 'top', 'bottom', 'specs'].forEach(function (k) { p[k] = spec[k] !== undefined ? spec[k] : M.DEFAULT_PERSON_A[k]; });
        var mat = matOpt || new T.MeshLambertMaterial({ vertexColors: true });
        var root = new T.Group(), j = {}, skirted = p.outfit === 'dress' || p.outfit === 'saree' || p.outfit === 'lehenga';
        p.kid = !!spec.kid;
        var bottom = p.outfit === 'kurta' || p.outfit === 'sherwani' ? '#F4EFE6' : p.bottom, shoe = skirted ? '#E9D9C6' : '#F5F2EC';
        var LEG = 0.45, ARM = 0.3;

        // the body bobs on the hips
        j.hips = group(root, 0, HIP, 0);

        ['L', 'R'].forEach(function (side) {
            var s = side === 'L' ? 1 : -1;
            var hip = j['hip' + side] = group(j.hips, s * 0.1, 0, 0);
            hip.add(mesh([cap(0.075, LEG - 0.1, bottom, 0, -LEG / 2, 0)], mat));
            var knee = j['knee' + side] = group(hip, 0, -LEG, 0);
            var calf = [cap(0.066, LEG - 0.14, skirted ? p.skin : bottom, 0, -LEG / 2 + 0.03, 0), sph(0.082, shoe, 0, -LEG + 0.01, 0.045, 1, 0.62, 1.55)];
            knee.add(mesh(calf, mat));

            var sh = j['sh' + side] = group(null, s * 0.205, 0.5, 0);
            var sleeve = p.outfit === 'saree' ? p.skin : (p.outfit === 'dress' || p.outfit === 'casual' ? p.top : p.top);
            sh.add(mesh([cap(0.062, ARM - 0.08, sleeve, 0, -ARM / 2 + 0.01, 0)], mat));
            var el = j['el' + side] = group(sh, 0, -ARM, 0);
            var fore = [cap(0.054, ARM - 0.1, p.outfit === 'suit' || p.outfit === 'kurta' || p.outfit === 'sherwani' || p.outfit === 'lehenga' ? p.top : p.skin, 0, -ARM / 2 + 0.03, 0), sph(0.062, p.skin, 0, -ARM + 0.02, 0)];
            el.add(mesh(fore, mat));
        });

        j.torso = group(j.hips, 0, 0.0, 0);
        var body = [];
        var chest = cap(0.19, 0.3, p.top, 0, 0.32, 0, 1.06, 0.72);
        body.push(chest);
        if (p.outfit === 'kurta') {
            body.push(paint(new T.CylinderGeometry(0.21, 0.29, 0.5, 18, 2, true).scale(1, 1, 0.76).translate(0, 0.0, 0), p.top));
            body.push(paint(new T.BoxGeometry(0.03, 0.26, 0.02).translate(0, 0.36, 0.165), '#E2B85C'));
        } else if (p.outfit === 'sherwani') {
            body.push(paint(new T.CylinderGeometry(0.21, 0.3, 0.62, 18, 2, true).scale(1, 1, 0.76).translate(0, -0.06, 0), p.top));
            body.push(paint(new T.BoxGeometry(0.03, 0.82, 0.02).translate(0, 0.08, 0.168), '#E2B85C'));
            for (var bt = 0; bt < 4; bt++) body.push(sph(0.016, '#FFE7A8', 0, 0.42 - bt * 0.13, 0.18));
            body.push(paint(new T.BoxGeometry(0.15, 0.62, 0.025).rotateZ(-0.46).translate(0.01, 0.3, 0.17), '#E2B85C'));
        } else if (p.outfit === 'suit') {
            body.push(paint(new T.BoxGeometry(0.15, 0.3, 0.02).translate(0, 0.36, 0.157), '#FFFFFF'));
            body.push(paint(new T.BoxGeometry(0.04, 0.26, 0.022).translate(0, 0.35, 0.17), '#C8384E'));
            body.push(paint(new T.CylinderGeometry(0.205, 0.235, 0.26, 16, 1, true).scale(1, 1, 0.76).translate(0, 0.08, 0), p.top));
        } else if (p.outfit === 'saree') {
            // bare midriff, blouse above, the pallu across
            body.push(paint(new T.CylinderGeometry(0.175, 0.205, 0.2, 16).scale(1, 1, 0.76).translate(0, 0.1, 0), p.skin));
            body.push(paint(new T.BoxGeometry(0.16, 0.56, 0.03).rotateZ(-0.5).translate(0.02, 0.32, 0.158), p.bottom));
            body.push(paint(new T.BoxGeometry(0.16, 0.56, 0.03).rotateZ(0.14).translate(0.04, 0.2, -0.158), p.bottom));
        } else if (p.outfit === 'lehenga') {
            body.push(paint(new T.BoxGeometry(0.13, 0.54, 0.03).rotateZ(0.5).translate(0, 0.32, 0.158), lighter(p.top, 0.55)));
        } else if (p.outfit === 'casual') {
            body.push(paint(new T.CylinderGeometry(0.21, 0.21, 0.14, 16, 1, true).scale(1, 1, 0.76).translate(0, 0.14, 0), p.top));
            body.push(cap(0.205, 0.05, bottom, 0, 0.03, 0, 1, 0.76));
        } else {
            body.push(cap(0.195, 0.05, p.top, 0, 0.05, 0, 1, 0.76));
        }
        j.torso.add(mesh(body, mat));
        j.torso.add(j.shL, j.shR);

        if (skirted) {
            var hem = p.outfit === 'dress' ? 0.6 : 0.9, sw = p.outfit === 'dress' ? 0.3 : 0.38, skirtCol = p.outfit === 'dress' ? p.top : p.bottom;
            j.skirt = group(j.hips, 0, 0.06, 0);
            var parts = [cone(0.19, sw, hem, skirtCol, 0, -hem / 2, 0, 0.84)];
            parts.push(cone(sw + 0.002, sw + 0.015, 0.05, p.outfit === 'dress' ? lighter(skirtCol, 0.35) : '#E2B85C', 0, -hem + 0.015, 0, 0.84));
            if (p.outfit === 'saree') parts.push(paint(new T.BoxGeometry(0.12, hem, 0.02).translate(0.05, -hem / 2, 0.22).rotateX(-0.1), lighter(skirtCol, 0.25)));
            j.skirt.add(mesh(parts, mat));
            j.skirt.children[0].material = mat;
        }

        // head
        j.neck = group(j.torso, 0, 0.64, 0);
        j.neck.add(mesh([cap(0.055, 0.07, p.skin, 0, 0.01, 0)], mat));
        j.head = group(j.neck, 0, 0.215, 0);
        j.head.scale.setScalar(0.74);
        var head = [sph(0.255, p.skin, 0, 0, 0, 1, 0.97, 0.96)];
        // ears, nose, cheeks, smile, all in the head's one mesh
        head.push(sph(0.042, p.skin, 0.253, -0.02, 0, 0.6));
        head.push(sph(0.042, p.skin, -0.253, -0.02, 0, 0.6));
        head.push(sph(0.018, darker(p.skin, 0.1), 0, -0.05, 0.245));
        head.push(sph(0.046, '#F08A84', 0.13, -0.075, 0.2, 1.2, 0.6, 0.35));
        head.push(sph(0.046, '#F08A84', -0.13, -0.075, 0.2, 1.2, 0.6, 0.35));
        var smile = new T.TorusGeometry(0.04, 0.0075, 6, 12, 2.6);
        smile.rotateZ(Math.PI + 0.27); smile.translate(0, -0.075, 0.244);
        head.push(paint(smile, '#7A3A34'));
        if (p.hair === 'bun' || p.hair === 'long' || p.hair === 'braid' || p.hair === 'pony') head.push(sph(0.009, '#C8384E', 0, 0.075, 0.25));
        if (p.specs) {
            [-1, 1].forEach(function (s) {
                var ring = new T.TorusGeometry(0.058, 0.0085, 6, 18);
                ring.translate(s * 0.095, 0.015, 0.232);
                head.push(paint(ring, '#2A2622'));
            });
            head.push(paint(new T.BoxGeometry(0.075, 0.009, 0.009).translate(0, 0.02, 0.24), '#2A2622'));
        }
        var backHair = [];
        hairParts(p, head, backHair);
        j.head.add(mesh(head, mat));
        if (backHair.length) {
            j.hairBack = group(j.head, 0, 0.02, -0.13);
            if (p.hair === 'pony') j.hairBack.position.set(0, 0.08, -0.27);
            if (p.hair === 'braid') j.hairBack.position.set(0, 0.04, -0.235);
            j.hairBack.add(mesh(backHair, mat));
        }

        // eyes blink, so they get their own joints
        j.eyes = [];
        [-1, 1].forEach(function (s) {
            var eye = group(j.head, s * 0.1, 0.012, 0.222);
            eye.rotation.y = s * 0.16;
            eye.add(mesh([sph(0.048, '#26201C', 0, 0, 0, 0.82, 1.08, 0.4), sph(0.016, '#FFFFFF', 0.012, 0.018, 0.018)], mat));
            j.eyes.push(eye);
        });

        root.scale.setScalar(p.kid ? 0.62 : 0.92);

        var person = {
            group: root, j: j, name: name, spec: p, mat: mat, phase: Math.random() * 6,
            pose: {}, wave: 0, walk: 0, hold: 0, dance: '', danceT: 0, side: 1, blink: 2 + Math.random() * 3,
            pos: new T.Vector3(), yaw: 0
        };
        return person;
    };

    /* shadow + name tag */
    M.addTag = function (person, text, color) {
        var c = document.createElement('canvas'), x = c.getContext('2d'), s = String(text || '').slice(0, 24);
        c.width = 512; c.height = 128;
        x.font = '600 58px "DM Sans", Arial, sans-serif';
        var tw = Math.min(470, x.measureText(s).width) + 54;
        x.fillStyle = 'rgba(28,24,26,.82)';
        x.beginPath();
        if (x.roundRect) x.roundRect(256 - tw / 2, 14, tw, 92, 46); else x.rect(256 - tw / 2, 14, tw, 92);
        x.fill();
        x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(s, 256, 62, 460);
        var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
        var sp = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
        sp.scale.set(0.72, 0.18, 1);
        sp.position.y = 2.16;
        sp.renderOrder = 9;
        person.group.add(sp);
        person.tag = sp;
        return sp;
    };

    M.addShadow = function (person, map) {
        var sh = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), new T.MeshBasicMaterial({ map: map, transparent: true, depthWrite: false, color: '#000000' }));
        sh.rotation.x = -Math.PI / 2;
        sh.position.y = 0.012;
        sh.renderOrder = 1;
        person.group.add(sh);
        person.shadow = sh;
    };

    M.disposePerson = function (person) {
        person.group.traverse(function (o) {
            if (o.geometry) o.geometry.dispose();
            if (o.material && o.material !== person.mat) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
        });
        if (person.mat) person.mat.dispose();
    };

    /* ---------------- moves ---------------- */

    var JOINTS = ['hipL', 'hipR', 'kneeL', 'kneeR', 'shL', 'shR', 'elL', 'elR', 'torso', 'head', 'hips'];
    function pose() {
        var o = {};
        JOINTS.forEach(function (k) { o[k] = { x: 0, y: 0, z: 0 }; });
        o.bob = 0; o.sway = 0; o.spin = 0;
        return o;
    }
    M.PERSON_DANCES = ['sway', 'bhangra', 'twirl', 'heart'];

    function danceBhangra(o, t, s) {
        var b = Math.sin(t * 7.4), q = Math.sin(t * 3.7);
        o.bob = Math.abs(b) * 0.09;
        o.hips.y = q * 0.3;
        o.torso.z = q * 0.1;
        // arms up, wrists turning, the classic shoulder shrug
        o.shL.x = -2.75; o.shL.z = 0.45 + b * 0.2; o.elL.x = -0.5 + b * 0.4;
        o.shR.x = -2.75; o.shR.z = -0.45 + b * 0.2; o.elR.x = -0.5 - b * 0.4;
        var kick = q > 0 ? 1 : -1;
        o.hipL.x = kick > 0 ? -1.2 * Math.abs(q) : 0; o.kneeL.x = kick > 0 ? 1.2 * Math.abs(q) : 0.1;
        o.hipR.x = kick < 0 ? -1.2 * Math.abs(q) : 0; o.kneeR.x = kick < 0 ? 1.2 * Math.abs(q) : 0.1;
        o.head.y = q * 0.3;
    }
    function danceSway(o, t, s) {
        var q = Math.sin(t * 2.6), b = Math.sin(t * 5.2);
        o.sway = q * 0.09;
        o.bob = Math.abs(b) * 0.025;
        o.torso.z = q * 0.13; o.head.z = -q * 0.08; o.head.y = s * 0.3;
        o.shL.x = -1.0 + q * 0.3; o.shL.z = 0.4; o.elL.x = -1.1;
        o.shR.x = -1.0 - q * 0.3; o.shR.z = -0.4; o.elR.x = -1.1;
        o.kneeL.x = 0.2 + q * 0.15; o.kneeR.x = 0.2 - q * 0.15;
    }
    function danceTwirl(o, t, s) {
        var c = (t * 0.55) % 2, spin = c < 1 ? c : 0, e = spin * spin * (3 - 2 * spin);
        o.spin = e * 6.283;
        o.bob = Math.sin(spin * Math.PI) * 0.1;
        o.shR.x = -2.9; o.shR.z = -0.2; o.elR.x = -0.2;
        o.shL.x = 0; o.shL.z = 0.8; o.elL.x = -0.3;
        var q = Math.sin(t * 5.2);
        o.torso.z = (1 - spin) * q * 0.08;
    }
    function danceHeart(o, t, s) {
        var q = Math.sin(t * 2.2), b = Math.sin(t * 4.4);
        o.bob = Math.abs(b) * 0.04; o.torso.z = q * 0.07; o.head.z = q * 0.1;
        // hands meet over the head in a heart
        o.shL.x = -2.7; o.shL.z = -0.35; o.elL.x = -1.0; o.elL.z = 0.2;
        o.shR.x = -2.7; o.shR.z = 0.35; o.elR.x = -1.0; o.elR.z = -0.2;
        o.kneeL.x = 0.16 + q * 0.14; o.kneeR.x = 0.16 - q * 0.14;
    }
    var DANCE = { bhangra: danceBhangra, sway: danceSway, twirl: danceTwirl, heart: danceHeart };

    /**
     * speed 0..1 walking; `hold`: -1/1 the side the partner's hand is on.
     * Everything eases towards the target pose, so moves blend into each other.
     */
    M.animatePerson = function (p, dt, speed, hold) {
        var o = pose(), j = p.j, t;
        p.phase += dt * (5 + speed * 6.5);
        t = p.phase;
        if (p.dance && DANCE[p.dance]) {
            p.danceT += dt;
            DANCE[p.dance](o, p.danceT, p.side);
        } else {
            p.danceT = 0;
            var s = Math.sin(t), c = Math.cos(t), v = Math.min(1, speed);
            o.hipL.x = s * 0.72 * v; o.hipR.x = -s * 0.72 * v;
            o.kneeL.x = Math.max(0, -c) * 1.0 * v + 0.04; o.kneeR.x = Math.max(0, c) * 1.0 * v + 0.04;
            o.shL.x = -s * 0.56 * v; o.shR.x = s * 0.56 * v;
            o.shL.z = 0.14; o.shR.z = -0.14;
            o.elL.x = -0.26 - v * 0.34; o.elR.x = -0.26 - v * 0.34;
            o.bob = Math.abs(c) * 0.05 * v + Math.sin(p.phase * 0.14) * 0.006 * (1 - v);
            o.torso.y = s * 0.12 * v;
            o.torso.x = 0.05 * v;
            o.head.y = -s * 0.07 * v + Math.sin(p.phase * 0.05) * 0.16 * (1 - v);
            if (hold) {
                // the arm nearest the partner reaches out for their hand
                var k = hold > 0 ? 'L' : 'R';
                o['sh' + k].x = -0.16; o['sh' + k].z = hold * 0.62; o['el' + k].x = -0.1;
            }
        }
        var k2 = 1 - Math.exp(-dt * 11);
        JOINTS.forEach(function (name) {
            var g = name === 'torso' ? j.torso : (name === 'head' ? j.head : (name === 'hips' ? null : j[name]));
            var q = o[name];
            if (!g) return;
            g.rotation.x += (q.x - g.rotation.x) * k2;
            g.rotation.y += (q.y - g.rotation.y) * k2;
            g.rotation.z += (q.z - g.rotation.z) * k2;
        });
        if (o.hips.y || j.hips.rotation.y) j.hips.rotation.y += (o.hips.y - j.hips.rotation.y) * k2;
        j.hips.position.y += (HIP + o.bob - j.hips.position.y) * k2;
        j.hips.position.x += (o.sway - j.hips.position.x) * k2;
        p.danceSpin = p.dance === 'twirl' ? o.spin : 0;
        if (j.skirt) j.skirt.rotation.x = -0.08 * Math.min(1, speed) + Math.sin(p.phase * 0.5) * 0.03;
        if (j.hairBack) j.hairBack.rotation.x = 0.1 + Math.min(1, speed) * 0.18 + Math.sin(p.phase) * 0.05 * Math.min(1, speed);

        p.blink -= dt;
        var open = 1;
        if (p.blink < 0) { open = 0.12; if (p.blink < -0.11) p.blink = 2 + Math.random() * 4; }
        j.eyes[0].scale.y = open; j.eyes[1].scale.y = open;
    };
})(window);
