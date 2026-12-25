/* ============================================================
   STORE — what makes this little world *theirs*
   ------------------------------------------------------------
   No server, no database. A personalised copy lives in:
     1. this browser  (localStorage)
     2. a gift file   (.json — carries photos, opens anywhere)
     3. a share link  (words only — photos are too big for a URL)
   The values in js/config.js are always the starting point.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'littleDigitalWorld.v1';

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var DEFAULTS = clone(window.coupleData || {});

  /* patch wins; arrays are replaced whole */
  function merge(base, patch) {
    if (!patch || typeof patch !== 'object') return base;
    Object.keys(patch).forEach(function (k) {
      var v = patch[k];
      if (v === null || v === undefined) return;
      if (Array.isArray(v)) base[k] = clone(v);
      else if (typeof v === 'object') base[k] = merge(base[k] && typeof base[k] === 'object' ? base[k] : {}, v);
      else base[k] = v;
    });
    return base;
  }

  /* unicode-safe, url-safe base64 */
  function b64e(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64d(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function readLocal() {
    try { var raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; }
    catch (e) { return null; }
  }
  function readHash() {
    var m = /[#&]w=([A-Za-z0-9\-_]+)/.exec(location.hash || '');
    if (!m) return null;
    try { return JSON.parse(b64d(m[1])); } catch (e) { return null; }
  }

  /* a share link carries words, never photo or song data —
     memories travel as their captions only */
  function textOnly(state) {
    var s = clone(state);
    s.caps = (s.memories || []).map(function (m) { return m.caption || ''; });
    delete s.memories;
    if (s.music && /^(data:|blob:)/.test(s.music)) delete s.music;
    return s;
  }

  /* only what changed — keeps links short */
  function diff(base, cur) {
    var out = {};
    Object.keys(cur).forEach(function (k) {
      var a = base ? base[k] : undefined, b = cur[k];
      if (Array.isArray(b) || (b && typeof b === 'object')) {
        if (JSON.stringify(a) !== JSON.stringify(b)) out[k] = b;
      } else if (a !== b) out[k] = b;
    });
    return out;
  }

  var Store = {
    state: null,

    init: function () {
      var state = clone(DEFAULTS);
      var hosted = !!(window.__GIFT_TOKEN__ || window.__GIFT_PREVIEW__ || window.__GIFT_DEMO__);
      var local = hosted ? null : readLocal();
      if (local) merge(state, local);
      var shared = hosted ? null : readHash();          // a link always wins over this device
      if (shared) {
        if (Array.isArray(shared.caps)) {
          /* photos can't ride in a link: keep this device's, else the originals */
          var mine = state.memories || [], base = DEFAULTS.memories || [];
          shared.memories = shared.caps.map(function (c, i) {
            var src = (mine[i] && mine[i].src) || (base.length ? base[i % base.length].src : '');
            return { src: src, caption: c };
          });
          delete shared.caps;
        }
        merge(state, shared);
      }
      this.state = state;
      return state;
    },

    defaults: function () { return clone(DEFAULTS); },

    save: function () {
      var s = clone(this.state);
      if (s.music && s.music.indexOf('blob:') === 0) s.music = DEFAULTS.music; // a picked file only lives for this visit
      try {
        localStorage.setItem(KEY, JSON.stringify(s));
        return { ok: true };
      } catch (e) {
        return { ok: false, error: 'This browser ran out of room — try fewer or smaller photos, or download the gift file instead.' };
      }
    },

    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      this.state = clone(DEFAULTS);
      return this.state;
    },

    exportFile: function () {
      var s = clone(this.state);
      if (s.music && s.music.indexOf('blob:') === 0) s.music = DEFAULTS.music;
      var blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = ((s.name1 || 'our') + '-and-' + (s.name2 || 'world')).toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-little-world.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    },

    importFile: function (file) {
      var self = this;
      return new Promise(function (resolve, reject) {
        var r = new FileReader();
        r.onload = function () {
          try {
            var data = JSON.parse(r.result);
            if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('bad');
            self.state = merge(clone(DEFAULTS), data);
            resolve(self.state);
          } catch (e) { reject(new Error('That doesn’t look like a little-world gift file.')); }
        };
        r.onerror = function () { reject(new Error('That file couldn’t be read.')); };
        r.readAsText(file);
      });
    },

    shareLink: function () {
      var changed = diff(textOnly(DEFAULTS), textOnly(this.state));
      var base = location.origin + location.pathname;
      return Object.keys(changed).length ? base + '#w=' + b64e(JSON.stringify(changed)) : base;
    },

    /* shrink a photo right here in the browser (keeps storage small) */
    readImage: function (file, maxSide, quality) {
      maxSide = maxSide || 1000; quality = quality || 0.78;
      return new Promise(function (resolve, reject) {
        if (!file || !/^image\//.test(file.type)) return reject(new Error('Please choose a photo.'));
        var reader = new FileReader();
        reader.onload = function () {
          var img = new Image();
          img.onload = function () {
            var w = img.naturalWidth, h = img.naturalHeight;
            var scale = Math.min(1, maxSide / Math.max(w, h));
            var c = document.createElement('canvas');
            c.width = Math.round(w * scale); c.height = Math.round(h * scale);
            var ctx = c.getContext('2d');
            ctx.fillStyle = '#FFFDFB';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', quality));
          };
          img.onerror = function () { reject(new Error('That photo couldn’t be opened.')); };
          img.src = reader.result;
        };
        reader.onerror = function () { reject(new Error('That photo couldn’t be read.')); };
        reader.readAsDataURL(file);
      });
    }
  };

  window.Store = Store;
})();
