/**
 * DilSeCraft — "Send it to them" add-on.
 *
 * Shared by every builder, like the scheduled reveal: one card in the buy box,
 * its fee added to the builder's own total, and the recipient's contact
 * stamped onto the create-order request. The server validates, bills and
 * sends; this only collects.
 */
(function (w, d) {
  'use strict';

  var CFG = w.__GIFT_NOTIFY__ || {};
  var ADDON = Number(CFG.addon) || 0;
  var KEY = 'dsc_notify:' + w.location.pathname;
  var state = { on: false, phone: '', email: '', when: 'now', date: '', time: '' };
  var TZ = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
  var MIN_AHEAD = 10 * 60 * 1000, MAX_AHEAD = 365 * 864e5;
  var els = {};

  function $(id) { return d.getElementById(id); }

  function money(n) {
    if (typeof w.giftMoney === 'function') return w.giftMoney(n);
    return '₹' + Math.round(n);
  }

  /** Same rules as DigitalGift::normalizeNotifyPhone(): country code + number, or ''. */
  function phoneDigits(raw) {
    var p = String(raw || '').replace(/\D/g, '');
    if (p.indexOf('00') === 0) p = p.slice(2);
    if (p.length === 11 && p.charAt(0) === '0') p = p.slice(1);
    if (p.length === 10) return /^[6-9]/.test(p) ? '91' + p : '';
    if (p.length === 12 && p.indexOf('91') === 0) return /^91[6-9]/.test(p) ? p : '';
    return p.length >= 11 && p.length <= 15 ? p : '';
  }
  function phoneOk(raw) { return phoneDigits(raw) !== ''; }
  function emailOk(raw) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(raw || '').trim()); }

  function problem() {
    var hasPhone = state.phone.trim() !== '';
    var hasEmail = state.email.trim() !== '';
    if (!hasPhone && !hasEmail) return 'Add their WhatsApp number or email.';
    if (hasPhone && !phoneOk(state.phone)) return 'That WhatsApp number doesn’t look right — include the country code if it’s not Indian.';
    if (hasEmail && !emailOk(state.email)) return 'That email doesn’t look right.';
    if (state.when === 'later') {
      var t = sendAt();
      if (!t) return 'Pick the date and time we should send it.';
      if (t < Date.now() + MIN_AHEAD) return 'Pick a time at least 10 minutes from now.';
      if (t > Date.now() + MAX_AHEAD) return 'Pick a time within the next year.';
    }
    return '';
  }
  function active() { return state.on && problem() === ''; }

  /** Their pick as a timestamp in this phone's own time, or 0. */
  function sendAt() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(state.date) || !/^\d{2}:\d{2}$/.test(state.time)) return 0;
    var p = state.date.split('-'), q = state.time.split(':');
    var t = new Date(+p[0], +p[1] - 1, +p[2], +q[0], +q[1], 0, 0).getTime();
    return isNaN(t) ? 0 : t;
  }
  function ymd(dt) { return dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2); }
  function whenLabel(t) {
    var dt = new Date(t);
    try {
      return dt.toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
    } catch (e) { return dt.toString(); }
  }

  function revealOn() {
    var r = $('giftRevealOn');
    return !!(r && r.checked);
  }


  function save() { try { w.sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function load() {
    try {
      var s = JSON.parse(w.sessionStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') {
        state.on = !!s.on;
        state.phone = String(s.phone || '');
        state.email = String(s.email || '');
        state.when = s.when === 'later' ? 'later' : 'now';
        state.date = String(s.date || '');
        state.time = String(s.time || '');
      }
    } catch (e) {}
  }

  function syncPrice() {
    if (typeof w.DilSeGiftCouponSync === 'function') {
      try { w.DilSeGiftCouponSync(); } catch (e) {}
    }
  }

  function toName() {
    var to = $('giftTo') || $('toName') || d.querySelector('input[name="to"]');
    return (to && to.value.trim()) || 'them';
  }

  function paint(showErrors) {
    if (!els.box) return;
    els.box.classList.toggle('is-on', state.on);
    els.on.checked = state.on;
    els.body.hidden = !state.on;
    if (d.activeElement !== els.phone) els.phone.value = state.phone;
    if (d.activeElement !== els.email) els.email.value = state.email;
    var name = toName();
    var later = state.when === 'later';
    els.whenNow.checked = !later;
    els.whenLater.checked = later;
    els.whenNow.parentNode.classList.toggle('is-on', !later);
    els.whenLater.parentNode.classList.toggle('is-on', later);
    els.pick.hidden = !later;
    if (d.activeElement !== els.date) els.date.value = state.date;
    if (d.activeElement !== els.time) els.time.value = state.time;
    var t = later ? sendAt() : 0;
    var whenText = later
      ? (t ? 'on ' + whenLabel(t) : 'at the time you pick')
      : 'as soon as you pay';
    els.summary.textContent = revealOn()
      ? 'We’ll message ' + name + ' ' + whenText + ', with the date it opens and a link to the countdown.'
      : 'We’ll message ' + name + ' ' + whenText + ', with your name and the link.';

    var digits = phoneDigits(state.phone);
    els.check.hidden = !digits;
    if (digits) els.check.href = 'https://wa.me/' + digits;

    var err = state.on ? problem() : '';
    var show = state.on && err && (showErrors || state.phone || state.email);
    els.err.textContent = show ? err : '';
    els.err.hidden = !show;
  }

  function changed() { save(); paint(false); syncPrice(); }

  function build(buyBox) {
    var box = d.createElement('section');
    box.className = 'gift-reveal gift-notify';
    box.id = 'giftNotify';
    box.innerHTML =
      '<label class="gift-reveal__head">'
      + '<span class="gift-reveal__ico gift-notify__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/></svg></span>'
      + '<span class="gift-reveal__copy"><strong>Send it to them for you <em>New</em></strong>'
      + '<small>We message them on WhatsApp and email with your name and the gift link.</small></span>'
      + '<span class="gift-reveal__price">+' + money(ADDON) + '</span>'
      + '<input type="checkbox" class="gift-reveal__switch" id="giftNotifyOn" role="switch" aria-label="Send it to them for you">'
      + '</label>'
      + '<div class="gift-reveal__body" id="giftNotifyBody" hidden>'
      + '<div class="gift-notify__fields">'
      + '<label>Their WhatsApp<input type="tel" id="giftNotifyPhone" inputmode="tel" autocomplete="off" maxlength="20" placeholder="+91 98765 43210">'
      + '<a class="gift-notify__check" id="giftNotifyCheck" target="_blank" rel="noopener" hidden>Check this number on WhatsApp &#8599;</a></label>'
      + '<label>Their email <span>(recommended)</span><input type="email" id="giftNotifyEmail" autocomplete="off" maxlength="120" placeholder="them@example.com"></label>'
      + '</div>'
      + '<p class="gift-notify__note">Tap &ldquo;Check this number&rdquo; to make sure they&rsquo;re on WhatsApp. Adding their email too is a good backup.</p>'
      + '<div class="gift-notify__when" role="radiogroup" aria-label="When should we send it?">'
      + '<span class="gift-notify__when-label">When should we send it?</span>'
      + '<label class="gift-notify__opt"><input type="radio" name="giftNotifyWhen" id="giftNotifyNow" value="now"><span>Right after I pay</span></label>'
      + '<label class="gift-notify__opt"><input type="radio" name="giftNotifyWhen" id="giftNotifyLater" value="later"><span>Pick a date &amp; time</span></label>'
      + '</div>'
      + '<div class="gift-notify__pick" id="giftNotifyPick" hidden>'
      + '<div class="gift-reveal__row">'
      + '<label>Send on<input type="date" id="giftNotifyDate" min="' + ymd(new Date()) + '" max="' + ymd(new Date(Date.now() + MAX_AHEAD)) + '"></label>'
      + '<label>At<input type="time" id="giftNotifyTime" step="60"></label>'
      + '</div>'
      + '<div class="gift-reveal__quick">'
      + '<button type="button" class="gift-reveal__chip" data-notify-days="1">Tonight, 12 AM</button>'
      + '<button type="button" class="gift-reveal__chip" data-notify-days="0" data-notify-hour="9">Tomorrow, 9 AM</button>'
      + '</div>'
      + '<small class="gift-notify__tz">Your time' + (TZ ? ' (' + TZ.replace('Calcutta', 'Kolkata').replace(/_/g, ' ') + ')' : '') + '. Their link works from the moment you pay; this only sets when we message them.</small>'
      + '</div>'
      + '<p class="gift-reveal__when" id="giftNotifySummary"></p>'
      + '<p class="gift-error" id="giftNotifyErr" hidden></p>'
      + '</div>';

    // After the reveal card when there is one, else under the price line.
    var after = $('giftReveal') || $('buyPriceNote');
    if (after && after.parentNode === buyBox) buyBox.insertBefore(box, after.nextSibling);
    else buyBox.insertBefore(box, buyBox.firstChild);

    els = {
      box: box, on: $('giftNotifyOn'), body: $('giftNotifyBody'), phone: $('giftNotifyPhone'),
      email: $('giftNotifyEmail'),
      summary: $('giftNotifySummary'), err: $('giftNotifyErr'), check: $('giftNotifyCheck'),
      whenNow: $('giftNotifyNow'), whenLater: $('giftNotifyLater'), pick: $('giftNotifyPick'),
      date: $('giftNotifyDate'), time: $('giftNotifyTime')
    };

    function pickWhen(v) {
      state.when = v;
      if (v === 'later' && !state.date) {
        var tm = new Date(); tm.setDate(tm.getDate() + 1);
        state.date = ymd(tm); state.time = '00:00';
      }
      changed();
    }
    els.whenNow.addEventListener('change', function () { if (this.checked) pickWhen('now'); });
    els.whenLater.addEventListener('change', function () { if (this.checked) pickWhen('later'); });
    els.date.addEventListener('input', function () { state.date = this.value; changed(); });
    els.time.addEventListener('input', function () { state.time = this.value; changed(); });
    box.querySelectorAll('[data-notify-days]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dt = new Date();
        var hour = b.getAttribute('data-notify-hour');
        // "Tonight, 12 AM" = the midnight that starts tomorrow; "Tomorrow, 9 AM" = 9 AM tomorrow.
        dt.setDate(dt.getDate() + 1);
        state.date = ymd(dt);
        state.time = hour ? ('0' + hour).slice(-2) + ':00' : '00:00';
        changed();
      });
    });

    els.on.addEventListener('change', function () {
      state.on = this.checked;
      changed();
      if (state.on && !state.phone) { try { els.phone.focus(); } catch (e) {} }
    });
    els.phone.addEventListener('input', function () { state.phone = this.value; changed(); });
    els.email.addEventListener('input', function () { state.email = this.value; changed(); });

    // The reveal card and the name field change what the summary says.
    d.addEventListener('change', function (e) {
      if (e.target && /^giftReveal/.test(e.target.id || '')) paint(false);
    });
    var to = $('giftTo') || $('toName');
    if (to) to.addEventListener('input', function () { paint(false); });
  }

  function patchFetch() {
    var orig = w.fetch;
    if (typeof orig !== 'function') return;
    w.fetch = function (input, init) {
      try {
        var u = typeof input === 'string' ? input : (input && input.url ? String(input.url) : '');
        if (u.indexOf('/create-order') !== -1 && init && init.body instanceof FormData) {
          if (active()) {
            init.body.set('notify_on', '1');
            init.body.set('notify_phone', state.phone.trim());
            init.body.set('notify_email', state.email.trim());
            if (state.when === 'later') {
              init.body.set('notify_when', 'later');
              init.body.set('notify_at', String(Math.round(sendAt() / 1000)));
              init.body.set('notify_tz', TZ);
            } else {
              ['notify_when', 'notify_at', 'notify_tz'].forEach(function (k) { init.body.delete(k); });
            }
          } else {
            ['notify_on', 'notify_phone', 'notify_email', 'notify_when', 'notify_at', 'notify_tz'].forEach(function (k) { init.body.delete(k); });
          }
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
  }

  function init() {
    var buyBox = $('buyBox');
    if (!buyBox || $('giftNotify') || !(ADDON >= 0)) return;
    load();
    build(buyBox);

    var baseTotal = w.DilSeGiftCartTotal;
    if (typeof baseTotal === 'function') {
      w.DilSeGiftCartTotal = function () {
        return baseTotal() + (active() ? ADDON : 0);
      };
    }
    patchFetch();

    // Switched on without a usable contact: stop the purchase and say why.
    d.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('#buyBtn');
      if (!btn || !state.on || active()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      paint(true);
      els.box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, true);

    paint(false);
    syncPrice();
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();
})(window, document);
