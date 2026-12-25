/**
 * DilSeCraft Android app — Shagun Wallet on gift checkout.
 *
 * Self-sufficient: reads the app bearer token from the cookie/URL, asks the
 * API for the live balance, injects a "Use Shagun Wallet" toggle, and stamps
 * wallet_amount + app_token onto the create-order request. The server caps and
 * debits the wallet, so the Razorpay amount comes back already reduced.
 */
(function (w, d) {
  'use strict';

  var nativeFetch = w.fetch ? w.fetch.bind(w) : null;

  function qs(name) {
    try {
      return new URLSearchParams(w.location.search).get(name) || '';
    } catch (e) {
      return '';
    }
  }

  function cookie(name) {
    var m = d.cookie.match(new RegExp('(?:^|; )' + name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }

  function appToken() {
    return qs('app_token') || cookie('dsc_app_token') || '';
  }

  var isApp = qs('app') === '1' || qs('from') === 'android' || qs('from') === 'ios' || !!appToken();
  var isIosApp = qs('from') === 'ios' || /DilSeCraft-iOS/i.test(navigator.userAgent || '');
  var TOKEN = appToken();

  var cfg = w.__APP_WALLET__ || { balance: 0, enabled: false };
  // Trust a query hint immediately so the box can show before the API responds.
  var hint = parseFloat(qs('wallet_balance') || '') || 0;
  if (hint > 0.009 && !(cfg.balance > 0.009)) {
    cfg.balance = hint;
    cfg.formatted = '₹' + Math.round(hint);
    cfg.enabled = true;
  }
  w.__APP_WALLET__ = cfg;

  // Always stamp the token onto create-order (even when balance is 0), so the
  // server can link the session and apply future wallet logic.
  patchFetch();

  if (!isApp) return;
  // Non-India iOS: StoreKit IAP — stamp token, never apply wallet.
  if (isIosApp && window.__DILSE_IAP__) {
    patchFetch();
    return;
  }

  function formatInr(n) {
    return '₹' + Math.max(0, Math.round(Number(n) || 0));
  }

  var walletPainting = false; // guard: ignore our own label mutations
  var walletActive = false;   // checkbox on + balance available
  var labelObserver = null;
  var lastPaint = '';         // the label HTML we wrote last

  /** Last ₹/$ number in a string. */
  function lastPrice(text) {
    var all = String(text || '').replace(/,/g, '').match(/[₹$]\s*(\d+(?:\.\d+)?)/g);
    if (!all || !all.length) return null;
    var m = all[all.length - 1].match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : null;
  }

  function basePrice() {
    var el = d.getElementById('buyBtnLabel');
    return el ? lastPrice(el.textContent) : null;
  }

  /**
   * The price BEFORE wallet, but AFTER coupon + add-ons — so wallet stacks the
   * same way the server does (coupon first, then wallet). Read from the coupon
   * layer when present so we never re-read our own wallet-reduced number.
   */
  function preWalletPrice() {
    var s = w.DilSeGiftCoupon;
    if (s && s.code && s.total != null && !isNaN(Number(s.total))) return Number(s.total);
    var api = w.DilSeGiftCouponApi;
    if (api && typeof api.currentSubtotal === 'function') {
      var n = Number(api.currentSubtotal());
      if (!isNaN(n) && n > 0) return n;
    }
    return basePrice();
  }

  function priceHtml(now, compare) {
    if (w.giftPriceHtml) return w.giftPriceHtml(now, compare);
    var out = '';
    if (compare && compare > now) out += '<del class="gift-price-was">' + formatInr(compare) + '</del> ';
    return out + '<span class="gift-price-now">' + formatInr(now) + '</span>';
  }

  function labelPrefix(el, fallback) {
    var raw = (el.textContent || '').trim();
    var i = raw.search(/[₹$]/);
    return (i > 0 ? raw.slice(0, i).trim() : '') || fallback;
  }

  /** The wallet is a way to pay, not a discount — so spell out the sum. */
  function paintNote(pre, apply, due) {
    var note = d.getElementById('buyPriceNote');
    if (!note) return;
    note.dataset.walletNote = '1';
    note.innerHTML = 'Gift price ' + formatInr(pre) + ' · Shagun Wallet −' + formatInr(apply)
      + ' · <strong>you pay ' + formatInr(due) + '</strong>'
      + (due <= 0.009 ? ' — your wallet covers it.' : '.');
  }

  /** Rewrite the buy button (sticky pay bar mirrors it automatically). */
  function applyWallet() {
    var cb = d.getElementById('appUseWallet');
    var label = d.getElementById('buyBtnLabel');
    if (!label || !walletActive || !cb || !cb.checked || !(cfg.balance > 0.009)) return;
    var pre = preWalletPrice();
    if (!(pre > 0)) return;
    var apply = Math.min(cfg.balance, pre);
    var due = Math.max(0, Math.round((pre - apply) * 100) / 100);
    walletPainting = true;
    try {
      // Only what is left to pay. Striking the real price through here made
      // it read as a discount (₹499 → ₹299 became ₹299 → ₹249), while the
      // "Unlock share link" title rightly kept the real price.
      label.innerHTML = labelPrefix(label, 'Buy for') + ' ' + priceHtml(due, 0);
      lastPaint = label.innerHTML;
      // MutationObserver reports after this function returns, when the guard
      // above is already off — so drop our own records now. Otherwise every
      // repaint queued another one and froze the page for any wallet balance.
      if (labelObserver) labelObserver.takeRecords();
    } finally {
      walletPainting = false;
    }
    paintNote(pre, apply, due);
  }

  /** Toggle off → let the coupon/page layer repaint the true pre-wallet price. */
  function restoreFromWallet() {
    var note = d.getElementById('buyPriceNote');
    if (note && note.dataset.walletNote === '1') note.dataset.walletNote = '';
    walletPainting = true;
    try {
      // The page's own repaint also rewrites the note, which still said the
      // wallet was applied; the coupon layer alone only fixes the button.
      if (typeof w.DilSeGiftCouponSync === 'function') w.DilSeGiftCouponSync();
      else if (w.DilSeGiftCouponApi && typeof w.DilSeGiftCouponApi.sync === 'function') w.DilSeGiftCouponApi.sync(null);
    } catch (e) {
    } finally {
      walletPainting = false;
    }
  }

  function watchLabel() {
    if (labelObserver || !w.MutationObserver) return;
    var label = d.getElementById('buyBtnLabel');
    if (!label) return;
    labelObserver = new w.MutationObserver(function () {
      if (walletPainting || !walletActive) return;
      if (label.innerHTML === lastPaint) return;   // still our own wallet price
      // Coupon / add-on repaint landed a pre-wallet price — stack wallet on top.
      applyWallet();
    });
    labelObserver.observe(label, { childList: true, characterData: true, subtree: true });
  }

  // The wallet holds rupees and the server only redeems it on ₹ orders. On a
  // $ checkout it used to take "20" off a $6.50 price and show "Free".
  function rupeeCheckout() {
    return !w.__GIFT_CURRENCY__ || w.__GIFT_CURRENCY__ === 'INR';
  }

  function inject() {
    if (!(cfg.balance > 0.009) || !rupeeCheckout()) return;
    var box = d.getElementById('buyBox');
    if (!box) return;
    if (!d.getElementById('appWalletBox')) {
      var el = d.createElement('label');
      el.id = 'appWalletBox';
      el.style.cssText = 'display:flex;gap:10px;align-items:flex-start;margin:12px 0;padding:12px 14px;border-radius:14px;background:rgba(233,69,122,.08);border:1px solid rgba(233,69,122,.25);font-size:14px;cursor:pointer;line-height:1.35';
      el.innerHTML = '<input type="checkbox" id="appUseWallet" checked style="margin-top:3px;flex-shrink:0">'
        + '<span><strong>Use Shagun Wallet (' + (cfg.formatted || formatInr(cfg.balance)) + ')</strong><br>'
        + '<small style="opacity:.8">Credits cut your pay amount. Leftover stays in wallet.</small></span>';
      box.insertBefore(el, box.firstChild);
      d.getElementById('appUseWallet').addEventListener('change', function () {
        walletActive = this.checked;
        if (this.checked) applyWallet(); else restoreFromWallet();
      });
    }
    walletActive = true;
    watchLabel();
    applyWallet();
  }

  function stamp(body) {
    if (!(body instanceof FormData)) return body;
    if (TOKEN) body.set('app_token', TOKEN);
    var cb = d.getElementById('appUseWallet');
    var use = !(isIosApp && window.__DILSE_IAP__) && (!cb || cb.checked) && cfg.balance > 0.009 && rupeeCheckout();
    if (use) {
      body.set('wallet_amount', String(cfg.balance));
      body.set('use_wallet', '1');
    } else {
      body.delete('wallet_amount');
      body.delete('use_wallet');
    }
    return body;
  }

  function patchFetch() {
    var orig = w.fetch;
    if (typeof orig !== 'function') return;
    w.fetch = function (input, init) {
      init = init || {};
      try {
        var u = typeof input === 'string' ? input : (input && input.url ? String(input.url) : '');
        if (u.indexOf('/create-order') !== -1 && init.body instanceof FormData) {
          init.body = stamp(init.body);
        }
      } catch (e) {}
      return orig.call(this, input, init);
    };
  }

  // Ask the API for the authoritative balance, then (re)inject with real value.
  function refreshBalance() {
    if (!TOKEN || !nativeFetch) { inject(); return; }
    nativeFetch(w.location.origin + '/api/v1/wallet', {
      headers: { Authorization: 'Bearer ' + TOKEN, Accept: 'application/json' },
      credentials: 'same-origin',
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.ok && data.wallet) {
          var bal = Number(data.wallet.balance) || 0;
          cfg.balance = bal;
          cfg.formatted = data.wallet.formatted || formatInr(bal);
          cfg.enabled = bal > 0.009;
          w.__APP_WALLET__ = cfg;
        }
        inject();
      })
      .catch(function () { inject(); });
  }

  function boot() {
    refreshBalance();
    // Buy box can render late (after preview step) — retry a few times.
    setTimeout(inject, 600);
    setTimeout(inject, 1500);
    setTimeout(inject, 3000);
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window, document);
