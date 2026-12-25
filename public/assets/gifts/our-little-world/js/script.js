/* ==========================================================================
   OUR LITTLE WORLD ♡
   --------------------------------------------------------------------------
   Everything you'd want to change lives in `coupleData` right below.
   (Or skip the code entirely: open the site and press "✎ make it yours".)
   ========================================================================== */

const coupleData = {
  name1: "Aarav",                       // you — your messages sit on the right
  name2: "Meera",                       // your favourite person
  relationshipDate: "2024-11-09",       // YYYY-MM-DD · leave "" to hide it

  music: "assets/music/our-song.mp3",   // relative path, so it also works from a subfolder or file://
  musicSideB: "",                       // optional: a second song for side B ("" = same song)

  password: "143",                      // digits → a keypad; anything else → a text box
  passwordHint: "it's how I say it, in numbers ♡",

  opening: {
    hey: "hey...",
    line: "I made a tiny place for us.",
    ask: "wanna come in?"
  },

  soundtrack: {
    title: "our song",
    artist: "the one that's always playing",
    caption: "the song that feels like us.",
    sideA: "how it started",
    sideB: "still us"
  },

  // 6–10 photos. image = any path or URL · date + caption are free text
  memories: [
    { image: "assets/images/memory-1.webp", date: "09 nov 2024", caption: "remember this?" },
    { image: "assets/images/memory-2.webp", date: "02 dec 2024", caption: "you tilted it my way. every time." },
    { image: "assets/images/memory-3.webp", date: "14 feb 2025", caption: "one of my favourites" },
    { image: "assets/images/memory-4.webp", date: "21 mar 2025", caption: "us being us" },
    { image: "assets/images/memory-5.webp", date: "06 may 2025", caption: "same book, same second" },
    { image: "assets/images/memory-6.webp", date: "18 jun 2025", caption: "still makes me smile" },
    { image: "assets/images/memory-7.webp", date: "30 aug 2025", caption: "this day ♡" },
    { image: "assets/images/memory-8.webp", date: "11 jan 2026", caption: "3am noodles, zero regrets" }
  ],

  // from: 1 = name1 · 2 = name2 · tag = a little label · photo = memory number (0 = first)
  messages: [
    { from: 1, text: "remember when we first talked?" },
    { from: 2, text: "the day you replied \"haha\" to my entire paragraph? yes." },
    { from: 1, text: "and then somehow we never stopped?" },
    { from: 2, text: "we really said goodnight and kept talking for two more hours", tag: "every night" },
    { from: 1, text: "you still owe me fries btw", tag: "inside joke" },
    { from: 2, text: "I will pay you in hugs. final offer." },
    { from: 1, text: "look what I found in my gallery", photo: 3 },
    { from: 2, text: "delete that immediately 😭" },
    { from: 1, text: "never. it's my favourite." },
    { from: 1, text: "you really became my favourite person." },
    { from: 2, text: "…okay, you win ♡" }
  ],

  secretMessages: [
    { title: "ONE THING I LOVE ABOUT YOU",
      text: "the way you get excited about tiny things — a good song, a stray cat, the last fry. you make ordinary days feel worth noticing." },
    { title: "ONE MEMORY I KEEP REPLAYING",
      text: "that evening we missed the last bus and walked home the long way, talking about absolutely nothing. I didn't want the road to end." },
    { title: "ONE THING I WANT TO DO WITH YOU",
      text: "a trip with no plan at all. just us, a window seat, snacks we shouldn't buy, and wherever the day decides to take us." }
  ],

  afterHoursMessages: [
    "hope you're smiling right now.",
    "you've become such a big part of my little world.",
    "some people just feel like home.",
    "if you're up this late — drink some water, then text me.",
    "I still replay your laugh when it gets too quiet.",
    "however today went, I'm really glad it had you in it."
  ],

  otherSide: [
    "less laughter",
    "fewer random conversations",
    "one less person to annoy",
    "way too quiet"
  ],

  finale: {
    intro: "before you leave...",
    line: "I just wanted to make a tiny place that reminds you of us.",
    closing: "welcome home, favourite person."
  },
  finalMessage: "because ordinary things become special when they're ours."
};



