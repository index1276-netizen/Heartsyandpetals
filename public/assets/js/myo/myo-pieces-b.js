/*
 * Make Your Own \u2014 more pieces, part B: tap & reveal, games, festive, 3D
 * cards, and the desi specials (the Mini Gifts' little games as pieces).
 * A piece marked game:true calls ctx.done(id) once it is finished, so a
 * "locked" page opens only after it (see myo-player.js).
 */
(function (root) {
    'use strict';

    var M = root.MYO;
    if (!M || !M.add) return;
    var U = M.util, el = U.el, on = U.on, clamp = U.clamp;

    // Art for the desi pieces sits next to this file's site: /assets/gifts/mini/thumb/*.webp
    var BASE = (function () {
        var s = document.currentScript && document.currentScript.src || '';
        var i = s.indexOf('/assets/');
        return i >= 0 ? s.slice(0, i + 8) : '/assets/';
    })();
    function art(name, cls) {
        var img = el('img', cls || '');
        img.alt = '';
        img.draggable = false;
        img.decoding = 'async';
        img.src = BASE + 'gifts/mini/thumb/' + name + '.webp';
        return img;
    }
    function done(ctx, b) { return U.doneOnce(ctx, b); }
    function hint(ctx, playText, editText) { return el('div', 'myo-hint', ctx.mode === 'play' ? playText : (editText || playText)); }
    function lines(arr) { return (arr || []).filter(function (x) { return x && String(x).trim(); }); }
    function shake(n) { n.classList.remove('is-shake'); void n.offsetWidth; n.classList.add('is-shake'); }
    function reveal(box, text, T) {
        box.textContent = '';
        var p = el('p', '', T(text));
        box.appendChild(p);
        box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
    }

    M.addCat('reveal', 'Tap & reveal', 'music');
    M.addCat('festive', 'Festive', 'games');
    M.addCat('cards', '3D & cards', 'festive');
    M.addCat('desi', 'Desi specials', 'cards');

    /* ================================================================== */
    /* TAP & REVEAL                                                        */
    /* ================================================================== */

    M.add('swipe', {
        fonts: ['hand'], cat: 'reveal', label: 'Swipe deck', icon: '\ud83c\udca0', bi: 'stack', desc: 'Cards they swipe away one by one', game: true,
        make: function () { return { items: ['You make every room warmer', 'You laugh at my worst jokes', 'You are my favourite hello', 'And my hardest goodbye'], end: 'That is all of them. For now \u2661' }; },
        fields: [['items', 'Cards', 'list', { max: 10, item: 'text', blank: '', add: '+ Add a card' }], ['end', 'After the last card', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-swipe');
        var deck = el('div', 'myo-swipe-d');
        var cards = lines(b.items);
        var fin = done(ctx, b);
        var endEl = el('div', 'myo-swipe-e', T(b.end));
        deck.appendChild(endEl);
        cards.slice().reverse().forEach(function (t, k) {
            var i = cards.length - 1 - k;
            var c = el('div', 'myo-swipe-c');
            c.style.setProperty('--i', i);
            c.style.setProperty('--r', ((i % 2 ? 1 : -1) * (2 + i % 3)) + 'deg');
            c.appendChild(el('small', '', (i + 1) + ' / ' + cards.length));
            c.appendChild(el('p', '', T(t)));
            deck.appendChild(c);
            if (ctx.mode !== 'play') return;
            var x0 = null, dx = 0;
            on(c, 'pointerdown', function (e) { x0 = e.clientX; dx = 0; try { c.setPointerCapture(e.pointerId); } catch (x) {} c.style.transition = 'none'; });
            on(c, 'pointermove', function (e) { if (x0 == null) return; dx = e.clientX - x0; c.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 12 + 'deg)'; });
            function away(dir) {
                c.style.transition = '';
                c.style.transform = 'translateX(' + dir * 140 + '%) rotate(' + dir * 30 + 'deg)';
                c.style.opacity = '0';
                c.classList.add('gone');
                setTimeout(function () { c.remove(); if (!deck.querySelector('.myo-swipe-c')) { U.burst(endEl, 'hearts'); fin(); } }, 350);
            }
            on(c, 'pointerup', function () {
                if (x0 == null) return;
                x0 = null;
                if (Math.abs(dx) > 70) away(dx > 0 ? 1 : -1);
                else if (Math.abs(dx) < 6) away(1);
                else { c.style.transition = ''; c.style.transform = ''; }
            });
        });
        w.appendChild(deck);
        w.appendChild(hint(ctx, 'swipe or tap the card', cards.length + ' cards to swipe'));
        return w;
    });

    M.add('thisorthat', {
        fonts: ['hand'], cat: 'reveal', label: 'This or that', icon: '\u21c4', bi: 'signpost-2', desc: 'Two choices; see if you match', game: true,
        make: function () { return { items: [{ a: 'Chai', b: 'Coffee', me: 'a' }, { a: 'Mountains', b: 'Beach', me: 'a' }, { a: 'Call', b: 'Text', me: 'a' }], end: 'Matched {n} of {t}. Clearly meant to be.' }; },
        fields: [['items', 'Questions', 'list', { max: 8, item: [['a', 'This', 'text'], ['b', 'Or that', 'text'], ['me', 'Your pick', 'seg', { o: [['a', 'This'], ['b', 'That']] }]], blank: { a: '', b: '', me: 'a' }, add: '+ Add a question' }], ['end', 'Result ({n} matched of {t})', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-tot');
        var qs = (b.items || []).filter(function (q) { return q && q.a && q.b; });
        var at = 0, hits = 0, fin = done(ctx, b);
        var box = el('div', 'myo-tot-q'), res = el('div', 'myo-tot-r');
        function paint() {
            box.textContent = '';
            if (at >= qs.length) {
                var msg = String(T(b.end) || '').replace('{n}', hits).replace('{t}', qs.length);
                reveal(res, msg, function (x) { return x; });
                U.burst(res, 'hearts'); fin();
                return;
            }
            var q = qs[at];
            box.appendChild(el('small', '', (at + 1) + ' / ' + qs.length));
            var row = el('div', 'myo-tot-row');
            ['a', 'b'].forEach(function (k, i) {
                var btn = el('button', 'myo-tot-o', T(q[k]));
                btn.type = 'button';
                if (ctx.mode === 'play') on(btn, 'click', function () {
                    var same = k === (q.me || 'a');
                    if (same) hits++;
                    btn.classList.add(same ? 'is-match' : 'is-miss');
                    var who = el('div', 'myo-tot-me', same ? 'Same as ' + (T('{{SENDER_NAME}}') || 'me') + ' \u2661' : (T('{{SENDER_NAME}}') || 'I') + ' picked ' + T(q[q.me || 'a']));
                    box.appendChild(who);
                    setTimeout(function () { at++; paint(); }, 1100);
                });
                row.appendChild(btn);
                if (i === 0) row.appendChild(el('span', 'or', 'or'));
            });
            box.appendChild(row);
        }
        w.appendChild(box); w.appendChild(res);
        paint();
        return w;
    });

    M.add('tapcount', {
        fonts: ['hand'], cat: 'reveal', label: 'Tap counter', icon: '\ud83d\udc46', bi: 'hand-index', desc: 'Tap the heart enough times to open it', game: true,
        make: function () { return { label: 'Tap the heart 10 times', goal: 10, text: 'Every tap was a "you\'re cute". You owe me 10 hugs now.' }; },
        fields: [['label', 'Hint', 'text', { tok: 1 }], ['goal', 'Taps needed', 'range', { min: 3, max: 50 }], ['text', 'What opens (hidden)', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-tap');
        var goal = clamp(+b.goal || 10, 3, 50), n = 0, fin = done(ctx, b);
        var heart = el('button', 'myo-tap-h', '\u2665');
        heart.type = 'button';
        var cnt = el('div', 'myo-tap-n', '0 / ' + goal);
        var out = el('div', 'myo-tap-o');
        w.appendChild(el('div', 'myo-tap-l', T(b.label)));
        w.appendChild(heart); w.appendChild(cnt); w.appendChild(out);
        var nn = U.hiddenNote(ctx, T(b.text)); if (nn) w.appendChild(nn);
        if (ctx.mode === 'play') on(heart, 'click', function () {
            if (n >= goal) return;
            n++;
            cnt.textContent = n + ' / ' + goal;
            heart.style.setProperty('--s', 1 + n / goal * 0.7);
            shake(heart); U.vibrate(10);
            if (n >= goal) { heart.classList.add('is-full'); U.burst(heart, 'hearts'); reveal(out, b.text, T); fin(); }
        });
        return w;
    });

    M.add('shake', {
        fonts: ['hand'], cat: 'reveal', label: 'Shake to reveal', icon: '\ud83d\udcf3', bi: 'phone-vibrate', desc: 'They shake the phone (or tap) to open it', game: true,
        make: function () { return { label: 'Shake your phone!', text: 'Haha, you shook it. Now imagine that was me hugging you.' }; },
        fields: [['label', 'Hint', 'text', { tok: 1 }], ['text', 'What opens (hidden)', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-shk');
        var ph = el('div', 'myo-shk-p', '\ud83d\udcf1');
        var out = el('div', 'myo-shk-o');
        var btn = el('button', 'myo-shk-b', 'Or tap here 3 times');
        btn.type = 'button';
        w.appendChild(el('div', 'myo-shk-l', T(b.label)));
        w.appendChild(ph); w.appendChild(btn); w.appendChild(out);
        var nn = U.hiddenNote(ctx, T(b.text)); if (nn) w.appendChild(nn);
        if (ctx.mode !== 'play') return w;
        var fin = done(ctx, b), opened = false, taps = 0, power = 0;
        function open() {
            if (opened) return; opened = true;
            w.classList.add('is-open'); shake(ph); U.vibrate([40, 30, 60]);
            reveal(out, b.text, T); U.burst(ph, 'confetti'); fin();
            window.removeEventListener('devicemotion', motion);
        }
        function motion(e) {
            var a = e.accelerationIncludingGravity || e.acceleration;
            if (!a) return;
            var f = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0);
            power = power * 0.8 + (f > 30 ? 1 : 0);
            if (power > 2.2) open();
        }
        function arm() {
            try {
                if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') {
                    DeviceMotionEvent.requestPermission().then(function (s) { if (s === 'granted') window.addEventListener('devicemotion', motion); }).catch(function () {});
                } else window.addEventListener('devicemotion', motion);
            } catch (x) {}
        }
        ctx.onShow(arm);
        on(btn, 'click', function () { arm(); taps++; shake(ph); U.vibrate(15); if (taps >= 3) open(); });
        return w;
    });

    M.add('passcode', {
        fonts: ['hand'], cat: 'reveal', label: 'Passcode lock', icon: '\ud83d\udd10', bi: 'shield-lock', desc: 'A lock that opens with your secret code', game: true,
        make: function () { return { hint: 'Hint: the day we met (DDMM)', code: '1402', text: 'You remembered! Of course you did. That is why I love you.' }; },
        fields: [['hint', 'Hint for them', 'text', { tok: 1 }], ['code', 'The code (numbers, up to 8)', 'text'], ['text', 'What opens (hidden)', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var code = String(b.code || '').replace(/\D/g, '').slice(0, 8) || '1234';
        var w = el('div', 'myo-pin');
        var lock = el('div', 'myo-pin-lk', '\ud83d\udd12');
        var dots = el('div', 'myo-pin-d');
        for (var i = 0; i < code.length; i++) dots.appendChild(el('i'));
        var pad = el('div', 'myo-pin-k');
        var out = el('div', 'myo-pin-o');
        w.appendChild(lock);
        w.appendChild(el('div', 'myo-pin-h', T(b.hint)));
        w.appendChild(dots); w.appendChild(pad); w.appendChild(out);
        var nn = U.hiddenNote(ctx, 'code ' + code + ' \u00b7 ' + T(b.text)); if (nn) w.appendChild(nn);
        var typed = '', fin = done(ctx, b);
        function paint() { Array.prototype.forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k < typed.length); }); }
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '\u232b', '0', '\u2713'].forEach(function (k) {
            var key = el('button', '', k); key.type = 'button';
            if (ctx.mode === 'play') on(key, 'click', function () {
                if (w.classList.contains('is-open')) return;
                if (k === '\u232b') typed = typed.slice(0, -1);
                else if (k !== '\u2713' && typed.length < code.length) typed += k;
                paint();
                if (typed.length === code.length) {
                    if (typed === code) { w.classList.add('is-open'); lock.textContent = '\ud83d\udd13'; reveal(out, b.text, T); U.burst(lock, 'hearts'); fin(); }
                    else { shake(dots); U.vibrate([30, 40, 30]); setTimeout(function () { typed = ''; paint(); }, 450); }
                }
            });
            pad.appendChild(key);
        });
        return w;
    });

    /* ================================================================== */
    /* GAMES                                                               */
    /* ================================================================== */

    M.add('fortune', {
        fonts: ['hand'], cat: 'games', label: 'Fortune cookie', icon: '\ud83e\udd60', bi: 'cookie', desc: 'They crack it open for a little message', game: true,
        make: function () { return { text: 'You will be loved, a lot, by someone who made this cookie.' }; },
        fields: [['text', 'The fortune (hidden)', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-fc');
        var ck = el('button', 'myo-fc-c');
        ck.type = 'button';
        ck.appendChild(el('span', 'l')); ck.appendChild(el('span', 'r'));
        var paper = el('div', 'myo-fc-p', T(b.text));
        w.appendChild(ck); w.appendChild(paper);
        w.appendChild(hint(ctx, 'tap to crack it', 'they tap to crack it'));
        var nn = U.hiddenNote(ctx, T(b.text)); if (nn) w.appendChild(nn);
        if (ctx.mode === 'play') {
            var fin = done(ctx, b), taps = 0;
            on(ck, 'click', function () {
                if (w.classList.contains('is-open')) return;
                taps++; shake(ck); U.vibrate(15);
                if (taps >= 2) { w.classList.add('is-open'); U.burst(ck, 'confetti'); fin(); }
            });
        }
        return w;
    });

    M.add('bubbles', {
        fonts: ['hand'], cat: 'games', label: 'Pop the bubbles', icon: '\ud83e\udee7', bi: 'circle', desc: 'Pop every bubble; each holds a word', game: true,
        make: function () { return { items: ['You', 'are', 'my', 'favourite', 'person'], text: 'You are my favourite person. Every single day.' }; },
        fields: [['items', 'A word in each bubble', 'list', { max: 10, item: 'text', blank: '', add: '+ Add a bubble' }], ['text', 'After the last pop', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-bub');
        var field = el('div', 'myo-bub-f');
        var words = lines(b.items), said = el('div', 'myo-bub-s'), out = el('div', 'myo-bub-o');
        var left = words.length, fin = done(ctx, b);
        words.forEach(function (word, i) {
            var bub = el('button', 'myo-bub-b');
            bub.type = 'button';
            bub.style.setProperty('--x', (10 + (i * 37) % 76) + '%');
            bub.style.setProperty('--y', (12 + (i * 53) % 64) + '%');
            bub.style.setProperty('--d', (3 + (i % 4)) + 's');
            bub.style.setProperty('--z', (0.8 + (i % 3) * 0.18));
            if (ctx.mode === 'play') on(bub, 'click', function () {
                if (bub.classList.contains('pop')) return;
                bub.classList.add('pop'); U.vibrate(10);
                said.appendChild(el('span', '', T(word)));
                if (--left <= 0) { reveal(out, b.text, T); U.burst(out, 'hearts'); fin(); }
            });
            field.appendChild(bub);
        });
        w.appendChild(field); w.appendChild(said); w.appendChild(out);
        w.appendChild(hint(ctx, 'pop them all', words.length + ' bubbles to pop'));
        return w;
    });

    M.add('coupons', {
        fonts: ['display'], cat: 'games', label: 'Love coupons', icon: '\ud83c\udfab', bi: 'ticket', desc: 'Coupons they tap to redeem',
        make: function () { return { items: [{ title: 'One free hug', text: 'Valid anytime, anywhere' }, { title: 'Dinner on me', text: 'You choose the place' }, { title: 'Win any argument', text: 'Use wisely. One time only.' }] }; },
        fields: [['items', 'Coupons', 'list', { max: 8, item: [['title', 'Coupon', 'text', { tok: 1 }], ['text', 'Small print', 'text', { tok: 1 }]], blank: { title: '', text: '' }, add: '+ Add a coupon' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-cpn');
        (b.items || []).filter(function (c) { return c && c.title; }).forEach(function (c, i) {
            var cp = el('button', 'myo-cpn-c');
            cp.type = 'button';
            cp.style.setProperty('--i', i);
            var l = el('div', 'l');
            l.appendChild(el('b', '', T(c.title)));
            if (c.text) l.appendChild(el('small', '', T(c.text)));
            cp.appendChild(l);
            cp.appendChild(el('div', 'r', 'REDEEM'));
            cp.appendChild(el('span', 'stamp', 'Redeemed \u2665'));
            if (ctx.mode === 'play') on(cp, 'click', function () { if (!cp.classList.contains('used')) { cp.classList.add('used'); U.burst(cp, 'hearts'); U.vibrate(15); } });
            w.appendChild(cp);
        });
        return w;
    });

    function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ''); }

    M.add('treasure', {
        fonts: ['hand'], cat: 'games', label: 'Treasure hunt', icon: '\ud83d\udddd', bi: 'key', desc: 'Clue after clue; each answer opens the next', game: true,
        make: function () { return { items: [{ q: 'Where did we first meet?', a: 'college' }, { q: 'My favourite thing you cook?', a: 'maggi' }], prize: 'You found the treasure: it was me all along. Sorry, no refunds \u2661' }; },
        fields: [['items', 'Clues', 'list', { max: 6, item: [['q', 'Clue / question', 'text', { tok: 1 }], ['a', 'Answer (one word works best)', 'text']], blank: { q: '', a: '' }, add: '+ Add a clue' }], ['prize', 'The treasure (hidden)', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var qs = (b.items || []).filter(function (q) { return q && q.q && q.a; });
        var w = el('div', 'myo-th');
        var map = el('div', 'myo-th-m');
        qs.forEach(function () { map.appendChild(el('i')); });
        map.appendChild(el('b', '', '\u2715'));
        var box = el('div', 'myo-th-q'), out = el('div', 'myo-th-o');
        w.appendChild(map); w.appendChild(box); w.appendChild(out);
        var nn = U.hiddenNote(ctx, T(b.prize)); if (nn) w.appendChild(nn);
        var at = 0, fin = done(ctx, b);
        function paint() {
            box.textContent = '';
            Array.prototype.forEach.call(map.querySelectorAll('i'), function (x, k) { x.classList.toggle('on', k < at); });
            if (at >= qs.length) { map.classList.add('found'); reveal(out, b.prize, T); U.burst(out, 'confetti'); fin(); return; }
            box.appendChild(el('small', '', 'Clue ' + (at + 1) + ' of ' + qs.length));
            box.appendChild(el('p', '', T(qs[at].q)));
            var f = el('form', 'myo-th-f');
            var inp = el('input'); inp.type = 'text'; inp.placeholder = 'Your answer'; inp.autocomplete = 'off';
            var go = el('button', '', 'Check'); go.type = 'submit';
            f.appendChild(inp); f.appendChild(go);
            box.appendChild(f);
            if (ctx.mode !== 'play') { inp.disabled = true; go.disabled = true; return; }
            on(f, 'submit', function (e) {
                e.preventDefault();
                var ok = norm(inp.value) && (norm(inp.value) === norm(qs[at].a) || norm(qs[at].a).indexOf(norm(inp.value)) === 0 && norm(inp.value).length >= 3);
                if (ok) { at++; U.vibrate(20); paint(); }
                else { shake(f); U.vibrate([30, 30]); inp.select(); }
            });
        }
        paint();
        return w;
    });

    M.add('match', {
        fonts: ['hand'], cat: 'games', label: 'Match the pairs', icon: '\u21cb', bi: 'arrow-left-right', desc: 'Tap one on the left, then its match', game: true,
        make: function () { return { items: [{ a: 'Chai', b: 'Our mornings' }, { a: 'Rain', b: 'Our first walk' }, { a: 'Maggi', b: '2 a.m. hunger' }], win: 'All matched. Just like us.' }; },
        fields: [['items', 'Pairs', 'list', { max: 6, item: [['a', 'Left', 'text', { tok: 1 }], ['b', 'Its match', 'text', { tok: 1 }]], blank: { a: '', b: '' }, add: '+ Add a pair' }], ['win', 'When all match', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var pairs = (b.items || []).filter(function (p) { return p && p.a && p.b; });
        var w = el('div', 'myo-mt');
        var colA = el('div', 'myo-mt-c'), colB = el('div', 'myo-mt-c'), out = el('div', 'myo-mt-o');
        var order = pairs.map(function (p, i) { return i; }).sort(function (x, y) { return ((x * 7 + 3) % 5) - ((y * 7 + 3) % 5); });
        var pick = null, left = pairs.length, fin = done(ctx, b);
        pairs.forEach(function (p, i) {
            var a = el('button', 'myo-mt-i', T(p.a)); a.type = 'button'; a.dataset.k = i;
            colA.appendChild(a);
            if (ctx.mode === 'play') on(a, 'click', function () {
                if (a.classList.contains('ok')) return;
                Array.prototype.forEach.call(colA.children, function (x) { x.classList.remove('sel'); });
                a.classList.add('sel'); pick = i;
            });
        });
        order.forEach(function (i) {
            var bb = el('button', 'myo-mt-i r', T(pairs[i].b)); bb.type = 'button';
            colB.appendChild(bb);
            if (ctx.mode === 'play') on(bb, 'click', function () {
                if (pick == null || bb.classList.contains('ok')) return;
                var a = colA.children[pick];
                if (pick === i) {
                    a.classList.remove('sel'); a.classList.add('ok'); bb.classList.add('ok'); U.vibrate(15);
                    pick = null;
                    if (--left <= 0) { reveal(out, b.win, T); U.burst(out, 'hearts'); fin(); }
                } else { shake(bb); U.vibrate([20, 20]); }
            });
        });
        var row = el('div', 'myo-mt-r'); row.appendChild(colA); row.appendChild(colB);
        w.appendChild(row); w.appendChild(out);
        return w;
    });

    M.add('riddle', {
        fonts: ['hand'], cat: 'games', label: 'Riddle', icon: '\ud83e\udde0', bi: 'lightbulb', desc: 'A riddle to solve before you go on', game: true,
        make: function () { return { q: 'I am always with you, I steal your fries, and I love you anyway. Who am I?', a: '{{SENDER_NAME}}', hint: 'Look at who sent this', win: 'Correct! The prize: me. Again.' }; },
        fields: [['q', 'The riddle', 'area', { tok: 1, rows: 2 }], ['a', 'Answer', 'text', { tok: 1 }], ['hint', 'Hint (after a wrong try)', 'text', { tok: 1 }], ['win', 'When they get it', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-rd');
        w.appendChild(el('div', 'myo-rd-i', '?'));
        w.appendChild(el('p', 'myo-rd-q', T(b.q)));
        var f = el('form', 'myo-th-f');
        var inp = el('input'); inp.type = 'text'; inp.placeholder = 'Your answer'; inp.autocomplete = 'off';
        var go = el('button', '', 'Answer'); go.type = 'submit';
        f.appendChild(inp); f.appendChild(go);
        var hn = el('div', 'myo-rd-h'), out = el('div', 'myo-rd-o');
        w.appendChild(f); w.appendChild(hn); w.appendChild(out);
        var nn = U.hiddenNote(ctx, 'answer: ' + T(b.a)); if (nn) w.appendChild(nn);
        if (ctx.mode !== 'play') { inp.disabled = true; go.disabled = true; return w; }
        var fin = done(ctx, b), tries = 0;
        on(f, 'submit', function (e) {
            e.preventDefault();
            var want = norm(T(b.a)), got = norm(inp.value);
            if (got && (got === want || (want.indexOf(got) >= 0 && got.length >= Math.min(4, want.length)))) {
                f.remove(); hn.remove(); reveal(out, b.win, T); U.burst(out, 'confetti'); fin();
            } else { tries++; shake(f); U.vibrate([30, 30]); if (b.hint) hn.textContent = 'Hint: ' + T(b.hint); if (tries >= 4) inp.placeholder = 'Answer: ' + T(b.a); }
        });
        return w;
    });

    M.add('oracle', {
        fonts: ['display'], cat: 'games', label: 'Oracle cards', icon: '\ud83d\udd2e', bi: 'suit-spade', desc: 'They pick a face-down card for a message',
        make: function () { return { items: [{ title: 'Love', text: 'Someone is thinking of you right now. Hi, it\'s me.' }, { title: 'Luck', text: 'Free chai is in your near future.' }, { title: 'Destiny', text: 'You and me. Obviously.' }] }; },
        fields: [['items', 'Cards', 'list', { max: 5, item: [['title', 'Card name', 'text', { tok: 1 }], ['text', 'Message', 'text', { tok: 1 }]], blank: { title: '', text: '' }, add: '+ Add a card' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-orc');
        var row = el('div', 'myo-orc-r');
        (b.items || []).filter(function (c) { return c && c.title; }).forEach(function (c, i) {
            var card = el('button', 'myo-orc-c');
            card.type = 'button';
            card.style.setProperty('--i', i);
            var inn = el('div', 'in');
            var back = el('div', 'bk', '\u2726');
            var face = el('div', 'fc');
            face.appendChild(el('b', '', T(c.title)));
            face.appendChild(el('p', '', T(c.text)));
            inn.appendChild(back); inn.appendChild(face);
            card.appendChild(inn);
            if (ctx.mode === 'play') on(card, 'click', function () { card.classList.toggle('on'); if (card.classList.contains('on')) U.burst(card, 'hearts'); });
            row.appendChild(card);
        });
        w.appendChild(row);
        w.appendChild(hint(ctx, 'pick a card', 'they flip the cards'));
        return w;
    });

    M.add('eightball', {
        fonts: ['hand'], cat: 'games', label: 'Magic 8 ball', icon: '\ud83c\udfb1', bi: 'circle-fill', desc: 'Ask anything, shake for a (biased) answer',
        make: function () { return { q: 'Ask the ball anything about us', items: ['Definitely yes \u2661', 'Ask again after chai', 'The stars say: obviously', 'Yes, but feed me first', 'Without a doubt'] }; },
        fields: [['q', 'Prompt', 'text', { tok: 1 }], ['items', 'Answers it can give', 'list', { max: 10, item: 'text', blank: '', add: '+ Add an answer' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-8b');
        w.appendChild(el('div', 'myo-8b-q', T(b.q)));
        var ball = el('button', 'myo-8b-b'); ball.type = 'button';
        var win = el('div', 'myo-8b-w');
        var tri = el('div', 'myo-8b-t', '8');
        win.appendChild(tri); ball.appendChild(win);
        w.appendChild(ball);
        w.appendChild(hint(ctx, 'tap to shake', 'they tap to shake it'));
        var ans = lines(b.items), k = 0;
        if (ctx.mode === 'play' && ans.length) on(ball, 'click', function () {
            shake(ball); U.vibrate(30);
            tri.classList.remove('on');
            setTimeout(function () { tri.textContent = T(ans[k++ % ans.length]); tri.classList.add('on'); }, 600);
        });
        return w;
    });

    M.add('lovemeter', {
        fonts: ['hand'], cat: 'games', label: 'Love meter', icon: '\ud83c\udf21', bi: 'thermometer-high', desc: 'Hold a thumb on it; watch it go off the chart', game: true,
        make: function () { return { label: 'Hold your thumb here', score: 100, text: 'Reading: off the charts. The machine is now broken. Worth it.' }; },
        fields: [['label', 'Hint', 'text', { tok: 1 }], ['score', 'Final reading', 'range', { min: 0, max: 100, unit: '%' }], ['text', 'Result line', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-lm');
        var meter = el('div', 'myo-lm-m'); var fill = el('i'); var pct = el('b', '', '0%');
        meter.appendChild(fill); meter.appendChild(pct);
        var pad = el('button', 'myo-lm-t', '\ud83d\udc4d'); pad.type = 'button';
        var out = el('div', 'myo-lm-o');
        w.appendChild(meter); w.appendChild(pad); w.appendChild(el('div', 'myo-lm-l', T(b.label))); w.appendChild(out);
        var to = clamp(+b.score || 100, 0, 100);
        if (ctx.mode !== 'play') { fill.style.height = to + '%'; pct.textContent = to + '%'; return w; }
        var v = 0, timer = null, fin = done(ctx, b), finished = false;
        function start(e) {
            e.preventDefault();
            if (finished) return;
            pad.classList.add('on');
            clearInterval(timer);
            timer = setInterval(function () {
                v = Math.min(to, v + 1.2);
                fill.style.height = v + '%'; pct.textContent = Math.round(v) + '%';
                if (Math.round(v) % 10 === 0) U.vibrate(8);
                if (v >= to) { stop(); finished = true; w.classList.add('is-full'); reveal(out, b.text, T); U.burst(meter, 'hearts'); fin(); }
            }, 30);
        }
        function stop() { clearInterval(timer); pad.classList.remove('on'); }
        on(pad, 'pointerdown', start); on(pad, 'pointerup', stop); on(pad, 'pointerleave', stop); on(pad, 'pointercancel', stop);
        return w;
    });

    /* ================================================================== */
    /* FESTIVE                                                             */
    /* ================================================================== */

    M.add('diyas', {
        fonts: ['hand'], cat: 'festive', label: 'Light the diyas', icon: '\ud83e\ude94', bi: 'brightness-high', desc: 'A row of diyas; they tap each to light it', game: true,
        make: function () { return { count: 5, text: 'Happy Diwali, {{NAME}}. May your year glow as bright as you make mine.' }; },
        fields: [['count', 'Diyas', 'range', { min: 3, max: 9 }], ['text', 'When all are lit', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-diya');
        var row = el('div', 'myo-diya-r');
        var n = clamp(+b.count || 5, 3, 9), lit = 0, fin = done(ctx, b), out = el('div', 'myo-diya-o');
        for (var i = 0; i < n; i++) {
            var d = el('button', 'myo-diya-d'); d.type = 'button';
            d.appendChild(el('span', 'fl')); d.appendChild(el('span', 'bowl'));
            if (ctx.mode === 'play') on(d, 'click', function () {
                if (this.classList.contains('on')) return;
                this.classList.add('on'); U.vibrate(12);
                if (++lit >= n) { w.classList.add('all'); reveal(out, b.text, T); U.burst(out, 'confetti'); fin(); }
            }); else if (i < 2) d.classList.add('on');
            row.appendChild(d);
        }
        w.appendChild(row); w.appendChild(out);
        w.appendChild(hint(ctx, 'tap each diya to light it', 'they light each diya'));
        return w;
    });

    M.add('rangoli', {
        fonts: ['script'], cat: 'festive', label: 'Rangoli', icon: '\u2741', bi: 'flower1', desc: 'A rangoli that draws itself',
        make: function () { return { text: 'Shubh Deepavali' }; },
        fields: [['text', 'Words under it', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-rgl');
        var NS = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '-100 -100 200 200');
        var cols = ['#E2483D', '#F5B83D', '#E0457B', '#1F9D55', '#2563EB', '#7C3AED'];
        for (var ring = 0; ring < 3; ring++) {
            var petals = 8 + ring * 4, r = 30 + ring * 24;
            for (var k = 0; k < petals; k++) {
                var a = k / petals * Math.PI * 2;
                var p = document.createElementNS(NS, 'path');
                var x = Math.cos(a) * r, y = Math.sin(a) * r, s = 10 + ring * 3;
                p.setAttribute('d', 'M0 0 Q' + (x * 0.5 - y * 0.25) + ' ' + (y * 0.5 + x * 0.25) + ' ' + x + ' ' + y + ' Q' + (x * 0.5 + y * 0.25) + ' ' + (y * 0.5 - x * 0.25) + ' 0 0');
                p.setAttribute('fill', cols[(ring * 2 + k) % cols.length]);
                p.setAttribute('opacity', String(0.75 - ring * 0.12));
                p.setAttribute('style', '--i:' + (ring * 12 + k) + ';--s:' + s);
                svg.appendChild(p);
            }
        }
        var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', '14'); c.setAttribute('fill', '#F5B83D'); svg.appendChild(c);
        w.appendChild(svg);
        if (b.text) w.appendChild(el('div', 'myo-rgl-t', T(b.text)));
        if (ctx.mode === 'play') ctx.onShow(function () { w.classList.add('go'); }); else w.classList.add('go', 'now');
        return w;
    });

    M.add('emojirain', {
        fonts: ['script'], cat: 'decor', label: 'Emoji rain', icon: '\ud83c\udf27', bi: 'cloud-drizzle', desc: 'Your favourite emoji falling softly',
        make: function () { return { emoji: '\ud83d\udc96', text: '' }; },
        fields: [['emoji', 'Emoji (1 or 2)', 'text'], ['text', 'Words in the middle (optional)', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-rain');
        var e = Array.from(String(b.emoji || '\ud83d\udc96')).filter(function (ch) { return ch.trim(); }).slice(0, 4).join('') || '\ud83d\udc96';
        var chars = Array.from(e);
        for (var i = 0; i < 18; i++) {
            var s = el('span', '', chars[i % chars.length]);
            s.style.left = ((i * 37) % 100) + '%';
            s.style.setProperty('--d', (3 + (i % 5) * 0.7) + 's');
            s.style.setProperty('--delay', (-(i * 0.4)) + 's');
            s.style.setProperty('--s', (0.7 + (i % 4) * 0.25));
            w.appendChild(s);
        }
        if (b.text) w.appendChild(el('div', 'myo-rain-t', T(b.text)));
        return w;
    });

    /* ================================================================== */
    /* 3D & CARDS                                                          */
    /* ================================================================== */

    M.add('popup', {
        fonts: ['hand'], cat: 'cards', label: 'Pop-up card', icon: '\ud83d\udc8c', bi: 'envelope-open-heart', desc: 'A card that opens with a heart popping up', game: true,
        make: function () { return { label: 'For you', text: 'Some things are better said in a card. You are my favourite thing.', slot: -1 }; },
        fields: [['label', 'On the front', 'text', { tok: 1 }], ['text', 'Inside', 'area', { tok: 1, rows: 3 }], ['slot', 'Photo inside (optional)', 'photo']]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-pop');
        var card = el('button', 'myo-pop-c'); card.type = 'button';
        var inside = el('div', 'myo-pop-in');
        var pop = el('div', 'myo-pop-h', '\u2665');
        inside.appendChild(pop);
        if (b.slot >= 0) inside.appendChild(U.photoBox(ctx, b.slot, 'myo-pop-ph'));
        inside.appendChild(el('p', '', T(b.text)));
        var cover = el('div', 'myo-pop-cv');
        cover.appendChild(el('span', '', T(b.label) || 'For you'));
        card.appendChild(inside); card.appendChild(cover);
        w.appendChild(card);
        w.appendChild(hint(ctx, 'tap to open', 'they tap to open it'));
        if (ctx.mode === 'play') { var fin = done(ctx, b); on(card, 'click', function () { if (!w.classList.contains('is-open')) { w.classList.add('is-open'); setTimeout(function () { U.burst(pop, 'hearts'); }, 500); fin(); } }); }
        return w;
    });

    M.add('gatefold', {
        fonts: ['hand'], cat: 'cards', label: 'Gatefold card', icon: '\ud83d\udeaa', bi: 'door-open', desc: 'Two doors that swing open on your words', game: true,
        make: function () { return { label: 'Open me', text: 'Behind every door, I would still choose you.', slot: -1 }; },
        fields: [['label', 'On the doors', 'text', { tok: 1 }], ['text', 'Behind the doors', 'area', { tok: 1, rows: 3 }], ['slot', 'Photo behind (optional)', 'photo']]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-gate');
        var stage = el('button', 'myo-gate-s'); stage.type = 'button';
        var inside = el('div', 'myo-gate-in');
        if (b.slot >= 0) inside.appendChild(U.photoBox(ctx, b.slot, 'myo-gate-ph'));
        inside.appendChild(el('p', '', T(b.text)));
        var l = el('div', 'myo-gate-d l'), r = el('div', 'myo-gate-d r');
        l.appendChild(el('span', '', T(b.label) || 'Open me'));
        r.appendChild(el('span', '', '\u2665'));
        stage.appendChild(inside); stage.appendChild(l); stage.appendChild(r);
        w.appendChild(stage);
        w.appendChild(hint(ctx, 'tap to open the doors', 'they open the doors'));
        if (ctx.mode === 'play') { var fin = done(ctx, b); on(stage, 'click', function () { if (!w.classList.contains('is-open')) { w.classList.add('is-open'); setTimeout(function () { U.burst(inside, 'hearts'); }, 600); fin(); } }); }
        return w;
    });

    M.add('flipbook', {
        fonts: ['hand'], cat: 'cards', label: 'Flip book', icon: '\ud83d\udcd6', bi: 'book', desc: 'A little book of your photos and lines',
        make: function () { return { items: [{ slot: -1, text: 'Chapter one: the first hello' }, { slot: -1, text: 'Chapter two: the first fight (you won)' }, { slot: -1, text: 'Chapter three: still writing it' }] }; },
        fields: [['items', 'Pages', 'list', { max: 8, item: [['slot', 'Photo', 'photo'], ['text', 'Line', 'text', { tok: 1 }]], blank: { slot: -1, text: '' }, add: '+ Add a page' }]]
    }, function (b, ctx, T) {
        var pages = (b.items || []).filter(function (p) { return p && (p.text || p.slot >= 0); });
        var w = el('div', 'myo-fb');
        var book = el('div', 'myo-fb-b');
        var leaves = pages.map(function (p, i) {
            var lf = el('div', 'myo-fb-l');
            lf.style.zIndex = String(pages.length - i);
            var fr = el('div', 'f');
            if (p.slot >= 0 || ctx.mode === 'edit') fr.appendChild(U.photoBox(ctx, p.slot, 'myo-fb-ph'));
            if (p.text) fr.appendChild(el('p', '', T(p.text)));
            fr.appendChild(el('small', '', (i + 1) + ' / ' + pages.length));
            lf.appendChild(fr);
            lf.appendChild(el('div', 'bk', '\u2665'));
            book.appendChild(lf);
            return lf;
        });
        book.appendChild(el('div', 'myo-fb-end', 'The end \u2661'));
        w.appendChild(book);
        w.appendChild(hint(ctx, 'tap to turn the page', pages.length + ' pages'));
        var at = 0;
        if (ctx.mode === 'play') on(book, 'click', function () {
            if (at < leaves.length) { leaves[at].classList.add('turn'); leaves[at].style.zIndex = String(at + 1); at++; }
            else { leaves.forEach(function (lf, i) { lf.classList.remove('turn'); lf.style.zIndex = String(leaves.length - i); }); at = 0; }
        });
        return w;
    });

    /* ================================================================== */
    /* DESI SPECIALS (from the Mini Gifts)                                 */
    /* ================================================================== */

    M.add('seeti', {
        fonts: ['hand'], cat: 'desi', label: 'Cooker ki seeti', icon: '\u2668', bi: 'fire', desc: 'Every seeti blows out one of your lines', game: true,
        make: function () { return { items: ['You make an ordinary Tuesday feel like a Sunday.', 'Your laugh is my favourite sound.', 'Pressure jitna bhi ho, tum saath ho toh sab pak jaata hai.'], text: 'Dhakkan khul gaya! Andar sirf tumhare liye pyaar pak raha tha.' }; },
        fields: [['items', 'A line with each seeti', 'list', { max: 5, item: 'text', blank: '', add: '+ Add a seeti' }], ['text', 'When the lid pops', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-ds myo-seeti');
        var ls = lines(b.items), at = 0, fin = done(ctx, b);
        var ck = el('button', 'myo-ds-art'); ck.type = 'button';
        ck.appendChild(art('cooker'));
        var steam = el('div', 'myo-seeti-st');
        ck.appendChild(steam);
        var cnt = el('div', 'myo-ds-n');
        ls.forEach(function () { cnt.appendChild(el('i')); });
        var out = el('div', 'myo-ds-o');
        w.appendChild(ck); w.appendChild(cnt); w.appendChild(out);
        w.appendChild(hint(ctx, 'tap the cooker for the next seeti', ls.length + ' seetis, then the lid pops'));
        if (ctx.mode !== 'play') return w;
        on(ck, 'click', function () {
            if (at > ls.length) return;
            shake(ck); U.vibrate([20, 30, 40]);
            steam.classList.remove('go'); void steam.offsetWidth; steam.classList.add('go');
            if (at < ls.length) { reveal(out, ls[at], T); at++; Array.prototype.forEach.call(cnt.children, function (x, k) { x.classList.toggle('on', k < at); }); }
            else { at++; ck.querySelector('img').src = BASE + 'gifts/mini/thumb/cooker-open.webp'; w.classList.add('is-open'); reveal(out, b.text, T); U.burst(ck, 'hearts'); fin(); }
        });
        return w;
    });

    M.add('golgappa', {
        fonts: ['hand'], cat: 'desi', label: 'Golgappa plate', icon: '\ud83e\uded3', bi: 'circle-half', desc: 'Puris with sweet lines, and one teekha roast', game: true,
        make: function () { return { items: ['You are a golgappa: small packet, full dhamaka.', 'Your smile hits harder than the khatta paani.', 'Life with you is unlimited plates.', 'With you, even the sookhi puri tastes special.'], teekha: 'You still owe me \u20b9200. Pyaar apni jagah, hisaab apni jagah.' }; },
        fields: [['items', 'Sweet puris', 'list', { max: 6, item: 'text', blank: '', add: '+ Add a puri' }], ['teekha', 'The teekha one (a gentle roast)', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-ds myo-gg');
        var ls = lines(b.items);
        var all = ls.slice();
        if (b.teekha) all.splice(Math.min(2, all.length), 0, { teekha: b.teekha });
        var plate = el('div', 'myo-gg-p'), out = el('div', 'myo-ds-o'), left = all.length, fin = done(ctx, b);
        all.forEach(function (x, i) {
            var pu = el('button', 'myo-gg-u'); pu.type = 'button';
            var a = i / all.length * Math.PI * 2 - Math.PI / 2;
            pu.style.left = (50 + Math.cos(a) * 31) + '%'; pu.style.top = (50 + Math.sin(a) * 31) + '%';
            pu.appendChild(art('golgappa'));
            if (ctx.mode === 'play') on(pu, 'click', function () {
                if (pu.classList.contains('gone')) return;
                pu.classList.add('gone'); U.vibrate(12);
                var hot = typeof x === 'object';
                w.classList.toggle('is-hot', hot);
                reveal(out, hot ? '\ud83c\udf36 Teekha! ' + T(x.teekha) : x, hot ? function (s) { return s; } : T);
                if (hot) shake(w);
                if (--left <= 0) { U.burst(out, 'hearts'); fin(); }
            });
            plate.appendChild(pu);
        });
        w.appendChild(plate); w.appendChild(out);
        w.appendChild(hint(ctx, 'eat them one by one', all.length + ' puris, one is teekha'));
        return w;
    });

    M.add('carromboard', {
        fonts: ['hand'], cat: 'desi', label: 'Carrom board', icon: '\u26c0', bi: 'record-circle', desc: 'Sink the coins, each one a line', game: true,
        make: function () { return { items: ['Pocket! You always know what to say.', 'Nobody makes me laugh like you do.', 'Life is more fun with you around.'], text: 'Queen cover! You win. You always do, with me.' }; },
        fields: [['items', 'A line with each coin', 'list', { max: 4, item: 'text', blank: '', add: '+ Add a coin' }], ['text', 'When the queen goes in', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-ds myo-crm');
        var ls = lines(b.items), board = el('div', 'myo-crm-b'), out = el('div', 'myo-ds-o'), fin = done(ctx, b);
        var potted = 0;
        ['tl', 'tr', 'bl', 'br'].forEach(function (k) { board.appendChild(el('span', 'pk ' + k)); });
        var spots = [[30, 32], [70, 36], [38, 66], [64, 62]];
        var coins = ls.map(function (t, i) {
            var c = el('button', 'cn ' + (i % 2 ? 'b' : 'w')); c.type = 'button';
            c.style.left = spots[i][0] + '%'; c.style.top = spots[i][1] + '%';
            board.appendChild(c);
            return c;
        });
        var q = el('button', 'cn q'); q.type = 'button'; q.style.left = '50%'; q.style.top = '50%';
        board.appendChild(q);
        w.appendChild(board); w.appendChild(out);
        w.appendChild(hint(ctx, 'tap a coin to pot it', ls.length + ' coins, then the queen'));
        if (ctx.mode !== 'play') return w;
        function pot(c) {
            var x = parseFloat(c.style.left), y = parseFloat(c.style.top);
            c.style.left = x < 50 ? '7%' : '93%'; c.style.top = y < 50 ? '7%' : '93%';
            c.classList.add('in'); U.vibrate(15);
        }
        coins.forEach(function (c, i) {
            on(c, 'click', function () { if (c.classList.contains('in')) return; pot(c); potted++; reveal(out, ls[i], T); if (potted >= coins.length) q.classList.add('ready'); });
        });
        on(q, 'click', function () { if (potted < coins.length || q.classList.contains('in')) { shake(q); return; } pot(q); reveal(out, b.text, T); U.burst(board, 'confetti'); fin(); });
        return w;
    });

    M.add('lottery', {
        fonts: ['display','hand'], cat: 'desi', label: 'Lucky ticket', icon: '\ud83c\udfb0', bi: 'ticket-perforated', desc: 'Scratch squares that each hide a prize', game: true,
        make: function () { return { items: ['A lifetime supply of my bad jokes', 'Unlimited midnight talks', 'A front-row seat to my happy moments'], text: 'Jackpot: me. No tax, no terms and conditions.' }; },
        fields: [['items', 'Prizes under the boxes', 'list', { max: 4, item: 'text', blank: '', add: '+ Add a prize' }], ['text', 'The jackpot', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-ds myo-lt');
        var ls = lines(b.items), fin = done(ctx, b), opened = 0;
        var tk = el('div', 'myo-lt-t');
        tk.appendChild(el('div', 'hd', 'Kismat Ka Ticket \u00b7 Draw no. 143'));
        var boxes = el('div', 'bx');
        var jp = el('button', 'jp'); jp.type = 'button';
        jp.appendChild(el('span', 'u', T(b.text)));
        jp.appendChild(el('span', 'foil', 'Scratch the jackpot'));
        ls.forEach(function (t) {
            var bx = el('button', 'b'); bx.type = 'button';
            bx.appendChild(el('span', 'u', T(t)));
            bx.appendChild(el('span', 'foil', 'scratch'));
            if (ctx.mode === 'play') on(bx, 'click', function () {
                if (bx.classList.contains('on')) return;
                bx.classList.add('on'); U.vibrate(12);
                if (++opened >= ls.length) jp.classList.add('ready');
            });
            boxes.appendChild(bx);
        });
        tk.appendChild(boxes); tk.appendChild(jp);
        w.appendChild(tk);
        w.appendChild(hint(ctx, 'tap each box to scratch it', ls.length + ' boxes, then the jackpot'));
        if (ctx.mode === 'play') on(jp, 'click', function () { if (opened < ls.length) { shake(jp); return; } if (!jp.classList.contains('on')) { jp.classList.add('on'); U.burst(jp, 'confetti'); fin(); } });
        return w;
    });

    M.add('powercut', {
        fonts: ['hand'], cat: 'desi', label: 'Light gayi!', icon: '\ud83d\udd26', bi: 'flashlight', desc: 'A dark box; a torch finds your notes', game: true,
        make: function () { return { items: ['Even in the dark, you are the first thing I look for.', 'You make boring nights an adventure.', 'Psst. The switch is near you. It always is.'], text: 'Light aa gayi! Tumhare hote hue kabhi andhera laga hi nahi.' }; },
        fields: [['items', 'Notes hidden in the dark', 'list', { max: 4, item: 'text', blank: '', add: '+ Add a note' }], ['text', 'When the light comes back', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-ds myo-pc2');
        var ls = lines(b.items), room = el('div', 'myo-pc2-r'), dark = el('div', 'dark'), out = el('div', 'myo-ds-o');
        var spots = [[22, 30], [72, 26], [48, 70], [80, 72]], found = 0, fin = done(ctx, b);
        var notes = ls.map(function (t, i) {
            var n = el('span', 'nt', '\u2709'); n.style.left = spots[i][0] + '%'; n.style.top = spots[i][1] + '%';
            room.appendChild(n); return n;
        });
        room.appendChild(dark);
        w.appendChild(room); w.appendChild(out);
        w.appendChild(hint(ctx, 'move your finger to shine the torch', ls.length + ' notes hidden in the dark'));
        if (ctx.mode !== 'play') { dark.style.setProperty('--x', '30%'); dark.style.setProperty('--y', '35%'); return w; }
        function aim(e) {
            var r = room.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top - 24;
            dark.style.setProperty('--x', x + 'px'); dark.style.setProperty('--y', y + 'px');
            notes.forEach(function (n, i) {
                if (n.classList.contains('on')) return;
                var nr = n.getBoundingClientRect();
                if (Math.hypot(nr.left - r.left + nr.width / 2 - x, nr.top - r.top + nr.height / 2 - y) < 40) {
                    n.classList.add('on'); U.vibrate(15); reveal(out, ls[i], T);
                    if (++found >= notes.length) setTimeout(function () { w.classList.add('lit'); reveal(out, b.text, T); U.burst(room, 'confetti'); fin(); }, 1400);
                }
            });
        }
        on(room, 'pointerdown', function (e) { try { room.setPointerCapture(e.pointerId); } catch (x) {} aim(e); });
        on(room, 'pointermove', function (e) { if (e.buttons || e.pointerType === 'mouse') aim(e); });
        return w;
    });

    M.add('patangbaazi', {
        fonts: ['hand'], cat: 'desi', label: 'Kite fight', icon: '\ud83e\ude81', bi: 'wind', desc: 'Cut down kites named after bad days', game: true,
        make: function () { return { items: [{ name: 'Monday Blues', text: 'Gaya! No Monday beats your smile.' }, { name: 'Overthinking', text: 'Gone. You are doing better than you think.' }, { name: 'Bad Mood', text: 'Cut! I will always hold the other end.' }], text: 'Your kite flies highest. Always has.' }; },
        fields: [['items', 'Kites to beat', 'list', { max: 4, item: [['name', 'Kite name', 'text', { tok: 1 }], ['text', 'Line when it is cut', 'text', { tok: 1 }]], blank: { name: '', text: '' }, add: '+ Add a kite' }], ['text', 'When all are cut', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-ds myo-kt');
        var ks = (b.items || []).filter(function (k) { return k && k.name; });
        var sky = el('div', 'myo-kt-s'), out = el('div', 'myo-ds-o'), cut = 0, fin = done(ctx, b);
        var mine = el('div', 'mine'); mine.appendChild(art('kite')); sky.appendChild(mine);
        var spots = [[20, 18], [74, 12], [26, 58], [78, 52]], cols = [['#16A34A', '#FACC15'], ['#2563EB', '#F97316'], ['#111827', '#E11D48'], ['#7C3AED', '#22D3EE']];
        ks.forEach(function (k, i) {
            var r = el('button', 'rv'); r.type = 'button';
            r.style.left = spots[i][0] + '%'; r.style.top = spots[i][1] + '%';
            r.style.setProperty('--k1', cols[i][0]); r.style.setProperty('--k2', cols[i][1]);
            r.appendChild(el('span', 'kd'));
            r.appendChild(el('b', '', T(k.name)));
            if (ctx.mode === 'play') on(r, 'click', function () {
                if (r.classList.contains('cut')) return;
                r.classList.add('cut'); U.vibrate([20, 30]);
                reveal(out, 'Pech jeeta! ' + T(k.text), function (s) { return s; });
                if (++cut >= ks.length) setTimeout(function () { w.classList.add('won'); reveal(out, b.text, T); U.burst(mine, 'confetti'); fin(); }, 1100);
            });
            sky.appendChild(r);
        });
        w.appendChild(sky); w.appendChild(out);
        w.appendChild(hint(ctx, 'tap a kite to cut it', ks.length + ' kites to cut'));
        return w;
    });

    M.add('chaibanao', {
        fonts: ['hand'], cat: 'desi', label: 'Chai banao', icon: '\u2615', bi: 'cup-hot', desc: 'Patti, adrak, elaichi, cheeni: a line with each', game: true,
        make: function () { return { items: ['Strong, like the way you handle everything.', 'A little spicy, like your sarcasm.', 'The small thing that makes everything better: you.', 'Extra sweet, because you deserve extra.'], text: 'Ek cutting chai, sirf tumhare liye. Next charcha on me.' }; },
        fields: [['items', 'Lines (patti, adrak, elaichi, cheeni)', 'list', { max: 4, item: 'text', blank: '', add: '+ Add a line' }], ['text', 'In the kulhad', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-ds myo-ch');
        var ls = lines(b.items), names = ['Chai patti', 'Adrak', 'Elaichi', 'Cheeni'], cols = ['#5A341B', '#C98F43', '#6E9E3E', '#F1EAE0'];
        var cup = el('div', 'myo-ds-art'); cup.appendChild(art('kulhad'));
        var jars = el('div', 'myo-ch-j'), out = el('div', 'myo-ds-o'), added = 0, fin = done(ctx, b);
        ls.forEach(function (t, i) {
            var j = el('button', 'jar'); j.type = 'button';
            j.style.setProperty('--c', cols[i % 4]);
            j.appendChild(el('span', 'dot'));
            j.appendChild(el('span', 'nm', names[i % 4]));
            if (ctx.mode === 'play') on(j, 'click', function () {
                if (j.classList.contains('used')) return;
                j.classList.add('used'); shake(cup); U.vibrate(12);
                reveal(out, names[i % 4] + ' daali: ' + T(t), function (s) { return s; });
                if (++added >= ls.length) setTimeout(function () { w.classList.add('ready'); reveal(out, b.text, T); U.burst(cup, 'hearts'); fin(); }, 1200);
            });
            jars.appendChild(j);
        });
        w.appendChild(cup); w.appendChild(jars); w.appendChild(out);
        w.appendChild(hint(ctx, 'add everything to the chai', ls.length + ' things to add'));
        return w;
    });

    M.add('barfgola', {
        fonts: ['hand'], cat: 'desi', label: 'Ice chuski', icon: '\ud83c\udf67', bi: 'droplet-half', desc: 'Three flavours, a sweet line with each', game: true,
        make: function () { return { items: ['Kala khatta: tangy, like our fights. I would not change a thing.', 'Rose: sweet and a little cheesy, like me about you.', 'Mango: pure sunshine, like you on my worst days.'], text: 'Gola ready! Next one on me, extra syrup.' }; },
        fields: [['items', 'Lines (kala khatta, rose, mango)', 'list', { max: 3, item: 'text', blank: '', add: '+ Add a syrup' }], ['text', 'When the gola is ready', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-ds myo-gl');
        var ls = lines(b.items), cols = ['#6B2380', '#EC4899', '#F59E0B'], names = ['Kala khatta', 'Rose', 'Mango'];
        var ice = el('div', 'myo-gl-i');
        cols.forEach(function (c, i) { var band = el('i'); band.style.background = c; band.style.left = (i * 33) + '%'; ice.appendChild(band); });
        var stick = el('div', 'myo-gl-s');
        var bots = el('div', 'myo-gl-b'), out = el('div', 'myo-ds-o'), poured = 0, fin = done(ctx, b);
        ls.forEach(function (t, i) {
            var bt = el('button', 'bt'); bt.type = 'button';
            bt.style.setProperty('--c', cols[i % 3]);
            bt.appendChild(el('span', 'g'));
            bt.appendChild(el('span', 'nm', names[i % 3]));
            if (ctx.mode === 'play') on(bt, 'click', function () {
                if (bt.classList.contains('used')) return;
                bt.classList.add('used'); ice.children[i % 3].classList.add('on'); U.vibrate(12);
                reveal(out, T(t), function (s) { return s; });
                if (++poured >= ls.length) setTimeout(function () { reveal(out, b.text, T); U.burst(ice, 'confetti'); fin(); }, 1100);
            }); else if (i === 0) ice.children[0].classList.add('on');
            bots.appendChild(bt);
        });
        w.appendChild(ice); w.appendChild(stick); w.appendChild(bots); w.appendChild(out);
        w.appendChild(hint(ctx, 'tap a syrup to pour it', ls.length + ' syrups to pour'));
        return w;
    });
})(window);
