/**
 * DilSeCraft — "their name in the link" at checkout (riya.dsc.gifts).
 *
 * Like gift-lock.js / gift-reveal.js it injects one card into the buy box,
 * adds its fee to the total and stamps slug_on + slug_name onto the
 * create-order request. A name link always needs the secret lock, so
 * switching it on switches the lock on too. The server checks the name again
 * and bills it (DigitalGift::priceFor); the name goes live when the gift is paid.
 */
(function (w, d) {
  'use strict';

  var CFG = w.__GIFT_SLUG__ || {};
  var ADDON = Number(CFG.addon) || 0;
  var HOST = '.' + (CFG.host || 'dsc.gifts');
  var CHECK = CFG.check || '/gifts/slug-check';
  var state = { on: false, name: '', ok: '', typed: false, lockWas: false };
  var els = {}, timer = 0, seq = 0, setLock = function () {};

  function $(id) { return d.getElementById(id); }
  function clean(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 30); }
  function money(n) { return typeof w.giftMoney === 'function' ? w.giftMoney(n) : '₹' + Math.round(n); }
  function recipient() {
    var el = $('giftTo') || $('toName') || d.querySelector('[name="to"]');
    return el ? String(el.value || '').replace(/\{\{[^}]*\}\}/g, '').trim() : '';
  }
  function guess() {
    var r = recipient(), first = clean(r.split(/\s+/)[0] || '');
    if (first.length >= 3) return first;
    var all = clean(r);
    if (all.length >= 3) return all;
    return first ? clean('for-' + first) : '';
  }
  function lockOn() { var l = $('giftLockOn'); return !!(l && l.checked); }
  function active() { return state.on && state.ok !== '' && state.ok === clean(state.name); }
  function syncPrice() { if (typeof w.DilSeGiftCouponSync === 'function') { try { w.DilSeGiftCouponSync(); } catch (e) {} } }

  function check() {
    var v = clean(state.name), my = ++seq;
    state.ok = '';
    els.sugs.innerHTML = '';
    paintUrl();
    if (!v) { say('', ''); return; }
    say('Checking ' + v + HOST + '…', '');
    fetch(CHECK + '?name=' + encodeURIComponent(v), { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); }).catch(function () { return {}; })
      .then(function (j) {
        if (my !== seq) return;
        if (j && j.ok) { state.ok = j.slug; say('✓ ' + j.slug + HOST + ' is free', 'ok'); return; }
        say((j && j.error) || 'Could not check that name.', 'bad');
        ((j && j.suggestions) || []).forEach(function (s) {
          var b = d.createElement('button');
          b.type = 'button'; b.textContent = s + HOST;
          b.addEventListener('click', function () { state.name = s; state.typed = true; els.name.value = s; check(); });
          els.sugs.appendChild(b);
        });
      });
  }
  function say(t, cls) { els.state.textContent = t; els.state.className = 'gsc__state' + (cls ? ' is-' + cls : ''); }
  function paintUrl() { els.url.textContent = clean(state.name) || 'their-name'; }

  function paint() {
    els.box.classList.toggle('is-on', state.on);
    els.on.checked = state.on;
    els.body.hidden = !state.on;
    els.err.hidden = true;
  }

  function build(buyBox) {
    var box = d.createElement('section');
    box.className = 'gsc';
    box.id = 'giftSlug';
    box.innerHTML =
      '<label class="gsc__head">'
      + '<span class="gsc__tag"><svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z"/></svg> Premium</span>'
      + '<span class="gsc__copy"><strong>Their name in the link</strong>'
      + '<small>https://<b id="gscUrl">their-name</b>' + HOST + '</small></span>'
      + '<span class="gsc__price">+' + money(ADDON) + '</span>'
      + '<input type="checkbox" class="gift-reveal__switch" id="gscOn" role="switch" aria-label="Add a name link">'
      + '</label>'
      + '<div class="gsc__body" id="gscBody" hidden>'
      + '<div class="gsc__name"><input type="text" id="gscName" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40" placeholder="their-name"><span>' + HOST + '</span></div>'
      + '<p class="gsc__state" id="gscState" role="status"></p>'
      + '<div class="gsc__sugs" id="gscSugs"></div>'
      + '<div class="gsc__lock">'
      + '<label><span><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg> Secret code <i>&middot; needed</i></span><input type="text" id="gscCode" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="32" placeholder="e.g. 1402 or chocolate"></label>'
      + '<label><span>Hint for them <i>&middot; optional</i></span><input type="text" id="gscHint" autocomplete="off" maxlength="80" placeholder="e.g. Our first date (DDMM)"></label>'
      + '</div>'
      + '<p class="gsc__note">The name link opens only with this code, so a guessed name shows nothing. Tell them the code yourself; you can change the name later for free.</p>'
      + '<p class="gift-error" id="gscErr" hidden></p>'
      + '</div>';

    var lock = $('giftLock'), reveal = $('giftReveal');
    var after = lock && lock.parentNode === buyBox ? lock : (reveal && reveal.parentNode === buyBox ? reveal : null);
    if (after) buyBox.insertBefore(box, after.nextSibling);
    else {
      var note = $('buyPriceNote');
      if (note && note.parentNode === buyBox) buyBox.insertBefore(box, note.nextSibling);
      else buyBox.insertBefore(box, buyBox.firstChild);
    }

    var css = d.createElement('style');
    css.textContent = ''
      + '.gsc{margin:12px 0;padding:14px;border-radius:18px;text-align:left;color:#fff7ec;'
      + 'background:radial-gradient(120% 90% at 100% 0,rgba(217,165,76,.25),transparent 55%),linear-gradient(155deg,#3b1630,#2a1029 55%,#1d0b1f);'
      + 'box-shadow:0 12px 28px -16px rgba(59,22,48,.7),inset 0 0 0 1px rgba(243,207,134,.3)}'
      + '.gsc__head{display:grid;grid-template-columns:1fr auto auto;grid-template-areas:"tag price sw" "copy copy sw";gap:6px 10px;align-items:center;cursor:pointer;margin:0}'
      + '.gsc__tag{grid-area:tag;justify-self:start;display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:99px;font-weight:700;font-size:.62rem;line-height:1;letter-spacing:.12em;text-transform:uppercase;color:#2a1029;background:linear-gradient(135deg,#f3cf86,#d9a54c)}'
      + '.gsc__copy{grid-area:copy;display:flex;flex-direction:column;gap:3px;min-width:0}'
      + '.gsc__copy strong{font:600 1.15rem/1.15 "Cormorant Garamond",Georgia,serif;color:#fff7ec}'
      + '.gsc__copy small{font-size:.84rem;color:rgba(255,240,225,.7);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.gsc__copy small b{color:#f3cf86}'
      + '.gsc__price{grid-area:price;font-weight:700;font-size:.9rem;color:#f3cf86}'
      + '.gsc .gift-reveal__switch{grid-area:sw}'
      + '.gsc__body{margin-top:12px;padding-top:12px;border-top:1px solid rgba(243,207,134,.25)}'
      + '.gsc__name{display:flex;align-items:center;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(243,207,134,.3);overflow:hidden}'
      + '.gsc__name:focus-within{border-color:#f3cf86}'
      + '.gsc__name input{flex:1 1 auto;min-width:0;padding:12px 1px 12px 12px;border:0;outline:0;background:transparent;text-align:right;font-weight:700;font-size:16px;font-family:inherit;color:#fff7ec}'
      + '.gsc__name input::placeholder{color:rgba(255,240,225,.45)}'
      + '.gsc__name span{padding:12px 12px 12px 0;font-weight:600;font-size:16px;color:rgba(255,240,225,.5);white-space:nowrap}'
      + '.gsc__state{min-height:1.2em;margin:7px 0 0;font-size:.84rem;color:rgba(255,240,225,.6)}'
      + '.gsc__state.is-ok{color:#8ce0b3;font-weight:600}.gsc__state.is-bad{color:#ffb4b4;font-weight:600}'
      + '.gsc__sugs{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}'
      + '.gsc__sugs button{padding:5px 10px;border-radius:99px;border:1px solid rgba(243,207,134,.3);background:rgba(255,255,255,.06);color:#fff7ec;font-weight:600;font-size:.8rem;cursor:pointer}'
      + '.gsc__lock{display:grid;gap:10px;margin-top:12px}'
      + '.gsc__lock label{display:flex;flex-direction:column;gap:6px;margin:0}'
      + '.gsc__lock label>span{display:flex;align-items:center;gap:6px;font-size:.74rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,240,225,.6)}'
      + '.gsc__lock label>span svg{color:#f3cf86}.gsc__lock i{font-style:normal;text-transform:none;letter-spacing:0;font-weight:500}'
      + '.gsc__lock input{width:100%;padding:11px 12px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(243,207,134,.3);font-size:16px;font-family:inherit;color:#fff7ec;outline:0}'
      + '.gsc__lock input:focus{border-color:#f3cf86}.gsc__lock input::placeholder{color:rgba(255,240,225,.45)}'
      + '.gsc__note{margin:8px 0 0;font-size:.78rem;line-height:1.4;color:rgba(255,240,225,.6)}'
      + '.gsc .gift-error{margin-top:8px;color:#ffb4b4;font-weight:600}';
    d.head.appendChild(css);

    els = { box: box, on: $('gscOn'), body: $('gscBody'), name: $('gscName'), state: $('gscState'), sugs: $('gscSugs'), url: $('gscUrl'), err: $('gscErr'),
      code: $('gscCode'), hint: $('gscHint') };

    // The lock card's own fields carry the code to the order (gift-lock.js), so
    // ours just write into them; while the name link is on that card is hidden.
    function lockEl(id) { return $(id); }
    setLock = function (on) {
      var l = lockEl('giftLockOn');
      if (l && l.checked !== on) { l.checked = on; l.dispatchEvent(new Event('change', { bubbles: true })); }
    };
    function mirror(from, toId) {
      var t = lockEl(toId);
      if (t) { t.value = from.value; t.dispatchEvent(new Event('input', { bubbles: true })); }
    }
    els.code.addEventListener('input', function () { els.err.hidden = true; mirror(els.code, 'giftLockCode'); });
    els.hint.addEventListener('input', function () { mirror(els.hint, 'giftLockHint'); });

    els.on.addEventListener('change', function () {
      state.on = this.checked;
      var card = lockEl('giftLock');
      if (state.on) {
        if (!state.typed) { state.name = guess(); els.name.value = state.name; }
        // remember the lock as the buyer left it, take over its fields, hide its card
        state.lockWas = lockOn();
        var lc = lockEl('giftLockCode'), lh = lockEl('giftLockHint');
        if (lc && lc.value && !els.code.value) els.code.value = lc.value;
        if (lh && lh.value && !els.hint.value) els.hint.value = lh.value;
        setLock(true);
        mirror(els.code, 'giftLockCode');
        mirror(els.hint, 'giftLockHint');
        if (card) card.style.display = 'none';
        check();
        try { els.name.focus(); } catch (e) {}
      } else {
        if (card) card.style.display = '';
        setLock(!!state.lockWas);
      }
      paint();
      syncPrice();
    });
    els.name.addEventListener('input', function () {
      state.name = this.value; state.typed = true; els.err.hidden = true;
      paintUrl();
      clearTimeout(timer); timer = setTimeout(check, 350);
    });
    var to = $('giftTo') || $('toName') || d.querySelector('[name="to"]');
    if (to) to.addEventListener('input', function () {
      if (state.typed) return;
      state.name = guess(); els.name.value = state.name; paintUrl();
      if (state.on) { clearTimeout(timer); timer = setTimeout(check, 500); }
    });
    state.name = guess();
    els.name.value = state.name;
    paintUrl();
  }

  function patchFetch() {
    var orig = w.fetch;
    if (typeof orig !== 'function') return;
    w.fetch = function (input, init) {
      try {
        var u = typeof input === 'string' ? input : (input && input.url ? String(input.url) : '');
        if (u.indexOf('/create-order') !== -1 && init && init.body instanceof FormData) {
          if (active() && lockOn()) {
            init.body.set('slug_on', '1');
            init.body.set('slug_name', state.ok);
          } else {
            init.body.delete('slug_on');
            init.body.delete('slug_name');
          }
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
  }

  function init() {
    var buyBox = $('buyBox');
    // a gift with no link (story video alone) has nothing to name
    if (!buyBox || $('giftSlug') || !(ADDON > 0) || buyBox.hasAttribute('data-no-reveal')) return;
    build(buyBox);

    var baseTotal = w.DilSeGiftCartTotal;
    if (typeof baseTotal === 'function') {
      w.DilSeGiftCartTotal = function () { return baseTotal() + (state.on ? ADDON : 0); };
    }
    patchFetch();

    // On but not ready (no free name, or the lock was switched off): stop and say why.
    w.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('#buyBtn');
      if (!btn || !state.on) return;
      var code = String(els.code.value || '').replace(/\s+/g, '');
      var why = !active() ? 'Pick a free name for the link, or switch the name link off.'
        : (code.length < 4 ? 'Set a secret code of at least 4 letters or numbers. The name link opens only with it.'
        : (code.length > 32 ? 'Keep the secret code under 32 characters.' : ''));
      if (!lockOn()) setLock(true);
      if (!why) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      els.err.textContent = why;
      els.err.hidden = false;
      els.box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, true);

    paint();
    syncPrice();
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();
})(window, document);