(function hydrateOlwFromGift() {
  var BASE = String(window.__OLW_ASSETS__ || "").replace(/\/?$/, "/");
  window.__olwAbs = function (p) {
    if (!p) return p;
    p = String(p);
    if (/^(https?:|data:|blob:|\/|idb:)/i.test(p)) return p;
    return BASE + p.replace(/^\.\//, "");
  };
  if (typeof coupleData !== "object" || !coupleData) return;
  coupleData.music = window.__olwAbs(coupleData.music);
  if (coupleData.musicSideB) coupleData.musicSideB = window.__olwAbs(coupleData.musicSideB);
  (coupleData.memories || []).forEach(function (m) {
    if (m && m.image) m.image = window.__olwAbs(m.image);
  });
  var cfg = window.__GIFT_CFG__;
  var hosted = !!(cfg && (window.__GIFT_TOKEN__ || window.__GIFT_PREVIEW__ || window.__GIFT_DEMO__ || (cfg && (cfg.to || cfg.from))));
  if (!hosted || !cfg) return;
  var str = function (v, fb) { return (typeof v === "string" && v.trim() !== "") ? v.trim() : fb; };
  var list = function (v) {
    if (Array.isArray(v)) return v;
    if (typeof v === "string") { try { var p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch (e) { return []; } }
    return [];
  };
  coupleData.name1 = str(cfg.from, coupleData.name1);
  coupleData.name2 = str(cfg.to, coupleData.name2);
  coupleData.relationshipDate = str(cfg.date, coupleData.relationshipDate);
  coupleData.password = str(cfg.password, coupleData.password);
  coupleData.passwordHint = str(cfg.password_hint, coupleData.passwordHint);
  if (cfg.song_url) coupleData.music = cfg.song_url;
  if (cfg.soundtrack && typeof cfg.soundtrack === "object") {
    coupleData.soundtrack = Object.assign({}, coupleData.soundtrack, cfg.soundtrack);
  } else {
    if (cfg.song_title) coupleData.soundtrack.title = cfg.song_title;
    if (cfg.song_artist) coupleData.soundtrack.artist = cfg.song_artist;
  }
  if (cfg.opening && typeof cfg.opening === "object") {
    coupleData.opening = Object.assign({}, coupleData.opening, cfg.opening);
  } else if (cfg.opening_line) {
    coupleData.opening.line = cfg.opening_line;
  }
  var urls = list(cfg.photos).filter(function (u) { return typeof u === "string" && u; });
  var caps = list(cfg.photo_captions);
  var dates = list(cfg.photo_dates);
  if (urls.length) {
    coupleData.memories = urls.slice(0, 8).map(function (src, i) {
      var prev = coupleData.memories[i] || {};
      return { image: src, date: str(dates[i], prev.date || ""), caption: str(caps[i], prev.caption || "") };
    });
  }
  var msgs = list(cfg.messages);
  if (msgs.length) coupleData.messages = msgs;
  var secrets = list(cfg.secret_notes);
  if (secrets.length) coupleData.secretMessages = secrets;
  var after = list(cfg.after_hours);
  if (after.length) coupleData.afterHoursMessages = after;
  var other = list(cfg.other_side);
  if (other.length) coupleData.otherSide = other;
  if (cfg.finale && typeof cfg.finale === "object") coupleData.finale = Object.assign({}, coupleData.finale, cfg.finale);
  if (cfg.final_message) coupleData.finalMessage = cfg.final_message;
  document.documentElement.dataset.hosted = "1";
})();


/* ==========================================================================
   the experience — no need to edit below this line
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const wait = ms => new Promise(r => setTimeout(r, reduced.matches ? Math.min(ms, 120) : ms));
  const clone = o => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

  function el(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'style') n.style.cssText = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.filter(k => k != null && k !== false));
    return n;
  }

  /* ---------------------------------------------------------------- storage */
  const STORE_KEY = 'olw:data:v1';

  // photos + songs added in the editor live in IndexedDB, on this device only
  const Files = {
    _db: null,
    open() {
      if (!this._db) {
        this._db = new Promise((res, rej) => {
          if (!('indexedDB' in window)) return rej(new Error('no indexedDB'));
          const req = indexedDB.open('our-little-world', 1);
          req.onupgradeneeded = () => req.result.createObjectStore('files');
          req.onsuccess = () => res(req.result);
          req.onerror = () => rej(req.error);
        });
      }
      return this._db;
    },
    async tx(mode, fn) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const t = db.transaction('files', mode);
        const r = fn(t.objectStore('files'));
        t.oncomplete = () => res(r && r.result);
        t.onerror = () => rej(t.error);
      });
    },
    put(id, blob) { return this.tx('readwrite', s => s.put(blob, id)); },
    get(id) { return this.tx('readonly', s => s.get(id)); },
    keys() { return this.tx('readonly', s => s.getAllKeys()); },
    del(id) { return this.tx('readwrite', s => s.delete(id)); },
    clear() { return this.tx('readwrite', s => s.clear()); }
  };

  const urlCache = new Map();
  async function resolveMedia(src) {
    if (typeof src !== 'string' || !src.startsWith('idb:')) return src || '';
    if (urlCache.has(src)) return urlCache.get(src);
    try {
      const blob = await Files.get(src.slice(4));
      if (!blob) return '';
      const url = URL.createObjectURL(blob);
      urlCache.set(src, url);
      return url;
    } catch { return ''; }
  }

  function merge(base, over) {
    for (const k of Object.keys(over || {})) {
      const v = over[k];
      const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
      if (isObj(v) && isObj(base[k])) merge(base[k], v);
      else if (v !== undefined) base[k] = v;
    }
    return base;
  }

  function loadData() {
    const hosted = !!(window.__GIFT_TOKEN__ || window.__GIFT_PREVIEW__ || window.__GIFT_DEMO__);
    if (hosted) return clone(coupleData);
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { /* private mode */ }
    return merge(clone(coupleData), saved);
  }

  /* ------------------------------------------------------------ share links
     A share link carries only what differs from coupleData — names, dates,
     words, password — squeezed into the #hash. Photos and songs are far too
     big for a URL; they travel in the gift file instead.                     */
  const b64url = {
    enc(bytes) {
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    dec(str) {
      const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
      return Uint8Array.from(bin, c => c.charCodeAt(0));
    }
  };

  async function pack(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    if ('CompressionStream' in window) {
      const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      return 'z' + b64url.enc(new Uint8Array(await new Response(stream).arrayBuffer()));
    }
    return 'j' + b64url.enc(bytes);
  }

  async function unpack(code) {
    const bytes = b64url.dec(code.slice(1));
    if (code[0] === 'z') {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return JSON.parse(await new Response(stream).text());
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function diff(cur, base) {
    if (JSON.stringify(cur) === JSON.stringify(base)) return undefined;
    const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
    if (isObj(cur) && isObj(base)) {
      const out = {};
      for (const k of Object.keys(cur)) {
        const d = diff(cur[k], base[k]);
        if (d !== undefined) out[k] = d;
      }
      return Object.keys(out).length ? out : undefined;
    }
    return cur;
  }

  // swap device-only files for the default art, then keep just the changes
  async function shareCode(d) {
    const s = clone(d);
    const defMem = coupleData.memories;
    (s.memories || []).forEach((m, i) => {
      if (String(m.image || '').startsWith('idb:')) m.image = defMem[i % defMem.length].image;
    });
    if (String(s.music || '').startsWith('idb:')) s.music = coupleData.music;
    if (String(s.musicSideB || '').startsWith('idb:')) s.musicSideB = '';
    return pack(diff(s, coupleData) || {});
  }

  let fromLink = false;
  let data = loadData();
  let view = clone(data);

  /* ------------------------------------------------------------------ state */
  const state = {
    visited: new Set(), announced: false, otherSeen: false, flipping: false, entering: false,
    chatIndex: 0, chatBusy: false, chatClock: 0,
    secretStage: 'locked', pin: '', wrong: 0,
    lit: new Set(), lb: 0, dodge: { n: 0, x: 0, y: 0 },
    side: 'A', gateRun: 0, finaleRun: 0, advance: null
  };

  const gate = $('#gate'), gateWin = $('#gateWin'), welcome = $('#welcome');
  const world = $('#world'), flip = $('#flip'), faceFront = $('#faceFront'), faceBack = $('#faceBack');
  const yesBtn = $('#yesBtn'), notYet = $('#notYetBtn'), tease = $('#gateTease');
  const fx = $('#fx'), toastEl = $('#toast');

  /* ---------------------------------------------------------------- effects */
  const PALETTE = ['#A91E3B', '#D96A83', '#F3B7C5', '#D6AD62', '#641525'];

  function heartsRise(n = 14) {
    if (reduced.matches) return;
    for (let i = 0; i < n; i++) {
      const h = el('span', {
        class: 'fx-heart',
        style: `--x:${rand(3, 95)}%;--s:${rand(14, 34)}px;--c:${PALETTE[i % PALETTE.length]};--dur:${rand(2.8, 4.8)}s;--delay:${rand(0, 1)}s;--drift:${rand(-70, 70)}px;--rot:${rand(-40, 40)}deg`
      }, Math.random() > .35 ? '♥' : '♡');
      h.addEventListener('animationend', () => h.remove());
      fx.append(h);
    }
  }

  function sparkles(x, y, n = 12, spread = 160, box = fx, unit = 'px') {
    if (reduced.matches) return;
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), d = rand(spread * .25, spread);
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .7;
      const s = el('span', {
        class: 'fx-spark',
        style: `--x:${px}${unit};--y:${py}${unit};--s:${rand(8, 18)}px;--c:${Math.random() > .3 ? '#D6AD62' : '#F3B7C5'};--dur:${rand(.8, 1.4)}s;--delay:${rand(0, .5)}s`
      });
      s.addEventListener('animationend', () => s.remove());
      box.append(s);
    }
  }

  // effects inside a dialog have to live inside it (dialogs sit in the top layer)
  function localFx(dlg) {
    let box = $('.fx-local', dlg);
    if (!box) {
      box = el('div', { class: 'fx-local', 'aria-hidden': 'true', style: 'position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit;z-index:5' });
      dlg.firstElementChild.append(box);
    }
    return box;
  }

  let toastTimer;
  function toast(msg, ms = 3600) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), ms);
  }

  /* ----------------------------------------------------------------- render */
  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

  function parseDate(s) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d) ? null : d;
  }

  function binds() {
    const d = parseDate(data.relationshipDate);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const days = d ? Math.round((today - d) / 864e5) : null;
    const initial = n => (String(n || '?').trim()[0] || '?').toUpperCase();
    return {
      name1: data.name1 || 'me', name2: data.name2 || 'you',
      initial1: initial(data.name1), initial2: initial(data.name2),
      sinceShort: d ? `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}` : 'a while ago',
      sinceLong: d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '',
      days: days == null ? '' : days < 0 ? 'counting down to day one' : `day ${(days + 1).toLocaleString()} of us`,
      sideA: data.soundtrack.sideA, sideB: data.soundtrack.sideB,
      songTitle: data.soundtrack.title, songArtist: data.soundtrack.artist, songCaption: data.soundtrack.caption,
      finaleIntro: data.finale.intro, finaleLine: data.finale.line, finaleClosing: data.finale.closing,
      finalMessage: data.finalMessage
    };
  }

  function bindText() {
    const b = binds();
    document.body.classList.toggle('from-link', fromLink);
    $$('[data-bind]').forEach(n => { n.textContent = b[n.dataset.bind] ?? ''; });
    $('#heroSince').hidden = !b.sinceLong;
  }

  async function render() {
    view = clone(data);
    view.music = await resolveMedia(data.music);
    view.musicSideB = data.musicSideB ? await resolveMedia(data.musicSideB) : '';
    view.memoriesAll = await Promise.all((data.memories || []).map(async m => ({ ...m, image: await resolveMedia(m.image) })));
    view.memories = view.memoriesAll.filter(m => m.image);
    bindText();
    renderBoard();
    resetChat();
    renderSound();
    renderSecret();
    renderNight();
    renderBefore();
  }

  /* ================================================================ 1 · gate */
  async function playGate() {
    const run = ++state.gateRun;
    const hey = $('#gateHey'), caret = $('.caret', gate);
    const line = $('#gateLine'), ask = $('#gateAsk'), actions = $('#gateActions');
    const o = data.opening;
    line.textContent = o.line;
    ask.textContent = '';
    ask.append(o.ask + ' ', el('span', { class: 'heart' }, '♡'));
    [line, ask, actions].forEach(n => n.classList.remove('is-in'));
    caret.classList.remove('is-done');
    hey.textContent = '';
    await wait(700);
    for (const ch of o.hey) {
      if (run !== state.gateRun) return;
      hey.textContent += ch;
      await wait(ch === '.' ? 200 : 95);
    }
    await wait(350); if (run !== state.gateRun) return;
    caret.classList.add('is-done');
    line.classList.add('is-in');
    await wait(1000); if (run !== state.gateRun) return;
    ask.classList.add('is-in');
    await wait(800); if (run !== state.gateRun) return;
    actions.classList.add('is-in');
  }

  // "NOT YET" slides away — but never out of the viewport
  const TEASES = ['hmm?', 'are you sure? ♡', "the door's still open…", 'I made snacks (not really)', 'okay, last chance…'];

  function dodge() {
    const d = state.dodge;
    d.n++;
    if (d.n > TEASES.length) {
      notYet.textContent = 'okay… yes ♡';
      notYet.classList.add('gave-in');
      tease.textContent = 'knew it.';
      d.x = d.y = 0;
      notYet.style.translate = '0 0';
      return;
    }
    tease.textContent = TEASES[d.n - 1];
    const r = notYet.getBoundingClientRect();
    const baseL = r.left - d.x, baseT = r.top - d.y;
    const m = 14, vw = document.documentElement.clientWidth, vh = window.innerHeight;
    let nx = d.x, ny = d.y;
    for (let tries = 0; tries < 12; tries++) {
      const a = rand(0, Math.PI * 2), dist = rand(90, 170);
      nx = clamp(d.x + Math.cos(a) * dist, m - baseL, vw - m - r.width - baseL);
      ny = clamp(d.y + Math.sin(a) * dist * .7, m - baseT, vh - m - r.height - baseT);
      if (Math.hypot(nx - d.x, ny - d.y) > 60) break;
    }
    d.x = nx; d.y = ny;
    notYet.style.translate = `${nx}px ${ny}px`;
  }

  notYet.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse' && !notYet.classList.contains('gave-in')) dodge();
  });
  notYet.addEventListener('click', () => {
    if (notYet.classList.contains('gave-in')) return enter();
    dodge();
  });
  yesBtn.addEventListener('click', enter);
  window.addEventListener('resize', () => {
    state.dodge.x = state.dodge.y = 0;
    notYet.style.translate = '0 0';
  });

  function waitOrTap(target, ms) {
    return new Promise(res => {
      const done = () => { clearTimeout(t); target.removeEventListener('click', done); res(); };
      const t = setTimeout(done, reduced.matches ? Math.min(ms, 400) : ms);
      target.addEventListener('click', done);
    });
  }

  async function enter() {
    if (state.entering) return;
    state.entering = true;
    const r = gateWin.getBoundingClientRect();
    sparkles(r.left + r.width / 2, r.top + r.height / 2, 22, Math.max(r.width, 260) * .75);
    heartsRise(18);
    gateWin.classList.add('is-expanding');
    gate.classList.add('is-leaving');
    await wait(700);
    welcome.hidden = false;
    welcome.classList.remove('is-leaving');
    await waitOrTap(welcome, 2800);
    gate.hidden = true;
    showWorld();
    welcome.classList.add('is-leaving');
    await wait(900);
    welcome.hidden = true;
    state.entering = false;
  }

  function showWorld() {
    world.hidden = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    world.classList.add('is-entering');
    setTimeout(() => world.classList.remove('is-entering'), 2600);
  }

  /* ============================================================ 2 · windows */
  const onOpen = {}, onClose = {};

  function syncLock() {
    const anyOpen = $$('dialog[open]').length > 0 || !$('#finale').hidden;
    document.documentElement.classList.toggle('is-locked', anyOpen);
  }

  function openWin(id, origin) {
    const dlg = $('#win-' + id);
    if (!dlg || dlg.open) return;
    dlg.classList.remove('is-closing');
    dlg.showModal();
    if (origin) {
      const o = origin.getBoundingClientRect(), w = dlg.getBoundingClientRect();
      dlg.style.setProperty('--ox', `${o.left + o.width / 2 - w.left}px`);
      dlg.style.setProperty('--oy', `${o.top + o.height / 2 - w.top}px`);
    }
    $('.win-body', dlg).scrollTop = 0;
    syncLock();
    markFound(id);
    onOpen[id]?.(dlg);
  }

  function closeDialog(dlg) {
    if (!dlg.open || dlg.classList.contains('is-closing')) return;
    dlg.classList.add('is-closing');
    setTimeout(() => {
      dlg.classList.remove('is-closing');
      dlg.close();
      syncLock();
      const id = dlg.id.replace('win-', '');
      onClose[id]?.(dlg);
      if (dlg.classList.contains('window')) afterWindowClosed();
    }, reduced.matches ? 0 : 320);
  }

  $$('dialog').forEach(dlg => {
    dlg.addEventListener('cancel', e => { e.preventDefault(); closeDialog(dlg); });
    dlg.addEventListener('click', e => { if (e.target === dlg && !dlg.classList.contains('lightbox')) closeDialog(dlg); });
  });
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-close]');
    if (c) closeDialog(c.closest('dialog'));
    const o = e.target.closest('[data-open]');
    if (o) openWin(o.dataset.open, o);
  });

  function markFound(id) {
    if (state.visited.has(id)) return;
    state.visited.add(id);
    $(`.obj[data-open="${id}"]`)?.classList.add('is-found');
    $(`#pieces [data-piece="${id}"]`)?.classList.add('on');
    const n = state.visited.size;
    $('#foundCount').textContent = n;
    $('#pieces').setAttribute('aria-label', `${n} of 5 little pieces found`);
  }

  function afterWindowClosed() {
    if (state.visited.size < 5 || state.announced) return;
    state.announced = true;
    $('#footProgress').hidden = true;
    $('#lastLetter').hidden = false;
    if (!state.otherSeen) $('#otherSideBtn').classList.add('is-hinting');
    toast('you found every little piece ♡ one last thing is waiting at the bottom.');
    setTimeout(() => $('#lastLetter').scrollIntoView({ behavior: 'smooth', block: 'center' }), 500);
  }

  /* ========================================================== 3 · moments */
  const FRAMES = ['polaroid', 'taped', 'corners', 'polaroid', 'taped', 'polaroid', 'corners', 'taped'];
  const RATIOS = ['4/5', '1/1', '3/4', '4/5', '1/1', '4/5', '3/4', '1/1'];
  const TILT = [-3, 2.5, -1.5, 3, -2.5, 1.5, -3.5, 2];
  const SNAP_STICKERS = { 0: ['heart-cluster', 'br'], 3: ['sparkles', 'tl'], 5: ['roses', 'br'], 7: ['stars', 'tl'] };

  let snaps = [], boardCols = 0;

  // deal the photos into 1–3 columns so each column gets its fair share
  function layoutBoard(force) {
    const board = $('#board');
    const w = board.clientWidth;
    if (!w && !force) return;
    const cols = w >= 760 ? 3 : w >= 470 ? 2 : 1;
    if (!force && cols === boardCols) return;
    boardCols = cols;
    board.innerHTML = '';
    const columns = Array.from({ length: cols }, () => el('div', { class: 'board-col' }));
    snaps.forEach((s, i) => columns[i % cols].append(s));
    board.append(...columns);
  }
  new ResizeObserver(() => layoutBoard()).observe($('#board'));

  function renderBoard() {
    snaps = [];
    view.memories.forEach((m, i) => {
      const k = i % FRAMES.length;
      const fig = el('figure', { class: `snap snap--${FRAMES[k]}`, style: `--r:${TILT[k]}deg;--ar:${RATIOS[k]};--i:${i}` });
      const btn = el('button', { class: 'snap-btn', type: 'button', 'aria-label': `open memory ${i + 1}: ${m.caption || ''}` },
        el('span', { class: 'snap-photo' }, m.image ? el('img', { src: m.image, alt: m.caption || `memory ${i + 1}`, loading: 'lazy', decoding: 'async' }) : null),
        m.caption ? el('span', { class: 'snap-cap' }, m.caption) : null,
        m.date ? el('span', { class: 'snap-date' }, m.date) : null
      );
      btn.addEventListener('click', () => openLightbox(i));
      fig.append(btn);
      const st = SNAP_STICKERS[k];
      if (st) fig.append(el('img', { class: `snap-sticker snap-sticker--${st[1]}`, src: (window.__olwAbs || (p => p))(`assets/stickers/${st[0]}.webp`), alt: '' }));
      snaps.push(fig);
    });
    layoutBoard(true);
    $('#momentsKicker').textContent = `folder 01 · ${view.memories.length} photos`;
  }

  const lb = $('#lightbox'), lbCard = $('#lbCard');
  function openLightbox(i) {
    lb.classList.remove('is-closing');
    lb.showModal();
    showLb(i, 0);
  }
  function showLb(i, dir) {
    const list = view.memories, n = list.length;
    if (!n) return;
    state.lb = (i + n) % n;
    const m = list[state.lb];
    const img = $('#lbImg');
    img.src = m.image;
    img.alt = m.caption || `memory ${state.lb + 1}`;
    $('#lbCap').textContent = m.caption || '';
    $('#lbDate').textContent = m.date || '';
    $('#lbCount').textContent = `${state.lb + 1} / ${n}`;
    $('#lbNext').textContent = state.lb === n - 1 ? 'from the top ↺' : 'next memory →';
    $('#lbPrev').disabled = n < 2;
    lbCard.classList.remove('is-swap-next', 'is-swap-prev');
    if (dir) { void lbCard.offsetWidth; lbCard.classList.add(dir > 0 ? 'is-swap-next' : 'is-swap-prev'); }
  }
  $('#lbNext').addEventListener('click', () => showLb(state.lb + 1, 1));
  $('#lbPrev').addEventListener('click', () => showLb(state.lb - 1, -1));
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') showLb(state.lb + 1, 1);
    if (e.key === 'ArrowLeft') showLb(state.lb - 1, -1);
  });
  lb.addEventListener('click', e => { if (e.target === $('#lbStage')) closeDialog(lb); });
  (() => {
    let x0 = null;
    const stage = $('#lbStage');
    stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
    stage.addEventListener('pointerup', e => {
      if (x0 == null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) showLb(state.lb + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
  })();

  /* ====================================================== 4 · things we say */
  const thread = $('#thread'), chat = $('.chat'), chatStatus = $('#chatStatus'), composerText = $('#composerText');

  function clockLabel() {
    state.chatClock += Math.round(rand(1, 5));
    const t = (23 * 60 + state.chatClock) % (24 * 60);
    const h = Math.floor(t / 60), m = t % 60;
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
  }

  function resetChat() {
    state.chatIndex = 0;
    state.chatBusy = false;
    state.chatClock = 0;
    thread.innerHTML = '';
    thread.append(el('p', { class: 'thread-day' }, 'the beginning'));
    chat.classList.remove('is-done');
    composerText.textContent = 'tap for the next one…';
    chatStatus.textContent = 'online, somehow always';
  }

  function photoFor(p) {
    if (p === '' || p == null) return '';
    if (typeof p === 'number' || /^\d+$/.test(p)) return view.memoriesAll[+p]?.image || '';
    return p;
  }

  function buildMsg(m, typing) {
    const mine = Number(m.from) === 1;
    const b = binds();
    const bubble = el('div', { class: 'msg-bubble' });
    const col = el('div', { class: 'msg-col' }, bubble);
    if (typing) {
      bubble.append(el('span', { class: 'typing', 'aria-label': 'typing' }, el('i'), el('i'), el('i')));
    } else {
      if (m.tag) bubble.append(el('span', { class: 'msg-tag' }, m.tag));
      bubble.append(document.createTextNode(m.text || ''));
      const src = photoFor(m.photo);
      if (src) {
        const pb = el('button', { class: 'msg-photo-btn', type: 'button' }, '📷 tap to open');
        pb.addEventListener('click', e => {
          e.stopPropagation();
          const img = el('img', { src, alt: 'a photo from our gallery' });
          img.addEventListener('load', () => scrollThread());
          pb.replaceWith(el('span', { class: 'msg-photo' }, img));
          scrollThread();
        });
        bubble.append(el('br'), pb);
      }
      col.append(el('span', { class: 'msg-meta' }, clockLabel()));
    }
    return el('div', { class: `msg msg--${mine ? 'r' : 'l'}` },
      el('span', { class: 'msg-av', 'aria-hidden': 'true' }, mine ? b.initial1 : b.initial2), col);
  }

  function scrollThread() {
    thread.scrollTo({ top: thread.scrollHeight, behavior: reduced.matches ? 'auto' : 'smooth' });
  }

  async function nextMessage() {
    const msgs = view.messages || [];
    if (state.chatBusy || !msgs.length) return;
    if (state.chatIndex >= msgs.length) { resetChat(); return nextMessage(); }
    state.chatBusy = true;
    const m = msgs[state.chatIndex];
    const b = binds();
    const typing = buildMsg(m, true);
    thread.append(typing);
    scrollThread();
    chatStatus.textContent = `${Number(m.from) === 1 ? b.name1 : b.name2} is typing…`;
    await wait(clamp(450 + (m.text || '').length * 20, 700, 1600));
    typing.replaceWith(buildMsg(m));
    scrollThread();
    chatStatus.textContent = 'online, somehow always';
    state.chatIndex++;
    state.chatBusy = false;
    if (state.chatIndex >= msgs.length) {
      chat.classList.add('is-done');
      composerText.textContent = "that's all… for now ♡ (tap to read again)";
    }
  }

  thread.addEventListener('click', nextMessage);
  composerText.addEventListener('click', nextMessage);
  $('#chatNext').addEventListener('click', nextMessage);
  onOpen.says = () => { if (state.chatIndex === 0 && !state.chatBusy) setTimeout(nextMessage, 650); };

  /* ======================================================= 5 · soundtrack */
  const audio = $('#song'), sound = $('#sound'), tape = $('#tape');
  const seek = $('#seek'), volume = $('#volume');
  let noteTimer = null;
  const NOTE_ONE = '<svg viewBox="0 0 24 24"><path d="M12 3v10.6A3.6 3.6 0 1 0 14 17V7h5V3z"/></svg>';
  const NOTE_TWO = '<svg viewBox="0 0 24 24"><path d="M9 18.2a3.2 3.2 0 1 1-2-2.97V5.6L20 2.6v12.6a3.2 3.2 0 1 1-2-2.97V6.9l-9 2.1z"/></svg>';

  const fmt = s => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

  function renderSound() {
    const src = state.side === 'B' && view.musicSideB ? view.musicSideB : view.music;
    if (audio.dataset.src !== src) {
      audio.pause();
      audio.dataset.src = src;
      if (src) audio.src = src; else audio.removeAttribute('src');
      $('#soundMissing').hidden = !!src;
      setProgress(0);
      $('#tDur').textContent = '0:00';
    }
  }

  function setProgress(p) {
    seek.value = Math.round(p * 1000);
    seek.style.setProperty('--fill', `${p * 100}%`);
    tape.style.setProperty('--p', p.toFixed(4));
    $('#tCur').textContent = fmt(audio.currentTime || 0);
  }

  function setPlaying(on) {
    sound.classList.toggle('is-playing', on);
    $('#nowPlaying').hidden = !on;
    $('#playBtn').setAttribute('aria-label', on ? 'pause our song' : 'play our song');
    clearInterval(noteTimer);
    if (on && !reduced.matches) {
      noteTimer = setInterval(() => {
        const box = $('#notes');
        if (!$('#win-soundtrack').open) return;
        const n = el('span', { class: 'fx-note', style: `--x:${rand(8, 88)}%;--y:${rand(10, 40)}px;--s:${rand(16, 26)}px;--c:${PALETTE[Math.floor(rand(0, 4))]};--drift:${rand(-30, 30)}px` });
        n.innerHTML = Math.random() > .5 ? NOTE_ONE : NOTE_TWO;
        n.addEventListener('animationend', () => n.remove());
        box.append(n);
      }, 750);
    }
  }

  $('#playBtn').addEventListener('click', () => {
    if (!audio.getAttribute('src')) { $('#soundMissing').hidden = false; return; }
    if (audio.paused) audio.play().catch(() => { $('#soundMissing').hidden = false; });
    else audio.pause();
  });
  $('#nowPlaying').addEventListener('click', () => audio.pause());
  audio.addEventListener('play', () => setPlaying(true));
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('ended', () => { setPlaying(false); audio.currentTime = 0; setProgress(0); });
  audio.addEventListener('loadedmetadata', () => { $('#tDur').textContent = fmt(audio.duration); $('#soundMissing').hidden = true; });
  audio.addEventListener('timeupdate', () => { if (audio.duration) setProgress(audio.currentTime / audio.duration); });
  audio.addEventListener('error', () => { if (audio.getAttribute('src')) $('#soundMissing').hidden = false; });
  seek.addEventListener('input', () => {
    const p = seek.value / 1000;
    if (isFinite(audio.duration)) audio.currentTime = p * audio.duration;
    setProgress(p);
  });
  const setVol = () => { audio.volume = volume.value / 100; volume.style.setProperty('--fill', `${volume.value}%`); };
  volume.addEventListener('input', setVol);
  setVol();

  $$('.side-btn').forEach(btn => btn.addEventListener('click', () => {
    if (state.side === btn.dataset.side) return;
    state.side = btn.dataset.side;
    $$('.side-btn').forEach(b => b.classList.toggle('is-on', b === btn));
    tape.classList.toggle('is-b', state.side === 'B');
    const wasPlaying = !audio.paused;
    const before = audio.dataset.src;
    renderSound();
    if (wasPlaying && audio.dataset.src !== before) audio.play().catch(() => {});
  }));

  /* =========================================================== 6 · secret */
  const secret = $('#secret');
  const pinDots = $('#pinDots'), pinMsg = $('#pinMsg');
  const WRONG = ['hmm, not quite ♡', 'try again, cutie', 'think… numbers that mean something', 'so close (probably)'];
  const isNumericPass = () => /^\d+$/.test(String(data.password || ''));

  function setStage(s) {
    state.secretStage = s;
    secret.dataset.stage = s;
    $('#lockIcon').textContent = s === 'open' ? '🔓' : '🔒';
  }

  function renderSecret() {
    const numeric = isNumericPass();
    const len = String(data.password || '').length;
    pinDots.hidden = !numeric;
    $('#keypad').hidden = !numeric;
    $('#pinText').hidden = numeric;
    pinDots.innerHTML = '';
    for (let i = 0; i < len; i++) pinDots.append(el('i'));
    $('#pinHint').textContent = data.passwordHint || '';
    $('#pinHintBtn').hidden = !data.passwordHint;

    const keypad = $('#keypad');
    keypad.innerHTML = '';
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].forEach(k => {
      const label = k === 'del' ? 'undo' : k === 'ok' ? '♡' : k;
      const b = el('button', {
        class: `key${k === 'del' ? ' key--soft' : ''}${k === 'ok' ? ' key--heart' : ''}`,
        type: 'button', 'data-key': k,
        'aria-label': k === 'del' ? 'delete' : k === 'ok' ? 'check' : k
      }, label);
      b.addEventListener('click', () => pressKey(k));
      keypad.append(b);
    });

    const letters = $('#letters');
    letters.innerHTML = '';
    (data.secretMessages || []).forEach((s, i) => {
      const body = el('div', { class: 'letter-body' }, el('div', {}, el('p', {}, s.text || '')));
      const env = el('button', { class: 'env', type: 'button', 'aria-expanded': 'false' },
        el('span', { class: 'env-back' }), el('span', { class: 'env-paper' }), el('span', { class: 'env-front' }),
        el('span', { class: 'env-flap' }), el('span', { class: 'env-seal', 'aria-hidden': 'true' }, '♥'),
        el('span', { class: 'env-title' }, s.title || ''));
      const card = el('article', { class: 'letter', style: `--i:${i}` }, env, body);
      env.addEventListener('click', () => {
        const open = !card.classList.contains('is-open');
        card.classList.toggle('is-open', open);
        env.setAttribute('aria-expanded', String(open));
        if (open) {
          const w = $('#win-secret'), wr = w.getBoundingClientRect(), er = env.getBoundingClientRect();
          sparkles(er.left - wr.left + er.width / 2, er.top - wr.top + er.height * .3, 8, 70, localFx(w));
        }
      });
      letters.append(card);
    });
    resetPin();
  }

  function resetPin() {
    state.pin = '';
    $$('i', pinDots).forEach(d => d.classList.remove('on'));
    pinDots.classList.remove('is-right', 'is-wrong');
    pinMsg.textContent = '';
    $('#pinInput').value = '';
  }

  function pressKey(k) {
    if (state.secretStage !== 'pin') return;
    const len = String(data.password).length;
    const btn = $(`.key[data-key="${k}"]`);
    if (btn) { btn.classList.add('is-pressed'); setTimeout(() => btn.classList.remove('is-pressed'), 140); }
    if (k === 'del') state.pin = state.pin.slice(0, -1);
    else if (k === 'ok') return checkPin(state.pin);
    else if (state.pin.length < len) state.pin += k;
    $$('i', pinDots).forEach((d, i) => d.classList.toggle('on', i < state.pin.length));
    if (state.pin.length === len) setTimeout(() => checkPin(state.pin), 260);
  }

  async function checkPin(value) {
    if (state.secretStage !== 'pin') return;
    if (String(value).trim().toLowerCase() === String(data.password).trim().toLowerCase()) {
      pinDots.classList.add('is-right');
      pinMsg.textContent = 'oh, it\'s you ♡';
      await wait(650);
      setStage('open');
      const w = $('#win-secret');
      const wr = w.getBoundingClientRect();
      sparkles(wr.width / 2, 90, 26, 220, localFx(w));
      return;
    }
    state.wrong++;
    pinMsg.textContent = WRONG[(state.wrong - 1) % WRONG.length];
    pinDots.classList.remove('is-wrong'); void pinDots.offsetWidth; pinDots.classList.add('is-wrong');
    $('#pinText').classList.remove('is-wrong'); void pinDots.offsetWidth; $('#pinText').classList.add('is-wrong');
    $('#pinInput').value = '';
    state.pin = '';
    setTimeout(() => $$('i', pinDots).forEach(d => d.classList.remove('on')), 300);
    if (state.wrong >= 3 && data.passwordHint) $('#pinHint').hidden = false;
  }

  $('#unlockBtn').addEventListener('click', async () => {
    const locked = $('.sec-locked');
    locked.classList.add('is-turning');
    await wait(1250);
    locked.classList.remove('is-turning');
    setStage('pin');
    if (!isNumericPass()) $('#pinInput').focus();
  });
  $('#pinText').addEventListener('submit', e => { e.preventDefault(); checkPin($('#pinInput').value); });
  $('#pinHintBtn').addEventListener('click', () => { $('#pinHint').hidden = false; });
  document.addEventListener('keydown', e => {
    if (!$('#win-secret').open || state.secretStage !== 'pin' || !isNumericPass()) return;
    if (/^\d$/.test(e.key)) pressKey(e.key);
    else if (e.key === 'Backspace') pressKey('del');
    else if (e.key === 'Enter' && !e.target.closest('button')) pressKey('ok');
  });

  /* ======================================================= 7 · after hours */
  const night = $('#night'), thoughts = $('#thoughts');

  function buildSky(box, count, sparkleEvery = 8) {
    const drift = el('div', { class: 'sky-drift' });
    for (let i = 0; i < count; i++) {
      drift.append(el('span', {
        class: `star${i % sparkleEvery === 0 ? ' star--sparkle' : ''}`,
        style: `left:${rand(0, 100)}%;top:${rand(0, 100)}%;--s:${i % sparkleEvery === 0 ? rand(7, 11) : rand(1.5, 3.4)}px;--t:${rand(2.4, 5.5)}s;--d:${rand(-5, 0)}s`
      }));
    }
    box.append(drift);
  }
  buildSky($('#sky'), 80);

  function renderNight() {
    thoughts.innerHTML = '';
    state.lit.clear();
    night.classList.remove('all-lit');
    $('#nightEnd').classList.remove('is-shown');
    $('#nightHint').textContent = 'tap a thought to let it glow ✦';
    const list = data.afterHoursMessages || [];
    list.forEach((t, i) => {
      const card = el('button', {
        class: 'thought', type: 'button',
        style: `--r:${[-1.5, 1.2, -.8, 1.8, -1.2, .8][i % 6]}deg;--dur:${rand(5.5, 8.5).toFixed(2)}s;--delay:${(-i * 1.3).toFixed(2)}s`
      }, el('small', {}, '✦ a thought'), el('span', { class: 'thought-text' }, t));
      card.addEventListener('click', () => {
        if (card.classList.contains('is-lit')) return;
        card.classList.add('is-lit');
        const w = $('#win-night'), wr = w.getBoundingClientRect(), cr = card.getBoundingClientRect();
        sparkles(cr.left - wr.left + cr.width / 2, cr.top - wr.top + cr.height / 2, 6, 60, localFx(w));
        state.lit.add(i);
        if (state.lit.size === list.length) {
          night.classList.add('all-lit');
          $('#nightHint').textContent = 'every thought is glowing now';
          $('#nightEnd').classList.add('is-shown');
        }
      });
      thoughts.append(card);
    });
  }

  /* ===================================================== 8 · the other side */
  const BEFORE_STICKERS = ['heart-cluster', 'envelope', 'roses', 'cassette', 'camera', 'stars'];

  function renderBefore() {
    const box = $('#beforeCards');
    box.innerHTML = '';
    (data.otherSide || []).forEach((t, i) => {
      box.append(el('div', { class: 'before-card', style: `--i:${i};--r:${[-2, 1.5, -1, 2.2, -1.6, 1][i % 6]}deg` },
        el('span', { class: 'before-cloud', 'aria-hidden': 'true' }, '☁︎'),
        el('img', { src: (window.__olwAbs || (p => p))(`assets/stickers/${BEFORE_STICKERS[i % BEFORE_STICKERS.length]}.webp`), alt: '' }),
        el('p', {}, t)));
    });
  }

  function setBeforeShown(on) {
    $$('.before-card').forEach(c => c.classList.toggle('is-shown', on));
    $('#beforeEnough').classList.remove('is-shown');
    $('#backToUs').classList.remove('is-shown');
  }

  async function flipTo(back) {
    if (state.flipping) return;
    state.flipping = true;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (back) {
      setBeforeShown(false);
      flip.classList.add('is-flipped');
      faceFront.inert = true; faceFront.setAttribute('aria-hidden', 'true');
      faceBack.inert = false; faceBack.removeAttribute('aria-hidden');
      await wait(1150);
      flip.classList.add('is-back-settled');
      state.otherSeen = true;
      $('#otherSideBtn').classList.remove('is-hinting');
      setBeforeShown(true);
      await wait(600 + (data.otherSide || []).length * 160);
      $('#beforeEnough').classList.add('is-shown');
      await wait(700);
      $('#backToUs').classList.add('is-shown');
    } else {
      flip.classList.remove('is-back-settled');
      void flip.offsetWidth;
      flip.classList.remove('is-flipped');
      faceBack.inert = true; faceBack.setAttribute('aria-hidden', 'true');
      faceFront.inert = false; faceFront.removeAttribute('aria-hidden');
      await wait(1150);
      setBeforeShown(false);
      heartsRise(8);
    }
    state.flipping = false;
  }
  $('#otherSideBtn').addEventListener('click', () => flipTo(true));
  $('#backToUs').addEventListener('click', () => flipTo(false));

  /* ============================================================ 12 · finale */
  const finale = $('#finale');
  let finaleStarsBuilt = false;

  async function openFinale() {
    const run = ++state.finaleRun;
    finale.hidden = false;
    finale.classList.remove('is-leaving');
    finale.scrollTop = 0;
    syncLock();
    if (!finaleStarsBuilt) {
      finaleStarsBuilt = true;
      const box = $('#finaleStars');
      for (let i = 0; i < 34; i++) {
        box.append(el('span', {
          class: 'star rise',
          style: `left:${rand(0, 100)}%;top:${rand(20, 110)}%;--s:${rand(2, 4.5)}px;--t:${rand(2.5, 5)}s;--d:${rand(-20, 0)}s;--r:${rand(26, 44)}s`
        }));
      }
    }
    const steps = $$('.fin', finale);
    steps.forEach(s => s.classList.remove('is-in'));
    const skip = $('#finaleSkip');
    skip.classList.remove('is-gone');
    const pauses = [900, 2600, 3400, 2600, 1600, 1800, 2200];
    for (let i = 0; i < steps.length; i++) {
      await waitOrTap(finale, pauses[i] ?? 1800);
      if (run !== state.finaleRun) return;
      steps[i].classList.add('is-in');
      if (steps[i].getBoundingClientRect().bottom > window.innerHeight - 40) {
        steps[i].scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'center' });
      }
    }
    skip.classList.add('is-gone');
  }
  $('#lastLetter').addEventListener('click', openFinale);

  /* ============================================================ 13 · replay */
  function resetAll() {
    state.visited.clear();
    state.announced = false;
    state.otherSeen = false;
    $$('.obj').forEach(o => o.classList.remove('is-found'));
    $$('#pieces i').forEach(i => i.classList.remove('on'));
    $('#foundCount').textContent = '0';
    $('#pieces').setAttribute('aria-label', '0 of 5 little pieces found');
    $('#footProgress').hidden = false;
    $('#lastLetter').hidden = true;
    $('#otherSideBtn').classList.remove('is-hinting');
    flip.classList.remove('is-flipped', 'is-back-settled');
    faceBack.inert = true; faceBack.setAttribute('aria-hidden', 'true');
    faceFront.inert = false; faceFront.removeAttribute('aria-hidden');
    setBeforeShown(false);
    resetChat();
    setStage('locked');
    state.wrong = 0;
    $('#pinHint').hidden = true;
    resetPin();
    $$('.letter').forEach(l => l.classList.remove('is-open'));
    renderNight();
    audio.pause();
    try { audio.currentTime = 0; } catch { /* not loaded yet */ }
    setProgress(0);
    if (state.side !== 'A') $('.side-btn[data-side="A"]').click();
    state.dodge = { n: 0, x: 0, y: 0 };
    notYet.style.translate = '0 0';
    notYet.textContent = 'NOT YET';
    notYet.classList.remove('gave-in');
    tease.textContent = '';
  }

  async function replay() {
    state.finaleRun++;
    finale.classList.add('is-leaving');
    await wait(850);
    finale.hidden = true;
    world.hidden = true;
    resetAll();
    gate.hidden = false;
    gate.classList.remove('is-leaving');
    gateWin.classList.remove('is-expanding');
    gateWin.style.animation = 'none';
    void gateWin.offsetWidth;
    gateWin.style.animation = '';
    window.scrollTo({ top: 0, behavior: 'instant' });
    syncLock();
    playGate();
  }
  $('#replayBtn').addEventListener('click', replay);

  /* ============================================================ editor hook */
  document.addEventListener('click', e => {
    const ed = e.target.closest('[data-editor]');
    if (ed) window.OLWEditor?.open(ed.dataset.editor);
  });

  // the editor (js/editor.js) talks to the page through this
  window.OLW = {
    defaults: coupleData,
    Files,
    toast,
    get data() { return clone(data); },
    get fromLink() { return fromLink; },
    shareCode,
    async save(next) {
      data = merge(clone(coupleData), next);
      if (fromLink) {
        // the sender is editing their own copy now — drop the link's version
        fromLink = false;
        history.replaceState(null, '', location.pathname + location.search);
      }
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(data));
      } catch (err) {
        toast('this browser is out of room for more — try fewer or smaller photos.');
        throw err;
      }
      await render();
      state.gateRun++;
      if (!gate.hidden) playGate();
    },
    async reset() {
      try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
      try { await Files.clear(); } catch { /* ignore */ }
      urlCache.forEach(u => URL.revokeObjectURL(u));
      urlCache.clear();
      data = clone(coupleData);
      await render();
      if (!gate.hidden) playGate();
    },
    resolveMedia
  };

  /* -------------------------------------------------------------------- go */
  (async () => {
    const hostedShare = !!(window.__GIFT_TOKEN__ || window.__GIFT_PREVIEW__ || window.__GIFT_DEMO__);
    const m = hostedShare ? null : /^#g=([\w-]+)$/.exec(location.hash);
    if (m) {
      try {
        data = merge(clone(coupleData), await unpack(m[1]));
        fromLink = true;
      } catch { /* a broken link just shows the saved / default world */ }
    }
    await render();
    playGate();
  })();
})();
