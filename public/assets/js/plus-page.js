/**
 * /plus — video language switch, and buying a plan on its own:
 * create order → our UPI page (dsc-pay.js) or Razorpay → verify.
 */
(function (w, d) {
  'use strict';
  var C = w.__PLUS__ || {};

  // video language buttons
  d.querySelectorAll('[data-plus-video]').forEach(function (box) {
    var v = box.querySelector('video');
    box.querySelectorAll('.plp-video__langs button').forEach(function (b) {
      b.addEventListener('click', function () {
        box.querySelectorAll('.plp-video__langs button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        var playing = v && !v.paused;
        v.src = b.getAttribute('data-src');
        if (playing) v.play().catch(function () {});
      });
    });
  });
  // only one video plays at a time
  d.querySelectorAll('[data-plus-video] video').forEach(function (v) {
    v.addEventListener('play', function () {
      d.querySelectorAll('[data-plus-video] video').forEach(function (o) { if (o !== v) o.pause(); });
    });
  });

  if (!C.canSell) return;
  var sheet = d.getElementById('plusSheet');
  var form = d.getElementById('plusForm');
  if (!sheet || !form) return;
  var plan = 'plus';

  function money(n) { n = Number(n) || 0; return '₹' + (n % 1 === 0 ? n.toFixed(0) : n.toFixed(2)); }
  function csrf() {
    var m = d.querySelector('meta[name="csrf-token"]');
    return m ? m.getAttribute('content') : '';
  }
  function err(msg, field) {
    var e = d.getElementById('plusErr');
    e.textContent = msg || '';
    e.hidden = !msg;
    ['plusName', 'plusEmail', 'plusPhone'].forEach(function (id) { d.getElementById(id).classList.remove('is-bad'); });
    var map = { name: 'plusName', email: 'plusEmail', phone: 'plusPhone' };
    if (field && map[field]) {
      var el = d.getElementById(map[field]);
      el.classList.add('is-bad');
      el.focus();
    }
  }
  function busy(on) { d.getElementById('plusPay').classList.toggle('is-busy', on); }

  function open(key) {
    plan = C.plans[key] ? key : 'plus';
    var p = C.plans[plan];
    d.getElementById('plusSheetTitle').textContent = p.label;
    d.getElementById('plusPay').textContent = 'Pay ' + money(p.price) + ' for 12 months';
    err('');
    sheet.hidden = false;
    d.documentElement.style.overflow = 'hidden';
    setTimeout(function () {
      var first = ['plusName', 'plusEmail', 'plusPhone'].map(function (id) { return d.getElementById(id); })
        .filter(function (el) { return !el.value.trim(); })[0];
      if (first) first.focus();
    }, 60);
  }
  function close() {
    sheet.hidden = true;
    d.documentElement.style.overflow = '';
    busy(false);
  }

  d.querySelectorAll('[data-plus-buy]').forEach(function (b) {
    b.addEventListener('click', function () { open(b.getAttribute('data-plus-buy')); });
  });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
  sheet.querySelectorAll('[data-plus-close]').forEach(function (b) { b.addEventListener('click', close); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) close(); });

  function post(url, fd) {
    fd.append('_csrf_token', csrf());
    return fetch(url, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) {
      return r.json().catch(function () { return { error: 'Something went wrong. Please try again.' }; });
    }).catch(function () { return { error: 'Check your internet and try again.' }; });
  }

  function verify(resp) {
    var fd = new FormData();
    fd.append('razorpay_order_id', resp.razorpay_order_id || '');
    fd.append('razorpay_payment_id', resp.razorpay_payment_id || '');
    fd.append('razorpay_signature', resp.razorpay_signature || '');
    busy(true);
    post(C.urls.verify, fd).then(function (j) {
      if (j && j.redirect) { w.location.href = j.redirect; return; }
      busy(false);
      err((j && j.error) || 'We couldn’t confirm the payment. If money was taken, check your email in a minute.');
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = d.getElementById('plusName').value.trim();
    var email = d.getElementById('plusEmail').value.trim();
    var phone = d.getElementById('plusPhone').value.trim();
    if (!name) return err('Please enter your name.', 'name');
    if (!email) return err('Add your email. Your receipt and Plus details come there.', 'email');
    if (!phone) return err('Add your WhatsApp number. You sign in with it to use Plus.', 'phone');
    if (!d.getElementById('plusAgree').checked) return err('Please read and accept the Plus terms first.');
    err('');
    var fd = new FormData();
    fd.append('plan', plan);
    fd.append('buyer_name', name);
    fd.append('buyer_email', email);
    fd.append('buyer_phone', phone);
    busy(true);
    post(C.urls.order, fd).then(function (j) {
      if (!j || !j.order_id) {
        busy(false);
        err((j && j.error) || 'The payment didn’t start. Please try again.', j && j.field);
        return;
      }
      var options = {
        key: j.key,
        order_id: j.order_id,
        amount: j.amount,
        price: j.price,
        currency: 'INR',
        name: 'DilSeCraft',
        description: j.description,
        prefill: { name: j.customer_name, email: j.customer_email, contact: j.customer_phone || '' },
        theme: { color: '#302A2C' },
        handler: verify,
        modal: { ondismiss: function () { busy(false); } },
        dscKicker: C.plans[plan].label,
        dscNotes: ['Active as soon as you pay', '12 months · no auto-renew'],
        dscUpiPaid: function (res) { w.location.href = (res && res.redirect) || '/plus?welcome=1'; }
      };
      close();
      if (w.dilseAppPay) {
        w.dilseAppPay.open(options);
        return;
      }
      var Std = w.__RazorpayStd || w.Razorpay;
      if (typeof Std !== 'function') {
        open(plan);
        err('Payment couldn’t load. Refresh the page and try again.');
        return;
      }
      Object.keys(options).forEach(function (k) { if (k.indexOf('dsc') === 0) delete options[k]; });
      new Std(w.dilseRazorpayOptions ? w.dilseRazorpayOptions(options) : options).open();
    });
  });

  if (C.start && C.plans[C.start]) open(C.start);
})(window, document);
