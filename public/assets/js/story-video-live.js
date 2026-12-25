/**
 * Story video live editor (2026-11-30).
 *
 * Plays a story-video look in a WebGL canvas with the buyer's photos and name
 * composited live, so the builder needs no server preview render. Everything
 * that does not depend on the buyer comes from one "live pack" MP4 per look
 * (scripts/video-templates/build-live-pack.py): base, mid/top overlays (colour
 * over black + alpha), and every slot matte in an atlas, with the music muxed
 * in. The layer order and maths follow VideoTemplate::ffmpegArgs(), which
 * still makes the paid video:
 *   base → photos (matte, Ken Burns) → mid overlay → name texts → cut-outs → top overlay
 *
 *   var p = StoryVideoLive.create(canvas, { pack: url.mp4, meta: url.json, fontBase: '…/fonts/', samples: [...] });
 *   p.ready.then(…, fallback)
 *   p.setName('Aanya'); p.setPhoto(0, url, crop|null); p.setCutout(0, url|null); p.restart(true)
 */
(function (w, d) {
  'use strict';

  var VS = 'attribute vec2 a;uniform vec4 r;uniform vec2 s;varying vec2 v;' +
    'void main(){v=a;vec2 p=(r.xy+a*r.zw)/s;gl_Position=vec4(p.x*2.0-1.0,1.0-p.y*2.0,0.0,1.0);}';
  var FS = 'precision mediump float;varying vec2 v;' +
    'uniform sampler2D P;uniform sampler2D I;uniform int m;uniform vec4 c;uniform vec4 ca;uniform vec4 ir;' +
    'uniform float al;uniform float hm;uniform vec4 wp;' +
    'vec2 cell(vec4 q){return q.xy+clamp(v,0.0,1.0)*q.zw;}' +
    'void main(){' +
    ' if(m==0){gl_FragColor=vec4(texture2D(P,cell(c)).rgb,1.0);return;}' +
    ' if(m==1){float a=texture2D(P,cell(ca)).r;vec3 k=min(texture2D(P,cell(c)).rgb,vec3(a));gl_FragColor=vec4(k,a);return;}' +
    ' if(m==2){vec4 t=texture2D(I,ir.xy+v*ir.zw);float mt=hm>0.5?texture2D(P,cell(ca)).r:1.0;gl_FragColor=t*(mt*al);return;}' +
    ' vec4 t=texture2D(I,v);float k=1.0;if(wp.w>0.5){k=clamp((wp.x-v.x*wp.z)/wp.y,0.0,1.0);}gl_FragColor=t*(k*al);' +
    '}';

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function color(c) {
    var p = String(c || '#FFFFFF').split('@');
    var hex = (p[0].replace(/[^0-9a-f]/gi, '') + 'FFFFFF').slice(0, 6);
    var a = p.length > 1 ? clamp(parseFloat(p[1]) || 0, 0, 1) : 1;
    return 'rgba(' + parseInt(hex.slice(0, 2), 16) + ',' + parseInt(hex.slice(2, 4), 16) + ',' + parseInt(hex.slice(4, 6), 16) + ',' + a + ')';
  }

  function create(canvas, opts) {
    var api = {};
    var gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true })
      || canvas.getContext('experimental-webgl');
    var meta = null, S = 1, video = null, packTex = null, prog = null, U = {};
    var name = '', textTex = [], wmTex = null;
    var photos = {};   // slot -> {url, crop}
    var cutouts = {};  // slot -> url
    var cache = {};    // url -> {tex, w, h} | 'loading' | 'bad'
    var fonts = {};
    var dirty = true, raf = 0, destroyed = false, visible = true;
    var listeners = {};

    function emit(ev, x) { (listeners[ev] || []).forEach(function (f) { try { f(x); } catch (e) {} }); }
    api.on = function (ev, f) { (listeners[ev] = listeners[ev] || []).push(f); return api; };

    if (!gl) {
      api.ready = Promise.reject(new Error('no-webgl'));
      return api;
    }

    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function newTex() {
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    function upload(tex, src) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }

    function setupGL() {
      prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(prog);
      ['r', 's', 'P', 'I', 'm', 'c', 'ca', 'ir', 'al', 'hm', 'wp'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1i(U.P, 0);
      gl.uniform1i(U.I, 1);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      packTex = newTex();
    }

    function sizeCanvas() {
      var cssW = canvas.clientWidth || 270;
      var dpr = Math.min(2, w.devicePixelRatio || 1);
      var cw = Math.round(clamp(cssW * dpr, 180, meta.w) / 2) * 2;
      var ch = Math.round(cw * meta.h / meta.w);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        S = cw / meta.w;
        gl.viewport(0, 0, cw, ch);
        buildTexts();
        buildWatermark();
        dirty = true;
      }
    }

    /** a pack cell [x,y,w,h] in pixels → uv rect, inset half a texel so LINEAR never bleeds */
    function uvCell(q) {
      var pw = meta.pack[0], ph = meta.pack[1];
      return [(q[0] + 0.5) / pw, (q[1] + 0.5) / ph, (q[2] - 1) / pw, (q[3] - 1) / ph];
    }

    /* ---------- fonts + text textures (drawtext stand-in) ---------- */
    function loadFont(file) {
      if (fonts[file]) return fonts[file];
      var fam = 'svl-' + file.replace(/\W+/g, '');
      fonts[file] = (w.FontFace ? new FontFace(fam, 'url(' + opts.fontBase + encodeURIComponent(file) + ')').load().then(function (ff) {
        d.fonts.add(ff);
        return fam;
      }) : Promise.resolve('serif')).catch(function () { return 'serif'; });
      return fonts[file];
    }
    var famOf = {};

    function fitSize(ctx, fam, text, size, min, maxW) {
      for (var s = size; s > min; s -= 2) {
        ctx.font = s + 'px "' + fam + '"';
        if (ctx.measureText(text).width <= maxW) return s;
      }
      return min;
    }

    function buildTexts() {
      textTex.forEach(function (t) { if (t && t.tex) gl.deleteTexture(t.tex); });
      textTex = [];
      if (!meta || !name) { dirty = true; return; }
      meta.texts.forEach(function (t, i) {
        var fam = famOf[t.font];
        if (!fam) return;
        var probe = d.createElement('canvas').getContext('2d');
        var maxW = t.max_width || (meta.w - 80);
        var size = fitSize(probe, fam, name, t.size, t.min_size || 40, maxW);
        var tw = Math.ceil((maxW + 120) / 2) * 2;
        var th = Math.ceil((size * 1.9) / 2) * 2;
        var c = d.createElement('canvas');
        c.width = Math.max(2, Math.round(tw * S));
        c.height = Math.max(2, Math.round(th * S));
        var x = c.getContext('2d');
        x.scale(S, S);
        x.font = size + 'px "' + fam + '"';
        x.textAlign = 'center';
        x.textBaseline = 'alphabetic';
        var mt = x.measureText(name);
        var asc = mt.actualBoundingBoxAscent || size * 0.7;
        var desc = mt.actualBoundingBoxDescent || size * 0.2;
        var by = th / 2 + (asc - desc) / 2;
        if (t.shadow) {
          x.fillStyle = color(t.shadow);
          x.fillText(name, tw / 2 + 2, by + Math.max(2, Math.round(size / 30)));
        }
        x.fillStyle = color(t.color || '#FFFFFF');
        x.fillText(name, tw / 2, by);
        var tex = newTex();
        upload(tex, c);
        textTex[i] = { tex: tex, tw: tw, th: th };
      });
      dirty = true;
    }

    function buildWatermark() {
      if (wmTex) gl.deleteTexture(wmTex);
      wmTex = null;
      var fam = famOf['LilitaOne-Regular.ttf'];
      if (!fam) return;
      var c = d.createElement('canvas');
      c.width = canvas.width;
      c.height = canvas.height;
      var x = c.getContext('2d');
      x.scale(S, S);
      var fs = Math.round(meta.w / 9);
      x.font = fs + 'px "' + fam + '"';
      x.textAlign = 'center';
      x.textBaseline = 'top';
      x.lineWidth = 4;
      x.strokeStyle = 'rgba(0,0,0,0.18)';
      x.fillStyle = 'rgba(255,255,255,0.42)';
      [0.18, 0.5, 0.82].forEach(function (k) {
        x.strokeText('DilSeCraft PREVIEW', meta.w / 2, meta.h * k);
        x.fillText('DilSeCraft PREVIEW', meta.w / 2, meta.h * k);
      });
      wmTex = newTex();
      upload(wmTex, c);
      dirty = true;
    }

    /* ---------- photos ---------- */
    function texFor(url) {
      var e = cache[url];
      if (e && e !== 'loading') return e === 'bad' ? null : e;
      if (e === 'loading') return null;
      cache[url] = 'loading';
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () {
        if (destroyed) return;
        try {
          // a 1024 px texture is plenty for a slot on a phone screen
          var k = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
          var src = img;
          if (k < 1) {
            src = d.createElement('canvas');
            src.width = Math.round(img.naturalWidth * k);
            src.height = Math.round(img.naturalHeight * k);
            src.getContext('2d').drawImage(img, 0, 0, src.width, src.height);
          }
          var t = newTex();
          upload(t, src);
          cache[url] = { tex: t, w: img.naturalWidth, h: img.naturalHeight };
        } catch (err) {
          cache[url] = 'bad';
        }
        kick();
      };
      img.onerror = function () { cache[url] = 'bad'; kick(); };
      img.src = url;
      return null;
    }

    /** what each slot shows: its own photo, else the buyer's others in turn (uncropped), else a sample */
    function slotSource(i) {
      if (photos[i]) return { url: photos[i].url, crop: photos[i].crop };
      var own = Object.keys(photos).map(Number).sort(function (a, b) { return a - b; });
      if (own.length) return { url: photos[own[i % own.length]].url, crop: null };
      var s = opts.samples || [];
      return s.length ? { url: s[i % s.length], crop: null } : null;
    }

    function imgRect(slot, tex, crop, t) {
      var r = slot.rect, rw = r[2], rh = r[3];
      var cx, cy, cw, ch;
      if (crop && crop.length === 4) {
        cx = crop[0]; cy = crop[1]; cw = crop[2]; ch = crop[3];
      } else {
        var ar = rw / Math.max(1, rh);
        var pw = Math.min(tex.w, tex.h * ar), ph = Math.min(tex.h, tex.w / ar);
        cw = pw / tex.w; ch = ph / tex.h; cx = (1 - cw) / 2; cy = (1 - ch) / 2;
      }
      var len = Math.max(0.1, slot.out - slot['in']);
      var tt = clamp((t - slot['in']) / len, 0, 1);
      var z0 = Math.max(1, +slot.zoom[0] || 1), z1 = Math.max(1, +slot.zoom[1] || 1);
      var z = z0 + (z1 - z0) * tt;
      var iw = rw * z, ih = rh * z;
      var x = clamp((iw - rw) / 2 + (+slot.pan[0] || 0) * rw * tt, 0, iw - rw);
      var y = clamp((ih - rh) / 2 + (+slot.pan[1] || 0) * rh * tt, 0, ih - rh);
      return [cx + (x / iw) * cw, cy + (y / ih) * ch, cw / z, ch / z];
    }

    /* ---------- one frame ---------- */
    function quad(rect) {
      gl.uniform4f(U.r, rect[0], rect[1], rect[2], rect[3]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function overlay(layer) {
      var cc = meta.cells[layer + 'C'], ca = meta.cells[layer + 'A'];
      if (!cc || !ca) return;
      gl.uniform1i(U.m, 1);
      gl.uniform4fv(U.c, uvCell(cc));
      gl.uniform4fv(U.ca, uvCell(ca));
      quad([0, 0, meta.w, meta.h]);
    }
    function photoPass(i, url, crop, t) {
      var s = meta.slots[i];
      var tx = texFor(url);
      if (!tx) return;
      var len = Math.max(0.1, s.out - s['in']);
      var lt = t - s['in'];
      var a = 1;
      if (!s.matte) a = clamp(lt / 0.3, 0, 1) * clamp((len - lt) / 0.3, 0, 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tx.tex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(U.m, 2);
      gl.uniform4fv(U.ir, imgRect(s, tx, crop, t));
      gl.uniform1f(U.hm, s.matte && meta.atlas[i] ? 1 : 0);
      if (meta.atlas[i]) gl.uniform4fv(U.ca, uvCell(meta.atlas[i]));
      gl.uniform1f(U.al, a);
      quad(s.rect);
    }

    function draw(t) {
      if (!meta || !video) return;
      sizeCanvas();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, packTex);
      if (video.readyState >= 2) {
        try {
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
        } catch (e) { return; }
      } else {
        return;
      }
      gl.uniform2f(U.s, meta.w, meta.h);
      gl.uniform1f(U.al, 1);
      gl.uniform4f(U.wp, 0, 1, 1, 0);
      // base
      gl.uniform1i(U.m, 0);
      gl.uniform4fv(U.c, uvCell(meta.cells.base));
      quad([0, 0, meta.w, meta.h]);
      // photos
      meta.slots.forEach(function (s, i) {
        if (t < s['in'] || t >= s.out) return;
        var src = slotSource(i);
        if (src) photoPass(i, src.url, src.crop, t);
      });
      overlay('mid');
      // name
      meta.texts.forEach(function (tx, i) {
        var tt = textTex[i];
        if (!tt || t < tx['in'] || t >= tx.out) return;
        var lt = t - tx['in'];
        var len = Math.max(0.2, tx.out - tx['in']);
        var ad = Math.max(0.1, +tx.anim_dur || 0.6);
        var a = 1, yo = 0;
        if (tx.anim === 'wipe') {
          gl.uniform4f(U.wp, lt / ad * (tt.tw + 70), 70, tt.tw, 1);
        } else {
          gl.uniform4f(U.wp, 0, 1, 1, 0);
          a = clamp(lt / ad, 0, 1);
          if (tx.anim === 'rise') yo = 40 * Math.max(0, 1 - lt / ad);
        }
        if (tx.fade_out) a *= clamp((len - lt) / +tx.fade_out, 0, 1);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, tt.tex);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(U.m, 3);
        gl.uniform1f(U.al, a);
        quad([Math.round(tx.x - tt.tw / 2), Math.round(tx.y - tt.th / 2) + yo, tt.tw, tt.th]);
      });
      gl.uniform4f(U.wp, 0, 1, 1, 0);
      // cut-outs pop in front of the name
      Object.keys(cutouts).forEach(function (k) {
        var i = +k, s = meta.slots[i];
        if (!s || !cutouts[k] || !photos[i] || t < s['in'] || t >= s.out) return;
        photoPass(i, cutouts[k], photos[i].crop, t);
      });
      overlay('top');
      if (wmTex) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, wmTex);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(U.m, 3);
        gl.uniform1f(U.al, 1);
        quad([0, 0, meta.w, meta.h]);
      }
      dirty = false;
    }

    var endSent = false;
    function loop() {
      raf = 0;
      if (destroyed) return;
      // no loop: hold a real last frame (an ended <video> can hand WebGL a stale frame)
      if (!video.loop && !video.paused && video.currentTime >= meta.duration - 0.12) {
        video.pause();
        video.currentTime = Math.max(0, meta.duration - 0.15);
        if (!endSent) { endSent = true; emit('ended'); }
      }
      if (!video.paused || dirty) draw(Math.min(video.currentTime, meta.duration - 1 / (meta.fps || 30)));
      if (visible && (!video.paused || dirty)) raf = w.requestAnimationFrame(loop);
    }
    function kick() {
      dirty = true;
      if (!raf && !destroyed) raf = w.requestAnimationFrame(loop);
    }

    api.ready = fetch(opts.meta, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('no-pack');
      return r.json();
    }).then(function (m) {
      meta = m;
      setupGL();
      var files = {};
      meta.texts.forEach(function (t) { files[t.font] = 1; });
      files['LilitaOne-Regular.ttf'] = 1;
      var fontsReady = Promise.all(Object.keys(files).map(function (f) {
        return loadFont(f).then(function (fam) { famOf[f] = fam; });
      }));
      video = d.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.loop = opts.loop !== false;
      video.preload = 'auto';
      video.src = opts.pack;
      var canPlay = new Promise(function (res, rej) {
        video.addEventListener('loadeddata', res, { once: true });
        video.addEventListener('error', function () { rej(new Error('pack-video')); }, { once: true });
        setTimeout(function () { rej(new Error('pack-timeout')); }, 30000);
      });
      video.addEventListener('play', kick);
      video.addEventListener('seeked', kick);
      video.addEventListener('timeupdate', function () { emit('time', video.currentTime); });
      video.addEventListener('ended', function () { if (!endSent) { endSent = true; emit('ended'); } });
      video.addEventListener('playing', function () { endSent = false; });
      video.load();
      return Promise.all([fontsReady, canPlay]);
    }).then(function () {
      sizeCanvas();
      buildTexts();
      buildWatermark();
      // a WebGL that cannot take video frames (tainted, old GPU) is no player
      draw(0);
      var px = new Uint8Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (gl.getError() === gl.CONTEXT_LOST_WEBGL) throw new Error('context-lost');
      w.addEventListener('resize', kick);
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); emit('lost'); });
      return api;
    });

    api.video = function () { return video; };
    api.duration = function () { return meta ? meta.duration : 0; };
    api.setName = function (n) {
      n = String(n || '');
      if (n === name) return;
      name = n;
      if (meta) buildTexts();
      kick();
    };
    api.setPhoto = function (slot, url, crop) {
      if (!url) delete photos[slot];
      else photos[slot] = { url: url, crop: crop || null };
      kick();
    };
    api.setCrop = function (slot, crop) {
      if (photos[slot]) photos[slot].crop = crop || null;
      kick();
    };
    api.setCutout = function (slot, url) {
      if (url) cutouts[slot] = url; else delete cutouts[slot];
      kick();
    };
    /** play; from the start with sound when asked (a tap earlier on the page lets the sound through) */
    api.play = function (fromStart, sound) {
      if (!video) return Promise.resolve(false);
      if (fromStart) video.currentTime = 0;
      video.muted = !sound;
      return video.play().then(function () { kick(); return true; }).catch(function () {
        if (!sound) return false;
        video.muted = true;
        return video.play().then(function () { kick(); emit('muted'); return false; }).catch(function () { return false; });
      });
    };
    api.pause = function () { if (video) video.pause(); };
    api.setVisible = function (v) {
      visible = !!v;
      if (!video) return;
      if (!visible) { video.pause(); } else { kick(); }
    };
    api.muted = function () { return !video || video.muted; };
    api.setMuted = function (m) { if (video) video.muted = !!m; };
    api.destroy = function () {
      destroyed = true;
      if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
    };
    return api;
  }

  w.StoryVideoLive = { create: create };
})(window, document);
