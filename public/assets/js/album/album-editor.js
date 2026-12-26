/*
 * 3D Photo Album: the editor, used by the builder (views/public/gifts/album-3d.php)
 * and the edit link (manage.php). It holds the whole gift as one payload and
 * repaints the real album running in the preview frame:
 *
 *   frame -> parent  {type:'album-ready'}
 *   parent -> frame  {type:'album-live', payload, photos, names, song, chapter, page}
 *
 * Words save through opt.onChange (debounced). Photos upload straight away into
 * the lowest free slot, shrunk on the phone first. Same shape as the 3D Museum
 * editor (assets/js/museum/museum-editor.js), with chapters for halls.
 */
(function (w, d) {
    'use strict';

    var THEMES = [
        { key: 'leather', name: 'Classic Leather', a: '#5B2F1F', b: '#EBCB84', c: '#F7F0E3' },
        { key: 'rose', name: 'Rose Velvet', a: '#D58C93', b: '#FFF3E8', c: '#FFF7F4' },
        { key: 'midnight', name: 'Midnight Blue', a: '#1B2448', b: '#EAD49C', c: '#1F2644' },
        { key: 'vintage', name: 'Vintage Black Pages', a: '#2F2A26', b: '#DCC38D', c: '#262320' },
        { key: 'wedding', name: 'Wedding Red', a: '#7A1630', b: '#F1D07E', c: '#FFFBF1' }
    ];
    var STYLES = [['corners', 'Photo corners'], ['polaroid', 'Polaroids'], ['tape', 'Washi tape']];
    var IDEAS = ['How We Began', 'Our Trips', 'Our Wedding', 'Birthdays', 'Family', 'Just Us', 'College Days', 'Little Moments'];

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
        var P = opt.payload && opt.payload.chapters ? clone(opt.payload) : {
            v: 1, theme: 'leather', style: 'corners', title: '', welcome: '', letter: '', music: 'rf-slow-bloom',
            chapters: [{ title: 'How We Began', sub: '', photos: [] }]
        };
        var urls = {}, names = { to: (opt.names && opt.names.to) || '', from: (opt.names && opt.names.from) || '' };
        Object.keys(opt.photoUrls || {}).forEach(function (k) { urls[k] = opt.photoUrls[k]; });
        // A new session (Instagram's browser) can bring rows back from this phone without the
        // uploads behind them. Drop those rows so they are never counted or sold empty (2026-12-07).
        var lost = 0;
        P.chapters.forEach(function (g) {
            g.photos = (g.photos || []).filter(function (r) { var ok = r && r.s != null && urls[r.s]; if (!ok) lost++; return ok; });
        });
        var pendingSlots = {}, active = 0, queue = [], frameReady = false, saveT = 0, liveT = 0, audio = null, openSheet = null;
        var MAX = opt.maxPhotos || 60, MAX_CH = opt.maxChapters || 6, MAX_PER = opt.maxPerChapter || 30;

        /* ---------------- state out ---------------- */

        function clean() {
            var o = clone(P);
            o.chapters.forEach(function (c) {
                c.photos = c.photos.filter(function (r) { return !r.busy && r.s != null; }).map(function (r) { return { s: r.s, c: r.c || '', d: r.d || '', a: r.a || 0 }; });
            });
            return o;
        }
        function done() { return P.chapters.reduce(function (n, c) { return n + c.photos.filter(function (r) { return !r.busy; }).length; }, 0); }

        function currentSong() {
            var up = {};
            if (w.DilSeGiftApplySong) w.DilSeGiftApplySong(up);
            if (up.song_url) return { url: up.song_url, title: up.song_title || 'Your song', own: true };
            if (opt.ownSong) return opt.ownSong;
            var pick = (opt.songs || []).filter(function (x) { return x.key === P.music; })[0];
            return pick ? { url: pick.url, title: pick.title } : { url: '', title: '' };
        }
        var jump = null;
        function sendLive() {
            var f = opt.frame;
            if (!f || !f.contentWindow || !frameReady) return;
            var j = jump; jump = null;
            try {
                f.contentWindow.postMessage({ type: 'album-live', payload: clean(), photos: urls, names: names, song: currentSong(), chapter: j && j.chapter != null ? j.chapter : null, page: j && j.page || null }, location.origin);
            } catch (e) {}
        }
        var ownBox = $('giftSongOwn');
        if (ownBox && 'MutationObserver' in w) {
            new MutationObserver(function () { sendLive(); }).observe(ownBox, { attributes: true, attributeFilter: ['class'] });
        }
        function changed(now, to) {
            if (to) jump = to;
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
            var c = $('aleCount'); if (c) c.textContent = String(done());
        }
        w.addEventListener('message', function (e) {
            if (e.origin !== location.origin || !e.data || e.data.type !== 'album-ready') return;
            frameReady = true;
            sendLive();
        });

        /* ---------------- plain fields ---------------- */

        function bindText(id, get, set, to) {
            var i = $(id);
            if (!i) return;
            i.value = get();
            i.addEventListener('input', function () { set(i.value); changed(false, to); });
        }
        bindText('alTo', function () { return names.to; }, function (v) { names.to = v.trim(); });
        bindText('alFrom', function () { return names.from; }, function (v) { names.from = v.trim(); });
        bindText('alTitle', function () { return P.title === 'Our Story' ? '' : (P.title || ''); }, function (v) { P.title = v; }, { page: 'cover' });
        bindText('alWelcome', function () { return P.welcome || ''; }, function (v) { P.welcome = v; });
        bindText('alLetterText', function () { return P.letter || ''; }, function (v) { P.letter = v; }, { page: 'letter' });
        var mx = $('aleMax'); if (mx) mx.textContent = String(MAX);

        /* ---------------- chapters and photos ---------------- */

        function freeSlot() {
            var used = {};
            P.chapters.forEach(function (c) { c.photos.forEach(function (r) { if (r.s != null) used[r.s] = 1; }); });
            for (var i = 0; i < MAX; i++) if (!used[i] && !pendingSlots[i]) return i;
            return -1;
        }
        function photoError(msg) {
            var e = $('alePhotoError');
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
                        P.chapters.forEach(function (c) { c.photos = c.photos.filter(function (x) { return x !== job.row; }); });
                        photoError(typeof err === 'string' ? err : 'One photo did not upload. Try it again.');
                    }).then(function () {
                        active--;
                        paintChapters();
                        changed(true, { chapter: job.ch });
                        pump();
                    });
                })(queue.shift());
            }
        }
        function addFiles(ci, files) {
            photoError('');
            var ch = P.chapters[ci], list = Array.prototype.slice.call(files), skipped = 0;
            list.forEach(function (file) {
                if (ch.photos.length >= MAX_PER) { skipped++; return; }
                var slot = freeSlot();
                if (slot < 0) { skipped++; return; }
                pendingSlots[slot] = 1;
                var row = { s: slot, c: '', d: '', a: 0, busy: 1, url: URL.createObjectURL(file) };
                ch.photos.push(row);
                queue.push({ file: file, row: row, ch: ci });
            });
            if (skipped) photoError(skipped + (skipped === 1 ? ' photo' : ' photos') + ' left out. A chapter holds ' + MAX_PER + ' and the album ' + MAX + '.');
            paintChapters();
            pump();
        }
        function dropRow(ci, row) {
            P.chapters[ci].photos = P.chapters[ci].photos.filter(function (r) { return r !== row; });
            if (row.s != null && !row.busy) {
                var p = opt.remove && opt.remove(row.s);
                if (p && p.catch) p.catch(function () {});
                delete urls[row.s];
            }
        }

        function paintChapters() {
            var box = $('aleChapters');
            if (!box) return;
            box.innerHTML = '';
            P.chapters.forEach(function (c, i) { box.appendChild(chapterCard(c, i)); });
            var add = $('aleAddChapter'); if (add) add.hidden = P.chapters.length >= MAX_CH;
            var n = $('aleCount'); if (n) n.textContent = String(done());
        }

        function chapterCard(ch, i) {
            var card = el('section', 'mue-hall');
            var head = el('div', 'mue-hall-h');
            head.appendChild(el('span', 'mue-lvl', String(i + 1)));
            var title = el('input', 'mue-hall-t');
            title.type = 'text'; title.maxLength = 40; title.value = ch.title || ''; title.placeholder = 'Chapter name, e.g. Our Trips';
            title.setAttribute('aria-label', 'Chapter ' + (i + 1) + ' name');
            title.addEventListener('input', function () { ch.title = title.value; changed(false, { chapter: i }); });
            head.appendChild(title);
            if (i > 0) head.appendChild(btn('mue-mini', '', function () { var t = P.chapters[i - 1]; P.chapters[i - 1] = ch; P.chapters[i] = t; paintChapters(); changed(true); }, 'arrow-up'));
            if (i < P.chapters.length - 1) head.appendChild(btn('mue-mini', '', function () { var t = P.chapters[i + 1]; P.chapters[i + 1] = ch; P.chapters[i] = t; paintChapters(); changed(true); }, 'arrow-down'));
            if (P.chapters.length > 1) {
                head.appendChild(btn('mue-mini', '', function () {
                    if (ch.photos.length && !w.confirm('Remove this chapter and its ' + ch.photos.length + ' photos?')) return;
                    ch.photos.slice().forEach(function (r) { dropRow(i, r); });
                    P.chapters.splice(i, 1);
                    paintChapters();
                    changed(true);
                }, 'trash3'));
            }
            card.appendChild(head);

            var sub = el('input', 'mue-hall-t ale-sub-in');
            sub.type = 'text'; sub.maxLength = 70; sub.value = ch.sub || ''; sub.placeholder = 'A small line under it (optional)';
            sub.style.marginTop = '7px'; sub.style.width = '100%'; sub.style.fontWeight = '500';
            sub.addEventListener('input', function () { ch.sub = sub.value; changed(false, { chapter: i }); });
            card.appendChild(sub);

            if (!ch.title) {
                var ideas = el('div', 'mue-ideas');
                IDEAS.forEach(function (t) { ideas.appendChild(btn('', t, function () { ch.title = t; paintChapters(); changed(true, { chapter: i }); })); });
                card.appendChild(ideas);
            }

            var grid = el('div', 'mue-grid');
            ch.photos.forEach(function (row) {
                var t = el('button', 'mue-th' + (row.busy ? ' is-busy' : ''));
                t.type = 'button';
                var im = el('img');
                im.alt = row.c || 'Photo'; im.loading = 'lazy';
                im.src = row.url || urls[row.s] || '';
                t.appendChild(im);
                if (row.c) t.appendChild(ico('chat-square-text-fill'));
                t.addEventListener('click', function () { if (!row.busy) showSheet(ch, row); });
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
        var addCh = $('aleAddChapter');
        if (addCh) addCh.addEventListener('click', function () {
            if (P.chapters.length >= MAX_CH) return;
            P.chapters.push({ title: '', sub: '', photos: [] });
            paintChapters();
            changed(true);
        });

        /* one photo: caption, date, its place */
        function showSheet(ch, row) {
            closeSheet();
            var wrap = el('div', 'mue-sheet'), box = el('div', 'mue-sheet-b'), ci = P.chapters.indexOf(ch);
            var im = el('img'); im.src = urls[row.s] || ''; im.alt = '';
            box.appendChild(im);
            var cap = el('input'); cap.type = 'text'; cap.maxLength = 80; cap.value = row.c || ''; cap.placeholder = 'A line about this photo';
            cap.addEventListener('input', function () { row.c = cap.value; changed(false, { chapter: P.chapters.indexOf(ch) }); });
            var date = el('input'); date.type = 'text'; date.maxLength = 40; date.value = row.d || ''; date.placeholder = 'When? e.g. March 2023';
            date.addEventListener('input', function () { row.d = date.value; changed(); });
            var lab1 = el('label', '', 'Caption (handwritten under the photo)'), lab2 = el('label', '', 'Date');
            lab1.appendChild(cap); lab2.appendChild(date);
            box.appendChild(lab1); box.appendChild(lab2);

            var move = el('div', 'mue-move');
            move.appendChild(btn('mue-mini', 'Earlier', function () {
                var a = ch.photos, k = a.indexOf(row);
                if (k > 0) { a.splice(k, 1); a.splice(k - 1, 0, row); paintChapters(); changed(true); }
            }, 'chevron-left'));
            move.appendChild(btn('mue-mini', 'Later', function () {
                var a = ch.photos, k = a.indexOf(row);
                if (k < a.length - 1) { a.splice(k, 1); a.splice(k + 1, 0, row); paintChapters(); changed(true); }
            }, 'chevron-right'));
            if (P.chapters.length > 1) {
                var sel = el('select');
                sel.setAttribute('aria-label', 'Move to chapter');
                P.chapters.forEach(function (c, i) {
                    var o = el('option', '', (i + 1) + '. ' + (c.title || 'Chapter ' + (i + 1)));
                    o.value = i; if (i === ci) o.selected = true;
                    sel.appendChild(o);
                });
                sel.addEventListener('change', function () {
                    var to = P.chapters[+sel.value];
                    if (to.photos.length >= MAX_PER) { photoError('That chapter is full.'); return; }
                    ch.photos = ch.photos.filter(function (r) { return r !== row; });
                    to.photos.push(row);
                    ch = to;
                    paintChapters();
                    changed(true);
                });
                move.appendChild(sel);
            }
            box.appendChild(move);

            var foot = el('div', 'mue-sheet-f');
            foot.appendChild(btn('mue-del', 'Remove', function () {
                dropRow(P.chapters.indexOf(ch), row);
                closeSheet(); paintChapters(); changed(true);
            }, 'trash3'));
            foot.appendChild(btn('mue-ok', 'Done', function () { closeSheet(); paintChapters(); }));
            box.appendChild(foot);
            wrap.appendChild(box);
            wrap.addEventListener('click', function (e) { if (e.target === wrap) { closeSheet(); paintChapters(); } });
            d.body.appendChild(wrap);
            openSheet = wrap;
        }
        function closeSheet() { if (openSheet) { openSheet.remove(); openSheet = null; } }

        /* ---------------- look ---------------- */

        function paintThemes() {
            var box = $('aleThemes');
            if (!box) return;
            box.innerHTML = '';
            THEMES.forEach(function (t) {
                var b = btn('mue-theme' + (P.theme === t.key ? ' is-on' : ''), '', function () { P.theme = t.key; paintThemes(); changed(true, { page: 'cover' }); });
                var sw = el('span', 'mue-swatch');
                sw.style.background = 'linear-gradient(120deg,' + t.a + ' 0 52%,' + t.b + ' 52% 60%,' + t.c + ' 60%)';
                b.appendChild(sw);
                b.appendChild(el('b', '', t.name));
                box.appendChild(b);
            });
        }
        function paintStyles() {
            var box = $('aleStyles');
            if (!box) return;
            box.innerHTML = '';
            STYLES.forEach(function (s) {
                var b = btn('ale-style' + (P.style === s[0] ? ' is-on' : ''), '', function () { P.style = s[0]; paintStyles(); changed(true, { chapter: 0 }); });
                b.appendChild(el('span', 'ale-pic ale-pic--' + s[0]));
                b.appendChild(el('b', '', s[1]));
                box.appendChild(b);
            });
        }

        /* ---------------- music ---------------- */

        function paintSongs() {
            var box = $('aleSongs');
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
            var box = $('aleSongs');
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
            var box = $('aleSongs');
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

        // Opening a step turns the preview to what it changes.
        d.addEventListener('toggle', function (e) {
            var t = e.target, key = t && t.getAttribute && t.getAttribute('data-al-step');
            if (!key || !t.open) return;
            if (key === 'letter') { if (audio) audio.pause(); jump = { page: 'letter' }; sendLive(); }
            if (key === 'name' || key === 'look') { jump = { page: 'cover' }; sendLive(); }
        }, true);

        paintChapters(); paintThemes(); paintStyles(); paintSongs();

        return {
            getPayload: clean,
            getPhotoUrls: function () {
                var result = {};
                clean().chapters.forEach(function (g) {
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
            refresh: function () { sendLive(); },
            playOpening: function () {
                var f = opt.frame;
                if (f && f.contentWindow) f.contentWindow.postMessage({ type: 'album-intro' }, location.origin);
            },
            focusStep: function (key, inputId) {
                var st = d.querySelector('[data-al-step="' + key + '"]');
                if (!st) return;
                st.open = true;
                st.scrollIntoView({ behavior: 'smooth', block: 'start' });
                if (inputId && $(inputId)) setTimeout(function () { $(inputId).focus(); }, 250);
            }
        };
    }

    w.AlbumEditor = { mount: mount };
})(window, document);
