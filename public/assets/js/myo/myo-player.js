/*
 * Make Your Own: the delivered gift. Reads window.__GIFT_CFG__ (myo_payload,
 * myo_photos, to, from, song_url) and plays the pages one at a time with the
 * buyer's transition. The builder can also drive it live over postMessage:
 *   { type: 'myo-live', payload, photos, names, page }
 */
(function () {
    'use strict';

    var MYO = window.MYO;
    var cfg = window.__GIFT_CFG__ || {};
    var DEMO = !!window.__GIFT_DEMO__; // turned off when the builder sends a live gift
    var DEMO_PHOTOS = window.__MYO_DEMO_PHOTOS__ || [];

    var stage = document.getElementById('myoStage');
    var intro = document.getElementById('myoIntro');
    var nav = document.getElementById('myoNav');
    var dotsEl = document.getElementById('myoDots');
    var prevBtn = document.getElementById('myoPrev');
    var nextBtn = document.getElementById('myoNext');
    var gateEl = document.getElementById('myoGate');
    var musicBtn = document.getElementById('myoMusic');
    var audio = document.getElementById('myoAudio');

    var state = {
        payload: cfg.myo_payload || { pages: [] },
        photos: cfg.myo_photos || [],
        names: { to: cfg.to || '', from: cfg.from || '' },
        idx: -1,
        rendered: {},
        doneIds: {},
        busy: false
    };

    function photo(slot) {
        var u = state.photos[slot];
        if (u) return u;
        // The public demo has no uploads; its sample photos stand in.
        if (DEMO && DEMO_PHOTOS.length) return DEMO_PHOTOS[slot % DEMO_PHOTOS.length];
        return '';
    }

    function pages() { return state.payload.pages || []; }

    /* tap, page-turn and win sounds, when the buyer picked a style */
    function sfx(kind) {
        var st = state.payload.sfx;
        if (st && st !== 'none') MYO.playSfx(st, kind);
    }
    stage.addEventListener('pointerdown', function (e) {
        var t = e.target;
        if (t.closest && t.closest('button, a, input, label, canvas, [role="button"], .is-game, .myo-tap')) sfx('tap');
    }, { passive: true });

    /* ---------------- theme on the shell ---------------- */

    function paintShell() {
        var t = MYO.palette(state.payload);
        var root = document.documentElement;
        root.style.setProperty('--m-bg', t.bg);
        root.style.setProperty('--m-ink', t.ink);
        root.style.setProperty('--m-accent', t.accent);
        root.style.setProperty('--m-accent2', t.accent2);
        root.style.setProperty('--m-card', t.card);
        root.style.setProperty('--m-line', t.line);
        root.classList.toggle('is-dark', !!t.dark);
        var pair = MYO.PAIRS[state.payload.font] || MYO.PAIRS.classic;
        root.style.setProperty('--m-head', MYO.FONT_STACK[pair.head]);
        root.style.setProperty('--m-body', MYO.FONT_STACK[pair.body]);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.content = t.bg;
        MYO.loadFonts(MYO.fontsFor(state.payload));
        var T = MYO.tokens({ names: state.names, mode: 'play' });
        var it = state.payload.intro || {};
        var title = document.getElementById('myoIntroTo');
        if (title) title.textContent = state.names.to ? 'For ' + state.names.to : 'For you';
        var line = document.getElementById('myoIntroLine');
        if (line) line.textContent = T(it.text) || 'I made something just for you.';
        var from = document.getElementById('myoIntroFrom');
        if (from) from.textContent = state.names.from ? 'from ' + state.names.from + ' ♡' : '';
        if (state.names.to) document.title = 'For ' + state.names.to + ' ♡';
    }

    /* ---------------- pages ---------------- */

    function pageView(i) {
        var page = pages()[i];
        if (!page) return null;
        if (state.rendered[page.id]) return state.rendered[page.id];
        var v = MYO.renderPage(page, {
            mode: 'play',
            payload: state.payload,
            names: state.names,
            photo: photo,
            eager: i <= 1,
            done: function (id) {
                if (!state.doneIds[id]) sfx('win');
                state.doneIds[id] = true; paintGate();
            },
            action: function (act) {
                if (act === 'first' || act === 'replay') go(0, -1);
                else go(state.idx + 1, 1);
            }
        });
        v.el.setAttribute('aria-hidden', 'true');
        stage.appendChild(v.el);
        state.rendered[page.id] = v;
        return v;
    }

    function pendingGames(i) {
        var page = pages()[i];
        if (!page || !page.gate) return 0;
        return MYO.gamesOn(page).filter(function (id) { return !state.doneIds[id]; }).length;
    }

    function paintGate() {
        var n = pages().length;
        var locked = pendingGames(state.idx) > 0;
        var last = state.idx >= n - 1;
        nextBtn.disabled = locked;
        nextBtn.classList.toggle('is-replay', last);
        nextBtn.setAttribute('aria-label', last ? 'Start again' : 'Next page');
        nextBtn.querySelector('span').textContent = last ? '↺' : '→';
        gateEl.hidden = !locked;
        prevBtn.disabled = state.idx <= 0;
        Array.prototype.forEach.call(dotsEl.children, function (d, i) { d.classList.toggle('is-on', i === state.idx); });
    }

    function paintDots() {
        dotsEl.innerHTML = '';
        var n = pages().length;
        for (var i = 0; i < n; i++) {
            var d = document.createElement('button');
            d.type = 'button';
            d.className = 'myo-dot';
            d.setAttribute('aria-label', 'Page ' + (i + 1));
            d.addEventListener('click', function (k) {
                return function () {
                    if (k > state.idx) {
                        for (var j = state.idx; j < k; j++) if (pendingGames(j) > 0) return go(j, 1);
                    }
                    go(k, k > state.idx ? 1 : -1);
                };
            }(i));
            dotsEl.appendChild(d);
        }
        nav.classList.toggle('is-single', n <= 1);
    }

    function go(i, dir) {
        var n = pages().length;
        if (!n) return;
        if (i >= n) { i = 0; dir = -1; }
        if (i < 0 || i === state.idx || state.busy) return;
        if (dir > 0 && i > state.idx && pendingGames(state.idx) > 0) { nudgeGate(); return; }
        var from = state.idx >= 0 ? pageView(state.idx) : null;
        var to = pageView(i);
        if (!to) return;
        var tr = state.payload.transition || 'slide';
        state.idx = i;
        to.el.removeAttribute('aria-hidden');
        to.scroller.scrollTop = 0;
        if (from && from !== to) {
            state.busy = true;
            from.el.setAttribute('aria-hidden', 'true');
            from.el.className = from.el.className.replace(/\btr-\S+/g, '').trim();
            to.el.className = to.el.className.replace(/\btr-\S+/g, '').trim();
            from.el.classList.add('tr-' + tr + '-out', dir < 0 ? 'tr-back' : 'tr-fwd');
            to.el.classList.add('tr-' + tr + '-in', dir < 0 ? 'tr-back' : 'tr-fwd', 'is-current');
            setTimeout(function () {
                from.el.classList.remove('is-current', 'is-on');
                from.el.className = from.el.className.replace(/\btr-\S+/g, '').trim();
                to.el.className = to.el.className.replace(/\btr-\S+/g, '').trim();
                state.busy = false;
            }, 720);
        } else {
            to.el.classList.add('is-current');
        }
        if (from && from !== to) sfx('turn');
        to.show();
        pageView(i + 1);
        paintGate();
    }

    function nudgeGate() {
        gateEl.hidden = false;
        gateEl.classList.remove('is-nudge'); void gateEl.offsetWidth; gateEl.classList.add('is-nudge');
    }

    prevBtn.addEventListener('click', function () { go(state.idx - 1, -1); });
    nextBtn.addEventListener('click', function () {
        if (pendingGames(state.idx) > 0) { nudgeGate(); return; }
        go(state.idx + 1 >= pages().length ? 0 : state.idx + 1, state.idx + 1 >= pages().length ? -1 : 1);
    });
    document.addEventListener('keydown', function (e) {
        if (intro && !intro.hidden) { if (e.key === 'Enter' || e.key === ' ') openGift(); return; }
        if (e.key === 'ArrowRight') nextBtn.click();
        if (e.key === 'ArrowLeft') prevBtn.click();
    });

    /* swipe between pages, but never out of a game, a photo strip or the stack */
    var sx = 0, sy = 0, st = 0, tracking = false;
    stage.addEventListener('touchstart', function (e) {
        var t = e.target;
        tracking = !(t.closest && t.closest('.is-game, .myo-stack, .myo-film, .myo-collage.st-row, canvas, button, .myo-ow-sheet'));
        if (!tracking) return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
        if (!tracking) return;
        tracking = false;
        var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Date.now() - st > 600 || Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.7) return;
        if (dx < 0) nextBtn.click(); else prevBtn.click();
    }, { passive: true });

    /* ---------------- music ---------------- */

    var wantMusic = true;
    function setMusicUi() {
        if (!musicBtn) return;
        musicBtn.hidden = !cfg.song_url;
        musicBtn.classList.toggle('is-off', audio.paused);
        musicBtn.setAttribute('aria-label', audio.paused ? 'Play music' : 'Pause music');
    }
    function playMusic() {
        if (!cfg.song_url || !wantMusic) return;
        if (!audio.src) { audio.src = cfg.song_url; }
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
    }
    if (musicBtn) {
        musicBtn.addEventListener('click', function () {
            if (audio.paused) { wantMusic = true; playMusic(); } else { wantMusic = false; audio.pause(); }
        });
    }
    audio.addEventListener('play', setMusicUi);
    audio.addEventListener('pause', setMusicUi);

    /* ---------------- intro ---------------- */

    function openGift() {
        if (!intro || intro.hidden) return;
        intro.classList.add('is-opening');
        sfx('win');
        playMusic();
        setTimeout(function () {
            intro.hidden = true;
            document.documentElement.classList.add('is-opened');
            go(0, 1);
        }, 900);
    }
    if (intro) intro.addEventListener('click', openGift);

    /* ---------------- live preview from the builder ---------------- */

    function rebuild(jumpTo) {
        Object.keys(state.rendered).forEach(function (k) { state.rendered[k].destroy(); state.rendered[k].el.remove(); });
        state.rendered = {};
        state.idx = -1;
        paintShell();
        paintDots();
        var n = pages().length;
        if (!n) return;
        go(Math.max(0, Math.min(n - 1, jumpTo || 0)), 1);
    }

    window.addEventListener('message', function (e) {
        if (e.origin !== location.origin) return;
        var d = e.data || {};
        if (d.type !== 'myo-live' || !d.payload) return;
        state.payload = d.payload;
        DEMO = false;
        if (d.photos) state.photos = d.photos;
        if (d.names) state.names = d.names;
        state.doneIds = {};
        if (intro && (d.skipIntro || typeof d.page === 'number')) { intro.hidden = true; document.documentElement.classList.add('is-opened'); }
        rebuild(d.page || 0);
    });

    /* ---------------- start ---------------- */

    paintShell();
    paintDots();
    setMusicUi();
    var startAt = 0;
    var m = location.hash.match(/page=(\d+)/);
    if (m) startAt = Math.max(0, parseInt(m[1], 10) - 1);
    var wantsIntro = intro && (state.payload.intro || {}).on !== false && !m;
    if (!pages().length) {
        if (intro) intro.hidden = true;
        stage.innerHTML = '<div class="myo-empty">This gift has no pages yet.</div>';
    } else if (wantsIntro) {
        intro.hidden = false;
        pageView(0);
    } else {
        if (intro) intro.hidden = true;
        document.documentElement.classList.add('is-opened');
        go(startAt, 1);
    }
    if (window.parent !== window) {
        try { window.parent.postMessage({ type: 'myo-ready' }, location.origin); } catch (e) {}
    }
})();
