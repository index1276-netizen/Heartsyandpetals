/*
 * Gift details page → full-screen builder ("studio") → "Make it yours" popup.
 *
 * Works on any gift page that has the details block (#giftDetails) and the
 * usual builder (#giftBuilder with #buyBox). The builders' own code is never
 * changed; this only rearranges their DOM:
 *
 *  - names step and editor become one screen: #stepCustomize's fields move to
 *    the top of the editor column, and its own "Preview gift" button is
 *    pressed for the buyer once the names are in (until then the preview
 *    shows the sample gift);
 *  - the editor column and the phone preview fill the screen; on a phone the
 *    preview opens over the editor from a floating button;
 *  - #buyBox (price, seal, "send it to them", coupon, buyer details, pay) is
 *    moved as one node into the popup, so every listener on it keeps working.
 */
(function (w, d) {
    'use strict';

    var details = d.getElementById('giftDetails');
    var builder = d.getElementById('giftBuilder');
    var buyBox = d.getElementById('buyBox');
    if (!details || !builder) return;

    var root = d.documentElement;
    var title = details.getAttribute('data-title') || 'Your gift';
    var price = details.getAttribute('data-price') || '';
    var was = details.getAttribute('data-was') || '';
    var off = +(details.getAttribute('data-off') || 0);
    var demoUrl = details.getAttribute('data-demo') || '';
    var thumb = details.querySelector('.gd-card img');
    var HASH = '#make';
    var EDITOR = w.__EDITOR__ || null; // set on /editor/{token}
    var APP = w.__DSC_APP__ || ''; // 'android' / 'ios': the app opens the builder straight in the editor
    var PAY = '#pay';
    var phoneMq = w.matchMedia('(max-width: 899px)');

    function el(tag, cls, html) {
        var n = d.createElement(tag);
        if (cls) n.className = cls;
        if (html != null) n.innerHTML = html;
        return n;
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function visible(n) { return !!n && !n.hidden && !(n.parentElement && n.parentElement.closest('[hidden]')); }
    function resize() { try { w.dispatchEvent(new Event('resize')); } catch (e) {} }

    var toastEl = null, toastT = 0;
    function toast(msg) {
        if (!toastEl) { toastEl = el('div', 'gs-toast'); d.body.appendChild(toastEl); }
        toastEl.textContent = msg;
        toastEl.classList.add('is-on');
        clearTimeout(toastT);
        toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 4200);
    }

    /* ------------------------------------------------------------------ */
    /* 1. one screen instead of step 1 / step 2                            */
    /* ------------------------------------------------------------------ */

    var stepOne = d.getElementById('stepCustomize');
    var stepTwo = d.getElementById('stepPreview');
    var previewBtn = d.getElementById('previewBtn');
    var merged = false, namesBox = null;

    if (stepOne && stepTwo && previewBtn && !(stepOne.hidden && stepTwo.hidden)) {
        var oneBody = stepOne.querySelector('.gift-panel-body');
        var twoControls = stepTwo.querySelector('.gift-live-controls');
        if (oneBody && twoControls) {
            merged = true;
            namesBox = el('section', 'gs-names');
            namesBox.innerHTML = '<div class="gs-names-h"><span class="gs-names-ic"><i class="bi bi-person-heart"></i></span><div><b>Who is it for?</b><small>Their name and yours show up all through the gift.</small></div></div>';
            Array.prototype.slice.call(oneBody.childNodes).forEach(function (n) {
                if (n === previewBtn) return;
                namesBox.appendChild(n);
            });
            twoControls.insertBefore(namesBox, twoControls.firstChild);
            previewBtn.hidden = true;
            root.classList.add('gs-merged');
            stepOne.hidden = true;
            stepTwo.hidden = false;
            // The builders scroll between their two steps; in one screen that only jumps.
            stepOne.scrollIntoView = function () {};
            stepTwo.scrollIntoView = function () {};
        }
    }

    /* the editor column and the phone, wherever this builder keeps them */
    var layout = null;
    Array.prototype.forEach.call(builder.querySelectorAll('.gift-preview-layout'), function (l) {
        if (!layout && visible(l)) layout = l;
    });
    var controls = layout && layout.querySelector('.gift-live-controls');
    var wrap = layout && layout.querySelector('.gift-preview-wrap');
    if (layout && controls && wrap) {
        root.classList.add('gs-split');
        // Lines and buttons around the editor (a lead, the song, "Done") join its column.
        var host = layout.parentNode;
        var before = true;
        Array.prototype.slice.call(host.children).forEach(function (n) {
            if (n === layout) { before = false; return; }
            if (n === buyBox || /^(SCRIPT|STYLE)$/.test(n.tagName) || n.classList.contains('gift-panel-head')) return;
            if (before) controls.insertBefore(n, namesBox ? namesBox.nextSibling : controls.firstChild);
            else controls.appendChild(n);
        });
        setupDevices();
    } else {
        root.classList.add('gs-flow');
    }

    /* Desktop screens: see the gift as a phone or as a laptop browser. */
    function setupDevices() {
        var bar = el('div', 'gs-device');
        bar.setAttribute('role', 'tablist');
        bar.innerHTML = '<button type="button" data-dev="phone" role="tab"><i class="bi bi-phone"></i> Phone</button>'
            + '<button type="button" data-dev="desk" role="tab"><i class="bi bi-laptop"></i> Desktop</button>';
        wrap.insertBefore(bar, wrap.firstChild);
        var phone = wrap.querySelector('.gift-phone, .mjmb-phone');
        var KEYD = 'gs-device';
        function fit() {
            if (!phone || !root.classList.contains('gs-desk')) return;
            var availW = wrap.clientWidth - 56, availH = wrap.clientHeight - 130;
            var W = Math.max(320, Math.min(availW, 1120));
            var H = Math.max(260, Math.min(availH, Math.round(W * 0.66)));
            var top = 34, screenH = H - top, scale = W / 1280;
            wrap.style.setProperty('--gs-dw', W + 'px');
            wrap.style.setProperty('--gs-dh', H + 'px');
            wrap.style.setProperty('--gs-ds', String(scale));
            wrap.style.setProperty('--gs-sh', Math.round(screenH / scale) + 'px');
        }
        function set(dev, save) {
            var desk = dev === 'desk' && !phoneMq.matches;
            root.classList.toggle('gs-desk', desk);
            Array.prototype.forEach.call(bar.children, function (b) {
                var on = b.getAttribute('data-dev') === (desk ? 'desk' : 'phone');
                b.classList.toggle('is-on', on);
                b.setAttribute('aria-selected', on ? 'true' : 'false');
            });
            if (save) { try { localStorage.setItem(KEYD, desk ? 'desk' : 'phone'); } catch (e) {} }
            fit();
            setTimeout(resize, 30);
            setTimeout(fit, 60);
        }
        bar.addEventListener('click', function (e) {
            var b = e.target.closest('button[data-dev]');
            if (!b || b.classList.contains('is-on')) return;
            // The shown look's frame morphs from phone to laptop (or back).
            var frame = Array.prototype.filter.call(builder.querySelectorAll('.gift-preview-wrap .gift-phone, .gift-preview-wrap .mjmb-phone'), function (f) {
                return f.getClientRects().length && !f.closest('[hidden]');
            })[0] || phone;
            var go = function () { set(b.getAttribute('data-dev'), true); };
            if (w.dscDeviceMorph) w.dscDeviceMorph(frame, go); else go();
        });
        w.addEventListener('resize', function () { if (phoneMq.matches && root.classList.contains('gs-desk')) set('phone'); fit(); });
        var saved = 'phone';
        try { saved = localStorage.getItem(KEYD) || 'phone'; } catch (e) {}
        set(saved, false);
    }

    /* ------------------------------------------------------------------ */
    /* one name field, not two                                             */
    /* ------------------------------------------------------------------ */

    // Some looks ask again inside the editor for what "Who is it for?" already
    // has. The copy stays (the gift reads it) but is hidden and filled for them.
    var DUPES = [['giftTo', 'bsName'], ['giftFrom', 'bsFrom'], ['giftTo', 'mpTo'], ['giftFrom', 'mpFrom'], ['giftDid', 'giftDid2']];
    if (merged) {
        DUPES.forEach(function (pair) {
            var a = d.getElementById(pair[0]), b = d.getElementById(pair[1]);
            if (!a || !b || !namesBox.contains(a) || namesBox.contains(b)) return;
            var field = b.closest('.gift-field') || b.parentNode;
            if (field) field.classList.add('gs-dupe');
            if (!a.value.trim() && b.value.trim()) a.value = b.value;
            var copy = function () {
                if (b.value === a.value) return;
                b.value = a.value;
                b.dispatchEvent(new Event('input', { bubbles: true }));
                b.dispatchEvent(new Event('change', { bubbles: true }));
            };
            a.addEventListener('input', copy);
            a.addEventListener('change', copy);
            copy();
        });
    }

    // The same photo upload in both old steps (For Maa, Photo Puzzle): the
    // names box keeps its own (the preview needs it first), the copy goes.
    if (merged) {
        var p1 = d.getElementById('photoInput'), p2 = d.getElementById('photoInputPreview');
        if (p1 && p2 && namesBox.contains(p1) && !namesBox.contains(p2)) {
            var dup = p2.closest('.gift-field');
            if (dup) dup.classList.add('gs-dupe');
        }
    }

    /* ------------------------------------------------------------------ */
    /* step by step, like Bhai Dooj                                        */
    /* ------------------------------------------------------------------ */

    var ICONS = [
        [/variety|look/i, 'stars'], [/colou?r|theme|palette/i, 'palette'], [/photo|picture|polaroid|image/i, 'images'],
        [/song|music|audio|sound|track/i, 'music-note-beamed'], [/voice/i, 'mic'], [/letter|note|message|words|line/i, 'envelope-paper-heart'],
        [/date|day|year|anniversary|since/i, 'calendar-heart'], [/age/i, 'cake2'], [/question|quiz/i, 'patch-question'],
        [/sign/i, 'pen'], [/reel|video/i, 'camera-reels'], [/password|secret/i, 'shield-lock']
    ];
    function iconFor(t) {
        for (var i = 0; i < ICONS.length; i++) if (ICONS[i][0].test(t)) return ICONS[i][1];
        return 'pencil';
    }
    function cleanTitle(label) {
        var c = label.cloneNode(true);
        Array.prototype.forEach.call(c.querySelectorAll('span, small, i, em, .req'), function (x) { x.remove(); });
        return c.textContent.replace(/\s+/g, ' ').replace(/[:*]\s*$/, '').trim();
    }
    function makeStep(icon, titleText, sub) {
        var det = el('details', 'gift-acc gs-step');
        det.innerHTML = '<summary class="gift-acc-sum"><span class="gs-num"></span><span class="gift-acc-ico"><i class="bi bi-' + icon + '" aria-hidden="true"></i></span>'
            + '<span class="gift-acc-txt"><strong>' + esc(titleText) + '</strong>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>'
            + '<span class="gift-acc-chev" aria-hidden="true"><i class="bi bi-chevron-down"></i></span></summary><div class="gift-acc-body"></div>';
        return det;
    }
    var steps = [];
    function numberSteps() {
        var n = 0;
        steps.forEach(function (st) {
            var num = st.querySelector(':scope > summary .gs-num');
            if (!num) return;
            if (st.closest('[hidden]')) { num.textContent = ''; return; }
            n++;
            num.textContent = String(n);
        });
    }
    function follow(src, det) {
        // A field the builder shows or hides per look takes its step with it.
        var sync = function () {
            var gone = src.hidden || src.style.display === 'none';
            if (det.hidden !== gone) { det.hidden = gone; numberSteps(); }
        };
        sync();
        if ('MutationObserver' in w) new MutationObserver(sync).observe(src, { attributes: true, attributeFilter: ['hidden', 'style'] });
    }
    function stepify(box) {
        var kids = Array.prototype.slice.call(box.children);
        var current = null;
        kids.forEach(function (n) {
            if (/^(SCRIPT|STYLE)$/.test(n.tagName)) return;
            if (buyBox && (n === buyBox || n.contains(buyBox))) return; // the pay box goes to the popup
            // A look's own words editor (#surpriseEditor…): its sections become steps in place.
            if (n !== namesBox && !n.matches('.gift-field, .gift-form-grid, .gift-song-block, details') && n.querySelector('.gift-field, details.gift-acc')) {
                stepify(n);
                if ('MutationObserver' in w) new MutationObserver(numberSteps).observe(n, { attributes: true, attributeFilter: ['hidden', 'style'] });
                current = null;
                return;
            }
            if (n === namesBox) {
                var head = n.querySelector('.gs-names-h');
                if (head) head.remove();
                var st = makeStep('person-heart', 'Who is it for?', 'Their name and yours');
                st.open = true;
                box.insertBefore(st, n);
                st.querySelector('.gift-acc-body').appendChild(n);
                steps.push(st);
                current = null;
                return;
            }
            if (n.matches('details.gift-acc')) {
                var sum = n.querySelector(':scope > summary');
                if (sum && !sum.querySelector('.gs-num')) sum.insertBefore(el('span', 'gs-num'), sum.firstChild);
                n.classList.add('gs-step');
                steps.push(n);
                current = null;
                return;
            }
            var label = n.matches('.gift-field, .gift-form-grid, .gift-song-block') ? n.querySelector('label, .gift-song-head, h3, h4, strong') : null;
            if (n.matches('.gift-field, .gift-form-grid, .gift-song-block') && !n.classList.contains('gs-dupe')) {
                var t = n.matches('.gift-song-block') ? 'Background music' : (label ? cleanTitle(label) : '');
                if (!t) t = 'More';
                var step = makeStep(iconFor(t + ' ' + (label ? label.textContent : '')), t);
                box.insertBefore(step, n);
                step.querySelector('.gift-acc-body').appendChild(n);
                if (label && n.matches('.gift-field') && label.parentNode === n) label.classList.add('gs-lab-dup');
                // A price on the label (+₹49 for your own audio) stays in sight on the step itself.
                var tag = label && label.querySelector('.gift-live-tag');
                if (tag && /[₹$]/.test(tag.textContent)) {
                    var chip = el('span', 'gs-price-tag', esc(tag.textContent.trim()));
                    step.querySelector(':scope > summary .gift-acc-txt strong').appendChild(chip);
                }
                follow(n, step);
                steps.push(step);
                current = step;
                return;
            }
            // Hints, errors and buttons stay with the step above them.
            if (current && !n.matches('.gift-btn, button, .gift-error')) current.querySelector('.gift-acc-body').appendChild(n);
        });
        numberSteps();
    }
    if (controls) {
        stepify(controls);
        // One open at a time, like Bhai Dooj.
        controls.addEventListener('toggle', function (e) {
            var acc = e.target;
            if (!acc || !acc.classList || !acc.classList.contains('gs-step') || !acc.open) return;
            steps.forEach(function (o) { if (o !== acc && !o.contains(acc) && !acc.contains(o)) o.open = false; });
            jumpTo(acc);
            setTimeout(function () {
                var sum = acc.querySelector(':scope > summary');
                if (sum && sum.getBoundingClientRect().top < 70) sum.scrollIntoView({ block: 'start', behavior: 'smooth' });
            }, 30);
        }, true);
        if (steps[0]) { steps.forEach(function (x, i) { x.open = i === 0; }); }
    }

    /* Looks that start with sample photos: an emptied photo list brings
       them back in the gift, so say so under the list. */
    if (w.__GIFT_SAMPLES__) {
        Array.prototype.forEach.call(builder.querySelectorAll('.gift-photo-grid:not(.gift-photo-grid--one)'), function (grid) {
            var note = el('p', 'gs-photo-note', '<i class="bi bi-info-circle"></i> No photos here, so the gift shows its own sample pictures. Add yours to replace them.');
            grid.parentNode.insertBefore(note, grid.nextSibling);
            var paint = function () { note.hidden = grid.children.length > 0; };
            paint();
            if ('MutationObserver' in w) new MutationObserver(paint).observe(grid, { childList: true });
        });
    }

    /* Opening a step turns the preview to the screen it changes
       (the preview side is assets/js/gift-goto.js). */
    var jumpMsg = null;
    // Pages with several looks keep one preview per look; the shown one is the one to turn.
    function previewFrame() {
        // (an editor hosted in a frame, e.g. Boyfriend Board Exam, carries data-gs-skip: it is not the preview)
        var all = Array.prototype.slice.call(builder.querySelectorAll('.gift-preview-wrap iframe, iframe'))
            .filter(function (f) { return !f.hasAttribute('data-gs-skip'); });
        return all.filter(function (f) { return f.getClientRects().length && !f.closest('[hidden]'); })[0] || all[0] || null;
    }
    function sendJump() {
        var f = previewFrame();
        if (!jumpMsg || !f || !f.contentWindow) return;
        try { f.contentWindow.postMessage(jumpMsg, location.origin); } catch (e) {}
    }
    function jumpTo(acc) {
        // A step that holds other steps (a whole look's editor) has nothing of its own to show.
        if (acc.querySelector('.gs-step')) return;
        // A step inside a hidden block (Birthday Countdown's days past the count) is not on screen.
        if (acc.parentElement && acc.parentElement.closest('[hidden]')) return;
        var body = acc.querySelector(':scope > .gift-acc-body') || acc;
        // (file inputs carry their own `hidden`; what counts is whether their section is shown)
        var live = function (n) { return !(n.parentElement && n.parentElement.closest('[hidden]')) && n.type !== 'hidden'; };
        var texts = [];
        Array.prototype.forEach.call(body.querySelectorAll('input[type="text"], input:not([type]), textarea'), function (i) {
            if (!live(i)) return;
            // An empty field shows the gift's own default, which is usually its placeholder.
            var v = i.value.trim() || (/^e\.g\./i.test(i.placeholder || '') ? '' : (i.placeholder || '').trim());
            if (v) texts.push(v);
        });
        var first = !!acc.closest('.gs-names') || !!body.querySelector('#giftTo, #giftFrom');
        var photos = Array.prototype.some.call(body.querySelectorAll('input[type="file"]'), function (i) {
            return live(i) && !/audio|video/.test(i.getAttribute('accept') || '');
        });
        var stepEl = body.querySelector('[data-step]') || acc.closest('[data-step]');
        var step = stepEl ? parseInt(stepEl.getAttribute('data-step'), 10) : NaN;
        var titleEl = acc.querySelector(':scope > summary strong') || acc.querySelector(':scope > summary');
        // Picking a look or its colours changes every screen: stay where the preview is.
        if (titleEl && /^\s*(variety|colou?r theme)\s*$/i.test(titleEl.firstChild ? titleEl.firstChild.textContent : titleEl.textContent)) return;
        // On a phone the preview sits above the steps: the Preview button nods to say it moved.
        var pv = phoneMq.matches && d.querySelector('.gs-dock-pv');
        if (pv) { pv.classList.remove('is-ping'); void pv.offsetWidth; pv.classList.add('is-ping'); }
        jumpMsg = {
            type: 'dsc-goto', texts: texts.slice(0, 30), photos: photos, first: first,
            step: isNaN(step) ? null : step, title: titleEl ? titleEl.textContent.trim() : ''
        };
        sendJump();
    }
    // The preview reloads after a save: turn it back to the open step.
    (function () {
        Array.prototype.forEach.call(builder.querySelectorAll('iframe'), function (f) {
            f.addEventListener('load', function () { if (jumpMsg && f === previewFrame()) setTimeout(sendJump, 900); });
        });
    })();

    /* the preview: the sample until the names are in, then their own gift */
    var keyInputs = [];
    if (merged) {
        var frame = stepTwo.querySelector('.gift-preview-wrap iframe') || stepTwo.querySelector('iframe:not([data-gs-skip])');
        var nameInputs = Array.prototype.slice.call(namesBox.querySelectorAll('input[type="text"], input:not([type]), textarea'));
        keyInputs = nameInputs.filter(function (i) { return /^(giftTo|giftFrom)$/.test(i.id); });
        if (!keyInputs.length) keyInputs = nameInputs.slice(0, 2);
        var namesIn = function () { return keyInputs.every(function (i) { return i.value.trim() !== ''; }); };
        if (wrap) wrap.appendChild(el('div', 'gs-sample', '<i class="bi bi-stars"></i> Sample preview · write the names to see yours'));
        var showSample = function () {
            root.classList.add('gs-sampling');
            if (!frame || !demoUrl) return;
            if (String(frame.getAttribute('src') || '').indexOf('/gifts/demo/') === -1) frame.src = demoUrl;
        };
        // Another look picked before the names are in: the sample becomes that look's.
        var demoBase = demoUrl.split('?')[0];
        builder.addEventListener('click', function (e) {
            var b = e.target.closest && e.target.closest('.gift-variety[data-variety]');
            if (!b || !demoBase || namesIn()) return;
            setTimeout(function () {
                var on = builder.querySelector('.gift-variety.is-active[data-variety]') || b;
                var v = on.getAttribute('data-variety') || '';
                demoUrl = demoBase + (v ? '?variety=' + encodeURIComponent(v) : '');
                root.classList.add('gs-sampling');
                if (frame && frame.getAttribute('src') !== demoUrl) frame.src = demoUrl;
            }, 0);
        });
        var press = function () {
            if (!namesIn()) { showSample(); return; }
            root.classList.remove('gs-sampling');
            previewBtn.click();
        };
        var t = 0;
        nameInputs.forEach(function (i) {
            i.addEventListener('input', function () { clearTimeout(t); t = setTimeout(press, 900); });
        });
        // A photo the preview needs (Photo Puzzle) also refreshes it once it is uploaded.
        Array.prototype.forEach.call(namesBox.querySelectorAll('input[type="file"]'), function (f) {
            f.addEventListener('change', function () {
                [2500, 6000].forEach(function (ms) { setTimeout(function () { if (namesIn()) press(); }, ms); });
            });
        });
        // A preview saved without names comes back as "Preview expired": show the sample instead.
        if (frame) {
            frame.addEventListener('load', function () {
                try {
                    var doc = frame.contentDocument;
                    if (doc && /preview expired|access denied|403/i.test(doc.body ? doc.body.textContent.slice(0, 600) : '')) {
                        frame.removeAttribute('src');
                        showSample();
                    }
                } catch (e) {}
            });
        }
        var firstPress = function () {
            if (namesIn()) press();
            else showSample();
            setTimeout(resize, 60);
        };
        // 2026-12-25: this waited for window "load", which on a phone comes only after the
        // pay script, ad pixels and fonts (~14 s on slow 4G), so the gift showed up late.
        // Start as soon as the page is parsed; "load" is only a fallback if nothing started.
        // (Not named "go": this scope already has a var go = the bar's button.)
        var gsPreviewStarted = false;
        var gsStartPreview = function () { if (gsPreviewStarted) return; gsPreviewStarted = true; firstPress(); };
        if (d.readyState !== 'loading') setTimeout(gsStartPreview, 50);
        else d.addEventListener('DOMContentLoaded', function () { setTimeout(gsStartPreview, 50); });
        w.addEventListener('load', function () {
            setTimeout(function () {
                var src = frame ? String(frame.getAttribute('src') || '') : 'x';
                if (src === '' || src === 'about:blank') { gsPreviewStarted = false; gsStartPreview(); }
            }, 50);
        });
    }

    /* Looks that live on their own page. On an editor link, a look's link
       opens that look's editor (not its details page); a look whose builder
       swaps in a panel this studio never laid out (Thank You's Classic vs
       Being You) is opened the same way, so its preview comes with it. */
    var editorNew = EDITOR ? ((details.getAttribute('data-editor') || '').split('?')[0] || '/editor/new') : '';
    function lookEditor(path) { return editorNew + '?path=' + encodeURIComponent(path); }
    if (EDITOR) {
        Array.prototype.forEach.call(builder.querySelectorAll('a.gift-variety[href]'), function (a) {
            try {
                var u = new URL(a.href, location.href);
                if (u.origin === location.origin && /^\/gifts\//.test(u.pathname)) a.href = lookEditor(u.pathname.replace(/\/+$/, ''));
            } catch (e) {}
        });
    }
    if (layout && (EDITOR || APP)) {
        var slug = (details.getAttribute('data-path') || '').split('/')[2] || '';
        builder.addEventListener('click', function (e) {
            var b = e.target.closest && e.target.closest('button.gift-variety[data-variety]');
            if (!b || !slug) return;
            setTimeout(function () {
                if (visible(layout)) return;
                var path = '/gifts/' + slug + '/' + b.getAttribute('data-variety');
                location.href = EDITOR ? lookEditor(path) : path;
            }, 60);
        });
    }

    /* ------------------------------------------------------------------ */
    /* 2. the studio bar                                                   */
    /* ------------------------------------------------------------------ */

    var bar = el('div', 'gs-bar');
    bar.setAttribute('role', 'toolbar');
    bar.innerHTML = '<button type="button" class="gs-back" aria-label="Back to details"><i class="bi bi-arrow-left"></i><span>Details</span></button>'
        + '<div class="gs-title"><b>' + esc(title) + '</b></div>'
        + '<button type="button" class="gs-saved" title="Saved on this phone as you type"><i class="bi bi-cloud-check"></i><span>Saved</span></button>'
        + (buyBox ? '<button type="button" class="gs-go"><span>Create this gift</span>' + (price ? ' <span class="gs-go-p">' + esc(price) + '</span>' : '') + '<i class="bi bi-arrow-right"></i></button>' : '');
    builder.insertBefore(bar, builder.firstChild);

    // Phone: price and the button live at the bottom, like an app.
    var dock = null;
    if (buyBox) {
        dock = el('div', 'gs-dock');
        dock.innerHTML = '<div class="gs-dock-l"><span class="gs-dock-s"><i class="bi bi-cloud-check"></i> <span>Auto-saved</span></span>'
            + '<span class="gs-dock-p">' + (was ? '<del>' + esc(was) + '</del> ' : '') + '<b>' + esc(price) + '</b></span></div>'
            + (wrap ? '<button type="button" class="gs-dock-pv" aria-label="See the preview"><i class="bi bi-phone"></i><span>Preview</span></button>' : '')
            + '<button type="button" class="gs-dock-go">Create this gift <i class="bi bi-arrow-right"></i></button>';
        builder.appendChild(dock);
        var pvBtn = dock.querySelector('.gs-dock-pv');
        if (pvBtn) pvBtn.addEventListener('click', function () {
            var sc = builder.querySelector(':scope > .gift-panel:not([hidden])');
            if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // "Saving… / Saved": the builders save on their own as you type.
    var savedEls = [bar.querySelector('.gs-saved span'), dock && dock.querySelector('.gs-dock-s span')];
    var saveT = 0;
    builder.addEventListener('input', function () {
        savedEls.forEach(function (s) { if (s) s.textContent = 'Saving…'; });
        root.classList.add('gs-saving');
        clearTimeout(saveT);
        saveT = setTimeout(function () {
            savedEls.forEach(function (s, i) { if (s) s.textContent = i === 0 ? 'Saved' : 'Auto-saved'; });
            root.classList.remove('gs-saving');
        }, 1400);
    });
    // The old "save a draft to your account" strip goes; its button lives on here.
    bar.querySelector('.gs-saved').addEventListener('click', function () {
        var cloud = d.querySelector('#giftCloudBar .gift-cloud-bar__btn');
        if (cloud) { cloud.click(); toast('Saving a copy to your account…'); }
        else toast('Everything is saved on this phone as you type.');
    });

    /* ------------------------------------------------------------------ */
    /* 3. the "Make it yours" popup                                        */
    /* ------------------------------------------------------------------ */

    var co = null;
    // The pay button's label is the one live total (song, reveal, notify, coupon
    // all write it): every other price on screen follows it.
    function syncTotal() {
        var lab = d.getElementById('buyBtnLabel');
        if (!lab) return;
        var out = d.getElementById('gsTotal');
        if (out) out.innerHTML = lab.innerHTML.replace(/^[^<₹$]*/, '');
        var nowEl = lab.querySelector('.gift-price-now');
        var now = nowEl ? nowEl.textContent.trim() : (lab.textContent.match(/[₹$][\d,.]+/g) || []).pop();
        if (!now) return;
        var wasEl = lab.querySelector('.gift-price-was');
        var then = wasEl ? wasEl.textContent.trim() : '';
        Array.prototype.forEach.call(d.querySelectorAll('.gs-go-p, .gs-dock-p b, .gs-co-now'), function (n) { n.textContent = now; });
        Array.prototype.forEach.call(d.querySelectorAll('.gs-dock-p del, .gs-co-price del'), function (n) { if (then) n.textContent = then; });
        var pbAmt = d.getElementById('gsPbAmt');
        if (pbAmt) {
            pbAmt.textContent = now;
            var free = /free/i.test(now) || /^[₹$]0(\.0+)?$/.test(now.replace(/,/g, ''));
            var goTxt = d.getElementById('gsPbGoTxt');
            if (goTxt) goTxt.textContent = free ? 'Get it free' : 'Pay now';
        }
    }

    /*
     * Pay bar in the popup (owner, 2026-12-07): "Pay using ▲ Cashfree" + "₹X Total · Place Order".
     * Website, India only — where Cashfree is on (layout sets __GIFT_CF_SESSION__); the apps
     * and USD keep the plain button. The pick goes to dsc-pay.js as __DSC_PAY_GATE__.
     * To add PhonePe etc.: one more row here and its case in dsc-pay.js.
     */
    var PAY_GATES = [
        { id: 'cf', name: 'Cashfree', sub: 'UPI, cards & netbanking', logo: '/assets/images/payments/cashfree.svg' },
        { id: 'rzp', name: 'Razorpay', sub: 'UPI, cards & wallets', logo: '/assets/images/payments/razorpay.svg' }
    ];
    // PhonePe (2026-12-09) leads the list when the server turned it on. The
    // flags are printed after this file loads, so add it when the bar is built.
    function addPhonePeGate() {
        if (w.__GIFT_PP_SESSION__ && !PAY_GATES.some(function (g) { return g.id === 'pp'; })) {
            // Shown as payment METHODS, not "PhonePe" — owner: buyers must not think
            // only the PhonePe app works (PhonePe PG takes every UPI app + cards).
            // Order (owner, 2026-12-10): Cashfree, then PhonePe, then Razorpay.
            PAY_GATES.splice(1, 0, { id: 'pp', name: 'UPI, Cards & Netbanking', sub: 'Any UPI app · cards · netbanking', logo: '/assets/images/payments/upi-cards.svg' });
        }
        // Razorpay off on the India website (owner, 2026-12-12) → not in the list.
        if (w.__GIFT_RZP_OFF__ === true && (w.__GIFT_CF_SESSION__ || w.__GIFT_PP_SESSION__)) {
            PAY_GATES = PAY_GATES.filter(function (g) { return g.id !== 'rzp'; });
        }
        // PayU (2026-12-22): test mode, the server prints the flag for admins only.
        if (w.__GIFT_PAYU_UPI__ && !PAY_GATES.some(function (g) { return g.id === 'payu'; })) {
            PAY_GATES.push({ id: 'payu', name: 'PayU', sub: (w.__GIFT_PAYU_TEST__ === false ? 'Live' : 'Test mode') + ' · admins only', logo: '/assets/images/payments/payu.svg' });
        }
        // Cashfree switched off (auto failover / not set up) → not in the list.
        if (!w.__GIFT_CF_SESSION__) {
            PAY_GATES = PAY_GATES.filter(function (g) { return g.id !== 'cf'; });
        }
    }
    function payGate(id) { return PAY_GATES.filter(function (g) { return g.id === id; })[0] || PAY_GATES[0]; }
    function paintPayBar() {
        var bar = d.getElementById('gsPayBar');
        if (!bar) return;
        var g = payGate(w.__DSC_PAY_GATE__);
        var logo = bar.querySelector('.gs-pb-using .gs-pb-logo');
        logo.src = g.logo; logo.alt = g.name;
        bar.querySelector('.gs-pb-sub').textContent = g.sub;
        Array.prototype.forEach.call(bar.querySelectorAll('[data-gs-gate]'), function (b) {
            var on = b.getAttribute('data-gs-gate') === g.id;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
    }
    function pickerOpen(open) {
        var bar = d.getElementById('gsPayBar');
        if (!bar) return;
        var list = bar.querySelector('.gs-pb-list');
        var btn = bar.querySelector('.gs-pb-using');
        list.hidden = !open;
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        btn.classList.toggle('is-open', open);
    }
    function buildPayBar(foot, btn) {
        if (d.getElementById('gsPayBar') || !(w.__GIFT_CF_SESSION__ || w.__GIFT_PP_SESSION__ || w.__GIFT_PAYU_UPI__) || !btn) return;
        addPhonePeGate();
        if (!w.__DSC_PAY_GATE__) {
            var ppBack = /[?&]pp=failed(?:&|$)/.test(w.location.search || '');
            // came back from a failed PhonePe page: the next in the rotation is Razorpay
            w.__DSC_PAY_GATE__ = ppBack ? (payGate('rzp').id === 'rzp' ? 'rzp' : (w.__GIFT_CF_SESSION__ ? 'cf' : PAY_GATES[0].id))
                : (w.__GIFT_CF_SESSION__ && w.__GIFT_CF_DEFAULT__ !== false) ? 'cf'
                : ((w.__GIFT_PP_SESSION__ && w.__GIFT_PP_DEFAULT__ === true) ? 'pp' : PAY_GATES[0].id);
        }
        var bar = el('div', 'gs-pb');
        bar.id = 'gsPayBar';
        bar.innerHTML = '<div class="gs-pb-list" role="listbox" aria-label="Pay using" hidden><p>Pay using</p>'
            + PAY_GATES.map(function (g) {
                return '<button type="button" role="option" class="gs-pb-opt" data-gs-gate="' + g.id + '">'
                    + '<span class="gs-pb-optx"><img class="gs-pb-logo" src="' + esc(g.logo) + '" alt="' + esc(g.name) + '"><small>' + esc(g.sub) + '</small></span>'
                    + '<span class="gs-pb-dot" aria-hidden="true"></span></button>';
            }).join('') + '</div>'
            + '<button type="button" class="gs-pb-using" aria-haspopup="listbox" aria-expanded="false">'
            + '<span class="gs-pb-lbl">Pay using <span class="gs-pb-caret" aria-hidden="true"></span></span>'
            + '<span class="gs-pb-row"><img class="gs-pb-logo" alt=""></span>'
            + '<small class="gs-pb-sub"></small></button>';
        foot.classList.add('gs-co-foot--bar');
        btn.parentNode.insertBefore(bar, btn);
        bar.appendChild(btn);
        if (!btn.querySelector('.gs-pb-go')) {
            btn.insertAdjacentHTML('beforeend', '<span class="gs-pb-amt"><b id="gsPbAmt"></b><small>Total</small></span>'
                + '<span class="gs-pb-go"><span id="gsPbGoTxt">Pay now</span> <i class="bi bi-chevron-right"></i></span>');
        }
        bar.addEventListener('click', function (e) {
            if (e.target.closest('.gs-pb-using')) { pickerOpen(bar.querySelector('.gs-pb-list').hidden); return; }
            var opt = e.target.closest('[data-gs-gate]');
            if (opt) { w.__DSC_PAY_GATE__ = opt.getAttribute('data-gs-gate'); paintPayBar(); pickerOpen(false); }
        });
        d.addEventListener('click', function (e) { if (!e.target.closest('#gsPayBar')) pickerOpen(false); });
        // dsc-pay.js moved to the next gateway after a failed payment: show it here too
        d.addEventListener('dsc:paygate', paintPayBar);
        paintPayBar();
    }
    function fillPopup() {
        if (!co) return;
        var r = d.getElementById('giftReveal') || d.getElementById('giftNotify');
        if (r && r.parentNode === buyBox && !buyBox.querySelector('.gs-co-l--extra')) {
            buyBox.insertBefore(el('p', 'gs-co-l gs-co-l--extra', 'Make it extra special <span>optional</span>'), r);
        }
        var grid = buyBox.querySelector(':scope > .gift-form-grid');
        if (grid) {
            // Always right above the fields (the coupon box gets slotted in before them later).
            var you = buyBox.querySelector('.gs-co-l--you') || el('p', 'gs-co-l gs-co-l--you', 'Where we send your link');
            if (grid.previousElementSibling !== you) buyBox.insertBefore(you, grid);
            // The iOS app fills these from the account and hides them: no heading over nothing.
            you.hidden = !Array.prototype.some.call(grid.querySelectorAll('.gift-field'), function (f) {
                return !f.hidden && getComputedStyle(f).display !== 'none';
            });
        }
        var flow = d.getElementById('giftPayFlow');
        if (flow && flow.parentNode === buyBox) co.querySelector('.gs-co-flow').appendChild(flow);
        var btn = d.getElementById('buyBtn');
        if (btn && !d.getElementById('gsTotal')) {
            // Total, any error and the pay button stay pinned at the bottom while the rest scrolls.
            var foot = el('div', 'gs-co-foot');
            btn.parentNode.insertBefore(foot, btn);
            foot.appendChild(el('div', 'gs-co-total', '<span>Total</span><b id="gsTotal"></b>'));
            var err = d.getElementById('buyError');
            if (err) foot.appendChild(err);
            foot.appendChild(btn);
        }
        var footBar = buyBox.querySelector('.gs-co-foot');
        if (footBar) buildPayBar(footBar, d.getElementById('buyBtn'));
        // "Secured by…" and the ways to pay sit right under the button, always in view.
        var footEl = buyBox.querySelector('.gs-co-foot');
        if (footEl) {
            var methods = d.getElementById('giftPayMethods');
            if (methods && methods.parentNode !== footEl) footEl.appendChild(methods);
            Array.prototype.forEach.call(buyBox.querySelectorAll(':scope > .gift-muted'), function (m) {
                if (m.querySelector('.bi-shield-check') || /secured/i.test(m.textContent)) { m.classList.add('gs-co-secure'); footEl.appendChild(m); }
            });
        }
        syncTotal();
    }
    if (buyBox) {
        var included = [
            ['link-45deg', 'Private link + QR code'], ['pencil-square', 'Edit it any time after'],
            ['phone', 'Opens on any phone, no app'], ['infinity', 'One-time, no subscription'],
            ['eye', 'Preview free till you pay'], ['headset', 'Real humans if you need help']
        ];
        co = el('div', 'gs-co');
        co.setAttribute('role', 'dialog');
        co.setAttribute('aria-modal', 'true');
        co.setAttribute('aria-label', 'Create this gift');
        co.innerHTML = '<div class="gs-co-b">'
            + '<aside class="gs-co-sum">'
            + (thumb ? '<div class="gs-co-art"><img alt="" src="' + esc(thumb.currentSrc || thumb.src) + '"></div>' : '')
            + '<div class="gs-co-gift"><small>Your gift</small><b>' + esc(title) + '</b>'
            + '<div class="gs-co-price"><span class="gs-co-now">' + esc(price) + '</span>' + (was ? '<del>' + esc(was) + '</del>' : '') + (off > 0 ? '<em>' + off + '% off</em>' : '') + '</div></div>'
            + '<div class="gs-co-inc"><small>Always included</small><ul>' + included.map(function (x) { return '<li><i class="bi bi-' + x[0] + '"></i>' + esc(x[1]) + '</li>'; }).join('') + '</ul></div>'
            + '<div class="gs-co-flow"></div>'
            + '</aside>'
            + '<div class="gs-co-main">'
            + '<div class="gs-co-h"><div><b>Almost there</b><small><i class="bi bi-heart-fill"></i> Your gift is ready, one last step</small></div>'
            + '<button type="button" class="gs-co-x" aria-label="Close"><i class="bi bi-x-lg"></i></button></div>'
            + '<div class="gs-co-body"></div>'
            + '</div></div>';
        d.body.appendChild(co);
        co.querySelector('.gs-co-body').appendChild(buyBox);
        var lab = d.getElementById('buyBtnLabel');
        if (lab && 'MutationObserver' in w) new MutationObserver(syncTotal).observe(lab, { childList: true, subtree: true, characterData: true });
        syncTotal();
        fillPopup();
        // The add-on and coupon boxes are built by their own scripts, maybe after this one.
        if (d.readyState !== 'complete') w.addEventListener('load', fillPopup);
        setTimeout(fillPopup, 600);
    }

    var lastFocus = null;
    var payPop = false;
    function emptyName() {
        for (var i = 0; i < keyInputs.length; i++) if (!keyInputs[i].value.trim()) return keyInputs[i];
        return null;
    }
    function openCheckout() {
        if (!co) return;
        if (!studioShown) openStudio(true);
        var empty = merged ? emptyName() : null;
        if (empty) {
            toast('Add the names first, then pay.');
            var det = empty.closest('details');
            if (det) det.open = true;
            empty.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(function () { empty.focus({ preventScroll: true }); }, 350);
            return;
        }
        lastFocus = d.activeElement;
        if (location.hash === HASH || ((EDITOR || APP) && location.hash !== PAY)) { try { history.pushState({ gs: 2 }, '', PAY); } catch (e) {} }
        root.classList.remove('gs-pv-open');
        fillPopup();
        co.classList.add('is-on');
        root.classList.add('gs-co-on');
        if (typeof w.DilSeGiftCouponSync === 'function') { try { w.DilSeGiftCouponSync(); } catch (e) {} }
        setTimeout(function () {
            var first = co.querySelector('#buyerName');
            if (first && !first.value && !phoneMq.matches) first.focus({ preventScroll: true });
        }, 260);
    }
    function closeCheckout(fromPop) {
        if (!co || !co.classList.contains('is-on')) return;
        // Our own history.back(): the popstate it fires must not read as the phone's Back
        // (in the editor that left the page: 2026-12-17, "Get it free" on an empty book).
        if (!fromPop && location.hash === PAY) { payPop = true; try { history.back(); } catch (e) {} }
        co.classList.remove('is-on');
        root.classList.remove('gs-co-on');
        if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    }
    if (co) {
        co.querySelector('.gs-co-x').addEventListener('click', function () { closeCheckout(false); });
        co.addEventListener('click', function (e) { if (e.target === co) closeCheckout(false); });
    }

    /* Builders that used to scroll down to the pay box now open the popup. */
    [buyBox, d.getElementById('stepBuy'), d.getElementById('buyBtn')].forEach(function (n) {
        if (n) n.scrollIntoView = function () { openCheckout(); };
    });

    /* A builder that sends the buyer back to a missing field focuses it in
       the editor: close the popup so they see it, and repeat the message. */
    var buyError = d.getElementById('buyError');
    builder.addEventListener('focusin', function () {
        if (!co || !co.classList.contains('is-on')) return;
        closeCheckout(false);
        if (buyError && !buyError.hidden && buyError.textContent.trim()) toast(buyError.textContent.trim());
    });

    /* ------------------------------------------------------------------ */
    /* 4. open / close                                                     */
    /* ------------------------------------------------------------------ */

    var studioShown = false;
    function openStudio(fromCode) {
        if (studioShown) return;
        studioShown = true;
        root.classList.add('gs-on');
        // The layout painted a loader over the unbuilt form (editor links, the apps); the studio is laid out now.
        root.classList.remove('gs-booting');
        if (!fromCode && location.hash !== HASH) {
            try { history.pushState({ gs: 1 }, '', HASH); } catch (e) {}
        }
        builder.scrollTop = 0;
        if (controls) controls.scrollTop = 0;
        // Builders size their phone previews on resize; they were hidden until now.
        setTimeout(resize, 60);
        setTimeout(resize, 400);
        Array.prototype.forEach.call(d.querySelectorAll('[data-studio-label]'), function (s) { s.textContent = 'Continue your gift'; });
        // "Draft restored on this phone…" is a toast in here, not a strip above the preview.
        setTimeout(function () {
            var banner = d.getElementById('giftDraftBanner');
            if (banner && !banner.hidden && banner.textContent.trim()) toast(banner.textContent.trim().split(/\n/)[0].slice(0, 120));
        }, 900);
    }
    function closeStudio(fromPop) {
        closeCheckout(true);
        // In the apps the editor is the page; their own back button leaves it.
        if (APP) return;
        // The editor is its own page: "Details" goes back to the gift page
        // (a guest with work in it is asked to save it to an account first).
        if (EDITOR) { leaveEditor(); return; }
        root.classList.remove('gs-pv-open');
        if (!studioShown) return;
        studioShown = false;
        root.classList.remove('gs-on');
        if (!fromPop && location.hash === HASH) {
            try { history.back(); } catch (e) {}
        }
    }

    // On the gift page the "Make it yours" buttons are plain links to /editor/new.
    bar.querySelector('.gs-back').addEventListener('click', function () { closeStudio(false); });
    var go = bar.querySelector('.gs-go');
    if (go) go.addEventListener('click', openCheckout);
    if (dock) dock.querySelector('.gs-dock-go').addEventListener('click', openCheckout);

    w.addEventListener('popstate', function (e) {
        if (payPop) { payPop = false; return; }
        if (location.hash === PAY) return;
        if (APP) { closeCheckout(true); return; }
        if (EDITOR) {
            if (co && co.classList.contains('is-on')) { closeCheckout(true); return; }
            // The phone's back button: the same "save it first?" question.
            if (!guarded) return;
            if (stay && stay.classList.contains('is-on')) { hideStay(); try { history.pushState({ gsGuard: 1 }, '', location.href); } catch (x) {} return; }
            if (saveSheet && saveSheet.classList.contains('is-on')) { hideSave(); try { history.pushState({ gsGuard: 1 }, '', location.href); } catch (x) {} return; }
            if (askLeave()) { try { history.pushState({ gsGuard: 1 }, '', location.href); } catch (x) {} return; }
            guarded = false;
            location.href = EDITOR.details;
            return;
        }
        if (co && co.classList.contains('is-on')) closeCheckout(true);
        if (location.hash !== HASH) closeStudio(true);
        else openStudio(true);
    });
    d.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (co && co.classList.contains('is-on')) { closeCheckout(false); return; }
        root.classList.remove('gs-pv-open');
    });

    w.DilSeStudio = { open: openStudio, close: closeStudio, checkout: openCheckout };

    /* Someone halfway through a gift lands straight back in the builder. */
    if (location.hash === PAY) { try { history.replaceState({ gs: 1 }, '', EDITOR ? location.pathname + location.search : HASH); } catch (e) {} }
    /* ------------------------------------------------------------------ */
    /* 5. guests: save the draft to an account before leaving              */
    /* ------------------------------------------------------------------ */

    var dirty = false, guarded = false, saveSheet = null;
    var guest = !!EDITOR && !EDITOR.saved;
    builder.addEventListener('input', function (e) { if (!e.target.closest || !e.target.closest('#buyBox')) dirty = true; });
    builder.addEventListener('change', function (e) { if (e.target && e.target.type === 'file') dirty = true; });
    function hasWork() { return dirty || (EDITOR && EDITOR.hasWork); }

    function buildSaveSheet() {
        saveSheet = el('div', 'gs-save');
        saveSheet.setAttribute('role', 'dialog');
        saveSheet.setAttribute('aria-modal', 'true');
        saveSheet.innerHTML = '<div class="gs-save-b">'
            + '<button type="button" class="gs-save-x" aria-label="Keep editing"><i class="bi bi-x-lg"></i></button>'
            + '<span class="gs-save-art" aria-hidden="true"><span class="gs-save-env"><i class="gs-save-flap"></i><i class="gs-save-heart bi bi-heart-fill"></i></span>'
            + '<i class="gs-save-f gs-save-f1 bi bi-stars"></i><i class="gs-save-f gs-save-f2 bi bi-heart"></i><i class="gs-save-f gs-save-f3 bi bi-gift"></i></span>'
            + '<b class="gs-save-t">Your gift is looking lovely</b>'
            + '<span class="gs-save-code" hidden><i class="bi bi-ticket-perforated"></i><span></span></span>'
            + '<p class="gs-save-p">Save it before you go? Right now it lives on this link for ' + (EDITOR.days || 30) + ' days. Log in and it stays in your account for good.</p>'
            + '<ul class="gs-save-l">'
            + '<li><i class="bi bi-images"></i><span>Words, photos &amp; song kept</span></li>'
            + '<li><i class="bi bi-phone"></i><span>Finish on any phone</span></li>'
            + '<li><i class="bi bi-lightning-charge"></i><span>20 sec: WhatsApp or Google</span></li>'
            + '</ul>'
            + '<a class="gs-save-go" href="' + esc(EDITOR.login) + '"><i class="bi bi-heart-fill"></i> Log in &amp; save my gift</a>'
            + '<button type="button" class="gs-save-stay">Keep editing</button>'
            + '<button type="button" class="gs-save-leave"><i class="bi bi-arrow-left"></i> Leave without saving</button>'
            + '</div>';
        d.body.appendChild(saveSheet);
        saveSheet.querySelector('.gs-save-x').addEventListener('click', hideSave);
        saveSheet.querySelector('.gs-save-stay').addEventListener('click', hideSave);
        saveSheet.addEventListener('click', function (e) { if (e.target === saveSheet) hideSave(); });
        saveSheet.querySelector('.gs-save-leave').addEventListener('click', function () {
            guest = false;
            location.href = EDITOR.details;
        });
    }
    function hideSave() { if (saveSheet) saveSheet.classList.remove('is-on'); }
    /** Show the question if it applies; true when it was shown. */
    function askSave() {
        if (!guest || !hasWork() || !EDITOR.login) return false;
        if (!saveSheet) buildSaveSheet();
        // Name the person it is for, when the names box has it.
        var f = d.getElementById('giftTo');
        var their = f && f.value !== f.defaultValue && !/\{\{/.test(f.value || '') ? (f.value || '').trim().split(/\s+/)[0].slice(0, 18) : '';
        saveSheet.querySelector('.gs-save-t').textContent = (their ? their + '\u2019s gift' : 'Your gift') + ' is looking lovely';
        // A claimed 10% code is waiting: say so, it is a reason to come back.
        var chip = saveSheet.querySelector('.gs-save-code');
        chip.hidden = !stayCode;
        if (stayCode) chip.querySelector('span').textContent = stayPct + '% off code ' + stayCode + ' waits at checkout';
        saveSheet.classList.add('is-on');
        return true;
    }
    function theirName() {
        var f = d.getElementById('giftTo');
        return f && f.value !== f.defaultValue && !/\{\{/.test(f.value || '') ? (f.value || '').trim().split(/\s+/)[0].slice(0, 18) : '';
    }

    /* "Wait, 10% off": asked once, before the save question. One code per
       person (StayCoupon.php); it lands in the checkout's coupon box. */
    var stayInfo = (EDITOR && EDITOR.stay) || { state: 'none' };
    var stayState = stayInfo.state, stayCode = stayInfo.code || '', stayPct = stayInfo.pct || 10, stay = null;
    function money(n) { return w.giftMoney ? w.giftMoney(n) : String(Math.round(n)); }
    function buildStay() {
        stay = el('div', 'gs-stay');
        stay.setAttribute('role', 'dialog');
        stay.setAttribute('aria-modal', 'true');
        stay.setAttribute('aria-labelledby', 'gsStayT');
        stay.innerHTML = '<div class="gs-stay-b">'
            + '<button type="button" class="gs-stay-x" aria-label="Keep editing"><i class="bi bi-x-lg"></i></button>'
            + '<div class="gs-stay-tk" aria-hidden="true">'
            + '<i class="gs-stay-sp gs-stay-sp1 bi bi-stars"></i><i class="gs-stay-sp gs-stay-sp2 bi bi-heart-fill"></i><i class="gs-stay-sp gs-stay-sp3 bi bi-star-fill"></i>'
            + '<div class="gs-stay-tk-in"><span class="gs-stay-tk-l"><b>' + stayPct + '%</b><small>off</small></span>'
            + '<span class="gs-stay-tk-r"><small>One-time gift</small><em class="gs-stay-tk-code">just for you</em></span></div></div>'
            + '<b class="gs-stay-t" id="gsStayT">Wait, here\u2019s 10% off</b>'
            + '<p class="gs-stay-p"></p>'
            + '<p class="gs-stay-price" hidden></p>'
            + '<button type="button" class="gs-stay-go"><i class="bi bi-gift-fill"></i> <span>Claim 10% &amp; finish my gift</span></button>'
            + '<button type="button" class="gs-stay-no">No thanks, I\u2019ll leave</button>'
            + '<p class="gs-stay-fine"><i class="bi bi-shield-check"></i> One use only &middot; valid 48 hours &middot; applied at checkout</p>'
            + '</div>';
        d.body.appendChild(stay);
        stay.querySelector('.gs-stay-x').addEventListener('click', hideStay);
        stay.addEventListener('click', function (e) { if (e.target === stay) hideStay(); });
        stay.querySelector('.gs-stay-go').addEventListener('click', claimStay);
        stay.querySelector('.gs-stay-no').addEventListener('click', function () {
            stayState = 'none';
            hideStay();
            postStay('no');
            if (!askSave()) location.href = EDITOR.details;
        });
    }
    function hideStay() { if (stay) stay.classList.remove('is-on', 'is-won'); }
    function postStay(answer) {
        var fd = new FormData();
        var m = d.querySelector('meta[name="csrf-token"]');
        fd.append('_csrf_token', m ? m.content : '');
        if (answer) fd.append('answer', answer);
        return fetch(EDITOR.stayUrl, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.json(); });
    }
    function useCode(code, pct) {
        stayCode = code; stayPct = pct || 10; stayState = 'code';
        try { localStorage.setItem('dsc_bot_coupon', JSON.stringify({ code: code, exp: Date.now() + 48 * 3600 * 1000 })); } catch (e) {}
        if (w.DilSeGiftCouponApi && w.DilSeGiftCouponApi.applyCode) w.DilSeGiftCouponApi.applyCode(code);
    }
    function claimStay() {
        var go = stay.querySelector('.gs-stay-go');
        go.disabled = true;
        go.querySelector('span').textContent = 'Getting your code\u2026';
        postStay('').then(function (r) {
            if (!r || !r.ok || !r.code) throw new Error((r && r.message) || 'x');
            useCode(r.code, r.pct);
            stay.querySelector('.gs-stay-tk-code').textContent = r.code;
            stay.querySelector('.gs-stay-t').textContent = 'Yay, 10% is yours!';
            stay.querySelector('.gs-stay-p').textContent = 'We\u2019ve put it on your gift. You\u2019ll see the lower price when you tap Make it yours.';
            stay.classList.add('is-won');
            setTimeout(function () { hideStay(); toast('10% off applied \u2713  Code ' + r.code + ' is in your checkout.'); }, 1900);
        }).catch(function (e) {
            stayState = 'none';
            hideStay();
            toast(e && e.message && e.message !== 'x' ? e.message : 'Couldn\u2019t get the code right now. Please try again.');
        }).then(function () {
            go.disabled = false;
            go.querySelector('span').textContent = 'Claim 10% & finish my gift';
        });
    }
    function askStay() {
        if (stayState !== 'offer' || !hasWork() || !EDITOR.stayUrl) return false;
        if (!stay) buildStay();
        var their = theirName();
        stay.querySelector('.gs-stay-p').textContent = their
            ? 'You\u2019re so close to finishing ' + their + '\u2019s gift. Stay a little longer and take 10% off, our treat.'
            : 'You\u2019re so close to finishing. Stay a little longer and take 10% off your gift, our treat.';
        var price = stay.querySelector('.gs-stay-price');
        var sub = w.DilSeGiftCouponApi && w.DilSeGiftCouponApi.currentSubtotal ? Number(w.DilSeGiftCouponApi.currentSubtotal()) : 0;
        if (sub > 0) {
            var now = Math.round(sub * 0.9 * 100) / 100;
            price.innerHTML = '<del>' + esc(money(sub)) + '</del> <b>' + esc(money(now)) + '</b> <span>with your code</span>';
            price.hidden = false;
        }
        stay.classList.add('is-on');
        setTimeout(function () { var g = stay.querySelector('.gs-stay-go'); if (g) try { g.focus({ preventScroll: true }); } catch (e) {} }, 60);
        return true;
    }
    /** Leaving the editor: 10% offer first, then (guests) the save question. */
    function askLeave() { return askStay() || askSave(); }

    function leaveEditor() {
        if (askLeave()) return;
        location.href = EDITOR.details;
    }

    if (APP) openStudio(true);
    if (EDITOR) {
        openStudio(true); // the layout already painted it open
        // A code claimed earlier (other tab, before a reload) is put on again.
        if (stayState === 'code' && stayCode) setTimeout(function () { useCode(stayCode, stayPct); }, 400);
        if (guest || stayState === 'offer') {
            // One extra history step, so the phone's back button asks first. It
            // is added on the first tap or keystroke: browsers skip history
            // entries a page adds before the visitor has touched it.
            var arm = function () {
                if (guarded) return;
                try { history.pushState({ gsGuard: 1 }, '', location.href); guarded = true; } catch (e) {}
                builder.removeEventListener('pointerdown', arm, true);
                builder.removeEventListener('keydown', arm, true);
            };
            builder.addEventListener('pointerdown', arm, true);
            builder.addEventListener('keydown', arm, true);
        }
        if (guest) {
            var savedBtn = bar.querySelector('.gs-saved');
            if (savedBtn) {
                savedBtn.title = 'Log in to keep this draft in your account';
                savedBtn.addEventListener('click', function (e) { e.stopImmediatePropagation(); if (!askSave()) { dirty = true; askSave(); } }, true);
            }
        } else if (EDITOR.saved) {
            var sb = bar.querySelector('.gs-saved span');
            if (sb) sb.textContent = 'Saved to account';
            if (EDITOR.justSaved) setTimeout(function () { toast('Saved to your account ✓  Find it any time under My account → Drafts.'); }, 700);
        }
    }

    /* Phone: a slim price + button bar once the hero's own button scrolls away. */
    var heroBtn = details.querySelector('.gd-ctas [data-studio-open]');
    if (heroBtn && 'IntersectionObserver' in w) {
        new IntersectionObserver(function (en) {
            root.classList.toggle('gd-show-sticky', !en[0].isIntersecting && en[0].boundingClientRect.top < 0);
        }).observe(heroBtn);
    }
})(window, document);
