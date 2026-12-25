(() => {
    const root = document.querySelector('#giftJournal');
    if (!root) return;
    const get = selector => root.querySelector(selector);
    const search = get('.gj-search');
    const query = get('#gjQuery');
    const filters = get('.gj-filters');
    const chips = [...filters.querySelectorAll('button')];
    const select = filters.querySelector('select');
    const saved = get('.gj-saved');
    const status = get('.gj-state');
    const empty = get('.gj-empty');
    const storageKey = 'dsc.journal.bookmarks.v1';
    const normalize = text => text.toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
    const singular = new Map([['birthdays','birthday'], ['gifts','gift'], ['messages','message'], ['wishes','wish'], ['anniversaries','anniversary'], ['festivals','festival']]);
    const cards = [...root.querySelectorAll('.gj-card')].map(item => {
        const {slug, topic} = item.dataset;
        const title = item.querySelector('h3').textContent;
        const terms = normalize([slug, topic, title, item.querySelector('p').textContent].join(' '));
        const headline = normalize(`${topic} ${title}`);
        const groups = ['all'];
        if (/birthday/.test(headline)) groups.push('birthday');
        if (/love|romantic|propos|valentine|anniversary|girlfriend|boyfriend|husband|wife|date ideas|long distance|miss you|for her|for him/.test(headline)) groups.push('love');
        if (/festivals|new year/.test(headline)) groups.push('festival');
        if (/messages?|wishes|love letter|sorry|apology|thank you/.test(headline)) groups.push('message');
        return {item, slug, topic, terms, groups, button:item.querySelector('.gj-save')};
    });

    function readBookmarks() {
        try {
            const list = JSON.parse(localStorage.getItem(storageKey));
            return new Set(cards.filter(card => Array.isArray(list) && list.includes(card.slug)).map(card => card.slug));
        } catch {
            return new Set();
        }
    }
    let bookmarks = readBookmarks();
    let persistent = true;
    let group = 'all';
    let savedOnly = false;
    const previous = history.state?.giftJournal;
    if (previous) {
        query.value = previous.search;
        group = previous.group;
        select.value = previous.topic;
        savedOnly = previous.savedOnly;
    }
    function render() {
        const words = normalize(query.value).split(' ').filter(Boolean).map(word => singular.get(word) || word);
        let count = 0;
        for (const {item, slug, topic, groups, terms, button} of cards) {
            const marked = bookmarks.has(slug);
            button.setAttribute('aria-pressed', String(marked));
            button.firstElementChild.className = marked ? 'bi bi-bookmark-fill' : 'bi bi-bookmark';
            const matchesTopic = select.value ? select.value === topic : groups.includes(group);
            item.hidden = !matchesTopic || (savedOnly && !marked) || !words.every(word => terms.includes(word));
            if (!item.hidden) count++;
        }
        for (const chip of chips) {
            chip.setAttribute('aria-pressed', String(!select.value && chip.dataset.collection === group));
        }
        get('.gj-picker span').textContent = select.value || 'All topics';
        get('.gj-picker').classList.toggle('is-active', !!select.value);
        saved.setAttribute('aria-pressed', String(savedOnly));
        saved.querySelector('span').textContent = bookmarks.size;
        get('#gjTitle span').textContent = count;
        const filtered = words.length || group !== 'all' || select.value;
        status.hidden = !filtered && !savedOnly && persistent;
        const summary = `${select.value ? select.value + ' · ' : ''}${count} ${savedOnly ? 'saved ' : ''}guide${count === 1 ? '' : 's'}`;
        const where = savedOnly && persistent ? ' on this device' : '';
        status.querySelector('p').textContent = summary + where + (persistent ? '' : ' · Bookmarks available only until you leave this page.');
        empty.hidden = count > 0;
        empty.textContent = savedOnly && !bookmarks.size
            ? 'No saved guides yet. Tap the bookmark on any guide to keep it here.'
            : 'No matches. Try a shorter search or reset your filters.';
        get('.gj-end').hidden = count < 4;
    }
    function update() {
        render();
        // Restore the same list before the browser restores scroll on Back.
        const giftJournal = {search:query.value, group, topic:select.value, savedOnly};
        history.replaceState({...history.state, giftJournal}, '');
    }
    function reset() {
        group = 'all';
        select.value = '';
        query.value = '';
        savedOnly = false;
    }
    chips.forEach(chip => chip.addEventListener('click', () => {
        select.value = '';
        savedOnly = false;
        group = chip.dataset.collection;
        if (group === 'all') query.value = '';
        update();
    }));
    select.addEventListener('change', () => {
        group = 'all';
        savedOnly = false;
        update();
    });
    saved.addEventListener('click', () => {
        const show = !savedOnly;
        reset();
        savedOnly = show;
        update();
    });
    status.querySelector('button').addEventListener('click', () => {
        reset();
        update();
        chips[0].focus({preventScroll:true});
    });
    for (const {button, slug} of cards) {
        button.hidden = false;
        button.addEventListener('click', () => {
            if (bookmarks.has(slug)) bookmarks.delete(slug);
            else bookmarks.add(slug);
            try {
                localStorage.setItem(storageKey, JSON.stringify([...bookmarks]));
            } catch {
                persistent = false;
            }
            render();
            if (savedOnly) saved.focus({preventScroll:true});
        });
    }
    function refresh() {
        if (persistent) bookmarks = readBookmarks();
        render();
    }
    window.addEventListener('storage', event => {
        if (event.key === storageKey || event.key === null) refresh();
    });
    window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
    query.addEventListener('input', update);
    search.addEventListener('submit', event => {
        event.preventDefault();
        get('#gjTitle').focus({preventScroll:true});
        get('.gj-library').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    });
    search.hidden = filters.hidden = saved.hidden = false;
    render();

    // Keep the floating support and promotion widgets off the card actions.
    if ('IntersectionObserver' in window) {
        let observer;
        function observeLibrary() {
            observer?.disconnect();
            observer = new IntersectionObserver(([entry]) => {
                root.classList.toggle('gj-overlap', entry.isIntersecting);
            }, {rootMargin:`${Math.min(0, 110 - innerHeight)}px 0px 0px`});
            observer.observe(get('.gj-library'));
        }
        observeLibrary();
        window.addEventListener('resize', observeLibrary);
    }
})();
