// Local demo and landing interactions only. No draft, network or checkout state.
(() => {
    'use strict';
    const root = document.querySelector('#aigStart.gs');
    if (!root) return;
    const get = selector => root.querySelector(selector);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const motion = get('#gs-motion');
    const hero = get('.gs-hero');
    const sky = get('.gs-sky');
    const still = () => reduced.matches || root.classList.contains('is-still');
    const reset = () => {
        sky.style.removeProperty('--drift-x');
        sky.style.removeProperty('--drift-y');
    };

    motion.hidden = false;
    motion.addEventListener('click', () => {
        const paused = root.classList.toggle('is-still');
        motion.setAttribute('aria-label', paused ? 'Play animations' : 'Pause animations');
        motion.firstElementChild.className = paused ? 'bi bi-play-fill' : 'bi bi-pause-fill';
        reset();
    });
    hero.addEventListener('pointermove', event => {
        if (still() || !fine.matches) return;
        sky.style.setProperty('--drift-x', `${(event.clientX / innerWidth - .5) * 22}px`);
        sky.style.setProperty('--drift-y', `${(event.clientY / innerHeight - .5) * 16}px`);
    });
    hero.addEventListener('pointerleave', reset);

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                const element = entry.target;
                if (element === hero || element.classList.contains('gs-end')) {
                    element.classList.toggle('offscreen', !entry.isIntersecting);
                } else if (entry.isIntersecting) {
                    if (!still()) element.classList.add('gs-entered');
                    observer.unobserve(element);
                }
            }
        });
        observer.observe(hero);
        root.querySelectorAll('[data-rise]').forEach(el => observer.observe(el));
    }

    const form = get('#aigSlip');
    const idea = get('#aigIdea');
    form.addEventListener('input', () => {
        get('#aigStartError').hidden = true;
    });
    function edit(field) {
        field.focus({ preventScroll: true });
        form.scrollIntoView({ block: 'center', behavior: still() ? 'instant' : 'smooth' });
    }
    // Never overwrite manual edits or send a half-typed suggestion.
    let frame = 0;
    let suggestion = '';
    function stopTyping() {
        cancelAnimationFrame(frame);
        frame = 0;
    }
    function finishTyping() {
        if (!frame) return;
        stopTyping();
        idea.value = suggestion;
        idea.dispatchEvent(new Event('input', { bubbles: true }));
    }
    idea.addEventListener('input', stopTyping);
    idea.addEventListener('compositionstart', stopTyping);
    idea.addEventListener('blur', finishTyping);
    form.addEventListener('submit', finishTyping, true);

    root.querySelectorAll('[data-idea]').forEach(button => {
        button.addEventListener('click', () => {
            stopTyping();
            suggestion = button.dataset.idea.slice(0, idea.maxLength);
            get('#aigStartError').hidden = true;
            idea.value = '';
            edit(idea);
            const start = performance.now();
            function type(now) {
                const count = 1 + Math.floor((now - start) / 14);
                if (still() || count >= suggestion.length) return finishTyping();
                if (count > idea.value.length) idea.value = suggestion.slice(0, count);
                frame = requestAnimationFrame(type);
            }
            frame = requestAnimationFrame(type);
            if (still()) finishTyping();
        });
    });
    get('#gs-back').addEventListener('click', () => {
        edit([...form.querySelectorAll('input')].find(field => !field.value.trim()) || idea);
    });

    const pages = [...root.querySelectorAll('.gs-page')];
    const next = get('#gs-next');
    const answers = root.querySelectorAll('.gs-quiz button');
    const result = get('.gs-quiz small');
    let page = 0;
    next.addEventListener('click', () => {
        pages[page].hidden = true;
        page = (page + 1) % pages.length;
        pages[page].hidden = false;
        next.firstChild.textContent = ['Open gift ', 'Play quiz ', 'Start again '][page];
        next.lastElementChild.className = page === 2 ? 'bi bi-arrow-counterclockwise' : 'bi bi-arrow-right';
        result.textContent = '';
        answers.forEach(answer => answer.classList.remove('chosen'));
        if (page === 2) answers[0].focus({ preventScroll: true });
    });
    answers.forEach(answer => {
        answer.addEventListener('click', () => {
            answers.forEach(option => option.classList.toggle('chosen', option === answer));
            result.textContent = answer.hasAttribute('data-answer') ? 'Yes! Two cups, one story.' : 'Not quite. Try again!';
        });
    });
})();
