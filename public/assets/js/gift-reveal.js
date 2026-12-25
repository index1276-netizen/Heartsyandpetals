/**
 * DilSeCraft — scheduled reveal ("open only on 14 Feb").
 *
 * Shared by every builder, like the song upload: it injects one card into the
 * buy box, adds its fee to the price the builder already computes, and stamps
 * the chosen moment onto the create-order request. The server re-checks the
 * date and bills the add-on itself; this only collects it.
 */
(function (w, d) {
  'use strict';

  var CFG = w.__GIFT_REVEAL__ || {};
  var ADDON = Number(CFG.addon) || 0;
  var MAX_DAYS = Number(CFG.maxDays) || 366;
  var KEY = 'dsc_reveal:' + w.location.pathname;
  var state = { on: false, date: '', time: '00:00' };
  var els = {};

  function $(id) { return d.getElementById(id); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(dt) { return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()); }

  function zone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; }
  }

  function money(n) {
    if (typeof w.giftMoney === 'function') return w.giftMoney(n);
    return '₹' + Math.round(n);
  }

  /** The picked moment in this browser's zone, or null when incomplete. */
  function moment() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(state.date)) return null;
    var t = /^\d{2}:\d{2}$/.test(state.time) ? state.time : '00:00';
    var p = state.date.split('-').concat(t.split(':')).map(Number);
    var at = new Date(p[0], p[1] - 1, p[2], p[3], p[4], 0, 0);
    return isNaN(at.getTime()) ? null : at;
  }

  function problem() {
    var at = moment();
    if (!at) return 'Pick the date it should open.';
    if (at.getTime() <= Date.now() + 60000) return 'Pick a date and time that is still ahead.';
    if (at.getTime() > Date.now() + MAX_DAYS * 86400000) return 'Pick a date within the next year.';
    return '';
  }

  /** On, and a usable moment — the only case that is billed and sent. */
  function active() { return state.on && problem() === ''; }

  function label(at) {
    try {
      return new Intl.DateTimeFormat(undefined, {
        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit'
      }).format(at);
    } catch (e) { return at.toString(); }
  }

  function save() {
    try { w.sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function load() {
    try {
      var s = JSON.parse(w.sessionStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') {
        state.on = !!s.on;
        state.date = String(s.date || '');
        state.time = String(s.time || '00:00');
      }
    } catch (e) {}
  }

  function syncPrice() {
    if (typeof w.DilSeGiftCouponSync === 'function') {
      try { w.DilSeGiftCouponSync(); } catch (e) {}
    }
  }

  function previewHref() {
    var q = new URLSearchParams();
    q.set('date', state.date);
    q.set('time', state.time);
    q.set('tz', zone());
    var to = $('giftTo') || $('toName') || d.querySelector('input[name="to"]');
    var from = $('giftFrom') || $('fromName') || d.querySelector('input[name="from"]');
    if (to && to.value.trim()) q.set('to', to.value.trim());
    if (from && from.value.trim()) q.set('from', from.value.trim());
    return w.location.origin + '/gifts/reveal-preview?' + q.toString();
  }

  function paint() {
    if (!els.box) return;
    els.box.classList.toggle('is-on', state.on);
    els.on.checked = state.on;
    els.body.hidden = !state.on;
    els.date.value = state.date;
    els.time.value = state.time;

    var err = state.on ? problem() : '';
    var at = moment();
    if (state.on && !err && at) {
      els.when.hidden = false;
      els.whenText.textContent = label(at);
      els.peek.href = previewHref();
    } else {
      els.when.hidden = true;
    }
    // Only nag once they have started picking.
    els.err.textContent = state.on && state.date ? err : '';
    els.err.hidden = !(state.on && state.date && err);
  }

  function changed() {
    save();
    paint();
    syncPrice();
  }

  function build(buyBox) {
    var today = new Date();
    var max = new Date(Date.now() + (MAX_DAYS - 1) * 86400000);
    var box = d.createElement('section');
    box.className = 'gift-reveal';
    box.id = 'giftReveal';
    box.innerHTML =
      '<label class="gift-reveal__head">'
      + '<span class="gift-reveal__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>'
      + '<span class="gift-reveal__copy"><strong>Schedule the reveal <em>New</em></strong>'
      + '<small>It stays locked until the date you pick — perfect for 14 Feb or a birthday at midnight.</small></span>'
      + '<span class="gift-reveal__price">+' + money(ADDON) + '</span>'
      + '<input type="checkbox" class="gift-reveal__switch" id="giftRevealOn" role="switch" aria-label="Schedule the reveal">'
      + '</label>'
      + '<div class="gift-reveal__body" id="giftRevealBody" hidden>'
      + '<div class="gift-reveal__row">'
      + '<label>Opens on<input type="date" id="giftRevealDate" min="' + ymd(today) + '" max="' + ymd(max) + '"></label>'
      + '<label>At<input type="time" id="giftRevealTime" step="60"></label>'
      + '</div>'
      + '<div class="gift-reveal__quick">'
      + '<button type="button" class="gift-reveal__chip" data-days="1">Tonight, 12 AM</button>'
      + '<button type="button" class="gift-reveal__chip" data-days="2">Tomorrow night, 12 AM</button>'
      + '</div>'
      + '<p class="gift-reveal__when" id="giftRevealWhen" hidden>Opens <strong id="giftRevealWhenText"></strong>. '
      + 'Until then they see a countdown. <a id="giftRevealPeek" target="_blank" rel="noopener">See their countdown</a></p>'
      + '<p class="gift-error" id="giftRevealErr" hidden></p>'
      + '</div>';

    // Under the price line, above the buyer's details.
    var note = $('buyPriceNote');
    if (note && note.parentNode === buyBox) buyBox.insertBefore(box, note.nextSibling);
    else buyBox.insertBefore(box, buyBox.firstChild);

    els = {
      box: box, on: $('giftRevealOn'), body: $('giftRevealBody'),
      date: $('giftRevealDate'), time: $('giftRevealTime'), when: $('giftRevealWhen'),
      whenText: $('giftRevealWhenText'), peek: $('giftRevealPeek'), err: $('giftRevealErr')
    };

    els.on.addEventListener('change', function () {
      state.on = this.checked;
      changed();
      if (state.on && !state.date) {
        try { els.date.focus(); } catch (e) {}
      }
    });
    els.date.addEventListener('input', function () { state.date = this.value; changed(); });
    els.date.addEventListener('change', function () { state.date = this.value; changed(); });
    els.time.addEventListener('input', function () { state.time = this.value || '00:00'; changed(); });
    els.time.addEventListener('change', function () { state.time = this.value || '00:00'; changed(); });

    // Buyers could not find the calendar: the date box is typed in segments
    // and its icon is faint. A tap anywhere on it now opens the picker.
    [els.date, els.time].forEach(function (el) {
      el.addEventListener('click', function () {
        if (typeof el.showPicker === 'function') { try { el.showPicker(); } catch (e) {} }
      });
    });
    // One tap for the usual case: midnight, when the birthday begins.
    box.querySelectorAll('.gift-reveal__chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var at = new Date();
        at.setDate(at.getDate() + Number(chip.getAttribute('data-days')));
        state.on = true;
        state.date = ymd(at);
        state.time = '00:00';
        changed();
      });
    });
  }

  /** Send the moment with the order — and nothing when it is off. */
  function patchFetch() {
    var orig = w.fetch;
    if (typeof orig !== 'function') return;
    w.fetch = function (input, init) {
      try {
        var u = typeof input === 'string' ? input : (input && input.url ? String(input.url) : '');
        if (u.indexOf('/create-order') !== -1 && init && init.body instanceof FormData) {
          if (active()) {
            init.body.set('reveal_date', state.date);
            init.body.set('reveal_time', state.time);
            init.body.set('reveal_tz', zone());
          } else {
            init.body.delete('reveal_date');
            init.body.delete('reveal_time');
            init.body.delete('reveal_tz');
          }
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
  }

  function init() {
    var buyBox = $('buyBox');
    // a builder can opt out (data-no-reveal), e.g. the story video, which has no link to lock
    if (!buyBox || $('giftReveal') || !(ADDON >= 0) || buyBox.hasAttribute('data-no-reveal')) return;
    load();
    build(buyBox);

    var baseTotal = w.DilSeGiftCartTotal;
    if (typeof baseTotal === 'function') {
      w.DilSeGiftCartTotal = function () {
        return baseTotal() + (state.on ? ADDON : 0);
      };
    }
    patchFetch();

    // Switched on without a usable date: stop the purchase and say why,
    // rather than quietly selling a gift that opens straight away.
    d.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('#buyBtn');
      if (!btn || !state.on || active()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      els.err.textContent = problem();
      els.err.hidden = false;
      els.box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, true);

    paint();
    syncPrice();
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();
})(window, document);
