(() => {
    'use strict';
    const app = document.getElementById('vsApp');
    if (!app) return;
    const get = selector => app.querySelector(selector);
    const all = selector => Array.from(app.querySelectorAll(selector));
    const routes = JSON.parse(get('#vsRoutes').textContent);
    const cards = all('.vs-card');
    const chips = all('.vs-chip');
    const search = get('#vsSearch');
    const heading = get('#vsListH');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const toggles = all('.vs-motion');
    let paused = reduce.matches || !!navigator.connection?.saveData;

    // Keep the still visible until the muted sample has actually started.
    // Only the front reel and visible cards need to load video data.
    const playing = new Set();
    function stop(box) {
        const video = box.querySelector('video');
        video.pause();
        box.classList.remove('is-playing');
        playing.delete(box);
    }
    function start(box) {
        if (playing.has(box) || paused || document.hidden) return;
        const video = box.querySelector('video');
        if (!video.src) {
            video.muted = true;
            video.src = video.dataset.src;
            video.addEventListener('playing', () => {
                if (playing.has(box)) box.classList.add('is-playing');
            });
            video.addEventListener('error', () => stop(box));
        }
        playing.add(box);
        video.play()?.catch(() => { if (video.paused) stop(box); });
    }
    const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
        for (const entry of entries) {
            const box = entry.target;
            if (entry.intersectionRatio >= .35 && box.offsetWidth && (!box.dataset.pos || box.dataset.pos === 'front')) {
                start(box);
            } else if (playing.has(box)) stop(box);
        }
    }, {threshold:[0, .35]});
    function watch() {
        if (!observer) return;
        observer.disconnect();
        const targets = paused || document.hidden ? [] : all(app.dataset.state === 'pick'
            ? '.vs-slide[data-pos="front"],.vs-occ'
            : '.vs-card:not([hidden]) .vs-media');
        for (const box of playing) if (!targets.includes(box)) stop(box);
        targets.forEach(box => observer.observe(box));
    }
    function updateMotion() {
        app.classList.toggle('vs-still', paused);
        toggles.forEach(button => {
            button.hidden = !observer;
            const label = paused ? 'Play previews' : 'Pause previews';
            button.setAttribute('aria-label', label);
            button.querySelector('i').className = paused ? 'bi bi-play-fill' : 'bi bi-pause-fill';
            const text = button.querySelector('span');
            if (text) text.textContent = label;
        });
        watch();
    }
    toggles.forEach(button => button.addEventListener('click', () => {
        paused = !paused;
        updateMotion();
    }));
    reduce.addEventListener?.('change', () => {
        paused = reduce.matches;
        updateMotion();
    });
    document.addEventListener('visibilitychange', watch);

    // Only move the floating launchers out of the way if a grid is behind them.
    if ('IntersectionObserver' in window) {
        const grids = all('.vs-occs,.vs-grid');
        const atEdge = new Set();
        let edgeObserver;
        function observeEdge() {
            edgeObserver?.disconnect();
            atEdge.clear();
            edgeObserver = new IntersectionObserver(entries => {
                for (const entry of entries) {
                    if (entry.isIntersecting) atEdge.add(entry.target);
                    else atEdge.delete(entry.target);
                }
                app.classList.toggle('vs-at-edge', atEdge.size > 0);
            }, {rootMargin:`-${Math.max(0, innerHeight - 98)}px 0px 0px`});
            grids.forEach(grid => edgeObserver.observe(grid));
        }
        observeEdge();
        window.addEventListener('resize', observeEdge);
    }

    const slides = all('.vs-slide');
    let current = 0;
    function rotate(direction) {
        current = (current + direction + slides.length) % slides.length;
        slides.forEach((slide, index) => {
            const distance = (index - current + slides.length) % slides.length;
            slide.dataset.pos = distance === 0 ? 'front' : distance === 1 ? 'next'
                : distance === slides.length - 1 ? 'prev' : 'away';
            slide.tabIndex = distance === 0 ? 0 : -1;
        });
        get('#vsCurrent').textContent = slides[current].dataset.name;
        watch();
    }
    all('[data-move]').forEach(button => {
        button.hidden = false;
        button.addEventListener('click', () => rotate(Number(button.dataset.move)));
    });
    const stack = get('.vs-stack');
    if (stack && slides.length > 1) {
        let origin;
        stack.addEventListener('touchstart', event => {
            origin = event.touches.length === 1 ? event.touches[0] : null;
        }, {passive:true});
        stack.addEventListener('touchend', event => {
            if (!origin) return;
            const dx = event.changedTouches[0].clientX - origin.clientX;
            const dy = event.changedTouches[0].clientY - origin.clientY;
            origin = null;
            if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) {
                if (event.cancelable) event.preventDefault();
                rotate(dx < 0 ? 1 : -1);
            }
        }, {passive:false});
    }

    const words = cards.map(card => [
        card.dataset.occ, card.querySelector('h3').textContent, card.querySelector('p').textContent
    ].join(' ').toLowerCase().replace(/-/g,' '));
    function filter() {
        const terms = search.value.toLowerCase().trim().split(/[\s-]+/);
        let count = 0;
        cards.forEach((card, i) => {
            const inCollection = app.dataset.occ === 'all' || card.dataset.occ === app.dataset.occ;
            card.hidden = !inCollection || !terms.every(term => words[i].includes(term));
            if (!card.hidden) count++;
        });
        get('#vsCount').textContent = `${count} video${count === 1 ? '' : 's'}`;
        get('#vsEmpty').hidden = count !== 0;
        watch();
    }
    search.parentElement.hidden = false;
    search.addEventListener('input', filter);
    get('#vsEmpty button').addEventListener('click', () => {
        search.value = '';
        filter();
        search.focus();
    });
    function centerChip() {
        const chip = get('.vs-chip[aria-current]');
        if (!chip) return;
        const rail = chip.parentElement;
        rail.scrollLeft += chip.getBoundingClientRect().left - rail.getBoundingClientRect().left
            - (rail.clientWidth - chip.offsetWidth) / 2;
    }
    function show(key, push) {
        if (!Object.hasOwn(routes, key)) return;
        const old = app.dataset.occ;
        app.dataset.occ = key;
        app.dataset.state = key ? 'list' : 'pick';
        document.title = routes[key].title;
        if (key) {
            heading.textContent = routes[key].heading;
            for (const chip of chips) {
                if (chip.dataset.route === key) chip.setAttribute('aria-current','page');
                else chip.removeAttribute('aria-current');
            }
            search.value = '';
            filter();
            centerChip();
        } else {
            watch();
        }
        if (push) {
            const target = key ? heading : get('#vsPickH');
            target.focus({preventScroll:true});
            // Return to the picker rather than making visitors scroll past the hero again.
            if (!key) target.scrollIntoView({block:'start',behavior:'instant'});
            else window.scrollTo({top:0,behavior:old && !reduce.matches && !paused ? 'smooth' : 'instant'});
        }
    }
    app.addEventListener('click', event => {
        const link = event.target.closest('a[data-route]');
        if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
        const key = link.dataset.route;
        if (!history.pushState || !Object.hasOwn(routes, key)) return;
        event.preventDefault();
        if (key === app.dataset.occ) return;
        history.pushState({videoOccasion:key}, '', link.href);
        show(key, true);
    });
    window.addEventListener('popstate', () => {
        const key = location.pathname.match(/\/videos\/([a-z0-9-]+)\/?$/)?.[1] || '';
        if (key !== app.dataset.occ) show(key, false);
    });
    if (app.dataset.state === 'list') centerChip();
    updateMotion();
})();
