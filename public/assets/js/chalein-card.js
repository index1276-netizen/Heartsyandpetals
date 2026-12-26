/* Chalein? card — the receiver's side. Data: window.__CHALEIN__ (views/chalein/card.php).
 * Every plan is a scene: how it opens, the frame the question sits in, its art,
 * the motion behind it and how a Yes lands. Words come from config/chalein.php. */
(function (w, d) {
  'use strict';

  var boot = w.__CHALEIN__ || {};
  var mode = boot.mode || 'live';
  var card = boot.card || {};
  var $ = function (id) { return d.getElementById(id); };
  var screens = [].slice.call(d.querySelectorAll('[data-screen]'));
  var current = '';
  var reduced = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function initials(name) {
    var p = String(name || '?').trim().split(/\s+/);
    return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase();
  }
  function firstWhen() {
    var w0 = (card.when || []).filter(function (x) { return x && x !== 'Tum batao'; })[0];
    return w0 || 'Tum batao';
  }
  function today() {
    var m = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    var t = new Date();
    return t.getDate() + ' ' + m[t.getMonth()];
  }

  // ---- scenes -----------------------------------------------------------------------
  var SCENES = {
    coffee: {
      intro: 'envelope', tap: 'Ek chhoti si chitthi aayi hai ☕', art: 'cup', fx: 'bokeh', fxColors: ['#F2B66D', '#FFE3B3', '#C98A4B'],
      top: function () { return '<span>CAFÉ DIL SE</span><em>Table for two · ' + today() + '</em>'; },
      fields: 'menu', stamp: 'ORDER CONFIRMED', yesBig: 'Order confirmed ☕'
    },
    movie: {
      intro: 'curtain', tap: 'Tap karo — parda uthega 🎬', art: 'emoji', fx: 'grain', no: 'Skip',
      top: function () { return '<span>ADMIT ONE</span><em>★ DilSe Talkies ★</em>'; },
      fields: 'ticket', foot: function () { return '<i class="ch-barcode"></i><small>No. ' + String(Math.abs(hash(card.to + card.from)) % 90000 + 10000) + '</small>'; },
      stamp: 'ADMITTED', yesBig: 'Show booked! 🎬'
    },
    walk: {
      intro: 'envelope', tap: 'Raat ki ek chitthi 🌙', art: 'moon', fx: 'stars', deco: 'lamps',
      fields: 'chips', yesBig: 'Chalo phir! 👟'
    },
    icecream: {
      intro: 'envelope', tap: 'Kuch meetha aaya hai 🍦', art: 'cone', fx: 'sprinkles',
      top: function () { return '<span>Scoop Shop</span>'; },
      fields: 'chips', yesBig: 'Yesss! 🍦', hint: 'Har “Nahi” pe ek scoop badhega 😋'
    },
    stars: {
      intro: 'star', tap: 'Ek taara tumhare liye — tap karo ✨', art: 'moon', fx: 'stars', shooting: true,
      fields: 'chips', yesBig: 'Wish granted ✨'
    },
    picnic: {
      intro: 'envelope', tap: 'Picnic ka invitation 🧺', art: 'emoji', fx: 'petals', petals: ['🌼', '🍃', '🦋', '🌸'],
      top: function () { return '<span>Picnic Club</span>'; },
      fields: 'chips', yesBig: 'Basket packed! 🧺'
    },
    momos: {
      intro: 'envelope', tap: 'Garam garam khabar 🥟', art: 'steamer', fx: 'steam',
      top: function () { return '<span>MOMO JUNCTION</span><em>Plate for 2 · extra chutney</em>'; },
      fields: 'menu', stamp: 'ORDER UP!', yesBig: 'Order up! 🥟'
    },
    chai: {
      intro: 'envelope', tap: 'Baarish me ek chitthi ☔', art: 'kulhad', fx: 'rain',
      top: function () { return '<span>Baarish Wali Tapri</span><em>2 cutting · 1 plate pakode</em>'; },
      fields: 'chips', yesBig: 'Chai pakki ☔'
    },
    gaming: {
      intro: 'arcade', tap: 'PRESS START', art: 'pixelheart', fx: 'pixels', no: 'NO',
      top: function () { return '<span>PLAYER 2?</span><em>1 CREDIT</em>'; },
      fields: 'chips', stamp: '+1UP', yesBig: 'PLAYER 2 JOINED!'
    },
    photo: {
      intro: 'polaroid', tap: 'Tap karo — photo develop hogi 📸', art: 'emoji', fx: 'grain', flash: true,
      fields: 'chips', yesBig: 'Click! 📸'
    },
    sunset: {
      intro: 'envelope', tap: 'Golden hour ki chitthi 🌅', art: 'sun', fx: 'birds',
      fields: 'chips', yesBig: 'Golden hour fixed 🌅'
    },
    adventure: {
      intro: 'envelope', tap: 'Ek secret mission 🗺️', art: 'compass', fx: 'leaves',
      top: function () { return '<span>TOP SECRET</span><em>Mission file · ' + today() + '</em>'; },
      fields: 'map', stamp: 'MISSION ACCEPTED', yesBig: 'Mission accepted 🗺️'
    },
    shopping: {
      intro: 'envelope', tap: 'Ek bill aaya hai 🛍️', art: 'emoji', fx: 'sparkle',
      top: function () { return '<span>DIL SE STORE</span><em>Bill no. ' + String(Math.abs(hash(card.from)) % 9000 + 1000) + ' · ' + today() + '</em>'; },
      fields: 'receipt', foot: function () { return '<b>TOTAL</b><b>Priceless</b>'; },
      stamp: 'PAID ✓', yesBig: 'Cart full! 🛍️'
    },
    virtual: {
      intro: 'call', tap: 'Uthao 📞', art: 'avatar', fx: 'bokeh', fxColors: ['#7DF9FF', '#4C8DFF', '#A5B4FF'], no: 'Decline',
      top: function () { return '<span class="ch-rec">● REC</span><em>Video call · HD</em>'; },
      fields: 'chips', yesBig: 'Call connected 💙'
    },
    dinner: {
      intro: 'envelope', tap: 'Ek khaas daawat 🕯️', art: 'candle', fx: 'bokeh', fxColors: ['#E8B04B', '#FFD58A', '#B8742A'],
      top: function () { return '<span>Table for Two</span><em>— une soirée —</em>'; },
      fields: 'menu', stamp: 'RESERVED', yesBig: 'Table reserved 🕯️'
    },
    cozy: {
      intro: 'envelope', tap: 'Kambal me lipti chitthi 🧸', art: 'emoji', fx: 'bokeh', fxColors: ['#FFD27A', '#FFB3C7', '#FFF1B8'], deco: 'lights',
      top: function () { return '<span>Movie Night In</span><em>🍿 popcorn · 🧸 kambal · 📺 tum chuno</em>'; },
      fields: 'chips', yesBig: 'Kambal ready 🧸'
    },
    custom: {
      intro: 'envelope', tap: 'Tumhare liye ek chitthi 💌', art: 'emoji', fx: 'hearts',
      fields: 'chips', yesBig: 'Yayyy! 💖'
    }
  };
  function scene() { return SCENES[card.plan] || SCENES.custom; }
  function hash(s) {
    var h = 0;
    s = String(s || '');
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h;
  }

  // ---- theme ------------------------------------------------------------------------
  function lum(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return 1;
    var n = parseInt(m[1], 16);
    var c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function paintTheme() {
    var r = d.documentElement.style;
    var bg = card.bg || [];
    r.setProperty('--bg1', bg[0] || '#FFE4EC');
    r.setProperty('--bg2', bg[1] || bg[0] || '#FFC2D4');
    r.setProperty('--ink', card.ink || '#4A1630');
    r.setProperty('--accent', card.accent || '#E5336D');
    r.setProperty('--on-accent', lum(card.accent) > 0.45 ? '#24121B' : '#FFFFFF');
    d.body.setAttribute('data-scene', SCENES[card.plan] ? card.plan : 'custom');
    d.body.classList.toggle('ch--dark', (lum(bg[0]) + lum(bg[1] || bg[0])) / 2 < 0.3);
    var meta = d.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bg[0] || '#FFE4EC');
  }

  // ---- art --------------------------------------------------------------------------
  var scoops = 1;
  var SCOOP = ['#FFB3C7', '#C8F1E3', '#FFE08A', '#D9C2FF', '#FFC9A3', '#B9E6FF', '#F7A1A1'];
  function artHtml() {
    var em = esc(card.emoji || '💌');
    switch (scene().art) {
      case 'cup':
        return '<div class="a-cup"><i class="a-steam"></i><i class="a-steam"></i><i class="a-steam"></i><div class="a-cup__body"><span>♥</span></div><div class="a-cup__saucer"></div></div>';
      case 'moon':
        return '<div class="a-moon"><i></i></div>';
      case 'cone':
        var s = '';
        for (var i = 0; i < scoops; i++) s += '<i style="--c:' + SCOOP[i % SCOOP.length] + ';--i:' + i + '"></i>';
        return '<div class="a-cone"><div class="a-cone__scoops">' + s + '<b class="a-cone__cherry"></b></div><div class="a-cone__cone"></div></div>';
      case 'steamer':
        return '<div class="a-steamer"><i class="a-steam"></i><i class="a-steam"></i><i class="a-steam"></i><div class="a-steamer__basket"><span>🥟</span><span>🥟</span><span>🥟</span></div></div>';
      case 'kulhad':
        return '<div class="a-kulhad"><i class="a-steam"></i><i class="a-steam"></i><div class="a-kulhad__cup"></div></div>';
      case 'pixelheart':
        return '<div class="a-pixel">' + pixelHeart() + '</div>';
      case 'sun':
        return '<div class="a-sun"><div class="a-sun__disc"></div><div class="a-sun__sea"><i></i><i></i><i></i></div></div>';
      case 'compass':
        return '<div class="a-compass"><div class="a-compass__needle"></div><span>N</span></div>';
      case 'avatar':
        return '<div class="a-avatar"><i></i><i></i><b>' + esc(initials(card.from)) + '</b></div>';
      case 'candle':
        return '<div class="a-candles"><div class="a-candle"><i></i></div><div class="a-candle a-candle--tall"><i></i></div></div>';
      default:
        return '<div class="a-emoji">' + em + '</div>';
    }
  }
  function pixelHeart() {
    var map = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
    var out = '';
    map.forEach(function (row) {
      for (var i = 0; i < row.length; i++) out += '<i class="' + (row[i] === '1' ? 'on' : '') + '"></i>';
    });
    return out;
  }

  // ---- fields (when / where) ------------------------------------------------------------
  function fieldsHtml() {
    var sc = scene();
    var whens = (card.when || []).filter(function (x) { return x && x !== 'Tum batao'; });
    var place = card.place || '';
    switch (sc.fields) {
      case 'ticket':
        return '<dl class="f-ticket"><div><dt>DATE</dt><dd>' + esc(firstWhen()) + '</dd></div>'
          + '<div><dt>VENUE</dt><dd>' + esc(place || 'Surprise 🤫') + '</dd></div>'
          + '<div><dt>SEAT</dt><dd>Mere bagal me</dd></div></dl>';
      case 'menu':
        return '<ul class="f-menu"><li><span>1 × ' + esc(card.label || 'Date') + '</span><i></i><b>meri taraf se</b></li>'
          + '<li><span>1 × Tum</span><i></i><b>zaroori</b></li>'
          + (place ? '<li><span>📍 ' + esc(place) + '</span></li>' : '')
          + (whens.length ? '<li><span>🗓️ ' + esc(whens.join(' · ')) + '</span></li>' : '') + '</ul>';
      case 'receipt':
        return '<ul class="f-receipt"><li><span>1 × ' + esc(card.label || 'Shopping') + '</span><b>₹0</b></li>'
          + '<li><span>1 × Bag uthane wala</span><b>FREE</b></li>'
          + '<li><span>1 × Tumhari smile</span><b>ANMOL</b></li>'
          + (place ? '<li><span>Store: ' + esc(place) + '</span></li>' : '')
          + (whens.length ? '<li><span>Kab: ' + esc(whens.join(' / ')) + '</span></li>' : '') + '</ul>';
      case 'map':
        return '<div class="f-map"><svg viewBox="0 0 300 70" preserveAspectRatio="none"><path d="M10 55 C 60 10, 110 70, 160 35 S 250 10, 285 30"/></svg>'
          + '<span class="f-map__x">✕</span><p>' + (place ? '📍 ' + esc(place) : 'Location: classified 🤫') + (whens.length ? ' · 🗓️ ' + esc(whens.join(' / ')) : '') + '</p></div>';
      default:
        var c = '';
        if (place) c += '<span class="ch-chip">📍 ' + esc(place) + '</span>';
        whens.forEach(function (x) { c += '<span class="ch-chip">🗓️ ' + esc(x) + '</span>'; });
        return c ? '<div class="ch-chips">' + c + '</div>' : '';
    }
  }

  // ---- intros -------------------------------------------------------------------------
  function introHtml() {
    var sc = scene();
    var em = esc(card.emoji || '💌');
    switch (sc.intro) {
      case 'curtain':
        return '<div class="i-curtain"><div class="i-curtain__bulbs"></div><div class="i-curtain__l"></div><div class="i-curtain__r"></div><div class="i-curtain__sign">NOW SHOWING</div></div>';
      case 'call':
        return '<div class="i-call"><div class="a-avatar a-avatar--big"><i></i><i></i><b>' + esc(initials(card.from)) + '</b></div>'
          + '<p class="i-call__name">' + esc(card.from || 'Koi khaas') + '</p><p class="i-call__sub">Video call aa rahi hai…</p>'
          + '<div class="i-call__btns"><span class="i-call__no" id="chCallNo">✕</span><span class="i-call__yes">📞</span></div></div>';
      case 'arcade':
        return '<div class="i-arcade"><div class="i-arcade__screen"><p class="i-arcade__title">CHALEIN?</p><div class="a-pixel a-pixel--sm">' + pixelHeart() + '</div><p class="i-arcade__coin">INSERT COIN</p></div><div class="i-arcade__btn"></div></div>';
      case 'polaroid':
        return '<div class="i-polaroid"><div class="i-polaroid__img">' + (card.photo ? '<img src="' + esc(card.photo) + '" alt="">' : '<span>' + em + '</span>') + '</div><p>' + esc(card.to || '') + ' ♥</p></div>';
      case 'star':
        return '<div class="i-star"><span>★</span></div>';
      default:
        return '<div class="i-env"><div class="i-env__back"></div><div class="i-env__letter"><span>' + em + '</span><i></i><i></i></div>'
          + '<div class="i-env__front"></div><div class="i-env__flap"></div><div class="i-env__seal">' + em + '</div></div>';
    }
  }

  function paintIntro() {
    var sc = scene();
    var box = $('chOpen');
    box.className = 'ch-open ch-open--' + sc.intro;
    box.innerHTML = introHtml();
    var to = card.to ? esc(card.to) + ', ' : '';
    $('chIntroTo').innerHTML = sc.intro === 'call' ? '' : (sc.intro === 'arcade' ? 'PLAYER 1 HAS A QUESTION' : to + 'ek sawaal hai… 👀');
    $('chIntroTap').textContent = sc.tap || 'Tap karke kholo';
    var callNo = $('chCallNo');
    if (callNo) {
      callNo.addEventListener('click', function (ev) {
        ev.stopPropagation();
        callNo.classList.remove('is-nope');
        void callNo.offsetWidth;
        callNo.classList.add('is-nope');
        $('chIntroTap').textContent = 'Arre utha lo na 🥺';
      });
    }
  }

  // ---- words ------------------------------------------------------------------------
  function paintWords() {
    var sc = scene();
    [].forEach.call(d.querySelectorAll('[data-bind]'), function (el) {
      var v = card[el.getAttribute('data-bind')];
      el.textContent = v == null ? '' : String(v);
    });
    [].forEach.call(d.querySelectorAll('[data-if]'), function (el) {
      el.hidden = !card[el.getAttribute('data-if')];
    });
    $('chTop').innerHTML = sc.top ? sc.top() : '';
    $('chTop').hidden = !sc.top;
    $('chFoot').innerHTML = sc.foot ? sc.foot() : (sc.hint ? '<small>' + esc(sc.hint) + '</small>' : '');
    $('chFoot').hidden = !sc.foot && !sc.hint;
    $('chMeta').innerHTML = fieldsHtml();
    scoops = 1;
    $('chArt').innerHTML = artHtml();
    $('chStamp').textContent = sc.stamp || '';
    $('chStamp').classList.remove('is-on');
    $('chYesBig').textContent = sc.yesBig || 'Yayyy! 💖';
    $('chYesLine').textContent = (card.from || 'Woh') + ' bahut khush hone wale hain';

    var ph = $('chPhoto');
    if (card.photo) {
      ph.querySelector('img').src = card.photo;
      ph.hidden = false;
    } else {
      ph.hidden = true;
    }
    paintWhenPicker();
    resetNo();
  }

  function apply(next) {
    card = next || card;
    paintTheme();
    paintWords();
    paintIntro();
    paintDeco();
    fx.start();
  }

  // ---- decorations ----------------------------------------------------------------------
  function paintDeco() {
    var box = $('chDeco');
    var sc = scene();
    var html = '';
    if (sc.deco === 'lamps') {
      html = '<div class="dz-lamps"><i></i><i></i><i></i></div>';
    } else if (sc.deco === 'lights') {
      html = '<div class="dz-lights">';
      for (var i = 0; i < 14; i++) html += '<i style="--i:' + i + '"></i>';
      html += '</div>';
    }
    if (card.plan === 'movie') {
      html += '<div class="dz-marquee">';
      for (var j = 0; j < 18; j++) html += '<i style="--i:' + j + '"></i>';
      html += '</div>';
    }
    box.innerHTML = html;
  }

  // ---- motion (one canvas, one particle kind per scene) ---------------------------------
  var fx = (function () {
    var cv = $('chFx');
    var ctx = cv.getContext('2d');
    var parts = [];
    var kind = '';
    var raf = 0;
    var W = 0;
    var H = 0;
    var dpr = Math.min(2, w.devicePixelRatio || 1);
    var shootT = 0;
    var shooting = [];

    function size() {
      W = w.innerWidth;
      H = w.innerHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      cv.style.width = W + 'px';
      cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function make(k) {
      var sc = scene();
      var cols = sc.fxColors || ['#ffffff'];
      switch (k) {
        case 'rain': return { x: rnd(0, W), y: rnd(-H, H), l: rnd(10, 24), v: rnd(9, 15), a: rnd(0.15, 0.45) };
        case 'stars': return { x: rnd(0, W), y: rnd(0, H), r: rnd(0.4, 1.8), t: rnd(0, 6.28), s: rnd(0.01, 0.04) };
        case 'bokeh': return { x: rnd(0, W), y: rnd(0, H), r: rnd(8, 38), c: cols[Math.floor(rnd(0, cols.length))], a: rnd(0.08, 0.3), vx: rnd(-0.15, 0.15), vy: rnd(-0.25, -0.05) };
        case 'sprinkles': return { x: rnd(0, W), y: rnd(-H, 0), w: rnd(8, 14), r: rnd(0, 6.28), vr: rnd(-0.05, 0.05), v: rnd(0.6, 1.6), c: SCOOP[Math.floor(rnd(0, SCOOP.length))] };
        case 'pixels': return { x: Math.round(rnd(0, W) / 8) * 8, y: rnd(0, H), s: [4, 6, 8][Math.floor(rnd(0, 3))], v: rnd(0.3, 1.2), c: ['#38F2C1', '#FF4FD8', '#FFE14F', '#7C5CFF'][Math.floor(rnd(0, 4))] };
        case 'steam': return { x: rnd(0, W), y: H + rnd(0, H), r: rnd(30, 80), v: rnd(0.3, 0.8), a: rnd(0.03, 0.08), ph: rnd(0, 6.28) };
        case 'birds': return { x: rnd(-W, 0), y: rnd(H * 0.08, H * 0.4), s: rnd(5, 10), v: rnd(0.4, 1), ph: rnd(0, 6.28) };
        case 'grain': return { x: rnd(0, W), y: rnd(0, H), a: rnd(0.03, 0.1) };
        case 'sparkle': return { x: rnd(0, W), y: rnd(0, H), t: rnd(0, 6.28), s: rnd(3, 7), c: ['#C2185B', '#FFB3D9', '#9C6BFF'][Math.floor(rnd(0, 3))] };
        default: // petals, leaves, hearts — emoji drifting up or down
          var set = k === 'petals' ? (sc.petals || ['🌸']) : k === 'leaves' ? ['🍃', '🍂', '🌿'] : (card.float && card.float.length ? card.float : ['💖', '✨']);
          var down = k !== 'hearts';
          return { x: rnd(0, W), y: down ? rnd(-H, 0) : rnd(H, H * 2), e: set[Math.floor(rnd(0, set.length))], s: rnd(16, 30), v: rnd(0.4, 1.1) * (down ? 1 : -1), ph: rnd(0, 6.28), r: rnd(-0.4, 0.4) };
      }
    }
    function count(k) {
      var area = W * H / (390 * 844);
      var base = { rain: 110, stars: 140, bokeh: 22, sprinkles: 40, pixels: 34, steam: 10, birds: 6, grain: 0, sparkle: 26 }[k];
      return Math.round((base == null ? 16 : base) * Math.max(0.7, Math.min(2.2, area)));
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        switch (kind) {
          case 'rain':
            p.y += p.v; p.x -= p.v * 0.12;
            if (p.y > H) { p.y = rnd(-40, -10); p.x = rnd(0, W + 60); }
            ctx.strokeStyle = 'rgba(220,240,255,' + p.a + ')';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.l * 0.12, p.y - p.l); ctx.stroke();
            break;
          case 'stars':
            p.t += p.s;
            ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.65 * Math.abs(Math.sin(p.t))) + ')';
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
            break;
          case 'bokeh':
            p.x += p.vx; p.y += p.vy;
            if (p.y < -50) { p.y = H + 40; p.x = rnd(0, W); }
            ctx.globalAlpha = p.a;
            ctx.fillStyle = p.c;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
            ctx.globalAlpha = 1;
            break;
          case 'sprinkles':
            p.y += p.v; p.r += p.vr;
            if (p.y > H + 20) { p.y = -20; p.x = rnd(0, W); }
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
            ctx.fillStyle = p.c; ctx.globalAlpha = 0.85;
            roundRect(-p.w / 2, -2, p.w, 4, 2);
            ctx.restore();
            break;
          case 'pixels':
            p.y -= p.v;
            if (p.y < -10) { p.y = H + 10; }
            ctx.globalAlpha = 0.55; ctx.fillStyle = p.c; ctx.fillRect(p.x, Math.round(p.y / 4) * 4, p.s, p.s); ctx.globalAlpha = 1;
            break;
          case 'steam':
            p.y -= p.v; p.ph += 0.01;
            if (p.y < -p.r) { p.y = H + p.r; p.x = rnd(0, W); }
            var g = ctx.createRadialGradient(p.x + Math.sin(p.ph) * 20, p.y, 0, p.x, p.y, p.r);
            g.addColorStop(0, 'rgba(255,255,255,' + p.a + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
            break;
          case 'birds':
            p.x += p.v; p.ph += 0.12;
            if (p.x > W + 30) { p.x = rnd(-200, -30); p.y = rnd(H * 0.08, H * 0.4); }
            var f = Math.sin(p.ph) * p.s * 0.5;
            ctx.strokeStyle = 'rgba(60,20,40,.55)'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(p.x - p.s, p.y - f); ctx.quadraticCurveTo(p.x - p.s / 2, p.y - p.s / 3, p.x, p.y);
            ctx.quadraticCurveTo(p.x + p.s / 2, p.y - p.s / 3, p.x + p.s, p.y - f); ctx.stroke();
            break;
          case 'sparkle':
            p.t += 0.04;
            var a = Math.max(0, Math.sin(p.t));
            ctx.globalAlpha = a * 0.8; ctx.fillStyle = p.c;
            star4(p.x, p.y, p.s * (0.6 + a * 0.6));
            ctx.globalAlpha = 1;
            break;
          case 'grain':
            break;
          default:
            p.y += p.v; p.ph += 0.02;
            if (p.v > 0 && p.y > H + 30) { p.y = -30; p.x = rnd(0, W); }
            if (p.v < 0 && p.y < -30) { p.y = H + 30; p.x = rnd(0, W); }
            ctx.save(); ctx.translate(p.x + Math.sin(p.ph) * 14, p.y); ctx.rotate(p.r + Math.sin(p.ph) * 0.3);
            ctx.globalAlpha = 0.8; ctx.font = p.s + 'px serif'; ctx.textAlign = 'center';
            ctx.fillText(p.e, 0, 0);
            ctx.restore();
        }
      }
      if (scene().shooting) drawShooting();
      if (!reduced) raf = w.requestAnimationFrame(draw);
    }
    function drawShooting() {
      shootT -= 1;
      if (shootT <= 0) {
        shooting.push({ x: rnd(W * 0.2, W * 1.1), y: rnd(-20, H * 0.35), v: rnd(9, 14), life: 1 });
        shootT = rnd(140, 320);
      }
      shooting = shooting.filter(function (s) {
        s.x -= s.v; s.y += s.v * 0.45; s.life -= 0.018;
        var g = ctx.createLinearGradient(s.x, s.y, s.x + 90, s.y - 40);
        g.addColorStop(0, 'rgba(255,255,255,' + s.life + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + 90, s.y - 40); ctx.stroke();
        return s.life > 0;
      });
    }
    function roundRect(x, y, wd, ht, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + wd, y, x + wd, y + ht, r); ctx.arcTo(x + wd, y + ht, x, y + ht, r);
      ctx.arcTo(x, y + ht, x, y, r); ctx.arcTo(x, y, x + wd, y, r); ctx.fill();
    }
    function star4(x, y, s) {
      ctx.beginPath(); ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s);
      ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s); ctx.fill();
    }
    function start() {
      size();
      kind = scene().fx || 'hearts';
      parts = [];
      var n = count(kind);
      for (var i = 0; i < n; i++) parts.push(make(kind));
      shooting = [];
      shootT = 60;
      if (raf) w.cancelAnimationFrame(raf);
      draw();
    }
    function shoot(n) {
      for (var i = 0; i < n; i++) shooting.push({ x: rnd(W * 0.3, W * 1.2), y: rnd(-30, H * 0.5), v: rnd(10, 16), life: 1 });
    }
    w.addEventListener('resize', function () { start(); });
    return { start: start, shoot: shoot };
  })();

  // ---- screens ----------------------------------------------------------------------
  var transition;
  function show(name) {
    clearTimeout(transition);
    current = name;
    screens.forEach(function (s) { s.hidden = s.getAttribute('data-screen') !== name; });
    if (name !== 'ask') parkNo();
    d.body.setAttribute('data-at', name);
    w.scrollTo(0, 0);
  }

  function burst(fromEl, count) {
    var box = $('chBurst');
    var r = fromEl ? fromEl.getBoundingClientRect() : { left: w.innerWidth / 2, top: w.innerHeight / 2, width: 0, height: 0 };
    var x = r.left + r.width / 2;
    var y = r.top + r.height / 2;
    var set = (card.float || []).concat(['💖', '✨', '🎉', '💕']);
    for (var i = 0; i < (count || 28); i++) {
      var s = d.createElement('span');
      var a = Math.random() * Math.PI * 2;
      var dist = 120 + Math.random() * Math.min(w.innerWidth, 520) * 0.6;
      if (i % 3 === 0) {
        s.className = 'is-bit';
        s.style.background = [card.accent, '#ffffff', (card.bg || [])[1] || '#FFC2D4'][Math.floor(Math.random() * 3)];
      } else {
        s.textContent = set[i % set.length];
      }
      s.style.setProperty('--sx', x + 'px');
      s.style.setProperty('--sy', y + 'px');
      s.style.setProperty('--tx', Math.cos(a) * dist + 'px');
      s.style.setProperty('--ty', Math.sin(a) * dist - 80 + 'px');
      s.style.setProperty('--r', (Math.random() * 360 - 180) + 'deg');
      s.style.setProperty('--s', (20 + Math.random() * 18) + 'px');
      box.appendChild(s);
      setTimeout(function (el) { return function () { el.remove(); }; }(s), 1500);
    }
  }

  function flash() {
    var f = $('chFlash');
    f.classList.remove('is-on');
    void f.offsetWidth;
    f.classList.add('is-on');
  }

  // ---- the runaway No ---------------------------------------------------------------
  var noBtn = $('chNo');
  var yesBtn = $('chYes');
  var tries = 0;
  var lastDodge = 0;

  function noLines() {
    var lines = card.no && card.no.length ? card.no.slice() : ['Nahi', 'Pakka? 🥺', 'Theek hai… haan? 😌'];
    if (scene().no) lines[0] = scene().no;
    return lines;
  }
  function gaveUp() { return tries >= noLines().length - 1; }

  // Loose, the button lives on <body>: the screen's entry animation would
  // otherwise make position:fixed relative to the screen.
  function parkNo() {
    noBtn.classList.remove('is-loose');
    noBtn.style.left = noBtn.style.top = '';
    if (noBtn.parentNode !== $('chBtns')) $('chBtns').appendChild(noBtn);
  }

  function resetNo() {
    tries = 0;
    parkNo();
    noBtn.classList.remove('is-yes');
    noBtn.textContent = noLines()[0];
    yesBtn.style.setProperty('--grow', '1');
    noBtn.style.setProperty('--shrink', '1');
  }

  function onNoTry() {
    if (scene().art === 'cone' && scoops < 7) {
      scoops++;
      $('chArt').innerHTML = artHtml();
    }
  }

  function dodge() {
    if (gaveUp()) return;
    lastDodge = Date.now();
    tries++;
    onNoTry();
    var lines = noLines();
    noBtn.textContent = lines[Math.min(tries, lines.length - 1)];
    var room = (w.innerWidth - 24) / Math.max(1, yesBtn.offsetWidth);
    yesBtn.style.setProperty('--grow', String(Math.min(1.6, room, 1 + tries * 0.12)));
    noBtn.style.setProperty('--shrink', String(Math.max(0.78, 1 - tries * 0.04)));
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
    if (gaveUp()) {
      noBtn.classList.add('is-yes');
      yesBtn.classList.add('ch-shake');
      setTimeout(function () { yesBtn.classList.remove('ch-shake'); }, 450);
      return;
    }
    var vw = w.innerWidth;
    var vh = w.innerHeight;
    var bw = noBtn.offsetWidth + 20;
    var bh = noBtn.offsetHeight + 20;
    var yr = yesBtn.getBoundingClientRect();
    var x = 0;
    var y = 0;
    for (var i = 0; i < 14; i++) {
      x = 12 + Math.random() * Math.max(10, vw - bw - 24);
      y = 70 + Math.random() * Math.max(10, vh - bh - 150);
      var hitsYes = x < yr.right + 12 && x + bw > yr.left - 12 && y < yr.bottom + 12 && y + bh > yr.top - 12;
      if (!hitsYes) break;
    }
    if (!noBtn.classList.contains('is-loose')) {
      var r = noBtn.getBoundingClientRect();
      noBtn.style.left = r.left + 'px';
      noBtn.style.top = r.top + 'px';
      noBtn.classList.add('is-loose');
      d.body.appendChild(noBtn);
      noBtn.getBoundingClientRect();
    }
    noBtn.style.left = x + 'px';
    noBtn.style.top = y + 'px';
  }

  noBtn.addEventListener('pointerenter', function (ev) {
    if (ev.pointerType === 'mouse') dodge();
  });
  noBtn.addEventListener('pointerdown', function (ev) {
    if (gaveUp()) return;
    ev.preventDefault();
    dodge();
  });
  noBtn.addEventListener('click', function () {
    if (gaveUp() && Date.now() - lastDodge > 350) return goYes(noBtn);
    if (Date.now() - lastDodge > 350) dodge();
  });
  yesBtn.addEventListener('click', function () { goYes(yesBtn); });

  function goYes(from) {
    clearTimeout(transition);
    var sc = scene();
    parkNo();
    var wait = 700;
    if (sc.stamp) {
      $('chStamp').classList.add('is-on');
      wait = 1300;
    }
    if (sc.flash) flash();
    if (sc.shooting) fx.shoot(6);
    burst(from, 34);
    transition=setTimeout(function () { show('yes'); }, reduced?0:wait);
  }

  $('chRealNo').addEventListener('click', function () { show('no'); });
  $('chBack').addEventListener('click', function () { show('ask'); });

  // ---- when picker ------------------------------------------------------------------
  var picked = '';
  function paintWhenPicker() {
    var box = $('chWhen');
    var own = $('chWhenOwn');
    var opts = (card.when || []).filter(function (x) { return x && x !== 'Tum batao'; });
    if (!opts.length) opts = ['Aaj', 'Kal', 'Is weekend'];
    box.innerHTML = '';
    picked = '';
    own.hidden = true;
    own.value = '';
    opts.concat(['✍️ Khud likho']).forEach(function (label, i, all) {
      var b = d.createElement('button');
      b.type = 'button';
      b.className = 'ch-chip';
      b.textContent = label;
      b.addEventListener('click', function () {
        [].forEach.call(box.children, function (c) { c.classList.remove('is-on'); });
        b.classList.add('is-on');
        var isOwn = i === all.length - 1;
        own.hidden = !isOwn;
        picked = isOwn ? '' : label;
        if (isOwn) own.focus();
      });
      box.appendChild(b);
    });
  }

  // ---- send -------------------------------------------------------------------------
  function finish(kind, err) {
    var from = card.from || 'Unhe';
    $('chDoneBig').textContent = mode==='preview'?'Preview only':(kind === 'yes' ? 'Bhej diya! 💌' : 'Bata diya 🌷');
    $('chDoneLine').textContent = mode !== 'live'
      ? 'Preview hai — asli link pe jawab ' + from + ' tak jayega.'
      : (kind === 'yes' ? from + ' ko bata diya. Ab taiyaar ho jao ✨' : 'Take care. Poochne waale ko bhi achha lagega ki tumne bataya.');
    var e = $('chErr');
    e.textContent = err || '';
    e.hidden = !err;
    show('done');
    if (kind === 'yes' && !err) setTimeout(function () { burst(null, 40); }, 200);
  }

  [].forEach.call(d.querySelectorAll('[data-send]'), function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-send');
      if(mode!=='live')return finish(kind)
      var when=picked||($('chWhenOwn').hidden?'':$('chWhenOwn').value.trim())
      var note=$(kind==='yes'?'chNoteYes':'chNoteNo').value.trim()
      var label=btn.textContent
      btn.disabled=true;btn.textContent='Bhej rahe hain…'
      const channel=new MessageChannel()
      var timeout=setTimeout(()=>feedback(false),20000)
      function feedback(ok){
        clearTimeout(timeout);channel.port1.close()
        btn.textContent=label;btn.disabled=false
        if(ok){boot.answered=kind;finish(kind)}
        else btn.textContent='Could not send. Tap to retry.'
      }
      channel.port1.onmessage=e=>{
        feedback(e.data===true)
        if(e.data==='limited')btn.textContent='Please wait a minute, then tap to retry.'
      }
      parent.postMessage({type:'heartsy:reply',kind,when:kind==='yes'?when:'',note},'*',[channel.port2])
    })
  })

  function open() {
    var box = $('chOpen');
    if (box.classList.contains('is-open')) return;
    box.classList.add('is-open');
    var sc = scene();
    var wait = { curtain: 1300, call: 700, arcade: 900, polaroid: 1500, star: 1000 }[sc.intro] || 1100;
    if (sc.intro === 'star') fx.shoot(4);
    transition=setTimeout(function () {
      if (sc.flash) flash();
      show('ask');
    }, reduced ? 200 : wait);
  }
  $('chOpen').addEventListener('click', open);
  $('chOpen').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  $('chIntroTap').addEventListener('click', open);

  function previous() {
    var pill = $('chBefore');
    if (mode === 'live' && boot.answered) {
      pill.textContent = boot.answered === 'yes' ? 'Tumne pehle haan bola tha 💖 — badal bhi sakte ho' : 'Tumne pehle mana kiya tha — mann badla? 🙂';
      pill.hidden = false;
    }
  }

  // ---- preview (inside the creator) -------------------------------------------------
  if (mode === 'preview') {
    w.addEventListener('message', function (ev) {
      if (ev.source!==w.parent || ev.origin !== w.location.origin || !ev.data || typeof ev.data !== 'object') return;
      if (ev.data.type === 'chalein:card' && ev.data.card) {
        // A new plan has its own opening (envelope, curtain, call…), so show it
        // again; typing names or the line keeps whatever screen is open.
        var keep = ev.data.card.plan !== card.plan ? 'intro'
          : (current === 'ask' || current === 'yes' || current === 'no' ? current : 'intro');
        apply(ev.data.card);
        show(keep);
      }
      if (ev.data.type === 'chalein:screen') {
        if (ev.data.card) apply(ev.data.card);
        if (ev.data.screen === 'intro') paintIntro();
        show(ev.data.screen || 'ask');
      }
    });
    if (w.parent && w.parent !== w) w.parent.postMessage({ type: 'chalein:ready' }, w.location.origin);
  }

  apply(card);
  previous();
  var want = mode === 'preview' ? new URLSearchParams(w.location.search).get('screen') : '';
  show(mode === 'preview' ? (['ask', 'yes', 'no'].indexOf(want) >= 0 ? want : 'intro') : 'intro');
})(window, document);
