/* DilSeCraft helper bot widget — talks to /support/bot/* (App\SupportBot). */
(function (w, d) {
  'use strict';
  var cfg = w.__DSB__ || {};
  var root = d.getElementById('dsb');
  if (!root || !cfg.base) return;

  var KEY = 'dsc_bot_c';
  var fab = root.querySelector('.dsb__fab');
  var panel = root.querySelector('.dsb__panel');
  var log = root.querySelector('.dsb__log');
  var statusEl = root.querySelector('.dsb__status');
  var statusIdle = statusEl ? statusEl.textContent : '';
  var wakeT = 0;
  var motionPreference = w.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = motionPreference.matches;
  var form = root.querySelector('.dsb__form');
  var input = root.querySelector('.dsb__in');
  var send = root.querySelector('.dsb__send');
  var token = '';
  var lastId = 0;
  var loaded = false;
  var busy = false;
  var human = false;
  var pollTimer = null;
  var aiWait = false; // the local AI is still writing an answer (it takes ~20-60 s)

  try { token = localStorage.getItem(KEY) || ''; } catch (e) {}

  /* ---------- rendering ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function md(s) {
    var h = esc(s);
    h = h.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)/g, function (_, t, u) {
      var ext = /^https?:/.test(u) && u.indexOf(location.host) < 0;
      return '<a href="' + u + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + t + '</a>';
    });
    h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/~~([^~]+)~~/g, '<s>$1</s>');
    return h.replace(/\n/g, '<br>');
  }
  function el(tag, cls, html) {
    var x = d.createElement(tag);
    if (cls) x.className = cls;
    if (html != null) x.innerHTML = html;
    return x;
  }
  function scroll() { log.scrollTop = root.classList.contains('is-start') ? 0 : log.scrollHeight; }

  var ICONS = {
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5zm4.3 11.5c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.7.9-.3.2-.5.1a6.4 6.4 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.8 2c0 1.2.9 2.3 1 2.5s1.7 2.6 4.1 3.6c1.5.7 2.1.7 2.9.6.5-.1 1.4-.6 1.6-1.1s.2-1 .1-1.1-.2-.2-.4-.3z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>'
  };
  var CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function setBusy(on) {
    root.classList.toggle('is-busy', !!on);
    if (statusEl) statusEl.textContent = on ? (cfg.name || 'Anvi') + ' is writing…' : statusIdle;
  }

  function card(c, i) {
    var a = el('article', 'dsb__card');
    a.style.setProperty('--i', String(i || 0));
    a.innerHTML = (c.thumb ? '<span class="dsb__card-img"><img src="' + esc(c.thumb) + '" alt="" loading="lazy"></span>' : '')
      + '<div class="dsb__card-b">' + (c.parent ? '<small class="dsb__parent">' + esc(c.parent) + '</small>' : '') + '<h3>' + esc(c.title) + '</h3>'
      + (c.desc ? '<p>' + esc(c.desc) + '</p>' : '')
      + '<div class="dsb__price">' + esc(c.price) + (c.mrp ? '<s>' + esc(c.mrp) + '</s>' : '') + '</div>'
      + '<div class="dsb__card-a">' + (c.demo ? '<a class="dsb__try" href="' + esc(c.demo) + '" target="_blank" rel="noopener">Try it</a>' : '')
      + '<a class="dsb__make" href="' + esc(c.href) + '">Make it</a></div></div>';
    return a;
  }

  var quickIcons = {
    '🎂': 'M3 20h18M4 20V10h16v10M4 14q2 3 4 0 2 3 4 0 2 3 4 0 2 3 4 0M8 10V7m4 3V6m4 4V7M12 3V2',
    '💕': 'M12 20 4 12C-2 5 8 1 12 7c4-6 14-2 8 5Z',
    '💙': 'M12 20 4 12C-2 5 8 1 12 7c4-6 14-2 8 5Z',
    '💰': 'M6 4h13M6 8h13M9 4c7 0 7 9 0 9H6l8 8',
    '✨': 'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6',
    '🔗': 'm9 15 6-6m-3-2 3-3a4 4 0 0 1 6 6l-3 3M6 11l-3 3a4 4 0 0 0 6 6l3-3'
  };
  function quickLabel(button, text) {
    var prefix = Array.from(text)[0];
    var icon = prefix === '📩' ? ICONS.instagram : '';
    if (quickIcons[prefix]) icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + quickIcons[prefix] + '"/></svg>';
    if (icon) button.appendChild(el('span', 'dsb__symbol', icon));
    button.appendChild(d.createTextNode(icon ? text.slice(prefix.length).trim() : text));
  }
  var lastRole = '';
  function addParts(role, parts, starters) {
    (parts || []).forEach(function (p) {
      if (p.type === 'text' && p.text) {
        var m = el('div', 'dsb__msg dsb__msg--' + role, (role === 'agent' ? '<span class="dsb__tag">DilSeCraft team</span>' : '') + md(p.text));
        var row = el('div', 'dsb__row dsb__row--' + role + (lastRole === role ? ' dsb__row--follow' : ''));
        if (role !== 'user') {
          var av = el('img', 'dsb__mini');
          av.src = cfg.avatar || '';
          av.alt = '';
          row.appendChild(av);
        }
        row.appendChild(m);
        log.appendChild(row);
        lastRole = role;
      } else if (p.type === 'cards' && p.items && p.items.length) {
        var row = el('div', 'dsb__cards');
        p.items.forEach(function (c, i) { row.appendChild(card(c, i)); });
        log.appendChild(row);
        lastRole = '';
      } else if (p.type === 'link' && p.href) {
        var lrow = el('div', 'dsb__links');
        var a = el('a', 'dsb__wa' + (p.icon === 'whatsapp' ? '' : ' dsb__wa--ig'), (ICONS[p.icon] || '') + esc(p.label || 'Open'));
        a.href = p.href;
        a.target = '_blank';
        a.rel = 'noopener';
        lrow.appendChild(a);
        log.appendChild(lrow);
        lastRole = '';
      } else if (p.type === 'coupon' && p.code) {
        var exp = Number(p.expires || 0) * 1000;
        var live = !exp || exp > Date.now();
        var box = el('div', 'dsb__coupon' + (live ? '' : ' is-over'),
          '<span class="dsb__coupon-pct">' + esc(p.pct) + '% OFF</span>'
          + '<code class="dsb__coupon-code">' + esc(p.code) + '</code>'
          + '<small>' + (live ? 'Valid till ' + esc(p.until || '') + ' · one use' : 'Expired') + '</small>'
          + (live ? '<button type="button" class="dsb__coupon-copy">Copy code</button>' : ''));
        var cb = box.querySelector('.dsb__coupon-copy');
        if (cb) {
          cb.addEventListener('click', function () {
            var done = function () { cb.textContent = 'Copied ✓'; cb.classList.add('is-done'); };
            try { navigator.clipboard.writeText(p.code).then(done, done); } catch (e) { done(); }
          });
        }
        if (live) {
          try { localStorage.setItem('dsc_bot_coupon', JSON.stringify({ code: p.code, exp: exp })); } catch (e) {}
        }
        log.appendChild(box);
        lastRole = '';
      } else if (p.type === 'chips' && p.items && p.items.length) {
        var chips = el('div', starters ? 'dsb__chips dsb__starters' : 'dsb__chips');
        p.items.forEach(function (t, i) {
          var b = el('button', 'dsb__chip');
          b.type = 'button';
          if (starters) quickLabel(b, t);
          else b.textContent = t;
          b.style.setProperty('--i', String(i));
          b.addEventListener('click', function () {
            if (busy || chips.classList.contains('is-leaving')) return;
            chips.classList.add('is-leaving');
            setTimeout(function () { chips.remove(); }, reduced ? 0 : 240);
            ask(t.replace(/^[^\p{L}\p{N}]+/u, '').trim() || t);
          });
          chips.appendChild(b);
        });
        log.appendChild(chips);
      }
    });
  }
  function addMessages(list) {
    (list || []).forEach(function (m) {
      if (m.id && m.id <= lastId) return;
      if (m.id) lastId = m.id;
      addParts(m.role, m.parts);
    });
    // only the newest chips stay tappable
    var all = log.querySelectorAll('.dsb__chips');
    for (var i = 0; i < all.length - 1; i++) all[i].remove();
    scroll();
  }
  function typing(on, note) {
    var t = log.querySelector('.dsb__typing');
    if (on && t && note && !t.closest('.dsb__typing-row').querySelector('.dsb__think')) { t.closest('.dsb__typing-row').remove(); t = null; }
    if (on && t && t.closest('.dsb__typing-row') !== log.lastElementChild) { log.appendChild(t.closest('.dsb__typing-row')); scroll(); }
    if (on && !t) {
      var row = el('div', 'dsb__row dsb__typing-row');
      row.innerHTML = '<img class="dsb__mini" src="' + esc(cfg.avatar || '') + '" alt=""><div class="dsb__typing-wrap"><div class="dsb__typing" role="img" aria-label="' + esc(cfg.name || 'Anvi') + ' is writing">'
        + '<span></span><span></span><span></span></div>'
        + (note ? '<div class="dsb__think">' + esc(note) + '</div>' : '') + '</div>';
      log.appendChild(row);
      scroll();
    }
    if (!on && t) t.closest('.dsb__typing-row').remove();
    setBusy(on);
  }
  function thinking(on) {
    aiWait = on;
    if (on) typing(true, 'Thinking it through — this can take a few seconds…');
    else typing(false);
  }

  /* ---------- the gift editor: Anvi reads its fields and fills them ---------- */
  // Only inside the full-screen editor (studio) or an old-style builder that is on screen.
  var builderEl = d.getElementById('giftBuilder');
  var refs = {};
  function inEditor() {
    if (!builderEl) return false;
    if (d.documentElement.classList.contains('gs-on')) return true;
    return !d.querySelector('.gd') && builderEl.getClientRects().length > 0;
  }
  function squash(s) { return String(s || '').replace(/\s+/g, ' ').replace(/\s*\b(live|free|optional)\s*$/i, '').trim(); }
  function shown(e) {
    for (var n = e; n && n !== builderEl.parentNode; n = n.parentElement) {
      if (n.tagName === 'DETAILS' || n.tagName === 'SUMMARY') continue;
      if (w.getComputedStyle(n).display === 'none') return false;
    }
    return true;
  }
  function labelOf(e) {
    var t = '';
    if (e.id) { var l = d.querySelector('label[for="' + (w.CSS && CSS.escape ? CSS.escape(e.id) : e.id) + '"]'); if (l) t = l.textContent; }
    if (!t && e.type !== 'radio' && e.type !== 'checkbox') { var l2 = e.closest('label'); if (l2) t = l2.textContent; }
    if (!t) { var f = e.closest('.gift-field, .gift-form-grid > div, .form-group'); var l3 = f && f.querySelector('label, .gift-label, .form-label'); if (l3) t = l3.textContent; }
    return squash(t || e.getAttribute('aria-label') || e.getAttribute('title') || '').slice(0, 90);
  }
  function stepOf(e) {
    var acc = e.closest('details.gift-acc');
    var s = acc && acc.querySelector(':scope > summary .gift-acc-txt strong');
    if (!s) return '';
    var c = s.cloneNode(true);
    c.querySelectorAll('.gs-price-tag').forEach(function (x) { x.remove(); });
    return squash(c.textContent).slice(0, 60);
  }
  function collectBuilder() {
    refs = {};
    var fields = [], groups = {}, n = 0, size = 0;
    var skip = 'input[type=file], input[type=hidden], input[type=password], input[type=email], input[type=tel], input[type=submit], input[type=button], input[type=range], input[type=color], [readonly], [disabled]';
    builderEl.querySelectorAll('input, textarea, select').forEach(function (e) {
      if (n >= 110 || size > 30000 || e.matches(skip) || e.closest('#buyBox, .gift-buy-box, #stepBuy, #dsb') || !shown(e)) return;
      var kind = e.tagName === 'TEXTAREA' ? 'textarea' : e.tagName === 'SELECT' ? 'select' : (e.type === 'number' || e.type === 'date' || e.type === 'radio' || e.type === 'checkbox') ? e.type : 'text';
      if (kind === 'radio') {
        if (!e.name) return;
        var g = groups[e.name];
        var optLabel = squash((e.closest('label') || {}).textContent || e.getAttribute('aria-label') || e.value).slice(0, 60);
        if (g) { g.def.options.push({ value: e.value, label: optLabel }); if (e.checked) g.def.value = e.value; return; }
        var ref = 'f' + (n++);
        g = groups[e.name] = { def: { ref: ref, kind: 'radio', label: stepOf(e) || squash(e.name), step: stepOf(e), value: e.checked ? e.value : '', options: [{ value: e.value, label: optLabel }] } };
        refs[ref] = { radio: e.name };
        fields.push(g.def);
        return;
      }
      var label = labelOf(e);
      if (kind === 'checkbox' && !label) return;
      var ref2 = 'f' + (n++);
      var def = { ref: ref2, kind: kind, label: label, step: stepOf(e), value: kind === 'checkbox' ? (e.checked ? 'true' : 'false') : String(e.value || '').slice(0, 1500), hint: squash(e.placeholder || '').slice(0, 80), max: e.maxLength > 0 ? e.maxLength : 0 };
      if (kind === 'select') def.options = Array.prototype.slice.call(e.options, 0, 30).map(function (o) { return { value: o.value, label: squash(o.textContent).slice(0, 60) }; });
      refs[ref2] = { el: e };
      size += def.value.length + 80;
      fields.push(def);
    });
    if (!fields.length) return '';
    var look = d.querySelector('.gift-variety.is-active strong, .gift-variety.is-active');
    var titleEl = d.querySelector('.gs-title, .gift-title, h1');
    return JSON.stringify({
      gift: { title: squash(titleEl && titleEl.textContent).slice(0, 80), look: squash(look && look.textContent).slice(0, 60), path: String(w.__GIFT_PATH__ || location.pathname).slice(0, 120) },
      fields: fields
    });
  }
  function fire(e, type) { e.dispatchEvent(new Event(type, { bubbles: true })); }
  function setField(ref, value) {
    var r = refs[ref];
    if (!r) return null;
    if (r.radio) {
      var all = builderEl.querySelectorAll('input[type=radio]');
      var was = '', target = null;
      for (var i = 0; i < all.length; i++) {
        if (all[i].name !== r.radio) continue;
        if (all[i].checked) was = all[i].value;
        if (all[i].value === value) target = all[i];
      }
      if (!target) return null;
      if (!target.checked) target.click();
      return { ref: ref, old: was, el: target };
    }
    var e = r.el;
    if (!e || !e.isConnected) return null;
    if (e.type === 'checkbox') {
      var want = value === 'true';
      var old = e.checked ? 'true' : 'false';
      if (e.checked !== want) e.click();
      return { ref: ref, old: old, el: e };
    }
    var prev = e.value;
    e.value = value;
    fire(e, 'input');
    fire(e, 'change');
    return { ref: ref, old: prev, el: e };
  }
  function showField(e) {
    if (!e) return;
    // open every step around it (the studio closes the others and turns the preview to that screen)
    var chain = [];
    for (var n = e.parentElement; n && n !== builderEl; n = n.parentElement) if (n.tagName === 'DETAILS') chain.unshift(n);
    chain.forEach(function (x) { if (!x.open) x.open = true; });
    setTimeout(function () {
      try { e.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { e.scrollIntoView(); }
    }, 180);
  }
  function glow(list) {
    list.forEach(function (c) {
      var t = c.el.type === 'radio' || c.el.type === 'checkbox' ? (c.el.closest('label') || c.el) : c.el;
      t.classList.remove('dsb-filled');
      void t.offsetWidth;
      t.classList.add('dsb-filled');
      setTimeout(function () { t.classList.remove('dsb-filled'); }, 2600);
    });
  }
  function applyFill(p) {
    var done = [];
    (p.items || []).forEach(function (it) { var c = setField(it.ref, String(it.value)); if (c) done.push(c); });
    var target = p.open && refs[p.open] ? (refs[p.open].el || builderEl.querySelector('input[type=radio][name="' + refs[p.open].radio + '"]')) : (done[0] && done[0].el);
    var phone = w.matchMedia('(max-width: 560px)').matches;
    if (!done.length && !target) return;
    if (done.length) glow(done);
    var bar = el('div', 'dsb__fillbar');
    if (done.length) bar.appendChild(el('span', 'dsb__filled-n', CHECK + 'Filled ' + done.length + (done.length === 1 ? ' field' : ' fields')));
    var look = el('button', 'dsb__chip', done.length ? 'Show me' : 'Show me where');
    look.type = 'button';
    look.addEventListener('click', function () { if (phone) setOpen(false); showField(target); if (done.length) glow(done); });
    bar.appendChild(look);
    if (done.length) {
      var undo = el('button', 'dsb__chip dsb__undo', '↶ Undo');
      undo.type = 'button';
      undo.addEventListener('click', function () {
        done.slice().reverse().forEach(function (c) { setField(c.ref, c.old); });
        glow(done);
        bar.innerHTML = '';
        bar.appendChild(el('span', 'dsb__filled-n', '↶ Put back as it was'));
      });
      bar.appendChild(undo);
    }
    log.appendChild(bar);
    scroll();
    // on a big screen the editor is beside the chat: show it straight away
    if (!phone) showField(target);
  }

  /* ---------- first visit and saved conversations ---------- */
  // Decorative effects live outside the message log, so they never affect
  // scroll position, focus or screen-reader announcements.
  var motionButton = root.querySelector('.dsb__motion');
  var paused = false;
  var endOpening;
  try { paused = localStorage.getItem('dsc_anvi_pause') === '1'; } catch (e) {}
  function stopShow() {
    clearTimeout(endOpening);
    root.classList.remove('is-returning', 'is-opening', 'is-launching');
    root.querySelectorAll('.dsb__fx,.dsb__flyout').forEach(function (fx) { fx.remove(); });
  }
  function syncMotion() {
    reduced = paused || motionPreference.matches;
    if (reduced) stopShow();
    root.classList.toggle('is-still', reduced);
    if (motionButton) {
      motionButton.title = reduced ? 'Play animations' : 'Pause animations';
      motionButton.setAttribute('aria-label', motionButton.title);
    }
  }
  syncMotion();
  if (motionPreference.addEventListener) motionPreference.addEventListener('change', syncMotion);
  if (motionButton) motionButton.addEventListener('click', function () {
    paused = !paused;
    try { localStorage.setItem('dsc_anvi_pause', paused ? '1' : '0'); } catch (e) {}
    syncMotion();
    if (!reduced) playOpening();
  });

  function playOpening() {
    if (reduced) return;
    stopShow();
    var brand = panel.querySelector('.dsb__brand');
    panel.style.setProperty('--dsb-arrival-x', (panel.clientWidth / 2 - brand.offsetLeft - brand.offsetWidth / 2) + 'px');
    panel.style.setProperty('--dsb-arrival-y', Math.min(138, panel.clientHeight * .22) + 'px');
    root.classList.add(root.classList.contains('is-start') ? 'is-opening' : 'is-returning');
    endOpening = setTimeout(stopShow, 2600);
  }
  function point(target, host) {
    var box = target.getBoundingClientRect(), origin = host.getBoundingClientRect();
    return { x:box.left + box.width / 2 - origin.left, y:box.top + box.height / 2 - origin.top };
  }
  function burst(target, small) {
    if (reduced || !target.animate || !target.getClientRects().length) return;
    var host = fab.contains(target) ? fab : panel;
    var pos = point(target, host);
    var fx = el('span', 'dsb__fx');
    fx.setAttribute('aria-hidden','true');
    fx.style.left = pos.x + 'px';
    fx.style.top = pos.y + 'px';
    var palette = ['#e74064','#f1a229','#fe816d','#c53463','#f7b13a','#57ad98'];
    var count = small ? 13 : 34;
    var radius = small ? 68 : Math.min(175, panel.clientWidth * .43);
    for (var i=0; i<count; i++) {
      var bit = el('i');
      bit.textContent = i%3 === 0 ? '♥' : i%3 === 1 ? '✦' : '';
      bit.style.color = palette[(i + Math.floor(i/3)) % palette.length];
      bit.style.fontSize = (small ? 11 : 14) + i%9 + 'px';
      fx.appendChild(bit);
      var angle = 2 * Math.PI * i / count;
      var speed = radius * (.55 + Math.random() * .55);
      var x = Math.cos(angle) * speed;
      var y = Math.sin(angle) * speed * .66 - radius * .24;
      bit.animate([
        {transform:'scale(.15)', opacity:0},
        {opacity:1, offset:.1},
        {transform:'translate('+x+'px,'+y+'px) rotate('+(x*.55)+'deg)', opacity:1, offset:.52},
        {transform:'translate('+(x*1.18)+'px,'+(y+radius*.61)+'px) rotate('+(x*1.45)+'deg) scale(.55)', opacity:0}
      ], {duration:840 + (i%7)*70, delay:(i%5)*27, easing:'cubic-bezier(.24,.61,.34,1)', fill:'both'});
    }
    host.appendChild(fx);
    setTimeout(function () { fx.remove(); }, 1450);
  }
  root.addEventListener('animationstart', function (event) {
    if (event.animationName === 'anviLid') {
      var box = event.target.closest('.dsb__unbox');
      if (box) burst(box, fab.contains(box));
    }
  });
  log.addEventListener('click', function (event) {
    var portrait = event.target.closest('.dsb__portrait');
    if (!portrait || reduced || !portrait.animate) return;
    burst(portrait, false);
    portrait.animate([{transform:'scale(.9)'},{transform:'rotate(-12deg) scale(1.14)'},{transform:'rotate(7deg)'},{transform:'none'}], {duration:650});
    portrait.querySelector('.dsb__hand').animate([{transform:'rotate(-32deg) scale(1.25)'},{transform:'rotate(17deg)'},{transform:'rotate(-32deg) scale(1.25)'}], {duration:280, iterations:3});
  });
  function paperPlane() {
    if (reduced || !send.animate) return;
    var start = point(send, panel);
    var plane = send.querySelector('svg').cloneNode(true);
    plane.classList.add('dsb__flyout');
    plane.style.left = start.x-13+'px';
    plane.style.top = start.y-13+'px';
    panel.appendChild(plane);
    var flight = plane.animate([
      {transform:'rotate(-80deg) scale(.5)', opacity:0},
      {transform:'translate(-48px,-30px) rotate(-107deg) scale(1.2)', opacity:1, offset:.23},
      {transform:'translate(-132px,-75px) rotate(-36deg) scale(1.3)', offset:.53},
      {transform:'translate(-80px,-145px) rotate(15deg)', opacity:1, offset:.8},
      {transform:'translate(-20px,-179px) rotate(28deg) scale(.3)', opacity:0}
    ], {duration:740, easing:'ease-in-out'});
    flight.onfinish = function () { plane.remove(); };
  }
  var loading = false;
  function startWelcome() {
    var intro = log.querySelector('.dsb__intro');
    if (!intro) {
      intro = root.querySelector('.dsb__welcome').content.firstElementChild.cloneNode(true);
      root.classList.add('is-start');
      log.prepend(intro);
      if (root.classList.contains('is-open')) playOpening();
    }
    return intro;
  }
  function renderHistory(data) {
    var welcome = data.welcome || [];
    var returning = data.messages && data.messages.length;
    var editor = inEditor();
    human = !!data.human;
    if (returning) {
      root.classList.remove('is-start');
      if (root.classList.contains('is-opening')) playOpening();
      log.replaceChildren();
      addParts('bot', welcome.filter(function (p) { return p.type === 'text'; }));
      addMessages(data.messages);
      Array.prototype.forEach.call(log.children, function (n) { n.classList.add('is-old'); });
    } else {
      log.querySelector('.dsb__loading').remove();
      var intro = startWelcome();
      var hello = welcome.find(function (p) { return p.type === 'text'; });
      intro.querySelector('p').textContent = hello ? hello.text.replace(/^Hey! 👋\s*/, '') : 'How can I help you today?';
    }
    if (editor) {
      addParts('bot', [
        { type: 'text', text: 'I can **fill this gift in for you** ✍️ Just tell me — like "write a letter for my sister" or "make it all Hindi". What I fill shows up in the preview right away, and you can Undo it.' },
        { type: 'chips', items: ['✍️ Write the letter for me', '😂 Make it a bit funny', '🇮🇳 Put it all in Hindi', '❓ How do I add photos?'] }
      ]);
    }
    if (!returning) addParts('bot', welcome.filter(function (p) { return p !== hello; }), true);
    scroll();
  }

  /* ---------- network ---------- */
  function get(path, cb) {
    fetch(cfg.base + path, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(cb, function () { cb(null); });
  }

  function load() {
    if (loaded || loading) return;
    loading = true;
    log.replaceChildren(el('div', 'dsb__loading', 'Opening chat…'));
    // Let the box open on tap, even on a slow connection. Keep this same
    // portrait mounted when the real greeting and prompts arrive.
    if (!token) startWelcome();
    get('/history?c=' + encodeURIComponent(token), function (data) {
      loading = false;
      if (!data || !data.ok) {
        root.classList.remove('is-start');
        var retry = el('button', 'dsb__chip', 'Couldn’t load chat. Try again');
        retry.type = 'button';
        retry.addEventListener('click', load);
        log.replaceChildren(retry);
        return;
      }
      loaded = true;
      renderHistory(data);
      send.disabled = !input.value.trim() || busy;
      schedulePoll();
    });
  }

  function ask(text) {
    text = String(text || '').trim();
    if (!text || busy || !loaded) return;
    busy = true;
    stopShow();
    if (root.classList.contains('is-start')) {
      root.classList.remove('is-start');
      var intro = log.querySelector('.dsb__intro');
      if (intro) {
        var greeting = intro.querySelector('p').textContent;
        intro.remove();
        if (!inEditor()) addParts('bot', [{type:'text', text:greeting}]);
      }
      log.querySelectorAll('.dsb__chips').forEach(function (row) { row.remove(); });
      if (log.children.length && !inEditor()) log.lastElementChild.classList.add('is-old');
    }
    if (!reduced) {
      send.classList.remove('is-flying');
      void send.offsetWidth;
      send.classList.add('is-flying');
      setTimeout(function () { send.classList.remove('is-flying'); }, 600);
    }
    send.disabled = true;
    input.value = '';
    autosize();
    addParts('user', [{ type: 'text', text: text }]);
    paperPlane();
    scroll();
    var t0 = Date.now();
    var showTyping = setTimeout(function () { typing(true); }, 250);
    var fd = new FormData();
    fd.append('message', text);
    fd.append('c', token);
    fd.append('page', location.pathname);
    fd.append('after', String(lastId));
    if (inEditor()) {
      var ctx = '';
      try { ctx = collectBuilder(); } catch (e) {}
      if (ctx) fd.append('builder', ctx);
    }
    fetch(cfg.base + '/chat', { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'X-CSRF-Token': cfg.csrf || '' } })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        // a short pause reads as "typing", not as a vending machine
        var wait = Math.max(0, 550 - (Date.now() - t0));
        setTimeout(function () {
          clearTimeout(showTyping);
          typing(false);
          if (!data || !data.ok) {
            addParts('bot', [{ type: 'text', text: (data && data.error) || 'Something went wrong — please try again.' }]);
          } else {
            if (data.c && data.c !== token) { token = data.c; try { localStorage.setItem(KEY, token); } catch (e) {} }
            human = !!data.human;
            // the user's own line is already on screen
            addMessages((data.messages || []).filter(function (m) { if (m.role === 'user') { lastId = Math.max(lastId, m.id); return false; } return true; }));
            if (human && !(data.messages || []).some(function (m) { return m.role !== 'user'; })) {
              addParts('bot', [{ type: 'text', text: '✓ Sent to our team — they will reply here.' }]);
            }
            if (data.pending) thinking(true);
            // Anvi filled the editor (only fresh replies — never replayed from history)
            (data.messages || []).forEach(function (m) {
              if (m.role !== 'user') (m.parts || []).forEach(function (p) { if (p.type === 'fill') applyFill(p); });
            });
          }
          busy = false;
          send.disabled = !input.value.trim();
          scroll();
          schedulePoll();
        }, wait);
      })
      .catch(function () {
        clearTimeout(showTyping);
        typing(false);
        addParts('bot', [{ type: 'text', text: 'No connection — please check your internet and try again.' }]);
        scroll();
        busy = false;
        send.disabled = !input.value.trim();
      });
  }

  /* team replies arrive by polling: often while the chat is open, rarely while closed */
  function schedulePoll() {
    clearTimeout(pollTimer);
    if (!token) return;
    var open = root.classList.contains('is-open');
    pollTimer = setTimeout(poll, aiWait ? 2500 : open ? (human ? 4000 : 6000) : 45000);
  }
  function poll() {
    if (d.hidden) { schedulePoll(); return; }
    get('/poll?c=' + encodeURIComponent(token) + '&after=' + lastId, function (data) {
      if (data && data.ok) {
        human = !!data.human;
        var fresh = (data.messages || []).filter(function (m) { return m.id > lastId && m.role !== 'user'; });
        (data.messages || []).forEach(function (m) { if (m.role === 'user') lastId = Math.max(lastId, m.id); });
        if (fresh.length) {
          if (loaded) addMessages(fresh);
          if (!root.classList.contains('is-open')) { root.classList.add('has-unread'); nudge(); }
        }
        if (loaded && (data.pending || aiWait)) thinking(!!data.pending);
      }
      schedulePoll();
    });
  }

  /* ---------- open / close ---------- */
  var phone = w.matchMedia('(max-width: 560px)');
  var returnFocus;
  function syncViewport() {
    var sheet = phone.matches && root.classList.contains('is-open');
    d.documentElement.classList.toggle('dsb-lock', sheet);
    panel.setAttribute('aria-modal', String(sheet));
    if (!sheet || !w.visualViewport) {
      panel.style.removeProperty('--dsb-top');
      panel.style.removeProperty('--dsb-height');
      return;
    }
    panel.style.setProperty('--dsb-top', w.visualViewport.offsetTop + 'px');
    panel.style.setProperty('--dsb-height', w.visualViewport.height + 'px');
  }
  w.addEventListener('resize', syncViewport);
  if (w.visualViewport) {
    w.visualViewport.addEventListener('resize', syncViewport);
    w.visualViewport.addEventListener('scroll', syncViewport);
  }
  function setOpen(open) {
    if (open) returnFocus = d.activeElement;
    root.classList.toggle('is-open', open);
    syncViewport();
    syncAway();
    fab.setAttribute('aria-expanded', open ? 'true' : 'false');
    fab.setAttribute('aria-label', open ? 'Close chat' : 'Chat with ' + cfg.name);
    panel.toggleAttribute('inert', !open);
    panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) {
      panel.style.transform = '';
      root.classList.remove('is-waking', 'is-peek');
      root.classList.remove('is-launching');
      void root.offsetWidth;
      root.classList.add('is-waking');
      clearTimeout(wakeT);
      wakeT = setTimeout(function () { root.classList.remove('is-waking'); }, 1600);
      root.classList.remove('has-unread');
      seen = true;
      try { localStorage.setItem('dsc_bot_seen', '1'); } catch (e) {}
      var hint = root.querySelector('.dsb__hint');
      if (hint) hint.remove();
      root.classList.remove('has-hint');
      var hadIntro = root.classList.contains('is-start');
      load();
      if (hadIntro || !root.classList.contains('is-start')) playOpening();
      (phone.matches ? panel : input).focus({preventScroll:true});
      scroll();
    } else {
      stopShow();
      var target = returnFocus && returnFocus.isConnected && returnFocus !== d.body ? returnFocus : fab;
      target.focus({preventScroll:true});
    }
    schedulePoll();
  }
  fab.addEventListener('click', function () { setOpen(!root.classList.contains('is-open')); });
  root.querySelector('.dsb__close').addEventListener('click', function () { setOpen(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('is-open')) setOpen(false); });
  panel.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !phone.matches) return;
    var controls = Array.from(panel.querySelectorAll('button:enabled, a[href], textarea, [tabindex="0"]')).filter(function (n) { return n.getClientRects().length; });
    var last = controls[controls.length - 1];
    if (e.shiftKey && (e.target === controls[0] || e.target === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && e.target === last) { e.preventDefault(); controls[0].focus(); }
  });
  // "Try it" opens the preview popup over the page; close the chat on phones so it is visible
  log.addEventListener('click', function (e) {
    if (e.target.closest('.dsb__try') && w.matchMedia('(max-width: 560px)').matches) setOpen(false);
  });
  // a soft shadow under the header once the chat scrolls under it
  log.addEventListener('scroll', function () { root.classList.toggle('is-scrolled', log.scrollTop > 6); }, { passive: true });

  // phones: pull the sheet down by its header to close it
  (function () {
    var head = root.querySelector('.dsb__head');
    var y0 = 0, dy = 0, t0 = 0, on = false;
    head.addEventListener('touchstart', function (e) {
      if (!root.classList.contains('is-open') || !w.matchMedia('(max-width: 560px)').matches || e.target.closest('button')) return;
      on = true; y0 = e.touches[0].clientY; dy = 0; t0 = Date.now();
      root.classList.add('is-dragging');
    }, { passive: true });
    head.addEventListener('touchmove', function (e) {
      if (!on) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      panel.style.transform = 'translateY(' + dy + 'px)';
    }, { passive: true });
    function end() {
      if (!on) return;
      on = false;
      root.classList.remove('is-dragging');
      var fast = dy > 40 && dy / Math.max(1, Date.now() - t0) > 0.6;
      panel.style.transform = '';
      if (dy > 110 || fast) setOpen(false);
    }
    head.addEventListener('touchend', end);
    head.addEventListener('touchcancel', end);
  })();

  function autosize() {
    input.style.height = 'auto';
    input.style.height = Math.min(110, input.scrollHeight) + 'px';
  }
  input.addEventListener('input', function () { send.disabled = !loaded || !input.value.trim() || busy; autosize(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });

  // a nudge for first-time visitors, once
  var seen = false;
  try { seen = localStorage.getItem('dsc_bot_seen') === '1'; } catch (e) {}
  if (!reduced) {
    root.classList.add('is-launching');
    setTimeout(function () { root.classList.remove('is-launching'); }, 1700);
  }
  // builder pages are busy enough: no nudge bubble there
  var builder = !!d.querySelector('#buyBox, .gift-buy-box, #giftBuilder, .gift-builder');
  // inside the editor: once, tell them Anvi can fill the gift for them
  var seenEd = false;
  try { seenEd = localStorage.getItem('dsc_bot_seen_ed') === '1'; } catch (e) {}
  // the portrait gives a little wiggle
  function nudge() {
    if (reduced || root.classList.contains('is-open')) return;
    root.classList.remove('is-nudge');
    void root.offsetWidth;
    root.classList.add('is-nudge');
    setTimeout(function () { root.classList.remove('is-nudge'); }, 1000);
  }
  // a note beside the portrait; its second line types itself out
  function showHint(title, line) {
    if (root.classList.contains('is-open') || root.querySelector('.dsb__hint')) return null;
    var h = el('button', 'dsb__hint', '<b>' + esc(title) + '</b><span></span>');
    h.type = 'button';
    h.setAttribute('aria-label', title + '. ' + line);
    var span = h.querySelector('span');
    h.addEventListener('click', function () { setOpen(true); });
    root.appendChild(h);
    root.classList.add('has-hint');
    nudge();
    var i = 0;
    (function type() {
      if (!h.isConnected) return;
      if (reduced) i = line.length; else i++;
      span.textContent = line.slice(0, i);
      if (i < line.length) setTimeout(type, 24); else h.classList.add('is-typed');
    })();
    setTimeout(function () {
      if (!h.isConnected) return;
      h.classList.add('is-leaving');
      setTimeout(function () { h.remove(); root.classList.remove('has-hint'); }, 320);
    }, 9000);
    return h;
  }
  if (builderEl && !seenEd) {
    setTimeout(function () {
      if (root.classList.contains('is-open') || !inEditor() || root.classList.contains('is-away')) return;
      if (showHint('Stuck on something?', 'Tell me — I can fill the gift in for you.')) {
        try { localStorage.setItem('dsc_bot_seen_ed', '1'); } catch (e) {}
      }
    }, 25000);
  }
  if (!seen && cfg.hint && !builder) {
    setTimeout(function () {
      if (seen) return;
      var bits = String(cfg.hint).split('|');
      showHint(bits[0], bits[1] || '');
    }, 7000);
  } else if (!seen && !reduced) {
    // builder pages get no note — just show the "Ask Anvi" tag for a moment
    setTimeout(function () {
      if (root.classList.contains('is-open') || root.classList.contains('is-away')) return;
      root.classList.add('is-peek');
      nudge();
      setTimeout(function () { root.classList.remove('is-peek'); }, 3200);
    }, 4000);
  }

  // builder pages: sit above the sticky pay bar (and any other bar pinned to the bottom)
  function lift() {
    var h = 0;
    d.querySelectorAll('.gift-paybar, .gift-sticky-cta, .sticky-cta, .gs-dock').forEach(function (bar) {
      if (bar.hidden) return;
      var cs = w.getComputedStyle(bar);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
      var r = bar.getBoundingClientRect();
      if (r.height > 0 && r.top < w.innerHeight && r.bottom > w.innerHeight - 4) h = Math.max(h, w.innerHeight - r.top);
    });
    var v = h ? Math.round(h + 12) + 'px' : '';
    if (root.style.bottom !== v) {
      root.style.bottom = v;
      root.style.setProperty('--dsb-lift', v);
    }
  }
  var liftQueued = false;
  function queueLift() {
    if (liftQueued) return;
    liftQueued = true;
    requestAnimationFrame(function () { liftQueued = false; lift(); });
  }
  lift();
  w.addEventListener('resize', queueLift);
  w.addEventListener('scroll', queueLift, { passive: true });
  new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (!root.contains(list[i].target)) { queueLift(); return; }
    }
  }).observe(d.body, { attributes: true, subtree: true, attributeFilter: ['hidden', 'class', 'style'] });
  setTimeout(lift, 1200);

  // Out of the way while they fill a form (phones especially): hide the
  // launcher when a field outside the chat has focus, or the checkout form is on screen.
  var fieldFocused = false, buyOnScreen = false;
  function syncAway() {
    var small = w.matchMedia('(max-width: 760px)').matches;
    // in the editor on a big screen people type all the time — Anvi stays in reach there
    var away = !root.classList.contains('is-open') && ((fieldFocused && (small || !inEditor())) || (buyOnScreen && small && !d.documentElement.classList.contains('gs-on')));
    // (in the editor the pay box sits in a popup; gift-studio.css hides Anvi while it is open)
    root.classList.toggle('is-away', away);
  }
  d.addEventListener('focusin', function (e) {
    var t = e.target;
    fieldFocused = !!(t && !root.contains(t) && t.matches && t.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea, select, [contenteditable="true"]'));
    syncAway();
  });
  d.addEventListener('focusout', function () { setTimeout(function () { var a = d.activeElement; fieldFocused = !!(a && !root.contains(a) && a.matches && a.matches('input, textarea, select')); syncAway(); }, 50); });
  var buy = d.querySelector('#buyBox, .gift-buy-box, #stepBuy');
  // On gift pages the buy box lives in the editor's closed pay popup (.gs-co-body): it is laid out
  // on screen while invisible, which hid Anvi on every gift page on phones (2026-12-13).
  // gift-studio.css hides Anvi itself while that popup is open, so skip it here.
  if (buy && buy.closest('.gs-co-body, .gs-co')) buy = null;
  if (buy && 'IntersectionObserver' in w) {
    new IntersectionObserver(function (entries) { buyOnScreen = entries[0].isIntersecting; syncAway(); }, { threshold: 0.05 }).observe(buy);
  }

  // the preview popup is needed for "Try it" — load it if this page doesn't have it
  if (!d.querySelector('script[src*="gift-preview-modal"]') && cfg.modal) {
    var s = d.createElement('script');
    s.src = cfg.modal;
    s.defer = true;
    d.head.appendChild(s);
  }

  if (token) schedulePoll();
})(window, document);
