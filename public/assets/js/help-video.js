/*
 * ▶ how-to popups. Any link with data-help-video opens its video in a
 * step-by-step popup instead of leaving the page; without JS it is a plain
 * link to /help#slug. Rendered by views/partials/help-video-link.php.
 *
 * window.DSC_HELP (views/partials/help-video-data.php) holds every video
 * and the step order of each flow, so the popup can go Back / Next through
 * "Step 4 of 9". Without it, the popup shows the one video it was given.
 *
 * Fullscreen: the <video> is what goes fullscreen (its own controls), and it
 * is always object-fit:contain — a 9:16 video must never be cropped to fill
 * a wide screen (the 2026-11-25 "video cut in fullscreen" bug was cover).
 */
(function () {
  if (window.__dscHelpVideo) return;
  window.__dscHelpVideo = true;

  var F = '"DM Sans",system-ui,-apple-system,sans-serif';
  var css = '' +
    '.hvl{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;border:1px solid rgba(168,98,106,.35);background:#FFF8F5;color:#8E4B53;font:600 13px/1.2 ' + F + ';text-decoration:none;cursor:pointer;white-space:nowrap}' +
    '.hvl:hover{background:#FBEDEA;color:#7A3B43}' +
    '.hvl svg{width:14px;height:14px;flex:0 0 auto}' +
    '.hvp{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 14px max(12px,env(safe-area-inset-bottom));' +
      'background:radial-gradient(120% 80% at 50% 0%,rgba(92,52,60,.82),rgba(26,18,22,.9));-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);' +
      'font-family:' + F + ';animation:hvpIn .22s ease-out}' +
    '@keyframes hvpIn{from{opacity:0}to{opacity:1}}' +
    '.hvp *{box-sizing:border-box}' +
    '.hvp__box{width:min(440px,100%);max-height:100%;display:flex;flex-direction:column;align-items:stretch;gap:12px}' +
    '.hvp__head{display:flex;align-items:center;gap:12px;color:#fff}' +
    '.hvp__ttl{flex:1;min-width:0;font:500 15px/1.3 ' + F + ';color:rgba(255,255,255,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.hvp__ttl b{color:#fff;font-weight:600}' +
    '.hvp__x{flex:0 0 auto;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}' +
    '.hvp__x:hover{background:rgba(255,255,255,.2)}' +
    '.hvp__x svg{width:18px;height:18px}' +
    /* the card: a soft brand frame around the video */
    '.hvp__card{position:relative;align-self:center;padding:8px;border-radius:30px;background:linear-gradient(160deg,#FFFDF8 0%,#F3D9D7 55%,#E2DCEE 100%);box-shadow:0 30px 70px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.35) inset}' +
    /* height decides the size, aspect-ratio the width: the whole 9:16 frame always fits, never cropped */
    '.hvp__media{position:relative;height:min(calc((min(440px,100vw - 28px) - 16px) * 16 / 9),calc(100vh - 230px));height:min(calc((min(440px,100vw - 28px) - 16px) * 16 / 9),calc(100dvh - 230px));min-height:240px;aspect-ratio:9/16;border-radius:22px;overflow:hidden;background:#F8F3EA}' +
    '.hvp__media video{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain;background:#F8F3EA}' +
    '.hvp video:fullscreen{object-fit:contain!important;background:#000!important;border-radius:0!important}' +
    '.hvp video:-webkit-full-screen{object-fit:contain!important;background:#000!important;border-radius:0!important}' +
    '.hvp__cap{margin:0;text-align:center;color:rgba(255,255,255,.86);font:500 14px/1.4 ' + F + ';min-height:1.4em}' +
    '.hvp__foot{display:flex;align-items:center;gap:10px}' +
    '.hvp__btn{flex:0 0 auto;min-width:112px;height:48px;padding:0 18px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:6px;font:600 16px/1 ' + F + ';cursor:pointer;text-decoration:none;border:0;transition:transform .15s,background .15s,opacity .15s}' +
    '.hvp__btn svg{width:16px;height:16px}' +
    '.hvp__btn:active{transform:scale(.97)}' +
    '.hvp__back{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.22)}' +
    '.hvp__back:hover{background:rgba(255,255,255,.18)}' +
    '.hvp__back[disabled]{opacity:.35;cursor:default}' +
    '.hvp__next{background:linear-gradient(135deg,#C98287,#A8626A);color:#fff;box-shadow:0 8px 22px rgba(168,98,106,.45)}' +
    '.hvp__next:hover{color:#fff;filter:brightness(1.06)}' +
    '.hvp__next.is-done{animation:hvpPulse 1.4s ease-in-out infinite}' +
    '@keyframes hvpPulse{0%,100%{box-shadow:0 8px 22px rgba(168,98,106,.45),0 0 0 0 rgba(243,217,215,.55)}50%{box-shadow:0 8px 22px rgba(168,98,106,.45),0 0 0 9px rgba(243,217,215,0)}}' +
    '.hvp__dots{flex:1;display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap}' +
    '.hvp__dot{width:8px;height:8px;padding:0;border:0;border-radius:99px;background:rgba(255,255,255,.3);cursor:pointer;transition:width .2s,background .2s}' +
    '.hvp__dot.on{width:22px;background:#F3D9D7}' +
    '.hvp__all{align-self:center;color:rgba(255,255,255,.7);font:500 13px/1.3 ' + F + ';text-decoration:none}' +
    '.hvp__all:hover{color:#fff}' +
    '@media (max-width:400px){.hvp__btn{min-width:92px;height:46px;font-size:15px;padding:0 14px}.hvp__dots{gap:5px}.hvp__dot{width:7px;height:7px}.hvp__dot.on{width:16px}}' +
    '@media (max-height:640px){.hvp__cap,.hvp__all{display:none}.hvp__media{height:min(calc((min(440px,100vw - 28px) - 16px) * 16 / 9),calc(100dvh - 150px))}}' +
    '@media (prefers-reduced-motion:reduce){.hvp,.hvp__next.is-done{animation:none}}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var ARROW_L = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  var open = null;   // { wrap, video, list, i, ... }
  var lastFocus = null;

  function data() { return window.DSC_HELP || null; }

  /* The steps for a slug: its flow from DSC_HELP, or just itself. */
  function stepsFor(slug, a) {
    var D = data();
    if (D && D.v && D.v[slug]) {
      var flows = D.flows || {};
      for (var k in flows) {
        if (flows[k].indexOf(slug) !== -1) {
          return { list: flows[k].filter(function (s) { return !!D.v[s]; }), D: D };
        }
      }
      return { list: [slug], D: D };
    }
    var one = {};
    one[slug] = {
      t: a.getAttribute('data-title') || '',
      h: [a.getAttribute('data-title') || '', ''],
      s: '',
      src: a.getAttribute('data-src'),
      img: a.getAttribute('data-poster') || '',
      cta: null
    };
    return { list: [slug], D: { all: a.getAttribute('data-all') || '/help', v: one } };
  }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function close() {
    if (!open) return;
    var v = open.video;
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    v.pause(); v.removeAttribute('src'); v.load();
    open.wrap.remove();
    document.removeEventListener('keydown', onKey);
    document.documentElement.style.overflow = open.prevOverflow;
    open = null;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  function onKey(e) {
    if (!open) return;
    if (e.key === 'Escape') { if (!document.fullscreenElement) close(); return; }
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'VIDEO' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return; // let the player seek
    if (e.key === 'ArrowRight') { e.preventDefault(); go(open.i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(open.i - 1); }
  }

  function go(i) {
    if (!open) return;
    var n = open.list.length;
    if (i < 0 || i >= n) return;
    open.i = i;
    var slug = open.list[i];
    var it = open.D.v[slug];
    var v = open.video;

    open.ttl.innerHTML = '';
    if (n > 1) {
      open.ttl.appendChild(document.createTextNode('Step ' + (i + 1) + ' of ' + n + ' · '));
    }
    var b = document.createElement('b');
    b.textContent = it.t.replace(/^How to /, '').replace(/^./, function (c) { return c.toUpperCase(); });
    open.ttl.appendChild(b);
    open.wrap.setAttribute('aria-label', (n > 1 ? 'Step ' + (i + 1) + ' of ' + n + ': ' : '') + it.t);
    open.cap.textContent = it.s || '';

    v.pause();
    v.poster = it.img || '';
    v.src = it.src;
    v.setAttribute('aria-label', it.t);
    var p = v.play();
    if (p && p.catch) p.catch(function () {});

    open.back.disabled = i === 0;
    open.back.style.visibility = n > 1 ? '' : 'hidden';
    open.next.classList.remove('is-done');
    var last = i === n - 1;
    if (!last) {
      open.next.innerHTML = 'Next ' + ARROW_R;
      open.next.removeAttribute('href');
      open.next.dataset.mode = 'next';
    } else if (it.cta) {
      open.next.innerHTML = '';
      open.next.appendChild(document.createTextNode(it.cta[1] + ' '));
      open.next.insertAdjacentHTML('beforeend', ARROW_R);
      open.next.href = it.cta[0];
      open.next.dataset.mode = 'link';
    } else {
      open.next.innerHTML = 'Done';
      open.next.removeAttribute('href');
      open.next.dataset.mode = 'close';
    }

    open.dots.innerHTML = '';
    if (n > 1) {
      open.list.forEach(function (s, k) {
        var d = el('button', 'hvp__dot' + (k === i ? ' on' : ''));
        d.type = 'button';
        d.setAttribute('aria-label', 'Step ' + (k + 1) + ': ' + open.D.v[s].t);
        if (k === i) d.setAttribute('aria-current', 'step');
        d.addEventListener('click', function () { go(k); });
        open.dots.appendChild(d);
      });
    }

    // warm the next poster so the swap feels instant
    if (!last) { var im = new Image(); im.src = open.D.v[open.list[i + 1]].img || ''; }
  }

  function show(a) {
    close();
    var slug = a.getAttribute('data-help-video');
    var s = stepsFor(slug, a);
    var start = Math.max(0, s.list.indexOf(slug));
    lastFocus = a;

    var wrap = el('div', 'hvp');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');

    var box = el('div', 'hvp__box');

    var head = el('div', 'hvp__head');
    var ttl = el('div', 'hvp__ttl');
    ttl.setAttribute('aria-live', 'polite');
    var x = el('button', 'hvp__x', X);
    x.type = 'button';
    x.setAttribute('aria-label', 'Close video');
    x.addEventListener('click', close);
    head.appendChild(ttl);
    head.appendChild(x);

    var card = el('div', 'hvp__card');
    var media = el('div', 'hvp__media');
    var v = document.createElement('video');
    v.controls = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('controlslist', 'nodownload');
    v.preload = 'auto';
    media.appendChild(v);
    card.appendChild(media);

    var cap = el('p', 'hvp__cap');

    var foot = el('div', 'hvp__foot');
    var back = el('button', 'hvp__btn hvp__back', ARROW_L + ' Back');
    back.type = 'button';
    var dots = el('div', 'hvp__dots');
    var next = el('a', 'hvp__btn hvp__next');
    next.setAttribute('role', 'button');
    next.tabIndex = 0;
    foot.appendChild(back);
    foot.appendChild(dots);
    foot.appendChild(next);

    var all = el('a', 'hvp__all');
    all.href = s.D.all || '/help';
    all.textContent = 'All how-to videos →';

    box.appendChild(head);
    box.appendChild(card);
    box.appendChild(cap);
    box.appendChild(foot);
    box.appendChild(all);
    wrap.appendChild(box);

    back.addEventListener('click', function () { go(open.i - 1); });
    next.addEventListener('click', function (e) {
      var m = next.dataset.mode;
      if (m === 'link') { close(); return; }      // follow the CTA
      e.preventDefault();
      if (m === 'close') close(); else go(open.i + 1);
    });
    next.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next.click(); }
    });
    v.addEventListener('ended', function () { next.classList.add('is-done'); });
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });

    document.body.appendChild(wrap);
    open = {
      wrap: wrap, video: v, list: s.list, D: s.D, i: start,
      ttl: ttl, cap: cap, back: back, next: next, dots: dots,
      prevOverflow: document.documentElement.style.overflow
    };
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    go(start);
    x.focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-help-video]');
    if (!a) return;
    if (!a.getAttribute('data-src') && !(data() && data().v && data().v[a.getAttribute('data-help-video')])) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    show(a);
  }, true);

  // open a step from code (the /help page's "Play all steps" button)
  window.__dscHelpOpen = function (slug) {
    var D = data();
    if (!D || !D.v || !D.v[slug]) return;
    var a = document.createElement('a');
    a.setAttribute('data-help-video', slug);
    show(a);
  };
})();
