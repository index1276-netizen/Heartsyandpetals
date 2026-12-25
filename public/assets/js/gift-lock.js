/**
 * DilSeCraft — free secret lock at checkout ("they type a code to open it").
 *
 * Like gift-reveal.js it injects one card into the buy box and stamps the
 * choice onto the create-order request. The server hashes the code
 * (DigitalGift::lockConfig); the page never sees it again.
 */
(function (w, d) {
  'use strict';

  var MIN = 4, MAX = 32;
  var KEY = 'dsc_lock:' + w.location.pathname;
  var state = { on: false, code: '', hint: '' };
  var els = {};

  function $(id) { return d.getElementById(id); }
  function clean(s) { return String(s || '').trim().replace(/\s+/g, ' '); }
  function problem() {
    var n = clean(state.code).replace(/ /g, '').length;
    if (n < MIN) return 'Pick a secret code of at least ' + MIN + ' letters or numbers.';
    if (n > MAX) return 'Keep the code under ' + MAX + ' characters.';
    return '';
  }
  function active() { return state.on && problem() === ''; }

  // only on/hint survive a reload; the code itself is never stored in the browser
  function save() {
    try { w.sessionStorage.setItem(KEY, JSON.stringify({ on: state.on, hint: state.hint })); } catch (e) {}
  }
  function load() {
    try {
      var s = JSON.parse(w.sessionStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') { state.on = !!s.on; state.hint = String(s.hint || ''); }
    } catch (e) {}
  }

  function paint() {
    els.box.classList.toggle('is-on', state.on);
    els.on.checked = state.on;
    els.body.hidden = !state.on;
    els.err.hidden = true;
  }

  function build(buyBox) {
    var box = d.createElement('section');
    box.className = 'gift-reveal gift-lock';
    box.id = 'giftLock';
    box.innerHTML =
      '<label class="gift-reveal__head">'
      + '<span class="gift-reveal__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="16" r="1" fill="currentColor"/></svg></span>'
      + '<span class="gift-reveal__copy"><strong>Add a secret lock <em>New</em></strong>'
      + '<small>They type a code only you two know before it opens. You can change it later.</small></span>'
      + '<span class="gift-reveal__price">Free</span>'
      + '<input type="checkbox" class="gift-reveal__switch" id="giftLockOn" role="switch" aria-label="Add a secret lock">'
      + '</label>'
      + '<div class="gift-reveal__body" id="giftLockBody" hidden>'
      + '<div class="gift-lock__fields">'
      + '<label><span>Secret code</span><input type="text" id="giftLockCode" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="' + MAX + '" placeholder="e.g. 1402 or chocolate"></label>'
      + '<label><span>Hint for them <i>(optional)</i></span><input type="text" id="giftLockHint" autocomplete="off" maxlength="80" placeholder="e.g. Our first date (DDMM)"></label>'
      + '</div>'
      + '<p class="gift-lock__note">Capitals and spaces don&rsquo;t matter. Tell them the code yourself &mdash; we keep it secret.</p>'
      + '<p class="gift-error" id="giftLockErr" hidden></p>'
      + '</div>';

    var after = $('giftReveal');
    if (after && after.parentNode === buyBox) buyBox.insertBefore(box, after.nextSibling);
    else {
      var note = $('buyPriceNote');
      if (note && note.parentNode === buyBox) buyBox.insertBefore(box, note.nextSibling);
      else buyBox.insertBefore(box, buyBox.firstChild);
    }

    var css = d.createElement('style');
    css.textContent = '.gift-lock__fields{display:grid;gap:10px;margin-top:4px}'
      + '.gift-lock__fields label{display:flex;flex-direction:column;gap:6px;font-weight:600;font-size:.88rem;text-align:left}'
      + '.gift-lock__fields label i{font-style:normal;font-weight:400;opacity:.7}'
      + '.gift-lock__fields input{width:100%;padding:11px 13px;border-radius:12px;border:1.5px solid rgba(0,0,0,.14);font-size:16px;background:#fff;color:inherit}'
      + '.gift-lock__note{margin-top:8px;font-size:.8rem;opacity:.75;text-align:left}';
    d.head.appendChild(css);

    els = { box: box, on: $('giftLockOn'), body: $('giftLockBody'), code: $('giftLockCode'), hint: $('giftLockHint'), err: $('giftLockErr') };
    els.hint.value = state.hint;

    els.on.addEventListener('change', function () {
      state.on = this.checked;
      save();
      paint();
      if (state.on) { try { els.code.focus(); } catch (e) {} }
    });
    els.code.addEventListener('input', function () { state.code = this.value; els.err.hidden = true; });
    els.hint.addEventListener('input', function () { state.hint = this.value; save(); });
  }

  function patchFetch() {
    var orig = w.fetch;
    if (typeof orig !== 'function') return;
    w.fetch = function (input, init) {
      try {
        var u = typeof input === 'string' ? input : (input && input.url ? String(input.url) : '');
        if (u.indexOf('/create-order') !== -1 && init && init.body instanceof FormData) {
          if (active()) {
            init.body.set('lock_on', '1');
            init.body.set('lock_code', clean(state.code));
            init.body.set('lock_hint', clean(state.hint));
          } else {
            init.body.delete('lock_on');
            init.body.delete('lock_code');
            init.body.delete('lock_hint');
          }
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
  }

  function init() {
    var buyBox = $('buyBox');
    // same opt-out as the reveal: a story video bought alone has no link to lock
    if (!buyBox || $('giftLock') || buyBox.hasAttribute('data-no-reveal')) return;
    load();
    build(buyBox);
    patchFetch();
    // Switched on without a usable code: stop and say why, rather than selling an unlocked gift.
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
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();
})(window, document);
