/**
 * DilSeCraft — "Also get a story video" add-on on the birthday, Diwali and
 * Bhai Dooj gifts (the looks are that gift's occasion's; CFG.gift names it).
 *
 * Like the scheduled reveal and "Send it to them": one card in the buy box,
 * its fee added to the builder's own total, and the pick stamped onto the
 * create-order request (story_video_on, story_video). The video is made from
 * the photos already in the gift and the name in its To field, so there is
 * nothing new to fill in; "See free preview" renders a small watermarked one
 * through /gifts/story-video/preview. The server bills and renders after
 * payment; this only collects.
 */
(function (w, d) {
  'use strict';

  var CFG = w.__GIFT_STORY_VIDEO__ || {};
  var ADDON = Number(CFG.addon) || 0;
  var LOOKS = Array.isArray(CFG.looks) ? CFG.looks : [];
  var KEY = 'dsc_story_video:' + w.location.pathname;
  var state = { on: false, look: LOOKS.length ? LOOKS[0].key : '' };
  var els = {};
  var polling = null;
  var tapTimer = null;

  function $(id) { return d.getElementById(id); }
  function money(n) { return typeof w.giftMoney === 'function' ? w.giftMoney(n) : '₹' + Math.round(n); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var NAME_FIELDS = Array.isArray(CFG.nameFields) && CFG.nameFields.length ? CFG.nameFields : ['giftTo', 'toName'];
  function nameEl() { for (var i = 0; i < NAME_FIELDS.length; i++) { var el = $(NAME_FIELDS[i]); if (el) return el; } return null; }
  function toName() { var el = nameEl(); return el ? el.value.trim() : ''; }
  function csrf() { var m = d.querySelector('meta[name="csrf-token"]'); return m ? m.content : ''; }

  function save() { try { w.sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function load() {
    try {
      var s = JSON.parse(w.sessionStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') {
        state.on = !!s.on;
        if (LOOKS.some(function (l) { return l.key === s.look; })) state.look = s.look;
      }
    } catch (e) {}
  }
  function syncPrice() {
    if (typeof w.DilSeGiftCouponSync === 'function') { try { w.DilSeGiftCouponSync(); } catch (e) {} }
  }

  function styles() {
    if ($('gsvStyles')) return;
    var st = d.createElement('style');
    st.id = 'gsvStyles';
    st.textContent =
      '.gsv-looks{display:flex;gap:10px;margin:10px 0 6px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}'
      + '.gsv-look{all:unset;cursor:pointer;flex:0 0 86px;display:flex;flex-direction:column;gap:4px;text-align:center;font-size:.72rem;line-height:1.2}'
      + '.gsv-thumb{position:relative;display:block;width:86px;aspect-ratio:9/16;border-radius:11px;overflow:hidden;border:2px solid transparent;background:#1a1530}'
      + '.gsv-thumb img,.gsv-thumb video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}'
      + '.gsv-thumb video{opacity:0;transition:opacity .25s}'
      + '.gsv-thumb.is-playing video{opacity:1}'
      + '.gsv-look[aria-checked="true"] .gsv-thumb{border-color:var(--gift-rose,#FF3D7F);box-shadow:0 0 0 3px rgba(255,61,127,.18)}'
      + '.gsv-look:focus-visible .gsv-thumb{outline:3px solid var(--gift-haldi,#FFC53D);outline-offset:2px}'
      + '.gsv-try{display:inline-flex;align-items:center;gap:7px;border:1.5px solid var(--gift-rose,#FF3D7F);background:transparent;color:inherit;border-radius:999px;padding:8px 14px;font:inherit;font-weight:700;font-size:.86rem;cursor:pointer}'
      + '.gsv-try[disabled]{opacity:.6;cursor:wait}'
      + '.gsv-modal{position:fixed;inset:0;z-index:100000;background:rgba(8,6,30,.92);display:flex;align-items:center;justify-content:center;padding:16px}'
      + '.gsv-modal[hidden]{display:none}'
      + '.gsv-box{position:relative;width:min(300px,82vw);display:flex;flex-direction:column;gap:10px;align-items:center}'
      + '.gsv-phone{position:relative;width:100%;aspect-ratio:9/16;border-radius:26px;overflow:hidden;background:#000;border:7px solid #15151a;box-shadow:0 20px 50px rgba(0,0,0,.45)}'
      + '.gsv-phone video{width:100%;height:100%;object-fit:cover;display:block}'
      + '.gsv-wait{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;text-align:center;padding:18px;background:rgba(10,14,40,.72)}'
      + '.gsv-wait[hidden]{display:none}'
      + '.gsv-tap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border:0;padding:0;background:rgba(0,0,0,.35);color:#fff;font:inherit;font-weight:800;font-size:.95rem;cursor:pointer}'
      + '.gsv-tap[hidden]{display:none}'
      + '.gsv-tap i{width:64px;height:64px;border-radius:50%;background:#FF3D7F;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.35)}'
      + '.gsv-tap i:after{content:"";margin-left:5px;border-style:solid;border-width:12px 0 12px 19px;border-color:transparent transparent transparent #fff}'
      + '.gsv-pct{font-size:2rem;font-weight:800}'
      + '.gsv-bar{width:80%;height:6px;border-radius:9px;background:rgba(255,255,255,.25);overflow:hidden}'
      + '.gsv-bar span{display:block;height:100%;width:3%;background:#FFC53D;transition:width .4s}'
      + '.gsv-close{position:absolute;top:-6px;right:-6px;width:38px;height:38px;border-radius:50%;border:0;background:#fff;color:#141046;font-size:1.3rem;cursor:pointer;z-index:2;box-shadow:0 4px 14px rgba(0,0,0,.3)}'
      + '.gsv-cap{margin:0;color:#fff;font-size:.82rem;text-align:center;line-height:1.4}'
      + '.gsv-add{border:0;border-radius:999px;padding:11px 18px;background:#FF3D7F;color:#fff;font:inherit;font-weight:800;cursor:pointer;width:100%}';
    d.head.appendChild(st);
  }

  function paint() {
    if (!els.box) return;
    els.box.classList.toggle('is-on', state.on);
    els.on.checked = state.on;
    els.body.hidden = !state.on;
    Array.prototype.forEach.call(els.looks.children, function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-key') === state.look ? 'true' : 'false');
    });
    var name = toName();
    els.summary.textContent = name
      ? 'Made from this gift’s photos and the name “' + name + '”. After payment, download it from your gift page.'
      : 'Made from this gift’s photos and their name. After payment, download it from your gift page.';
    els.addBtn.textContent = state.on ? 'Added to your order ✓' : 'Add it for ' + money(ADDON);
  }

  function changed() { save(); paint(); syncPrice(); playThumbs(); }

  // The look thumbnails are the looks' own small silent videos, looping while
  // the card is open and on screen; nothing loads until then.
  var thumbIO = null;
  function playThumbs() {
    if (!els.looks) return;
    var thumbs = els.looks.querySelectorAll('.gsv-thumb');
    var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in w)) return;
    if (!thumbIO) {
      thumbIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var v = e.target.querySelector('video');
          if (!v) return;
          if (e.isIntersecting) {
            if (!v.src) {
              v.src = v.getAttribute('data-src');
              v.addEventListener('playing', function () { e.target.classList.add('is-playing'); });
            }
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
          } else if (v.src) {
            v.pause();
          }
        });
      }, { threshold: 0.4 });
      Array.prototype.forEach.call(thumbs, function (th) { thumbIO.observe(th); });
    } else {
      // switched on/off: re-check what is on screen
      Array.prototype.forEach.call(thumbs, function (th) { thumbIO.unobserve(th); thumbIO.observe(th); });
    }
  }

  function build(buyBox) {
    styles();
    var box = d.createElement('section');
    box.className = 'gift-reveal gift-story-video';
    box.id = 'giftStoryVideo';
    var looks = LOOKS.map(function (l) {
      return '<button type="button" class="gsv-look" role="radio" data-key="' + esc(l.key) + '" aria-checked="false">'
        + '<span class="gsv-thumb"><img src="' + esc(l.poster) + '" alt="" loading="lazy" width="86" height="153">'
        + (l.video ? '<video data-src="' + esc(l.video) + '" muted loop playsinline preload="none" aria-hidden="true"></video>' : '')
        + '</span><span>' + esc(l.title) + '</span></button>';
    }).join('');
    box.innerHTML =
      '<label class="gift-reveal__head">'
      + '<span class="gift-reveal__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10.5 9.5v5l4-2.5z"/></svg></span>'
      + '<span class="gift-reveal__copy"><strong>Also get a story video <em>New</em></strong>'
      + '<small>A 14-second 9:16 video with these photos and their name, for your Instagram story or WhatsApp status.</small></span>'
      + '<span class="gift-reveal__price">+' + money(ADDON) + '</span>'
      + '<input type="checkbox" class="gift-reveal__switch" id="giftStoryVideoOn" role="switch" aria-label="Also get a story video">'
      + '</label>'
      // the looks play even while the add-on is off: they are what sells it
      + '<div class="gsv-looks" role="radiogroup" aria-label="Video look" id="gsvLooks">' + looks + '</div>'
      + '<div class="gift-reveal__body" id="giftStoryVideoBody" hidden>'
      + '<button type="button" class="gsv-try" id="gsvTry"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg> See free preview</button>'
      + '<p class="gift-reveal__when" id="gsvSummary"></p>'
      + '<p class="gift-error" id="gsvErr" hidden></p>'
      + '</div>';

    var after = $('giftNotify') || $('giftReveal') || $('buyPriceNote');
    if (after && after.parentNode === buyBox) buyBox.insertBefore(box, after.nextSibling);
    else buyBox.insertBefore(box, buyBox.firstChild);

    var modal = d.createElement('div');
    modal.className = 'gsv-modal';
    modal.id = 'gsvModal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Story video preview');
    modal.innerHTML =
      '<div class="gsv-box">'
      + '<button type="button" class="gsv-close" id="gsvClose" aria-label="Close preview">&times;</button>'
      + '<div class="gsv-phone"><video id="gsvVideo" playsinline controls loop preload="auto"></video>'
      + '<button type="button" class="gsv-tap" id="gsvTap" hidden aria-label="Play the preview"><i aria-hidden="true"></i>Tap to play</button>'
      + '<div class="gsv-wait" id="gsvWait"><span class="gsv-pct" id="gsvPct">0%</span><div class="gsv-bar"><span id="gsvBar"></span></div><span id="gsvWaitText">Making your preview…</span></div></div>'
      + '<p class="gsv-cap">Small and watermarked. The video you buy is 720×1280 with no watermark.</p>'
      + '<button type="button" class="gsv-add" id="gsvAdd"></button>'
      + '</div>';
    d.body.appendChild(modal);

    els = {
      box: box, on: $('giftStoryVideoOn'), body: $('giftStoryVideoBody'), looks: $('gsvLooks'),
      tryBtn: $('gsvTry'), summary: $('gsvSummary'), err: $('gsvErr'),
      modal: modal, video: $('gsvVideo'), wait: $('gsvWait'), pct: $('gsvPct'), bar: $('gsvBar'),
      waitText: $('gsvWaitText'), addBtn: $('gsvAdd'), tap: $('gsvTap')
    };
    // a browser that blocked the autoplay (Brave by default) never starts it:
    // the tap is a real click, which every browser lets play (owner, 2026-12-25)
    els.tap.addEventListener('click', function () {
      var v = els.video;
      v.muted = false;
      if (v.readyState === 0) v.load();
      var p = v.play();
      if (p && p.then) {
        p.then(function () { els.tap.hidden = true; }, function () { v.muted = true; v.play().then(function () { els.tap.hidden = true; }, function () {}); });
      } else {
        els.tap.hidden = true;
      }
    });
    els.video.addEventListener('playing', function () { els.tap.hidden = true; if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; } });

    els.on.addEventListener('change', function () { state.on = this.checked; changed(); });
    els.looks.addEventListener('click', function (e) {
      var b = e.target.closest('.gsv-look');
      if (!b) return;
      state.look = b.getAttribute('data-key');
      changed();
    });
    els.tryBtn.addEventListener('click', preview);
    $('gsvClose').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
    els.addBtn.addEventListener('click', function () {
      if (!state.on) { state.on = true; changed(); }
      closeModal();
      els.box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    var to = nameEl();
    if (to) to.addEventListener('input', paint);
  }

  function showErr(msg) { els.err.textContent = msg || ''; els.err.hidden = !msg; }
  function closeModal() {
    els.modal.hidden = true;
    els.video.pause();
    els.tap.hidden = true;
    if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
    if (polling) { clearTimeout(polling); polling = null; }
    els.tryBtn.disabled = false;
  }

  function preview() {
    showErr('');
    if (!toName()) { showErr('Write their name in the gift first — it goes into the video.'); return; }
    els.tryBtn.disabled = true;
    els.modal.hidden = false;
    els.wait.hidden = false;
    els.video.removeAttribute('src');
    els.pct.textContent = '0%';
    els.bar.style.width = '3%';
    els.waitText.textContent = 'Making your preview…';
    paint();
    var fd = new FormData();
    fd.append('_csrf_token', csrf());
    fd.append('to', toName());
    fd.append('variety', state.look);
    if (CFG.gift) fd.append('gift', CFG.gift);
    fetch(CFG.preview, { method: 'POST', body: fd, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.error || !data.status) throw new Error(data.error || 'The preview could not start.');
        poll(data.status, 0);
      })
      .catch(function (e) { closeModal(); showErr(e.message || 'No internet. Check your connection and try again.'); });
  }

  /** Plays with sound if allowed, else muted; still not playing after a few seconds → "Tap to play". */
  function startVideo(src) {
    var v = els.video;
    els.tap.hidden = true;
    v.muted = false;
    v.src = src;
    var p = v.play();
    if (p && p.catch) {
      p.catch(function () { v.muted = true; v.play().catch(function () { els.tap.hidden = false; }); });
    }
    if (tapTimer) clearTimeout(tapTimer);
    tapTimer = setTimeout(function () {
      tapTimer = null;
      if (!els.modal.hidden && (v.paused || v.currentTime === 0)) els.tap.hidden = false;
    }, 3500);
  }

  function poll(url, tries) {
    fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (st) {
      if (els.modal.hidden) return;
      if (st.status === 'queued') {
        els.waitText.textContent = st.ahead > 0 ? st.ahead + ' video' + (st.ahead > 1 ? 's' : '') + ' ahead of yours…' : 'Starting…';
      } else if (st.status === 'running') {
        var p = Math.max(3, st.progress || 3);
        els.pct.textContent = (st.progress || 0) + '%';
        els.bar.style.width = p + '%';
        els.waitText.textContent = 'Putting your photos in…';
      } else if (st.status === 'done' && st.video) {
        els.wait.hidden = true;
        startVideo(st.video);
        els.tryBtn.disabled = false;
        return;
      } else if (st.status === 'error' || st.status === 'missing' || st.error) {
        closeModal();
        showErr('The preview could not be made. Try again in a moment.');
        return;
      }
      if (tries < 200) polling = setTimeout(function () { poll(url, tries + 1); }, 900);
    }).catch(function () {
      if (tries < 200) polling = setTimeout(function () { poll(url, tries + 1); }, 2000);
    });
  }

  function patchFetch() {
    var orig = w.fetch;
    if (typeof orig !== 'function') return;
    w.fetch = function (input, init) {
      try {
        var u = typeof input === 'string' ? input : (input && input.url ? String(input.url) : '');
        if (u.indexOf('/create-order') !== -1 && init && init.body instanceof FormData) {
          if (state.on && state.look) {
            init.body.set('story_video_on', '1');
            init.body.set('story_video', state.look);
          } else {
            init.body.delete('story_video_on');
            init.body.delete('story_video');
          }
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
  }

  function init() {
    var buyBox = $('buyBox');
    if (!buyBox || $('giftStoryVideo') || !(ADDON > 0) || !LOOKS.length || !CFG.preview) return;
    load();
    build(buyBox);
    var baseTotal = w.DilSeGiftCartTotal;
    if (typeof baseTotal === 'function') {
      w.DilSeGiftCartTotal = function () { return baseTotal() + (state.on ? ADDON : 0); };
    }
    patchFetch();
    paint();
    syncPrice();
    playThumbs();
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();
})(window, document);
