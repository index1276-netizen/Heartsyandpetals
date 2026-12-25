// The site-wide help player handles data-help-video links and the two playlists.
(() => {
    const root = document.getElementById('helpCentre');
    if (!root) return;
    const get = selector => root.querySelector(selector);
    const all = selector => [...root.querySelectorAll(selector)];
    const form = get('.hc-search');
    const query = get('#hcQuery');
    const results = get('.hc-results');
    const sections = all('.hc-group');
    const filters = all('[data-topic]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const aliases = {
        'what-is':'introduction overview tour',
        'pick-gift':'choose selection templates demo preview',
        'make-gift':'personalize personalise create upload image picture',
        'add-song':'music mp3 gaana gana soundtrack',
        'what-they-see':'receiver recipient open',
        'pay-share':'payment checkout purchase coupon discount pay share qr link',
        'find-later':'login orders purchases missing recover lost link',
        'edit-later':'update correct modify name photo',
        'change-song':'music mp3 gaana gana soundtrack replace',
        'make-invite':'invitation shaadi shadi marriage',
        'add-guest':'rsvp invitation attendees names'
    };
    const normalize = text => text.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();
    const guides = all('.hc-guide').map(card => ({
        card,
        text:normalize([card.id,card.textContent,aliases[card.id] || ''].join(' ')),
        group:card.closest('.hc-group').dataset.section
    }));
    let topic = 'all';
    function update() {
        const terms = normalize(query.value).split(' ').filter(Boolean);
        let count = 0;
        for (const guide of guides) {
            const matches = terms.every(word => guide.text.includes(word));
            guide.card.hidden = !matches || (topic !== 'all' && guide.group !== topic);
            if (!guide.card.hidden) count++;
        }
        for (const section of sections) {
            section.hidden = !section.querySelector('.hc-guide:not([hidden])');
        }
        for (const link of filters) {
            if (link.dataset.topic === topic) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        }
        results.hidden = !terms.length;
        results.querySelector('p').textContent = count
            ? `${count} matching guide${count === 1 ? '' : 's'}`
            : 'No guides found. Try another word or contact us below.';
    }
    function goTo(element, center = false) {
        element.scrollIntoView({block:center ? 'center' : 'start',behavior:reduced.matches ? 'instant' : 'smooth'});
    }
    function clearFragment() {
        if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    }
    function openGuide(id) {
        const guide = guides.find(item => item.card.id === id);
        if (!guide) return;
        topic = 'all';
        query.value = '';
        update();
        guide.card.querySelector('details').open = true;
        requestAnimationFrame(() => goTo(guide.card));
    }
    form.hidden = false;
    form.addEventListener('submit', event => {
        event.preventDefault();
        get('#hcTitle').focus({preventScroll:true});
        goTo(get('#guides'));
    });
    query.addEventListener('input', () => {
        clearFragment();
        topic = 'all';
        update();
    });
    get('.hc-results button').addEventListener('click', () => {
        query.value = '';
        update();
        query.focus({preventScroll:true});
        goTo(form, true);
    });
    for (const link of filters) {
        link.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            clearFragment();
            topic = link.dataset.topic;
            query.value = '';
            update();
            link.scrollIntoView({block:'nearest',inline:'nearest'});
        });
    }
    // Keep old /help#slug links useful, even if a search hid the requested card.
    all('.hc-quick a').forEach(link => link.addEventListener('click', () => {
        if (location.hash === link.hash) openGuide(link.hash.slice(1));
    }));
    window.addEventListener('hashchange', () => openGuide(location.hash.slice(1)));
    if (location.hash) openGuide(location.hash.slice(1));
    else if (query.value) update();

    // Keep the floating corner widgets clear of the video controls and steps.
    if ('IntersectionObserver' in window) {
        let observer;
        function observeGuides() {
            observer?.disconnect();
            observer = new IntersectionObserver(([entry]) => {
                root.classList.toggle('hc-overlap', entry.isIntersecting);
            }, {rootMargin: `${Math.min(0, 110 - window.innerHeight)}px 0px 0px`});
            observer.observe(get('#guides'));
        }
        observeGuides();
        window.addEventListener('resize', observeGuides);
    }

    document.addEventListener('DOMContentLoaded', () => {
        const launcher = document.querySelector('.dsb__fab');
        if (!launcher) return;
        const chat = get('#hcChat');
        chat.hidden = false;
        chat.addEventListener('click', () => {
            if (launcher.getAttribute('aria-expanded') !== 'true') launcher.click();
        });
    });
})();
