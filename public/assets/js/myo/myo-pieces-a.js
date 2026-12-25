/*
 * Make Your Own \u2014 more pieces, part A: words, story pieces, photos, music.
 * Each piece registers with MYO.add(type, def, render) and is drawn by the
 * same renderer in the builder (mode 'edit') and the delivered gift ('play').
 * The fields a buyer fills are in def.fields (same format as the editor's F),
 * and models/MakeYourOwn.php keeps the whitelist for every key used here.
 *
 * Buyer text only ever goes in through textContent; the SVG here is our own.
 */
(function (root) {
    'use strict';

    var M = root.MYO;
    if (!M || !M.add) return;
    var U = M.util, el = U.el, on = U.on, clamp = U.clamp, pad = U.pad;

    var NS = 'http://www.w3.org/2000/svg';
    function svgN(tag, attrs, parent) {
        var n = document.createElementNS(NS, tag);
        Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
        if (parent) parent.appendChild(n);
        return n;
    }
    function kids(parent, list) { list.forEach(function (c) { if (c) parent.appendChild(c); }); return parent; }
    function seeded(i) { var x = Math.sin(i * 9301 + 49297) * 233280; return x - Math.floor(x); }
    function whenShown(ctx, fn) { if (ctx.mode === 'play') ctx.onShow(fn); else fn(true); }
    function countUp(node, to, ms, fmt) {
        var t0 = performance.now();
        (function step(now) {
            var k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
            node.textContent = fmt(Math.round(to * e));
            if (k < 1 && node.isConnected) requestAnimationFrame(step);
        })(t0);
    }
    function numParts(s) {
        var m = String(s || '').match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
        if (!m) return null;
        return { pre: m[1], n: parseFloat(m[2].replace(/,/g, '')), post: m[3], comma: m[2].indexOf(',') >= 0 };
    }
    function fmtNum(n, comma) { return comma ? n.toLocaleString('en-IN') : String(n); }

    M.addCat('story', 'Story pieces', 'words');
    M.addCat('music', 'Music & media', 'photos');

    /* ================================================================== */
    /* WORDS                                                               */
    /* ================================================================== */

    M.add('curved', {
        fonts: ['script'], cat: 'words', label: 'Curved text', icon: '\u2312', bi: 'bezier2', desc: 'Words along a smile or an arch',
        make: function () { return { text: 'you make my heart smile', arc: 'smile' }; },
        fields: [['text', 'Words', 'text', { tok: 1 }], ['arc', 'Shape', 'seg', { o: [['smile', 'Smile'], ['arch', 'Arch'], ['wave', 'Wave']] }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-curved');
        var id = 'cv' + Math.random().toString(36).slice(2, 8);
        var svg = svgN('svg', { viewBox: '0 0 400 150', 'aria-label': T(b.text) });
        var d = b.arc === 'arch' ? 'M30 130 Q200 -10 370 130' : (b.arc === 'wave' ? 'M20 80 C120 10 160 140 200 80 S300 10 380 80' : 'M30 30 Q200 160 370 30');
        svgN('path', { id: id, d: d, fill: 'none' }, svg);
        var tx = svgN('text', { 'text-anchor': 'middle' }, svg);
        var tp = svgN('textPath', { href: '#' + id, startOffset: '50%' }, tx);
        tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#' + id);
        tp.textContent = T(b.text) || ' ';
        w.appendChild(svg);
        return w;
    });

    M.add('animtext', {
        cat: 'words', label: 'Animated text', icon: '\u3030', bi: 'soundwave', desc: 'Words that wave, bounce or glitch',
        make: function () { return { text: 'You. Are. Amazing.', style: 'wave' }; },
        fields: [['text', 'Words', 'text', { tok: 1 }], ['style', 'Motion', 'seg', { o: [['wave', 'Wave'], ['bounce', 'Bounce'], ['glitch', 'Glitch'], ['rainbow', 'Rainbow'], ['pop', 'Pop in']] }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-anim st-' + (b.style || 'wave'));
        var text = T(b.text) || ' ';
        if (b.style === 'glitch') {
            var g = el('span', 'myo-anim-g', text);
            g.setAttribute('data-t', text);
            w.appendChild(g);
            return w;
        }
        Array.from(text).forEach(function (ch, i) {
            var s = el('span', ch === ' ' ? 'sp' : '', ch === ' ' ? ' ' : ch);
            s.style.setProperty('--i', i);
            w.appendChild(s);
        });
        return w;
    });

    M.add('handwrite', {
        fonts: ['hand'], cat: 'words', label: 'Handwriting', icon: '\u270d', bi: 'pen', desc: 'Words that write themselves',
        make: function () { return { text: 'I love you more than chai.\nAnd that is saying a lot.' }; },
        fields: [['text', 'What it writes', 'area', { tok: 1, rows: 3 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-hw');
        var text = T(b.text) || ' ';
        var line = el('div', 'myo-hw-t');
        var chars = [];
        Array.from(text).forEach(function (ch) {
            if (ch === '\n') { line.appendChild(el('br')); return; }
            var s = el('span', '', ch);
            chars.push(s);
            line.appendChild(s);
        });
        var pen = el('span', 'myo-hw-pen', '\u2712');
        w.appendChild(line);
        w.appendChild(pen);
        if (ctx.mode !== 'play') { w.classList.add('is-done'); return w; }
        ctx.onShow(function () {
            if (w.dataset.ran) return;
            w.dataset.ran = '1';
            var i = 0;
            (function next() {
                if (i >= chars.length) { w.classList.add('is-done'); return; }
                var c = chars[i++];
                c.classList.add('on');
                var r = c.getBoundingClientRect(), wr = w.getBoundingClientRect();
                pen.style.transform = 'translate(' + (r.right - wr.left) + 'px,' + (r.top - wr.top - 18) + 'px)';
                setTimeout(next, c.textContent === ' ' ? 40 : 70);
            })();
        });
        return w;
    });

    M.add('neon', {
        fonts: ['script'], cat: 'words', label: 'Neon sign', icon: '\ud83d\udca1', bi: 'lightbulb', desc: 'Words glowing like a neon sign',
        make: function () { return { text: 'you + me', color: 'pink' }; },
        fields: [['text', 'Words', 'text', { tok: 1 }], ['color', 'Glow', 'seg', { o: [['pink', 'Pink'], ['blue', 'Blue'], ['yellow', 'Yellow'], ['green', 'Green'], ['purple', 'Purple'], ['white', 'White']] }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-neon c-' + (b.color || 'pink'));
        w.appendChild(el('div', 'myo-neon-t', T(b.text) || ' '));
        return w;
    });

    M.add('checklist', {
        fonts: ['hand'], cat: 'words', label: 'Checklist', icon: '\u2611', bi: 'check2-square', desc: 'A list they can tick off',
        make: function () { return { title: 'Our bucket list', items: [{ text: 'Watch the sunrise together', done: 'yes' }, { text: 'Road trip to the mountains', done: 'no' }, { text: 'Learn to make your mom\'s rajma', done: 'no' }, { text: 'Grow old and annoying together', done: 'no' }] }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Things', 'list', { max: 10, item: [['text', '', 'text', { tok: 1 }], ['done', '', 'seg', { o: [['no', 'Not yet'], ['yes', 'Done']] }]], blank: { text: '', done: 'no' }, add: '+ Add a thing' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-check');
        if (b.title) w.appendChild(el('h3', 'myo-h3', T(b.title)));
        var ul = el('div', 'myo-check-l');
        (b.items || []).filter(function (it) { return it && it.text; }).forEach(function (it) {
            var row = el('button', 'myo-check-i' + (it.done === 'yes' ? ' is-done' : ''));
            row.type = 'button';
            row.appendChild(el('span', 'myo-check-b'));
            row.appendChild(el('span', 'myo-check-t', T(it.text)));
            if (ctx.mode === 'play') on(row, 'click', function () { row.classList.toggle('is-done'); if (row.classList.contains('is-done')) U.burst(row.firstChild, 'hearts'); });
            ul.appendChild(row);
        });
        w.appendChild(ul);
        return w;
    });

    M.add('stats', {
        cat: 'words', label: 'Stats counter', icon: '#', bi: 'bar-chart', desc: 'Your numbers, counting up',
        make: function () { return { title: 'Us, in numbers', items: [{ n: '1,349', label: 'days together' }, { n: '4,812', label: 'memes sent' }, { n: '\u221e', label: 'hugs owed' }] }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Numbers', 'list', { max: 4, item: [['n', 'Number', 'text'], ['label', 'What it counts', 'text', { tok: 1 }]], blank: { n: '', label: '' }, add: '+ Add a number' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-stats');
        if (b.title) w.appendChild(el('h3', 'myo-h3', T(b.title)));
        var row = el('div', 'myo-stats-r');
        var nums = [];
        (b.items || []).filter(function (it) { return it && (it.n || it.label); }).forEach(function (it) {
            var c = el('div', 'myo-stats-c');
            var n = el('div', 'myo-stats-n', it.n || '0');
            c.appendChild(n);
            c.appendChild(el('div', 'myo-stats-l', T(it.label)));
            row.appendChild(c);
            nums.push([n, it.n]);
        });
        w.appendChild(row);
        if (ctx.mode === 'play') ctx.onShow(function () {
            nums.forEach(function (x) { var p = numParts(x[1]); if (p) countUp(x[0], p.n, 1600, function (v) { return p.pre + fmtNum(v, p.comma) + p.post; }); });
        });
        return w;
    });

    M.add('progress', {
        cat: 'words', label: 'Progress bar', icon: '\u25b0', bi: 'reception-4', desc: 'A labelled bar that fills up',
        make: function () { return { label: 'Loading my love for you\u2026', pct: 100, text: 'Error: too much love to load \u2661' }; },
        fields: [['label', 'Label', 'text', { tok: 1 }], ['pct', 'Fills to', 'range', { min: 0, max: 100, unit: '%' }], ['text', 'Line after it fills', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-prog');
        w.appendChild(el('div', 'myo-prog-l', T(b.label)));
        var bar = el('div', 'myo-prog-b'), fill = el('i'), pct = el('span', 'myo-prog-p', '0%');
        bar.appendChild(fill); bar.appendChild(pct);
        w.appendChild(bar);
        var after = el('div', 'myo-prog-a', T(b.text));
        w.appendChild(after);
        var to = clamp(+b.pct || 0, 0, 100);
        whenShown(ctx, function (now) {
            if (now) { fill.style.width = to + '%'; pct.textContent = to + '%'; after.classList.add('on'); return; }
            setTimeout(function () {
                fill.style.width = to + '%';
                countUp(pct, to, 2200, function (v) { return v + '%'; });
                setTimeout(function () { after.classList.add('on'); }, 2300);
            }, 300);
        });
        return w;
    });

    /* ================================================================== */
    /* STORY PIECES                                                        */
    /* ================================================================== */

    M.add('ticket', {
        fonts: ['display'], cat: 'story', label: 'Ticket', icon: '\ud83c\udf9f', bi: 'ticket-perforated', desc: 'An admit-one ticket for a date',
        make: function () { return { title: 'Our next date', place: 'Wherever you want', date: 'This Saturday', time: '7:00 PM', seat: 'Right next to me', note: 'Admit one \u00b7 valid forever' }; },
        fields: [['title', 'What', 'text', { tok: 1 }], ['place', 'Where', 'text', { tok: 1 }], ['date', 'When', 'text'], ['time', 'Time', 'text'], ['seat', 'Seat', 'text', { tok: 1 }], ['note', 'Small print', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-ticket');
        var main = el('div', 'myo-ticket-m');
        main.appendChild(el('div', 'myo-ticket-k', 'Admit one'));
        main.appendChild(el('div', 'myo-ticket-t', T(b.title)));
        var grid = el('div', 'myo-ticket-g');
        [['Where', b.place], ['When', b.date], ['Time', b.time], ['Seat', b.seat]].forEach(function (x) {
            if (!x[1]) return;
            var c = el('div');
            c.appendChild(el('small', '', x[0]));
            c.appendChild(el('b', '', T(x[1])));
            grid.appendChild(c);
        });
        main.appendChild(grid);
        var stub = el('div', 'myo-ticket-s');
        stub.appendChild(el('span', 'myo-ticket-no', 'No. ' + (1000 + Math.floor(seeded((b.id || '').length + 7) * 8999))));
        stub.appendChild(el('span', 'myo-ticket-h', '\u2665'));
        w.appendChild(main); w.appendChild(stub);
        if (b.note) w.appendChild(el('div', 'myo-ticket-n', T(b.note)));
        return w;
    });

    M.add('calendar', {
        fonts: ['hand','display'], cat: 'story', label: 'Calendar', icon: '\ud83d\udcc5', bi: 'calendar-heart', desc: 'A month with one special day circled',
        make: function () { return { date: '2024-02-14', label: 'The day it all began' }; },
        fields: [['date', 'The special day', 'date'], ['label', 'Label', 'text', { tok: 1 }]],
        needs: function (b) { return !b.date; }
    }, function (b, ctx, T) {
        var d = U.parseDate(b.date) || new Date();
        var w = el('div', 'myo-cal');
        var head = el('div', 'myo-cal-h', d.toLocaleString('en', { month: 'long' }) + ' ' + d.getFullYear());
        w.appendChild(head);
        var grid = el('div', 'myo-cal-g');
        ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach(function (x) { grid.appendChild(el('span', 'dw', x)); });
        var first = new Date(d.getFullYear(), d.getMonth(), 1).getDay();
        var days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        for (var i = 0; i < first; i++) grid.appendChild(el('span', 'x'));
        for (var k = 1; k <= days; k++) {
            var c = el('span', k === d.getDate() ? 'is-day' : '', String(k));
            grid.appendChild(c);
        }
        w.appendChild(grid);
        if (b.label) w.appendChild(el('div', 'myo-cal-l', T(b.label)));
        return w;
    });

    M.add('distance', {
        fonts: ['hand'], cat: 'story', label: 'Distance', icon: '\u2708', bi: 'airplane', desc: 'How far apart you are, and how close',
        make: function () { return { from: 'Delhi', to: 'Bangalore', km: '1,740', text: 'but never far from my heart' }; },
        fields: [['from', 'You are in', 'text', { tok: 1 }], ['to', 'They are in', 'text', { tok: 1 }], ['km', 'Kilometres apart', 'text'], ['text', 'Line under it', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-dist');
        var map = el('div', 'myo-dist-m');
        var svg = svgN('svg', { viewBox: '0 0 300 90', preserveAspectRatio: 'none' });
        svgN('path', { d: 'M20 70 Q150 -20 280 70', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.5', 'stroke-dasharray': '6 7', 'stroke-linecap': 'round' }, svg);
        map.appendChild(svg);
        map.appendChild(el('span', 'myo-dist-pl', '\u2708'));
        map.appendChild(el('span', 'myo-dist-a', '\u25cf'));
        map.appendChild(el('span', 'myo-dist-b', '\u2665'));
        w.appendChild(map);
        var names = el('div', 'myo-dist-n');
        names.appendChild(el('span', '', T(b.from)));
        names.appendChild(el('span', '', T(b.to)));
        w.appendChild(names);
        var num = el('div', 'myo-dist-k', b.km || '');
        w.appendChild(num);
        w.appendChild(el('div', 'myo-dist-u', 'kilometres apart'));
        if (b.text) w.appendChild(el('div', 'myo-dist-t', T(b.text)));
        if (ctx.mode === 'play') ctx.onShow(function () {
            w.classList.add('is-go');
            var p = numParts(b.km);
            if (p) countUp(num, p.n, 1800, function (v) { return p.pre + fmtNum(v, true) + p.post; });
        });
        else w.classList.add('is-go');
        return w;
    });

    M.add('passport', {
        fonts: ['display'], cat: 'story', label: 'Passport stamps', icon: '\ud83d\udec2', bi: 'passport', desc: 'Stamps from every place you went',
        make: function () { return { title: 'Places with you', items: [{ place: 'Goa', date: 'Dec 2023' }, { place: 'Jaipur', date: 'Feb 2024' }, { place: 'Manali', date: 'Jun 2024' }, { place: 'Home', date: 'Every day' }] }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Stamps', 'list', { max: 8, item: [['place', 'Place', 'text', { tok: 1 }], ['date', 'When', 'text']], blank: { place: '', date: '' }, add: '+ Add a stamp' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-pass');
        if (b.title) w.appendChild(el('div', 'myo-pass-h', T(b.title)));
        var g = el('div', 'myo-pass-g');
        var cols = ['#C25B6A', '#4E86A2', '#6E9A6B', '#8C76B0', '#E07A55', '#A0603A'];
        (b.items || []).filter(function (it) { return it && it.place; }).forEach(function (it, i) {
            var s = el('div', 'myo-pass-s sh-' + (i % 3));
            s.style.setProperty('--c', cols[i % cols.length]);
            s.style.setProperty('--r', ((seeded(i + 3) * 24) - 12).toFixed(1) + 'deg');
            s.style.setProperty('--i', i);
            s.appendChild(el('b', '', T(it.place)));
            if (it.date) s.appendChild(el('small', '', T(it.date)));
            g.appendChild(s);
        });
        w.appendChild(g);
        return w;
    });

    M.add('newspaper', {
        fonts: ['serif','display'], cat: 'story', label: 'Newspaper', icon: '\ud83d\udcf0', bi: 'newspaper', desc: 'A front page all about them',
        make: function () { return { paper: 'The Daily Us', headline: 'LOCAL HERO MAKES EVERYONE SMILE, AGAIN', sub: 'Experts agree. Nobody is surprised.', slot: -1, body: 'In a shocking turn of events that surprised exactly no one, {{NAME}} was once again named the best person in the world. Sources close to {{SENDER_NAME}} confirm it.' }; },
        fields: [['paper', 'Newspaper name', 'text', { tok: 1 }], ['headline', 'Headline', 'text', { tok: 1 }], ['sub', 'Sub-headline', 'text', { tok: 1 }], ['slot', 'Front-page photo', 'photo'], ['body', 'The story', 'area', { tok: 1, rows: 4 }]],
        photoKey: 'slot'
    }, function (b, ctx, T) {
        var w = el('div', 'myo-news');
        var mast = el('div', 'myo-news-m', T(b.paper) || 'The Daily Us');
        var date = el('div', 'myo-news-d');
        var now = new Date();
        date.appendChild(el('span', '', 'Vol. \u2665'));
        date.appendChild(el('span', '', now.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })));
        date.appendChild(el('span', '', 'Price: one hug'));
        w.appendChild(mast); w.appendChild(date);
        w.appendChild(el('h3', 'myo-news-h', T(b.headline)));
        if (b.sub) w.appendChild(el('div', 'myo-news-s', T(b.sub)));
        if (b.slot >= 0 || ctx.mode === 'edit') w.appendChild(U.photoBox(ctx, b.slot, 'myo-news-ph'));
        if (b.body) w.appendChild(el('p', 'myo-news-b', T(b.body)));
        return w;
    });

    M.add('poster', {
        fonts: ['display'], cat: 'story', label: 'Movie poster', icon: '\ud83c\udfac', bi: 'film', desc: 'A film poster starring the two of you',
        make: function () { return { title: 'Us', tagline: 'A love story, still running', star: '{{NAME}} & {{SENDER_NAME}}', slot: -1 }; },
        fields: [['title', 'Film title', 'text', { tok: 1 }], ['tagline', 'Tagline', 'text', { tok: 1 }], ['star', 'Starring', 'text', { tok: 1 }], ['slot', 'Poster photo', 'photo']],
        photoKey: 'slot'
    }, function (b, ctx, T) {
        var w = el('div', 'myo-poster');
        var ph = U.photoBox(ctx, b.slot, 'myo-poster-ph');
        w.appendChild(ph);
        var cover = el('div', 'myo-poster-c');
        cover.appendChild(el('div', 'myo-poster-k', 'DilSe Films presents'));
        cover.appendChild(el('div', 'myo-poster-t', T(b.title) || 'Us'));
        if (b.tagline) cover.appendChild(el('div', 'myo-poster-g', T(b.tagline)));
        cover.appendChild(el('div', 'myo-poster-s', '\u2605\u2605\u2605\u2605\u2605'));
        if (b.star) cover.appendChild(el('div', 'myo-poster-b', 'Starring ' + T(b.star)));
        cover.appendChild(el('div', 'myo-poster-r', 'Now showing \u00b7 forever'));
        w.appendChild(cover);
        return w;
    });

    M.add('magazine', {
        fonts: ['display'], cat: 'story', label: 'Magazine cover', icon: '\ud83d\udcd4', bi: 'journal-richtext', desc: 'A glossy cover with them on it',
        make: function () { return { mag: 'ICON', slot: -1, name: '{{NAME}}', lines: ['Person of the year (again)', 'The smile that broke the internet', 'Inside: 100 reasons we love them'] }; },
        fields: [['mag', 'Magazine name', 'text'], ['slot', 'Cover photo', 'photo'], ['name', 'Cover star', 'text', { tok: 1 }], ['lines', 'Cover lines', 'list', { max: 4, item: 'text', blank: '', add: '+ Add a line' }]],
        photoKey: 'slot'
    }, function (b, ctx, T) {
        var w = el('div', 'myo-mag');
        w.appendChild(U.photoBox(ctx, b.slot, 'myo-mag-ph'));
        var c = el('div', 'myo-mag-c');
        c.appendChild(el('div', 'myo-mag-m', T(b.mag) || 'ICON'));
        var lines = el('div', 'myo-mag-l');
        (b.lines || []).filter(Boolean).forEach(function (l) { lines.appendChild(el('div', '', T(l))); });
        c.appendChild(lines);
        c.appendChild(el('div', 'myo-mag-n', T(b.name)));
        w.appendChild(c);
        return w;
    });

    M.add('credits', {
        fonts: ['display'], cat: 'story', label: 'Credits roll', icon: '\ud83c\udf9e', bi: 'card-list', desc: 'End credits that roll up on the two of you',
        make: function () { return { title: 'Starring', items: [{ role: 'The funny one', name: '{{NAME}}' }, { role: 'The one who laughs', name: '{{SENDER_NAME}}' }, { role: 'Best supporting chai', name: 'Cutting chai' }, { role: 'Special thanks', name: 'Every late night call' }], end: 'The End\u2026 or just the beginning?' }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Credits', 'list', { max: 12, item: [['role', 'Role', 'text', { tok: 1 }], ['name', 'Name', 'text', { tok: 1 }]], blank: { role: '', name: '' }, add: '+ Add a credit' }], ['end', 'Last line', 'text', { tok: 1 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-credits');
        var roll = el('div', 'myo-credits-r');
        if (b.title) roll.appendChild(el('div', 'myo-credits-h', T(b.title)));
        (b.items || []).filter(function (it) { return it && (it.role || it.name); }).forEach(function (it) {
            var r = el('div', 'myo-credits-i');
            r.appendChild(el('small', '', T(it.role)));
            r.appendChild(el('b', '', T(it.name)));
            roll.appendChild(r);
        });
        if (b.end) roll.appendChild(el('div', 'myo-credits-e', T(b.end)));
        w.appendChild(roll);
        if (ctx.mode === 'play') ctx.onShow(function () { w.classList.add('is-roll'); });
        return w;
    });

    M.add('wrapped', {
        fonts: ['display'], cat: 'story', label: 'Wrapped', icon: '\ud83c\udf81', bi: 'collection-play', desc: 'Your year together, as story slides',
        make: function () { return { year: '2025', items: [{ label: 'Top song', value: 'Tum Hi Ho' }, { label: 'Hours on call', value: '312' }, { label: 'Most used emoji', value: '\ud83e\udd7a' }, { label: 'Favourite person', value: '{{NAME}}' }] }; },
        fields: [['year', 'Year', 'text'], ['items', 'Slides', 'list', { max: 6, item: [['label', 'Title', 'text', { tok: 1 }], ['value', 'The answer', 'text', { tok: 1 }]], blank: { label: '', value: '' }, add: '+ Add a slide' }]]
    }, function (b, ctx, T) {
        var items = (b.items || []).filter(function (it) { return it && (it.label || it.value); });
        var w = el('div', 'myo-wrap');
        var bars = el('div', 'myo-wrap-bars');
        var stage = el('div', 'myo-wrap-st');
        var slides = [];
        var intro = el('div', 'myo-wrap-sl c0');
        intro.appendChild(el('small', '', 'Your'));
        intro.appendChild(el('b', 'big', (b.year || '') + ''));
        intro.appendChild(el('small', '', 'Wrapped \u2661'));
        slides.push(intro);
        items.forEach(function (it, i) {
            var s = el('div', 'myo-wrap-sl c' + ((i % 4) + 1));
            s.appendChild(el('small', '', T(it.label)));
            s.appendChild(el('b', '', T(it.value)));
            slides.push(s);
        });
        slides.forEach(function (s, i) { stage.appendChild(s); bars.appendChild(el('i')); });
        w.appendChild(bars); w.appendChild(stage);
        w.appendChild(el('div', 'myo-hint', ctx.mode === 'play' ? 'tap for the next slide' : 'they tap through ' + slides.length + ' slides'));
        var at = 0;
        function paint() {
            slides.forEach(function (s, i) { s.classList.toggle('on', i === at); });
            Array.prototype.forEach.call(bars.children, function (x, i) { x.classList.toggle('on', i <= at); });
        }
        paint();
        if (ctx.mode === 'play') on(stage, 'click', function () { at = (at + 1) % slides.length; paint(); if (at) U.burst(slides[at], 'confetti'); });
        return w;
    });

    M.add('lockscreen', {
        cat: 'story', label: 'Lockscreen', icon: '\ud83d\udcf1', bi: 'phone', desc: 'A phone lockscreen full of you',
        make: function () { return { slot: -1, items: [{ app: 'Messages', text: 'Good morning \u2600\ufe0f did you eat?' }, { app: 'Reminder', text: 'Tell {{NAME}} they are amazing' }, { app: 'Photos', text: 'On this day: our first selfie' }] }; },
        fields: [['slot', 'Wallpaper photo', 'photo'], ['items', 'Notifications', 'list', { max: 4, item: [['app', 'App', 'text'], ['text', 'Message', 'text', { tok: 1 }]], blank: { app: 'Messages', text: '' }, add: '+ Add a notification' }]],
        photoKey: 'slot'
    }, function (b, ctx, T) {
        var w = el('div', 'myo-lock');
        w.appendChild(U.photoBox(ctx, b.slot, 'myo-lock-ph'));
        var top = el('div', 'myo-lock-top');
        var now = new Date();
        top.appendChild(el('div', 'myo-lock-d', now.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })));
        top.appendChild(el('div', 'myo-lock-t', pad(now.getHours()) + ':' + pad(now.getMinutes())));
        w.appendChild(top);
        var list = el('div', 'myo-lock-n');
        (b.items || []).filter(function (it) { return it && it.text; }).forEach(function (it, i) {
            var n = el('div', 'myo-lock-i');
            n.style.setProperty('--i', i);
            var hd = el('div', 'h');
            hd.appendChild(el('b', '', T(it.app) || 'Messages'));
            hd.appendChild(el('span', '', i === 0 ? 'now' : (i * 3) + 'm ago'));
            n.appendChild(hd);
            n.appendChild(el('div', 'm', T(it.text)));
            list.appendChild(n);
        });
        w.appendChild(list);
        if (ctx.mode === 'play') ctx.onShow(function () { w.classList.add('is-in'); }); else w.classList.add('is-in');
        return w;
    });

    M.add('postcard', {
        fonts: ['hand','display'], cat: 'story', label: 'Postcard', icon: '\ud83d\udcee', bi: 'mailbox', desc: 'A postcard: your photo, flip for the note',
        make: function () { return { slot: -1, place: 'Greetings from us', text: 'Wish you were here. Actually, wish I was there. Same thing.\nSee you soon \u2661', to: '{{NAME}}' }; },
        fields: [['slot', 'Photo on the front', 'photo'], ['place', 'Big words on the front', 'text', { tok: 1 }], ['text', 'Note on the back', 'area', { tok: 1, rows: 3 }], ['to', 'Addressed to', 'text', { tok: 1 }]],
        photoKey: 'slot'
    }, function (b, ctx, T) {
        var w = el('div', 'myo-pc');
        var inner = el('div', 'myo-pc-in');
        var front = el('div', 'myo-pc-f');
        front.appendChild(U.photoBox(ctx, b.slot, 'myo-pc-ph'));
        front.appendChild(el('div', 'myo-pc-w', T(b.place)));
        var back = el('div', 'myo-pc-b');
        back.appendChild(el('div', 'myo-pc-msg', T(b.text)));
        var addr = el('div', 'myo-pc-a');
        addr.appendChild(el('div', 'myo-pc-st', '\u2665'));
        addr.appendChild(el('div', 'myo-pc-to', 'To: ' + T(b.to)));
        back.appendChild(addr);
        inner.appendChild(front); inner.appendChild(back);
        w.appendChild(inner);
        w.appendChild(el('div', 'myo-hint', 'tap to flip'));
        if (ctx.mode === 'play') on(w, 'click', function () { w.classList.toggle('is-flip'); });
        return w;
    });

    M.add('moon', {
        fonts: ['hand'], cat: 'story', label: 'Moon phase', icon: '\ud83c\udf19', bi: 'moon-stars', desc: 'The moon exactly as it was that night',
        make: function () { return { date: '2023-02-14', label: 'The moon on the night we met' }; },
        fields: [['date', 'Which night', 'date'], ['label', 'Label', 'text', { tok: 1 }]],
        needs: function (b) { return !b.date; }
    }, function (b, ctx, T) {
        var d = U.parseDate(b.date) || new Date();
        var known = new Date(2000, 0, 6, 18, 14);
        var age = ((d - known) / 86400000) % 29.530588;
        if (age < 0) age += 29.530588;
        var phase = age / 29.530588; // 0 new, .5 full
        var w = el('div', 'myo-moon');
        var disc = el('div', 'myo-moon-d');
        // a shadow disc slides across the bright one
        var sh = el('i');
        var off = phase <= 0.5 ? phase * 2 : (phase - 0.5) * 2;
        sh.style.transform = phase <= 0.5 ? 'translateX(' + (off * 100) + '%)' : 'translateX(' + (-100 + off * 100) + '%)';
        disc.appendChild(sh);
        w.appendChild(disc);
        var names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
        w.appendChild(el('div', 'myo-moon-n', names[Math.round(phase * 8) % 8]));
        w.appendChild(el('div', 'myo-moon-dt', d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })));
        if (b.label) w.appendChild(el('div', 'myo-moon-l', T(b.label)));
        return w;
    });

    M.add('capsule', {
        fonts: ['hand'], cat: 'story', label: 'Time capsule', icon: '\u23f3', bi: 'safe2', desc: 'A message sealed until a date you pick',
        make: function () { return { date: '', label: 'Open on our next anniversary', text: 'If you are reading this, another year with you just happened. Best year yet? Same answer every time: yes.' }; },
        fields: [['date', 'Opens on', 'date'], ['label', 'Label', 'text', { tok: 1 }], ['text', 'The message (sealed)', 'area', { tok: 1, rows: 4 }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-tcap');
        var open = !b.date || (U.parseDate(b.date) || 0) <= new Date();
        var box = el('div', 'myo-tcap-box');
        box.appendChild(el('div', 'myo-tcap-i', open ? '\ud83d\udd13' : '\ud83d\udd12'));
        box.appendChild(el('div', 'myo-tcap-l', T(b.label)));
        w.appendChild(box);
        var msg = el('p', 'myo-tcap-m', T(b.text));
        if (ctx.mode === 'edit') {
            var n = U.hiddenNote(ctx, b.date ? 'opens on ' + b.date : 'pick a date'); if (n) w.appendChild(n);
            return w;
        }
        if (open) { w.classList.add('is-open'); w.appendChild(msg); return w; }
        var cd = el('div', 'myo-tcap-cd');
        w.appendChild(cd);
        var target = U.parseDate(b.date);
        function tick() {
            var s = Math.max(0, Math.floor((target - new Date()) / 1000));
            cd.textContent = Math.floor(s / 86400) + 'd ' + pad(Math.floor(s % 86400 / 3600)) + 'h ' + pad(Math.floor(s % 3600 / 60)) + 'm ' + pad(s % 60) + 's';
        }
        tick();
        ctx.timer(setInterval(tick, 1000));
        return w;
    });

    /* ================================================================== */
    /* PHOTOS                                                              */
    /* ================================================================== */

    function slotsOr(ctx, slots, n) {
        var list = (slots || []).filter(function (s) { return s >= 0; });
        if (ctx.mode === 'edit') while (list.length < n) list.push(-1);
        return list.slice(0, Math.max(n, list.length));
    }

    M.add('strip', {
        fonts: ['hand'], cat: 'photos', label: 'Photo strip', icon: '\u25a4', bi: 'distribute-vertical', desc: 'A photobooth strip of four',
        make: function () { return { slots: [], caption: 'photobooth \u2661' }; },
        fields: [['slots', 'Photos (up to 4)', 'photos', { max: 4 }], ['caption', 'Caption', 'text', { tok: 1 }]],
        photoKey: 'slots',
        needs: function (b, has) { return !(b.slots || []).some(has); }
    }, function (b, ctx, T) {
        var w = el('div', 'myo-strip');
        slotsOr(ctx, b.slots, 4).slice(0, 4).forEach(function (s, i) {
            var ph = U.photoBox(ctx, s, 'myo-strip-ph');
            ph.style.setProperty('--i', i);
            w.appendChild(ph);
        });
        if (b.caption) w.appendChild(el('div', 'myo-strip-c', T(b.caption)));
        return w;
    });

    M.add('beforeafter', {
        cat: 'photos', label: 'Before & after', icon: '\u25e7', bi: 'layout-split', desc: 'Two photos, drag to see then and now',
        make: function () { return { slots: [], a: 'Then', b: 'Now' }; },
        fields: [['slots', 'Two photos (then, now)', 'photos', { max: 2 }], ['a', 'Left label', 'text'], ['b', 'Right label', 'text']],
        photoKey: 'slots',
        needs: function (b, has) { return !(b.slots || []).some(has); }
    }, function (b, ctx, T) {
        var s = slotsOr(ctx, b.slots, 2);
        var w = el('div', 'myo-ba');
        var after = U.photoBox(ctx, s[1] != null ? s[1] : -1, 'myo-ba-a');
        var beforeWrap = el('div', 'myo-ba-bw');
        beforeWrap.appendChild(U.photoBox(ctx, s[0] != null ? s[0] : -1, 'myo-ba-b'));
        var handle = el('div', 'myo-ba-h');
        handle.appendChild(el('span', '', '\u27f7'));
        w.appendChild(after); w.appendChild(beforeWrap); w.appendChild(handle);
        w.appendChild(el('span', 'myo-ba-la', T(b.a)));
        w.appendChild(el('span', 'myo-ba-lb', T(b.b)));
        function set(p) { p = clamp(p, 0, 100); w.style.setProperty('--p', p + '%'); }
        set(50);
        if (ctx.mode === 'play') {
            var drag = false;
            function at(e) { var r = w.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); }
            on(w, 'pointerdown', function (e) { drag = true; try { w.setPointerCapture(e.pointerId); } catch (x) {} at(e); });
            on(w, 'pointermove', function (e) { if (drag) at(e); });
            on(w, 'pointerup', function () { drag = false; });
            ctx.onShow(function () {
                if (w.dataset.shown) return; w.dataset.shown = '1';
                set(15); setTimeout(function () { set(85); }, 500); setTimeout(function () { set(50); }, 1100);
            });
        }
        return w;
    });

    M.add('frame', {
        fonts: ['hand'], cat: 'photos', label: 'Photo frame', icon: '\ud83d\uddbc', bi: 'border-outer', desc: 'A photo in a pretty frame on the wall',
        make: function () { return { slot: -1, frame: 'gold', caption: 'my favourite view' }; },
        fields: [['slot', 'Photo', 'photo'], ['frame', 'Frame', 'seg', { o: [['gold', 'Gold'], ['wood', 'Wood'], ['floral', 'Flowers'], ['white', 'Gallery']] }], ['caption', 'Little plaque', 'text', { tok: 1 }]],
        photoKey: 'slot',
        needs: function (b, has) { return !has(b.slot); }
    }, function (b, ctx, T) {
        var w = el('div', 'myo-frame fr-' + (b.frame || 'gold'));
        var f = el('div', 'myo-frame-f');
        f.appendChild(U.photoBox(ctx, b.slot, 'myo-frame-ph'));
        w.appendChild(f);
        if (b.caption) w.appendChild(el('div', 'myo-frame-c', T(b.caption)));
        return w;
    });

    M.add('hotspots', {
        cat: 'photos', label: 'Photo hotspots', icon: '\u25c9', bi: 'pin-map', desc: 'Tap little hearts on a photo for notes',
        make: function () { return { slot: -1, items: [{ x: 30, y: 35, text: 'Your smile here? Illegal.' }, { x: 70, y: 60, text: 'This was the best day.' }] }; },
        fields: [['slot', 'Photo', 'photo'], ['items', 'Hearts on the photo', 'list', { max: 5, item: [['text', 'Note', 'text', { tok: 1 }], ['x', 'Across', 'range', { min: 5, max: 95, unit: '%' }], ['y', 'Down', 'range', { min: 5, max: 95, unit: '%' }]], blank: { x: 50, y: 50, text: '' }, add: '+ Add a heart' }]],
        photoKey: 'slot',
        needs: function (b, has) { return !has(b.slot); }
    }, function (b, ctx, T) {
        var w = el('div', 'myo-hot');
        w.appendChild(U.photoBox(ctx, b.slot, 'myo-hot-ph'));
        var tip = el('div', 'myo-hot-tip');
        (b.items || []).filter(function (it) { return it && it.text; }).forEach(function (it, i) {
            var p = el('button', 'myo-hot-p', '\u2665');
            p.type = 'button';
            p.style.left = clamp(+it.x || 50, 0, 100) + '%';
            p.style.top = clamp(+it.y || 50, 0, 100) + '%';
            p.style.setProperty('--i', i);
            if (ctx.mode === 'play') on(p, 'click', function (e) {
                e.stopPropagation();
                tip.textContent = T(it.text);
                tip.style.left = p.style.left; tip.style.top = p.style.top;
                tip.classList.add('on');
                p.classList.add('seen');
            });
            w.appendChild(p);
        });
        w.appendChild(tip);
        if (ctx.mode === 'play') on(w, 'click', function () { tip.classList.remove('on'); });
        w.appendChild(el('div', 'myo-hint', 'tap the hearts'));
        return w;
    });

    M.add('kenburns', {
        fonts: ['hand'], cat: 'photos', label: 'Moving photo', icon: '\u2922', bi: 'arrows-angle-expand', desc: 'A photo that slowly zooms like a film',
        make: function () { return { slot: -1, caption: '' }; },
        fields: [['slot', 'Photo', 'photo'], ['caption', 'Caption', 'text', { tok: 1 }]],
        photoKey: 'slot',
        needs: function (b, has) { return !has(b.slot); }
    }, function (b, ctx, T) {
        var w = el('div', 'myo-kb');
        w.appendChild(U.photoBox(ctx, b.slot, 'myo-kb-ph'));
        if (b.caption) w.appendChild(el('div', 'myo-kb-c', T(b.caption)));
        return w;
    });

    M.add('heartmosaic', {
        fonts: ['hand'], cat: 'photos', label: 'Heart mosaic', icon: '\u2764', bi: 'heart-fill', desc: 'Your photos arranged into a heart',
        make: function () { return { slots: [], caption: 'all my favourite moments' }; },
        fields: [['slots', 'Photos (up to 12)', 'photos', { max: 12 }], ['caption', 'Caption', 'text', { tok: 1 }]],
        photoKey: 'slots',
        needs: function (b, has) { return !(b.slots || []).some(has); }
    }, function (b, ctx, T) {
        var w = el('div', 'myo-hm');
        var heart = el('div', 'myo-hm-h');
        var list = (b.slots || []).filter(function (s) { return s >= 0; });
        if (!list.length) list = [-1];
        for (var i = 0; i < 16; i++) {
            var ph = U.photoBox(ctx, list[i % list.length], 'myo-hm-ph');
            ph.style.setProperty('--i', i);
            heart.appendChild(ph);
        }
        w.appendChild(heart);
        if (b.caption) w.appendChild(el('div', 'myo-cap', T(b.caption)));
        return w;
    });

    M.add('stories', {
        fonts: ['hand'], cat: 'photos', label: 'Story viewer', icon: '\u25d4', bi: 'phone-vibrate', desc: 'Tap-through photo stories, like Insta',
        make: function () { return { slots: [], captions: ['this day \u2661', 'and this one', 'you, being you'] }; },
        fields: [['slots', 'Photos (up to 8)', 'photos', { max: 8 }], ['captions', 'Captions (in order)', 'list', { max: 8, item: 'text', blank: '', add: '+ Add a caption' }]],
        photoKey: 'slots',
        needs: function (b, has) { return !(b.slots || []).some(has); }
    }, function (b, ctx, T) {
        var s = slotsOr(ctx, b.slots, 3);
        var w = el('div', 'myo-sv');
        var bars = el('div', 'myo-sv-bars');
        var stage = el('div', 'myo-sv-st');
        var head = el('div', 'myo-sv-hd');
        head.appendChild(el('span', 'myo-sv-av', '\u2665'));
        head.appendChild(el('b', '', T('{{SENDER_NAME}}') || 'me'));
        var frames = s.map(function (slot, i) {
            var f = el('div', 'myo-sv-f');
            f.appendChild(U.photoBox(ctx, slot, 'myo-sv-ph'));
            var cap = (b.captions || [])[i];
            if (cap) f.appendChild(el('div', 'myo-sv-c', T(cap)));
            stage.appendChild(f);
            bars.appendChild(el('i'));
            return f;
        });
        w.appendChild(stage); w.appendChild(bars); w.appendChild(head);
        var at = 0, t = null;
        function show(i) {
            at = (i + frames.length) % frames.length;
            frames.forEach(function (f, k) { f.classList.toggle('on', k === at); });
            Array.prototype.forEach.call(bars.children, function (x, k) { x.className = k < at ? 'done' : (k === at ? 'run' : ''); });
            if (ctx.mode === 'play') { clearTimeout(t); t = setTimeout(function () { if (w.isConnected) show(at + 1); }, 4000); }
        }
        show(0);
        if (ctx.mode === 'play') {
            on(stage, 'click', function (e) { var r = stage.getBoundingClientRect(); show(e.clientX - r.left < r.width / 3 ? at - 1 : at + 1); });
        }
        return w;
    });

    /* ================================================================== */
    /* MUSIC & MEDIA                                                       */
    /* ================================================================== */

    M.add('vinyl', {
        cat: 'music', label: 'Vinyl player', icon: '\ud83d\udcbf', bi: 'vinyl', desc: 'A record that spins with your song name',
        make: function () { return { title: 'Our song', artist: '{{NAME}} & {{SENDER_NAME}}', slot: -1 }; },
        fields: [['title', 'Song', 'text', { tok: 1 }], ['artist', 'By', 'text', { tok: 1 }], ['slot', 'Photo on the record (optional)', 'photo']]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-vinyl');
        var deck = el('div', 'myo-vinyl-dk');
        var rec = el('div', 'myo-vinyl-r');
        var lab = el('div', 'myo-vinyl-lb');
        if (b.slot >= 0) lab.appendChild(U.photoBox(ctx, b.slot, 'myo-vinyl-ph')); else lab.appendChild(el('span', '', '\u2665'));
        rec.appendChild(lab);
        deck.appendChild(rec);
        deck.appendChild(el('div', 'myo-vinyl-arm'));
        w.appendChild(deck);
        w.appendChild(el('div', 'myo-vinyl-t', T(b.title)));
        w.appendChild(el('div', 'myo-vinyl-a', T(b.artist)));
        if (ctx.mode === 'play') {
            w.appendChild(el('div', 'myo-hint', 'tap the record'));
            on(deck, 'click', function () { w.classList.toggle('is-on'); });
        } else w.classList.add('is-on');
        return w;
    });

    M.add('cassette', {
        fonts: ['hand'], cat: 'music', label: 'Cassette', icon: '\ud83d\udcfc', bi: 'cassette', desc: 'A mixtape with your tracklist',
        make: function () { return { title: 'Mixtape for {{NAME}}', side: 'Side A', items: ['Tum Hi Ho', 'Kesariya', 'Raabta', 'Pehli Nazar Mein'] }; },
        fields: [['title', 'Label on the tape', 'text', { tok: 1 }], ['side', 'Side', 'text'], ['items', 'Tracklist', 'list', { max: 8, item: 'text', blank: '', add: '+ Add a track' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-cas');
        var tape = el('div', 'myo-cas-c');
        var lab = el('div', 'myo-cas-l');
        lab.appendChild(el('b', '', T(b.title)));
        lab.appendChild(el('small', '', T(b.side)));
        tape.appendChild(lab);
        var win = el('div', 'myo-cas-w');
        win.appendChild(el('i', 'reel')); win.appendChild(el('i', 'reel'));
        tape.appendChild(win);
        w.appendChild(tape);
        var ol = el('ol', 'myo-cas-t');
        (b.items || []).filter(Boolean).forEach(function (t) { ol.appendChild(el('li', '', T(t))); });
        w.appendChild(ol);
        if (ctx.mode === 'play') { on(tape, 'click', function () { w.classList.toggle('is-on'); }); w.appendChild(el('div', 'myo-hint', 'tap the tape')); }
        else w.classList.add('is-on');
        return w;
    });

    M.add('playlist', {
        cat: 'music', label: 'Playlist', icon: '\ud83c\udfb6', bi: 'music-note-list', desc: 'Songs that mean something, with why',
        make: function () { return { title: 'Songs that remind me of you', items: [{ name: 'Tum Se Hi', artist: 'reminds me of our drives' }, { name: 'Perfect', artist: 'our first dance (in the kitchen)' }, { name: 'Ilahi', artist: 'that trip to the hills' }] }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Songs', 'list', { max: 10, item: [['name', 'Song', 'text'], ['artist', 'Why (or who sings it)', 'text', { tok: 1 }]], blank: { name: '', artist: '' }, add: '+ Add a song' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-pl');
        var head = el('div', 'myo-pl-h');
        head.appendChild(el('div', 'myo-pl-cv', '\u266b'));
        var ht = el('div');
        ht.appendChild(el('small', '', 'Playlist'));
        ht.appendChild(el('b', '', T(b.title)));
        head.appendChild(ht);
        w.appendChild(head);
        (b.items || []).filter(function (it) { return it && it.name; }).forEach(function (it, i) {
            var r = el('button', 'myo-pl-r');
            r.type = 'button';
            r.appendChild(el('span', 'n', String(i + 1)));
            var tx = el('span', 'tx');
            tx.appendChild(el('b', '', T(it.name)));
            if (it.artist) tx.appendChild(el('small', '', T(it.artist)));
            r.appendChild(tx);
            var eq = el('span', 'eq'); eq.appendChild(el('i')); eq.appendChild(el('i')); eq.appendChild(el('i'));
            r.appendChild(eq);
            if (ctx.mode === 'play') on(r, 'click', function () {
                Array.prototype.forEach.call(w.querySelectorAll('.myo-pl-r.on'), function (x) { if (x !== r) x.classList.remove('on'); });
                r.classList.toggle('on');
            });
            w.appendChild(r);
        });
        return w;
    });

    M.add('nowplaying', {
        cat: 'music', label: 'Now playing', icon: '\u25b6', bi: 'play-circle', desc: 'A now-playing card for your song',
        make: function () { return { song: 'Tum Se Hi', artist: 'Mohit Chauhan', slot: -1 }; },
        fields: [['song', 'Song', 'text'], ['artist', 'Artist', 'text'], ['slot', 'Cover photo (optional)', 'photo']]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-np');
        var cover = el('div', 'myo-np-cv');
        if (b.slot >= 0) cover.appendChild(U.photoBox(ctx, b.slot, 'myo-np-ph')); else cover.appendChild(el('span', '', '\u2665'));
        w.appendChild(cover);
        w.appendChild(el('div', 'myo-np-s', T(b.song)));
        w.appendChild(el('div', 'myo-np-a', T(b.artist)));
        var bar = el('div', 'myo-np-b'); bar.appendChild(el('i'));
        w.appendChild(bar);
        var tm = el('div', 'myo-np-tm'); tm.appendChild(el('span', '', '1:43')); tm.appendChild(el('span', '', '\u221e'));
        w.appendChild(tm);
        var ctl = el('div', 'myo-np-c');
        ['\u23ee', '\u275a\u275a', '\u23ed'].forEach(function (g, i) { ctl.appendChild(el('span', i === 1 ? 'pp' : '', g)); });
        w.appendChild(ctl);
        if (ctx.mode === 'play') on(ctl, 'click', function () { w.classList.toggle('is-paused'); });
        return w;
    });

    M.add('mappins', {
        fonts: ['hand'], cat: 'music', label: 'Map pins', icon: '\ud83d\udccd', bi: 'geo-alt', desc: 'Your places on a little map',
        make: function () { return { title: 'Our places', items: [{ name: 'First date', text: 'That tiny cafe where you spilled the coffee.' }, { name: 'The beach', text: 'Sunset, chai, and you singing badly.' }, { name: 'Home', text: 'Anywhere you are.' }] }; },
        fields: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Pins', 'list', { max: 6, item: [['name', 'Place', 'text', { tok: 1 }], ['text', 'The memory', 'text', { tok: 1 }]], blank: { name: '', text: '' }, add: '+ Add a pin' }]]
    }, function (b, ctx, T) {
        var w = el('div', 'myo-map');
        if (b.title) w.appendChild(el('h3', 'myo-h3', T(b.title)));
        var map = el('div', 'myo-map-m');
        var svg = svgN('svg', { viewBox: '0 0 300 200', preserveAspectRatio: 'none' });
        svgN('path', { d: 'M0 140 C60 120 80 160 140 150 S240 110 300 130', fill: 'none', stroke: 'rgba(80,140,200,.45)', 'stroke-width': '14', 'stroke-linecap': 'round' }, svg);
        svgN('path', { d: 'M20 30 L120 60 L210 40 L280 90', fill: 'none', stroke: 'rgba(0,0,0,.12)', 'stroke-width': '5', 'stroke-dasharray': '2 8', 'stroke-linecap': 'round' }, svg);
        map.appendChild(svg);
        var note = el('div', 'myo-map-note');
        var spots = [[18, 30], [62, 22], [40, 62], [80, 55], [25, 78], [70, 82]];
        var items = (b.items || []).filter(function (it) { return it && it.name; });
        items.forEach(function (it, i) {
            var p = el('button', 'myo-map-p');
            p.type = 'button';
            p.style.left = spots[i % 6][0] + '%'; p.style.top = spots[i % 6][1] + '%';
            p.appendChild(el('span', 'pin', '\ud83d\udccd'));
            p.appendChild(el('span', 'nm', T(it.name)));
            function show() {
                note.textContent = '';
                note.appendChild(el('b', '', T(it.name)));
                note.appendChild(document.createTextNode(' \u2014 ' + T(it.text)));
                Array.prototype.forEach.call(map.querySelectorAll('.myo-map-p'), function (x) { x.classList.toggle('on', x === p); });
            }
            if (ctx.mode === 'play') on(p, 'click', show);
            map.appendChild(p);
            if (i === 0) show();
        });
        w.appendChild(map);
        w.appendChild(note);
        return w;
    });
})(window);
