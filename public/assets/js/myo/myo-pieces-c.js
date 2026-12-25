/*
 * Make Your Own — pieces, part C (2026-12-15): more games and occasion
 * pieces. Same contract as parts A and B: M.add(type, meta, render), a
 * game:true piece calls ctx.done(id) once finished. Words only, so every
 * piece works without a photo. No emoji inside the pieces: text glyphs and
 * CSS shapes, coloured from the theme.
 */
(function (root) {
    'use strict';

    var M = root.MYO;
    if (!M || !M.add) return;
    var U = M.util, el = U.el, on = U.on, clamp = U.clamp;

    function done(ctx, b) { return U.doneOnce(ctx, b); }
    function hint(ctx, playText, editText) { return el('div', 'myo-hint', ctx.mode === 'play' ? playText : (editText || playText)); }
    function lines(arr) { return (arr || []).filter(function (x) { return x && String(x).trim(); }); }
    function shake(n) { n.classList.remove('is-shake'); void n.offsetWidth; n.classList.add('is-shake'); }
    function btn(cls, text) { var x = el('button', cls, text); x.type = 'button'; return x; }
    function out() { return el('div', 'myo-c-o'); }
    function reveal(box, text, T, head) {
        box.textContent = '';
        if (head) box.appendChild(el('b', '', head));
        if (text) box.appendChild(el('p', '', T(text)));
        box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
    }
    function note(w, ctx, text) { var n = U.hiddenNote(ctx, text); if (n) w.appendChild(n); }
    function playing(ctx) { return ctx.mode === 'play'; }
    function rnd(n) { return Math.floor(Math.random() * n); }
    var POP = ['#FF4F9A', '#FFC400', '#22C1C3', '#7C4DFF', '#4CAF50', '#FF6D3A'];

    M.addCat('arcade', 'More games', 'games');

    /* ---------------- spin the wheel ---------------- */
    M.add('spinwheel', {
        fonts: ['display'], cat: 'arcade', label: 'Spin the wheel', icon: '🎡', bi: 'bullseye', desc: 'They spin; it lands on one of your options', game: true,
        make: function () { return { label: 'Spin for tonight\'s plan', items: ['Movie night', 'Long drive', 'Ice cream', 'Your pick', 'Dinner date', 'A big hug'], text: 'Decided. No take-backs.' }; },
        fields: [['label', 'Line on top', 'text', { tok: 1 }], ['items', 'On the wheel (short)', 'list', { max: 8, item: 'text', blank: '', add: '+ Add an option' }], ['text', 'After it stops', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var items = lines(b.items).slice(0, 8);
        if (items.length < 2) items = ['Yes', 'Definitely yes'];
        var n = items.length, seg = 360 / n, pal = n % 4 === 1 ? 3 : 4;
        var cols = ['var(--m-accent)', 'var(--m-accent2)', 'color-mix(in srgb,var(--m-accent) 62%,#fff)', 'color-mix(in srgb,var(--m-accent2) 62%,#fff)'];
        var w = el('div', 'myo-sw');
        if (b.label) w.appendChild(el('div', 'myo-c-t', T(b.label)));
        var box = el('div', 'myo-sw-b'), wheel = el('div', 'myo-sw-w');
        wheel.style.background = 'conic-gradient(' + items.map(function (_, i) { return cols[i % pal] + ' ' + (i * seg) + 'deg ' + ((i + 1) * seg) + 'deg'; }).join(',') + ')';
        items.forEach(function (t, i) {
            var l = el('span', 'myo-sw-l', T(t));
            l.style.setProperty('--a', ((i + 0.5) * seg - 90) + 'deg');
            wheel.appendChild(l);
        });
        var go = btn('myo-sw-g', 'SPIN');
        box.appendChild(wheel); box.appendChild(el('i', 'myo-sw-p')); box.appendChild(go);
        var o = out();
        w.appendChild(box); w.appendChild(o);
        if (playing(ctx)) {
            var fin = done(ctx, b), turns = 0, busy = false;
            on(go, 'click', function () {
                if (busy) return; busy = true;
                var k = rnd(n); turns += 5;
                o.classList.remove('on'); o.textContent = '';
                wheel.style.transform = 'rotate(' + (turns * 360 - (k + 0.5) * seg) + 'deg)';
                U.vibrate(20);
                setTimeout(function () { busy = false; reveal(o, b.text, T, T(items[k])); U.burst(go, 'confetti'); fin(); }, 3900);
            });
        }
        return w;
    });

    /* ---------------- slot machine ---------------- */
    M.add('slots', {
        fonts: ['display'], cat: 'arcade', label: 'Slot machine', icon: '🎰', bi: 'grid-3x2-gap', desc: 'Pull the lever: second pull is always a jackpot', game: true,
        make: function () { return { label: 'Feeling lucky?', text: 'JACKPOT. The prize is me. Lifetime validity, no returns.' }; },
        fields: [['label', 'Line on top', 'text', { tok: 1 }], ['text', 'The jackpot (hidden)', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var G = ['♥', '★', '♛', '✿', '♪', '7'];
        var w = el('div', 'myo-sl');
        if (b.label) w.appendChild(el('div', 'myo-c-t', T(b.label)));
        var m = el('div', 'myo-sl-m'), reels = [0, 1, 2].map(function (i) { var r = el('div', 'myo-sl-r', G[i]); m.appendChild(r); return r; });
        var go = btn('myo-c-btn', 'Pull'), o = out();
        w.appendChild(m); w.appendChild(go); w.appendChild(o);
        note(w, ctx, T(b.text));
        if (playing(ctx)) {
            var fin = done(ctx, b), pulls = 0, busy = false;
            on(go, 'click', function () {
                if (busy || w.classList.contains('is-won')) return; busy = true; pulls++;
                var win = pulls >= 2, fin3 = win ? [0, 0, 0] : [0, 0, 1 + rnd(5)];
                reels.forEach(function (r, i) {
                    r.classList.add('spin');
                    var t = setInterval(function () { r.textContent = G[rnd(G.length)]; }, 70);
                    setTimeout(function () {
                        clearInterval(t); r.classList.remove('spin'); r.textContent = G[fin3[i]]; U.vibrate(15);
                        if (i === 2) {
                            busy = false;
                            if (win) { w.classList.add('is-won'); go.textContent = 'Jackpot'; reveal(o, b.text, T); U.burst(m, 'hearts'); fin(); }
                            else { shake(m); go.textContent = 'So close. Pull again'; }
                        }
                    }, 700 + i * 500);
                });
            });
        }
        return w;
    });

    /* ---------------- word scramble ---------------- */
    M.add('scramble', {
        fonts: ['display'], cat: 'arcade', label: 'Word scramble', icon: '🔤', bi: 'alphabet-uppercase', desc: 'They tap the letters into the right order', game: true,
        make: function () { return { hint: 'What you are to me, in one word', word: 'HOME', win: 'Yes. That one. Always.' }; },
        fields: [['hint', 'Clue', 'text', { tok: 1 }], ['word', 'The word (up to 10 letters)', 'text'], ['win', 'When they get it', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var word = Array.from(String(b.word || 'LOVE').toUpperCase().replace(/[^A-Z0-9ऀ-ॿ]/g, '')).slice(0, 10);
        if (word.length < 2) word = ['L', 'O', 'V', 'E'];
        var order = word.map(function (_, i) { return i; });
        for (var i = 0; i < order.length; i++) { var j = (i * 7 + 3) % order.length, t = order[i]; order[i] = order[j]; order[j] = t; }
        if (order.every(function (v, k) { return word[v] === word[k]; })) order.reverse();
        var w = el('div', 'myo-scr');
        if (b.hint) w.appendChild(el('div', 'myo-c-t', T(b.hint)));
        var slots = el('div', 'myo-scr-s'), tiles = el('div', 'myo-scr-t'), o = out(), picked = [];
        word.forEach(function () { slots.appendChild(el('i')); });
        w.appendChild(slots); w.appendChild(tiles); w.appendChild(o);
        w.appendChild(hint(ctx, 'tap the letters in order', 'they tap the letters in order'));
        var fin = done(ctx, b);
        function paint() {
            Array.prototype.forEach.call(slots.children, function (s, k) { s.textContent = picked[k] != null ? word[picked[k]] : ''; s.classList.toggle('on', picked[k] != null); });
            Array.prototype.forEach.call(tiles.children, function (x) { x.classList.toggle('used', picked.indexOf(+x.dataset.i) >= 0); });
        }
        order.forEach(function (idx) {
            var x = btn('myo-scr-l', word[idx]); x.dataset.i = idx;
            if (playing(ctx)) on(x, 'click', function () {
                if (w.classList.contains('is-won') || picked.indexOf(idx) >= 0) return;
                picked.push(idx); U.vibrate(8); paint();
                if (picked.length < word.length) return;
                if (picked.every(function (v, k) { return word[v] === word[k]; })) { w.classList.add('is-won'); reveal(o, b.win, T); U.burst(slots, 'confetti'); fin(); }
                else { shake(slots); setTimeout(function () { picked = []; paint(); }, 500); }
            });
            tiles.appendChild(x);
        });
        if (playing(ctx)) on(slots, 'click', function () { if (!w.classList.contains('is-won') && picked.length) { picked.pop(); paint(); } });
        return w;
    });

    /* ---------------- true or false ---------------- */
    M.add('truefalse', {
        fonts: ['display'], cat: 'arcade', label: 'True or false', icon: '✅', bi: 'check2-circle', desc: 'Quick-fire statements about the two of you', game: true,
        make: function () { return { title: 'True or false?', items: [{ q: 'I fell for you first', a: 'true' }, { q: 'You are always on time', a: 'false' }, { q: 'I would pick you again', a: 'true' }], win: 'You know us too well.' }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Statements', 'list', { max: 8, item: [['q', 'Statement', 'text', { tok: 1 }], ['a', 'It is', 'seg', { o: [['true', 'True'], ['false', 'False']] }]], blank: { q: '', a: 'true' }, add: '+ Add a statement' }], ['win', 'At the end', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var qs = (b.items || []).filter(function (q) { return q && q.q; });
        var w = el('div', 'myo-tf');
        if (b.title) w.appendChild(el('div', 'myo-c-t', T(b.title)));
        var card = el('div', 'myo-tf-c'), row = el('div', 'myo-tf-r'), o = out();
        var yes = btn('myo-tf-b t', 'True'), no = btn('myo-tf-b f', 'False');
        row.appendChild(yes); row.appendChild(no);
        w.appendChild(card); w.appendChild(row); w.appendChild(o);
        var at = 0, score = 0, fin = done(ctx, b), lock = false;
        function paint() {
            if (at >= qs.length) { card.textContent = score + ' / ' + qs.length; card.classList.add('end'); row.hidden = true; reveal(o, b.win, T); U.burst(card, 'confetti'); fin(); return; }
            card.textContent = ''; card.appendChild(el('small', '', (at + 1) + ' of ' + qs.length)); card.appendChild(el('p', '', T(qs[at].q)));
        }
        function answer(v) {
            if (lock || at >= qs.length) return; lock = true;
            var ok = String(qs[at].a || 'true') === v;
            if (ok) score++; else shake(card);
            card.classList.add(ok ? 'ok' : 'no'); U.vibrate(ok ? 10 : 40);
            setTimeout(function () { card.classList.remove('ok', 'no'); at++; lock = false; paint(); }, 650);
        }
        if (!qs.length) card.textContent = 'Add a statement'; else paint();
        if (playing(ctx)) { on(yes, 'click', function () { answer('true'); }); on(no, 'click', function () { answer('false'); }); }
        return w;
    });

    /* ---------------- tic tac toe ---------------- */
    M.add('tictactoe', {
        fonts: ['hand'], cat: 'arcade', label: 'Tic-tac-toe', icon: '⭕', bi: 'grid-3x3', desc: 'A quick game against you; winning opens your note', game: true,
        make: function () { return { label: 'Beat me and I will tell you a secret', text: 'Fine, you win. The secret: I let you win at everything.' }; },
        fields: [['label', 'Line on top', 'text', { tok: 1 }], ['text', 'When they win (hidden)', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var W = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
        var w = el('div', 'myo-ttt');
        if (b.label) w.appendChild(el('div', 'myo-c-t', T(b.label)));
        var g = el('div', 'myo-ttt-g'), st = el('div', 'myo-hint', playing(ctx) ? 'you are the hearts' : 'they play hearts'), o = out(), cells = [], v = [], over = false;
        var fin = done(ctx, b);
        function line(m) { return W.filter(function (l) { return l.every(function (i) { return v[i] === m; }); })[0]; }
        function free() { var f = []; for (var i = 0; i < 9; i++) if (!v[i]) f.push(i); return f; }
        function set(i, m) { v[i] = m; cells[i].textContent = m === 'h' ? '♥' : '✕'; cells[i].classList.add(m); }
        function reset() { v = []; over = false; cells.forEach(function (c) { c.textContent = ''; c.className = 'myo-ttt-c'; }); st.textContent = 'rematch: your turn'; }
        function wouldWin(i, m) { v[i] = m; var r = !!line(m); v[i] = null; return r; }
        for (var i = 0; i < 9; i++) (function (i) {
            var c = btn('myo-ttt-c', ''); cells.push(c); g.appendChild(c);
            if (playing(ctx)) on(c, 'click', function () {
                if (over || v[i]) return;
                set(i, 'h'); U.vibrate(8);
                var l = line('h');
                if (l) { over = true; l.forEach(function (k) { cells[k].classList.add('win'); }); st.textContent = 'you win'; reveal(o, b.text, T); U.burst(g, 'hearts'); fin(); return; }
                var f = free();
                if (!f.length) { over = true; st.textContent = 'a draw'; setTimeout(reset, 1100); return; }
                var safe = f.filter(function (k) { return !wouldWin(k, 'x') && !wouldWin(k, 'h'); });
                var pick = (safe.length ? safe : f.filter(function (k) { return !wouldWin(k, 'x'); }).concat(f))[0];
                if (safe.length) pick = safe[rnd(safe.length)];
                over = true;
                setTimeout(function () {
                    set(pick, 'x'); over = false;
                    if (line('x') || !free().length) { over = true; st.textContent = line('x') ? 'oops, I won. Again?' : 'a draw'; setTimeout(reset, 1200); }
                }, 380);
            });
        })(i);
        w.appendChild(g); w.appendChild(st); w.appendChild(o);
        note(w, ctx, T(b.text));
        return w;
    });

    /* ---------------- match three ---------------- */
    M.add('lucky3', {
        fonts: ['display'], cat: 'arcade', label: 'Lucky card', icon: '🎟', bi: 'grid-3x3-gap', desc: 'Flip the tiles; three of a kind wins the prize', game: true,
        make: function () { return { label: 'Find three hearts to win', prize: 'One wish, granted', text: 'You won. Tell me the wish and it is yours.' }; },
        fields: [['label', 'Line on top', 'text', { tok: 1 }], ['prize', 'The prize', 'text', { tok: 1 }], ['text', 'After they win (hidden)', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var OTHER = ['★', '✿', '♪', '♛'];
        var w = el('div', 'myo-l3');
        if (b.label) w.appendChild(el('div', 'myo-c-t', T(b.label)));
        var g = el('div', 'myo-l3-g'), o = out(), flips = 0, hearts = 0, fin = done(ctx, b);
        for (var i = 0; i < 9; i++) (function () {
            var c = btn('myo-l3-c', '');
            c.appendChild(el('span', 'f', '?')); var back = el('span', 'k', ''); c.appendChild(back);
            if (playing(ctx)) on(c, 'click', function () {
                if (c.classList.contains('on') || hearts >= 3) return;
                flips++;
                var heart = flips !== 3 && flips !== 5 || flips > 6;
                back.textContent = heart ? '♥' : OTHER[flips % OTHER.length];
                c.classList.add('on'); if (heart) { c.classList.add('h'); hearts++; }
                U.vibrate(10);
                if (hearts >= 3) { w.classList.add('is-won'); reveal(o, b.text, T, T(b.prize)); U.burst(g, 'confetti'); fin(); }
            });
            g.appendChild(c);
        })();
        w.appendChild(g); w.appendChild(o);
        note(w, ctx, T(b.prize) + ' / ' + T(b.text));
        return w;
    });

    /* ---------------- balloons with notes ---------------- */
    M.add('balloons', {
        fonts: ['hand'], cat: 'arcade', label: 'Pop the balloons', icon: '🎈', bi: 'balloon', desc: 'Each balloon hides a note; they pop them all', game: true,
        make: function () { return { title: 'Pop one. Then all of them.', items: ['You make ordinary days feel like a party', 'Your laugh is my favourite sound', 'I am so glad you were born', 'This year is going to be yours'] }; },
        fields: [['title', 'Line on top', 'text', { tok: 1 }], ['items', 'A note in each balloon', 'list', { max: 8, item: 'text', blank: '', add: '+ Add a balloon', tok: 1 }]]
    }, function (b, ctx, T) {
        var notes = lines(b.items), w = el('div', 'myo-bl');
        if (b.title) w.appendChild(el('div', 'myo-c-t', T(b.title)));
        var sky = el('div', 'myo-bl-s'), list = el('div', 'myo-bl-n'), left = notes.length, fin = done(ctx, b);
        notes.forEach(function (t, i) {
            var x = btn('myo-bl-b', '');
            x.style.setProperty('--c', POP[i % POP.length]); x.style.setProperty('--d', (2.6 + (i % 3) * 0.5) + 's');
            if (playing(ctx)) on(x, 'click', function () {
                if (x.classList.contains('pop')) return;
                x.classList.add('pop'); U.vibrate(12); U.burst(x, 'confetti');
                var n = el('p', '', T(t)); n.style.setProperty('--c', POP[i % POP.length]); list.appendChild(n);
                if (--left <= 0) fin();
            });
            sky.appendChild(x);
        });
        w.appendChild(sky); w.appendChild(list);
        w.appendChild(hint(ctx, 'pop them', notes.length + ' balloons to pop'));
        return w;
    });

    /* ---------------- a gift inside a gift ---------------- */
    M.add('nested', {
        fonts: ['hand'], cat: 'arcade', label: 'Box in a box', icon: '🎁', bi: 'box-seam', desc: 'A box inside a box inside a box, then your note', game: true,
        make: function () { return { items: ['Open me', 'Not yet. Keep going', 'Almost there', 'Okay, last one'], text: 'It was never about the box. It was about making you smile this long.' }; },
        fields: [['items', 'Written on each box', 'list', { max: 5, item: 'text', blank: '', add: '+ Add a box' }], ['text', 'Inside the last one (hidden)', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var tags = lines(b.items); if (!tags.length) tags = ['Open me'];
        var w = el('div', 'myo-nb'), box = btn('myo-nb-b', ''), lab = el('span', '', T(tags[0])), o = out(), at = 0, fin = done(ctx, b);
        box.appendChild(el('i', 'lid')); box.appendChild(lab);
        w.appendChild(box); w.appendChild(o);
        w.appendChild(hint(ctx, 'tap the box', tags.length + ' boxes, then your note'));
        note(w, ctx, T(b.text));
        if (playing(ctx)) on(box, 'click', function () {
            if (at >= tags.length) return;
            at++; shake(box); U.vibrate(15);
            if (at >= tags.length) { box.classList.add('open'); reveal(o, b.text, T); U.burst(box, 'hearts'); fin(); return; }
            box.style.setProperty('--s', 1 - at * (0.5 / tags.length));
            box.style.setProperty('--h', (at * 47) + 'deg');
            lab.textContent = T(tags[at]);
        });
        return w;
    });

    /* ---------------- dice ---------------- */
    M.add('dice', {
        fonts: ['hand'], cat: 'arcade', label: 'Roll the dice', icon: '🎲', bi: 'dice-5', desc: 'Each number is a dare, a promise or a plan',
        make: function () { return { label: 'Roll to see what I owe you', items: ['A long hug', 'Your favourite food, on me', 'One full day, your rules', 'A handwritten letter', 'A movie of your choice', 'Roll again, greedy'] }; },
        fields: [['label', 'Line on top', 'text', { tok: 1 }], ['items', 'What each number means (1 to 6)', 'list', { max: 6, item: 'text', blank: '', add: '+ Add a number', tok: 1 }]]
    }, function (b, ctx, T) {
        var items = lines(b.items), n = clamp(items.length, 1, 6), w = el('div', 'myo-dc');
        if (b.label) w.appendChild(el('div', 'myo-c-t', T(b.label)));
        var die = btn('myo-dc-d', ''), o = out(), bag = [];
        for (var i = 0; i < 9; i++) die.appendChild(el('i'));
        die.dataset.n = 5;
        w.appendChild(die); w.appendChild(o);
        w.appendChild(hint(ctx, 'tap to roll', 'they tap to roll'));
        if (playing(ctx) && items.length) on(die, 'click', function () {
            if (die.classList.contains('roll')) return;
            if (!bag.length) for (var k = 1; k <= n; k++) bag.push(k);
            var v = bag.splice(rnd(bag.length), 1)[0];
            die.classList.add('roll'); U.vibrate([10, 40, 10]);
            var t = setInterval(function () { die.dataset.n = 1 + rnd(6); }, 90);
            setTimeout(function () { clearInterval(t); die.classList.remove('roll'); die.dataset.n = v; reveal(o, items[v - 1], T, String(v)); }, 800);
        });
        return w;
    });

    /* ---------------- how much? slider ---------------- */
    M.add('slider', {
        fonts: ['hand'], cat: 'arcade', label: 'How much? slider', icon: '🎚', bi: 'sliders', desc: 'A slider that refuses to stop below 100', game: true,
        make: function () { return { q: 'How much do you love me?', low: 'A little', high: 'Too much', text: 'Correct answer. The slider only knows the truth.' }; },
        fields: [['q', 'The question', 'text', { tok: 1 }], ['low', 'Left end', 'text'], ['high', 'Right end', 'text'], ['text', 'At 100 (hidden)', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-sd');
        w.appendChild(el('div', 'myo-c-t', T(b.q)));
        var heart = el('div', 'myo-sd-h', '♥'), r = el('input', 'myo-sd-r'), ends = el('div', 'myo-sd-e'), pct = el('div', 'myo-sd-p', '0%'), o = out();
        r.type = 'range'; r.min = 0; r.max = 100; r.value = 0; r.disabled = !playing(ctx);
        ends.appendChild(el('span', '', T(b.low))); ends.appendChild(el('span', '', T(b.high)));
        w.appendChild(heart); w.appendChild(pct); w.appendChild(r); w.appendChild(ends); w.appendChild(o);
        note(w, ctx, T(b.text));
        var fin = done(ctx, b), won = false, t = null;
        function paint() { var v = +r.value; pct.textContent = v + '%'; heart.style.setProperty('--s', 0.6 + v / 100 * 0.9); r.style.setProperty('--v', v + '%'); }
        function win() { if (won) return; won = true; r.disabled = true; w.classList.add('is-won'); reveal(o, b.text, T); U.burst(heart, 'hearts'); fin(); }
        paint();
        if (playing(ctx)) {
            on(r, 'input', function () { clearInterval(t); paint(); if (+r.value >= 100) win(); });
            on(r, 'change', function () {
                if (won) return;
                clearInterval(t);
                t = setInterval(function () { r.value = Math.min(100, +r.value + 2); paint(); if (+r.value >= 100) { clearInterval(t); win(); } }, 24);
            });
        }
        return w;
    });

    /* ---------------- join the stars ---------------- */
    M.add('constellation', {
        fonts: ['hand'], cat: 'arcade', label: 'Join the stars', icon: '✨', bi: 'stars', desc: 'They tap the stars in order and a heart appears in the sky', game: true,
        make: function () { return { label: 'Join the stars, one to eight', text: 'Look up tonight. That one is ours now.' }; },
        fields: [['label', 'Line on top', 'text', { tok: 1 }], ['text', 'When the shape is done (hidden)', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var P = [[100, 158], [42, 102], [30, 56], [64, 28], [100, 56], [136, 28], [170, 56], [158, 102]];
        var w = el('div', 'myo-cs');
        if (b.label) w.appendChild(el('div', 'myo-c-t', T(b.label)));
        var NS = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 200 184'); svg.setAttribute('class', 'myo-cs-s');
        var path = document.createElementNS(NS, 'polyline'); path.setAttribute('class', 'ln'); svg.appendChild(path);
        var at = 0, fin = done(ctx, b), o = out(), dots = [];
        function draw() { path.setAttribute('points', P.slice(0, at).concat(at >= P.length ? [P[0]] : []).map(function (p) { return p.join(','); }).join(' ')); }
        P.forEach(function (p, i) {
            var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'st'); g.setAttribute('transform', 'translate(' + p[0] + ' ' + p[1] + ')');
            var hit = document.createElementNS(NS, 'circle'); hit.setAttribute('r', 16); hit.setAttribute('class', 'hit');
            var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 4.5);
            var tx = document.createElementNS(NS, 'text'); tx.setAttribute('y', -9); tx.setAttribute('text-anchor', 'middle'); tx.textContent = i + 1;
            g.appendChild(hit); g.appendChild(c); g.appendChild(tx); svg.appendChild(g); dots.push(g);
            if (playing(ctx)) on(g, 'click', function () {
                if (at >= P.length) return;
                if (i !== at) { shake(dots[at]); return; }
                g.setAttribute('class', 'st on'); at++; U.vibrate(8); draw();
                if (at >= P.length) { svg.setAttribute('class', 'myo-cs-s done'); reveal(o, b.text, T); U.burst(svg, 'hearts'); fin(); }
            });
        });
        if (!playing(ctx)) { at = P.length; draw(); at = 0; }
        w.appendChild(svg); w.appendChild(o);
        note(w, ctx, T(b.text));
        return w;
    });

    /* ---------------- catch the hearts ---------------- */
    M.add('catch', {
        fonts: ['hand'], cat: 'arcade', label: 'Catch the hearts', icon: '💞', bi: 'heart-arrow', desc: 'Hearts fall; they tap to catch enough of them', game: true,
        make: function () { return { label: 'Catch 10 of my hearts', goal: 10, text: 'You caught every one. You always do.' }; },
        fields: [['label', 'Line on top', 'text', { tok: 1 }], ['goal', 'Hearts to catch', 'range', { min: 5, max: 20 }], ['text', 'When they have them all (hidden)', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var goal = clamp(+b.goal || 10, 5, 20), w = el('div', 'myo-ct');
        if (b.label) w.appendChild(el('div', 'myo-c-t', T(b.label)));
        var field = el('div', 'myo-ct-f'), cnt = el('div', 'myo-ct-n', '0 / ' + goal), go = btn('myo-c-btn', 'Start'), o = out();
        field.appendChild(cnt); field.appendChild(go);
        w.appendChild(field); w.appendChild(o);
        note(w, ctx, T(b.text));
        if (!playing(ctx)) return w;
        var fin = done(ctx, b), got = 0, timer = null;
        function drop() {
            if (!w.isConnected || got >= goal) { clearInterval(timer); return; }
            if (!field.offsetParent) return;
            var h = btn('myo-ct-h', '♥');
            h.style.left = (6 + rnd(80)) + '%'; h.style.setProperty('--d', (2.2 + Math.random() * 1.4) + 's'); h.style.setProperty('--c', POP[rnd(POP.length)]);
            on(h, 'pointerdown', function (e) {
                e.preventDefault();
                if (h.classList.contains('got') || got >= goal) return;
                h.classList.add('got'); got++; cnt.textContent = got + ' / ' + goal; U.vibrate(8);
                if (got >= goal) { clearInterval(timer); field.classList.add('is-done'); reveal(o, b.text, T); U.burst(field, 'hearts'); fin(); }
            });
            on(h, 'animationend', function () { if (h.parentNode) h.parentNode.removeChild(h); });
            field.appendChild(h);
        }
        on(go, 'click', function () { go.hidden = true; drop(); timer = setInterval(drop, 520); });
        return w;
    });

    /* ---------------- sky lanterns ---------------- */
    M.add('lanterns', {
        fonts: ['hand'], cat: 'festive', label: 'Sky lanterns', icon: '🏮', bi: 'brightness-high', desc: 'They release lanterns; each carries one wish', game: true,
        make: function () { return { items: ['A year full of good news', 'More of your loud laugh', 'Every door opens for you'], text: 'All of them are for you.' }; },
        fields: [['items', 'A wish on each lantern', 'list', { max: 6, item: 'text', blank: '', add: '+ Add a lantern', tok: 1 }], ['text', 'After the last one', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var wishes = lines(b.items), w = el('div', 'myo-ln'), sky = el('div', 'myo-ln-s'), said = el('div', 'myo-ln-w'), row = el('div', 'myo-ln-r'), o = out();
        var left = wishes.length, fin = done(ctx, b);
        wishes.forEach(function (t, i) {
            var l = btn('myo-ln-l', ''); l.style.setProperty('--x', ((i % 2 ? 1 : -1) * (8 + i * 5)) + 'px');
            if (playing(ctx)) on(l, 'click', function () {
                if (l.classList.contains('up')) return;
                l.classList.add('up'); U.vibrate(10);
                said.textContent = ''; var p = el('p', '', T(t)); said.appendChild(p);
                if (--left <= 0) { setTimeout(function () { reveal(o, b.text, T); fin(); }, 1400); }
            });
            row.appendChild(l);
        });
        sky.appendChild(said); sky.appendChild(row);
        w.appendChild(sky); w.appendChild(o);
        w.appendChild(hint(ctx, 'tap a lantern to let it go', wishes.length + ' lanterns to release'));
        return w;
    });

    /* ---------------- Holi colours ---------------- */
    M.add('holi', {
        fonts: ['hand'], cat: 'festive', label: 'Throw colours', icon: '🎨', bi: 'palette', desc: 'They tap to splash colour; after enough, your note', game: true,
        make: function () { return { label: 'Bura na mano. Tap to throw colour.', text: 'There. Now you are as colourful as you make my life.' }; },
        fields: [['label', 'Written on the white', 'text', { tok: 1 }], ['text', 'After 8 splashes (hidden)', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-hl'), pad = el('div', 'myo-hl-p'), lab = el('span', 'myo-hl-l', T(b.label)), o = out(), n = 0, fin = done(ctx, b);
        pad.appendChild(lab);
        w.appendChild(pad); w.appendChild(o);
        note(w, ctx, T(b.text));
        if (playing(ctx)) on(pad, 'pointerdown', function (e) {
            var r = pad.getBoundingClientRect(), s = el('i', 'myo-hl-s');
            s.style.left = (e.clientX - r.left) + 'px'; s.style.top = (e.clientY - r.top) + 'px';
            s.style.setProperty('--c', POP[n % POP.length]); s.style.setProperty('--z', 60 + rnd(70) + 'px'); s.style.setProperty('--r', rnd(360) + 'deg');
            pad.appendChild(s); n++; U.vibrate(8);
            if (n === 8) { lab.classList.add('off'); reveal(o, b.text, T); U.burst(pad, 'confetti'); fin(); }
        });
        return w;
    });

    /* ---------------- cut the cake ---------------- */
    M.add('cakecut', {
        fonts: ['hand'], cat: 'festive', label: 'Cut the cake', icon: '🍰', bi: 'pie-chart', desc: 'Every slice they take has a wish under it', game: true,
        make: function () { return { items: ['A slice of luck', 'A slice of rest', 'A slice of adventure', 'The biggest slice of love'], text: 'Happy birthday. Save me a piece.' }; },
        fields: [['items', 'A wish under each slice', 'list', { max: 6, item: 'text', blank: '', add: '+ Add a slice', tok: 1 }], ['text', 'After the last slice', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var wishes = lines(b.items), n = clamp(wishes.length, 3, 6), seg = Math.PI * 2 / n;
        var w = el('div', 'myo-ck'), plate = el('div', 'myo-ck-p'), o = out(), said = el('div', 'myo-ck-w'), left = Math.min(n, wishes.length), fin = done(ctx, b);
        function pt(a, r) { return (50 + Math.sin(a) * r).toFixed(1) + '% ' + (50 - Math.cos(a) * r).toFixed(1) + '%'; }
        for (var i = 0; i < n; i++) (function (i) {
            var a0 = i * seg, a1 = a0 + seg, mid = a0 + seg / 2, R = 50 / Math.cos(seg / 4) + 1;
            var s = btn('myo-ck-s', '');
            s.style.clipPath = 'polygon(50% 50%,' + pt(a0, R) + ',' + pt(a0 + seg / 4, R) + ',' + pt(mid, R) + ',' + pt(a1 - seg / 4, R) + ',' + pt(a1, R) + ')';
            s.style.setProperty('--dx', (Math.sin(mid) * 22).toFixed(1) + 'px'); s.style.setProperty('--dy', (-Math.cos(mid) * 22).toFixed(1) + 'px');
            var ch = el('i'); ch.style.left = (50 + Math.sin(mid) * 30).toFixed(1) + '%'; ch.style.top = (50 - Math.cos(mid) * 30).toFixed(1) + '%'; s.appendChild(ch);
            if (playing(ctx)) on(s, 'click', function () {
                if (s.classList.contains('out')) return;
                s.classList.add('out'); U.vibrate(10);
                if (wishes[i]) { said.textContent = ''; said.appendChild(el('p', '', T(wishes[i]))); if (--left <= 0) { setTimeout(function () { reveal(o, b.text, T); U.burst(plate, 'confetti'); fin(); }, 900); } }
            });
            plate.appendChild(s);
        })(i);
        w.appendChild(plate); w.appendChild(said); w.appendChild(o);
        w.appendChild(hint(ctx, 'tap a slice', n + ' slices to take'));
        return w;
    });

    /* ---------------- bingo ---------------- */
    M.add('bingo', {
        fonts: ['display'], cat: 'arcade', label: 'Bingo card', icon: '🔢', bi: 'grid-3x3-gap-fill', desc: 'Nine things about them; a full line is a bingo', game: true,
        make: function () { return { title: 'You bingo', items: ['Late again', 'Steals my food', 'Sings off-key', 'Says five minutes', 'Free square', 'Falls asleep mid-movie', 'Laughs at own joke', 'Loses the charger', 'Still my favourite'], win: 'Bingo. You are exactly my kind of chaos.' }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Nine squares (short)', 'list', { max: 9, item: 'text', blank: '', add: '+ Add a square' }], ['win', 'On a full line', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var W = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
        var items = lines(b.items).slice(0, 9); while (items.length < 9) items.push('♥');
        var w = el('div', 'myo-bg9');
        if (b.title) w.appendChild(el('div', 'myo-c-t', T(b.title)));
        var g = el('div', 'myo-bg9-g'), o = out(), cells = [], won = false, fin = done(ctx, b);
        items.forEach(function (t, i) {
            var c = btn('myo-bg9-c', T(t)); cells.push(c); g.appendChild(c);
            if (playing(ctx)) on(c, 'click', function () {
                c.classList.toggle('on'); U.vibrate(8);
                var l = W.filter(function (x) { return x.every(function (k) { return cells[k].classList.contains('on'); }); })[0];
                if (l && !won) { won = true; l.forEach(function (k) { cells[k].classList.add('win'); }); reveal(o, b.win, T, 'BINGO'); U.burst(g, 'confetti'); fin(); }
            });
        });
        w.appendChild(g); w.appendChild(o);
        w.appendChild(hint(ctx, 'tap what is true', 'they tap what is true'));
        return w;
    });

    /* ---------------- rigged poll ---------------- */
    M.add('poll', {
        fonts: ['display'], cat: 'arcade', label: 'Rigged poll', icon: '📊', bi: 'bar-chart-line', desc: 'They vote; the results were decided long ago',
        make: function () { return { q: 'Who is the better cook?', items: ['Me, obviously', 'You (be honest)', 'Whoever orders in'], win: 0, text: 'The public has spoken. It was not even close.' }; },
        fields: [['q', 'The question', 'text', { tok: 1 }], ['items', 'Options', 'list', { max: 4, item: 'text', blank: '', add: '+ Add an option', tok: 1 }], ['win', 'Which option wins (0 is the first)', 'range', { min: 0, max: 3 }], ['text', 'Under the results', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var opts = lines(b.items).slice(0, 4), win = clamp(+b.win || 0, 0, Math.max(0, opts.length - 1));
        var w = el('div', 'myo-pl');
        w.appendChild(el('div', 'myo-c-t', T(b.q)));
        var list = el('div', 'myo-pl-l'), o = out(), voted = false;
        var rest = opts.length > 1 ? Math.floor(3 / (opts.length - 1)) : 0;
        opts.forEach(function (t, i) {
            var pct = i === win ? 100 - rest * (opts.length - 1) : rest;
            var x = btn('myo-pl-o', ''); x.appendChild(el('i')); x.appendChild(el('span', '', T(t))); var p = el('b', '', pct + '%'); x.appendChild(p);
            if (playing(ctx)) on(x, 'click', function () {
                if (voted) return; voted = true; x.classList.add('mine'); w.classList.add('is-voted'); U.vibrate(10);
                Array.prototype.forEach.call(list.children, function (c, k) { c.firstChild.style.width = (k === win ? 100 - rest * (opts.length - 1) : rest) + '%'; });
                list.children[win].classList.add('top');
                setTimeout(function () { reveal(o, b.text, T); }, 900);
            });
            list.appendChild(x);
        });
        w.appendChild(list); w.appendChild(o);
        return w;
    });

    /* ---------------- loves me, loves me not ---------------- */
    M.add('daisy', {
        fonts: ['hand'], cat: 'arcade', label: 'Loves me, loves me not', icon: '🌼', bi: 'flower1', desc: 'They pluck the petals; it always ends the right way', game: true,
        make: function () { return { a: 'Loves me', b: 'Loves me not', text: 'Loves you. The flower checked. Nine times.' }; },
        fields: [['a', 'The good line', 'text'], ['b', 'The other line', 'text'], ['text', 'After the last petal (hidden)', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var N = 9, w = el('div', 'myo-dz'), fl = el('div', 'myo-dz-f'), say = el('div', 'myo-dz-s', playing(ctx) ? 'pluck a petal' : 'they pluck the petals'), o = out(), n = 0, fin = done(ctx, b);
        for (var i = 0; i < N; i++) (function (i) {
            var p = btn('myo-dz-p', ''); p.style.setProperty('--a', (i * 360 / N) + 'deg');
            if (playing(ctx)) on(p, 'click', function () {
                if (p.classList.contains('off')) return;
                p.classList.add('off'); n++; U.vibrate(8);
                say.textContent = T(n % 2 ? b.a : b.b); say.classList.toggle('good', n % 2 === 1);
                if (n >= N) { reveal(o, b.text, T); U.burst(fl, 'hearts'); fin(); }
            });
            fl.appendChild(p);
        })(i);
        fl.appendChild(el('i', 'myo-dz-c'));
        w.appendChild(fl); w.appendChild(say); w.appendChild(o);
        note(w, ctx, T(b.text));
        return w;
    });

    /* ---------------- torch in the dark ---------------- */
    M.add('torch', {
        fonts: ['hand'], cat: 'reveal', label: 'Torch in the dark', icon: '🔦', bi: 'lightbulb', desc: 'A dark box; they move a finger like a torch to read it', game: true,
        make: function () { return { label: 'It is dark in here. Use your finger as a torch.', text: 'Even in the dark, I would find you.' }; },
        fields: [['label', 'Line on top', 'text', { tok: 1 }], ['text', 'Hidden in the dark', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-tc');
        if (b.label) w.appendChild(el('div', 'myo-c-t', T(b.label)));
        var box = el('div', 'myo-tc-b'), dark = el('i', 'myo-tc-d');
        box.appendChild(el('p', '', T(b.text))); box.appendChild(dark);
        w.appendChild(box);
        if (!playing(ctx)) { box.classList.add('lit'); w.appendChild(hint(ctx, '', 'dark until they move a finger over it')); return w; }
        var fin = done(ctx, b), dist = 0, lx = null, ly = null;
        function move(e) {
            var r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
            dark.style.setProperty('--x', x + 'px'); dark.style.setProperty('--y', y + 'px');
            if (lx != null) dist += Math.abs(x - lx) + Math.abs(y - ly);
            lx = x; ly = y;
            if (dist > 1100 && !box.classList.contains('lit')) { box.classList.add('lit'); U.vibrate(20); fin(); }
        }
        on(box, 'pointerdown', move); on(box, 'pointermove', move);
        return w;
    });

    /* ---------------- loading a surprise ---------------- */
    M.add('loading', {
        fonts: ['display'], cat: 'reveal', label: 'Loading surprise', icon: '⏳', bi: 'hourglass-split', desc: 'A fake loading bar that stalls at 99, then opens', game: true,
        make: function () { return { label: 'Your surprise is loading', steps: ['Collecting memories', 'Adding extra love', 'Removing my bad jokes', 'Stuck at 99. Classic.'], text: 'Loaded. It was a hug all along. Come collect.' }; },
        fields: [['label', 'Line on top', 'text', { tok: 1 }], ['steps', 'Lines while it loads', 'list', { max: 4, item: 'text', blank: '', add: '+ Add a line' }], ['text', 'When it finishes (hidden)', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var steps = lines(b.steps), w = el('div', 'myo-ld');
        if (b.label) w.appendChild(el('div', 'myo-c-t', T(b.label)));
        var bar = el('div', 'myo-ld-b'), fill = el('i'), pct = el('div', 'myo-ld-p', '0%'), st = el('div', 'myo-ld-s', ''), go = btn('myo-c-btn', 'Start'), o = out();
        bar.appendChild(fill);
        w.appendChild(bar); w.appendChild(pct); w.appendChild(st); w.appendChild(go); w.appendChild(o);
        note(w, ctx, T(b.text));
        if (playing(ctx)) {
            var fin = done(ctx, b);
            on(go, 'click', function () {
                go.hidden = true;
                var v = 0, t = setInterval(function () {
                    if (!w.isConnected) { clearInterval(t); return; }
                    v += v < 99 ? 1 : 0;
                    fill.style.width = v + '%'; pct.textContent = v + '%';
                    if (steps.length) st.textContent = T(steps[Math.min(steps.length - 1, Math.floor(v / 100 * steps.length))]);
                    if (v >= 99) { clearInterval(t); setTimeout(function () { fill.style.width = '100%'; pct.textContent = '100%'; st.textContent = ''; reveal(o, b.text, T); U.burst(bar, 'confetti'); fin(); }, 1900); }
                }, 45);
            });
        }
        return w;
    });

    /* ================================================================== */
    /* FUN CARDS: designed, mostly still, made of words                    */
    /* ================================================================== */
    M.addCat('funcards', 'Fun cards', 'story');
    function rows(arr, key) { return (arr || []).filter(function (x) { return x && x[key]; }); }

    M.add('receipt', {
        fonts: ['mono'], cat: 'funcards', label: 'Receipt', icon: '🧾', bi: 'receipt', desc: 'A shop bill for everything they give you',
        make: function () { return { shop: 'THE US STORE', items: [{ name: 'Late night calls', price: 'x 312' }, { name: 'Bad jokes tolerated', price: 'x 999' }, { name: 'Hugs on bad days', price: 'FREE' }, { name: 'Being my person', price: 'PRICELESS' }], total: 'MY WHOLE HEART', note: 'No returns. No exchange. Thank you, come again.' }; },
        fields: [['shop', 'Shop name', 'text', { tok: 1 }], ['items', 'Lines', 'list', { max: 8, item: [['name', 'Item', 'text', { tok: 1 }], ['price', 'Price', 'text']], blank: { name: '', price: '' }, add: '+ Add a line' }], ['total', 'Total', 'text', { tok: 1 }], ['note', 'Small print', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-rc');
        w.appendChild(el('div', 'myo-rc-h', T(b.shop)));
        w.appendChild(el('div', 'myo-rc-d', '* * * * * * * * * * * *'));
        rows(b.items, 'name').forEach(function (r) { var l = el('div', 'myo-rc-l'); l.appendChild(el('span', '', T(r.name))); l.appendChild(el('b', '', T(r.price))); w.appendChild(l); });
        var t = el('div', 'myo-rc-l tot'); t.appendChild(el('span', '', 'TOTAL')); t.appendChild(el('b', '', T(b.total))); w.appendChild(t);
        if (b.note) w.appendChild(el('div', 'myo-rc-n', T(b.note)));
        w.appendChild(el('i', 'myo-rc-b'));
        return w;
    });

    M.add('idcard', {
        fonts: ['display'], cat: 'funcards', label: 'ID card', icon: '🪪', bi: 'person-badge', desc: 'An official card: best friend, chief hugger, anything',
        make: function () { return { title: 'Official Best Friend', name: '{{NAME}}', role: 'Chief Snack Thief', no: 'BFF-0001', valid: 'Forever', slot: -1 }; },
        fields: [['title', 'Card title', 'text', { tok: 1 }], ['name', 'Name', 'text', { tok: 1 }], ['role', 'Role', 'text', { tok: 1 }], ['no', 'ID number', 'text'], ['valid', 'Valid till', 'text'], ['slot', 'Photo (optional)', 'photo']]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-id'), url = b.slot >= 0 ? ctx.photo(b.slot) : '', nm = T(b.name) || '';
        w.appendChild(el('div', 'myo-id-h', T(b.title)));
        var body = el('div', 'myo-id-b'), ph = el('div', 'myo-id-p', url ? '' : (nm.trim().charAt(0) || '♥').toUpperCase());
        if (url) ph.style.backgroundImage = 'url("' + url + '")';
        var info = el('div', 'myo-id-i');
        info.appendChild(el('b', '', nm)); info.appendChild(el('span', '', T(b.role)));
        var meta = el('div', 'myo-id-m');
        [['ID', b.no], ['VALID', b.valid]].forEach(function (m) { if (!m[1]) return; var x = el('div', ''); x.appendChild(el('small', '', m[0])); x.appendChild(el('em', '', T(m[1]))); meta.appendChild(x); });
        info.appendChild(meta);
        body.appendChild(ph); body.appendChild(info); w.appendChild(body);
        w.appendChild(el('i', 'myo-id-c'));
        return w;
    });

    M.add('certificate', {
        fonts: ['display', 'script'], cat: 'funcards', label: 'Certificate', icon: '📜', bi: 'award', desc: 'An award certificate with a seal',
        make: function () { return { title: 'Certificate of Awesomeness', to: '{{NAME}}', reason: 'for surviving another year of my nonsense with grace, patience and only minor eye-rolling', by: '{{SENDER_NAME}}', date: 'Valid forever' }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['to', 'Awarded to', 'text', { tok: 1 }], ['reason', 'For', 'area', { tok: 1, rows: 3 }], ['by', 'Signed by', 'text', { tok: 1 }], ['date', 'Date line', 'text']]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-cf'), inn = el('div', 'myo-cf-i');
        inn.appendChild(el('div', 'myo-cf-t', T(b.title)));
        inn.appendChild(el('small', '', 'proudly presented to'));
        inn.appendChild(el('div', 'myo-cf-n', T(b.to)));
        inn.appendChild(el('p', '', T(b.reason)));
        var f = el('div', 'myo-cf-f'), s = el('div', '');
        s.appendChild(el('em', '', T(b.by))); s.appendChild(el('small', '', T(b.date)));
        f.appendChild(s); f.appendChild(el('i', 'myo-cf-s', '★'));
        inn.appendChild(f); w.appendChild(inn);
        return w;
    });

    M.add('prescription', {
        fonts: ['hand'], cat: 'funcards', label: 'Prescription', icon: '💊', bi: 'capsule', desc: 'A doctor\'s note: hugs twice a day, after meals',
        make: function () { return { doctor: 'Dr. {{SENDER_NAME}}, MBBS (Hugs)', patient: '{{NAME}}', items: ['One long hug, twice a day', 'Chai with me, every evening', 'Eight hours of sleep, no excuses', 'Zero overthinking after 11 pm'], note: 'Follow strictly. Review on every date night.' }; },
        fields: [['doctor', 'Doctor', 'text', { tok: 1 }], ['patient', 'Patient', 'text', { tok: 1 }], ['items', 'Prescribed', 'list', { max: 6, item: 'text', blank: '', add: '+ Add a line', tok: 1 }], ['note', 'Advice', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-rx');
        w.appendChild(el('div', 'myo-rx-h', T(b.doctor)));
        var p = el('div', 'myo-rx-p'); p.appendChild(el('small', '', 'Patient')); p.appendChild(el('span', '', T(b.patient))); w.appendChild(p);
        w.appendChild(el('div', 'myo-rx-r', 'Rx'));
        var ul = el('ol', 'myo-rx-l'); lines(b.items).forEach(function (t) { ul.appendChild(el('li', '', T(t))); }); w.appendChild(ul);
        if (b.note) w.appendChild(el('div', 'myo-rx-n', T(b.note)));
        return w;
    });

    M.add('reportcard', {
        fonts: ['display', 'hand'], cat: 'funcards', label: 'Report card', icon: '📝', bi: 'clipboard-check', desc: 'School-style marks for how they do at life',
        make: function () { return { title: 'Annual Report Card', items: [{ sub: 'Listening', grade: 'A+' }, { sub: 'Replying on time', grade: 'C' }, { sub: 'Sharing food', grade: 'B-' }, { sub: 'Being there', grade: 'A++' }], remark: 'Talks too much in class. Promoted to next year anyway. With distinction.' }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Subjects', 'list', { max: 8, item: [['sub', 'Subject', 'text', { tok: 1 }], ['grade', 'Grade', 'text']], blank: { sub: '', grade: '' }, add: '+ Add a subject' }], ['remark', 'Teacher\'s remark', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-rp');
        w.appendChild(el('div', 'myo-rp-h', T(b.title)));
        rows(b.items, 'sub').forEach(function (r) { var l = el('div', 'myo-rp-l'); l.appendChild(el('span', '', T(r.sub))); l.appendChild(el('b', '', T(r.grade))); w.appendChild(l); });
        if (b.remark) { var r = el('div', 'myo-rp-r'); r.appendChild(el('small', '', 'Remarks')); r.appendChild(el('p', '', T(b.remark))); w.appendChild(r); }
        w.appendChild(el('i', 'myo-rp-s', 'PASSED'));
        return w;
    });

    M.add('weather', {
        fonts: ['display'], cat: 'funcards', label: 'Forecast', icon: '⛅', bi: 'cloud-sun', desc: 'A weather card: 100% chance of missing you',
        make: function () { return { place: 'Wherever you are', temp: '100%', cond: 'chance of missing you', items: [{ day: 'Mon', text: 'Cloudy without you' }, { day: 'Wed', text: 'Scattered texts' }, { day: 'Sat', text: 'Sunny: I see you' }] }; },
        fields: [['place', 'Place', 'text', { tok: 1 }], ['temp', 'Big number', 'text'], ['cond', 'Line under it', 'text', { tok: 1 }], ['items', 'The week', 'list', { max: 4, item: [['day', 'Day', 'text'], ['text', 'Forecast', 'text', { tok: 1 }]], blank: { day: '', text: '' }, add: '+ Add a day' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-wx');
        w.appendChild(el('small', '', T(b.place)));
        w.appendChild(el('i', 'myo-wx-s'));
        w.appendChild(el('div', 'myo-wx-t', T(b.temp)));
        w.appendChild(el('div', 'myo-wx-c', T(b.cond)));
        var wk = el('div', 'myo-wx-w');
        rows(b.items, 'day').forEach(function (d) { var x = el('div', ''); x.appendChild(el('b', '', T(d.day))); x.appendChild(el('span', '', T(d.text))); wk.appendChild(x); });
        if (wk.children.length) w.appendChild(wk);
        return w;
    });

    M.add('review', {
        fonts: ['display'], cat: 'funcards', label: 'Five-star review', icon: '⭐', bi: 'star-half', desc: 'A customer review of them as a person',
        make: function () { return { stars: 5, title: 'Would recommend. Would not share.', text: 'Excellent service. Arrives late but worth the wait. Comes with free opinions and unlimited hugs. Ten out of ten, keeping this one.', by: 'Verified {{SENDER_NAME}}' }; },
        fields: [['stars', 'Stars', 'range', { min: 1, max: 5 }], ['title', 'Headline', 'text', { tok: 1 }], ['text', 'Review', 'area', { tok: 1, rows: 4 }], ['by', 'Reviewer', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-rv'), n = clamp(+b.stars || 5, 1, 5), st = el('div', 'myo-rv-s');
        for (var i = 0; i < 5; i++) st.appendChild(el('i', i < n ? 'on' : '', '★'));
        w.appendChild(st); w.appendChild(el('b', '', T(b.title))); w.appendChild(el('p', '', T(b.text)));
        if (b.by) w.appendChild(el('small', '', T(b.by)));
        return w;
    });

    M.add('search', {
        fonts: ['sans'], cat: 'funcards', label: 'Search bar', icon: '🔍', bi: 'search', desc: 'A search box with suggestions that say it for you',
        make: function () { return { q: 'why is {{NAME}} so', items: ['why is {{NAME}} so cute', 'why is {{NAME}} so stubborn', 'why is {{NAME}} so easy to love', 'how to deserve {{NAME}}'] }; },
        fields: [['q', 'Typed in the box', 'text', { tok: 1 }], ['items', 'Suggestions', 'list', { max: 5, item: 'text', blank: '', add: '+ Add a suggestion', tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-sr'), bar = el('div', 'myo-sr-b');
        bar.appendChild(el('i', 'myo-sr-g')); bar.appendChild(el('span', '', T(b.q))); bar.appendChild(el('em', ''));
        w.appendChild(bar);
        var list = el('div', 'myo-sr-l');
        lines(b.items).forEach(function (t, i) { var r = el('div', ''); r.style.setProperty('--i', i); r.appendChild(el('i', 'myo-sr-g')); r.appendChild(el('span', '', T(t))); list.appendChild(r); });
        w.appendChild(list);
        return w;
    });

    M.add('recipe', {
        fonts: ['display', 'hand'], cat: 'funcards', label: 'Recipe card', icon: '🧁', bi: 'egg-fried', desc: 'The recipe for them: two cups of kindness, a pinch of drama',
        make: function () { return { title: 'Recipe for {{NAME}}', items: [{ amt: '2 cups', name: 'kindness' }, { amt: '1 tbsp', name: 'stubbornness' }, { amt: 'A pinch', name: 'of drama' }, { amt: 'Lots', name: 'of laughter' }], method: 'Mix well. Do not overthink. Serve warm, with chai. Makes one of a kind.' }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Ingredients', 'list', { max: 8, item: [['amt', 'How much', 'text'], ['name', 'Of what', 'text', { tok: 1 }]], blank: { amt: '', name: '' }, add: '+ Add an ingredient' }], ['method', 'Method', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-rcp');
        w.appendChild(el('div', 'myo-rcp-h', T(b.title)));
        w.appendChild(el('small', '', 'Ingredients'));
        rows(b.items, 'name').forEach(function (r) { var l = el('div', 'myo-rcp-l'); l.appendChild(el('b', '', T(r.amt))); l.appendChild(el('span', '', T(r.name))); w.appendChild(l); });
        if (b.method) { w.appendChild(el('small', '', 'Method')); w.appendChild(el('p', '', T(b.method))); }
        return w;
    });

    M.add('dictionary', {
        fonts: ['serif', 'display'], cat: 'funcards', label: 'Dictionary entry', icon: '📖', bi: 'book', desc: 'Their name (or your word) defined like a dictionary',
        make: function () { return { word: '{{NAME}}', say: '/my fa-vour-ite/', kind: 'noun', items: ['The person who makes everything feel lighter.', 'A reason to check my phone and smile.', 'See also: home.'] }; },
        fields: [['word', 'The word', 'text', { tok: 1 }], ['say', 'How it is said', 'text'], ['kind', 'Type (noun, verb)', 'text'], ['items', 'Meanings', 'list', { max: 4, item: 'text', blank: '', add: '+ Add a meaning', tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-dy');
        w.appendChild(el('div', 'myo-dy-w', T(b.word)));
        var m = el('div', 'myo-dy-m'); if (b.say) m.appendChild(el('span', '', T(b.say))); if (b.kind) m.appendChild(el('em', '', T(b.kind))); w.appendChild(m);
        var ol = el('ol', ''); lines(b.items).forEach(function (t) { ol.appendChild(el('li', '', T(t))); }); w.appendChild(ol);
        return w;
    });

    M.add('nutrition', {
        fonts: ['sans'], cat: 'funcards', label: 'Nutrition label', icon: '🏷', bi: 'tag', desc: 'What they are made of, as a food label',
        make: function () { return { title: '{{NAME}} Facts', items: [{ name: 'Sweetness', val: '100%' }, { name: 'Sarcasm', val: '85%' }, { name: 'Patience', val: '12%' }, { name: 'Loyalty', val: '200%' }], note: 'May cause smiling. Keep close to heart.' }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Rows', 'list', { max: 8, item: [['name', 'What', 'text', { tok: 1 }], ['val', 'How much', 'text']], blank: { name: '', val: '' }, add: '+ Add a row' }], ['note', 'Warning line', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-nf');
        w.appendChild(el('div', 'myo-nf-h', T(b.title)));
        w.appendChild(el('small', '', 'Serving size: one of a kind'));
        rows(b.items, 'name').forEach(function (r) { var l = el('div', 'myo-nf-l'); l.appendChild(el('span', '', T(r.name))); l.appendChild(el('b', '', T(r.val))); w.appendChild(l); });
        if (b.note) w.appendChild(el('p', '', T(b.note)));
        return w;
    });

    M.add('horoscope', {
        fonts: ['display', 'hand'], cat: 'funcards', label: 'Horoscope', icon: '🔮', bi: 'moon-stars', desc: 'Today\'s reading, written by you',
        make: function () { return { sign: 'Your sign today', text: 'The stars say someone thinks about you far more than they admit. Expect snacks, a long hug and one very bad joke.', lucky: 'Lucky person: me' }; },
        fields: [['sign', 'Heading', 'text', { tok: 1 }], ['text', 'The reading', 'area', { tok: 1, rows: 4 }], ['lucky', 'Lucky line', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-hs');
        w.appendChild(el('i', 'myo-hs-m', '☽'));
        w.appendChild(el('div', 'myo-hs-h', T(b.sign)));
        w.appendChild(el('p', '', T(b.text)));
        if (b.lucky) w.appendChild(el('small', '', T(b.lucky)));
        return w;
    });

    M.add('scoreboard', {
        fonts: ['display'], cat: 'funcards', label: 'Scoreboard', icon: '🏏', bi: 'trophy', desc: 'A match score: you against them, in anything',
        make: function () { return { title: 'Arguments won, all time', a: '{{SENDER_NAME}}', b: '{{NAME}}', sa: '3', sb: '412', note: 'Match abandoned. I love you anyway.' }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['a', 'Side one', 'text', { tok: 1 }], ['sa', 'Score one', 'text'], ['b', 'Side two', 'text', { tok: 1 }], ['sb', 'Score two', 'text'], ['note', 'Line below', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-sb');
        w.appendChild(el('small', '', T(b.title)));
        var r = el('div', 'myo-sb-r');
        [[b.a, b.sa], [b.b, b.sb]].forEach(function (s, i) { var x = el('div', ''); x.appendChild(el('span', '', T(s[0]))); x.appendChild(el('b', '', T(s[1]))); r.appendChild(x); if (!i) r.appendChild(el('i', '', 'vs')); });
        w.appendChild(r);
        if (b.note) w.appendChild(el('p', '', T(b.note)));
        return w;
    });

    M.add('faq', {
        fonts: ['display'], cat: 'funcards', label: 'Questions & answers', icon: '❓', bi: 'question-circle', desc: 'Questions they tap to open your answers',
        make: function () { return { title: 'Things you never asked', items: [{ q: 'When did you know?', a: 'The day you laughed at your own joke before finishing it.' }, { q: 'What do you like most?', a: 'How you make the room softer just by walking in.' }, { q: 'Any complaints?', a: 'You steal the blanket. That is all.' }] }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Questions', 'list', { max: 6, item: [['q', 'Question', 'text', { tok: 1 }], ['a', 'Answer', 'area', { tok: 1, rows: 2 }]], blank: { q: '', a: '' }, add: '+ Add a question' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-fq');
        if (b.title) w.appendChild(el('div', 'myo-c-t', T(b.title)));
        rows(b.items, 'q').forEach(function (r, i) {
            var it = el('div', 'myo-fq-i' + (!playing(ctx) && i === 0 ? ' on' : '')), h = btn('myo-fq-q', '');
            h.appendChild(el('span', '', T(r.q))); h.appendChild(el('i', '', '+'));
            it.appendChild(h); it.appendChild(el('p', '', T(r.a)));
            if (playing(ctx)) on(h, 'click', function () { it.classList.toggle('on'); U.vibrate(6); });
            w.appendChild(it);
        });
        return w;
    });

    /* ================================================================== */
    /* MORE TAP & REVEAL                                                   */
    /* ================================================================== */

    M.add('flipcards', {
        fonts: ['display', 'hand'], cat: 'reveal', label: 'Flip tiles', icon: '🃏', bi: 'grid', desc: 'Small tiles that flip to show a few words each',
        make: function () { return { title: 'Six things about you', items: [{ front: 'One', back: 'Your laugh' }, { front: 'Two', back: 'Your terrible puns' }, { front: 'Three', back: 'How you listen' }, { front: 'Four', back: 'Your 2 am texts' }, { front: 'Five', back: 'Your big heart' }, { front: 'Six', back: 'Just you' }] }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Tiles', 'list', { max: 9, item: [['front', 'Front (short)', 'text'], ['back', 'Back', 'text', { tok: 1 }]], blank: { front: '', back: '' }, add: '+ Add a tile' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-fl');
        if (b.title) w.appendChild(el('div', 'myo-c-t', T(b.title)));
        var g = el('div', 'myo-fl-g');
        rows(b.items, 'back').forEach(function (r, i) {
            var c = btn('myo-fl-c' + (!playing(ctx) && i === 0 ? ' on' : ''), '');
            c.appendChild(el('span', 'f', T(r.front) || String(i + 1))); c.appendChild(el('span', 'k', T(r.back)));
            if (playing(ctx)) on(c, 'click', function () { c.classList.toggle('on'); U.vibrate(8); });
            g.appendChild(c);
        });
        w.appendChild(g);
        w.appendChild(hint(ctx, 'tap to flip', 'they tap each tile'));
        return w;
    });

    M.add('curtain', {
        fonts: ['display', 'hand'], cat: 'reveal', label: 'Stage curtain', icon: '🎭', bi: 'easel', desc: 'Velvet curtains that part on a tap', game: true,
        make: function () { return { label: 'Tap to raise the curtain', text: 'Ladies and gentlemen: the best thing that ever happened to me. You.' }; },
        fields: [['label', 'On the curtain', 'text', { tok: 1 }], ['text', 'Behind it (hidden)', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-cu'), st = btn('myo-cu-s', '');
        st.appendChild(el('p', '', T(b.text))); st.appendChild(el('i', 'l')); st.appendChild(el('i', 'r')); st.appendChild(el('span', '', T(b.label)));
        w.appendChild(st);
        note(w, ctx, T(b.text));
        if (playing(ctx)) { var fin = done(ctx, b); on(st, 'click', function () { if (st.classList.contains('open')) return; st.classList.add('open'); U.vibrate(20); setTimeout(function () { U.burst(st, 'confetti'); fin(); }, 900); }); }
        return w;
    });

    M.add('starrate', {
        fonts: ['hand'], cat: 'reveal', label: 'Rate me', icon: '🌟', bi: 'star', desc: 'They rate you out of five; every rating has your reply',
        make: function () { return { q: 'Rate me as a partner', items: ['One star? Rude. Try again.', 'Two? I demand a recount.', 'Three. We need to talk.', 'Four. I will take it, for now.', 'Five. Correct. You may proceed.'] }; },
        fields: [['q', 'The question', 'text', { tok: 1 }], ['items', 'Your reply for 1, 2, 3, 4 and 5 stars', 'list', { max: 5, item: 'text', blank: '', add: '+ Add a reply', tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-sr5'), st = el('div', 'myo-sr5-s'), o = out(), stars = [];
        w.appendChild(el('div', 'myo-c-t', T(b.q)));
        for (var i = 0; i < 5; i++) (function (i) {
            var s = btn('', '★'); stars.push(s); st.appendChild(s);
            if (playing(ctx)) on(s, 'click', function () {
                stars.forEach(function (x, k) { x.classList.toggle('on', k <= i); });
                U.vibrate(8); var t = (b.items || [])[i]; if (t) reveal(o, t, T); if (i === 4) U.burst(st, 'hearts');
            });
        })(i);
        w.appendChild(st); w.appendChild(o);
        return w;
    });

    M.add('doors', {
        fonts: ['display', 'hand'], cat: 'reveal', label: 'Little doors', icon: '🚪', bi: 'door-open', desc: 'Numbered doors, a note behind each (like an advent calendar)',
        make: function () { return { title: 'Open a door', items: ['You are braver than you think', 'I am proud of you', 'Tea is on me this week', 'You looked great today', 'One hug voucher', 'I miss you already', 'You make me laugh daily', 'Stay exactly like this'] }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'A note behind each door', 'list', { max: 12, item: 'text', blank: '', add: '+ Add a door', tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-dr'), g = el('div', 'myo-dr-g'), o = out();
        if (b.title) w.appendChild(el('div', 'myo-c-t', T(b.title)));
        lines(b.items).forEach(function (t, i) {
            var d = btn('myo-dr-d', ''); d.appendChild(el('span', '', String(i + 1))); d.style.setProperty('--c', POP[i % POP.length]);
            if (playing(ctx)) on(d, 'click', function () { d.classList.add('open'); U.vibrate(10); reveal(o, t, T, 'Door ' + (i + 1)); });
            g.appendChild(d);
        });
        w.appendChild(g); w.appendChild(o);
        return w;
    });

    M.add('award', {
        fonts: ['display', 'script'], cat: 'reveal', label: 'And the award goes to', icon: '🏆', bi: 'trophy-fill', desc: 'An envelope that opens to announce the winner', game: true,
        make: function () { return { award: 'Best Human of the Year', winner: '{{NAME}}', text: 'For outstanding performance in being there, every single time.' }; },
        fields: [['award', 'The award', 'text', { tok: 1 }], ['winner', 'The winner', 'text', { tok: 1 }], ['text', 'Citation (hidden)', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-aw'), env = btn('myo-aw-e', '');
        w.appendChild(el('small', '', 'And the award for'));
        w.appendChild(el('div', 'myo-c-t', T(b.award)));
        env.appendChild(el('i', 'flap')); env.appendChild(el('span', '', 'goes to…'));
        var card = el('div', 'myo-aw-c'); card.appendChild(el('b', '', T(b.winner))); if (b.text) card.appendChild(el('p', '', T(b.text)));
        w.appendChild(env); w.appendChild(card);
        note(w, ctx, T(b.winner));
        if (playing(ctx)) { var fin = done(ctx, b); on(env, 'click', function () { if (w.classList.contains('open')) return; shake(env); U.vibrate([30, 40, 60]); setTimeout(function () { w.classList.add('open'); U.burst(card, 'confetti'); fin(); }, 500); }); }
        return w;
    });

    M.add('gacha', {
        fonts: ['hand'], cat: 'arcade', label: 'Capsule machine', icon: '🔴', bi: 'record-circle', desc: 'Turn the knob; a capsule drops with one of your notes',
        make: function () { return { items: ['A coupon for one long hug', 'You are doing better than you think', 'Movie night, your pick', 'I owe you an ice cream', 'You are my favourite notification'] }; },
        fields: [['items', 'A note in each capsule', 'list', { max: 8, item: 'text', blank: '', add: '+ Add a capsule', tok: 1 }]]
    }, function (b, ctx, T) {
        var notes = lines(b.items), w = el('div', 'myo-gc'), mach = el('div', 'myo-gc-m'), dome = el('div', 'myo-gc-d'), knob = btn('myo-gc-k', ''), tray = el('div', 'myo-gc-t'), o = out(), k = 0;
        for (var i = 0; i < 9; i++) { var c = el('i', ''); c.style.setProperty('--c', POP[i % POP.length]); c.style.left = (8 + (i * 31) % 70) + '%'; c.style.bottom = (4 + (i * 17) % 44) + '%'; dome.appendChild(c); }
        mach.appendChild(dome); mach.appendChild(knob); mach.appendChild(tray);
        w.appendChild(mach); w.appendChild(o);
        w.appendChild(hint(ctx, 'turn the knob', notes.length + ' capsules inside'));
        if (playing(ctx) && notes.length) on(knob, 'click', function () {
            if (knob.classList.contains('turn')) return;
            knob.classList.add('turn'); shake(dome); U.vibrate([15, 30, 15]);
            setTimeout(function () {
                knob.classList.remove('turn'); tray.textContent = '';
                var ball = el('i', ''); ball.style.setProperty('--c', POP[k % POP.length]); tray.appendChild(ball);
                reveal(o, notes[k++ % notes.length], T);
            }, 800);
        });
        return w;
    });

    M.add('stampcard', {
        fonts: ['display'], cat: 'arcade', label: 'Stamp card', icon: '📮', bi: 'patch-check', desc: 'A loyalty card: they stamp every box to claim the reward', game: true,
        make: function () { return { title: 'Loyalty card: us', count: 8, reward: 'Card full. Reward: one whole day together, phones away.' }; },
        fields: [['title', 'Card title', 'text', { tok: 1 }], ['count', 'Stamps', 'range', { min: 4, max: 10 }], ['reward', 'The reward (hidden)', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var n = clamp(+b.count || 8, 4, 10), w = el('div', 'myo-st'), card = el('div', 'myo-st-c'), g = el('div', 'myo-st-g'), o = out(), got = 0, fin = done(ctx, b);
        card.appendChild(el('div', 'myo-st-h', T(b.title)));
        for (var i = 0; i < n; i++) (function () {
            var s = btn('', '♥');
            if (playing(ctx)) on(s, 'click', function () { if (s.classList.contains('on')) return; s.classList.add('on'); s.style.setProperty('--r', (rnd(40) - 20) + 'deg'); got++; U.vibrate(12); if (got >= n) { reveal(o, b.reward, T); U.burst(card, 'hearts'); fin(); } });
            g.appendChild(s);
        })();
        card.appendChild(g); w.appendChild(card); w.appendChild(o);
        w.appendChild(hint(ctx, 'tap to stamp', n + ' stamps to collect'));
        note(w, ctx, T(b.reward));
        return w;
    });

    /* ================================================================== */
    /* MORE FESTIVE                                                        */
    /* ================================================================== */

    M.add('bouquet', {
        fonts: ['hand'], cat: 'festive', label: 'Build a bouquet', icon: '💐', bi: 'flower2', desc: 'They add flowers one by one; each one means something', game: true,
        make: function () { return { items: [{ name: 'Rose', text: 'for how much I love you' }, { name: 'Sunflower', text: 'for how you light up a room' }, { name: 'Daisy', text: 'for your silly side' }, { name: 'Lavender', text: 'for the calm you bring' }], text: 'There. A bouquet that never wilts.' }; },
        fields: [['items', 'Flowers', 'list', { max: 6, item: [['name', 'Flower', 'text'], ['text', 'What it stands for', 'text', { tok: 1 }]], blank: { name: '', text: '' }, add: '+ Add a flower' }], ['text', 'When it is complete', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var fl = rows(b.items, 'name'), COL = ['#E0336F', '#F6B93B', '#FFFFFF', '#9A6BD6', '#FF7A59', '#5CC8C2'];
        var w = el('div', 'myo-bq'), vase = el('div', 'myo-bq-v'), say = el('div', 'myo-bq-s'), chips = el('div', 'myo-bq-c'), o = out(), left = fl.length, fin = done(ctx, b);
        function grow(i) { var f = el('i', 'myo-bq-f'); f.style.setProperty('--c', COL[i % COL.length]); f.style.setProperty('--a', ((i - (fl.length - 1) / 2) * (70 / Math.max(1, fl.length - 1))) + 'deg'); f.style.setProperty('--h', (96 + (i % 2) * 22) + 'px'); vase.appendChild(f); }
        fl.forEach(function (f, i) {
            if (!playing(ctx)) { grow(i); return; }
            var c = btn('', '+ ' + T(f.name)); c.style.setProperty('--c', COL[i % COL.length]);
            on(c, 'click', function () {
                if (c.disabled) return; c.disabled = true; grow(i); U.vibrate(10);
                say.textContent = ''; say.appendChild(el('p', '', T(f.name) + ', ' + T(f.text)));
                if (--left <= 0) setTimeout(function () { reveal(o, b.text, T); U.burst(vase, 'hearts'); fin(); }, 900);
            });
            chips.appendChild(c);
        });
        vase.appendChild(el('b', ''));
        w.appendChild(vase); w.appendChild(say); w.appendChild(chips); w.appendChild(o);
        return w;
    });

    M.add('crackers', {
        fonts: ['hand'], cat: 'festive', label: 'Fireworks', icon: '🎆', bi: 'stars', desc: 'They tap the night sky to set off fireworks', game: true,
        make: function () { return { label: 'Tap the sky', text: 'Every one of those was for you. Happy celebrations.' }; },
        fields: [['label', 'Written in the sky', 'text', { tok: 1 }], ['text', 'After 6 fireworks (hidden)', 'area', { tok: 1, rows: 2 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-fw'), sky = el('div', 'myo-fw-s'), lab = el('span', '', T(b.label)), o = out(), n = 0, fin = done(ctx, b);
        sky.appendChild(lab); w.appendChild(sky); w.appendChild(o);
        note(w, ctx, T(b.text));
        if (playing(ctx)) on(sky, 'pointerdown', function (e) {
            var r = sky.getBoundingClientRect(), f = el('i', 'myo-fw-b');
            f.style.left = (e.clientX - r.left) + 'px'; f.style.top = (e.clientY - r.top) + 'px';
            for (var k = 0; k < 14; k++) { var s = el('u', ''); s.style.setProperty('--a', (k * 360 / 14) + 'deg'); s.style.setProperty('--c', POP[(n + k % 2) % POP.length]); f.appendChild(s); }
            sky.appendChild(f); setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 1300);
            n++; U.vibrate(15);
            if (n === 6) { lab.classList.add('off'); reveal(o, b.text, T); fin(); }
        });
        return w;
    });

    M.add('rakhi', {
        fonts: ['hand'], cat: 'festive', label: 'Tie the rakhi', icon: '🪢', bi: 'bezier2', desc: 'Three taps tie the thread; then your promise appears', game: true,
        make: function () { return { text: 'Tied. I promise to protect you, annoy you and share my chocolate. Mostly.' }; },
        fields: [['text', 'The promise (hidden)', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var STEP = ['Tap to bring the thread', 'Tap to tie the first knot', 'One more knot', 'Tied'];
        var w = el('div', 'myo-rk'), arm = btn('myo-rk-a', ''), st = el('div', 'myo-hint', playing(ctx) ? STEP[0] : 'three taps to tie it'), o = out(), n = 0, fin = done(ctx, b);
        arm.appendChild(el('i', 'l')); arm.appendChild(el('i', 'r')); arm.appendChild(el('b', '', '✿'));
        w.appendChild(arm); w.appendChild(st); w.appendChild(o);
        note(w, ctx, T(b.text));
        if (!playing(ctx)) arm.dataset.n = 3;
        else on(arm, 'click', function () { if (n >= 3) return; n++; arm.dataset.n = n; st.textContent = STEP[n]; U.vibrate(12); if (n >= 3) { reveal(o, b.text, T); U.burst(arm, 'hearts'); fin(); } });
        return w;
    });

    M.add('snowglobe', {
        fonts: ['hand'], cat: 'festive', label: 'Snow globe', icon: '❄', bi: 'snow', desc: 'A snow globe with your words inside; a tap shakes it',
        make: function () { return { text: 'Warm wishes, cold nose' }; },
        fields: [['text', 'Inside the globe (short)', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-sg'), gl = btn('myo-sg-g', '');
        for (var i = 0; i < 18; i++) { var s = el('i', ''); s.style.left = (6 + (i * 37) % 88) + '%'; s.style.setProperty('--d', (2.4 + (i % 5) * 0.5) + 's'); s.style.setProperty('--w', (i * 0.27 % 2.4) + 's'); gl.appendChild(s); }
        gl.appendChild(el('span', '', T(b.text)));
        w.appendChild(gl); w.appendChild(el('div', 'myo-sg-b'));
        w.appendChild(hint(ctx, 'tap to shake', 'they tap to shake it'));
        if (playing(ctx)) on(gl, 'click', function () { shake(gl); gl.classList.remove('storm'); void gl.offsetWidth; gl.classList.add('storm'); U.vibrate([20, 30, 20]); });
        return w;
    });
})(window);
