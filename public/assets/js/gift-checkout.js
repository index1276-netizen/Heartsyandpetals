/**
 * DilSeCraft — gift checkout clarity layer.
 *
 * Every gift builder ends in the same #buyBox, but it sits under a tall
 * preview/editor panel, so people finish customising and never realise there
 * is a payment step at all. This enhances that one box on every gift page:
 *
 *   1. a "what happens after you pay" strip, so ₹299 has a visible outcome
 *   2. a row of accepted payment methods, so "how do I pay?" is answered
 *   3. a sticky pay bar that follows the page whenever the real button is
 *      off-screen, and pays (or scrolls to the missing field) in one tap
 *
 * Injected rather than templated, the same way gift-coupon.js works, so all
 * eleven builders get it without touching eleven view files.
 */
(function (w, d) {
  'use strict';

  var box, btn, bar, barPrice;
  var btnOnScreen = false;

  function $(id) { return d.getElementById(id); }

  /** Laid out on screen — not inside a hidden step panel or a hidden buy box. */
  function laidOut(el) {
    return !!(el && el.offsetParent !== null);
  }

  function iosUsesIap() {
    return !!window.__DILSE_IAP__;
  }

  function methodsFor(currency) {
    if (iosUsesIap()) {
      return ['App Store'];
    }
    return currency === 'USD'
      ? ['Card', 'Apple Pay', 'Google Pay']
      : ['UPI', 'GPay', 'PhonePe', 'Paytm', 'Card', 'NetBanking'];
  }

  function injectSteps() {
    if ($('giftPayFlow')) return;
    var note = $('buyPriceNote') || $('buyPriceTitle');
    if (!note || !note.parentNode) return;

    var steps = [
      ['bi-shield-lock-fill', 'Pay securely',
        iosUsesIap()
          ? 'Apple In-App Purchase'
          : (w.__GIFT_CURRENCY__ === 'USD' ? 'Card or Apple Pay' : 'UPI, card or netbanking')],
      ['bi-link-45deg', 'Your link opens', 'Private page, right away'],
      ['bi-whatsapp', 'Send it to them', 'WhatsApp, Insta, anywhere']
    ];

    var wrap = d.createElement('div');
    wrap.className = 'gift-payflow';
    wrap.id = 'giftPayFlow';
    wrap.innerHTML = '<p class="gift-payflow-lead">Here is what happens next</p>'
      + '<ol class="gift-payflow-steps">'
      + steps.map(function (s, i) {
        return '<li class="gift-payflow-step">'
          + '<span class="gift-payflow-ico" aria-hidden="true"><i class="bi ' + s[0] + '"></i></span>'
          + '<span class="gift-payflow-copy">'
          + '<strong><span class="gift-payflow-n">' + (i + 1) + '. </span>' + s[1] + '</strong>'
          + '<small>' + s[2] + '</small>'
          + '</span>'
          + '</li>';
      }).join('')
      + '</ol>';

    note.parentNode.insertBefore(wrap, note.nextSibling);
  }

  function injectMethods() {
    if ($('giftPayMethods') || !btn || !btn.parentNode) return;
    if (btn.disabled) return; // payments unavailable — don't advertise methods

    var row = d.createElement('div');
    row.className = 'gift-paymethods';
    row.id = 'giftPayMethods';
    row.innerHTML = '<span class="gift-paymethods-label">Pay with</span>'
      + methodsFor(w.__GIFT_CURRENCY__)
        .map(function (m) { return '<span class="gift-paymethod">' + m + '</span>'; })
        .join('');

    btn.parentNode.insertBefore(row, btn.nextSibling);
  }

  /* ---------- sticky pay bar ---------- */

  function buildBar() {
    if (bar) return;
    bar = d.createElement('div');
    bar.className = 'gift-paybar';
    bar.id = 'giftPayBar';
    bar.setAttribute('hidden', '');
    bar.innerHTML = '<div class="gift-paybar-inner">'
      + '<div class="gift-paybar-copy">'
      + '<span class="gift-paybar-label">Your gift is ready</span>'
      + '<span class="gift-paybar-price" id="giftPayBarPrice"></span>'
      + '</div>'
      + '<button type="button" class="gift-btn gift-btn--gold gift-paybar-btn" id="giftPayBarBtn">'
      + '<i class="bi bi-lock-fill" aria-hidden="true"></i> <span>'
      + (d.documentElement.classList.contains('dsc-app') ? 'Buy' : 'Continue to pay')
      + '</span>'
      + '</button>'
      + '</div>';
    d.body.appendChild(bar);

    barPrice = $('giftPayBarPrice');
    $('giftPayBarBtn').addEventListener('click', onBarPay);
    syncPrice();
  }

  /**
   * Mirror the page's own button label, so coupons and add-ons stay in sync.
   * Labels read "Buy for <price>"; the bar's own button already says "pay",
   * so drop the leading words and keep just the price markup.
   */
  function syncPrice() {
    var label = $('buyBtnLabel');
    if (!barPrice || !label) return;
    barPrice.innerHTML = label.innerHTML.replace(/^[^<\u20B9$]*/, '') || label.innerHTML;
  }

  /** First required field the buyer still has to fill. */
  function missingField() {
    var ids = ['buyerName', 'buyerEmail', 'buyerPhone'];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (!el || !laidOut(el)) continue;
      if (!String(el.value || '').trim()) return el;
    }
    if (w.giftPhoneOk) {
      var phone = $('buyerPhone');
      if (phone && laidOut(phone) && !w.giftPhoneOk(phone)) return phone;
    }
    return null;
  }

  function scrollToBox(focusEl) {
    if (!box) return;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    box.classList.add('is-flagged');
    setTimeout(function () { box.classList.remove('is-flagged'); }, 1600);
    if (focusEl) {
      setTimeout(function () {
        try { focusEl.focus({ preventScroll: true }); } catch (e) { focusEl.focus(); }
      }, 420);
    }
  }

  /**
   * One tap from anywhere on the page: pay if the form is complete, otherwise
   * take them to the exact field that is stopping them.
   */
  function onBarPay() {
    if (!btn || btn.disabled) { scrollToBox(null); return; }
    var missing = missingField();
    if (missing) {
      // let the page's own check say what's wrong (in red, field marked);
      // if it stays quiet, fall back to taking them to the field
      var err = $('buyError');
      btn.click();
      setTimeout(function () {
        if (!err || err.hidden || !(err.textContent || '').trim()) scrollToBox(missing);
      }, 120);
      return;
    }
    btn.click();
  }

  function update() {
    if (!bar || !box || !btn) return;

    // Show only while the buyer is in the flow but the real button is out of
    // reach, and never on top of the payment-confirmation overlay.
    // In the iOS app the editor is taller than the phone, so App Review
    // never reached the real button. Keep Buy on screen the whole time.
    var inApp = d.documentElement.classList.contains('dsc-app')
      || (d.body && d.body.classList.contains('gift-body--ios-app'));
    // iOS 1.2.1+ draws its own Buy bar under the page.
    var show = !w.__DSC_NATIVE_BUY__
      && laidOut(box)
      && !laidOut($('giftLoading'))
      && (inApp || (!btn.disabled && !btnOnScreen));

    if (show === !bar.hasAttribute('hidden')) return;
    if (show) {
      bar.removeAttribute('hidden');
      d.body.classList.add('has-gift-paybar');
      syncPrice();
    } else {
      bar.setAttribute('hidden', '');
      d.body.classList.remove('has-gift-paybar');
    }
  }

  /**
   * Back-forward cache repair.
   *
   * Leaving a builder and returning with the back button restores the page from
   * the bfcache with the preview panel still open — but the iframe is reset to
   * about:blank and the builder's own sizing pass never re-runs. An about:blank
   * iframe is transparent, so the black phone screen shows straight through and
   * the buyer sees a dead black rectangle where their gift was.
   *
   * Reload the preview and let each builder re-fit through its own resize
   * handler, so this stays correct without duplicating their sizing maths.
   */
  function repairRestoredPreview() {
    var step = $('stepPreview');
    var frame = $('previewFrame');
    if (!frame || (step && step.hidden) || !laidOut(frame)) return;

    var src = frame.getAttribute('src') || '';
    var blank = src === '' || src === 'about:blank';
    if (!blank) {
      try { blank = !frame.contentDocument || !frame.contentDocument.body
        || frame.contentDocument.body.children.length === 0; } catch (e) { blank = false; }
    }

    if (blank) {
      frame.src = w.location.origin + '/gifts/preview?t=' + Date.now();
    }

    // Every builder fits the phone on window resize; reuse that instead of
    // re-implementing the transform here.
    w.dispatchEvent(new Event('resize'));
  }

  function init() {
    box = $('buyBox');
    btn = $('buyBtn');
    if (!box || !btn) return;

    injectSteps();
    injectMethods();
    buildBar();

    // IntersectionObserver keeps working when rAF is throttled (background
    // tab) and costs nothing on scroll.
    if (w.IntersectionObserver) {
      new w.IntersectionObserver(function (entries) {
        btnOnScreen = entries[entries.length - 1].isIntersecting;
        update();
      }, { rootMargin: '0px 0px -40px 0px' }).observe(btn);
    } else {
      w.addEventListener('scroll', function () {
        var r = btn.getBoundingClientRect();
        btnOnScreen = r.top < (w.innerHeight || 0) - 40 && r.bottom > 0;
        update();
      }, { passive: true });
    }

    // The buy box and the confirmation overlay are revealed by attribute
    // changes, and coupons rewrite the price label — both need a re-check.
    if (w.MutationObserver) {
      var label = $('buyBtnLabel');
      if (label) {
        new w.MutationObserver(syncPrice).observe(label, {
          childList: true, characterData: true, subtree: true
        });
      }
      new w.MutationObserver(update).observe(d.body, {
        attributes: true, attributeFilter: ['hidden', 'class', 'style'], subtree: true
      });
    }

    update();
    watchErrors();
    prefillBuyer();
    // capture phase: runs before the page's own pay handler, whatever it decides
    btn.addEventListener('click', rememberBuyer, true);
  }

  /* ---------- errors you can't miss ---------- */

  /** Which buyer field a checkout error is about, from its wording. */
  function fieldFor(msg) {
    var m = String(msg || '').toLowerCase();
    if (/e-?mail|@/.test(m)) return $('buyerEmail');
    if (/whatsapp|phone|mobile|number|country code/.test(m)) return $('buyerPhone');
    if (/your name|full name|first and last|enter your name/.test(m)) return $('buyerName');
    return null;
  }

  function clearInvalid(el) {
    if (!el) return;
    el.classList.remove('is-invalid');
    el.removeAttribute('aria-invalid');
    var note = $(el.id + 'Err');
    if (note) note.remove();
  }

  /** Short words right under the box, so the buyer sees which one and why. */
  function noteUnder(el, msg) {
    var note = d.createElement('p');
    note.className = 'gift-field-err';
    note.id = el.id + 'Err';
    note.setAttribute('role', 'alert');
    note.textContent = msg;
    // at the end of the field block, so a country-code wrapper round the phone box stays whole
    (el.closest('.gift-field') || el.parentNode).appendChild(note);
    el.setAttribute('aria-describedby', note.id);
  }

  /** Fully on screen, and not hidden under the studio popup's pinned pay bar. */
  function inView(el) {
    var r = el.getBoundingClientRect();
    var bottom = w.innerHeight || 0;
    var foot = el.closest('.gs-co') ? d.querySelector('.gs-co .gs-co-foot') : null;
    if (foot) bottom = Math.min(bottom, foot.getBoundingClientRect().top);
    return r.top >= 60 && r.bottom <= bottom - 8;
  }

  /* ---------- fill once, remember for next time ---------- */

  var BUYER_KEY = 'dsc_buyer';

  function prefillBuyer() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(BUYER_KEY) || '{}') || {}; } catch (e) {}
    var acct = w.__DSC_BUYER__ || {};
    [['buyerName', acct.name || saved.name], ['buyerEmail', saved.email], ['buyerPhone', saved.phone]].forEach(function (f) {
      var el = $(f[0]);
      if (!el || String(el.value || '').trim() || !f[1]) return;
      el.value = String(f[1]).slice(0, 120);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  function rememberBuyer() {
    var name = $('buyerName'), email = $('buyerEmail'), phone = $('buyerPhone');
    var o = {};
    try { o = JSON.parse(localStorage.getItem(BUYER_KEY) || '{}') || {}; } catch (e) {}
    if (name && name.value.trim()) o.name = name.value.trim();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) o.email = email.value.trim();
    if (phone && phone.value.trim() && (!w.giftPhoneOk || w.giftPhoneOk(phone))) o.phone = phone.value.trim();
    try { localStorage.setItem(BUYER_KEY, JSON.stringify(o)); } catch (e) {}
  }

  function watchErrors() {
    var err = $('buyError');
    if (!err || !w.MutationObserver) return;
    ['buyerName', 'buyerEmail', 'buyerPhone'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', function () { clearInvalid(el); });
    });
    var last = '';
    // a second tap on Pay with the same gap should take them back to the box again
    if (btn) btn.addEventListener('click', function () { last = ''; }, true);
    new w.MutationObserver(function () {
      var text = err.hidden ? '' : (err.textContent || '').trim();
      if (text === last) return;
      last = text;
      ['buyerName', 'buyerEmail', 'buyerPhone'].forEach(function (id) { clearInvalid($(id)); });
      if (!text) return;
      var field = fieldFor(text);
      if (field) {
        field.classList.add('is-invalid');
        field.setAttribute('aria-invalid', 'true');
        noteUnder(field, text);
        // In the studio popup the message is pinned by the Pay button, always on screen,
        // while the box itself scrolled away above the add-ons — so go by the box (2026-12-10:
        // 29 people saw "enter your name", only 12 got to pay).
        if (!inView(field)) field.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        var r = err.getBoundingClientRect();
        if (r.top < 60 || r.bottom > (w.innerHeight || 0) - 90) err.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (field) {
        setTimeout(function () { try { field.focus({ preventScroll: true }); } catch (e) { field.focus(); } }, 350);
      }
    }).observe(err, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
  }

  w.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    repairRestoredPreview();
    update();
  });

  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
