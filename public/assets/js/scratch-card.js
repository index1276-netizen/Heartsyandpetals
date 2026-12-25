/* New Year scratch card (views/partials/scratch-card.php). The server picks the prize on the
   first scratch; the foil only hides it, so nothing here can change what was won. */
(function () {
  'use strict';
  var fab = document.getElementById('scFab'), dlg = document.getElementById('scBack');
  if (!fab || !dlg) return;
  var C = JSON.parse(dlg.dataset.sc), $ = function (s) { return dlg.querySelector(s); };
  var panel = $('.sc-panel'), foil = $('.sc-foil'), msg = $('.sc-msg'), play = $('.sc-play'), won = $('.sc-won');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx, W, H, cells, GX = 16, GY = 9, hit = 0, last = null, claim = null, prize = null, done = false, adAt = 0, crumbAt = 0, focusBack;

  function saved() {
    try { var s = JSON.parse(localStorage.getItem('dsc_scratch') || 'null'); return s && s.code && s.exp > Date.now() && s.day === C.day ? s : null; } catch (e) { return null; }
  }
  function keep(r) {
    var exp = r.expires ? r.expires * 1000 : Date.now() + 48 * 3600e3;
    var s = { code: r.code, label: r.label, prize: r.prize, min: r.min || 0, max: r.max || null, exp: exp, day: r.day || C.day };
    C.day = s.day;
    return s;
  }
  /* saved only once the foil is off: closing half-way keeps the surprise (the server gives the same card back) */
  function store(s) {
    try {
      localStorage.setItem('dsc_scratch', JSON.stringify(s));
      localStorage.setItem('dsc_bot_coupon', JSON.stringify({ code: s.code, exp: s.exp }));
    } catch (e) {}
    if (window.DilSeGiftCouponApi && window.DilSeGiftCouponApi.applyCode) { try { window.DilSeGiftCouponApi.applyCode(s.code); } catch (e) {} }
  }
  function markFab() {
    var s = saved();
    fab.classList.toggle('is-won', !!s);
    fab.querySelector('b').textContent = s ? (s.prize === 'free' ? 'Free gift' : s.label) : 'Scratch & win';
    fab.querySelector('small').textContent = s ? 'Your code' : 'New Year card';
    fab.setAttribute('aria-label', s ? 'Show your New Year code' : "Open today's New Year scratch card");
  }

  function paint() {
    var d = Math.min(2, window.devicePixelRatio || 1);
    W = panel.clientWidth; H = panel.clientHeight;
    foil.width = W * d; foil.height = H * d;
    ctx = foil.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffc94d'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#f4b52e'; ctx.lineWidth = 9;
    for (var x = -H; x < W + H; x += 26) { ctx.beginPath(); ctx.moveTo(x, H + 6); ctx.lineTo(x + H, -6); ctx.stroke(); }
    [['#ff5c8a', .1, .2, 20], ['#2ba89a', .88, .24, -30], ['#1e1b2e', .2, .82, 40], ['#ff5c8a', .8, .8, -14], ['#fffaf0', .5, .12, 65], ['#2ba89a', .07, .6, -50], ['#fffaf0', .94, .58, 25]].forEach(function (c) {
      ctx.save(); ctx.translate(W * c[1], H * c[2]); ctx.rotate(c[3] * Math.PI / 180); ctx.fillStyle = c[0]; ctx.fillRect(-4, -8, 8, 16); ctx.restore();
    });
    ctx.fillStyle = '#1e1b2e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 34px ' + getComputedStyle($('.sc-h')).fontFamily; ctx.fillText('Scratch here', W / 2, H / 2 - 9);
    ctx.font = '600 14px ' + getComputedStyle($('.sc-p')).fontFamily; ctx.fillText('with your finger', W / 2, H / 2 + 20);
    if (matchMedia('(pointer: fine)').matches) { ctx.fillStyle = '#ffc94d'; ctx.fillRect(W / 2 - 70, H / 2 + 9, 140, 22); ctx.fillStyle = '#1e1b2e'; ctx.fillText('click and drag', W / 2, H / 2 + 20); }
    cells = new Uint8Array(GX * GY); hit = 0; last = null; done = false;
    foil.classList.remove('is-gone');
  }
  function rub(x, y) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = 40; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#000';
    ctx.beginPath(); ctx.moveTo(last ? last[0] : x, last ? last[1] : y); ctx.lineTo(x + .01, y); ctx.stroke();
    var fx = last ? last[0] : x, fy = last ? last[1] : y, n = Math.max(1, Math.ceil(Math.hypot(x - fx, y - fy) / 10));
    for (var k = 0; k <= n; k++) {
      var px = fx + (x - fx) * k / n, py = fy + (y - fy) * k / n;
      for (var i = 0; i < cells.length; i++) {
        if (!cells[i] && Math.hypot((i % GX + .5) * W / GX - px, (Math.floor(i / GX) + .5) * H / GY - py) < 20) { cells[i] = 1; hit++; }
      }
    }
    last = [x, y];
    if (!calm && panel.animate && Date.now() - crumbAt > 45) {
      crumbAt = Date.now();
      var c = document.createElement('span'); c.className = 'sc-crumb'; c.style.left = x + 'px'; c.style.top = y + 'px'; panel.appendChild(c);
      c.animate([{ transform: 'none' }, { transform: 'translate(' + (Math.random() * 40 - 20) + 'px,' + (H - y + 10) + 'px) rotate(' + Math.random() * 400 + 'deg)' }], { duration: 520, easing: 'ease-in' }).onfinish = function () { c.remove(); };
    }
    check();
  }
  function check() { if (!done && prize && hit > cells.length * .5) reveal(true); }

  function fill(s) {
    $('#scPrize').textContent = s.prize === 'free' ? 'Free gift' : s.label.replace('OFF', 'off');
    $('#scMin').textContent = s.prize === 'free' ? 'any one gift, 100% off' : (s.min > 0 ? 'on orders of ₹' + s.min + ' or more' : 'on any gift');
    panel.classList.add('has-prize');
  }
  /* asks the server for today's card, once */
  function start() {
    if (claim) return claim;
    msg.textContent = '';
    var stop = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (stop) stop.abort(); }, 15000);
    claim = fetch(C.url, { method: 'POST', body: new FormData(), credentials: 'same-origin', signal: stop ? stop.signal : undefined })
      .then(function (r) { return r.json(); }, function () { return { message: 'No connection. Please try again.' }; })
      .catch(function () { return {}; })
      .then(function (r) {
        clearTimeout(t);
        if (!r.ok || !r.code) { claim = null; msg.textContent = r.message || 'Something went wrong. Please try again.'; paint(); return null; }
        prize = keep(r); fill(prize);
        if (window.gtag) { try { window.gtag('event', 'scratch_card', { prize: r.prize }); } catch (e) {} }
        check();
        return prize;
      });
    return claim;
  }
  function reveal(party) {
    done = true; last = null;
    foil.classList.add('is-gone');
    store(prize); markFab(); details(prize);
    if (party) { pop(); setTimeout(function () { $('#scPrize').focus({ preventScroll: true }); }, 60); }
  }
  function details(s) {
    $('#scCode').textContent = s.code;
    var until = new Date(s.exp).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
    $('.sc-terms').textContent = (s.max ? 'Up to ₹' + s.max + ' off. ' : '') + 'It is added at checkout by itself. Valid until ' + until + ' IST.';
    if (document.getElementById('buyBox') || window.DilSeGiftCouponApi) { $('.sc-btn').textContent = 'Use it on this gift'; $('.sc-btn').setAttribute('href', '#'); }
    play.hidden = true; won.hidden = false;
    setTimeout(ad, 900);
  }
  function pop() {
    var box = $('.sc-pop');
    if (calm || !box.animate) return;
    var cols = ['#ff5c8a', '#ffc94d', '#2ba89a', '#1e1b2e'];
    for (var i = 0; i < 44; i++) {
      var b = document.createElement('i'), dx = (Math.random() - .5) * 420, up = 90 + Math.random() * 170;
      b.style.background = cols[i % 4]; if (i % 5 === 0) b.style.borderRadius = '50%';
      box.appendChild(b);
      b.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx * .8 + 'px,' + -up + 'px) rotate(220deg)', opacity: 1, offset: .4, easing: 'ease-in' }, { transform: 'translate(' + dx + 'px,380px) rotate(620deg)', opacity: 1 }],
        { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = function () { this.effect.target.remove(); };
    }
  }
  function ad() {
    if (!C.ad || !dlg.open || won.hidden || won.clientWidth < 300) return;
    var box = $('.sc-ad');
    if (adAt && Date.now() - adAt < (box.querySelector('ins[data-ad-status="filled"]') ? 30000 : 4000)) return;
    adAt = Date.now();
    box.innerHTML = '<span>Advertisement</span><ins class="adsbygoogle" style="display:inline-block;width:300px;height:250px" data-ad-client="' + C.ad.client + '" data-ad-slot="' + C.ad.slot + '"></ins>';
    if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
      var sc = document.createElement('script'); sc.async = true; sc.crossOrigin = 'anonymous';
      sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(C.ad.client);
      document.head.appendChild(sc);
    }
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
  }

  function open() {
    if (dlg.open) return;
    focusBack = document.activeElement;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    document.documentElement.classList.add('sc-open');
    $('.sc-scroll').scrollTop = 0;
    var s = saved();
    if (s) { prize = s; fill(s); paint(); done = true; foil.classList.add('is-gone'); details(s); }
    else {
      play.hidden = false; won.hidden = true; paint();
      // the foil is a picture: draw it again once the site's fonts are in, unless scratching has begun
      if (document.fonts && document.fonts.load) {
        Promise.all([document.fonts.load('700 34px ' + getComputedStyle($('.sc-h')).fontFamily), document.fonts.load('600 14px ' + getComputedStyle($('.sc-p')).fontFamily)])
          .then(function () { if (dlg.open && !claim && !done && !hit) paint(); }, function () {});
      }
    }
  }
  function close() {
    if (!dlg.open) return;
    if (dlg.close) dlg.close(); else dlg.removeAttribute('open');
    document.documentElement.classList.remove('sc-open');
    markFab();
    if (focusBack && focusBack.focus) focusBack.focus({ preventScroll: true });
  }
  function at(e) { var r = foil.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  var down = false;
  foil.addEventListener('pointerdown', function (e) {
    if (done) return;
    down = true; last = null; start();
    try { foil.setPointerCapture(e.pointerId); } catch (x) {}
    var p = at(e); rub(p[0], p[1]);
  });
  foil.addEventListener('pointermove', function (e) {
    if (!down || done) return;
    (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { if (!done) { var p = at(q); rub(p[0], p[1]); } });
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { foil.addEventListener(n, function () { down = false; last = null; }); });
  // no visible shortcut (owner); Enter on the foil is only for people who cannot drag
  foil.addEventListener('keydown', function (e) { if (done || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); start().then(function (s) { if (s && !done) reveal(true); }); });
  fab.addEventListener('click', open);
  $('.sc-x').addEventListener('click', close);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  $('.sc-copy').addEventListener('click', function () {
    var b = this, code = $('#scCode');
    (navigator.clipboard ? navigator.clipboard.writeText(code.textContent) : Promise.reject()).then(function () { b.textContent = 'Copied'; }, function () { getSelection().selectAllChildren(code); b.textContent = 'Selected'; });
    setTimeout(function () { b.textContent = 'Copy'; }, 1800);
  });
  $('.sc-btn').addEventListener('click', function (e) {
    if (this.getAttribute('href') !== '#') return;
    e.preventDefault(); close();
    var box = document.getElementById('buyBox');
    if (box) box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  });
  markFab();
  try {
    var u = new URL(location.href);
    if (u.searchParams.get('scratch') === '1' || u.searchParams.get('spin') === '1' || u.hash === '#scratch') {
      setTimeout(open, 700);
      u.searchParams.delete('scratch'); u.searchParams.delete('spin'); if (u.hash === '#scratch') u.hash = '';
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    }
  } catch (e) {}
})();
