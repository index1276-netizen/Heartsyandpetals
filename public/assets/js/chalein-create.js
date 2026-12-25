/* Chalein? — one form, the phone preview follows live. */
(function (w, d) {
  'use strict';

  var C = w.__CHALEIN_MAKE__;
  var root = d.getElementById('chm');
  var form = d.getElementById('chmForm');
  if (!C || !root || !form) return;

  var frame = d.getElementById('chmFrame');
  var DRAFT = 'chalein_draft_v1';
  var EMOJIS = ['💌', '🍕', '🎡', '🏏', '🎤', '🍜', '🏖️', '🎨', '🌮', '🚗', '💃', '🍰'];

  var state = { plan: C.start || 'coffee', to: '', from: '', ask: '', emoji: '', when: [], place: '', line: '', photo: null, email: '', phone: '' };
  var lineTouched = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function el(tag, cls, html) {
    var e = d.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function light(hex) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    return ((n >> 16 & 255) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 160;
  }
  function plan() { return C.plans[state.plan] || C.plans.coffee; }
  function nameTo() { return state.to || 'unhe'; }

  function cardData() {
    var p = plan();
    var out = {};
    Object.keys(p).forEach(function (k) { out[k] = p[k]; });
    out.to = state.to || 'Riya';
    out.from = state.from || 'Aarav';
    if (state.plan === 'custom') {
      if (state.ask) out.ask = state.ask;
      if (state.emoji) out.emoji = state.emoji;
    }
    out.line = state.line || p.line;
    out.place = state.place;
    out.when = state.when.slice();
    out.photo = state.photo ? state.photo.url : null;
    return out;
  }

  var frameReady = false;
  function push() {
    var p = plan();
    var accent = p.accent && p.accent !== '#2B2420' ? p.accent : '#E5336D';
    root.style.setProperty('--c-accent', accent);
    root.style.setProperty('--c-on', light(accent) ? '#24121B' : '#FFFFFF');
    root.style.setProperty('--c-tint', accent);
    if (frameReady && frame.contentWindow) {
      frame.contentWindow.postMessage({ type: 'chalein:card', card: cardData() }, w.location.origin);
    }
    saveDraft();
  }
  w.addEventListener('message', function (ev) {
    if (ev.origin !== w.location.origin || !ev.data || ev.data.type !== 'chalein:ready') return;
    frameReady = true;
    push();
  });
  [].forEach.call(root.querySelectorAll('[data-screen]'), function (b) {
    b.addEventListener('click', function () {
      if (!frame.contentWindow) return;
      var screen = b.getAttribute('data-screen');
      frame.contentWindow.postMessage({ type: 'chalein:screen', screen: screen, card: screen === 'intro' ? cardData() : undefined }, w.location.origin);
    });
  });

  function saveDraft() {
    try { w.localStorage.setItem(DRAFT, JSON.stringify({ s: state, lineTouched: lineTouched, t: Date.now() })); } catch (e) {}
  }
  function loadDraft() {
    try {
      var raw = JSON.parse(w.localStorage.getItem(DRAFT) || 'null');
      if (!raw || !raw.s || Date.now() - (raw.t || 0) > 14 * 864e5) return;
      Object.keys(state).forEach(function (k) { if (raw.s[k] !== undefined) state[k] = raw.s[k]; });
      if (!C.plans[state.plan]) state.plan = 'coffee';
      if (!Array.isArray(state.when)) state.when = [];
      lineTouched = !!raw.lineTouched || !!state.line;
    } catch (e) {}
  }

  function field(title, hint) {
    var box = el('label', 'chm-field');
    box.appendChild(el('span', '', esc(title) + (hint ? '<small>' + esc(hint) + '</small>' : '')));
    return box;
  }

  function build() {
    form.innerHTML = '';

    var plans = el('div', 'chm-field');
    plans.appendChild(el('span', '', 'Plan<small>Card ka rang aur mood isi se aayega.</small>'));
    var grid = el('div', 'chm-plans');
    Object.keys(C.plans).forEach(function (key) {
      var p = C.plans[key];
      var b = el('button', 'chm-plan' + (key === state.plan ? ' is-on' : ''), (p.icon ? '<img class="chm-plan-ic" src="' + esc(p.icon) + '" alt="" width="52" height="52" loading="lazy" decoding="async">' : '<span>' + esc(p.emoji) + '</span>') + esc(p.label));
      b.type = 'button';
      b.style.setProperty('--p1', p.bg[0]);
      b.style.setProperty('--p2', p.bg[1]);
      b.style.setProperty('--p-ink', p.ink);
      b.addEventListener('click', function () {
        var prev = state.plan;
        state.plan = key;
        [].forEach.call(grid.children, function (c) { c.classList.toggle('is-on', c === b); });
        if (prev !== key && !lineTouched) {
          state.line = '';
          line.value = plan().line;
        }
        if (prev !== key) {
          state.ask = '';
          state.emoji = '';
          askIn.value = '';
        }
        custom.classList.toggle('is-off', key !== 'custom');
        push();
      });
      grid.appendChild(b);
    });
    plans.appendChild(grid);
    form.appendChild(plans);

    var custom = el('div', 'chm-field' + (state.plan === 'custom' ? '' : ' is-off'));
    custom.appendChild(el('span', '', 'Apna sawaal<small>Jaise “Golgappe khane chalein?”</small>'));
    var askIn = el('input', 'chm-in');
    askIn.maxLength = 90;
    askIn.placeholder = 'Golgappe khane chalein?';
    askIn.value = state.ask;
    askIn.addEventListener('input', function () { state.ask = askIn.value.trim(); push(); });
    custom.appendChild(askIn);
    var emos = el('div', 'chm-emojis');
    EMOJIS.forEach(function (x) {
      var b = el('button', state.emoji === x ? 'is-on' : '', x);
      b.type = 'button';
      b.addEventListener('click', function () {
        state.emoji = x;
        [].forEach.call(emos.children, function (c) { c.classList.toggle('is-on', c === b); });
        push();
      });
      emos.appendChild(b);
    });
    custom.appendChild(emos);
    form.appendChild(custom);

    var toBox = field('Unka naam', 'Card pe sabse upar aayega.');
    var toIn = el('input', 'chm-in');
    toIn.id = 'chmTo';
    toIn.maxLength = 40;
    toIn.placeholder = 'Riya';
    toIn.autocomplete = 'off';
    toIn.value = state.to;
    toIn.addEventListener('input', function () { state.to = toIn.value.trim(); push(); });
    toBox.appendChild(toIn);
    form.appendChild(toBox);

    var fromBox = field('Tumhara naam', 'Unhe pata ho kaun pooch raha hai.');
    var fromIn = el('input', 'chm-in');
    fromIn.id = 'chmFrom';
    fromIn.maxLength = 40;
    fromIn.placeholder = 'Aarav';
    fromIn.autocomplete = 'name';
    fromIn.value = state.from;
    fromIn.addEventListener('input', function () { state.from = fromIn.value.trim(); push(); });
    fromBox.appendChild(fromIn);
    form.appendChild(fromBox);

    var whenBox = field('Kab?', '2–3 options. Woh ek chun lenge. Khali chhodo toh woh khud batayenge.');
    var chips = el('div', 'chm-chips');
    var opts = C.when.slice();
    state.when.forEach(function (x) { if (opts.indexOf(x) < 0) opts.push(x); });
    function paintWhen() {
      chips.innerHTML = '';
      opts.forEach(function (x) {
        var b = el('button', 'chm-chip' + (state.when.indexOf(x) >= 0 ? ' is-on' : ''), esc(x));
        b.type = 'button';
        b.addEventListener('click', function () {
          var i = state.when.indexOf(x);
          if (i >= 0) state.when.splice(i, 1);
          else if (state.when.length < 3) state.when.push(x);
          paintWhen();
          push();
        });
        chips.appendChild(b);
      });
    }
    paintWhen();
    var whenRow = el('div', 'chm-row');
    var whenOwn = el('input', 'chm-in');
    whenOwn.maxLength = 40;
    whenOwn.placeholder = 'Apna — jaise Saturday 6 baje';
    var whenAdd = el('button', 'chm-go', '+ Add');
    whenAdd.type = 'button';
    function addWhen() {
      var v = whenOwn.value.trim();
      if (!v) return;
      if (opts.indexOf(v) < 0) opts.push(v);
      if (state.when.indexOf(v) < 0 && state.when.length < 3) state.when.push(v);
      whenOwn.value = '';
      paintWhen();
      push();
    }
    whenAdd.addEventListener('click', addWhen);
    whenOwn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addWhen(); } });
    whenRow.appendChild(whenOwn);
    whenRow.appendChild(whenAdd);
    whenBox.appendChild(chips);
    whenBox.appendChild(whenRow);
    form.appendChild(whenBox);

    var placeBox = field('Kahan?', 'Optional — jaise Blue Tokai ya Marine Drive.');
    var placeIn = el('input', 'chm-in');
    placeIn.maxLength = 70;
    placeIn.placeholder = 'Marine Drive';
    placeIn.value = state.place;
    placeIn.addEventListener('input', function () { state.place = placeIn.value.trim(); push(); });
    placeBox.appendChild(placeIn);
    form.appendChild(placeBox);

    var lineBox = field('Dil ki baat', 'Humne likh di hai — chaaho toh badlo.');
    var line = el('textarea', 'chm-in');
    line.rows = 3;
    line.maxLength = 280;
    line.value = state.line || plan().line;
    line.addEventListener('input', function () { state.line = line.value.trim(); lineTouched = true; push(); });
    var sugs = el('div', 'chm-sugs');
    function paintSugs() {
      sugs.innerHTML = '';
      [plan().line, 'Bas ek shaam, tumhare saath.', 'Kab se poochna tha, aaj himmat ki 🙈', 'Mana mat karna, warna main udaas ho jaunga 🥺'].forEach(function (s) {
        var b = el('button', '', esc(s));
        b.type = 'button';
        b.addEventListener('click', function () { line.value = s; state.line = s; lineTouched = true; push(); });
        sugs.appendChild(b);
      });
    }
    paintSugs();
    var oldPlanClick = grid.querySelector('.is-on');
    if (oldPlanClick) {
      /* suggestions refresh when the plan changes — hook after the click above */
    }
    grid.addEventListener('click', paintSugs);
    lineBox.appendChild(line);
    lineBox.appendChild(sugs);
    form.appendChild(lineBox);

    var photoBox = field('Photo', 'Optional. Sirf woh dekhenge.');
    var photoRow = el('div', 'chm-photo');
    var photoImg = el('img');
    photoImg.alt = '';
    photoImg.hidden = !state.photo;
    if (state.photo) photoImg.src = state.photo.url;
    var up = el('label', 'chm-go chm-upload', '<span>' + (state.photo ? 'Badlo' : 'Photo chuno') + '</span>');
    up.style.display = 'inline-grid';
    up.style.placeItems = 'center';
    var file = el('input');
    file.type = 'file';
    file.accept = 'image/jpeg,image/png,image/webp';
    up.appendChild(file);
    var photoMsg = el('span', 'chm-hint');
    var clear = el('button', 'chm-skip', 'Hatao');
    clear.type = 'button';
    clear.hidden = !state.photo;
    file.addEventListener('change', function () {
      if (!file.files || !file.files[0]) return;
      var fd = new FormData();
      fd.append('photo', file.files[0]);
      photoMsg.textContent = 'Upload ho rahi hai…';
      post(C.urls.upload, fd).then(function (j) {
        if (j && j.ok) {
          state.photo = { path: j.path, url: j.url };
          photoImg.src = j.url;
          photoImg.hidden = false;
          clear.hidden = false;
          up.querySelector('span').textContent = 'Badlo';
          photoMsg.textContent = '';
          push();
        } else {
          photoMsg.textContent = (j && j.error) || 'The upload didn’t work.';
        }
      });
    });
    clear.addEventListener('click', function () {
      state.photo = null;
      photoImg.hidden = true;
      clear.hidden = true;
      up.querySelector('span').textContent = 'Photo chuno';
      file.value = '';
      push();
    });
    photoRow.appendChild(photoImg);
    photoRow.appendChild(up);
    photoRow.appendChild(clear);
    photoBox.appendChild(photoRow);
    photoBox.appendChild(photoMsg);
    form.appendChild(photoBox);

    var payBox = el('div', 'chm-field chm-pay');
    if (C.iap) {
      payBox.appendChild(el('p', 'chm-fine', 'Chalein? abhi dilsecraft.com par banta hai. Safari/Chrome me dilsecraft.com/chalein kholo — tumhara card wahin save milega.'));
    } else {
      payBox.innerHTML =
        '<span>Payment<small>Link aur jawab email aur WhatsApp dono pe aayega.</small></span>' +
        '<label><span>Tumhara email</span><input class="chm-in" id="chmEmail" type="email" autocomplete="email" maxlength="190" placeholder="tum@gmail.com"></label>' +
        '<label><span>WhatsApp <small>(zaroori)</small></span><input class="chm-in" id="chmPhone" type="tel" autocomplete="tel" maxlength="20" placeholder="' + (C.inr ? '98765 43210' : '+1 415 555 0100') + '"></label>' +
        '<p class="chm-err" id="chmErr" hidden></p>' +
        '<button type="button" class="chm-pay__btn" id="chmPay">' + esc(C.price) + ' me link banao 💌</button>' +
        '<p class="chm-fine">Secure payment · any UPI app, cards, net banking</p>';
      var email = payBox.querySelector('#chmEmail');
      var phoneIn = payBox.querySelector('#chmPhone');
      email.value = state.email || C.email || '';
      phoneIn.value = state.phone || C.phone || '';
      email.addEventListener('input', function () { state.email = email.value.trim(); saveDraft(); });
      phoneIn.addEventListener('input', function () { state.phone = phoneIn.value.trim(); saveDraft(); });
      payBox.querySelector('#chmPay').addEventListener('click', pay);
      if (w.dilsePayPicker) w.dilsePayPicker(payBox.querySelector('#chmPay'), { currency: w.__GIFT_CURRENCY__ });
    }
    form.appendChild(payBox);
  }

  function csrf() {
    var m = d.querySelector('meta[name="csrf-token"]');
    return (m && m.getAttribute('content')) || '';
  }
  function post(url, fd) {
    fd.append('_csrf_token', csrf());
    return fetch(url, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) {
      return r.json().catch(function () { return { error: 'Something went wrong. Please try again.' }; });
    }).catch(function () { return { error: 'Check your internet and try again.' }; });
  }
  function showErr(msg) {
    var e = d.getElementById('chmErr');
    if (!e) return;
    e.textContent = msg || '';
    e.hidden = !msg;
    if (msg) e.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function busy(on) {
    var b = d.getElementById('chmPay');
    if (b) b.classList.toggle('is-busy', on);
  }
  function done(url) {
    try { w.localStorage.removeItem(DRAFT); } catch (e) {}
    w.location.href = url;
  }
  function verify(resp) {
    var fd = new FormData();
    fd.append('razorpay_order_id', resp.razorpay_order_id || '');
    fd.append('razorpay_payment_id', resp.razorpay_payment_id || '');
    fd.append('razorpay_signature', resp.razorpay_signature || '');
    busy(true);
    post(C.urls.verify, fd).then(function (j) {
      if (j && j.redirect) return done(j.redirect);
      busy(false);
      showErr((j && j.error) || 'We couldn’t confirm the payment. If money was taken, check your email in a minute.');
    });
  }
  function pay() {
    showErr('');
    var email = d.getElementById('chmEmail');
    var phoneIn = d.getElementById('chmPhone');
    if (state.plan === 'custom' && !state.ask) {
      showErr('Write your question.');
      var ask = form.querySelector('input[placeholder^="Golgappe"]');
      if (ask) ask.focus();
      return;
    }
    if (!state.to) {
      showErr('Write their name.');
      d.getElementById('chmTo').focus();
      return;
    }
    if (!state.from) {
      showErr('Write your name.');
      d.getElementById('chmFrom').focus();
      return;
    }
    if (!email.value.trim()) {
      showErr('Add your email. The link and their answer come there.');
      email.focus();
      return;
    }
    if (!phoneIn.value.trim()) {
      showErr('WhatsApp number zaroori hai — link aur unka jawab yahin bhi aayega.');
      phoneIn.focus();
      return;
    }
    var fd = new FormData();
    ['plan', 'to', 'from', 'ask', 'line', 'place', 'emoji'].forEach(function (k) { fd.append('card[' + k + ']', state[k] || ''); });
    if (!state.line) fd.set('card[line]', plan().line);
    state.when.forEach(function (x) { fd.append('card[when][]', x); });
    if (state.photo) fd.append('photo', state.photo.path);
    fd.append('buyer_name', state.from);
    fd.append('buyer_email', email.value.trim());
    fd.append('buyer_phone', phoneIn.value.trim());
    busy(true);
    post(C.urls.order, fd).then(function (j) {
      if (!j || !j.order_id) {
        busy(false);
        showErr((j && j.error) || 'The payment didn’t start. Please try again.');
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
        dscKicker: 'Chalein? 💌',
        dscNotes: ['Pay karte hi tumhara link ready', 'Unka jawab email aur WhatsApp pe aayega'],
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
        showErr('Payment couldn’t load. Refresh the page and try again.');
        return;
      }
      Object.keys(options).forEach(function (k) { if (k.indexOf('dsc') === 0) delete options[k]; });
      var rzp = new Std(w.dilseRazorpayOptions ? w.dilseRazorpayOptions(options) : options);
      if (w.dilsePayPal && w.dilsePayPal.should(options)) { busy(false); w.dilsePayPal.open(options, function () { rzp.open(); }); return; }
      rzp.open();
    });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); pay(); });
  loadDraft();
  var qp = new URLSearchParams(w.location.search).get('plan');
  if (qp && C.plans[qp]) state.plan = qp;
  build();
  push();
})(window, document);
