/*
 * 3D Museum: the editor, used by the builder (views/public/gifts/museum-3d.php)
 * and the edit link (manage.php). It holds the whole gift as one payload and
 * repaints the real museum running in the preview frame:
 *
 *   frame -> parent  {type:'museum-ready'}
 *   parent -> frame  {type:'museum-live', payload, photos, names, hall}
 *
 * Words save through opt.onChange (debounced). Photos upload straight away into
 * the lowest free slot, shrunk on the phone first so 100 of them stay quick.
 */
(function (w, d) {
    'use strict';

    var THEMES = [
        { key: 'gallery', name: 'Modern Gallery', a: '#F3EFE8', b: '#2F3B46', c: '#B08D57' },
        { key: 'royal', name: 'Royal Palace', a: '#6E1B2A', b: '#C9A24B', c: '#2A0A12' },
        { key: 'midnight', name: 'Midnight Stars', a: '#141A2E', b: '#D8BC78', c: '#2B3560' },
        { key: 'blush', name: 'Rose Blush', a: '#F8E4E0', b: '#C98B7B', c: '#FFFFFF' },
        { key: 'garden', name: 'Garden House', a: '#E4EADB', b: '#3F5D49', c: '#A98B66' }
    ];
    var SKIN = ['#F6D3B3', '#E8B48C', '#CF9468', '#A86F47', '#7C4E31'];
    var HAIR = [['short', 'Short'], ['side', 'Side part'], ['curly', 'Curly'], ['long', 'Long'], ['bun', 'Bun'], ['pony', 'Ponytail'], ['braid', 'Braid'], ['safa', 'Safa']];
    var HAIR_COL = ['#1E1612', '#3A2418', '#6A3E21', '#A9743C', '#6B6B70'];
    var OUTFIT = [['casual', 'Casual'], ['kurta', 'Kurta'], ['suit', 'Suit'], ['sherwani', 'Sherwani'], ['dress', 'Dress'], ['saree', 'Saree'], ['lehenga', 'Lehenga']];
    var LOOKS = [
        ['Bride', { hair: 'bun', outfit: 'lehenga', top: '#D6365F', bottom: '#B3123A', kid: false, specs: false }],
        ['Groom', { hair: 'safa', outfit: 'sherwani', top: '#C9962F', bottom: '#F4EFE6', kid: false, specs: false }],
        ['Maa', { hair: 'bun', hairColor: '#6B6B70', outfit: 'saree', top: '#2F7F86', bottom: '#2F7F86', kid: false, specs: true }],
        ['Papa', { hair: 'short', hairColor: '#6B6B70', outfit: 'kurta', top: '#3E6A5F', bottom: '#F4EFE6', kid: false, specs: true }],
        ['Best friend', { hair: 'curly', outfit: 'casual', top: '#E8A43A', bottom: '#2F3C63', kid: false, specs: false }],
        ['Little one', { hair: 'pony', outfit: 'dress', top: '#E8A43A', bottom: '#2F3C63', kid: true, specs: false }]
    ];
    var COLORS = ['#D6365F', '#E2725B', '#E8A43A', '#3E6A5F', '#2F7F86', '#2F3C63', '#6C4AB6', '#2A2A33', '#F4EFE6', '#8A5A3C'];
    var IDEAS = ['How We Began', 'Our Shaadi', 'Our Trips', 'Birthdays', 'Family', 'Just Us', 'College Days'];

    /* Starting visitors for each "who is it for". A is them (their name), B is you. The cast
       only follows the pick while nobody has changed it; after that the two stay independent. */
    var CAST_A = { hair: 'long', outfit: 'dress', top: '#D6365F', bottom: '#2F3C63', skin: '#E8B48C', hairColor: '#1E1612' };
    var CAST_B = { hair: 'short', outfit: 'casual', top: '#3E6A5F', bottom: '#2A2A33', skin: '#CF9468', hairColor: '#1E1612' };
    var FAMILY_EXTRA = [
        { skin: '#CF9468', hair: 'bun', hairColor: '#6B6B70', outfit: 'saree', top: '#2F7F86', bottom: '#2F7F86', specs: true, kid: false, name: '' },
        { skin: '#E8B48C', hair: 'pony', hairColor: '#1E1612', outfit: 'dress', top: '#E8A43A', bottom: '#2F3C63', specs: false, kid: true, name: '' }
    ];
    var FRIEND_EXTRA = [
        { skin: '#CF9468', hair: 'curly', hairColor: '#1E1612', outfit: 'casual', top: '#E8A43A', bottom: '#2F3C63', specs: false, kid: false, name: '' },
        { skin: '#E8B48C', hair: 'pony', hairColor: '#3A2418', outfit: 'casual', top: '#6C4AB6', bottom: '#2A2A33', specs: false, kid: false, name: '' }
    ];
    var CASTS = {
        partner: { mode: 'couple', a: CAST_A, b: CAST_B, extra: [] },
        family: { mode: 'group', a: CAST_A, b: CAST_B, extra: FAMILY_EXTRA },
        bro: { mode: 'couple', a: { hair: 'side', outfit: 'casual', top: '#2F7F86', bottom: '#2A2A33', skin: '#E8B48C', hairColor: '#1E1612' }, b: CAST_B, extra: [] },
        bestie: { mode: 'couple', a: CAST_A, b: { hair: 'pony', outfit: 'casual', top: '#6C4AB6', bottom: '#2F3C63', skin: '#CF9468', hairColor: '#3A2418' }, extra: [] },
        friends: { mode: 'group', a: CAST_A, b: CAST_B, extra: FRIEND_EXTRA }
    };
    function lookSig(p) {
        p = p || {};
        return ['hair', 'outfit', 'top', 'bottom', 'skin', 'hairColor'].map(function (k) { return String(p[k] || '').toLowerCase(); }).join(',') + (p.specs ? ',g' : '') + (p.kid ? ',k' : '');
    }
    /** What the buyer can see of a cast, names left out. */
    function castSig(c) {
        var m = c.mode === 'solo' || c.mode === 'group' ? c.mode : 'couple';
        return [m, lookSig(c.a), m === 'solo' ? '' : lookSig(c.b), m === 'group' ? (c.extra || []).map(lookSig).join(';') : ''].join('|');
    }

    function $(id) { return d.getElementById(id); }
    function el(tag, cls, text) {
        var n = d.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }
    function ico(name) { var i = el('i', 'bi bi-' + name); i.setAttribute('aria-hidden', 'true'); return i; }
    function btn(cls, label, fn, icon) {
        var b = el('button', cls);
        b.type = 'button';
        if (icon) b.appendChild(ico(icon));
        if (label) b.appendChild(d.createTextNode(label));
        b.addEventListener('click', fn);
        return b;
    }
    function clone(o) { return JSON.parse(JSON.stringify(o)); }

    /** Under 1600px on the long edge, and its shape, measured here. */
    function shrink(file) {
        return new Promise(function (resolve) {
            var url = URL.createObjectURL(file), im = new Image();
            im.onload = function () {
                var iw = im.naturalWidth, ih = im.naturalHeight, a = Math.round(iw / ih * 1000) / 1000, scale = Math.min(1, 1600 / Math.max(iw, ih));
                if (scale === 1 && file.size < 1400000 && /jpeg|webp|png/.test(file.type)) { URL.revokeObjectURL(url); resolve({ blob: file, a: a }); return; }
                var c = d.createElement('canvas');
                c.width = Math.round(iw * scale); c.height = Math.round(ih * scale);
                c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
                URL.revokeObjectURL(url);
                c.toBlob(function (b) {
                    if (!b) { resolve({ blob: file, a: a }); return; }
                    b.name = 'photo.jpg';
                    resolve({ blob: b, a: a });
                }, 'image/jpeg', 0.86);
            };
            im.onerror = function () { URL.revokeObjectURL(url); resolve({ blob: file, a: 0 }); };
            im.src = url;
        });
    }

    function mount(opt) {
        var startP = opt.payload && opt.payload.halls ? clone(opt.payload) : null;
        var P = startP || {
            v: 1, theme: 'gallery', title: '', welcome: '', letter: '', music: 'rf-slow-bloom',
            cast: { mode: 'couple', a: {}, b: {}, extra: [] },
            halls: [{ title: 'How We Began', sub: '', photos: [] }]
        };
        P.cast = P.cast || { mode: 'couple', a: {}, b: {} };
        P.cast.a = P.cast.a || {}; P.cast.b = P.cast.b || {}; P.cast.extra = P.cast.extra || [];
        ['hair', 'outfit', 'top', 'bottom', 'skin', 'hairColor'].forEach(function (k) {
            if (!P.cast.a[k]) P.cast.a[k] = CAST_A[k];
            if (!P.cast.b[k]) P.cast.b[k] = CAST_B[k];
        });
        // Who it is for (2026-12-19): partner = no key, exactly as every museum before.
        var RELS = {};
        try { RELS = JSON.parse(($('mueRelData') || {}).textContent || '{}') || {}; } catch (e) { RELS = {}; }
        var rel = RELS[P.relation] ? P.relation : 'partner';
        if (rel === 'partner') delete P.relation;
        var urls = {}, names = { to: (opt.names && opt.names.to) || '', from: (opt.names && opt.names.from) || '' };
        Object.keys(opt.photoUrls || {}).forEach(function (k) { urls[k] = opt.photoUrls[k]; });
        // A new session (Instagram's browser) can bring rows back from this phone without the
        // uploads behind them. Drop those rows so they are never counted or sold empty (2026-12-07).
        var lost = 0;
        P.halls.forEach(function (g) {
            g.photos = (g.photos || []).filter(function (r) { var ok = r && r.s != null && urls[r.s]; if (!ok) lost++; return ok; });
        });
        var pendingSlots = {}, active = 0, queue = [], frameReady = false, saveT = 0, liveT = 0, audio = null, openSheet = null;
        var MAX = opt.maxPhotos || 100, MAX_HALLS = opt.maxHalls || 6, MAX_PER = opt.maxPerHall || 40;

        /* ---------------- state out ---------------- */

        function clean() {
            var o = clone(P);
            o.halls.forEach(function (h) {
                h.photos = h.photos.filter(function (r) { return !r.busy && r.s != null; }).map(function (r) { return { s: r.s, c: r.c || '', d: r.d || '', a: r.a || 0 }; });
            });
            return o;
        }
        function total() { return P.halls.reduce(function (n, h) { return n + h.photos.length; }, 0); }
        function done() { return P.halls.reduce(function (n, h) { return n + h.photos.filter(function (r) { return !r.busy; }).length; }, 0); }

        /** What the preview should play: their upload if there is one, else the picked track. */
        function currentSong() {
            var up = {};
            if (w.DilSeGiftApplySong) w.DilSeGiftApplySong(up);
            if (up.song_url) return { url: up.song_url, title: up.song_title || 'Your song', own: true };
            if (opt.ownSong) return opt.ownSong;
            var pick = (opt.songs || []).filter(function (x) { return x.key === P.music; })[0];
            return pick ? { url: pick.url, title: pick.title } : { url: '', title: '' };
        }
        function sendLive(hall) {
            var f = opt.frame;
            if (!f || !f.contentWindow || !frameReady) return;
            try {
                f.contentWindow.postMessage({ type: 'museum-live', payload: clean(), photos: urls, names: names, song: currentSong(), hall: hall == null ? null : hall,
                    relHalls: rel !== 'partner' && RELS[rel] ? RELS[rel].halls : null }, location.origin);
            } catch (e) {}
        }
        var ownBox = $('giftSongOwn');
        if (ownBox && 'MutationObserver' in w) {
            new MutationObserver(function () { sendLive(); }).observe(ownBox, { attributes: true, attributeFilter: ['class'] });
        }
        function changed(now) {
            clearTimeout(liveT);
            liveT = setTimeout(sendLive, now ? 60 : 420);
            clearTimeout(saveT);
            saveT = setTimeout(function () {
                if (!opt.onChange) return;
                // background save: the phone kills it when the buyer opens the photo picker or switches app.
                // Checkout sends the live payload, so a lost save costs nothing — just don't let it throw.
                var pr = opt.onChange(clean(), names);
                if (pr && pr.catch) pr.catch(function () {});
            }, 900);
            var c = $('mueCount'); if (c) c.textContent = String(done());
        }
        w.addEventListener('message', function (e) {
            if (e.origin !== location.origin || !e.data || e.data.type !== 'museum-ready') return;
            frameReady = true;
            sendLive();
        });

        /* ---------------- plain fields ---------------- */

        function bindText(id, get, set) {
            var i = $(id);
            if (!i) return;
            i.value = get();
            i.addEventListener('input', function () { set(i.value); changed(); });
        }
        bindText('muTo', function () { return names.to; }, function (v) { names.to = v.trim(); });
        bindText('muFrom', function () { return names.from; }, function (v) { names.from = v.trim(); });
        bindText('muTitle', function () { return P.title === 'The Museum of {{NAME}}' ? '' : (P.title || ''); }, function (v) { P.title = v; });
        bindText('muWelcome', function () { return P.welcome || ''; }, function (v) { P.welcome = v; });
        bindText('muLetterText', function () { return P.letter || ''; }, function (v) { P.letter = v; });
        var mx = $('mueMax'); if (mx) mx.textContent = String(MAX);

        /* ---------------- floors and photos ---------------- */

        function freeSlot() {
            var used = {};
            P.halls.forEach(function (h) { h.photos.forEach(function (r) { if (r.s != null) used[r.s] = 1; }); });
            for (var i = 0; i < MAX; i++) if (!used[i] && !pendingSlots[i]) return i;
            return -1;
        }
        function photoError(msg) {
            var e = $('muePhotoError');
            if (!e) return;
            e.textContent = msg || ''; e.hidden = !msg;
        }
        function pump() {
            while (active < 2 && queue.length) {
                (function (job) {
                    active++;
                    shrink(job.file).then(function (r) {
                        job.row.a = r.a;
                        return opt.upload(r.blob, job.row.s);
                    }).then(function (res) {
                        URL.revokeObjectURL(job.row.url);
                        delete job.row.url;
                        delete job.row.busy;
                        delete pendingSlots[job.row.s];
                        urls[job.row.s] = res.url;
                    }).catch(function (err) {
                        delete pendingSlots[job.row.s];
                        P.halls.forEach(function (h) { h.photos = h.photos.filter(function (x) { return x !== job.row; }); });
                        photoError(typeof err === 'string' ? err : 'One photo did not upload. Try it again.');
                    }).then(function () {
                        active--;
                        paintHalls();
                        changed(true);
                        pump();
                    });
                })(queue.shift());
            }
        }
        function addFiles(hallIdx, files) {
            photoError('');
            var hall = P.halls[hallIdx], list = Array.prototype.slice.call(files);
            var skipped = 0;
            list.forEach(function (file) {
                if (hall.photos.length >= MAX_PER) { skipped++; return; }
                var slot = freeSlot();
                if (slot < 0) { skipped++; return; }
                pendingSlots[slot] = 1;
                var row = { s: slot, c: '', d: '', a: 0, busy: 1, url: URL.createObjectURL(file) };
                hall.photos.push(row);
                queue.push({ file: file, row: row });
            });
            if (skipped) photoError(skipped + (skipped === 1 ? ' photo' : ' photos') + ' left out. A floor holds ' + MAX_PER + ' and the museum ' + MAX + '.');
            paintHalls();
            pump();
        }
        function dropRow(hallIdx, row) {
            P.halls[hallIdx].photos = P.halls[hallIdx].photos.filter(function (r) { return r !== row; });
            if (row.s != null && !row.busy) {
                var p = opt.remove && opt.remove(row.s);
                if (p && p.catch) p.catch(function () {});
                delete urls[row.s];
            }
        }

        function paintHalls() {
            var box = $('mueHalls');
            if (!box) return;
            box.innerHTML = '';
            P.halls.forEach(function (hall, i) { box.appendChild(hallCard(hall, i)); });
            var add = $('mueAddHall'); if (add) add.hidden = P.halls.length >= MAX_HALLS;
            var c = $('mueCount'); if (c) c.textContent = String(done());
        }

        function hallCard(hall, i) {
            var card = el('section', 'mue-hall');
            var head = el('div', 'mue-hall-h');
            head.appendChild(el('span', 'mue-lvl', 'L' + (i + 1)));
            var title = el('input', 'mue-hall-t');
            title.type = 'text'; title.maxLength = 40; title.value = hall.title || ''; title.placeholder = 'Floor name, e.g. Our Trips';
            title.setAttribute('aria-label', 'Floor ' + (i + 1) + ' name');
            title.addEventListener('input', function () { hall.title = title.value; changed(); });
            title.addEventListener('focus', function () { sendLive(i); });
            head.appendChild(title);
            if (i > 0) head.appendChild(btn('mue-mini', '', function () { var t = P.halls[i - 1]; P.halls[i - 1] = hall; P.halls[i] = t; paintHalls(); changed(true); }, 'arrow-up'));
            if (i < P.halls.length - 1) head.appendChild(btn('mue-mini', '', function () { var t = P.halls[i + 1]; P.halls[i + 1] = hall; P.halls[i] = t; paintHalls(); changed(true); }, 'arrow-down'));
            if (P.halls.length > 1) {
                head.appendChild(btn('mue-mini', '', function () {
                    if (hall.photos.length && !w.confirm('Remove this floor and its ' + hall.photos.length + ' photos?')) return;
                    hall.photos.slice().forEach(function (r) { dropRow(i, r); });
                    P.halls.splice(i, 1);
                    paintHalls();
                    changed(true);
                }, 'trash3'));
            }
            card.appendChild(head);

            if (!hall.title) {
                var ideas = el('div', 'mue-ideas');
                (RELS[rel] && RELS[rel].ideas || IDEAS).forEach(function (t) { ideas.appendChild(btn('', t, function () { hall.title = t; paintHalls(); changed(true); })); });
                card.appendChild(ideas);
            }

            var grid = el('div', 'mue-grid');
            hall.photos.forEach(function (row) {
                var t = el('button', 'mue-th' + (row.busy ? ' is-busy' : ''));
                t.type = 'button';
                var im = el('img');
                im.alt = row.c || 'Photo'; im.loading = 'lazy';
                im.src = row.url || urls[row.s] || '';
                t.appendChild(im);
                if (row.c) t.appendChild(ico('chat-square-text-fill'));
                t.addEventListener('click', function () { if (!row.busy) showSheet(hall, row); });
                grid.appendChild(t);
            });
            var pick = el('label', 'mue-add');
            pick.appendChild(ico('plus-lg'));
            pick.appendChild(el('span', '', 'Add photos'));
            var inp = el('input');
            inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.hidden = true;
            inp.addEventListener('change', function () { if (inp.files.length) addFiles(i, inp.files); inp.value = ''; });
            pick.appendChild(inp);
            grid.appendChild(pick);
            card.appendChild(grid);
            return card;
        }
        var addHall = $('mueAddHall');
        if (addHall) addHall.addEventListener('click', function () {
            if (P.halls.length >= MAX_HALLS) return;
            P.halls.push({ title: '', sub: '', photos: [] });
            paintHalls();
            changed(true);
        });

        /* one photo: caption, date, where it hangs */
        function showSheet(hall, row) {
            closeSheet();
            var wrap = el('div', 'mue-sheet'), box = el('div', 'mue-sheet-b'), hallIdx = P.halls.indexOf(hall);
            var im = el('img'); im.src = urls[row.s] || ''; im.alt = '';
            box.appendChild(im);
            var cap = el('input'); cap.type = 'text'; cap.maxLength = 90; cap.value = row.c || ''; cap.placeholder = 'A line about this photo';
            cap.addEventListener('input', function () { row.c = cap.value; changed(); });
            var date = el('input'); date.type = 'text'; date.maxLength = 40; date.value = row.d || ''; date.placeholder = 'When? e.g. March 2023';
            date.addEventListener('input', function () { row.d = date.value; changed(); });
            var lab1 = el('label', '', 'Caption'), lab2 = el('label', '', 'Date');
            lab1.appendChild(cap); lab2.appendChild(date);
            box.appendChild(lab1); box.appendChild(lab2);

            var move = el('div', 'mue-move');
            move.appendChild(btn('mue-mini', 'Earlier', function () {
                var a = hall.photos, k = a.indexOf(row);
                if (k > 0) { a.splice(k, 1); a.splice(k - 1, 0, row); paintHalls(); changed(true); }
            }, 'chevron-left'));
            move.appendChild(btn('mue-mini', 'Later', function () {
                var a = hall.photos, k = a.indexOf(row);
                if (k < a.length - 1) { a.splice(k, 1); a.splice(k + 1, 0, row); paintHalls(); changed(true); }
            }, 'chevron-right'));
            if (P.halls.length > 1) {
                var sel = el('select');
                sel.setAttribute('aria-label', 'Move to floor');
                P.halls.forEach(function (h, i) {
                    var o = el('option', '', 'L' + (i + 1) + ' ' + (h.title || 'Floor ' + (i + 1)));
                    o.value = i; if (i === hallIdx) o.selected = true;
                    sel.appendChild(o);
                });
                sel.addEventListener('change', function () {
                    var to = P.halls[+sel.value];
                    if (to.photos.length >= MAX_PER) { photoError('That floor is full.'); return; }
                    hall.photos = hall.photos.filter(function (r) { return r !== row; });
                    to.photos.push(row);
                    hall = to;
                    paintHalls();
                    changed(true);
                });
                move.appendChild(sel);
            }
            box.appendChild(move);

            var foot = el('div', 'mue-sheet-f');
            foot.appendChild(btn('mue-del', 'Remove', function () {
                dropRow(P.halls.indexOf(hall), row);
                closeSheet(); paintHalls(); changed(true);
            }, 'trash3'));
            foot.appendChild(btn('mue-ok', 'Done', function () { closeSheet(); paintHalls(); }));
            box.appendChild(foot);
            wrap.appendChild(box);
            wrap.addEventListener('click', function (e) { if (e.target === wrap) { closeSheet(); paintHalls(); } });
            d.body.appendChild(wrap);
            openSheet = wrap;
            sendLive(P.halls.indexOf(hall));
        }
        function closeSheet() { if (openSheet) { openSheet.remove(); openSheet = null; } }

        /* ---------------- look ---------------- */

        function paintThemes() {
            var box = $('mueThemes');
            if (!box) return;
            box.innerHTML = '';
            THEMES.forEach(function (t) {
                var b = btn('mue-theme' + (P.theme === t.key ? ' is-on' : ''), '', function () { P.theme = t.key; paintThemes(); changed(true); });
                var sw = el('span', 'mue-swatch');
                sw.style.background = 'linear-gradient(120deg,' + t.a + ' 0 56%,' + t.b + ' 56% 80%,' + t.c + ' 80%)';
                b.appendChild(sw);
                b.appendChild(el('b', '', t.name));
                box.appendChild(b);
            });
        }

        /* ---------------- the visitors ---------------- */

        function chips(list, cur, fn) {
            var row = el('div', 'mue-chips');
            list.forEach(function (o) {
                row.appendChild(btn(cur === o[0] ? 'is-on' : '', o[1], function () { fn(o[0]); }));
            });
            return row;
        }
        function dots(list, cur, fn) {
            var row = el('div', 'mue-dots');
            list.forEach(function (c) {
                var b = btn(cur.toLowerCase() === c.toLowerCase() ? 'is-on' : '', '', function () { fn(c); });
                b.style.background = c;
                b.setAttribute('aria-label', 'Colour ' + c);
                row.appendChild(b);
            });
            return row;
        }
        function line(label, node) {
            var r = el('div', 'mue-opt');
            r.appendChild(el('span', '', label));
            r.appendChild(node);
            return r;
        }
        function personCard(p, label, onRemove) {
            var card = el('section', 'mue-person');
            var head = el('h4', '', label);
            if (onRemove) head.appendChild(btn('mue-mini', '', onRemove, 'trash3'));
            card.appendChild(head);
            var set = function (k, v) { p[k] = v; paintCast(); changed(true); };
            var ready = el('div', 'mue-chips mue-looks');
            LOOKS.forEach(function (l) {
                ready.appendChild(btn('', l[0], function () {
                    Object.keys(l[1]).forEach(function (k) { p[k] = l[1][k]; });
                    paintCast(); changed(true);
                }));
            });
            card.appendChild(line('Ready look', ready));
            var nm = el('input');
            nm.type = 'text'; nm.maxLength = 24; nm.value = p.name || ''; nm.placeholder = label === 'First visitor' || label === 'The visitor' ? 'Uses their name' : (label === 'Second visitor' ? 'Uses your name' : 'e.g. Maa');
            nm.addEventListener('input', function () { p.name = nm.value; changed(); });
            card.appendChild(line('Name tag', nm));
            card.appendChild(line('Skin', dots(SKIN, p.skin, function (v) { set('skin', v); })));
            card.appendChild(line('Hair', chips(HAIR, p.hair, function (v) { set('hair', v); })));
            card.appendChild(line('Hair colour', dots(HAIR_COL, p.hairColor, function (v) { set('hairColor', v); })));
            card.appendChild(line('Wearing', chips(OUTFIT, p.outfit, function (v) { set('outfit', v); })));
            card.appendChild(line('Top', dots(COLORS, p.top, function (v) { set('top', v); })));
            card.appendChild(line(p.outfit === 'saree' || p.outfit === 'lehenga' ? 'Skirt' : 'Bottom', dots(COLORS, p.bottom, function (v) { set('bottom', v); })));
            var opts = el('div', 'mue-checks');
            [['specs', 'Glasses'], ['kid', 'Child size']].forEach(function (o) {
                var lab = el('label', 'mue-check'), cb = el('input');
                cb.type = 'checkbox'; cb.checked = !!p[o[0]];
                cb.addEventListener('change', function () { set(o[0], cb.checked); });
                lab.appendChild(cb); lab.appendChild(d.createTextNode(' ' + o[1]));
                opts.appendChild(lab);
            });
            card.appendChild(opts);
            return card;
        }
        function paintCast() {
            var box = $('mueCast'), m = P.cast.mode === 'solo' || P.cast.mode === 'group' ? P.cast.mode : 'couple';
            if (!box) return;
            box.innerHTML = '';
            Array.prototype.forEach.call($('mueMode').children, function (b) { b.classList.toggle('is-on', b.getAttribute('data-mode') === m); });
            box.appendChild(personCard(P.cast.a, m === 'solo' ? 'The visitor' : 'First visitor'));
            if (m !== 'solo') box.appendChild(personCard(P.cast.b, 'Second visitor'));
            if (m === 'group') {
                P.cast.extra.forEach(function (p, i) {
                    box.appendChild(personCard(p, 'Visitor ' + (i + 3), function () { P.cast.extra.splice(i, 1); paintCast(); changed(true); }));
                });
                if (P.cast.extra.length < 3) {
                    box.appendChild(btn('mue-addhall', 'Add another visitor', function () {
                        P.cast.extra.push({ skin: '#E8B48C', hair: 'short', hairColor: '#1E1612', outfit: 'casual', top: '#E8A43A', bottom: '#2F3C63', specs: false, kid: false, name: '' });
                        paintCast(); changed(true);
                    }, 'plus-lg'));
                }
            }
        }
        var mode = $('mueMode');
        if (mode) mode.addEventListener('click', function (e) {
            var b = e.target.closest('button[data-mode]');
            if (!b) return;
            P.cast.mode = b.getAttribute('data-mode');
            if (P.cast.mode === 'group' && !P.cast.extra.length) {
                P.cast.extra = clone(rel === 'friends' || rel === 'bro' || rel === 'bestie' ? FRIEND_EXTRA : FAMILY_EXTRA);
            }
            paintCast();
            changed(true);
        });

        /* ---------------- who is it for ---------------- */

        var FRIEND = { bro: 1, bestie: 1, friends: 1 };
        function sameText(a, b) { return String(a || '').replace(/\r\n/g, '\n').trim() === String(b || '').replace(/\r\n/g, '\n').trim(); }
        function paintRel() {
            var box = $('mueRel');
            if (box) Array.prototype.forEach.call(box.querySelectorAll('.mue-rel'), function (b) {
                var r = b.getAttribute('data-rel');
                var on = b.hasAttribute('data-friend') ? r === rel : (r === 'friends' ? !!FRIEND[rel] : r === rel);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            var sub = $('mueRelFriend'); if (sub) sub.hidden = !FRIEND[rel];
            var wi = $('muWelcome'); if (wi && RELS[rel]) wi.placeholder = RELS[rel].welcome;
        }
        /** Swap whatever still shows the old pick's sample (or is empty) for the new one's; their own words stay. */
        function setRelation(next) {
            if (!RELS[next] || !RELS[rel] || next === rel) return;
            var was = RELS[rel], now = RELS[next];
            if (sameText(P.welcome, '') || sameText(P.welcome, was.welcome)) P.welcome = now.welcome;
            if (sameText(P.letter, '') || sameText(P.letter, was.letter)) P.letter = now.letter;
            P.halls.forEach(function (h, i) {
                var o = was.halls[i], n = now.halls[i];
                if (!o || !n) return;
                if (sameText(h.title, o.title)) h.title = n.title;
                if (h.sub && sameText(h.sub, o.sub)) h.sub = n.sub;
            });
            if (castSig(P.cast) === castSig(CASTS[rel] || CASTS.partner)) {
                var c = clone(CASTS[next] || CASTS.partner), old = P.cast;
                c.a.name = old.a.name || ''; c.b.name = old.b.name || '';
                c.a.specs = !!c.a.specs; c.a.kid = !!c.a.kid; c.b.specs = !!c.b.specs; c.b.kid = !!c.b.kid;
                c.extra.forEach(function (p, i) { p.name = (old.extra[i] && old.extra[i].name) || ''; });
                P.cast = c;
            }
            rel = next;
            if (rel === 'partner') delete P.relation; else P.relation = rel;
            var wi = $('muWelcome'); if (wi) wi.value = P.welcome || '';
            var li = $('muLetterText'); if (li) li.value = P.letter || '';
            paintRel(); paintHalls(); paintCast(); changed(true);
        }
        var relBox = $('mueRel');
        if (relBox) relBox.addEventListener('click', function (e) {
            var b = e.target.closest('.mue-rel');
            if (!b) return;
            var next = b.getAttribute('data-rel');
            // the big Friends card keeps whichever friend is already picked
            if (!b.hasAttribute('data-friend') && next === 'friends' && FRIEND[rel]) return;
            setRelation(next);
        });

        /* ---------------- music ---------------- */

        function paintSongs() {
            var box = $('mueSongs');
            if (!box) return;
            box.innerHTML = '';
            (opt.songs || []).forEach(function (s) {
                var row = el('div', 'mue-song' + (P.music === s.key ? ' is-on' : ''));
                row.appendChild(btn('mue-song-pick', s.title, function () { P.music = s.key; paintSongs(); changed(true); }));
                var play = btn('mue-mini', '', function () { listen(s); }, 'play-fill');
                play.setAttribute('aria-label', 'Listen to ' + s.title);
                play.setAttribute('data-song', s.key);
                row.appendChild(play);
                box.appendChild(row);
            });
            paintPlay();
        }

        /* Listen buttons show what is happening: loading → playing (pause icon) → stopped.
           They used to stay a play icon either way, so a buyer could not tell it was
           playing — in our iOS app with the phone on silent, nothing at all (2026-12-10). */
        var playKey = null, playLoading = false, silentHinted = false;
        function songNote(msg) {
            var box = $('mueSongs');
            if (!box) return;
            var n = box.parentNode.querySelector('.mue-song-note');
            if (!n) { n = el('p', 'mue-song-note'); n.setAttribute('role', 'status'); box.parentNode.insertBefore(n, box.nextSibling); }
            n.textContent = msg || '';
            n.hidden = !msg;
        }
        function listen(s) {
            if (!audio) {
                audio = new Audio();
                audio.preload = 'none';
                ['playing', 'waiting', 'pause', 'ended', 'error'].forEach(function (ev) {
                    audio.addEventListener(ev, function (e) {
                        playLoading = e.type === 'waiting';
                        if (e.type === 'error') { playKey = null; songNote('That sample would not play. Tap it again.'); }
                        if (e.type === 'playing' && !silentHinted && d.documentElement.classList.contains('dsc-app') && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
                            silentHinted = true; // app web views go quiet on the silent switch, Safari does not
                            songNote('Playing. No sound? Your phone may be on silent.');
                        }
                        paintPlay();
                    });
                });
            }
            if (playKey === s.key && !audio.paused) { audio.pause(); return; }
            playKey = s.key;
            playLoading = true;
            audio.src = s.url;
            paintPlay();
            var pr = audio.play();
            if (pr && pr.catch) pr.catch(function (e) {
                if (e && e.name === 'AbortError') return; // a newer tap took over
                playKey = null; playLoading = false; paintPlay();
                songNote('That sample would not play. Tap it again.');
            });
        }
        function paintPlay() {
            var box = $('mueSongs');
            if (!box) return;
            Array.prototype.forEach.call(box.querySelectorAll('[data-song]'), function (b) {
                var mine = b.getAttribute('data-song') === playKey && audio && !audio.paused;
                var load = mine && playLoading;
                b.classList.toggle('is-playing', !!mine && !load);
                b.classList.toggle('is-loading', !!load);
                b.setAttribute('aria-pressed', mine ? 'true' : 'false');
                var i = b.querySelector('i');
                if (i) i.className = 'bi ' + (load ? 'bi-arrow-repeat' : (mine ? 'bi-pause-fill' : 'bi-play-fill'));
            });
        }

        // Opening a step walks the preview to something it changes.
        d.addEventListener('toggle', function (e) {
            var t = e.target;
            if (!t || !t.getAttribute || t.getAttribute('data-mu-step') !== 'letter' || !t.open) return;
            if (audio) audio.pause();
        }, true);

        paintHalls(); paintThemes(); paintCast(); paintSongs(); paintRel();

        return {
            getPayload: clean,
            getPhotoUrls: function () {
                var result = {};
                clean().halls.forEach(function (g) {
                    g.photos.forEach(function (row) {
                        if (urls[row.s]) result[row.s] = urls[row.s];
                    });
                });
                return result;
            },
            getNames: function () { return { to: names.to, from: names.from }; },
            setNames: function (n) { names = n; changed(); },
            photoCount: done,
            lostPhotos: function () { return lost; },
            busy: function () { return active > 0 || queue.length > 0; },
            urls: function () { return urls; },
            refresh: function () { sendLive(); },
            playEntrance: function () {
                var f = opt.frame;
                if (f && f.contentWindow) f.contentWindow.postMessage({ type: 'museum-intro' }, location.origin);
            },
            markReady: function () { frameReady = true; sendLive(); },
            focusStep: function (key, inputId) {
                var st = d.querySelector('[data-mu-step="' + key + '"]');
                if (!st) return;
                st.open = true;
                st.scrollIntoView({ behavior: 'smooth', block: 'start' });
                if (inputId && $(inputId)) setTimeout(function () { $(inputId).focus(); }, 250);
            }
        };
    }

    w.MuseumEditor = { mount: mount };
})(window, document);
