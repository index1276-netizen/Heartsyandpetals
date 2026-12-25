// dsc-home.js owns sorting, the first eight cards, filters and URL state.
// Run after its deferred initialization so we always read the active selection.
document.addEventListener('DOMContentLoaded', () => {
    const shop = document.getElementById('giftCatalogue');
    if (!shop) return;
    const get = selector => shop.querySelector(selector);
    const rail = get('.occ__pills');
    const arrows = [...shop.querySelectorAll('.gc-arrow')];
    const grid = get('#dscGallery');
    const count = get('#dscGalCount');
    const search = get('#dscGalSearch');
    const surprise = get('#gcLucky');
    const pause = get('.gc-pause');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const compact = matchMedia('(max-width: 720px)');
    const behavior = () => reduced.matches || shop.classList.contains('is-quiet') ? 'instant' : 'smooth';
    pause.hidden = false;
    pause.addEventListener('click', () => {
        const quiet = shop.classList.toggle('is-quiet');
        pause.setAttribute('aria-label', quiet ? 'Play decorations' : 'Pause decorations');
        pause.querySelector('path').setAttribute('d', quiet ? 'M4 2v12l10-6z' : 'M4 3h3v10H4zm5 0h3v10H9z');
    });

    const placeholder = () => {
        search.placeholder = compact.matches ? 'Search gifts…' : 'Try birthday, sorry, long distance…';
    };
    placeholder();
    compact.addEventListener?.('change', placeholder);
    search.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || event.isComposing) return;
        search.blur();
        get('#occasions').scrollIntoView({block:'start', behavior:behavior()});
    });

    function updateRail() {
        const end = rail.scrollWidth - rail.clientWidth;
        arrows[0].disabled = rail.scrollLeft < 2;
        arrows[1].disabled = rail.scrollLeft >= end - 2;
    }
    function centerSelection() {
        const active = get('.occ__pill.is-on');
        const offset = active.getBoundingClientRect().left - rail.getBoundingClientRect().left;
        rail.scrollBy({left:offset - (rail.clientWidth - active.offsetWidth) / 2, behavior:behavior()});
    }
    arrows.forEach(button => {
        button.hidden = false;
        button.addEventListener('click', () => {
            rail.scrollBy({left:rail.clientWidth * .72 * Number(button.dataset.shift), behavior:behavior()});
        });
    });
    rail.addEventListener('scroll', updateRail, {passive:true});
    // Measure with both buttons out of the flow, so a wider viewport can lose both.
    function measure() {
        arrows.forEach(button => { button.hidden = true; });
        const fits = rail.scrollWidth <= rail.clientWidth + 1;
        arrows.forEach(button => { button.hidden = fits; });
        updateRail();
        centerSelection();
    }
    measure();
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure);

    const previews = [...grid.querySelectorAll('.tpl__preview')];
    let choices = [];
    let previous;
    let activeGroup;
    function refresh() {
        const active = get('.occ__pill.is-on');
        const group = active.dataset.group;
        if (group !== activeGroup) {
            activeGroup = group;
            get('#gcTitle').textContent = active.textContent.trim();
            centerSelection();
        }
        // While folded, every gift is eligible, not just the first eight.
        const folded = !get('#dscGalMoreWrap').hidden;
        choices = folded ? previews : previews.filter(link => !link.closest('.tpl').classList.contains('is-hidden'));
        surprise.disabled = !choices.length;
        surprise.title = choices.length ? 'Preview a random matching gift' : 'No matching previews. Try another occasion or search.';
    }
    surprise.hidden = previews.length === 0;
    surprise.addEventListener('click', () => {
        if (!choices.length) return;
        const options = choices.length === 1 ? choices : choices.filter(link => link !== previous);
        previous = options[Math.floor(Math.random() * options.length)];
        previous.click();
    });
    refresh();
    new MutationObserver(refresh).observe(count, {childList:true});
    get('#dscGalMore').addEventListener('click', () => {
        const firstNew = grid.querySelector('.tpl.is-hidden');
        requestAnimationFrame(() => {
            firstNew?.querySelector('.tpl__name a')?.focus({preventScroll:true});
            firstNew?.scrollIntoView({block:'start',behavior:behavior()});
        });
    }, true);
    get('#dscGalReset').addEventListener('click', () => {
        get('.gc-finder').scrollIntoView({block:'center',behavior:behavior()});
        search.focus({preventScroll:true});
    });

    if ('IntersectionObserver' in window) {
        let edge;
        function observeBottom() {
            edge?.disconnect();
            edge = new IntersectionObserver(([entry]) => {
                shop.classList.toggle('gc-overlap', entry.isIntersecting);
            }, {rootMargin:`-${Math.max(0, innerHeight - 100)}px 0px 0px`});
            edge.observe(grid);
        }
        observeBottom();
        window.addEventListener('resize', observeBottom);
        const reveal = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const card = entry.target;
                reveal.unobserve(card);
                if (behavior() !== 'instant' && card.animate) {
                    card.animate([{opacity:.3,transform:'translateY(16px)'},{opacity:1,transform:'none'}],
                        {duration:420,easing:'cubic-bezier(.22,.8,.28,1)'});
                }
            }
        });
        grid.querySelectorAll('.tpl').forEach(card => reveal.observe(card));
    }
});
