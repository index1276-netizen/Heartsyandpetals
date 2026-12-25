/* Made to order — the AI chat gift builder (/gifts/ai-studio).
   Talks to POST /gifts/ai-studio/do and shows the gift live in the phone
   (the Make Your Own sample page, fed over postMessage 'myo-live'). */
(function () {
    'use strict';

    var S = window.__AIG__;
    var root = document.getElementById('aig');
    if (!S || !root) return;

    var $ = function (id) { return document.getElementById(id); };
    var isGift = S.mode === 'gift';
    window.__GIFT_COMPARE_AT__ = S.compare; // the pay box strikes through this price
    var photos = {};
    Object.keys(S.photos || {}).forEach(function (k) { photos[k] = S.photos[k]; });
    var pending = [];      // photos attached since the last message
    var busy = false;
    var curPage = 0;
    var frameReady = false;

    var log = $('aigLog'), sug = $('aigSug'), msg = $('aigMsg'), say = $('aigSay'), gate = $('aigGate');
    var frame = $('aigFrame'), make = $('aigMake'), stitch = $('aigStitch'), pagesEl = $('aigPages'), phone = $('aigPhone');
    var to1 = $('aigTo'), from1 = $('aigFrom'), to2 = $('aigTo2'), from2 = $('aigFrom2');

    function csrf() { var m = document.querySelector('meta[name="csrf-token"]'); return m ? m.content : ''; }
    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
    function names() { return { to: (to2.value || '').trim().slice(0, 24), from: (from2.value || '').trim().slice(0, 24) }; }

    function post(url, fields) {
        var fd = new FormData();
        fd.append('_csrf_token', csrf());
        Object.keys(fields).forEach(function (k) {
            var v = fields[k];
            if (v instanceof Blob) fd.append(k, v, 'photo.jpg'); else fd.append(k, v == null ? '' : String(v));
        });
        return fetch(url, { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'X-Requested-With': 'XMLHttpRequest', 'X-CSRF-TOKEN': csrf(), 'Accept': 'application/json' } })
            .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Something went wrong. Please try again.' }; }); });
    }
    function act(fields) {
        var n = names();
        fields.to = n.to; fields.from = n.from;
        if (isGift) fields.gift = S.gift;
        return post(S.urls.act, fields);
    }

    /* ---------------- layout: the workshop fills the screen under the site header ---------------- */

    // The gift is drawn at a real phone's width (390px) and scaled to the frame.
    var screenEl = $('aigScreen');
    var home = document.createComment('aig');
    root.parentNode.insertBefore(home, root.nextSibling);
    function fitTop() {
        var w = phone.clientWidth - 16, h = phone.clientHeight - 16;
        if (w <= 0 || h <= 0) return;
        var k = w / 390;
        screenEl.style.height = Math.round(h / k) + 'px';
        screenEl.style.transform = 'scale(' + k + ')';
        screenEl.style.borderRadius = Math.round(30 / k) + 'px';
    }
    window.addEventListener('resize', fitTop);
    if (window.ResizeObserver) new ResizeObserver(fitTop).observe(phone);

    function setStage(stage) {
        root.setAttribute('data-stage', stage);
        document.documentElement.style.overflow = stage === 'studio' ? 'hidden' : '';
        // The site's page wrapper would trap a fixed element, so the workshop sits on <body>.
        if (stage === 'studio' && root.parentNode !== document.body) document.body.appendChild(root);
        else if (stage !== 'studio' && root.parentNode === document.body) home.parentNode.insertBefore(root, home);
        if (stage === 'studio') requestAnimationFrame(fitTop);
        if (!isGift && window.history && history.pushState) {
            var hs = history.state || {};
            if (stage === 'studio' && hs.aig !== 'studio') history.pushState({ aig: 'studio' }, '');
        }
        if (stage === 'start') paintResume();
    }
    /* Back from the studio = the DilSeGenie landing page (owner, 2026-12-15), with a
       Resume card while a draft exists. The phone's back gesture does the same. */
    function paintResume() {
        var card = $('aigResume');
        if (!card) return;
        var has = !!(S.payload && S.payload.pages && S.payload.pages.length);
        card.hidden = !has;
        if (!has) return;
        $('aigResumeTitle').textContent = ($('aigTitle').textContent || 'Your gift').trim();
        var n = S.payload.pages.length, to = (to2.value || '').trim();
        $('aigResumeMeta').textContent = n + (n === 1 ? ' page' : ' pages') + (to ? ' · for ' + to : '') + (typeof S.left === 'number' ? ' · ' + S.left + ' free messages left' : '');
    }
    function goLanding() {
        try { if (typeof vClose === 'function') vClose(); } catch (e) {}
        setStage('start');
        window.scrollTo(0, 0);
    }
    if (!isGift && window.history && history.replaceState) {
        if (!history.state || !history.state.aig) history.replaceState({ aig: 'start' }, '');
        window.addEventListener('popstate', function (e) {
            var want = e.state && e.state.aig === 'studio' ? 'studio' : 'start';
            if (want === 'studio' && !S.payload) return;
            if (want !== root.getAttribute('data-stage')) { if (want === 'start') goLanding(); else setStage('studio'); }
        });
    }
    if ($('aigBack') && !isGift) $('aigBack').addEventListener('click', function (e) {
        e.preventDefault();
        if (busy) return;
        if (history.state && history.state.aig === 'studio') history.back(); else goLanding();
    });
    function freshStart() {
        S.payload = null; S.canUndo = false;
        log.innerHTML = ''; pagesEl.innerHTML = '';
        if ($('aigUndo')) $('aigUndo').hidden = true;
        $('aigTitle').textContent = 'Your gift';
        S.left = S.freeTurns; setLeft(S.left);
        paintResume();
    }
    if ($('aigResumeGo')) $('aigResumeGo').addEventListener('click', function () { setStage('studio'); scrollLog(); });
    if ($('aigResumeNew')) $('aigResumeNew').addEventListener('click', function () {
        if (!confirm('Start a new gift? The one you are making now will be closed.')) return;
        var b = this; b.disabled = true;
        act({ action: 'reset' }).then(function () { b.disabled = false; freshStart(); $('aigIdea').focus(); }, function () { b.disabled = false; });
    });
    if ($('aigToTop')) $('aigToTop').addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(function () { $('aigIdea').focus({ preventScroll: true }); }, 500);
    });
    function setTab(tab) {
        root.setAttribute('data-tab', tab);
        Array.prototype.forEach.call(root.querySelectorAll('.aig-tabs button'), function (b) { b.classList.toggle('is-on', b.getAttribute('data-tab') === tab); });
        if (tab === 'chat') scrollLog(); else requestAnimationFrame(fitTop);
    }
    root.querySelector('.aig-tabs').addEventListener('click', function (e) {
        var b = e.target.closest('button[data-tab]');
        if (b) setTab(b.getAttribute('data-tab'));
    });

    // Phones: preview on top, chat sheet below; the grip makes the sheet taller or shorter.
    if ($('aigGrip')) $('aigGrip').addEventListener('click', function () {
        root.classList.toggle('is-tall');
        setTimeout(function () { fitTop(); scrollLog(); }, 380);
    });
    // the sheet also grows while typing: refit the phone when that settles
    if (msg) { msg.addEventListener('focus', function () { setTimeout(fitTop, 380); }); msg.addEventListener('blur', function () { setTimeout(fitTop, 380); }); }

    /* ---------------- the chat log ---------------- */

    function scrollLog() { requestAnimationFrame(function () { log.scrollTop = log.scrollHeight; }); }

    function typeOut(m, text, done) {
        var words = text.split(/(\s+)/), i = 0;
        m.textContent = '';
        m.classList.add('is-typing');
        (function step() {
            if (i >= words.length) { m.classList.remove('is-typing'); if (done) done(); return; }
            m.textContent += words[i++] + (words[i] || ''); i++;
            if (log.scrollHeight - log.scrollTop - log.clientHeight < 140) log.scrollTop = log.scrollHeight;
            setTimeout(step, 34);
        })();
    }
    function bubble(role, text, changed, typed) {
        var m = el('div', 'aig-m aig-m--' + role, text);
        if (role === 'a' && typed) {
            log.appendChild(m);
            var peek0 = $('aigPeek'); peek0.textContent = text; peek0.hidden = false;
            typeOut(m, text, function () { tagsFor(m, changed); scrollLog(); });
            scrollLog();
            return m;
        }
        tagsFor(m, role === 'a' ? changed : null);
        log.appendChild(m);
        scrollLog();
        if (role === 'a') { var peek = $('aigPeek'); peek.textContent = text; peek.hidden = false; }
        return m;
    }
    function tagsFor(m, changed) {
        if (changed && changed.length && S.payload) {
            var tags = el('div', 'aig-m-tags');
            tags.appendChild(el('span', '', 'Changed'));
            changed.forEach(function (id) {
                var i = pageIndex(id);
                if (i < 0) return;
                var b = el('button', '', (S.payload.pages[i].name || 'Page ' + (i + 1)));
                b.type = 'button';
                b.addEventListener('click', function () { show(pageIndex(id)); setTab('preview'); });
                tags.appendChild(b);
            });
            if (tags.children.length > 1) m.appendChild(tags);
        }
    }
    function picsBubble(urls) {
        var m = el('div', 'aig-m--pics');
        urls.forEach(function (u, i) { var im = el('img'); im.src = u; im.alt = ''; im.style.setProperty('--r', (i % 2 ? 3 : -3) + 'deg'); m.appendChild(im); });
        log.appendChild(m);
        scrollLog();
    }
    var dots = null;
    function typing(on, label) {
        if (dots) { dots.remove(); dots = null; }
        if (!on) return;
        dots = el('div', 'aig-dots');
        dots.appendChild(el('span', 'aig-orb aig-orb--glow is-think'));
        dots.appendChild(el('span', 'aig-shim', label || 'Genie is thinking…'));
        if (S.beatline) dots.insertAdjacentHTML('beforeend', S.beatline);
        log.appendChild(dots);
        scrollLog();
    }
    function suggestions(list) {
        sug.innerHTML = '';
        // the song add-on every builder has ("a song written for them"), one tap away
        var songPick = $('giftSongMadePick');
        if (songPick && S.payload && list && list.length) {
            var sb = el('button', 'aig-sug-song', $('giftSongMade').classList.contains('is-on') ? 'Your song is added' : 'A song written for them');
            sb.type = 'button';
            sb.addEventListener('click', function () { $('giftTo').value = names().to; $('giftFrom').value = names().from; songPick.click(); });
            sug.appendChild(sb);
        }
        (list || []).forEach(function (t, i) {
            var b = el('button', '', t);
            b.type = 'button';
            b.style.setProperty('--i', i);
            b.addEventListener('click', function () { if (!busy) send(t); });
            sug.appendChild(b);
        });
    }
    function setLeft(n) {
        S.left = n;
        var t = $('aigLeft');
        if (isGift) t.textContent = n + (n === 1 ? ' change left' : ' changes left');
        else t.textContent = n > 0 ? n + ' free ' + (n === 1 ? 'message' : 'messages') + ' left' : 'Free messages used';
        t.classList.toggle('is-low', n <= 1);
        var out = n <= 0 && !!S.payload;
        gate.hidden = !out;
        say.hidden = out;
        if (out) sug.innerHTML = '';
    }

    /* ---------------- the phone ---------------- */

    function pageIndex(id) {
        var p = (S.payload && S.payload.pages) || [];
        for (var i = 0; i < p.length; i++) if (p[i].id === id) return i;
        return -1;
    }
    function photoList() { var l = []; for (var i = 0; i < 24; i++) l.push(photos[i] || ''); return l; }
    function live(page) {
        if (!S.payload || !frame.contentWindow) return;
        var n = names();
        try {
            frame.contentWindow.postMessage({
                type: 'myo-live', payload: S.payload, photos: photoList(),
                names: { to: n.to || 'Them', from: n.from || 'Me' }, page: page || 0, skipIntro: true
            }, location.origin);
        } catch (e) {}
    }
    function show(page) {
        if (page < 0) page = 0;
        curPage = page;
        if (!frameReady) {
            if (frame.src.indexOf('/gifts/demo/') < 0) frame.src = S.urls.demo + '?t=' + Date.now();
        } else live(page);
        Array.prototype.forEach.call(pagesEl.children, function (b, i) { b.classList.toggle('is-on', i === page); });
    }
    window.addEventListener('message', function (e) {
        if (e.origin !== location.origin || !e.data || e.data.type !== 'myo-ready') return;
        frameReady = true;
        live(curPage);
    });
    frame.addEventListener('load', function () {
        if (frame.src.indexOf('/gifts/demo/') > -1) {
            frameReady = true; live(curPage);
            // the watermark stays (it is an unpaid preview), but it is not a "sample"
            try { var mk = frame.contentDocument.getElementById('dscPreviewMark'); if (mk && mk.lastChild) mk.lastChild.textContent = 'Preview · DilSeCraft'; } catch (e) {}
        }
    });

    function pills(changed, fresh) {
        pagesEl.innerHTML = '';
        ((S.payload && S.payload.pages) || []).forEach(function (p, i) {
            var b = el('button', 'aig-pg' + (i === curPage ? ' is-on' : '') + (changed && changed.indexOf(p.id) > -1 && !fresh ? ' is-new' : ''));
            b.type = 'button';
            b.style.setProperty('--i', fresh ? i : 0);
            b.appendChild(el('b', '', String(i + 1)));
            b.appendChild(document.createTextNode(p.name || 'Page ' + (i + 1)));
            b.addEventListener('click', function () { b.classList.remove('is-new'); show(i); });
            pagesEl.appendChild(b);
        });
    }

    /* the first build: steps tick over while we wait, then the sheet peels away */
    var makeTimer = null;
    function makeStart() {
        make.hidden = false;
        make.classList.remove('is-done');
        var steps = $('aigMakeSteps').children, now = $('aigMakeNow'), i = 0;
        var at = [0, 5, 13, 22, 31, 39], bar = $('aigMakeBar');
        bar.style.width = '4%';
        function paint() {
            Array.prototype.forEach.call(steps, function (li, k) { li.className = k < i ? 'is-ok' : (k === i ? 'is-on' : ''); });
            now.classList.remove('is-in'); void now.offsetWidth;
            now.textContent = steps[i].textContent + '…';
            now.classList.add('is-in');
        }
        paint();
        var t0 = Date.now();
        makeTimer = setInterval(function () {
            var s = (Date.now() - t0) / 1000;
            if (i < steps.length - 1 && s >= at[i + 1]) { i++; paint(); }
            bar.style.width = Math.min(94, 4 + 90 * (1 - Math.exp(-s / 22))) + '%';
        }, 500);
    }
    function makeEnd(ok) {
        clearInterval(makeTimer);
        if (!ok) { make.hidden = true; return; }
        Array.prototype.forEach.call($('aigMakeSteps').children, function (li) { li.className = 'is-ok'; });
        $('aigMakeNow').textContent = 'Your gift is ready';
        $('aigMakeBar').style.width = '100%';
        setTimeout(function () {
            make.classList.add('is-done');
            bits();
            setTimeout(function () { make.hidden = true; }, 800);
        }, 450);
    }
    function bits() {
        var box = el('div', 'aig-bits'), cols = ['#1BC237', '#6ED987', '#12962B', '#C1C2C1', '#6ED987'];
        for (var i = 0; i < 40; i++) {
            var b = el('i'), a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
            b.style.setProperty('--c', cols[i % cols.length]);
            b.style.setProperty('--dx', Math.round(Math.cos(a) * d) + 'px');
            b.style.setProperty('--dy', Math.round(Math.sin(a) * d - 60) + 'px');
            b.style.setProperty('--rot', Math.round(Math.random() * 720 - 360) + 'deg');
            b.style.animationDelay = (Math.random() * .12) + 's';
            box.appendChild(b);
        }
        $('aigMat').appendChild(box);
        setTimeout(function () { box.remove(); }, 1700);
    }

    /* ---------------- sending a message ---------------- */

    function sweep() {
        var sw = el('div', 'aig-sweep');
        screenEl.appendChild(sw);
        setTimeout(function () { sw.remove(); }, 1000);
    }
    function setBusy(on) {
        busy = on;
        phone.classList.toggle('is-working', on);
        var bo = $('aigBarOrb'); if (bo) bo.classList.toggle('is-think', on);
        say.classList.toggle('is-busy', on);
        var b = $('aigStartBtn'); if (b) b.disabled = on;
    }

    function send(text) {
        text = (text || '').trim();
        if (busy) return;
        var first = !S.payload;
        var sent = pending.filter(function (p) { return p.url; });
        if (!text && sent.length) text = sent.length === 1 ? 'I added a photo. Please put it in the gift.' : 'I added ' + sent.length + ' photos. Please put them in the gift.';
        if (!text) return;
        if (S.left <= 0 && !first) { setLeft(0); if (!isGift) openPay(); return; }

        if (sent.length) picsBubble(sent.map(function (p) { return p.url; }));
        pending = []; paintTray();
        bubble('u', text);
        msg.value = ''; grow();
        suggestions([]);
        setBusy(true);
        if (first) {
            setStage('studio'); setTab('preview');
            phone.classList.add('is-fresh');
            makeStart();
            typing(true, 'Generating your gift…');
        } else {
            typing(true, 'Thinking…');
            stitch.hidden = false;
        }

        act({ action: 'turn', message: text }).then(function (d) {
            typing(false); stitch.hidden = true; setBusy(false);
            voiceAfter(d);
            if (!d || !d.ok) {
                if (first) makeEnd(false);
                if (d && d.limit === 'free') { setLeft(0); bubble('n', 'Unlock the gift to keep changing it.'); openPay(); return; }
                if (first) { setStage('start'); showStartError((d && d.error) || 'Please try again.'); $('aigIdea').value = text; log.innerHTML = ''; return; }
                bubble('n', (d && d.error) || 'Please try again.');
                msg.value = text; grow();
                return;
            }
            if (d.title) $('aigTitle').textContent = d.title;
            if (d.payload) {
                S.payload = d.payload;
                var jump = 0;
                if (!first && d.changed && d.changed.length) jump = Math.max(0, pageIndex(d.changed[0]));
                else if (!first) jump = Math.min(curPage, S.payload.pages.length - 1);
                curPage = jump;
                pills(d.changed, first);
                show(jump);
                if (first) makeEnd(true); else sweep();
            } else if (first) { makeEnd(false); }
            bubble('a', d.reply, first ? null : d.changed, true);
            suggestions(d.suggest);
            $('aigUndo').hidden = !d.canUndo;
            setLeft(typeof d.left === 'number' ? d.left : S.left);
            if (!d.payload && first) { setTab('chat'); }
        }).catch(function () {
            typing(false); stitch.hidden = true; setBusy(false);
            voiceAfter(null);
            if (first) { makeEnd(false); setStage('start'); showStartError('The connection dropped. Please try again.'); $('aigIdea').value = text; log.innerHTML = ''; return; }
            bubble('n', 'The connection dropped. Please send it again.');
            msg.value = text; grow();
        });
    }

    function grow() { msg.style.height = 'auto'; var h = msg.scrollHeight; msg.style.height = h ? Math.min(132, h) + 'px' : ''; }
    msg.addEventListener('input', grow);
    msg.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(min-width: 900px)').matches) { e.preventDefault(); send(msg.value); }
    });
    say.addEventListener('submit', function (e) { e.preventDefault(); send(msg.value); });

    /* ---------------- the order slip ---------------- */

    function showStartError(t) { var e = $('aigStartError'); e.textContent = t || ''; e.hidden = !t; }
    function syncNames(a, b) { b.value = a.value; }
    [[to1, to2], [from1, from2]].forEach(function (p) {
        p[1].value = p[0].value;
        p[0].addEventListener('input', function () { syncNames(p[0], p[1]); });
    });
    var nameTimer = null;
    [to2, from2].forEach(function (i) {
        i.addEventListener('input', function () {
            to1.value = to2.value; from1.value = from2.value;
            live(curPage);
            clearTimeout(nameTimer);
            if (!isGift && S.payload) nameTimer = setTimeout(function () { act({ action: 'names' }); }, 900);
        });
    });
    $('aigSlip').addEventListener('submit', function (e) {
        e.preventDefault();
        var idea = $('aigIdea').value.trim();
        if (!to1.value.trim()) { showStartError('Write their name first (For).'); to1.focus(); return; }
        if (!from1.value.trim()) { showStartError('Write your name too (From).'); from1.focus(); return; }
        if (idea.length < 12) { showStartError('Tell us a little more: the occasion and who they are to you.'); $('aigIdea').focus(); return; }
        showStartError('');
        if (S.payload && !isGift) {
            if (!confirm('Start a new gift? The one you are making now will be closed. (Tap Resume to keep working on it.)')) return;
            $('aigStartBtn').disabled = true;
            act({ action: 'reset' }).then(function () { $('aigStartBtn').disabled = false; freshStart(); send(idea); }, function () { $('aigStartBtn').disabled = false; showStartError('The connection dropped. Please try again.'); });
            return;
        }
        send(idea);
    });
    /* ?idea=… from the homepage DilSeGenie band (views/partials/home/dilsegenie.php):
       put it in the box and move to the names, ready to send (owner, 2026-12-15). */
    (function () {
        try {
            var qs = new URLSearchParams(location.search), idea = (qs.get('idea') || '').trim();
            if (!idea || isGift || root.getAttribute('data-stage') !== 'start') return;
            var ta = $('aigIdea');
            ta.value = idea.slice(0, parseInt(ta.getAttribute('maxlength') || '600', 10));
            qs.delete('idea');
            if (history.replaceState) history.replaceState(history.state, '', location.pathname + (qs.toString() ? '?' + qs : '') + location.hash);
            setTimeout(function () {
                $('aigSlip').scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
                (!to1.value ? to1 : (!from1.value ? from1 : ta)).focus({ preventScroll: true });
            }, 600);
        } catch (e) {}
    })();

    /* ---------------- photos ---------------- */

    function freeSlot() { for (var i = 0; i < 24; i++) if (!photos[i] && !pending.some(function (p) { return p.slot === i; })) return i; return -1; }
    function shrink(file) {
        return new Promise(function (resolve) {
            var img = new Image(), u = URL.createObjectURL(file);
            img.onload = function () {
                var max = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
                var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                URL.revokeObjectURL(u);
                c.toBlob(function (b) { resolve(b || file); }, 'image/jpeg', .86);
            };
            img.onerror = function () { URL.revokeObjectURL(u); resolve(file); };
            img.src = u;
        });
    }
    function paintTray() {
        var tray = $('aigTray');
        tray.innerHTML = '';
        pending.forEach(function (p) {
            var d = el('div', 'aig-pic' + (p.url ? '' : ' is-up')), im = el('img');
            im.src = p.thumb; im.alt = '';
            d.appendChild(im); tray.appendChild(d);
        });
        tray.hidden = !pending.length;
    }
    $('aigPic').addEventListener('click', function () { $('aigFile').click(); });
    $('aigFile').addEventListener('change', function () {
        var files = Array.prototype.slice.call(this.files || [], 0, 12);
        this.value = '';
        var chain = Promise.resolve();
        files.forEach(function (file) {
            var slot = freeSlot();
            if (slot < 0) { bubble('n', 'A gift holds up to 24 photos.'); return; }
            var item = { slot: slot, thumb: URL.createObjectURL(file), url: '' };
            pending.push(item); paintTray();
            chain = chain.then(function () { return shrink(file); }).then(function (blob) {
                var f = isGift ? { slot: slot, photo: blob } : { gift_product: 'make-your-own', slot: slot, photo: blob };
                return post(S.urls.upload, f);
            }).then(function (d) {
                if (!d || d.error || !d.url) throw new Error((d && d.error) || 'Upload failed.');
                item.url = d.url; photos[slot] = d.url; paintTray(); live(curPage);
            }).catch(function (e) {
                pending = pending.filter(function (p) { return p !== item; }); paintTray();
                bubble('n', (e && e.message) || 'That photo did not upload. Please try another.');
            });
        });
        msg.focus();
    });

    /* ---------------- undo, replay ---------------- */

    $('aigUndo').addEventListener('click', function () {
        if (busy) return;
        setBusy(true);
        act({ action: 'undo' }).then(function (d) {
            setBusy(false);
            if (!d || !d.ok) { bubble('n', (d && d.error) || 'Could not undo.'); return; }
            S.payload = d.payload;
            curPage = Math.min(curPage, S.payload.pages.length - 1);
            pills(); show(curPage);
            bubble('n', 'Went back one step.');
            $('aigUndo').hidden = !d.canUndo;
        }).catch(function () { setBusy(false); });
    });
    $('aigReplay').addEventListener('click', function () { show(0); });

    /* ---------------- paying (same flow as the Make Your Own page) ---------------- */

    var pay = $('aigPay');
    function openPay() {
        if (!pay || !S.payload) return;
        var n = names();
        if (!n.to || !n.from) { setTab('chat'); bubble('n', 'Write both names at the top first.'); (n.to ? from2 : to2).focus(); return; }
        $('giftTo').value = n.to; $('giftFrom').value = n.from;
        pay.hidden = false;
        if (window.DilSeGiftCouponSync) { try { window.DilSeGiftCouponSync(); } catch (e) {} }
    }
    function closePay() { if (pay) pay.hidden = true; }
    ['aigUnlock', 'aigUnlock2'].forEach(function (id) { var b = $(id); if (b) b.addEventListener('click', openPay); });
    if (pay) {
        $('aigPayX').addEventListener('click', closePay);
        pay.addEventListener('click', function (e) { if (e.target === pay) closePay(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pay.hidden) closePay(); });

        var priceHtml = function (p) { return window.giftPriceHtml ? window.giftPriceHtml(p, S.compare) : String(p); };
        window.DilSeGiftCouponSync = function () {
            var p = window.DilSeGiftCartTotal();
            var note = 'One-time ' + priceHtml(p) + ' — private link, yours to keep.';
            if (window.DilSeGiftCouponApi && typeof window.DilSeGiftCouponApi.paint === 'function') { window.DilSeGiftCouponApi.paint(note); return; }
            $('buyPriceTitle').innerHTML = 'Total — ' + priceHtml(p);
            $('buyPriceNote').innerHTML = note;
            $('buyBtnLabel').innerHTML = 'Buy for ' + priceHtml(p);
        };
        var showErr = function (m) { var e = $('buyError'); e.textContent = m || ''; e.hidden = !m; };

        $('buyBtn').addEventListener('click', function () {
            var n = names();
            var buyerName = $('buyerName').value.trim();
            var buyerEmail = $('buyerEmail').value.trim();
            var phoneEl = $('buyerPhone');
            var buyerPhone = phoneEl ? (window.giftPhoneValue ? window.giftPhoneValue(phoneEl) : phoneEl.value.trim().replace(/\D/g, '')) : '';
            if (!buyerName) { showErr('Please enter your name.'); return; }
            if (!buyerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) { showErr('Please enter a valid email.'); return; }
            if (window.giftPhoneOk && !window.giftPhoneOk(phoneEl)) { showErr(S.phoneError); return; }
            if (typeof Razorpay === 'undefined') { showErr('Payments are not ready. Email hello@dilsecraft.com.'); return; }
            showErr('');

            var btn = $('buyBtn');
            btn.disabled = true;
            var fd = new FormData();
            fd.append('_csrf_token', csrf());
            fd.append('to', n.to); fd.append('from', n.from);
            fd.append('myo_payload', JSON.stringify(S.payload));
            fd.append('gift_product', 'make-your-own');
            fd.append('myo_ai', '1');
            fd.append('buyer_name', buyerName);
            fd.append('buyer_email', buyerEmail);
            if (phoneEl) fd.append('buyer_phone', buyerPhone);

            var ready = (window.QuraveoMeta && window.QuraveoMeta.ready) ? window.QuraveoMeta.ready.catch(function () {}) : Promise.resolve();
            ready.then(function () {
                if (window.QuraveoMeta && window.QuraveoMeta.appendClickIds) window.QuraveoMeta.appendClickIds(fd);
                return fetch(S.urls.create, { method: 'POST', body: fd });
            }).then(function (r) { return r.json(); }).then(function (data) {
                if (data.error) { showErr(data.error); btn.disabled = false; return; }
                if (window.dilseHandleFreeGiftOrder && window.dilseHandleFreeGiftOrder(data)) return;
                if (data.meta_event && window.QuraveoMeta) window.QuraveoMeta.track(data.meta_event.name, data.meta_event.params || {}, data.meta_event.id);
                var opts = {
                    key: data.key, amount: data.amount, currency: data.currency || 'INR', name: 'DilSeCraft',
                    description: 'Made to order — digital gift', order_id: data.order_id,
                    prefill: data.prefill || { name: buyerName, email: buyerEmail, contact: buyerPhone },
                    handler: function (response) {
                        var loading = $('giftLoading');
                        if (loading) { loading.hidden = false; loading.setAttribute('aria-hidden', 'false'); }
                        var v = new FormData();
                        v.append('_csrf_token', csrf());
                        v.append('razorpay_order_id', response.razorpay_order_id);
                        v.append('razorpay_payment_id', response.razorpay_payment_id);
                        v.append('razorpay_signature', response.razorpay_signature);
                        var done = function (m) { if (loading) { loading.hidden = true; loading.setAttribute('aria-hidden', 'true'); } showErr(m); btn.disabled = false; };
                        fetch(S.urls.verify, { method: 'POST', body: v }).then(function (r) { return r.json(); }).then(function (res) {
                            if (res.redirect) { location.href = res.redirect; return; }
                            done(res.error || 'Payment received — check your email for the link.');
                        }).catch(function () { done('Payment received — check your email for the link.'); });
                    },
                    modal: { ondismiss: function () { btn.disabled = false; } }
                };
                var rzp = new Razorpay(window.dilseRazorpayOptions ? window.dilseRazorpayOptions(opts) : opts);
                rzp.open();
            }).catch(function () { showErr('Network error. Try again.'); btn.disabled = false; });
        });
    }

    /* ---------------- voice mode ----------------
       The buyer talks to the big orb. We record in the browser (so it works on every
       phone, not only where the browser has its own speech service), the orb moves with
       the real mic level, and when they stop talking the clip goes to
       POST /gifts/ai-studio/hear, which writes it down. The words then go through the
       same send() as typing, and the answer is shown and read out. */

    var canHear = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    var V = { on: false, mode: 'chat', state: 'listen', lang: 'hi', lv: 0, aim: 0, raf: 0, mute: false, wait: 0, tries: 0,
        stream: null, ctx: null, an: null, buf: null, rec: null, chunks: [], t0: 0, spoke: 0, quiet: 0, floor: .012, send: false, xhr: 0 };
    var vBox = $('aigVoice'), vText = $('aigVoiceText'), vState = $('aigVoiceState'), vBars = $('aigVbars') ? $('aigVbars').children : [];
    try {
        V.mute = localStorage.getItem('aig-voice-mute') === '1';
        V.lang = localStorage.getItem('aig-voice-lang') === 'en' ? 'en' : 'hi';
    } catch (e) {}

    function vSet(state, text, soft, label) {
        V.state = state;
        vBox.setAttribute('data-state', state);
        vState.textContent = label || { listen: 'Listening…', think: 'Thinking…', speak: 'Here you go', pause: 'Paused' }[state] || '';
        if (text !== undefined) { vText.textContent = text; vText.classList.toggle('is-soft', !!soft); }
    }
    function vHint() {
        return V.mode === 'idea' ? 'Tell me who it is for and what you want to say. I am listening.'
            : 'Say what to change. Like “make the cover darker” or “add a quiz about us”.';
    }
    function vLevel() {
        if (!V.an) return 0;
        V.an.getByteTimeDomainData(V.buf);
        var sum = 0;
        for (var i = 0; i < V.buf.length; i++) { var x = (V.buf[i] - 128) / 128; sum += x * x; }
        return Math.sqrt(sum / V.buf.length);
    }
    // One loop: moves the orb and bars, and decides when the buyer has finished a sentence.
    function vTick() {
        if (!V.on) return;
        var now = Date.now(), rms = vLevel();
        if (V.state === 'listen' && V.rec) {
            var loud = rms > Math.max(.02, V.floor * 2.6);
            if (!loud) V.floor += (rms - V.floor) * .05;                       // learn the room's noise
            V.aim = Math.min(1, rms * 7);
            if (loud) { if (!V.spoke) { V.spoke = now; vText.textContent = '…'; vText.classList.remove('is-soft'); } V.quiet = 0; }
            else if (!V.quiet) V.quiet = now;
            var took = now - V.t0;
            if (V.spoke && V.quiet && now - V.quiet > 1400 && now - V.spoke > 500) vStop(true);            // finished talking
            else if (took > (S.hearSeconds || 30) * 1000 - 500) vStop(!!V.spoke);                          // the longest clip
            else if (!V.spoke && took > 11000) { vStop(false); vSet('pause', 'I did not hear anything. Tap the mic when you are ready.', true); }
        } else if (V.state === 'speak') {
            V.aim = .35 + .45 * Math.abs(Math.sin(now / 140)) * (.6 + .4 * Math.sin(now / 53));
        } else if (V.state === 'think') {
            V.aim = .12 + .08 * Math.sin(now / 300);
        } else {
            V.aim *= .85;
        }
        V.lv += (V.aim - V.lv) * (V.aim > V.lv ? .45 : .14);
        vBox.style.setProperty('--lv', V.lv.toFixed(3));
        for (var i = 0; i < vBars.length; i++) {
            var mid = 1 - Math.abs(i - (vBars.length - 1) / 2) / (vBars.length / 2);
            vBars[i].style.height = (5 + V.lv * (10 + 34 * mid) * (.55 + .45 * Math.sin(now / 90 + i * 1.7))).toFixed(1) + 'px';
        }
        V.raf = requestAnimationFrame(vTick);
    }
    function vMime() {
        var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
        for (var i = 0; i < list.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) return list[i];
        return '';
    }
    function vListen() {
        if (!V.on || !V.stream) return;
        try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
        clearTimeout(V.wait);
        $('aigVoiceSee').hidden = true;
        vSet('listen', vHint(), true);
        var mime = vMime(), rec;
        try { rec = mime ? new MediaRecorder(V.stream, { mimeType: mime, audioBitsPerSecond: 32000 }) : new MediaRecorder(V.stream); }
        catch (e) { vSet('pause', 'This browser cannot record. Please type instead.', true); return; }
        V.chunks = []; V.t0 = Date.now(); V.spoke = 0; V.quiet = 0; V.send = false;
        rec.ondataavailable = function (e) { if (e.data && e.data.size) V.chunks.push(e.data); };
        rec.onstop = function () {
            var go = V.send, parts = V.chunks, secs = (Date.now() - V.t0) / 1000;
            V.chunks = [];
            if (!V.on || !go || !parts.length) return;
            vHear(new Blob(parts, { type: rec.mimeType || mime || 'audio/webm' }), secs);
        };
        V.rec = rec;
        try { rec.start(250); } catch (e) { V.rec = null; vSet('pause', 'Tap the mic to talk.', true); }
    }
    function vStop(send) {
        var r = V.rec; V.rec = null;
        if (!r) return;
        V.send = !!send;
        if (send) vSet('think', '', false, 'Writing it down…');
        try { if (r.state !== 'inactive') r.stop(); } catch (e) {}
    }
    function vHear(blob, secs) {
        var fd = new FormData(), id = ++V.xhr;
        fd.append('_csrf_token', csrf());
        fd.append('audio', blob, 'voice.' + (/mp4/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm'));
        fd.append('lang', V.lang);
        fd.append('secs', secs.toFixed(1));
        if (isGift) fd.append('gift', S.gift || '');
        fetch(S.urls.hear, { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'X-Requested-With': 'XMLHttpRequest', 'X-CSRF-TOKEN': csrf(), 'Accept': 'application/json' } })
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (!V.on || id !== V.xhr) return;
                if (!d || !d.ok) { vSet('pause', (d && d.error) || 'I could not write that down. Tap the mic and say it again.', true); return; }
                var text = String(d.text || '').trim();
                if (text.length < 2) {
                    if (++V.tries >= 3) { V.tries = 0; vSet('pause', 'I could not catch that. Tap the mic and try again, a little closer to the phone.', true); return; }
                    vListen(); vText.textContent = 'Sorry, I did not catch that. Say it once more.';
                    return;
                }
                V.tries = 0;
                vCommit(text);
            })
            .catch(function () { if (V.on && id === V.xhr) vSet('pause', 'The connection dropped. Tap the mic and say it again.', true); });
    }
    function vCommit(text) {
        if (V.mode === 'idea') {
            var ta = $('aigIdea');
            ta.value = ((ta.value.trim() ? ta.value.trim() + ' ' : '') + text).slice(0, S.messageMax || 1200);
            vClose();
            return;
        }
        if (S.left <= 0) { vClose(); send(text); return; }   // send() opens the pay sheet
        if (busy) { vSet('pause', 'Still working on your last message. Tap the mic in a moment.', true); return; }
        vSet('think', text);
        send(text);
    }
    // send() calls this when the AI has answered (or failed)
    function voiceAfter(d) {
        if (!V.on || V.mode !== 'chat') return;
        if (d && d.limit === 'free') { vClose(); return; }
        if (!d || !d.ok) {
            vSet('pause', (d && d.error) || 'The connection dropped. Tap the mic and say it again.', true);
            return;
        }
        var reply = String(d.reply || '');
        vSet('speak', '');
        $('aigVoiceSee').hidden = !d.payload;
        var words = reply.split(/(\s+)/), i = 0, done = false;
        (function type() {
            if (!V.on || V.state !== 'speak' || i >= words.length) return;
            vText.textContent += words[i++] + (words[i] || ''); i++;
            vText.scrollTop = vText.scrollHeight;
            setTimeout(type, 40);
        })();
        var next = function () {
            if (done) return; done = true;
            clearTimeout(V.wait);
            if (!V.on || V.state !== 'speak') return;
            if (typeof d.left === 'number' && d.left <= 0) { vSet('pause', reply, false); return; }
            vListen();
        };
        var readMs = Math.max(2600, reply.length * 62);
        if (!V.mute && window.speechSynthesis && window.SpeechSynthesisUtterance) {
            try {
                speechSynthesis.cancel();
                var u = new SpeechSynthesisUtterance(reply);
                u.lang = /[ऀ-ॿ]/.test(reply) ? 'hi-IN' : 'en-IN';
                u.rate = 1.03;
                // A phone with no voice installed "finishes" at once: still leave time to read the answer.
                var began = Date.now(), after = function () { setTimeout(next, Math.max(350, Math.min(readMs, reply.length * 45) - (Date.now() - began))); };
                u.onend = after;
                u.onerror = after;
                speechSynthesis.speak(u);
                V.wait = setTimeout(next, readMs + 9000);   // some phones never say they finished
                return;
            } catch (e) {}
        }
        V.wait = setTimeout(next, readMs);
    }
    function vPaintLang() {
        Array.prototype.forEach.call($('aigVoiceLang').children, function (b) { b.classList.toggle('is-on', b.getAttribute('data-lang') === V.lang); });
    }
    function vPaintMute() {
        var b = $('aigVoiceMute');
        b.classList.toggle('is-off', V.mute);
        b.firstElementChild.className = 'bi ' + (V.mute ? 'bi-volume-mute-fill' : 'bi-volume-up-fill');
    }
    function vMicOff() {
        if (V.stream) { V.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); V.stream = null; }
        if (V.ctx) { try { V.ctx.close(); } catch (e) {} V.ctx = null; V.an = null; }
    }
    function vOpen(mode) {
        if (!canHear || V.on) return;
        if (mode === 'chat' && S.left <= 0) { if (!isGift) openPay(); return; }
        V.on = true; V.mode = mode; V.tries = 0; V.lv = 0; V.aim = 0; V.floor = .012;
        // In the editor the voice panel DOCKS inside the chat column (on phones: the chat
        // sheet under the live preview), so the gift stays in view while you talk
        // (owner, 2026-12-15). Only the start page ("Say it") covers the screen.
        if (mode === 'chat') {
            if (vBox.parentNode !== $('aigChat')) $('aigChat').appendChild(vBox);
            vBox.classList.remove('aig');
            vBox.classList.add('aig-voice--dock');
        } else {
            if (vBox.parentNode !== document.body) document.body.appendChild(vBox);   // the site wrapper traps fixed layers
            vBox.classList.add('aig');
            vBox.classList.remove('aig-voice--dock');
        }
        vBox.classList.remove('is-out');
        vBox.hidden = false;
        $('aigVoiceMute').style.visibility = mode === 'idea' ? 'hidden' : '';
        vPaintLang(); vPaintMute();
        if (msg) msg.blur();
        vSet('pause', 'Allow the microphone to start…', true, 'One moment');
        cancelAnimationFrame(V.raf); vTick();
        navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (stream) {
            if (!V.on) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
            V.stream = stream;
            try {
                var AC = window.AudioContext || window.webkitAudioContext;
                V.ctx = new AC();
                if (V.ctx.state === 'suspended') V.ctx.resume();
                V.an = V.ctx.createAnalyser(); V.an.fftSize = 1024;
                V.buf = new Uint8Array(V.an.fftSize);
                V.ctx.createMediaStreamSource(stream).connect(V.an);
            } catch (e) { V.an = null; }
            vListen();
        }).catch(function (err) {
            if (!V.on) return;
            var blocked = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
            vSet('pause', blocked ? 'The microphone is blocked for this site. Allow it in your browser settings, then tap the mic.'
                : 'I could not find a microphone. Please type instead.', true, 'Mic is off');
        });
    }
    function vClose() {
        if (!V.on) return;
        V.on = false; V.xhr++;
        cancelAnimationFrame(V.raf); clearTimeout(V.wait);
        vStop(false); vMicOff();
        try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
        vBox.classList.add('is-out');
        setTimeout(function () { if (!V.on) { vBox.hidden = true; requestAnimationFrame(fitTop); } }, 280);
    }
    if (canHear && vBox) {
        if ($('aigMic')) { $('aigMic').hidden = false; $('aigMic').addEventListener('click', function () { vOpen('chat'); }); }
        if ($('aigMic0')) { $('aigMic0').hidden = false; $('aigMic0').addEventListener('click', function () { vOpen('idea'); }); }
        $('aigVoiceX').addEventListener('click', vClose);
        $('aigVoiceKeys').addEventListener('click', function () { var m = V.mode; vClose(); if (m === 'chat') { setTab('chat'); msg.focus(); } else { $('aigIdea').focus(); } });
        $('aigVoiceSee').addEventListener('click', function () { vClose(); setTab('preview'); });
        $('aigVoiceMic').addEventListener('click', function () {
            if (V.state === 'think') return;
            if (V.state === 'listen' && V.rec) {            // "I am done" / pause
                if (V.spoke) vStop(true); else { vStop(false); vSet('pause', 'Tap the mic to talk.', true); }
                return;
            }
            V.tries = 0;
            if (!V.stream) { V.on = false; vOpen(V.mode); return; }   // the permission was refused before: ask again
            vListen();
        });
        $('aigVoiceMute').addEventListener('click', function () {
            V.mute = !V.mute; vPaintMute();
            try { localStorage.setItem('aig-voice-mute', V.mute ? '1' : '0'); if (V.mute && window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
        });
        $('aigVoiceLang').addEventListener('click', function (e) {
            var b = e.target.closest('button[data-lang]'); if (!b) return;
            V.lang = b.getAttribute('data-lang') === 'en' ? 'en' : 'hi'; vPaintLang();
            try { localStorage.setItem('aig-voice-lang', V.lang); } catch (e2) {}
        });
        document.addEventListener('visibilitychange', function () {
            if (document.hidden && V.on && V.state === 'listen') { vStop(false); vSet('pause', 'Tap the mic to talk.', true); }
        });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && V.on) vClose(); });
    }

    /* ---------------- start ---------------- */

    (S.chat || []).forEach(function (m) { if (m && m.t) bubble(m.r === 'a' ? 'a' : (m.r === 'n' ? 'n' : 'u'), m.t); });
    $('aigUndo').hidden = !S.canUndo;
    fitTop();
    if (S.payload) {
        // A draft opens on the landing page with its Resume card (owner, 2026-12-15):
        // only a refresh made INSIDE the editor (history entry 'studio') stays there.
        // Paid gifts (isGift) always open the editor.
        var inStudio = isGift || (history.state && history.state.aig === 'studio');
        setStage(inStudio ? 'studio' : 'start');
        pills(null, true);
        show(0);
        setLeft(S.left);
        paintResume();
        if (!(S.chat || []).length && isGift) bubble('a', 'Your gift is ready. Tell me anything you would like to change, or send photos to add.');
        if (window.matchMedia('(max-width: 899px)').matches) setTab('preview');
    } else {
        setLeft(S.left);
    }
})();
