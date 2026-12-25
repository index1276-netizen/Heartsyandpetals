/**
 * DilSeCraft gift builder — coupon apply + attach to create-order fetch.
 * Discount is always computed on the live cart total (base + song/photo addons).
 */
(function () {
  var isIosApp = /DilSeCraft-iOS/i.test(navigator.userAgent || '')
    || /(?:^|[?&])from=ios(?:&|$)/.test(location.search || '');
  if (window.__DILSE_IAP__) return;

  function csrf() {
    var m = document.querySelector('meta[name="csrf-token"]');
    return m ? m.content : '';
  }

  /* a free look's button: "Get it Free ~~₹149~~" (the studio copies .gift-price-now, so it reads Free) */
  function freeLabel(was) {
    was = Number(was) || 0;
    return 'Get it <span class="gift-price-now">Free</span>'
      + (was > 0 ? ' <del class="gift-price-was">' + (window.giftMoney ? window.giftMoney(was) : String(was)) + '</del>' : '');
  }
  function priceWasNow(compareAt, now) {
    if (window.giftPriceHtml) return window.giftPriceHtml(now, compareAt);
    var html = '';
    if (compareAt && compareAt > now) {
      html += '<span class="gift-price-was">' + (window.giftMoney ? window.giftMoney(compareAt) : String(compareAt)) + '</span> ';
    }
    html += window.giftMoney ? window.giftMoney(now) : String(now);
    return html;
  }

  function state() {
    window.DilSeGiftCoupon = window.DilSeGiftCoupon || {
      code: '',
      discount: 0,
      total: null,
      subtotal: null,
      compareAt: null,
      type: null,
      value: null,
      maxDiscount: null,
      minPurchase: null
    };
    return window.DilSeGiftCoupon;
  }

  /** Live cart total from the gift page (includes song/photo addons). */
  function currentSubtotal() {
    if (typeof window.DilSeGiftCartTotal === 'function') {
      var n = Number(window.DilSeGiftCartTotal());
      // a free look (keepsake page sets DilSeGiftAllowsZero) really totals 0: never scrape the struck price then
      if (!isNaN(n) && (n > 0 || (n === 0 && window.DilSeGiftAllowsZero))) return Math.round(n * 100) / 100;
    }
    // Fallback: scrape the last ₹/$ in the title (never cache permanently).
    var title = document.getElementById('buyPriceTitle');
    if (!title) return Number(window.__GIFT_BASE_PRICE__) || 149;
    var text = title.textContent || '';
    var matches = text.match(/[₹$]\s*([\d,.]+)/g);
    if (!matches || !matches.length) return Number(window.__GIFT_BASE_PRICE__) || 149;
    var nums = matches.map(function (m) {
      return parseFloat(String(m).replace(/[^\d.]/g, ''));
    }).filter(function (n) { return !isNaN(n); });
    if (!nums.length) return Number(window.__GIFT_BASE_PRICE__) || 149;
    var s = state();
    if (nums.length > 1 && s.compareAt == null) s.compareAt = nums[0];
    return nums[nums.length - 1];
  }

  function calcDiscount(subtotal) {
    var s = state();
    if (!s.code) return 0;
    subtotal = Math.max(0, Number(subtotal) || 0);
    if (s.minPurchase != null && s.minPurchase > 0 && subtotal < s.minPurchase) {
      return null; // coupon no longer eligible
    }
    var discount = 0;
    if (s.type === 'percentage' && s.value != null) {
      discount = subtotal * (Number(s.value) / 100);
      if (s.maxDiscount != null && s.maxDiscount > 0 && discount > s.maxDiscount) {
        discount = Number(s.maxDiscount);
      }
    } else if (s.value != null) {
      discount = Number(s.value);
    } else {
      discount = Number(s.discount) || 0;
    }
    if (discount > subtotal) discount = subtotal;
    return Math.round(discount * 100) / 100;
  }

  function compareAt() {
    var s = state();
    return s.compareAt != null ? s.compareAt : (window.__GIFT_COMPARE_AT__ || null);
  }

  /** DilSeCraft Plus (gift-plus.js): a member's discount, or Plus added at checkout. */
  function plusState() {
    var p = window.DilSeGiftPlus;
    if (!p || !p.applies) return null;
    return p;
  }
  function plusDiscount(p, subtotal) {
    if (p.kind === 'free') return subtotal;
    if (p.kind !== 'half') return 0;
    return Math.min(Number(p.cap) || 100, Math.floor(subtotal * (Number(p.pct) || 50) / 100));
  }
  function money(n) { return window.giftMoney ? window.giftMoney(n) : '₹' + n; }

  function syncPriceLabels(noteHtml) {
    var s = state();
    var subtotal = currentSubtotal();
    var discount = 0;
    var now = subtotal;
    var plus = plusState();
    var wrapEl = document.getElementById('giftCouponWrap');
    if (wrapEl) wrapEl.hidden = !!plus || subtotal < 0.01;

    if (plus) {
      var off = plusDiscount(plus, subtotal);
      var fee = Number(plus.fee) || 0;
      now = Math.max(0, Math.round((subtotal - off) * 100) / 100) + fee;
      plus.discount = off;
      var pt = document.getElementById('buyPriceTitle');
      var pb = document.getElementById('buyBtnLabel');
      var pn = document.getElementById('buyPriceNote');
      var pricedPlus = priceWasNow(subtotal > now ? subtotal : null, now);
      if (pt) {
        var tp = 'Unlock share link';
        var raw = (pt.textContent || '').trim();
        var di = raw.indexOf('—');
        if (di > 0) tp = raw.slice(0, di).trim() || tp;
        pt.innerHTML = tp + ' — ' + (now < 0.01 ? 'Free with Plus ' + priceWasNow(subtotal, 0) : pricedPlus);
      }
      // the studio summary/bar copy .gift-price-now from this label, so the free case shows ₹0 with the struck price
      if (pb) pb.innerHTML = now < 0.01 ? 'Get it free ' + priceWasNow(subtotal, 0) : 'Buy for ' + pricedPlus;
      if (pn) {
        var bits = [];
        if (off > 0) bits.push((plus.kind === 'free' ? 'This gift is free' : money(off) + ' off this gift') + ' with ' + (plus.label || 'Plus'));
        if (fee > 0) bits.push((plus.label || 'Plus') + ' ' + money(fee) + '/year added');
        pn.innerHTML = bits.join(' · ') + (now >= 0.01 ? '. Pay ' + pricedPlus + '.' : '.');
      }
      if (typeof window.DilSeGiftPlusPainted === 'function') {
        try { window.DilSeGiftPlusPainted(subtotal, off, fee, now); } catch (e) {}
      }
      return now;
    }

    if (s.code) {
      discount = calcDiscount(subtotal);
      if (discount === null) {
        // Cart dropped below min purchase — drop coupon silently and restore price.
        clearCouponState();
        setAppliedUi(false, 'Coupon needs a higher cart total.');
        discount = 0;
        now = subtotal;
      } else {
        now = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
        s.discount = discount;
        s.subtotal = subtotal;
        s.total = now;
      }
    } else {
      s.discount = 0;
      s.subtotal = subtotal;
      s.total = null;
      now = subtotal;
    }

    var priced = priceWasNow(compareAt(), now);
    var title = document.getElementById('buyPriceTitle');
    var btn = document.getElementById('buyBtnLabel');
    var note = document.getElementById('buyPriceNote');
    if (title) {
      var titlePrefix = 'Unlock share link';
      var rawTitle = (title.textContent || '').trim();
      var dash = rawTitle.indexOf('—');
      if (dash === -1) dash = rawTitle.indexOf('-');
      if (dash > 0) titlePrefix = rawTitle.slice(0, dash).trim() || titlePrefix;
      title.innerHTML = titlePrefix + ' — ' + priced;
    }
    if (btn) {
      var btnPrefix = 'Buy for';
      var rawBtn = (btn.textContent || '').trim();
      if (/^buy\s+for/i.test(rawBtn)) btnPrefix = 'Buy for';
      else if (rawBtn) {
        var bDash = rawBtn.search(/[₹$]/);
        if (bDash > 0) btnPrefix = rawBtn.slice(0, bDash).trim() || btnPrefix;
      }
      // a free look (₹0 before any coupon) says so instead of "Buy for Free"
      btn.innerHTML = now < 0.01 ? freeLabel(compareAt()) : btnPrefix + ' ' + priced;
    }
    if (note) {
      if (s.code && s.discount > 0) {
        note.innerHTML = 'Coupon <strong>' + (s.code || '') + '</strong> applied — '
          + (window.giftMoney ? window.giftMoney(s.discount) : String(s.discount))
          + ' off (on ' + (window.giftMoney ? window.giftMoney(subtotal) : String(subtotal)) + '). Pay '
          + priced + '.';
      } else if (noteHtml != null) {
        note.innerHTML = noteHtml;
      }
    }
    return now;
  }

  function setAppliedUi(applied, message) {
    var wrap = document.getElementById('giftCouponWrap');
    var entry = document.getElementById('giftCouponEntry');
    var success = document.getElementById('giftCouponSuccess');
    var codeEl = document.getElementById('giftCouponAppliedCode');
    var saveEl = document.getElementById('giftCouponSaved');
    var msg = document.getElementById('giftCouponMsg');
    var s = state();

    if (wrap) wrap.classList.toggle('is-applied', !!applied);
    if (entry) entry.hidden = !!applied;
    if (success) success.hidden = !applied;

    if (applied) {
      if (codeEl) codeEl.textContent = s.code || '';
      if (saveEl) saveEl.textContent = 'You save ' + (window.giftMoney ? window.giftMoney(s.discount || 0) : String(s.discount || 0));
      if (msg) { msg.hidden = true; msg.textContent = ''; msg.classList.remove('is-err', 'is-ok'); }
    } else if (msg) {
      msg.hidden = !message;
      msg.textContent = message || '';
      msg.classList.toggle('is-err', !!message);
      msg.classList.remove('is-ok');
    }
  }

  /** The editor's one-time "stay" codes (STAY10-…) also work in $ checkout. */
  function stayCode() {
    try {
      var saved = JSON.parse(localStorage.getItem('dsc_bot_coupon') || 'null');
      return !!(saved && /^STAY10-/.test(String(saved.code || '')) && (!saved.exp || saved.exp > Date.now()));
    } catch (e) { return false; }
  }

  function injectUi(force) {
    var box = document.getElementById('buyBox');
    if (!box || document.getElementById('giftCouponWrap')) return;

    var wrap = document.createElement('div');
    wrap.className = 'gift-coupon';
    wrap.id = 'giftCouponWrap';
    wrap.innerHTML = ''
      + '<div class="gift-coupon-card">'
      + '  <div class="gift-coupon-head">'
      + '    <span class="gift-coupon-icon" aria-hidden="true"><i class="bi bi-ticket-perforated"></i></span>'
      + '    <div class="gift-coupon-copy">'
      + '      <p class="gift-coupon-title">Have a coupon code?</p>'
      + '      <p class="gift-coupon-hint">Enter it below for an instant discount</p>'
      + '    </div>'
      + '  </div>'
      + '  <div class="gift-coupon-entry" id="giftCouponEntry">'
      + '    <div class="gift-coupon-row">'
      + '      <input type="text" id="giftCouponCode" maxlength="40" placeholder="ENTER CODE" autocomplete="off" spellcheck="false" inputmode="text">'
      + '      <button type="button" class="gift-btn gift-btn--gold gift-coupon-apply" id="giftCouponBtn">Apply</button>'
      + '    </div>'
      + '    <p class="gift-coupon-msg" id="giftCouponMsg" hidden></p>'
      + '  </div>'
      + '  <div class="gift-coupon-success" id="giftCouponSuccess" hidden>'
      + '    <div class="gift-coupon-success-main">'
      + '      <span class="gift-coupon-check" aria-hidden="true"><i class="bi bi-check-circle-fill"></i></span>'
      + '      <div>'
      + '        <p class="gift-coupon-applied-label">Coupon applied</p>'
      + '        <p class="gift-coupon-applied-code"><span id="giftCouponAppliedCode"></span> · <span id="giftCouponSaved"></span></p>'
      + '      </div>'
      + '    </div>'
      + '    <button type="button" class="gift-coupon-remove" id="giftCouponRemove">Remove</button>'
      + '  </div>'
      + '</div>';

    var formGrid = box.querySelector(':scope > .gift-form-grid');
    if (formGrid) {
      box.insertBefore(wrap, formGrid);
    } else {
      var buyBtn = box.querySelector('#buyBtn');
      if (buyBtn) buyBtn.parentNode.insertBefore(wrap, buyBtn);
      else box.appendChild(wrap);
    }

    document.getElementById('giftCouponBtn').addEventListener('click', applyCoupon);
    document.getElementById('giftCouponRemove').addEventListener('click', clearCoupon);
    document.getElementById('giftCouponCode').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyCoupon();
      }
    });
    document.getElementById('giftCouponCode').addEventListener('input', function () {
      this.value = this.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    });
  }

  function clearCouponState() {
    var s = state();
    s.code = '';
    s.discount = 0;
    s.total = null;
    s.subtotal = null;
    s.type = null;
    s.value = null;
    s.maxDiscount = null;
    s.minPurchase = null;
  }

  function restorePagePrice() {
    if (typeof window.DilSeGiftCouponSync === 'function') {
      window.DilSeGiftCouponSync();
      return;
    }
    syncPriceLabels(null);
  }

  function clearCoupon() {
    var input = document.getElementById('giftCouponCode');
    clearCouponState();
    if (input) input.value = '';
    setAppliedUi(false, '');
    restorePagePrice();
  }

  function applyCoupon(fromBot) {
    var input = document.getElementById('giftCouponCode');
    var code = (input && input.value ? input.value : '').trim();
    var s = state();
    var subtotal = currentSubtotal();
    if (!code) {
      clearCoupon();
      setAppliedUi(false, 'Enter a coupon code.');
      return;
    }

    var fd = new FormData();
    fd.append('_csrf_token', csrf());
    fd.append('code', code);
    fd.append('amount', String(subtotal));
    fd.append('subtotal', String(subtotal));

    var btn = document.getElementById('giftCouponBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Checking…';
    }

    fetch(window.__GIFT_COUPON_URL__ || '/gifts/validate-coupon', { method: 'POST', body: fd })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Apply';
        }
        if (!data || !data.valid) {
          clearCouponState();
          if (fromBot === true) {
            try { localStorage.removeItem('dsc_bot_coupon'); } catch (e) {}
            if (input) input.value = '';
            setAppliedUi(false, '');
            restorePagePrice();
            return;
          }
          if (input) { /* keep typed code so they can fix it */ }
          setAppliedUi(false, (data && data.message) || 'Invalid or expired coupon.');
          // Restore full cart price (with song/photo) — never force base ₹149
          restorePagePrice();
          return;
        }
        s.code = data.code || code.toUpperCase();
        s.type = data.type || null;
        s.value = data.value != null ? Number(data.value) : null;
        s.maxDiscount = data.max_discount != null ? Number(data.max_discount) : null;
        s.minPurchase = data.min_purchase != null ? Number(data.min_purchase) : null;
        s.discount = Number(data.discount) || 0;
        s.subtotal = Number(data.subtotal) || subtotal;
        s.total = data.total != null ? Number(data.total) : Math.max(0, s.subtotal - s.discount);
        if (input) input.value = s.code;
        setAppliedUi(true);
        syncPriceLabels(null);
        if (typeof window.DilSeGiftCouponSync === 'function') {
          // Let the page re-render note bits, then we re-apply coupon paint
          window.DilSeGiftCouponSync();
        }
      })
      .catch(function () {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Apply';
        }
        clearCouponState();
        setAppliedUi(false, 'Could not check coupon. Try again.');
        restorePagePrice();
      });
  }

  /**
   * Called by gift pages after they compute cart total / note text.
   * Applies coupon on top of the live subtotal without wiping addons.
   */
  function paintFromPage(noteHtml) {
    return syncPriceLabels(noteHtml);
  }

  var origFetch = window.fetch;
  window.fetch = function (url, opts) {
    try {
      var u = typeof url === 'string' ? url : (url && url.url ? String(url.url) : '');
      if (u.indexOf('/create-order') !== -1 && opts && opts.body instanceof FormData) {
        var s = state();
        var plusNow = plusState();
        if (plusNow) {
          opts.body.delete('coupon_code');
          if (plusNow.join) opts.body.set('plus_join', plusNow.join);
        } else {
          var code = s.code || ((document.getElementById('giftCouponCode') || {}).value || '').trim();
          if (code) {
            opts.body.set('coupon_code', code);
          }
        }
      }
    } catch (e) {}
    return origFetch.apply(this, arguments);
  };

  /** Put a code in the box and apply it (used by the editor's 10% offer). */
  function applyCode(code) {
    injectUi(true);
    var input = document.getElementById('giftCouponCode');
    if (!input) return;
    input.value = String(code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    applyCoupon(true);
  }

  window.DilSeGiftCouponApi = {
    applyCode: applyCode,
    currentSubtotal: currentSubtotal,
    paint: paintFromPage,
    clear: clearCoupon,
    sync: syncPriceLabels
  };

  // Back-compat hook used by some pages
  Object.defineProperty(window, 'DilSeGiftCouponPaint', {
    configurable: true,
    get: function () { return paintFromPage; }
  });

  function boot() {
    injectUi();
    try {
      var params = new URLSearchParams(window.location.search || '');
      var fromUrl = (params.get('coupon') || params.get('coupon_code') || '').trim().toUpperCase();
      var fromBot = false;
      if (/^[A-Z0-9_-]{3,40}$/.test(fromUrl)) {
        // An offer link (?coupon=) opens the gift page first; the editor has its own address, so keep the code for it.
        try { localStorage.setItem('dsc_bot_coupon', JSON.stringify({ code: fromUrl, exp: Date.now() + 72 * 3600 * 1000 })); } catch (e) {}
      }
      if (!fromUrl) {
        try {
          var saved = JSON.parse(localStorage.getItem('dsc_bot_coupon') || 'null');
          if (saved && saved.code && (!saved.exp || saved.exp > Date.now())) { fromUrl = String(saved.code).toUpperCase(); fromBot = true; }
          else if (saved) localStorage.removeItem('dsc_bot_coupon');
        } catch (e) {}
      }
      if (fromUrl) {
        var input = document.getElementById('giftCouponCode');
        if (input) input.value = fromUrl.replace(/[^A-Z0-9_-]/g, '');
        // Defer so DilSeGiftCartTotal is ready on gift pages
        setTimeout(function () { applyCoupon(fromBot); }, 350);
      }
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
