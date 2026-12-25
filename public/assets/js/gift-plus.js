/**
 * DilSeCraft Plus box in the gift buy box (India / ₹ only).
 *
 * Reads /plus/state (never cached, it depends on who is signed in) and shows:
 *  - member: "This gift is free / 50% off with Plus" (applied by itself);
 *  - offer:  a tick box to add Plus ₹99/year (and Unlimited for repeat buyers).
 *
 * The price itself is painted by gift-coupon.js from window.DilSeGiftPlus, and
 * the create-order request gets plus_join there. The server works the discount
 * out again, so nothing here is trusted.
 */
(function (w, d) {
  'use strict';
  if (w.__DILSE_IAP__) return;
  if (w.__GIFT_CURRENCY__ && w.__GIFT_CURRENCY__ !== 'INR') return;

  var URL_STATE = (w.__GIFT_PLUS_STATE__ || '/plus/state');
  var S = null;

  function $(id) { return d.getElementById(id); }
  function money(n) {
    n = Math.round(Number(n) * 100) / 100;
    return '₹' + (n % 1 === 0 ? n.toFixed(0) : n.toFixed(2));
  }
  function subtotal() {
    var api = w.DilSeGiftCouponApi;
    if (api && typeof api.currentSubtotal === 'function') {
      var n = Number(api.currentSubtotal());
      if (n > 0) return n;
    }
    return Number(w.__GIFT_BASE_PRICE__) || 149;
  }
  function halfOff(n) {
    return Math.min(Number(S.cap) || 100, Math.floor(n * (Number(S.pct) || 50) / 100));
  }
  function repaint() {
    if (typeof w.DilSeGiftCouponSync === 'function') {
      try { w.DilSeGiftCouponSync(); return; } catch (e) {}
    }
    if (w.DilSeGiftCouponApi && w.DilSeGiftCouponApi.sync) w.DilSeGiftCouponApi.sync(null);
  }

  function css() {
    if ($('gplusCss')) return;
    var st = d.createElement('style');
    st.id = 'gplusCss';
    st.textContent = ''
      + '.gplus{margin:0 0 14px;border-radius:18px;padding:14px 14px 12px;background:linear-gradient(135deg,#FFF4E2,#FCE4EC);border:1px solid #F1D9CF;color:#302A2C;font-size:14px;line-height:1.45}'
      + '.gplus__head{display:flex;gap:10px;align-items:flex-start}'
      + '.gplus__icon{flex:0 0 34px;height:34px;border-radius:50%;background:#302A2C;color:#FFD98A;display:grid;place-items:center;font-size:16px}'
      + '.gplus__title{margin:0;font-weight:700;font-size:15px}'
      + '.gplus__sub{margin:2px 0 0;color:#5E5254;font-size:13px}'
      + '.gplus__opt{display:flex;gap:10px;align-items:flex-start;margin-top:10px;padding:10px 12px;border-radius:14px;background:#FFFDF8;border:1.5px solid #EADBD2;cursor:pointer;-webkit-tap-highlight-color:transparent}'
      + '.gplus__opt.is-on{border-color:#302A2C;box-shadow:0 0 0 3px rgba(48,42,44,.08)}'
      + '.gplus__opt input{flex:0 0 auto;width:20px;height:20px;margin:1px 0 0;accent-color:#302A2C}'
      + '.gplus__opt b{display:block;font-size:14.5px}'
      + '.gplus__opt span{display:block;color:#5E5254;font-size:13px;margin-top:1px}'
      + '.gplus__bill{display:block;margin-top:6px;color:#302A2C;font-size:12.5px;font-weight:600}'
      + '.gplus__save{display:inline-block;font-style:normal;margin-top:5px;padding:2px 9px;border-radius:999px;background:#E3F3E6;color:#22663A;font-weight:700;font-size:12.5px}'
      + '.gplus__fine{margin:9px 2px 0;color:#7A6E70;font-size:12px}'
      + '.gplus__fine a{color:#302A2C;font-weight:600}'
      + '.gplus--member .gplus__save{margin-top:8px}'
      + '@media (prefers-color-scheme:dark){.gift-body--dark .gplus{background:#2B2426;border-color:#46393C;color:#F6EDEA}}';
    d.head.appendChild(st);
  }

  function place(box) {
    var buy = $('buyBox');
    if (!buy) return false;
    var coupon = $('giftCouponWrap');
    var grid = buy.querySelector(':scope > .gift-form-grid');
    if (coupon && coupon.parentNode === buy) buy.insertBefore(box, coupon);
    else if (grid) buy.insertBefore(box, grid);
    else {
      var btn = buy.querySelector('#buyBtn');
      if (btn && btn.parentNode) btn.parentNode.insertBefore(box, btn);
      else buy.appendChild(box);
    }
    return true;
  }

  function setPlus(on, join, kind, fee, label) {
    w.DilSeGiftPlus = on ? {
      applies: true,
      join: join || '',
      kind: kind,
      fee: fee || 0,
      pct: S.pct,
      cap: S.cap,
      label: label
    } : null;
    repaint();
  }

  function buildMember() {
    var box = d.createElement('div');
    box.className = 'gplus gplus--member';
    box.id = 'giftPlus';
    var kind = S.kind;
    var title, sub;
    if (kind === 'free') {
      title = 'This gift is free with ' + S.label;
      sub = S.freeLeft + ' free gift' + (S.freeLeft === 1 ? '' : 's') + ' left this month · valid until ' + S.until;
    } else if (kind === 'half') {
      title = S.pct + '% off with ' + S.label + ' (up to ' + money(S.cap) + ')';
      sub = S.halfLeft + ' Plus gift' + (S.halfLeft === 1 ? '' : 's') + ' left · valid until ' + S.until;
    } else {
      title = 'You have used your Plus gifts for now';
      sub = S.plan === 'unlimited' ? 'Your free gifts come back on the 1st of next month.' : 'Your Plus is valid until ' + S.until + '.';
    }
    box.innerHTML = '<div class="gplus__head"><span class="gplus__icon" aria-hidden="true"><i class="bi bi-stars"></i></span>'
      + '<div><p class="gplus__title"></p><p class="gplus__sub"></p><span class="gplus__save" hidden></span></div></div>';
    box.querySelector('.gplus__title').textContent = title;
    box.querySelector('.gplus__sub').textContent = sub;
    if (!place(box)) return;
    if (kind === 'free' || kind === 'half') {
      w.DilSeGiftPlusPainted = function (sub0, off) {
        var save = box.querySelector('.gplus__save');
        save.hidden = !(off > 0);
        save.textContent = 'You save ' + money(off);
      };
      setPlus(true, '', kind, 0, S.label);
    }
  }

  function option(id, title, line) {
    var lab = d.createElement('label');
    lab.className = 'gplus__opt';
    lab.innerHTML = '<input type="checkbox"><div><b></b><span></span><i class="gplus__save" hidden></i><small class="gplus__bill" hidden></small></div>';
    lab.querySelector('input').id = id;
    lab.querySelector('b').textContent = title;
    lab.querySelector('span').textContent = line;
    return lab;
  }

  function buildOffer() {
    var box = d.createElement('div');
    box.className = 'gplus';
    box.id = 'giftPlus';
    box.innerHTML = '<div class="gplus__head"><span class="gplus__icon" aria-hidden="true"><i class="bi bi-stars"></i></span>'
      + '<div><p class="gplus__title">Save on this gift with DilSeCraft Plus</p>'
      + '<p class="gplus__sub">One payment for a year. No auto-renew.</p></div></div>';
    var plus = option('giftPlusOn', 'Add DilSeCraft Plus, ' + money(S.fee) + '/year',
      'Get ' + S.pct + '% off this gift now, and on every gift you make for the next 12 months (up to ' + money(S.cap) + ' off each gift).');
    box.appendChild(plus);
    var unl = null;
    if (S.offerUnl) {
      unl = option('giftPlusUnl', 'Or go Unlimited, ' + money(S.feeUnl) + '/year',
        'This gift free, and ' + S.freeMonth + ' free gifts every month for 12 months.');
      box.appendChild(unl);
    }
    var fine = d.createElement('p');
    fine.className = 'gplus__fine';
    fine.innerHTML = '12 gifts a year · valid on your account · no auto-renew. '
      + '<a href="' + S.terms + '" target="_blank" rel="noopener">Terms</a> · '
      + '<a href="' + S.page + '" target="_blank" rel="noopener">What is Plus?</a>'
      + (S.signedIn ? '' : ' · Already a member? <a href="' + S.login + '">Sign in</a>');
    box.appendChild(fine);
    if (!place(box)) return;

    function bill(lab, giftNow, fee) {
      var el = lab.querySelector('.gplus__bill');
      var on = lab.querySelector('input').checked;
      el.hidden = !on;
      if (on) el.textContent = 'Gift ' + money(giftNow) + ' + Plus ' + money(fee) + ' = ' + money(giftNow + fee);
    }
    function paintSave() {
      var n = subtotal();
      var a = plus.querySelector('.gplus__save');
      a.hidden = false;
      a.textContent = 'You save ' + money(halfOff(n)) + ' today';
      bill(plus, n - halfOff(n), Number(S.fee) || 0);
      if (unl) {
        var b = unl.querySelector('.gplus__save');
        b.hidden = false;
        b.textContent = 'This gift: ' + money(n) + ' off';
        bill(unl, 0, Number(S.feeUnl) || 0);
      }
    }
    w.DilSeGiftPlusPainted = function () { paintSave(); };
    paintSave();

    function change(which) {
      var a = plus.querySelector('input');
      var b = unl ? unl.querySelector('input') : null;
      if (which === 'plus' && a.checked && b) b.checked = false;
      if (which === 'unl' && b && b.checked) a.checked = false;
      plus.classList.toggle('is-on', a.checked);
      if (unl) unl.classList.toggle('is-on', !!(b && b.checked));
      if (a.checked) setPlus(true, 'plus', 'half', S.fee, 'Plus');
      else if (b && b.checked) setPlus(true, 'unlimited', 'free', S.feeUnl, 'Plus Unlimited');
      else setPlus(false);
      paintSave();
    }
    plus.querySelector('input').addEventListener('change', function () { change('plus'); });
    if (unl) unl.querySelector('input').addEventListener('change', function () { change('unl'); });
  }

  function boot() {
    if (!$('buyBox') || $('giftPlus')) return;
    fetch(URL_STATE, { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || (j.mode !== 'member' && j.mode !== 'offer')) return;
        S = j;
        css();
        if (j.mode === 'member') buildMember();
        else buildOffer();
      })
      .catch(function () {});
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 50); });
  else setTimeout(boot, 50);
})(window, document);
