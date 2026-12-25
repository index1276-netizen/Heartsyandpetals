/* DilSeCraft homepage behaviour — nav, reveal, occasion filter, reels. */
(function () {
    'use strict';

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ── sticky navbar + mobile sheet ──────────────────────────────────── */
    var nav = document.getElementById('dscNav');
    var burger = document.getElementById('dscBurger');
    var sheet = document.getElementById('dscNavSheet');

    if (nav) {
        var onScroll = function () {
            nav.classList.toggle('is-stuck', window.scrollY > 8);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
    }

    if (burger && sheet) {
        var setSheet = function (open) {
            burger.setAttribute('aria-expanded', open ? 'true' : 'false');
            sheet.classList.toggle('is-open', open);
            sheet.setAttribute('aria-hidden', open ? 'false' : 'true');
        };
        burger.addEventListener('click', function () {
            setSheet(burger.getAttribute('aria-expanded') !== 'true');
        });
        sheet.addEventListener('click', function (e) {
            if (e.target.tagName === 'A') setSheet(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') setSheet(false);
        });
    }

    /* ── scroll reveal ─────────────────────────────────────────────────── */
    var revealables = [].slice.call(document.querySelectorAll('.rv'));
    // Whatever is already on screen stays shown; only what is further down waits for its fade-in.
    // (.rv-on turns the hidden state on, so a slow or reloaded page is never blank until this file runs.)
    var vh = window.innerHeight || document.documentElement.clientHeight || 800;
    revealables = revealables.filter(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) { el.classList.add('in'); return false; }
        return true;
    });
    document.documentElement.classList.add('rv-on');
    if (reduced || !('IntersectionObserver' in window)) {
        revealables.forEach(function (el) { el.classList.add('in'); });
    } else {
        var revealer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('in');
                revealer.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
        revealables.forEach(function (el) { revealer.observe(el); });
    }

    /* ── hero video: one file, fetched only after the page has loaded ──── */
    /* The poster image is what paints first (LCP). The video is picked by
       screen size, requested after window load + idle, and fades in over the
       poster once it is actually playing — so it never competes with the
       first paint and phones never download the desktop file. */
    var heroVideo = document.getElementById('dscHeroVideo');
    if (heroVideo && !reduced) {
        var heroStarted = false;
        var heroVisible = false;
        var startHero = function () {
            if (heroStarted || !heroVisible) return;
            heroStarted = true;
            var small = window.matchMedia && window.matchMedia('(max-width: 700px)').matches;
            var conn = navigator.connection || {};
            if (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')) return;   /* keep the poster */
            heroVideo.src = (small && heroVideo.dataset.srcSm) || heroVideo.dataset.src;
            heroVideo.preload = 'auto';
            heroVideo.addEventListener('playing', function () { heroVideo.classList.add('is-on'); }, { once: true });
            var play = heroVideo.play();
            if (play && play.catch) play.catch(function () {});
        };
        var afterLoad = function (fn) {
            var idle = window.requestIdleCallback || function (cb) { return setTimeout(cb, 1200); };
            var go = function () { idle(fn, { timeout: 2500 }); };
            if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
        };
        /* Start on the first touch / scroll / key (or mouse move on a PC):
           Chrome stops measuring LCP at that moment, so the video fading in
           can never become the page's "largest paint" and push LCP back. */
        var pageReady = false;
        var interacted = false;
        var onFirst = function () {
            if (interacted) return;
            interacted = true;
            ['pointerdown', 'touchstart', 'scroll', 'keydown', 'wheel', 'mousemove'].forEach(function (ev) {
                window.removeEventListener(ev, onFirst, true);
            });
            afterLoad(function () { pageReady = true; startHero(); });
        };
        var firstEvents = ['pointerdown', 'touchstart', 'scroll', 'keydown', 'wheel'];
        if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) firstEvents.push('mousemove');
        firstEvents.forEach(function (ev) {
            window.addEventListener(ev, onFirst, { capture: true, passive: true });
        });
        var tryStart = function () { if (pageReady) startHero(); };
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    heroVisible = entry.isIntersecting;
                    if (heroVisible) {
                        tryStart();
                        if (heroStarted && heroVideo.src) { var p2 = heroVideo.play(); if (p2 && p2.catch) p2.catch(function () {}); }
                    } else if (heroStarted) {
                        heroVideo.pause();
                    }
                });
            }, { rootMargin: '150px' }).observe(heroVideo);
        } else {
            heroVisible = true;
        }
    }

    /* ── the living hero ──────────────────────────────────────────────── */
    /* All of this is decoration on top of a hero that is already complete.
       Nothing here runs for visitors who ask for less motion. */
    (function () { // own scope: this file's blocks share one function, and `count` is the gallery's
    var hero = document.getElementById('dscHero');
    if (hero && !reduced) {
        // no point animating what nobody can see
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es) {
                hero.classList.toggle('is-away', !es[0].isIntersecting);
            }).observe(hero);
        }

        // the word that keeps changing; "Feelings" is what crawlers and first paint see
        var word = document.getElementById('dscHeroWord');
        if (word && word.animate) {
            var words = (word.getAttribute('data-words') || '').split('|'), wi = 0;
            setInterval(function () {
                if (document.hidden || hero.classList.contains('is-away')) return;
                wi = (wi + 1) % words.length;
                word.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-42%) rotateX(70deg)', opacity: 0 }], { duration: 300, easing: 'ease-in' }).onfinish = function () {
                    word.textContent = words[wi];
                    word.animate([{ transform: 'translateY(42%) rotateX(-70deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.85,.25,1)' });
                };
            }, 3200);
        }

        // the counter runs up to the real number once
        var count = hero.querySelector('[data-hero-count]');
        if (count && window.requestAnimationFrame) {
            var target = parseInt(count.textContent.replace(/\D/g, ''), 10), text = count.textContent;
            if (target > 100 && /^[\d,]+$/.test(text.trim())) {
                var t0 = 0, from = Math.round(target * 0.86);
                var tick = function (ts) {
                    t0 = t0 || ts;
                    var k = Math.min(1, (ts - t0) / 1400), e = 1 - Math.pow(1 - k, 3);
                    count.textContent = Math.round(from + (target - from) * e).toLocaleString('en-IN');
                    if (k < 1) requestAnimationFrame(tick); else count.textContent = text;
                };
                requestAnimationFrame(tick);
            }
        }

        // the stage leans towards the mouse
        var media = document.getElementById('dscHeroMedia');
        if (media && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            var mq = 0;
            hero.addEventListener('pointermove', function (e) {
                if (mq) return;
                var ex = e.clientX, ey = e.clientY;
                mq = requestAnimationFrame(function () {
                    mq = 0;
                    var r = hero.getBoundingClientRect(), x = (ex - r.left) / r.width - 0.5, y = (ey - r.top) / r.height - 0.5;
                    media.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
                    media.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
                    media.style.setProperty('--mx', (x * 2).toFixed(3));
                    media.style.setProperty('--my', (y * 2).toFixed(3));
                });
            }, { passive: true });
            hero.addEventListener('pointerleave', function () {
                ['--rx', '--ry'].forEach(function (k) { media.style.setProperty(k, '0deg'); });
                ['--mx', '--my'].forEach(function (k) { media.style.setProperty(k, '0'); });
            });
        }

        // a tap anywhere empty throws a few hearts
        var HEART = '<svg viewBox="0 0 24 24"><path d="M12 21C5 16.5 2 12.6 2 8.6 2 5.5 4.4 3 7.4 3c1.900 0 3.600 1 4.600 2.700C13 4 14.700 3 16.600 3 19.600 3 22 5.500 22 8.600c0 4-3 7.900-10 12.400z"/></svg>';
        hero.addEventListener('pointerdown', function (e) {
            if (e.target.closest('a,button,video') || !document.body.animate) return;
            var r = hero.getBoundingClientRect();
            for (var i = 0; i < 7; i++) {
                (function (n) {
                    var h = document.createElement('span'), a = (n / 7) * Math.PI * 2 + Math.random(), dist = 46 + Math.random() * 54;
                    h.className = 'hero__burst';
                    h.innerHTML = HEART;
                    h.style.left = (e.clientX - r.left) + 'px';
                    h.style.top = (e.clientY - r.top) + 'px';
                    h.setAttribute('aria-hidden', 'true');
                    hero.appendChild(h);
                    h.animate([
                        { transform: 'translate(0,0) scale(.4) rotate(0)', opacity: 1 },
                        { transform: 'translate(' + (Math.cos(a) * dist) + 'px,' + (Math.sin(a) * dist - 30) + 'px) scale(1) rotate(' + (a * 40) + 'deg)', opacity: 0 }
                    ], { duration: 800 + Math.random() * 300, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = function () { h.remove(); };
                })(i);
            }
        }, { passive: true });
    }
    })();

    /* ── the rest of the page ────────────────────────────────────────── */
    (function () {
    if (!reduced) {
        // how far down the page you are
        var bar = document.createElement('div');
        bar.className = 'dsc-scrollbar';
        bar.setAttribute('aria-hidden', 'true');
        document.body.appendChild(bar);
        var barQ = 0;
        var paintBar = function () {
            barQ = 0;
            var max = document.documentElement.scrollHeight - window.innerHeight;
            bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0) + ')';
        };
        window.addEventListener('scroll', function () { if (!barQ) barQ = requestAnimationFrame(paintBar); }, { passive: true });

        // the stats count up once, to the real numbers
        var stats = [].slice.call(document.querySelectorAll('.made__stat b'));
        if (stats.length && 'IntersectionObserver' in window) {
            var counter = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    counter.unobserve(entry.target);
                    var el = entry.target, text = el.textContent, m = /^([\d,]+)(.*)$/.exec(text.trim());
                    if (!m) return;
                    var goal = parseInt(m[1].replace(/,/g, ''), 10), t0 = 0;
                    var run = function (ts) {
                        t0 = t0 || ts;
                        var k = Math.min(1, (ts - t0) / 1500), e = 1 - Math.pow(1 - k, 3);
                        el.textContent = Math.round(goal * e).toLocaleString('en-US') + m[2];
                        if (k < 1) requestAnimationFrame(run); else el.textContent = text;
                    };
                    requestAnimationFrame(run);
                });
            }, { threshold: 0.6 });
            stats.forEach(function (el) { counter.observe(el); });
        }

        // cards lean towards the pointer and catch the light
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            var tiltOn = null, tq = 0, tx = 0, ty = 0;
            document.addEventListener('pointermove', function (e) {
                tx = e.clientX; ty = e.clientY;
                var card = e.target.closest && e.target.closest('.tpl, .ben__card');
                if (tiltOn && tiltOn !== card) { tiltOn.classList.remove('is-tilt'); }
                tiltOn = card;
                if (!card || tq) return;
                tq = requestAnimationFrame(function () {
                    tq = 0;
                    if (!tiltOn) return;
                    var r = tiltOn.getBoundingClientRect(), x = (tx - r.left) / r.width, y = (ty - r.top) / r.height;
                    tiltOn.style.setProperty('--sx', (x * 100).toFixed(1) + '%');
                    tiltOn.style.setProperty('--sy', (y * 100).toFixed(1) + '%');
                    if (tiltOn.classList.contains('tpl')) {
                        tiltOn.classList.add('is-tilt');
                        tiltOn.style.setProperty('--ty', ((x - 0.5) * 7).toFixed(2) + 'deg');
                        tiltOn.style.setProperty('--tx', ((0.5 - y) * 6).toFixed(2) + 'deg');
                    }
                });
            }, { passive: true });
        }
    }
    })();

    /* ── "Create a Gift" picker ────────────────────────────────────────── */
    var picker = document.getElementById('dscPicker');
    if (picker && typeof picker.showModal === 'function') {
        var pickTitle = picker.querySelector('[data-pick-title]');
        var pickStep = picker.querySelector('[data-pick-step]');
        var pickBack = picker.querySelector('[data-pick-back]');
        var paneOcc = picker.querySelector('[data-pick-pane="occ"]');
        var paneTpl = picker.querySelector('[data-pick-pane="tpl"]');
        var pickBody = picker.querySelector('.pick__body');
        var items = [].slice.call(picker.querySelectorAll('.pick__item'));

        var showOccasions = function () {
            paneOcc.hidden = false;
            paneTpl.hidden = true;
            pickBack.hidden = true;
            pickStep.textContent = 'Step 1 of 2';
            pickTitle.textContent = "What's the occasion?";
            pickBody.scrollTop = 0;
        };
        var showTemplates = function (group, label) {
            var n = 0;
            items.forEach(function (item) {
                var on = item.getAttribute('data-group') === group;
                item.hidden = !on;
                if (on) n++;
            });
            paneOcc.hidden = true;
            paneTpl.hidden = false;
            pickBack.hidden = false;
            pickStep.textContent = 'Step 2 of 2 · ' + n + (n === 1 ? ' template' : ' templates');
            pickTitle.textContent = 'Pick your ' + label + ' page';
            pickBody.scrollTop = 0;
            pickBack.focus();
        };

        var showOnly = function (slugs, label) {
            var n = 0;
            items.forEach(function (item) {
                var on = slugs.indexOf(item.getAttribute('data-slug')) !== -1;
                item.hidden = !on;
                if (on) n++;
            });
            if (!n) return 0;
            /* keep the order the opener asked for */
            slugs.forEach(function (sl) {
                var it = paneTpl.querySelector('.pick__item[data-slug="' + sl + '"]');
                if (it) paneTpl.appendChild(it);
            });
            paneOcc.hidden = true;
            paneTpl.hidden = false;
            pickBack.hidden = false;
            pickStep.textContent = n + (n === 1 ? ' gift' : ' gifts');
            pickTitle.textContent = label ? 'Pick your ' + label + ' gift' : 'Pick your gift';
            pickBody.scrollTop = 0;
            return n;
        };
        document.addEventListener('click', function (e) {
            var opener = e.target.closest('[data-gift-picker]');
            if (!opener) return;
            e.preventDefault();
            /* data-gift-picker="slug,slug" opens straight on just those gifts (owner 12-13: Christmas button shows only Christmas gifts) */
            var only = (opener.getAttribute('data-gift-picker') || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
            var shown = only.length ? showOnly(only, opener.getAttribute('data-pick-label') || '') : 0;
            if (!shown) showOccasions();
            picker.showModal();
            document.documentElement.classList.add('pick-open');
        });
        picker.addEventListener('click', function (e) {
            if (e.target === picker || e.target.closest('[data-pick-close]')) {
                picker.close();
                return;
            }
            if (e.target.closest('[data-pick-back]')) {
                showOccasions();
                return;
            }
            var only = e.target.closest('[data-pick-only]');
            if (only && showOnly(only.getAttribute('data-pick-only').split(','), only.getAttribute('data-pick-label') || '')) {
                e.preventDefault();
                return;
            }
            var tile = e.target.closest('[data-pick]');
            if (tile) {
                showTemplates(tile.getAttribute('data-pick'), tile.querySelector('.pick__label').textContent.trim());
            }
        });
        picker.addEventListener('close', function () {
            document.documentElement.classList.remove('pick-open');
        });
    }

    /* ── occasion filter + template gallery ────────────────────────────── */
    var grid = document.getElementById('dscGallery');
    if (grid) {
        var cards = [].slice.call(grid.querySelectorAll('.tpl'));
        var pills = [].slice.call(document.querySelectorAll('.occ__pill'));
        var search = document.getElementById('dscGalSearch');
        var sort = document.getElementById('dscGalSort');
        var count = document.getElementById('dscGalCount');
        var empty = document.getElementById('dscGalEmpty');
        var reset = document.getElementById('dscGalReset');
        var group = 'all';
        var total = cards.length;
        // The unfiltered grid folds to the first FOLD cards (32 is a long
        // scroll on a phone); a chip, a search or "See all" shows everything.
        var FOLD = 8;
        var unfolded = false;
        var more = document.getElementById('dscGalMore');
        var moreWrap = document.getElementById('dscGalMoreWrap');

        var apply = function () {
            var q = ((search && search.value) || '').trim().toLowerCase();
            var folding = !unfolded && group === 'all' && !q && total > FOLD;
            var shown = 0;
            [].slice.call(grid.querySelectorAll('.tpl')).forEach(function (card) {
                var okGroup = group === 'all' || card.dataset.group === group;
                var okText = !q || (card.dataset.search || '').indexOf(q) >= 0;
                var on = okGroup && okText && !(folding && shown >= FOLD);
                card.classList.toggle('is-hidden', !on);
                if (on) shown++;
            });
            if (empty) empty.hidden = shown > 0;
            if (moreWrap) moreWrap.hidden = !folding;
            if (count) {
                count.textContent = folding
                    ? 'Showing ' + shown + ' of ' + total + ' gifts'
                    : shown === total
                        ? total + ' gifts, all live'
                        : shown + ' of ' + total + ' gifts';
            }
            remember(q);
        };

        if (more) {
            more.addEventListener('click', function (ev) {
                ev.preventDefault();
                unfolded = true;
                apply();
            });
        }

        var remember = function (q) {
            if (!window.history || !history.replaceState) return;
            var params = new URLSearchParams(location.search);
            q ? params.set('q', q) : params.delete('q');
            group !== 'all' ? params.set('for', group) : params.delete('for');
            if (sort && sort.value !== 'popular') params.set('sort', sort.value);
            else params.delete('sort');
            var qs = params.toString();
            history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
        };

        var order = function () {
            var how = sort ? sort.value : 'popular';
            cards.slice().sort(function (a, b) {
                switch (how) {
                    case 'new':        return (+b.dataset.new - +a.dataset.new) || (+a.dataset.order - +b.dataset.order);
                    case 'price-low':  return (+a.dataset.price - +b.dataset.price) || (+a.dataset.order - +b.dataset.order);
                    case 'price-high': return (+b.dataset.price - +a.dataset.price) || (+a.dataset.order - +b.dataset.order);
                    case 'az':         return (a.dataset.name || '').localeCompare(b.dataset.name || '');
                    // "Most loved" keeps a festival gift on top the way the
                    // server-rendered order does — otherwise touching the
                    // dropdown silently reshuffled the page away from it.
                    default:           return (+b.dataset.pinned - +a.dataset.pinned)
                                           || (+b.dataset.sales - +a.dataset.sales)
                                           || (+a.dataset.order - +b.dataset.order);
                }
            }).forEach(function (card) { grid.appendChild(card); });
        };

        pills.forEach(function (pill) {
            pill.addEventListener('click', function () {
                pills.forEach(function (p) {
                    p.classList.remove('is-on');
                    p.setAttribute('aria-pressed', 'false');
                });
                pill.classList.add('is-on');
                pill.setAttribute('aria-pressed', 'true');
                group = pill.dataset.group || 'all';
                apply();
                if (grid.getBoundingClientRect().top < 0) {
                    pill.parentNode.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
                }
            });
        });

        if (search) search.addEventListener('input', apply);
        if (sort) sort.addEventListener('change', function () { order(); apply(); });
        if (reset) {
            reset.addEventListener('click', function () {
                if (search) search.value = '';
                group = 'all';
                pills.forEach(function (p) {
                    var on = (p.dataset.group || 'all') === 'all';
                    p.classList.toggle('is-on', on);
                    p.setAttribute('aria-pressed', on ? 'true' : 'false');
                });
                apply();
            });
        }

        // restore deep links like /?for=Birthday&q=sorry
        var initial = new URLSearchParams(location.search);
        var wantGroup = initial.get('for');
        if (wantGroup) {
            var match = pills.filter(function (p) { return p.dataset.group === wantGroup; })[0];
            if (match) {
                pills.forEach(function (p) { p.classList.remove('is-on'); p.setAttribute('aria-pressed', 'false'); });
                match.classList.add('is-on');
                match.setAttribute('aria-pressed', 'true');
                group = wantGroup;
            }
        }
        if (initial.get('q') && search) search.value = initial.get('q');
        if (initial.get('sort') && sort) { sort.value = initial.get('sort'); order(); }
        apply();
    }

    /* ── creator reels: carousel + lightbox ────────────────────────────── */
    (function () {
        var track = document.getElementById('dscReelTrack');
        if (!track) return;
        var section = track.closest('.reels');
        var prev = document.getElementById('dscReelPrev');
        var next = document.getElementById('dscReelNext');
        var bar = document.getElementById('dscReelBar');
        if (section) section.classList.add('reels--js');

        var cards = function () { return [].slice.call(track.querySelectorAll('.reel')); };
        var step = function () {
            var card = track.querySelector('.reel');
            return card ? card.getBoundingClientRect().width + 18 : 260;
        };
        var slide = function (dir) {
            track.scrollBy({ left: dir * step() * 2, behavior: reduced ? 'auto' : 'smooth' });
        };

        /* Only the first batch is in the page; the rest come from /api/reels
           as the row nears its end — on the › arrow or a swipe — until none are left. */
        var loading = false;
        var nearEnd = function () {
            return track.scrollLeft + track.clientWidth >= track.scrollWidth - step() * 3;
        };
        var loadMore = function (then) {
            var nextAt = parseInt(track.getAttribute('data-next') || '0', 10);
            if (loading || !nextAt) { if (then) then(); return; }
            loading = true;
            if (next) next.setAttribute('aria-busy', 'true');
            fetch('/api/reels?offset=' + nextAt, { headers: { 'Accept': 'application/json' } })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (data) {
                    if (data && typeof data.html === 'string') {
                        track.insertAdjacentHTML('beforeend', data.html);
                        track.setAttribute('data-next', String(data.next || 0));
                    } else {
                        track.setAttribute('data-next', '0');
                    }
                })
                .catch(function () {})
                .then(function () {
                    loading = false;
                    if (next) next.removeAttribute('aria-busy');
                    paint();
                    if (then) then();
                });
        };
        if (prev) prev.addEventListener('click', function () { slide(-1); });
        if (next) next.addEventListener('click', function () {
            if (nearEnd()) loadMore(function () { slide(1); }); else slide(1);
        });

        /* the reel nearest the middle is "on" (phones dim the rest); the line
           under the row shows how far along you are */
        var ticking = false;
        var paint = function () {
            ticking = false;
            var box = track.getBoundingClientRect();
            var mid = box.left + box.width / 2;
            var best = null, bestGap = Infinity;
            cards().forEach(function (card) {
                var r = card.getBoundingClientRect();
                var gap = Math.abs(r.left + r.width / 2 - mid);
                if (gap < bestGap) { bestGap = gap; best = card; }
            });
            cards().forEach(function (card) { card.classList.toggle('is-on', card === best); });
            if (bar) {
                var room = track.scrollWidth - track.clientWidth;
                var seen = room > 0 ? track.scrollLeft / room : 1;
                var share = track.scrollWidth > 0 ? Math.min(1, track.clientWidth / track.scrollWidth) : 1;
                /* measured against every reel there is, not just the batch loaded so far */
                var total = parseInt(track.getAttribute('data-total') || '0', 10);
                var have = cards().length;
                var loaded = total > have ? have / total : 1;
                bar.style.transform = 'scaleX(' + Math.max(.08, Math.min(1, (share + (1 - share) * seen) * loaded)).toFixed(3) + ')';
            }
        };
        var queue = function () {
            if (!ticking) { ticking = true; requestAnimationFrame(paint); }
        };
        track.addEventListener('scroll', function () {
            queue();
            if (nearEnd()) loadMore();
        }, { passive: true });
        window.addEventListener('resize', queue, { passive: true });
        paint();

        /* a mouse resting on a reel plays it silently in place (never on touch
           or slow-data phones — the files are 5–10 MB) */
        var canPeek = !reduced && window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
        var peekTimer = null;
        var stopPeek = function (card) {
            clearTimeout(peekTimer);
            var v = card.querySelector('.reel__peek');
            card.classList.remove('is-peeking');
            if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }
        };
        if (canPeek) {
            track.addEventListener('mouseover', function (e) {
                var card = e.target.closest ? e.target.closest('.reel') : null;
                if (!card || card.contains(e.relatedTarget)) return;
                clearTimeout(peekTimer);
                peekTimer = setTimeout(function () {
                    var media = card.querySelector('.reel__media');
                    if (!media || !card.dataset.video || card.querySelector('.reel__peek')) return;
                    var v = document.createElement('video');
                    v.className = 'reel__peek';
                    v.muted = true; v.loop = true; v.playsInline = true;
                    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
                    v.src = card.dataset.video;
                    media.insertBefore(v, media.querySelector('.reel__shade'));
                    v.addEventListener('playing', function () {
                        v.classList.add('is-on');
                        card.classList.add('is-peeking');
                    }, { once: true });
                    var p = v.play();
                    if (p && p.catch) p.catch(function () {});
                }, 450);
            });
            track.addEventListener('mouseout', function (e) {
                var card = e.target.closest ? e.target.closest('.reel') : null;
                if (!card || card.contains(e.relatedTarget)) return;
                stopPeek(card);
            });
        }

        /* lightbox */
        var box = document.getElementById('dscReelBox');
        var boxVideo = document.getElementById('dscReelVideo');
        var boxCap = document.getElementById('dscReelCap');
        var boxWho = document.getElementById('dscReelWho');
        var boxFace = document.getElementById('dscReelFace');
        var boxCta = document.getElementById('dscReelCta');
        var boxClose = document.getElementById('dscReelClose');
        var boxPrev = document.getElementById('dscReelBoxPrev');
        var boxNext = document.getElementById('dscReelBoxNext');
        var lastFocus = null;
        var current = null;
        if (!box || !boxVideo) return;
        /* Homepage sections use content-visibility:auto, which traps a fixed box
           inside its section (it opened half off-screen). It lives on <body>. */
        if (box.parentNode !== document.body) document.body.appendChild(box);

        var show = function (card) {
            if (!card || !card.dataset.video) return;
            current = card;
            stopPeek(card);
            boxVideo.src = card.dataset.video;
            boxVideo.poster = card.dataset.poster || '';
            if (boxWho) boxWho.textContent = card.dataset.who ? '@' + card.dataset.who : '';
            if (boxFace) boxFace.textContent = card.dataset.who ? (card.dataset.initial || '') : '';
            if (boxCap) boxCap.textContent = card.dataset.caption || '';
            if (boxCta) {
                boxCta.href = card.dataset.href || '#templates';
                boxCta.textContent = card.dataset.href ? 'Make this gift' : 'Explore gifts';
            }
            if (boxPrev) boxPrev.disabled = !card.previousElementSibling;
            if (boxNext) boxNext.disabled = !card.nextElementSibling;
            var p = boxVideo.play();
            if (p && p.catch) p.catch(function () {});
            /* keep the row in step, and fetch the next batch before it runs out */
            if (card.scrollIntoView) card.scrollIntoView({ block: 'nearest', inline: 'center' });
            if (!card.nextElementSibling || !card.nextElementSibling.nextElementSibling) {
                loadMore(function () { if (boxNext && current === card) boxNext.disabled = !card.nextElementSibling; });
            }
        };
        var openBox = function (card) {
            lastFocus = card;
            box.classList.add('is-open');
            box.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            show(card);
            if (boxClose) boxClose.focus();
        };
        var closeBox = function () {
            box.classList.remove('is-open');
            box.setAttribute('aria-hidden', 'true');
            boxVideo.pause(); boxVideo.removeAttribute('src'); boxVideo.load();
            document.body.style.overflow = '';
            current = null;
            if (lastFocus) lastFocus.focus();
        };
        var hop = function (dir) {
            if (!current) return;
            var to = dir > 0 ? current.nextElementSibling : current.previousElementSibling;
            if (to) show(to);
        };

        /* delegated, so cards fetched later open too */
        track.addEventListener('click', function (e) {
            var card = e.target.closest ? e.target.closest('.reel') : null;
            if (card && track.contains(card)) openBox(card);
        });
        if (boxClose) boxClose.addEventListener('click', closeBox);
        if (boxPrev) boxPrev.addEventListener('click', function () { hop(-1); });
        if (boxNext) boxNext.addEventListener('click', function () { hop(1); });
        if (boxCta) boxCta.addEventListener('click', function () { closeBox(); });
        boxVideo.addEventListener('ended', function () { hop(1); });
        box.addEventListener('click', function (e) { if (e.target === box) closeBox(); });
        document.addEventListener('keydown', function (e) {
            if (!box.classList.contains('is-open')) return;
            if (e.key === 'Escape') closeBox();
            else if (e.key === 'ArrowRight') hop(1);
            else if (e.key === 'ArrowLeft') hop(-1);
        });
    })();

    /* ── FAQ: one answer open at a time, folded after six, "ask Anvi" ───── */
    (function () {
        var list = document.getElementById('fqList');
        if (!list) return;
        var items = [].slice.call(list.querySelectorAll('.fq__item'));
        /* <details name> does this natively in new browsers; this covers the rest */
        items.forEach(function (item) {
            item.addEventListener('toggle', function () {
                if (!item.open) return;
                items.forEach(function (other) { if (other !== item && other.open) other.open = false; });
            });
        });
        var all = document.getElementById('fqAll');
        if (all) {
            list.classList.add('is-folded');
            all.hidden = false;
            all.addEventListener('click', function () {
                list.classList.remove('is-folded');
                all.hidden = true;
                var first = list.querySelector('.fq__item--more summary');
                if (first) first.focus({ preventScroll: true });
            });
        }
        var ask = document.getElementById('fqAsk');
        if (ask) ask.addEventListener('click', function () {
            var fab = document.querySelector('.dsb__fab');
            if (fab) { if (fab.getAttribute('aria-expanded') !== 'true') fab.click(); }
            else location.href = 'mailto:hello@dilsecraft.com';
        });
    })();

    /* ── inline preview clips only play while on screen ────────────────── */
    var clips = [].slice.call(document.querySelectorAll('video[data-autoclip]'));
    if (clips.length && !reduced && 'IntersectionObserver' in window) {
        var clipWatcher = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                var v = entry.target;
                if (entry.isIntersecting) {
                    if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); }
                    var p = v.play();
                    if (p && p.catch) p.catch(function () {});
                } else {
                    v.pause();
                }
            });
        }, { rootMargin: '180px' });
        clips.forEach(function (v) { clipWatcher.observe(v); });
    } else if (reduced) {
        clips.forEach(function (v) { v.pause(); });
    }

    var yr = document.getElementById('dscYear');
    if (yr) yr.textContent = String(new Date().getFullYear());
})();
