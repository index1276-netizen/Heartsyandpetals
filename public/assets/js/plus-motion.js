// Plus landing page only. Orders and renewals stay in plus-page.js.
(() => {
    'use strict';
    const page = document.getElementById('plusClub');
    if (!page) return;
    const get = selector => page.querySelector(selector);
    const scene = get('.pc-scene');
    const motion = get('.pc-motion');
    const pause = get('[data-pause]');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    function setPaused(paused) {
        page.classList.toggle('pc-paused', paused);
        pause.title = paused ? 'Resume animations' : 'Pause animations';
        pause.setAttribute('aria-label', pause.title);
    }
    motion.hidden = false;
    pause.addEventListener('click', () => setPaused(!page.classList.contains('pc-paused')));
    get('[data-replay]').addEventListener('click', () => {
        setPaused(false);
        const art = get('.pc-art');
        art.replaceWith(art.cloneNode(true));
    });

    if ('IntersectionObserver' in window) {
        const reveal = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                if (!reduce.matches && !page.classList.contains('pc-paused')) entry.target.classList.add('pc-show');
                reveal.unobserve(entry.target);
            }
        }, {rootMargin:'0px 0px 25px 0px'});
        page.querySelectorAll('[data-enter]').forEach(el => reveal.observe(el));
        new IntersectionObserver(([entry]) => {
            page.classList.toggle('pc-away', !entry.isIntersecting);
        }).observe(scene);
        // Only move the site's floating launchers out of the way at interactive sections.
        let edge;
        const occupied = new Set();
        const checkEdge = () => {
            if (edge) edge.disconnect();
            occupied.clear();
            edge = new IntersectionObserver(entries => {
                for (const entry of entries) {
                    if (entry.isIntersecting) occupied.add(entry.target);
                    else occupied.delete(entry.target);
                }
                page.classList.toggle('pc-edge', occupied.size > 0);
            }, {rootMargin:`-${Math.max(0,innerHeight-186)}px 0px 0px`});
            page.querySelectorAll('.pc-actions,.pc-motion,.pc-main,.plp__member,.plp__note').forEach(el => edge.observe(el));
        };
        checkEdge();
        window.addEventListener('resize', checkEdge);
    }

    page.querySelectorAll('.plp-video__langs').forEach(group => {
        group.querySelectorAll('button').forEach(button => {
            button.addEventListener('click', () => {
                group.querySelectorAll('button').forEach(el => el.setAttribute('aria-pressed', String(el === button)));
            });
        });
    });

    const calc = get('#savings');
    const plans = JSON.parse(calc.dataset.rates);
    const slider = get('#pc-count');
    const rupees = new Intl.NumberFormat('en-IN', {
        style:'currency', currency:'INR', minimumFractionDigits:0, maximumFractionDigits:2
    });
    const money = value => rupees.format(value);
    function estimate() {
        const count = Number(slider.value);
        const price = Number(get('input[name="pc-price"]:checked').value);
        get('output').value = count;
        slider.style.setProperty('--progress', `${(count-1)/(slider.max-1)*100}%`);
        const totals = {regular: count * price};
        // Evenly spaced gifts: each month takes its free allowance before discounts.
        // Round each individual discount down, as Plus::discountFor does.
        for (const [key, plan] of Object.entries(plans)) {
            const free = Math.min(count, plan.free_year, 12 * plan.free_month);
            const discounted = Math.min(count - free, plan.half_limit);
            const off = Math.min(plan.cap, Math.floor(price * plan.pct / 100));
            totals[key] = (count - free) * price - discounted * off + plan.price;
        }
        let best = 'regular';
        const max = Math.max(...Object.values(totals));
        for (const [key, total] of Object.entries(totals)) {
            if (total < totals[best]) best = key;
            const row = get(`[data-total="${key}"]`);
            row.querySelector('b').textContent = money(total);
            row.querySelector('i').style.transform = `scaleX(${total / max})`;
        }
        get('.pc-result').textContent = best === 'regular'
            ? 'You can pay per gift without spending more.'
            : `Save ${money(totals.regular - totals[best])} with ${plans[best].short}.`;
    }
    calc.addEventListener('input', estimate);
    calc.hidden = false;
    get('[data-estimate-link]').hidden = false;
    estimate();
})();
