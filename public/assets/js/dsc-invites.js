/**
 * Festival invites — builder (live preview + checkout) and host dashboard.
 */
(function (w, d) {
  'use strict';

  function csrf() {
    var m = d.querySelector('meta[name="csrf-token"]');
    return (m && m.getAttribute('content')) || '';
  }
  function post(url, fd) {
    fd.append('_csrf_token', csrf());
    return fetch(url, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) {
      return r.json().catch(function () { return { error: 'Something went wrong. Please try again.' }; })
        .then(function (j) { j.__status = r.status; return j; });
    });
  }
  function showErr(el, msg) {
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
  }

  // Polaroid slots (views/partials/invite-photos.php). The first slots start
  // with our pictures ("stock:key"); any slot takes an upload, and × goes back
  // to our picture before it empties the slot.
  function photoPicker(box, uploadUrl, onChange, onCaption) {
    var slots = [].slice.call(box.querySelectorAll('[data-slot]'));
    var caps = [].slice.call(box.querySelectorAll('[data-cap]'));
    var errEl = box.querySelector('[data-photo-err]');
    function read(s, attr) {
      var path = s.getAttribute('data-' + attr + 'path');
      return path ? { path: path, url: s.getAttribute('data-' + attr + 'url') } : null;
    }
    var defaults = slots.map(function (s) { return read(s, 'default-'); });
    var shots = slots.map(function (s) { return read(s, ''); });
    function paint() {
      slots.forEach(function (s, i) {
        var p = shots[i], def = defaults[i];
        var ours = !!(p && def && p.path === def.path);
        var img = s.querySelector('img');
        img.hidden = !p;
        if (p) img.src = p.url;
        s.querySelector('.inv-photo__add').hidden = !!p;
        s.querySelector('.inv-photo__ours').hidden = !ours;
        var x = s.querySelector('.inv-photo__x');
        x.hidden = !p;
        var back = !!(def && p && !ours);
        x.title = back ? 'Put our photo back' : 'Remove photo';
        x.setAttribute('aria-label', x.title + ' ' + (i + 1));
        x.textContent = back ? '↺' : '×';
        s.querySelector('.inv-photo__up span').textContent = p && !ours ? 'Change' : 'Upload yours';
      });
    }
    function changed() { paint(); onChange(shots.slice()); }
    function upload(s, i, input) {
      var file = input.files && input.files[0];
      input.value = '';
      if (!file) return;
      showErr(errEl, '');
      s.classList.add('is-busy');
      var fd = new FormData();
      fd.append('photo', file);
      post(uploadUrl, fd).then(function (j) {
        s.classList.remove('is-busy');
        if (!j || !j.ok) { showErr(errEl, (j && j.error) || 'Upload failed. Try another photo.'); return; }
        shots[i] = { path: j.path, url: j.url };
        changed();
      });
    }
    slots.forEach(function (s, i) {
      [].forEach.call(s.querySelectorAll('input[type=file]'), function (input) {
        input.addEventListener('change', function () { upload(s, i, input); });
      });
      s.querySelector('.inv-photo__x').addEventListener('click', function () {
        var def = defaults[i];
        shots[i] = def && (!shots[i] || shots[i].path !== def.path) ? def : null;
        changed();
      });
    });
    var capTimer = null;
    caps.forEach(function (c) {
      c.addEventListener('input', function () {
        clearTimeout(capTimer);
        capTimer = setTimeout(function () { (onCaption || onChange)(shots.slice()); }, 350);
      });
    });
    paint();
    return {
      get: function () { return shots.slice(); },
      set: function (list) {
        shots = slots.map(function (_, i) { return list[i] || null; });
        paint();
      },
      // how many slots the current design uses; the rest are hidden and sent empty
      limit: function (n) {
        slots.forEach(function (s, i) { s.hidden = i >= n; });
      },
      captions: function () { return caps.map(function (c) { return c.value.trim(); }); },
      // what the guest sees: the typed caption, else the one underneath (never the "Caption" prompt)
      shown: function () {
        return caps.map(function (c) { return c.value.trim() || c.getAttribute('data-hint') || ''; });
      },
      setCaptions: function (list, hints) {
        caps.forEach(function (c, i) {
          c.value = (list && list[i]) || '';
          if (hints) { c.setAttribute('placeholder', hints[i] || 'Caption'); c.setAttribute('data-hint', hints[i] || ''); }
        });
      },
      hints: function (hints) {
        caps.forEach(function (c, i) {
          c.setAttribute('placeholder', (hints && hints[i]) || 'Caption');
          c.setAttribute('data-hint', (hints && hints[i]) || '');
        });
      }
    };
  }

  function fitPreview(frame) {
    var screen = frame && frame.parentNode;
    if (!screen || !screen.classList.contains('inv-phone__screen')) return;
    var fit = function () {
      var wpx = screen.clientWidth;
      if (wpx > 0) screen.style.setProperty('--pv-s', String(wpx / 390));
    };
    fit();
    if (w.ResizeObserver) new ResizeObserver(fit).observe(screen);
    else w.addEventListener('resize', fit);
  }

  // ---- builder ----------------------------------------------------------------
  function builder(root) {
    var form = d.getElementById('invForm');
    var frame = d.getElementById('invPreview');
    fitPreview(frame);
    var guestInput = form.querySelector('[data-guest]');
    var err = d.getElementById('invErr');
    var payBtn = d.getElementById('invPay');
    var payLabel = d.getElementById('invPayLabel');
    var prices = w.__INVITE_PRICES__ || {};
    var draftKey = 'dsc-invite-' + root.getAttribute('data-festival');
    var photos = [null, null, null];
    var coupon = { code: '', total: '' };

    function design() {
      var on = form.querySelector('input[name="design"]:checked') || form.querySelector('input[name="design"][type="hidden"]');
      return on ? on.value : '';
    }
    function designPhotos() {
      var on = form.querySelector('input[name="design"]:checked') || form.querySelector('input[name="design"][type="hidden"]');
      return on ? Number(on.getAttribute('data-photos') || 0) : 0;
    }

    function details() {
      var out = {};
      [].forEach.call(form.querySelectorAll('[data-detail]'), function (el) {
        out[el.getAttribute('data-detail')] = el.value.trim();
      });
      return out;
    }
    function plan() {
      var on = form.querySelector('input[name="plan"]:checked');
      return on ? on.value : 'single';
    }
    function previewDetails() {
      var real = details(), out = {};
      [].forEach.call(form.querySelectorAll('[data-detail]'), function (el) {
        var k = el.getAttribute('data-detail');
        out[k] = real[k] || (el.type === 'date' || el.type === 'time' || el.type === 'url' ? (el.getAttribute('data-sample') || '') : el.placeholder.replace(/…$/, ''));
      });
      return out;
    }
    w.localConfig = function () {
      return { design:design(),to:guestInput.value.trim()||guestInput.getAttribute('data-sample-guest')||'Guest',
        details:previewDetails(),photos:photos.slice(0,designPhotos()).map(function(p){return p?p.url:null}),
        captions:picker?picker.shown().slice(0,designPhotos()):[] }
    }
    form.addEventListener('submit',function(e){
      if(w.shareSavedGift){e.preventDefault();e.stopImmediatePropagation();payBtn.click()}
    },true)
    function push() {
      if (!frame || !frame.contentWindow) return;
      frame.contentWindow.postMessage({
        type: 'invite:update',
        details: previewDetails(),
        guest: (plan() === 'single' && guestInput.value.trim()) || guestInput.getAttribute('data-sample-guest') || 'Riya',
        photos: photos.slice(0, designPhotos()).map(function (p) { return p ? p.url : null; }),
        captions: picker ? picker.shown().slice(0, designPhotos()) : []
      }, w.location.origin);
    }
    var alertsOpt = d.getElementById('alertsOpt');
    function alertsWanted() { return !!(alertsOpt && alertsOpt.checked); }
    function money(n) {
      if (prices.currency !== 'INR') return '$' + Number(n).toFixed(2);
      return '₹' + (Math.abs(n - Math.round(n)) < 0.001 ? String(Math.round(n)) : Number(n).toFixed(2));
    }
    function paintPlan() {
      var p = plan();
      d.getElementById('guestRow').hidden = p !== 'single';
      d.getElementById('loginNote').hidden = p !== 'unlimited';
      var addon = prices.alerts && prices.alerts[p] ? Number(prices.alerts[p]) : 0;
      var ap = d.getElementById('alertsPrice');
      if (ap && addon) ap.textContent = '+' + money(addon);
      if (alertsOpt) alertsOpt.closest('.inv-addon').classList.toggle('is-on', alertsOpt.checked);
      var hint = d.getElementById('phoneHint');
      if (hint && alertsOpt) hint.textContent = alertsOpt.checked ? (prices.currency === 'INR' ? 'alerts come here' : 'alerts come here · add your country code') : (prices.currency === 'INR' ? 'needed for UPI' : 'optional');
      var base = alertsWanted() && addon && prices.amount ? money(Number(prices.amount[p]) + addon) : (prices[p] || '');
      var price = coupon.code && coupon.total ? coupon.total : base;
      payLabel.textContent = coupon.free
        ? (p === 'unlimited' ? 'Start inviting — free with coupon' : 'Get the link — free with coupon')
        : 'Pay ' + price + (p === 'unlimited' ? ' & start inviting' : ' & get the link');
      [].forEach.call(form.querySelectorAll('.inv-opt'), function (o) {
        var r = o.querySelector('input');
        o.classList.toggle('is-on', !!(r && r.checked));
      });
    }
    function saveDraft() {
      try {
        w.localStorage.setItem(draftKey, JSON.stringify({
          details: details(), guest: guestInput.value, plan: plan(), design: design(), photos: photos,
          captions: picker ? picker.captions() : [],
          name: form.buyer_name.value, email: form.buyer_email.value, phone: form.buyer_phone.value
        }));
      } catch (e) {}
    }

    // ---- looks & photos ----
    var photoBox = d.getElementById('photoBox');
    var shownDesign = design();
    function paintDesign() {
      var n = designPhotos();
      if (photoBox) photoBox.hidden = n < 1;
      if (picker) {
        picker.limit(n);
        var on = form.querySelector('input[name="design"]:checked') || form.querySelector('input[name="design"][type="hidden"]');
        try { picker.hints(JSON.parse((on && on.getAttribute('data-captions')) || '[]')); } catch (e) {}
      }
      var now = design();
      if (frame && now !== shownDesign) {
        shownDesign = now;
        frame.src = root.getAttribute('data-preview-url') + '?design=' + encodeURIComponent(now);
      }
    }
    var picker = photoBox ? photoPicker(photoBox, root.getAttribute('data-upload-url'), function (list) {
      photos = list; push(); saveDraft();
    }) : null;
    if (picker) photos = picker.get();

    // ---- coupon ----
    var couponRow = d.getElementById('couponRow');
    var couponMsg = d.getElementById('couponMsg');
    var couponInput = d.getElementById('couponCode');
    function clearCoupon() {
      coupon = { code: '', total: '' };
      if (couponMsg) couponMsg.hidden = true;
    }
    function applyCoupon(silent) {
      var code = couponInput ? couponInput.value.trim() : '';
      if (!code) { clearCoupon(); paintPlan(); return; }
      var fd = new FormData();
      fd.append('plan', plan());
      fd.append('coupon', code);
      if (alertsWanted()) fd.append('alerts', '1');
      post(root.getAttribute('data-coupon-url'), fd).then(function (j) {
        if (!j || !j.ok) {
          clearCoupon();
          if (!silent && couponMsg) { couponMsg.textContent = (j && j.error) || 'That coupon is not valid.'; couponMsg.hidden = false; couponMsg.classList.add('is-bad'); }
          paintPlan();
          return;
        }
        coupon = { code: j.code, total: j.total, free: !!j.free };
        couponMsg.textContent = 'Coupon ' + j.code + ' applied — you save ' + j.discount + '. You pay ' + j.total + '.';
        couponMsg.classList.remove('is-bad');
        couponMsg.hidden = false;
        paintPlan();
      });
    }
    if (couponRow) {
      d.getElementById('couponToggle').addEventListener('click', function () {
        couponRow.hidden = false;
        this.hidden = true;
        couponInput.focus();
      });
      d.getElementById('couponApply').addEventListener('click', function () { applyCoupon(false); });
      couponInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); applyCoupon(false); }
      });
    }
    function loadDraft() {
      var raw;
      try { raw = JSON.parse(w.localStorage.getItem(draftKey) || 'null'); } catch (e) { raw = null; }
      if (w.localEdit) raw={details:w.localEdit.details,guest:w.localEdit.to,photos:(w.localEdit.photos||[]).map(function(p){return p?{path:p,url:p}:null})};
      if (!raw) return;
      [].forEach.call(form.querySelectorAll('[data-detail]'), function (el) {
        var v = raw.details && raw.details[el.getAttribute('data-detail')];
        if (v) el.value = v;
      });
      if (raw.guest) guestInput.value = raw.guest;
      if (raw.name && !form.buyer_name.value) form.buyer_name.value = raw.name;
      if (raw.email && !form.buyer_email.value) form.buyer_email.value = raw.email;
      if (raw.phone && !form.buyer_phone.value) form.buyer_phone.value = raw.phone;
      if (!/[?&]plan=/.test(w.location.search) && raw.plan) {
        var r = form.querySelector('input[name="plan"][value="' + raw.plan + '"]');
        if (r && !r.disabled) r.checked = true;
      }
      if (!/[?&]design=/.test(w.location.search) && raw.design) {
        var dz = form.querySelector('input[name="design"][value="' + raw.design + '"]');
        if (dz) dz.checked = true;
      }
      if (picker && Array.isArray(raw.photos) && raw.photos.some(function (p) { return p && p.path; })) {
        photos = raw.photos.map(function (p) {
          return p && p.path && p.url ? { path: p.path, url: p.url } : null;
        });
        picker.set(photos);
      }
      if (picker && Array.isArray(raw.captions)) picker.setCaptions(raw.captions);
    }

    loadDraft();
    paintPlan();
    paintDesign();
    form.addEventListener('input', function (ev) {
      if (ev.target === couponInput) return;
      push(); saveDraft();
    });
    form.addEventListener('change', function (ev) {
      if (ev.target && (ev.target.name === 'plan' || ev.target === alertsOpt) && coupon.code) applyCoupon(true);
      if (ev.target && ev.target.name === 'design') paintDesign();
      paintPlan(); push(); saveDraft();
    });
    if (frame) frame.addEventListener('load', push);

    function busy(on) {
      payBtn.disabled = on;
      payBtn.classList.toggle('is-busy', on);
    }

    function done(url) {
      try { w.localStorage.removeItem(draftKey); } catch (e) {}
      w.location.href = url;
    }

    function verify(resp) {
      var fd = new FormData();
      fd.append('razorpay_order_id', resp.razorpay_order_id || '');
      fd.append('razorpay_payment_id', resp.razorpay_payment_id || '');
      fd.append('razorpay_signature', resp.razorpay_signature || '');
      busy(true);
      post(root.getAttribute('data-verify-url'), fd).then(function (j) {
        if (j && j.redirect) return done(j.redirect);
        busy(false);
        showErr(err, (j && j.error) || 'We could not confirm the payment. If money was taken, check your email in a minute.');
      });
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      showErr(err, '');
      var p = plan();
      var miss = [].filter.call(form.querySelectorAll('[data-detail][required]'), function (el) { return !el.value.trim(); })[0];
      if (miss) {
        showErr(err, 'Please fill in "' + miss.closest('label').querySelector('span').firstChild.textContent.trim() + '".');
        var accMiss = miss.closest('.inv-acc');
        if (accMiss) accMiss.open = true;
        miss.focus();
        return;
      }
      saveDraft();
      var fd = new FormData(form);
      fd.set('plan', p);
      if (alertsWanted() && !form.buyer_phone.value.trim()) {
        showErr(err, 'Add your WhatsApp number — that’s where the alerts go.');
        form.buyer_phone.focus();
        return;
      }
      fd.delete('coupon');
      if (coupon.code) fd.append('coupon', coupon.code);
      fd.append('photos', JSON.stringify(photos.slice(0, designPhotos()).map(function (x) { return x ? x.path : ''; })));
      if (picker) fd.append('captions', JSON.stringify(picker.captions().slice(0, designPhotos())));
      if (p === 'single') fd.append('guest_name', guestInput.value.trim());
      busy(true);
      post(root.getAttribute('data-order-url'), fd).then(function (j) {
        if (j.__status === 401 && j.login) {
          w.location.href = j.login;
          return;
        }
        if (j && j.free && j.redirect) return done(j.redirect);
        if (!j || !j.order_id) {
          busy(false);
          showErr(err, (j && j.error) || 'Could not start payment. Please try again.');
          return;
        }
        var options = {
          key: j.key,
          order_id: j.order_id,
          amount: j.amount,
          price: j.price,
          currency: j.currency,
          name: 'DilSeCraft',
          description: j.description,
          prefill: { name: j.customer_name, email: j.customer_email, contact: j.customer_phone || '' },
          theme: { color: '#302A2C' },
          handler: verify,
          modal: { ondismiss: function () { busy(false); } },
          dscKicker: 'Your invite',
          dscNotes: ['Your invite page opens the moment you pay', 'You can change the event details any time'],
          dscUpiPaid: function (res) { done((res && res.redirect) || '/account'); }
        };
        if (String(j.currency).toUpperCase() === 'INR' && w.dilseAppPay) {
          busy(false);
          w.dilseAppPay.open(options);
          return;
        }
        var Std = w.__RazorpayStd || w.Razorpay;
        if (typeof Std !== 'function') {
          busy(false);
          showErr(err, 'Payment could not load. Refresh the page and try again.');
          return;
        }
        Object.keys(options).forEach(function (k) { if (k.indexOf('dsc') === 0) delete options[k]; });
        var rzpI = new Std(w.dilseRazorpayOptions ? w.dilseRazorpayOptions(options) : options);
        // International buyers: PayPal or card (2026-12-09).
        if (w.dilsePayPal && w.dilsePayPal.should(options)) { w.dilsePayPal.open(options, function () { rzpI.open(); }); return; }
        rzpI.open();
      });
    });
  }

  // ---- host dashboard ---------------------------------------------------------
  function manage(root) {
    var base = root.getAttribute('data-base');
    var unlimited = root.getAttribute('data-unlimited') === '1';
    var title = root.getAttribute('data-title') || 'our party';
    var emoji = root.getAttribute('data-emoji') || '✨';
    var list = d.getElementById('guestList');
    var empty = d.getElementById('guestEmpty');
    var none = d.getElementById('guestNone');
    var bar = d.getElementById('guestBar');
    var gErr = d.getElementById('guestErr');
    var guests = (w.__INVITE_GUESTS__ || []).slice();
    var filter = 'all';
    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var SVG = {
      wa: '<path d="M3 21l1.7-4.6A8.5 8.5 0 1 1 8 19.6Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2Z"/>',
      copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
      eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
      del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
      pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>'
    };
    var ev = w.__INVITE_EVENT__ || { details: {}, photos: [], captions: [] };
    function icon(k) { return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SVG[k] + '</svg>'; }

    // "2026-10-02 19:40:00" (server time) → "2 Oct, 7:40 pm"
    function when(v) {
      var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
      if (!m) return '';
      var h = Number(m[4]);
      return Number(m[3]) + ' ' + MON[Number(m[2]) - 1] + ', ' + (h % 12 || 12) + ':' + m[5] + ' ' + (h < 12 ? 'am' : 'pm');
    }
    function state(g) {
      if (g.rsvp) return g.rsvp;
      return g.opens > 0 ? 'opened' : 'new';
    }
    function chip(g) {
      var st = state(g);
      if (st === 'yes') return 'Coming' + (g.count > 1 ? ' · ' + g.count : '');
      if (st === 'maybe') return 'Maybe' + (g.count > 1 ? ' · ' + g.count : '');
      if (st === 'no') return 'Can’t come';
      if (st === 'opened') return 'Opened';
      return 'Not opened';
    }
    function detail(g) {
      var bits = [];
      if (g.opens > 0) {
        bits.push('Opened ' + (g.opens === 1 ? 'once' : g.opens + ' times') + (g.openedAt ? ' · first ' + when(g.openedAt) : ''));
      } else {
        bits.push('Not opened yet — send it on WhatsApp');
      }
      if (g.rsvp && g.rsvpAt) bits.push('replied ' + when(g.rsvpAt));
      return bits.join(' · ');
    }
    // what a guest wrote with their RSVP (the wedding form asks for more than yes/no)
    function noteLine(g) {
      var n = g.note || {};
      var bits = [];
      if (n.name && n.name !== g.name) bits.push('as ' + n.name);
      if (n.dietary) bits.push('🍽 ' + n.dietary);
      return { meta: bits.join(' · '), message: n.message || '' };
    }
    function waText(g) {
      return (g.name ? 'Hi ' + g.name + '! ' : 'Hi! ') + emoji + ' You’re invited to ' + title + '. Open your invite: ' + g.url;
    }
    function copyText(text, btn, label) {
      var ok = function () {
        btn.classList.add('is-done');
        if (label) { var old = label.textContent; label.textContent = 'Copied'; setTimeout(function () { label.textContent = old; btn.classList.remove('is-done'); }, 1600); }
        else setTimeout(function () { btn.classList.remove('is-done'); }, 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, function () { w.prompt('Copy this', text); });
      else w.prompt('Copy this', text);
    }
    function customised(g) {
      var c = g.custom || {};
      return Object.keys(c.details || {}).length > 0 || (c.photos || []).length > 0 ||
        (c.captions || []).some(function (x) { return !!x; });
    }
    function matches(g) {
      if (filter === 'all') return true;
      if (filter === 'unopened') return !g.rsvp && !(g.opens > 0);
      return g.rsvp === filter;
    }
    function row(g) {
      var st = state(g);
      var li = d.createElement('li');
      li.className = 'mg-guest is-' + st;
      var av = d.createElement('span');
      av.className = 'mg-guest__av';
      av.textContent = (g.name || 'G').trim().charAt(0).toUpperCase();
      var who = d.createElement('div');
      who.className = 'mg-guest__who';
      var top = d.createElement('div');
      top.className = 'mg-guest__top';
      var b = d.createElement('b'); b.textContent = g.name || 'Guest';
      var c = d.createElement('span'); c.className = 'mg-chip is-' + st; c.textContent = chip(g);
      top.appendChild(b); top.appendChild(c);
      if (customised(g)) {
        var own = d.createElement('span'); own.className = 'mg-chip is-own'; own.textContent = 'Customised';
        top.appendChild(own);
      }
      var s = d.createElement('span'); s.className = 'mg-guest__meta'; s.textContent = detail(g);
      who.appendChild(top); who.appendChild(s);
      var nl = noteLine(g);
      if (nl.meta) { var nm = d.createElement('span'); nm.className = 'mg-guest__meta mg-guest__diet'; nm.textContent = nl.meta; who.appendChild(nm); }
      if (nl.message) { var q = d.createElement('q'); q.className = 'mg-guest__msg'; q.textContent = nl.message; who.appendChild(q); }

      var acts = d.createElement('div');
      acts.className = 'mg-guest__acts';
      var wa = d.createElement('a');
      wa.className = 'mg-act mg-act--wa';
      wa.href = 'https://wa.me/?text=' + encodeURIComponent(waText(g));
      wa.target = '_blank'; wa.rel = 'noopener';
      wa.innerHTML = icon('wa') + '<span>Send</span>';
      var copy = d.createElement('button');
      copy.type = 'button'; copy.className = 'mg-act'; copy.title = 'Copy link';
      copy.innerHTML = icon('copy') + '<span>Copy</span>';
      copy.addEventListener('click', function () { copyText(g.url, copy, copy.querySelector('span')); });
      var view = d.createElement('a');
      view.className = 'mg-act mg-act--icon'; view.title = 'Open as ' + (g.name || 'guest');
      view.href = g.url + '?host=1'; view.target = '_blank'; view.rel = 'noopener';
      view.innerHTML = icon('eye');
      var edit = d.createElement('button');
      edit.type = 'button'; edit.className = 'mg-act mg-act--edit';
      edit.title = 'Change words and photos for ' + (g.name || 'this guest');
      edit.innerHTML = icon('pen') + '<span>Customise</span>';
      edit.addEventListener('click', function () { openEditor(g); });
      acts.appendChild(wa); acts.appendChild(edit); acts.appendChild(copy); acts.appendChild(view);
      if (unlimited) {
        var del = d.createElement('button');
        del.type = 'button'; del.className = 'mg-act mg-act--icon mg-act--del';
        del.title = 'Remove'; del.setAttribute('aria-label', 'Remove ' + (g.name || 'guest'));
        del.innerHTML = icon('del');
        del.addEventListener('click', function () {
          if (!w.confirm('Remove ' + (g.name || 'this guest') + '? Their link will stop working.')) return;
          post(base + '/guests/' + g.id + '/delete', new FormData()).then(function (j) {
            if (j && j.ok) { guests = guests.filter(function (x) { return x.id !== g.id; }); paint(); }
            else showErr(gErr, (j && j.error) || 'Could not remove.');
          });
        });
        acts.appendChild(del);
      }
      li.appendChild(av); li.appendChild(who); li.appendChild(acts);
      return li;
    }
    function paint() {
      list.innerHTML = '';
      var shown = guests.filter(matches);
      shown.forEach(function (g) { list.appendChild(row(g)); });
      empty.hidden = guests.length > 0;
      if (bar) bar.hidden = guests.length < 2;
      if (none) none.hidden = !(guests.length > 0 && shown.length === 0);
      var tabCount = root.querySelector('[data-mg-tab="guests"] span');
      if (tabCount) tabCount.textContent = String(guests.length);
    }
    paint();

    if (bar) {
      [].forEach.call(bar.querySelectorAll('[data-filter]'), function (btn) {
        btn.addEventListener('click', function () {
          filter = btn.getAttribute('data-filter');
          [].forEach.call(bar.querySelectorAll('[data-filter]'), function (x) { x.classList.toggle('is-on', x === btn); });
          paint();
        });
      });
    }
    var copyAll = d.getElementById('copyAll');
    if (copyAll) {
      copyAll.addEventListener('click', function () {
        copyText(guests.map(function (g) { return (g.name || 'Guest') + ': ' + g.url; }).join('\n'), copyAll, null);
      });
    }

    // ---- tabs ----
    var tabs = [].slice.call(root.querySelectorAll('[data-mg-tab]'));
    function showTab(key) {
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-mg-tab') === key ? 'true' : 'false'); });
      [].forEach.call(root.querySelectorAll('[data-mg-panel]'), function (p) {
        p.classList.toggle('is-on', p.getAttribute('data-mg-panel') === key);
      });
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () { showTab(t.getAttribute('data-mg-tab')); });
    });

    // ---- live preview: the guest page fed with this invite's details and photos ----
    var frame = d.getElementById('invPreview');
    var shots = [];
    function previewDetails() {
      var out = {};
      [].forEach.call(root.querySelectorAll('#detailsForm [data-detail]'), function (el) {
        out[el.getAttribute('data-detail')] = el.value.trim();
      });
      return out;
    }
    function eventCaptions() { return mPicker ? mPicker.shown() : (ev.captions || []); }
    function pushPreview() {
      if (!frame || !frame.contentWindow) return;
      frame.contentWindow.postMessage({
        type: 'invite:update', details: previewDetails(), guest: root.getAttribute('data-sample-guest') || 'Riya',
        photos: shots.map(function (p) { return p ? p.url : null; }),
        captions: eventCaptions()
      }, w.location.origin);
    }
    if (frame) {
      fitPreview(frame);
      frame.addEventListener('load', pushPreview);
      var pTimer = null;
      root.addEventListener('input', function (ev) {
        if (!ev.target.closest || !ev.target.closest('#detailsForm')) return;
        clearTimeout(pTimer);
        pTimer = setTimeout(pushPreview, 400);
      });
    }

    var gForm = d.getElementById('guestForm');
    if (gForm) {
      gForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        showErr(gErr, '');
        var input = d.getElementById('guestNames');
        var fd = new FormData();
        fd.append('names', input.value);
        var btn = gForm.querySelector('button');
        btn.disabled = true;
        post(base + '/guests', fd).then(function (j) {
          btn.disabled = false;
          if (!j || !j.ok) { showErr(gErr, (j && j.error) || 'Could not add guests.'); return; }
          guests = j.guests.concat(guests);
          input.value = '';
          filter = 'all';
          paint();
          if (!unlimited) gForm.hidden = true;
        });
      });
    }

    // ---- paid extras on this page: the Unlimited upgrade and WhatsApp alerts ----
    function payExtra(url, fd, btn, errEl, copy) {
      var done = function (to) { w.location.href = to || w.location.pathname; };
      showErr(errEl, '');
      btn.disabled = true;
      post(url, fd).then(function (j) {
        if (j.__status === 401 && j.login) { w.location.href = j.login; return; }
        if (!j || !j.order_id) { btn.disabled = false; showErr(errEl, (j && j.error) || 'Could not start payment.'); return; }
        var verifyIt = function (resp) {
          var vf = new FormData();
          vf.append('razorpay_order_id', resp.razorpay_order_id || '');
          vf.append('razorpay_payment_id', resp.razorpay_payment_id || '');
          vf.append('razorpay_signature', resp.razorpay_signature || '');
          post(copy.verify, vf).then(function (v) {
            if (v && v.redirect) return done(v.redirect);
            btn.disabled = false;
            showErr(errEl, (v && v.error) || 'We could not confirm the payment. If money was taken, refresh in a minute.');
          });
        };
        var options = {
          key: j.key, order_id: j.order_id, amount: j.amount, price: j.price, currency: j.currency,
          name: 'DilSeCraft', description: j.description,
          prefill: { name: j.customer_name, email: j.customer_email, contact: j.customer_phone || '' },
          theme: { color: '#302A2C' },
          handler: verifyIt,
          modal: { ondismiss: function () { btn.disabled = false; } },
          dscKicker: copy.kicker,
          dscNotes: copy.notes,
          dscUpiPaid: function (res) { done(res && res.redirect); }
        };
        if (String(j.currency).toUpperCase() === 'INR' && w.dilseAppPay) {
          btn.disabled = false;
          w.dilseAppPay.open(options);
          return;
        }
        var Std = w.__RazorpayStd || w.Razorpay;
        if (typeof Std !== 'function') { btn.disabled = false; showErr(errEl, 'Payment could not load. Refresh and try again.'); return; }
        Object.keys(options).forEach(function (k) { if (k.indexOf('dsc') === 0) delete options[k]; });
        var rzpI = new Std(w.dilseRazorpayOptions ? w.dilseRazorpayOptions(options) : options);
        // International buyers: PayPal or card (2026-12-09).
        if (w.dilsePayPal && w.dilsePayPal.should(options)) { w.dilsePayPal.open(options, function () { rzpI.open(); }); return; }
        rzpI.open();
      });
    }

    var up = d.getElementById('upgradeBox');
    if (up) {
      var upBtn = d.getElementById('upgradeBtn');
      var upStart = function () {
        payExtra(up.getAttribute('data-url'), new FormData(), upBtn, d.getElementById('upgradeErr'), {
          verify: up.getAttribute('data-verify'),
          kicker: 'Upgrade your invite',
          notes: ['Your current link keeps working', 'Add every guest with their own name']
        });
      };
      upBtn.addEventListener('click', upStart);
      if (/[?&]upgrade=1/.test(w.location.search)) setTimeout(upStart, 400);
    }

    var al = d.getElementById('alertsBox');
    if (al) {
      var alBtn = d.getElementById('alertsBtn');
      alBtn.addEventListener('click', function () {
        var phone = d.getElementById('alertsPhone');
        if (!phone.value.trim()) { showErr(d.getElementById('alertsErr'), 'Type your WhatsApp number — the alerts go there.'); phone.focus(); return; }
        var fd = new FormData();
        fd.append('phone', phone.value.trim());
        payExtra(al.getAttribute('data-url'), fd, alBtn, d.getElementById('alertsErr'), {
          verify: al.getAttribute('data-verify'),
          kicker: 'WhatsApp alerts',
          notes: ['A message when each guest opens', 'And when they reply']
        });
      });
    }

    // ---- photos (designs with polaroids) ----
    var mp = d.getElementById('managePhotos');
    var mPicker = null;
    if (mp) {
      var saved = d.getElementById('photoSaved');
      var savedTimer = null;
      mPicker = photoPicker(mp, mp.getAttribute('data-upload'), function (list) {
        shots = list;
        ev.photos = list;
        ev.captions = mPicker.shown();
        pushPreview();
        var fd = new FormData();
        fd.append('photos', JSON.stringify(list.map(function (x) { return x ? x.path : ''; })));
        fd.append('captions', JSON.stringify(mPicker.captions()));
        post(mp.getAttribute('data-save'), fd).then(function (j) {
          if (!j || !j.ok) { showErr(mp.querySelector('[data-photo-err]'), (j && j.error) || 'Could not save the photos.'); return; }
          if (saved) {
            saved.hidden = false;
            clearTimeout(savedTimer);
            savedTimer = setTimeout(function () { saved.hidden = true; }, 2200);
          }
        });
      });
      shots = mPicker.get();
    }

    // ---- one guest's own words, photos and captions ----
    var dlg = d.getElementById('guestEditor');
    var czFrame = d.getElementById('czPreview');
    var czBox = d.getElementById('czPhotos');
    var czErr = d.getElementById('czErr');
    var czGuest = null;
    var czOwn = false;
    var czTimer = null;
    var czPicker = czBox ? photoPicker(czBox, czBox.getAttribute('data-upload'), function () {
      czOwn = true; paintOwn(); czPush();
    }, function () { czPush(); }) : null;
    function czFields() { return dlg ? [].slice.call(dlg.querySelectorAll('[data-cz-detail]')) : []; }
    function paintOwn() {
      var same = d.getElementById('czSame'), reset = d.getElementById('czReset');
      if (same) same.hidden = czOwn;
      if (reset) reset.hidden = !czOwn;
    }
    function czDetails() {
      var out = previewDetails();
      czFields().forEach(function (el) {
        var v = el.value.trim();
        if (v) out[el.getAttribute('data-cz-detail')] = v;
      });
      return out;
    }
    function czPush() {
      clearTimeout(czTimer);
      czTimer = setTimeout(function () {
        if (!czFrame || !czFrame.contentWindow || !czFrame.getAttribute('src')) return;
        czFrame.contentWindow.postMessage({
          type: 'invite:update', details: czDetails(),
          guest: d.getElementById('czName').value.trim() || 'Guest',
          photos: czPicker ? czPicker.get().map(function (p) { return p ? p.url : null; }) : [],
          captions: czPicker ? czPicker.shown() : []
        }, w.location.origin);
      }, 300);
    }
    function eventShots() {
      return (shots.length ? shots : ev.photos || []).map(function (p) { return p && p.path ? { path: p.path, url: p.url } : null; });
    }
    function fillEditor(g, blank) {
      var c = blank ? {} : (g.custom || {});
      var det = c.details || {};
      var evNow = previewDetails();
      d.getElementById('czName').value = g.name || '';
      czFields().forEach(function (el) {
        var k = el.getAttribute('data-cz-detail');
        el.value = det[k] || '';
        if (evNow[k] !== undefined) el.placeholder = evNow[k];
      });
      czOwn = (c.photos || []).length > 0;
      try { dlg.dispatchEvent(new CustomEvent('invite:cz-fill', { detail: { details: evNow } })); } catch (e) {}
      if (czPicker) {
        czPicker.set(czOwn ? c.photos : eventShots());
        czPicker.setCaptions(c.captions || [], eventCaptions());
      }
      paintOwn();
      showErr(czErr, '');
    }
    function openEditor(g) {
      if (!dlg) return;
      czGuest = g;
      d.getElementById('czTitle').textContent = 'Customise for ' + (g.name || 'this guest');
      d.getElementById('czFine').textContent = 'What ' + (g.name || 'they') + ' will see';
      fillEditor(g, false);
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      if (czFrame && !czFrame.getAttribute('src')) {
        fitPreview(czFrame);
        czFrame.addEventListener('load', czPush);
        czFrame.setAttribute('src', czFrame.getAttribute('data-src'));
      } else {
        czPush();
      }
    }
    function closeEditor() {
      if (!dlg) return;
      if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
    }
    if (dlg) {
      [].forEach.call(dlg.querySelectorAll('[data-cz-close]'), function (b) { b.addEventListener('click', closeEditor); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) closeEditor(); });
      dlg.addEventListener('input', function (e) {
        if (e.target && e.target.closest && e.target.closest('[data-cz-detail], #czName')) czPush();
      });
      var czReset = d.getElementById('czReset');
      if (czReset) czReset.addEventListener('click', function () {
        czOwn = false;
        if (czPicker) czPicker.set(eventShots());
        paintOwn(); czPush();
      });
      d.getElementById('czClear').addEventListener('click', function () {
        if (!czGuest) return;
        fillEditor(czGuest, true);
        czPush();
      });
      d.getElementById('czForm').addEventListener('submit', function (e) {
        e.preventDefault();
        if (!czGuest) return;
        var name = d.getElementById('czName').value.trim();
        if (!name) { showErr(czErr, 'Type the guest’s name.'); return; }
        var fd = new FormData();
        fd.append('name', name);
        czFields().forEach(function (el) { fd.append('details[' + el.getAttribute('data-cz-detail') + ']', el.value.trim()); });
        fd.append('own_photos', czOwn ? '1' : '0');
        if (czPicker) {
          fd.append('photos', JSON.stringify(czOwn ? czPicker.get().map(function (x) { return x ? x.path : ''; }) : []));
          fd.append('captions', JSON.stringify(czPicker.captions()));
        }
        var btn = d.getElementById('czSave');
        btn.disabled = true;
        post(base + '/guests/' + czGuest.id + '/custom', fd).then(function (j) {
          btn.disabled = false;
          if (!j || !j.ok) { showErr(czErr, (j && j.error) || 'Could not save.'); return; }
          var id = czGuest.id;
          guests = guests.map(function (x) { return x.id === id ? j.guest : x; });
          paint();
          closeEditor();
        });
      });
    }

    var dForm = d.getElementById('detailsForm');
    if (dForm) {
      dForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = d.getElementById('detailsSave');
        var dErr = d.getElementById('detailsErr');
        showErr(dErr, '');
        btn.disabled = true;
        post(base + '/details', new FormData(dForm)).then(function (j) {
          btn.disabled = false;
          if (!j || !j.ok) { showErr(dErr, (j && j.error) || 'Could not save.'); return; }
          btn.textContent = 'Saved ✓';
          var t = dForm.querySelector('[name="details[eventTitle]"]');
          if (t && t.value) title = t.value;
          setTimeout(function () { btn.textContent = 'Save changes'; }, 1600);
        });
      });
    }
  }

  var b = d.querySelector('[data-invite-builder]');
  if (b) builder(b);
  var m = d.querySelector('[data-invite-manage]');
  if (m) manage(m);
})(window, document);
