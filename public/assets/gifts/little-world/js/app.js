/* ============================================================
   A LITTLE DIGITAL WORLD — the experience
   ------------------------------------------------------------
   intro → desktop → windows (memories · letter · song ·
   one more thing · secret + quiz) → final → replay
   Everything personal comes from js/config.js (via Store).
   ============================================================ */
(function () {
  'use strict';

  const $  = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canDrag = window.matchMedia('(min-width: 768px) and (pointer: fine)');

  let S = Store.init();

  /* ---------- timers that a replay can cancel ---------- */
  const timers = new Set();
  function later(fn, ms) {
    const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
    return id;
  }
  function clearTimers() { timers.forEach(clearTimeout); timers.clear(); }

  /* ---------- text helpers ---------- */
  function fill(str) {
    return String(str == null ? '' : str)
      .replace(/\{name1\}/g, S.name1 || '')
      .replace(/\{name2\}/g, S.name2 || '');
  }
  function parseDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function dateLong(iso) {
    const d = parseDate(iso);
    if (!d) return iso || '';
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  }
  function daysText(iso) {
    const d = parseDate(iso);
    if (!d) return '';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((today - d) / 86400000);
    if (days === 0) return 'day one ♡';
    if (days < 0) return `${-days} days to go ♡`;
    return `that's ${days.toLocaleString('en-GB')} days of us ♡`;
  }
  function fmtTime(s) {
    if (!isFinite(s) || s < 0) return '--:--';
    const m = Math.floor(s / 60), sec = Math.floor(s % 60);
    return m + ':' + String(sec).padStart(2, '0');
  }
  function centerOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
  }

  const toastEl = $('#toast');
  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 3200);
  }

  /* ---------- bind config text into the page ---------- */
  function bindAll() {
    const map = {
      dateLong: () => dateLong(S.relationshipDate),
      days: () => daysText(S.relationshipDate)
    };
    $$('[data-bind]').forEach(el => {
      const key = el.dataset.bind;
      el.textContent = map[key] ? map[key]() : fill(S[key]);
    });
    document.title = `a little world, made just for ${S.name2 || 'you'} ♡`;
    const showEditor = S.editor !== false;
    const fromLink = /[#&]w=/.test(location.hash);
    $$('[data-open-editor]').forEach(b => {
      b.hidden = !showEditor || (fromLink && b.classList.contains('chip-edit'));
    });
  }

  /* ---------- decorative twinkles ---------- */
  function sprinkle(host, n, colors) {
    host.textContent = '';
    for (let i = 0; i < n; i++) {
      const t = document.createElement('i');
      t.className = 'twinkle' + (i % 3 === 2 ? ' twinkle--dot' : '');
      t.style.left = (Math.random() * 96 + 2) + '%';
      t.style.top = (Math.random() * 94 + 3) + '%';
      t.style.setProperty('--s', (8 + Math.random() * 10).toFixed(1) + 'px');
      t.style.setProperty('--c', colors[i % colors.length]);
      t.style.setProperty('--d', (3 + Math.random() * 3).toFixed(2) + 's');
      t.style.setProperty('--delay', (-Math.random() * 5).toFixed(2) + 's');
      host.appendChild(t);
    }
  }


  /* ============================================================
     1 · OPENING
     ============================================================ */
  const intro = $('#intro');
  const browserWin = $('#introWindow');
  const btnYes = $('#btnYes');
  const btnNo = $('#btnNo');
  const noNote = $('#noNote');
  const comeIn = $('#comeIn');
  const desktop = $('#desktop');

  const NO_LINES = ['are you sure? ♡', 'hmm… wrong button', 'the other one ↖', 'pretty please?', 'okay, it says yes now ♡'];
  let noTries = 0, noX = 0, noY = 0;

  function dodge() {
    if (noTries >= NO_LINES.length - 1) {
      // it gives up and becomes a yes
      noTries = NO_LINES.length;
      noNote.textContent = NO_LINES[NO_LINES.length - 1];
      btnNo.textContent = 'YES ♡';
      btnNo.classList.remove('btn--ghost'); btnNo.classList.add('btn--primary');
      noX = 0; noY = 0; btnNo.style.transform = '';
      return;
    }
    noNote.textContent = NO_LINES[noTries];
    noTries++;

    const pad = 12;
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const r = btnNo.getBoundingClientRect();
    const win = browserWin.getBoundingClientRect();
    const yes = btnYes.getBoundingClientRect();
    const baseL = r.left - noX, baseT = r.top - noY;
    // stay near the window, always inside the viewport
    const minL = Math.max(pad, win.left - 30), maxL = Math.min(vw - r.width - pad, win.right - r.width + 30);
    const minT = Math.max(pad, win.top + 40), maxT = Math.min(vh - r.height - pad, win.bottom + 10);
    let L = baseL, T = baseT;
    for (let i = 0; i < 14; i++) {
      L = minL + Math.random() * Math.max(0, maxL - minL);
      T = minT + Math.random() * Math.max(0, maxT - minT);
      const far = Math.hypot(L - r.left, T - r.top) > 70;
      const clearOfYes = L + r.width < yes.left - 10 || L > yes.right + 10 || T + r.height < yes.top - 10 || T > yes.bottom + 10;
      if (far && clearOfYes) break;
    }
    noX = L - baseL; noY = T - baseT;
    btnNo.style.transform = `translate(${noX.toFixed(1)}px, ${noY.toFixed(1)}px)`;
  }
  btnNo.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && noTries < NO_LINES.length) dodge(); });
  btnNo.addEventListener('click', e => {
    if (noTries >= NO_LINES.length) { sayYes(); return; }
    e.preventDefault();
    dodge();
  });
  window.addEventListener('resize', () => {
    if (noTries < NO_LINES.length) { noX = noY = 0; btnNo.style.transform = ''; }
  });

  function floatHearts(n) {
    const glyphs = ['♡', '♥', '❤'];
    const colors = ['#D94F70', '#F3A9BA', '#A91E3B', '#D7AA55'];
    for (let i = 0; i < n; i++) {
      const h = document.createElement('span');
      h.className = 'float-heart';
      h.textContent = glyphs[i % glyphs.length];
      h.style.left = (5 + Math.random() * 90) + 'vw';
      h.style.setProperty('--s', (14 + Math.random() * 18).toFixed(0) + 'px');
      h.style.setProperty('--c', colors[i % colors.length]);
      h.style.setProperty('--d', (2.6 + Math.random() * 2).toFixed(2) + 's');
      h.style.setProperty('--dx', ((Math.random() - 0.5) * 120).toFixed(0) + 'px');
      h.style.setProperty('--rot', ((Math.random() - 0.5) * 60).toFixed(0) + 'deg');
      h.style.animationDelay = (Math.random() * 0.8).toFixed(2) + 's';
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 5600);
    }
  }

  let entered = false;
  function sayYes() {
    if (entered) return;
    entered = true;
    FX.sound.unlock();
    const c = centerOf(btnYes);
    FX.burst(c.x, c.y, { count: 34 });
    FX.sound.chime();
    floatHearts(reduce.matches ? 4 : 16);
    browserWin.classList.add('is-opening');
    intro.classList.add('is-leaving');

    later(() => {
      comeIn.classList.add('is-on');
      FX.burst(window.innerWidth / 2, window.innerHeight / 2, { count: 22, kinds: ['spark', 'spark', 'dot'], g: 40, lift: 20, max: 220 });
    }, 750);
    later(() => {
      intro.hidden = true;
      document.body.classList.remove('on-intro');
      showDesktop();
    }, 1500);
    later(() => comeIn.classList.remove('is-on'), 2700);
  }
  btnYes.addEventListener('click', sayYes);


  /* ============================================================
     2 · DESKTOP
     ============================================================ */
  const icons = $$('.icon');
  const ORDER = ['memories', 'letter', 'song', 'surprise', 'secret'];
  const seen = new Set();

  function showDesktop() {
    desktop.hidden = false;
    desktop.classList.add('is-entering');
    icons.forEach((ic, i) => ic.style.setProperty('--i', i));
    window.scrollTo(0, 0);
    updateProgress();
    later(() => desktop.classList.remove('is-entering'), 1600);
  }

  function updateProgress() {
    $('#progress').textContent = `${seen.size} / ${ORDER.length} opened`;
    const next = ORDER.find(n => !seen.has(n));
    icons.forEach(ic => {
      ic.classList.toggle('is-seen', seen.has(ic.dataset.win));
      ic.classList.toggle('is-next', ic.dataset.win === next);
    });
  }

  function tickClock() {
    const d = new Date();
    const day = new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(d);
    const time = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).format(d);
    $('#clock').textContent = `${day} ${time}`;
  }
  tickClock();
  setInterval(tickClock, 20000);

  icons.forEach(ic => ic.addEventListener('click', () => Win.open(ic.dataset.win)));


  /* ============================================================
     3 · WINDOWS
     ============================================================ */
  const layer = $('#winLayer');
  const Win = {
    current: null,
    opener: null,

    el(name) { return $('#win-' + name); },

    open(name) {
      const el = this.el(name);
      if (!el) return;
      if (this.current === name) return;
      if (this.current) this.el(this.current).hidden = true;
      else this.opener = document.activeElement;

      layer.hidden = false;
      el.hidden = false;
      el.classList.remove('is-settled');
      el.style.setProperty('--dx', '0px');
      el.style.setProperty('--dy', '0px');
      el.setAttribute('tabindex', '-1');
      // restart the entrance animation
      el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
      later(() => el.classList.add('is-settled'), 480);
      document.body.classList.add('is-locked');
      const body = $('.win__body', el);
      if (body) body.scrollTop = 0;
      this.current = name;
      el.focus({ preventScroll: true });

      seen.add(name);
      updateProgress();
      (HOOKS[name] || {}).open && HOOKS[name].open();
    },

    close() {
      if (!this.current) return;
      const name = this.current;
      this.el(name).hidden = true;
      layer.hidden = true;
      document.body.classList.remove('is-locked');
      this.current = null;
      (HOOKS[name] || {}).close && HOOKS[name].close();
      const back = icons.find(i => i.dataset.win === name) || this.opener;
      if (back && back.focus) back.focus({ preventScroll: true });
    }
  };

  layer.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { Win.close(); return; }
    const nx = e.target.closest('[data-next]');
    if (nx) Win.open(nx.dataset.next);
    if (e.target.closest('[data-final]')) Finale.show();
  });

  /* drag a window by its title bar (desktop + mouse only) */
  let drag = null;
  layer.addEventListener('pointerdown', e => {
    const bar = e.target.closest('.win__bar');
    if (!bar || !canDrag.matches || e.target.closest('button') || e.button !== 0) return;
    const win = bar.closest('.win');
    const r = win.getBoundingClientRect();
    const dx = parseFloat(win.style.getPropertyValue('--dx')) || 0;
    const dy = parseFloat(win.style.getPropertyValue('--dy')) || 0;
    drag = { win, sx: e.clientX, sy: e.clientY, dx, dy, baseL: r.left - dx, baseT: r.top - dy, w: r.width, h: r.height };
    win.classList.add('is-dragging', 'is-settled');
    bar.setPointerCapture(e.pointerId);
  });
  layer.addEventListener('pointermove', e => {
    if (!drag) return;
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 8;
    let nx = drag.dx + (e.clientX - drag.sx);
    let ny = drag.dy + (e.clientY - drag.sy);
    nx = Math.min(Math.max(nx, m - drag.baseL), vw - drag.w - m - drag.baseL);
    ny = Math.min(Math.max(ny, m - drag.baseT), Math.max(m - drag.baseT, vh - drag.h - m - drag.baseT));
    drag.win.style.setProperty('--dx', nx.toFixed(1) + 'px');
    drag.win.style.setProperty('--dy', ny.toFixed(1) + 'px');
  });
  const endDrag = () => { if (drag) { drag.win.classList.remove('is-dragging'); drag = null; } };
  layer.addEventListener('pointerup', endDrag);
  layer.addEventListener('pointercancel', endDrag);

  /* keep keyboard focus inside whatever is on top */
  function trapFocus(e, root) {
    const f = $$('button:not([disabled]), [href], input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])', root)
      .filter(el => !el.closest('[hidden]') && el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  document.addEventListener('keydown', e => {
    const editor = $('#editor');
    if (!editor.hidden) { if (e.key === 'Escape') window.Editor && Editor.close(); if (e.key === 'Tab') trapFocus(e, editor); return; }
    if (!Lightbox.el.hidden) {
      if (e.key === 'Escape') Lightbox.close();
      else if (e.key === 'ArrowRight') Lightbox.go(1);
      else if (e.key === 'ArrowLeft') Lightbox.go(-1);
      else if (e.key === 'Tab') trapFocus(e, Lightbox.el);
      return;
    }
    if (Win.current) {
      if (e.key === 'Escape') { Win.close(); return; }
      if (e.key === 'Tab') { trapFocus(e, Win.el(Win.current)); return; }
      if (Win.current === 'secret') Secret.key(e);
    }
  });


  /* ============================================================
     4 · OUR MEMORIES + lightbox
     ============================================================ */
  const TILT = [-3, 2.4, -1.6, 3, -2.2, 1.4, -1, 2.6, -2.8, 1.8];
  function memories() { return (S.memories || []).filter(m => m && m.src); }

  function renderMemories() {
    const list = $('#polaroids');
    list.textContent = '';
    const mems = memories();
    mems.forEach((m, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'polaroid';
      b.style.setProperty('--r', TILT[i % TILT.length] + 'deg');
      b.setAttribute('aria-label', `Open photo ${i + 1}${m.caption ? ': ' + fill(m.caption) : ''}`);
      b.dataset.i = i;

      const frame = document.createElement('span');
      frame.className = 'polaroid__img';
      const img = document.createElement('img');
      img.src = m.src; img.alt = fill(m.caption) || `memory ${i + 1}`;
      img.loading = 'lazy'; img.decoding = 'async'; img.width = 725; img.height = 900;
      frame.appendChild(img);

      const cap = document.createElement('span');
      cap.className = 'polaroid__cap';
      cap.textContent = fill(m.caption);

      b.append(frame, cap);
      if (i % 3 === 1 || i % 4 === 3) {
        const st = document.createElement('img');
        st.className = 'polaroid__sticker';
        st.src = (window.__lwAbs || (p => p))(i % 3 === 1 ? 'assets/art/hearts.webp' : 'assets/art/sparkles.webp');
        st.alt = ''; st.setAttribute('aria-hidden', 'true'); st.loading = 'lazy';
        b.appendChild(st);
      }
      li.appendChild(b);
      list.appendChild(li);
    });
    $('#memCount').textContent = mems.length;
  }
  $('#polaroids').addEventListener('click', e => {
    const b = e.target.closest('.polaroid');
    if (b) Lightbox.open(+b.dataset.i, b);
  });

  const Lightbox = {
    el: $('#lightbox'),
    i: 0,
    from: null,
    open(i, from) {
      this.from = from || null;
      this.i = i;
      this.el.hidden = false;
      this.show(0);
      $('[data-lb="close"]', this.el).focus({ preventScroll: true });
    },
    show(dir) {
      const mems = memories();
      if (!mems.length) return;
      this.i = (this.i + mems.length) % mems.length;
      const m = mems[this.i];
      const card = $('#lbCard');
      $('#lbImg').src = m.src;
      $('#lbImg').alt = fill(m.caption) || '';
      $('#lbCap').textContent = fill(m.caption);
      $('#lbCount').textContent = `${this.i + 1} / ${mems.length}`;
      if (dir) {
        card.classList.remove('is-swap');
        card.style.setProperty('--from', dir > 0 ? '28px' : '-28px');
        void card.offsetWidth;
        card.classList.add('is-swap');
      }
    },
    go(d) { this.i += d; this.show(d); },
    close() {
      this.el.hidden = true;
      if (this.from) this.from.focus({ preventScroll: true });
    }
  };
  Lightbox.el.addEventListener('click', e => {
    const a = e.target.closest('[data-lb]');
    if (a) {
      const k = a.dataset.lb;
      if (k === 'close') Lightbox.close();
      else Lightbox.go(k === 'next' ? 1 : -1);
    } else if (e.target === Lightbox.el) Lightbox.close();
  });
  // swipe between photos
  let sw = null;
  Lightbox.el.addEventListener('pointerdown', e => { if (e.target.closest('#lbCard')) sw = { x: e.clientX, y: e.clientY }; });
  Lightbox.el.addEventListener('pointerup', e => {
    if (!sw) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) Lightbox.go(dx < 0 ? 1 : -1);
    sw = null;
  });


  /* ============================================================
     5 · A LITTLE LETTER
     ============================================================ */
  const Letter = {
    opened: false,
    render() {
      const box = $('#letterText');
      box.textContent = '';
      fill(S.letter).split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).forEach(para => {
        const p = document.createElement('p');
        para.split('\n').forEach((line, i) => {
          if (i) p.appendChild(document.createElement('br'));
          p.appendChild(document.createTextNode(line));
        });
        if (this.opened) p.classList.add('is-in');
        box.appendChild(p);
      });
    },
    open() {
      if (this.opened) return;
      this.opened = true;
      const env = $('#envelope');
      env.disabled = true;
      env.classList.add('is-wiggle');
      $('#envHint').textContent = '…';
      later(() => {
        env.classList.remove('is-wiggle');
        env.classList.add('is-open');
        const c = centerOf(env);
        FX.burst(c.x, c.r.top + c.r.height * 0.3, { count: 18, kinds: ['heart', 'spark', 'spark'], max: 240 });
      }, 600);
      later(() => {
        $('#envStage').hidden = true;
        $('#letter').hidden = false;
        $('.win__body--letter').scrollTop = 0;
        const ps = $$('#letterText p');
        const gap = reduce.matches ? 120 : 750;
        ps.forEach((p, i) => later(() => p.classList.add('is-in'), 500 + i * gap));
        later(() => $('.letter__sign').classList.add('is-in'), 500 + ps.length * gap + 200);
      }, 1900);
    },
    reset() {
      this.opened = false;
      const env = $('#envelope');
      env.disabled = false;
      env.classList.remove('is-wiggle', 'is-open');
      $('#envHint').textContent = 'tap the envelope to open it';
      $('#envStage').hidden = false;
      $('#letter').hidden = true;
      $$('#letterText p').forEach(p => p.classList.remove('is-in'));
      $('.letter__sign').classList.remove('is-in');
    }
  };
  $('#envelope').addEventListener('click', () => Letter.open());


  /* ============================================================
     6 · OUR SONG
     ============================================================ */
  const audio = $('#audio');
  const player = $('#player');
  const seek = $('#seek');
  const vol = $('#vol');
  const nowPlaying = $('#nowPlaying');
  let noteTimer = null;

  const Player = {
    src: null,
    setSource() {
      const src = S.music || '';
      if (src === this.src) return;
      this.src = src;
      audio.pause();
      $('#playerErr').hidden = true;
      if (src) { audio.src = src; } else { audio.removeAttribute('src'); }
      $('#tDur').textContent = '--:--';
      this.progress();
    },
    toggle() {
      if (!audio.src) { $('#playerErr').hidden = false; return; }
      if (audio.paused) {
        const p = audio.play();
        if (p && p.catch) p.catch(() => { $('#playerErr').hidden = false; });
      } else audio.pause();
    },
    progress() {
      const d = audio.duration, t = audio.currentTime || 0;
      const pct = isFinite(d) && d > 0 ? t / d : 0;
      if (!seeking) seek.value = Math.round(pct * 1000);
      seek.style.setProperty('--p', (pct * 100).toFixed(2) + '%');
      $('#tCur').textContent = fmtTime(t);
    },
    notes(on) {
      clearInterval(noteTimer);
      if (!on || reduce.matches) return;
      const host = $('#playerNotes');
      const glyphs = ['♪', '♫', '♩', '♬', '♡'];
      const colors = ['#D94F70', '#A91E3B', '#D7AA55', '#F3A9BA'];
      noteTimer = setInterval(() => {
        if (Win.current !== 'song') return;
        const n = document.createElement('span');
        n.className = 'note';
        n.textContent = glyphs[(Math.random() * glyphs.length) | 0];
        n.style.setProperty('--x', (8 + Math.random() * 84) + '%');
        n.style.setProperty('--s', (14 + Math.random() * 12).toFixed(0) + 'px');
        n.style.setProperty('--c', colors[(Math.random() * colors.length) | 0]);
        n.style.setProperty('--dx', ((Math.random() - 0.5) * 70).toFixed(0) + 'px');
        n.style.setProperty('--rot', ((Math.random() - 0.5) * 50).toFixed(0) + 'deg');
        n.style.setProperty('--d', (2.4 + Math.random() * 1.4).toFixed(2) + 's');
        host.appendChild(n);
        setTimeout(() => n.remove(), 4000);
      }, 650);
    },
    stop() { audio.pause(); try { audio.currentTime = 0; } catch (e) {} this.progress(); }
  };

  let seeking = false;
  $('#btnPlay').addEventListener('click', () => Player.toggle());
  nowPlaying.addEventListener('click', () => Player.toggle());
  audio.addEventListener('play', () => {
    player.classList.add('is-playing');
    $('#playText').textContent = 'PAUSE';
    $('#btnPlay').setAttribute('aria-label', 'Pause our song');
    nowPlaying.hidden = false; nowPlaying.classList.remove('is-paused');
    nowPlaying.setAttribute('aria-label', 'Pause our song');
    Player.notes(true);
  });
  audio.addEventListener('pause', () => {
    player.classList.remove('is-playing');
    $('#playText').textContent = 'PLAY';
    $('#btnPlay').setAttribute('aria-label', 'Play our song');
    nowPlaying.classList.add('is-paused');
    nowPlaying.setAttribute('aria-label', 'Play our song');
    Player.notes(false);
  });
  audio.addEventListener('ended', () => { try { audio.currentTime = 0; } catch (e) {} });
  audio.addEventListener('timeupdate', () => Player.progress());
  audio.addEventListener('loadedmetadata', () => { $('#tDur').textContent = fmtTime(audio.duration); Player.progress(); });
  audio.addEventListener('error', () => { if (audio.getAttribute('src')) $('#playerErr').hidden = false; });
  seek.addEventListener('input', () => {
    seeking = true;
    seek.style.setProperty('--p', (seek.value / 10) + '%');
    const d = audio.duration;
    if (isFinite(d)) { audio.currentTime = (seek.value / 1000) * d; $('#tCur').textContent = fmtTime(audio.currentTime); }
  });
  seek.addEventListener('change', () => { seeking = false; });
  function setVol() {
    audio.volume = +vol.value;
    vol.style.setProperty('--p', (vol.value * 100) + '%');
    $('#btnMute').classList.toggle('is-muted', audio.muted || +vol.value === 0);
  }
  vol.addEventListener('input', () => { audio.muted = false; setVol(); });
  $('#btnMute').addEventListener('click', () => {
    audio.muted = !audio.muted;
    $('#btnMute').setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute');
    setVol();
  });
  setVol();


  /* ============================================================
     7 · ONE MORE THING
     ============================================================ */
  const Surprise = {
    state: 'idle',
    start() {
      if (this.state !== 'idle') return;
      this.state = 'loading';
      $('#sWait').classList.add('s-in');
      later(() => $('#sMore').classList.add('s-in'), 1100);
      later(() => {
        $('#sBarWrap').classList.add('s-in');
        $('#sPct').classList.add('s-in');
        const stops = [[0, 0], [500, 38], [900, 64], [1500, 99], [2300, 99], [2500, 100]];
        stops.forEach(([t, v]) => later(() => {
          $('#sBar').style.width = v + '%';
          $('#sBarWrap').setAttribute('aria-valuenow', v);
          $('#sPct').textContent = v === 99 ? 'loading surprise… 99% (almost…)' : `loading surprise… ${v}%`;
        }, t));
      }, 2100);
      later(() => {
        $('#sLoad').hidden = true;
        $('#sGift').hidden = false;
        this.state = 'gift';
        $('#btnGift').focus({ preventScroll: true });
      }, 5000);
    },
    openGift() {
      if (this.state !== 'gift') return;
      this.state = 'opened';
      const gift = $('#gift');
      $('#btnGift').hidden = true;
      gift.classList.add('is-shake');
      later(() => {
        gift.classList.remove('is-shake');
        gift.classList.add('is-open');
        const c = centerOf(gift);
        FX.burst(c.x, c.r.top + c.r.height * 0.35, { count: 40, kinds: ['spark', 'spark', 'heart', 'star', 'dot'] });
        FX.sound.chime();
      }, 560);
      later(() => {
        $('#sGift').classList.add('is-done');
        $('#sReveal').hidden = false;
      }, 1500);
      later(() => $('#sAfter').classList.add('s-in'), 2900);
      later(() => $('#sCouple').classList.add('s-pop'), 3600);
    },
    reset() {
      this.state = 'idle';
      ['#sWait', '#sMore', '#sBarWrap', '#sPct', '#sAfter'].forEach(s => $(s).classList.remove('s-in'));
      $('#sCouple').classList.remove('s-pop');
      $('#sBar').style.width = '0%';
      $('#sPct').textContent = 'loading surprise… 0%';
      $('#sLoad').hidden = false;
      $('#sGift').hidden = true;
      $('#sGift').classList.remove('is-done');
      $('#gift').classList.remove('is-shake', 'is-open');
      $('#btnGift').hidden = false;
      $('#sReveal').hidden = true;
    }
  };
  $('#btnGift').addEventListener('click', () => Surprise.openGift());


  /* ============================================================
     8 · SECRET + QUIZ
     ============================================================ */
  const Secret = {
    entry: '',
    unlocked: false,
    code() { return String(S.password || '143').replace(/\D/g, '').slice(0, 6) || '143'; },
    renderPin() {
      const pin = $('#pin');
      const n = this.code().length;
      pin.textContent = '';
      for (let i = 0; i < n; i++) {
        const d = document.createElement('i');
        if (i < this.entry.length) d.className = 'is-on';
        pin.appendChild(d);
      }
    },
    press(k) {
      if (this.unlocked) return;
      const code = this.code();
      if (k === 'back') this.entry = this.entry.slice(0, -1);
      else if (k === 'ok') { this.check(); return; }
      else if (/^\d$/.test(k) && this.entry.length < code.length) this.entry += k;
      $('#pinMsg').textContent = '';
      this.renderPin();
      if (this.entry.length === code.length) later(() => this.check(), 180);
    },
    key(e) {
      if (this.unlocked || $('#lock').hidden) return;
      if (e.target.closest && e.target.closest('input, textarea')) return;
      if (/^\d$/.test(e.key)) { this.press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { this.press('back'); e.preventDefault(); }
      else if (e.key === 'Enter' && !e.target.closest('button')) { this.press('ok'); e.preventDefault(); }
    },
    check() {
      if (this.unlocked) return;
      const lock = $('#lock');
      if (this.entry === this.code()) {
        this.unlocked = true;
        lock.classList.add('is-open');
        $('#pinMsg').textContent = '✓';
        const c = centerOf($('.lock__art'));
        FX.burst(c.x, c.y, { count: 30 });
        FX.sound.chime();
        later(() => {
          lock.hidden = true;
          $('#secretNote').textContent = fill(S.secretMessage);
          $('#granted').hidden = false;
          $('.win__body--secret').scrollTop = 0;
        }, 900);
      } else {
        const lines = ['hmm, not quite ♡', 'nope — try again', 'so close… (maybe)', 'think harder, cutie'];
        $('#pinMsg').textContent = lines[(Math.random() * lines.length) | 0];
        lock.classList.remove('is-shake'); void lock.offsetWidth; lock.classList.add('is-shake');
        later(() => { this.entry = ''; this.renderPin(); }, 450);
      }
    },
    reset() {
      this.entry = ''; this.unlocked = false;
      const lock = $('#lock');
      lock.hidden = false;
      lock.classList.remove('is-open', 'is-shake');
      $('#pinMsg').textContent = '';
      $('#granted').hidden = true;
      Quiz.reset();
      this.renderPin();
    }
  };
  $('#keypad').addEventListener('click', e => {
    const b = e.target.closest('[data-key]');
    if (b) Secret.press(b.dataset.key);
  });
  $('#btnQuiz').addEventListener('click', () => {
    $('#granted').hidden = true;
    $('#quiz').hidden = false;
    $('.win__body--secret').scrollTop = 0;
    Quiz.start();
  });

  const Quiz = {
    i: 0, score: 0,
    qs() { return (S.quiz || []).filter(q => q && q.q && q.options && q.options.length); },
    start() {
      this.i = 0; this.score = 0;
      $('#quizDone').hidden = true;
      $('#quizCard').hidden = false;
      $('#quizSteps').hidden = false;
      this.steps();
      this.ask();
    },
    steps() {
      const ol = $('#quizSteps');
      ol.textContent = '';
      this.qs().forEach((_, k) => {
        const li = document.createElement('li');
        if (k < this.i) li.className = 'is-done';
        else if (k === this.i) li.className = 'is-now';
        ol.appendChild(li);
      });
    },
    ask() {
      const q = this.qs()[this.i];
      const card = $('#quizCard');
      card.textContent = '';
      if (!q) { this.done(); return; }
      const h = document.createElement('p');
      h.className = 'quiz__q';
      h.textContent = fill(q.q);
      const opts = document.createElement('div');
      opts.className = 'quiz__opts';
      q.options.forEach((o, k) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'quiz__opt';
        b.style.setProperty('--i', k);
        b.textContent = fill(o);
        b.addEventListener('click', () => this.pick(k, b));
        opts.appendChild(b);
      });
      card.append(h, opts);
      const first = $('.quiz__opt', card);
      if (first && document.activeElement && document.activeElement.closest('#quiz')) first.focus({ preventScroll: true });
    },
    pick(k, btn) {
      const q = this.qs()[this.i];
      const all = $$('.quiz__opt', $('#quizCard'));
      all.forEach(b => { b.disabled = true; });
      const right = q.answer == null || q.answer === '' || +q.answer === k;
      if (right) {
        this.score++;
        btn.classList.add('is-picked');
        const c = centerOf(btn);
        FX.burst(c.x, c.y, { count: 12, kinds: ['heart', 'spark'], max: 180 });
      } else {
        btn.classList.add('is-wrong');
        if (all[+q.answer]) all[+q.answer].classList.add('is-picked');
      }
      const reply = document.createElement('p');
      reply.className = 'quiz__reply';
      reply.textContent = right ? fill(q.reply || 'correct ♡') : `hmm… it's ${fill(q.options[+q.answer])}. ${fill(q.reply || '')}`.trim();
      $('#quizCard').appendChild(reply);
      later(() => { this.i++; this.steps(); this.ask(); }, reduce.matches ? 1600 : 2100);
    },
    done() {
      const n = this.qs().length;
      $('#quizCard').hidden = true;
      $('#quizSteps').hidden = true;
      $('#quizDone').hidden = false;
      $('#secretFoot').hidden = true;
      $('#quizScore').textContent = `YOUR SCORE: ${this.score}/${n} ♡`;
      $('#quizLine').textContent = this.score === n ? 'Okay... you really do know us.' : 'close enough — you’re still my favourite.';
      FX.rain({ count: 70, kinds: ['rect', 'ribbon', 'heart', 'star', 'dot'] });
      const c = centerOf($('#quizScore'));
      FX.burst(c.x, c.y, { count: 30 });
      FX.sound.chime();
    },
    reset() {
      this.i = 0; this.score = 0;
      $('#quiz').hidden = true;
      $('#quizDone').hidden = true;
      $('#quizCard').textContent = '';
      $('#secretFoot').hidden = false;
    }
  };




  /* ============================================================
     9 · FINAL REVEAL
     ============================================================ */
  const finale = $('#finale');
  const Finale = {
    render() {
      const box = $('#finalLines');
      box.textContent = '';
      (S.finalLines || []).filter(Boolean).forEach(line => {
        const p = document.createElement('p');
        p.textContent = fill(line);
        box.appendChild(p);
      });
    },
    show() {
      Win.close();
      FX.clear();
      this.render();
      sprinkle($('#finaleGlitter'), 26, ['#D7AA55', '#F4DDA2', '#F3A9BA', '#E9C987']);
      finale.classList.remove('is-leaving');
      finale.hidden = false;
      finale.scrollTop = 0;
      document.body.classList.add('is-locked');
      const lines = $$('#finalLines p');
      const gap = reduce.matches ? 400 : 1900;
      let t = 1500;
      lines.forEach(p => { later(() => p.classList.add('is-in'), t); t += gap; });
      later(() => {
        $('#finalNames').classList.add('is-in');
        const c = centerOf($('#finalNames'));
        FX.burst(c.x, c.y, { count: 26, kinds: ['spark', 'spark', 'dot'], g: 60, lift: 10, max: 200 });
      }, t + 200);
      later(() => $('#finalMsg').classList.add('is-in'), t + 1800);
      later(() => { $('#btnReplay').classList.add('is-in'); }, t + 3200);
      later(() => $('#btnReplay').focus({ preventScroll: true }), t + 3300);
    }
  };
  $('#btnReplay').addEventListener('click', replay);


  /* ============================================================
     10 · REPLAY — back to the very first question, no reload
     ============================================================ */
  function replay() {
    finale.classList.add('is-leaving');
    setTimeout(() => {
      clearTimers();
      FX.clear();
      Player.stop();
      nowPlaying.hidden = true;
      Win.current && (Win.el(Win.current).hidden = true);
      Win.current = null;
      layer.hidden = true;
      Lightbox.el.hidden = true;
      seen.clear();
      Letter.reset(); Surprise.reset(); Secret.reset();
      $$('#finalLines p, #finalNames, #finalMsg, #btnReplay').forEach(el => el.classList.remove('is-in'));
      finale.hidden = true;
      desktop.hidden = true;
      document.body.classList.remove('is-locked');
      document.body.classList.add('on-intro');

      entered = false; noTries = 0; noX = noY = 0;
      btnNo.textContent = 'NO'; btnNo.style.transform = '';
      btnNo.classList.add('btn--ghost'); btnNo.classList.remove('btn--primary');
      noNote.textContent = '';
      browserWin.classList.remove('is-opening');
      intro.classList.remove('is-leaving');
      comeIn.classList.remove('is-on');
      intro.hidden = false;
      browserWin.style.animation = 'none'; void browserWin.offsetWidth; browserWin.style.animation = '';
      window.scrollTo(0, 0);
      updateProgress();
      btnYes.focus({ preventScroll: true });
    }, 850);
  }


  /* ---------- window hooks ---------- */
  const HOOKS = {
    song: { open() { if (audio.preload === 'none') { audio.preload = 'metadata'; if (audio.src) audio.load(); } } },
    surprise: { open() { Surprise.start(); } },
    secret: { open() { Secret.renderPin(); } }
  };


  /* ---------- render everything from state ---------- */
  function render() {
    bindAll();
    renderMemories();
    Letter.render();
    Secret.renderPin();
    Player.setSource();
    Finale.render();
  }

  sprinkle($('#paperStars'), 22, ['#D7AA55', '#F3A9BA', '#D94F70', '#E9C987']);
  render();

  /* for the editor */
  window.App = {
    state: () => S,
    setState(next) { S = next; render(); },
    rerender: render,
    toast,
    memoriesChanged() {
      renderMemories();
      if (!Lightbox.el.hidden) Lightbox.close();
    }
  };
})();
