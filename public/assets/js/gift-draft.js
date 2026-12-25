/**
 * DilSeCraft gift builder — keep a long edit alive.
 *
 * People spend 1–2 hours on Our Little Story. PHP sessions and CSRF tokens
 * used to die (24 min GC, 2 hour cookie, in-app browsers). This:
 *   1. refreshes the session every few minutes
 *   2. stamps the live CSRF token onto every gift POST
 *   3. autosaves words + photo paths to localStorage on this phone
 */
(function (w, d) {
  'use strict';

  var KEY_PREFIX = 'dsc-gift-draft:';
  var TTL_MS = 7 * 24 * 60 * 60 * 1000;
  var PING_MS = 8 * 60 * 1000;
  var builder = d.getElementById('giftBuilder');
  var product = '';
  var pingUrl = (w.__GIFT_PING_URL__) || '/gifts/ping';
  var restoreUrl = (w.__GIFT_RESTORE_URL__) || '/gifts/restore-draft';
  var saveTimer = null;
  var patched = false;
  var edited = false;

  function metaEl() {
    return d.querySelector('meta[name="csrf-token"]');
  }

  function currentCsrf() {
    var m = metaEl();
    return m ? (m.getAttribute('content') || '') : '';
  }

  function setCsrf(token) {
    if (!token) return;
    var m = metaEl();
    if (m) m.setAttribute('content', token);
    w.__GIFT_CSRF__ = token;
  }

  function inAppPreview() {
    try {
      if (d.documentElement && d.documentElement.classList.contains('dsc-app')) return true;
    } catch (e) {}
    var q = location.search || '';
    return /(?:^|[?&])(?:app=1|from=ios|from=android)(?:&|$)/.test(q)
      || /DilSeCraft/i.test(navigator.userAgent || '');
  }

  function inAppPreview() {
    try {
      if (d.documentElement && d.documentElement.classList.contains('dsc-app')) return true;
    } catch (e) {}
    var q = location.search || '';
    return /(?:^|[?&])(?:app=1|from=ios|from=android)(?:&|$)/.test(q)
      || /DilSeCraft/i.test(navigator.userAgent || '');
  }

  function applyInAppFrame(frame) {
    frame.style.left = '0';
    frame.style.top = '0';
    frame.style.width = '100%';
    frame.style.height = '100%';
    frame.style.transformOrigin = 'top left';
    frame.style.webkitTransformOrigin = 'top left';
    frame.style.transform = 'none';
    frame.style.webkitTransform = 'none';
    try { frame.style.zoom = '1'; } catch (e) {}
  }

  /**
   * The preview phone renders the gift at a real phone size (390x844) and
   * shrinks it to fit the little screen.
   *
   * The shrinking is done on a wrapper <div>, never on the iframe itself:
   * an iOS WebView clips a transformed iframe, and `zoom` on an iframe does
   * not reach the document inside it there either — both made the gift lay
   * itself out for a ~250px phone and come out looking zoomed in.
   */
  function ensureScaler(frame) {
    if (!frame) return null;
    var parent = frame.parentNode;
    if (!parent) return null;
    if (parent.classList && parent.classList.contains('gift-phone-scaler')) return parent;
    var box = d.createElement('div');
    box.className = 'gift-phone-scaler';
    parent.insertBefore(box, frame);
    box.appendChild(frame);
    return box;
  }

  function fitFrameIn(frame, screen) {
    if (!screen || !frame) return false;
    var wpx = screen.clientWidth || screen.offsetWidth || 0;
    if (wpx < 8) return false;

    if (inAppPreview()) {
      try {
        d.documentElement.classList.add('dsc-app');
        if (d.body) d.body.classList.add('dsc-app');
      } catch (e) {}
    }

    // A phone lying on its side (.gift-phone--land, Christmas 3D): the gift renders 844 wide.
    var land = !!(screen.closest && screen.closest('.gift-phone--land'));
    var bw = land ? 844 : 390, bh = land ? 390 : 844;
    var scale = wpx / bw;
    var box = ensureScaler(frame);
    if (!box) return false;

    box.style.width = bw + 'px';
    box.style.height = bh + 'px';
    box.style.transformOrigin = 'top left';
    box.style.transform = 'scale(' + scale + ')';
    box.style.webkitTransformOrigin = 'top left';
    box.style.webkitTransform = 'scale(' + scale + ')';

    frame.style.left = '0';
    frame.style.top = '0';
    frame.style.width = '100%';
    frame.style.height = '100%';
    frame.style.transform = 'none';
    frame.style.webkitTransform = 'none';
    try { frame.style.zoom = '1'; } catch (e) {}
    return true;
  }

  function fitPhoneIframe() {
    return fitFrameIn(d.getElementById('previewFrame'), d.querySelector('.gift-phone-screen'));
  }

  /* Wrap the frames before anything loads into them — moving an iframe later
     would reload whatever it is showing. */
  function wrapFramesEarly() {
    ['previewFrame', 'tfbyPreviewFrame', 'raasPreviewFrame'].forEach(function (id) {
      ensureScaler(d.getElementById(id));
    });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', wrapFramesEarly);
  else wrapFramesEarly();

  w.DilSeFitPreviewFrame = fitPhoneIframe;
  /** Same fit for a builder that has a second phone of its own. */
  w.DilSeFitFrameIn = fitFrameIn;

  function schedulePhoneFit() {
    var n = 0;
    var tick = function () {
      if (fitPhoneIframe() || n++ > 50) return;
      w.setTimeout(tick, 80);
    };
    tick();
  }

  function productKey() {
    if (product) return product;
    var path = (w.__GIFT_PATH__ || location.pathname || '').replace(/\/+$/, '');
    var m = path.match(/\/gifts\/([a-z0-9-]+)/i);
    product = (m && m[1]) || (builder && builder.getAttribute('data-gift')) || '';
    if (product === 'love-letter' && /\/studio\//.test(path)) product = '';
    if (/^(manage|success|preview|demo|ping)$/.test(product)) product = '';
    return product;
  }

  function storageKey() {
    var p = productKey();
    return p ? KEY_PREFIX + location.pathname : '';
  }

  function loadDraft() {
    if (w.localEdit) return null;
    var key = storageKey();
    if (!key) return null;
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      if (data.savedAt && (Date.now() - Number(data.savedAt)) > TTL_MS) {
        localStorage.removeItem(key);
        return null;
      }
      return data;
    } catch (e) {
      return null;
    }
  }

  function fieldNodes() {
    if (!builder) return [];
    return Array.prototype.slice.call(builder.querySelectorAll('input, textarea, select'));
  }

  function collectFields() {
    var fields = {};
    fieldNodes().forEach(function (el) {
      var id = el.id;
      if (!id || el.type === 'file' || el.type === 'hidden' || el.type === 'password') return;
      if (el.type === 'checkbox' || el.type === 'radio') {
        fields[id] = el.checked ? '1' : '0';
        return;
      }
      fields[id] = el.value;
    });
    return fields;
  }

  function applyFields(fields) {
    if (!fields || typeof fields !== 'object') return 0;
    var n = 0;
    fieldNodes().forEach(function (el) {
      var id = el.id;
      if (!id || !Object.prototype.hasOwnProperty.call(fields, id)) return;
      if (el.type === 'file' || el.type === 'hidden' || el.type === 'password') return;
      var next = fields[id];
      if (el.type === 'checkbox' || el.type === 'radio') {
        el.checked = next === '1' || next === true;
        n += 1;
        return;
      }
      if (String(el.value || '') === String(next || '')) return;
      el.value = next == null ? '' : String(next);
      n += 1;
    });
    return n;
  }

  function collectStep() {
    var preview = d.getElementById('stepPreview');
    return preview && !preview.hidden ? 'preview' : 'customize';
  }

  function applyStep(step) {
    if (step !== 'preview') return;
    var preview = d.getElementById('stepPreview');
    var custom = d.getElementById('stepCustomize');
    if (!preview || !custom) return;
    custom.hidden = true;
    preview.hidden = false;
    revivePreview();
  }

  /**
   * Restoring a draft jumps straight to step 2, but the preview iframe is still
   * the untouched about:blank it was rendered with, and the builder's sizing
   * pass only runs when it opens the panel itself. An about:blank iframe is
   * transparent, so the black phone screen showed through and the buyer came
   * back to a dead black rectangle instead of their gift.
   */
  function revivePreview() {
    var frame = d.getElementById('previewFrame');
    if (!frame) return;

    // Every builder fits the phone on window resize — reuse that rather than
    // duplicating the transform maths here. Also size the iframe directly so a
    // WebView that reports cqi=0 (or clientWidth=0 on the first paint) still
    // shows the gift instead of a black rectangle.
    var refit = function () {
      try { w.dispatchEvent(new Event('resize')); } catch (e) {}
      try { fitPhoneIframe(); } catch (e) {}
    };

    // Nudge the builder so it writes the restored fields back to the preview
    // session. This must happen BEFORE the frame is pointed at /gifts/preview:
    // the server only keeps a preview session for an hour, while this draft can
    // be days old, so loading first renders "Preview expired" instead of a gift.
    var resave = function () {
      var controls = d.getElementById('liveControls');
      var scope = controls || builder;
      if (!scope) return false;
      // Builders bind their save two different ways — some delegate on
      // #liveControls, others listen on each field. Firing on a real field
      // covers both: the field's own listener runs, and the event bubbles to
      // the container. Dispatching on the container alone reached only half.
      var field = scope.querySelector('input:not([type=file]), textarea, select');
      var fired = false;
      try {
        if (field) { field.dispatchEvent(new Event('input', { bubbles: true })); fired = true; }
        if (controls) { controls.dispatchEvent(new Event('input', { bubbles: true })); fired = true; }
      } catch (e) {}

      return fired;
    };

    var load = function () {
      try {
        frame.removeAttribute('loading');
        frame.loading = 'eager';
      } catch (e) {}
      // Prefer the builder's own POST+reload — a bare GET /gifts/preview
      // 403s when the draft is older than the preview session, which left
      // the Android WebView phone black (about:blank never swapped).
      if (typeof w.DilSeReloadPreview === 'function') {
        try { w.DilSeReloadPreview(); return; } catch (e) {}
      }
      var btn = d.getElementById('previewBtn');
      if (btn) {
        try { btn.click(); return; } catch (e) {}
      }
      frame.src = w.location.origin + '/gifts/preview?t=' + Date.now();
    };

    // Builders debounce their save by up to 650ms; wait past that before loading.
    var nudged = resave();
    var retried = false;

    frame.addEventListener('load', function onLoad() {
      refit();
      var stale = false;
      try {
        var body = frame.contentDocument && frame.contentDocument.body;
        stale = !!body && /preview expired/i.test(body.textContent || '');
      } catch (e) { stale = false; }

      // The session can still have been rebuilt a beat late — give it one retry
      // rather than leaving the buyer staring at an error inside the phone.
      if (stale && !retried) {
        retried = true;
        resave();
        w.setTimeout(load, 900);
        return;
      }
      frame.removeEventListener('load', onLoad);
    });

    w.setTimeout(load, nudged ? 900 : 0);
    refit();
    w.setTimeout(refit, 150);
    schedulePhoneFit();
    // If the POST+preview never attached, show the public demo so the
    // Android WebView phone is not a dead black rectangle.
    w.setTimeout(function () {
      var src = frame.src || '';
      if (src && src !== 'about:blank' && src.indexOf('/gifts/preview') !== -1) return;
      // The studio already shows the chosen look's sample — keep it. Replacing it
      // with a bare /gifts/demo/<slug> showed the occasion's FIRST look instead
      // (Little Sorry 3D picked, Cute Apology in the phone — 2026-11-28).
      if (src.indexOf('/gifts/demo/') !== -1) return;
      var slug = productKey();
      if (!slug) return;
      try {
        frame.removeAttribute('loading');
        frame.loading = 'eager';
      } catch (e) {}
      var chip = d.querySelector('.gift-variety.is-active[data-variety]');
      var look = chip ? chip.getAttribute('data-variety') : '';
      frame.src = w.location.origin + '/gifts/demo/' + encodeURIComponent(slug) + '?'
        + (look ? 'variety=' + encodeURIComponent(look) + '&' : '') + 't=' + Date.now();
    }, 2800);
  }

  function extraCollect() {
    var hook = w.DilSeGiftDraftExtra;
    if (hook && typeof hook.collect === 'function') {
      try { return hook.collect() || {}; } catch (e) { return {}; }
    }
    return {};
  }

  function extraRestore(extra) {
    var hook = w.DilSeGiftDraftExtra;
    if (hook && typeof hook.restore === 'function' && extra) {
      try { hook.restore(extra); } catch (e) {}
    }
  }

  function saveDraft() {
    var key = storageKey();
    if (!key || !builder) return;
    try {
      var payload = {
        savedAt: Date.now(),
        fields: collectFields(),
        step: collectStep(),
        extra: extraCollect()
      };
      localStorage.setItem(key, JSON.stringify(payload));
    } catch (e) {}
  }

  function clearDraft() {
    var key = storageKey();
    if (!key) return;
    try { localStorage.removeItem(key); } catch (e) {}
  }

  function showBanner(text) {
    if (d.getElementById('giftDraftBanner') || !builder) return;
    var bar = d.createElement('p');
    bar.id = 'giftDraftBanner';
    bar.className = 'gift-draft-banner';
    bar.setAttribute('role', 'status');
    bar.textContent = text;
    builder.insertBefore(bar, builder.firstChild);
  }

  function scheduleSave(e) {
    if (e && e.isTrusted) edited = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDraft, 400);
  }

  function applyCsrfToBody(body) {
    var token = currentCsrf();
    if (!token) return body;
    if (body instanceof FormData) {
      body.set('_csrf_token', token);
    }
    return body;
  }

  /**
   * Before paying: a gift that still carries the builder's sample names or only our
   * sample photos is asked about once. Paid gifts went out as "Aanya" / "Someone
   * Special" or with the demo pictures when the buyer's work was in another tab or
   * link (2026-12-05). Returns a message, or '' when the gift looks like theirs.
   */
  var sampleOk = false;
  function sampleWarning(body) {
    if (sampleOk || !(body instanceof FormData)) return '';
    var notes = [];
    var to = String(body.get('to') || '').trim();
    var from = String(body.get('from') || '').trim();
    if (to === 'Aanya' || from === 'Someone Special') {
      notes.push('Your gift still uses the sample names "Aanya" / "Someone Special".');
    }
    var photos = [];
    try { photos = JSON.parse(String(body.get('photos') || '[]')) || []; } catch (e) {}
    photos = photos.map(function (p) { return typeof p === 'string' ? p : (p && p.path) || ''; }).filter(Boolean);
    if (photos.length && photos.every(function (p) { return /(^|\/)gifts\/samples\//.test(p); })) {
      notes.push('It still shows our sample photos, not yours.');
    }
    return notes.join(' ');
  }

  function patchNetwork() {
    if (patched) return;
    patched = true;

    var _fetch = w.fetch;
    if (typeof _fetch === 'function') {
      w.fetch = function (input, init) {
        init = init || {};
        var url = typeof input === 'string' ? input : (input && input.url) || '';
        if (/\/create-order/.test(url)) {
          var warn = sampleWarning(init.body);
          if (warn) {
            if (w.confirm(warn + '\n\nPay and send it like this?')) {
              sampleOk = true;
            } else {
              return Promise.resolve(new Response(JSON.stringify({
                error: 'Add their name and your own photos above, then tap Pay again.'
              }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
            }
          }
        }
        if (/\/gifts\//.test(url) || /\/api\/meta\//.test(url)) {
          init.body = applyCsrfToBody(init.body);
          var token = currentCsrf();
          if (token) {
            if (init.headers instanceof Headers) {
              init.headers.set('X-CSRF-TOKEN', token);
            } else {
              init.headers = init.headers || {};
              init.headers['X-CSRF-TOKEN'] = token;
            }
          }
          if (!init.credentials) init.credentials = 'same-origin';
        }
        return _fetch.call(this, input, init).then(function (res) {
          if (/\/create-order/.test(url) && res.ok) {
            res.clone().json().then(function (data) {
              if (data && (data.free || data.success || data.redirect)) clearDraft();
            }).catch(function () {});
          }
          return res;
        });
      };
    }

    var XHR = w.XMLHttpRequest;
    if (XHR && XHR.prototype) {
      var _open = XHR.prototype.open;
      var _send = XHR.prototype.send;
      XHR.prototype.open = function (method, url) {
        this.__dscUrl = url || '';
        return _open.apply(this, arguments);
      };
      XHR.prototype.send = function (body) {
        if (/\/gifts\//.test(this.__dscUrl || '')) {
          body = applyCsrfToBody(body);
          try { this.setRequestHeader('X-CSRF-TOKEN', currentCsrf()); } catch (e) {}
        }
        return _send.call(this, body);
      };
    }
  }

  function ping() {
    _fetchPing().then(function (data) {
      if (data && data.csrf) setCsrf(data.csrf);
    }).catch(function () {});
  }

  function _fetchPing() {
    return fetch(pingUrl, {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
    }).then(function (r) { return r.json(); });
  }

  function restorePhotos(extra) {
    var photos = (extra && extra.photos) || [];
    var paths = photos.map(function (p) {
      return typeof p === 'string' ? p : (p && p.path) || '';
    }).filter(Boolean);
    if (!paths.length || !productKey()) return Promise.resolve();
    var fd = new FormData();
    fd.append('_csrf_token', currentCsrf());
    fd.append('gift_product', productKey());
    fd.append('photos', JSON.stringify(paths));
    if (extra.voice) fd.append('voice', extra.voice);
    return fetch(restoreUrl, {
      method: 'POST',
      body: fd,
      credentials: 'same-origin',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'X-CSRF-TOKEN': currentCsrf(),
        Accept: 'application/json'
      }
    }).then(function (r) { return r.json(); }).then(function (data) {
      if (data && data.csrf) setCsrf(data.csrf);
      if (data && data.photos && extra) extra.photos = data.photos;
      return data;
    }).catch(function () { return null; });
  }

  function bootDraft() {
    if (!builder || !productKey()) return;
    if (/\/gifts\/success/.test(location.pathname)) {
      clearDraft();
      return;
    }

    var draft = loadDraft();
    var changed = 0;
    if (draft) {
      changed += applyFields(draft.fields || {});
      applyStep(draft.step);
      extraRestore(draft.extra || {});
      restorePhotos(draft.extra || {}).then(function () {
        extraRestore(draft.extra || {});
      });
      if (changed || (draft.extra && draft.extra.photos && draft.extra.photos.length)) {
        showBanner('Draft restored on this phone — your words are still here. Pay when you are ready.');
      }
    }

    builder.addEventListener('input', scheduleSave);
    builder.addEventListener('change', scheduleSave);
    w.addEventListener('pagehide', saveDraft);
    w.addEventListener('beforeunload', saveDraft);
    schedulePhoneFit();
  }

  function bootKeepAlive() {
    if (!productKey() && !builder) return;
    ping();
    setInterval(ping, PING_MS);
    d.addEventListener('visibilitychange', function () {
      if (!d.hidden) ping();
    });
  }

  // ---- drafts saved to the customer's account --------------------------------
  var account = w.__GIFT_ACCOUNT__ || null;

  function queryParam(name) {
    var m = (location.search || '').match(new RegExp('[?&]' + name + '=([^&]*)'));
    return m ? decodeURIComponent(m[1]) : null;
  }

  function dropParams(names) {
    try {
      var u = new URL(location.href);
      names.forEach(function (n) { u.searchParams.delete(n); });
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }

  function recipientName() {
    var f = collectFields();
    var keys = Object.keys(f);
    for (var i = 0; i < keys.length; i++) {
      if (/(their|recipient|friend|partner|to)[_-]?name|^to$|name2|herName|hisName/i.test(keys[i]) && String(f[keys[i]] || '').trim()) {
        return String(f[keys[i]]).trim().slice(0, 40);
      }
    }
    return '';
  }

  function toast(text) {
    var t = d.getElementById('giftCloudToast');
    if (!t) {
      t = d.createElement('div');
      t.id = 'giftCloudToast';
      t.className = 'gift-cloud-toast';
      t.setAttribute('role', 'status');
      d.body.appendChild(t);
    }
    t.textContent = text;
    t.classList.add('is-on');
    clearTimeout(t.__hide);
    t.__hide = setTimeout(function () { t.classList.remove('is-on'); }, 3200);
  }

  function cloudSave(btn) {
    saveDraft();
    var key = storageKey();
    var raw = '';
    try { raw = key ? (localStorage.getItem(key) || '') : ''; } catch (e) {}
    if (!raw) {
      raw = JSON.stringify({ savedAt: Date.now(), fields: collectFields(), step: collectStep(), extra: extraCollect() });
    }
    var fd = new FormData();
    fd.append('_csrf_token', currentCsrf());
    fd.append('product', productKey());
    fd.append('path', w.__GIFT_PATH__ || location.pathname);
    fd.append('payload', raw);
    fd.append('for', recipientName());
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    var reset = function (label) {
      if (!btn) return;
      btn.disabled = false;
      btn.textContent = label || 'Save draft';
    };
    return fetch(account.saveUrl, { method: 'POST', body: fd, credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json().then(function (j) { j.__status = r.status; return j; }); })
      .then(function (j) {
        if (j.__status === 401 && j.login) {
          w.location.href = j.login;
          return;
        }
        if (!j.ok) {
          reset();
          toast(j.error || 'Could not save the draft. Try again.');
          return;
        }
        reset('Saved ✓');
        setTimeout(function () { reset(); }, 2200);
        toast('Draft saved to your account — resume it from My account on any device.');
      })
      .catch(function () {
        reset();
        toast('Could not save the draft. Check your connection.');
      });
  }

  function mountSaveBar() {
    if (!account || !builder || !productKey() || d.getElementById('giftCloudBar')) return;
    var bar = d.createElement('div');
    bar.id = 'giftCloudBar';
    bar.className = 'gift-cloud-bar';
    var p = d.createElement('p');
    p.textContent = account.signedIn
      ? 'Not finished? Save it and carry on later, on any device.'
      : 'Not finished? Save a draft to your account and carry on later.';
    var btn = d.createElement('button');
    btn.type = 'button';
    btn.className = 'gift-cloud-bar__btn';
    btn.textContent = 'Save draft';
    btn.addEventListener('click', function () { cloudSave(btn); });
    bar.appendChild(p);
    bar.appendChild(btn);
    if (account.signedIn && !inAppPreview()) {
      var a = d.createElement('a');
      a.href = account.account;
      a.className = 'gift-cloud-bar__link';
      a.textContent = 'My drafts';
      bar.appendChild(a);
    }
    builder.insertBefore(bar, builder.firstChild);
  }

  /**
   * The apps call this as the buyer leaves the builder. sendBeacon outlives the
   * WebView being torn down, which a fetch would not.
   */
  function saveToAccountQuietly() {
    if (!edited || !account || !account.signedIn || !builder || !productKey()) return false;
    saveDraft();
    var raw = '';
    try { raw = localStorage.getItem(storageKey()) || ''; } catch (e) {}
    if (!raw) return false;
    var fd = new FormData();
    fd.append('_csrf_token', currentCsrf());
    fd.append('product', productKey());
    fd.append('path', w.__GIFT_PATH__ || location.pathname);
    fd.append('payload', raw);
    fd.append('for', recipientName());
    edited = false;
    if (navigator.sendBeacon && navigator.sendBeacon(account.saveUrl, fd)) return true;
    fetch(account.saveUrl, { method: 'POST', body: fd, credentials: 'same-origin', keepalive: true }).catch(function () {});
    return true;
  }

  /** ?resume=ID — put the account's copy where the phone draft lives, then restore as usual. */
  function fetchResume() {
    var id = queryParam('resume');
    if (!id || !/^\d+$/.test(id) || !productKey() || !account || !account.dataUrl) return Promise.resolve(false);
    var root = String(account.dataUrl).replace(/\/?$/, '/');
    return fetch(root + id, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        dropParams(['resume']);
        if (!j || !j.ok || !j.payload) return false;
        var page = productKey();
        var saved = String(j.product || '');
        if (saved && page && saved !== page) return false;
        var payload = j.payload;
        payload.savedAt = Date.now();
        try { localStorage.setItem(storageKey(), JSON.stringify(payload)); } catch (e) { return false; }
        return true;
      })
      .catch(function () { return false; });
  }

  function reapplySavedDraft() {
    var draft = loadDraft();
    if (!draft) return;
    applyFields(draft.fields || {});
    extraRestore(draft.extra || {});
    var controls = d.getElementById('liveControls') || builder;
    var field = controls && controls.querySelector('input:not([type=file]), textarea, select');
    try { if (field) field.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
  }

  patchNetwork();
  fetchResume().then(function (resumed) {
    bootDraft();
    mountSaveBar();
    if (resumed) {
      var bar = d.getElementById('giftDraftBanner');
      if (bar) bar.textContent = 'Your saved draft is back — carry on where you left off.';
      // Builder scripts often write their defaults after this file. Put the saved words back.
      w.setTimeout(reapplySavedDraft, 400);
      w.setTimeout(reapplySavedDraft, 1200);
    }
    if (queryParam('cloudsave') === '1') {
      dropParams(['cloudsave']);
      if (account && account.signedIn) {
        // Give the photo re-attach a moment so the saved copy carries them.
        setTimeout(function () { cloudSave(d.querySelector('.gift-cloud-bar__btn')); }, 1200);
      }
    }
  });
  bootKeepAlive();

  w.DilSeGiftDraft = {
    save: saveDraft,
    saveToAccount: saveToAccountQuietly,
    clear: clearDraft,
    csrf: currentCsrf
  };
})(window, document);
