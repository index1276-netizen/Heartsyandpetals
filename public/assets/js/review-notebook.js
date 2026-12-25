(() => {
  'use strict';
  const wall = document.querySelector('#rnWall');
  if (!wall) return;
  const notes = [...wall.children];
  const page = wall.closest('.rn');
  const filters = page.querySelector('.rn-filters');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // Reuse the home section's compact widget rules only while they cover the wall.
  if ('IntersectionObserver' in window) {
    let edge;
    function observeEdge() {
      edge?.disconnect();
      edge = new IntersectionObserver(([entry]) => {
        page.classList.toggle('hn-edge', entry.isIntersecting);
      }, {rootMargin:`-${Math.max(0, innerHeight - 185)}px 0px 0px`});
      edge.observe(page.querySelector('.hn-wrap'));
    }
    observeEdge();
    window.addEventListener('resize', observeEdge);
  }

  // Size each grid slot to the full text, including after fonts or columns change.
  // Without ResizeObserver the wall remains a regular grid in the same reading order.
  if ('ResizeObserver' in window && notes.length > 1) {
    wall.classList.add('rn-packed');
    const unit = parseFloat(getComputedStyle(wall).gridAutoRows);
    const sizes = new ResizeObserver(entries => {
      for (const {target} of entries) {
        const rows = Math.ceil(target.offsetHeight / unit);
        if (rows) target.style.gridRowEnd = `span ${rows}`;
      }
    });
    notes.forEach(note => sizes.observe(note));
  }

  // Animate once on entry, without hiding reviews while JS loads.
  const reveal = 'IntersectionObserver' in window && !reduce.matches && wall.animate
    ? new IntersectionObserver(entries => {
        let delay = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          reveal.unobserve(entry.target);
          if (reduce.matches) continue;
          entry.target.animate([
            {opacity:0, transform:'translateY(35px) rotate(3deg) scale(.96)'},
            {opacity:1, transform:'none'}
          ], {duration:600, delay, fill:'backwards', easing:'cubic-bezier(.18,.85,.26,1)'});
          delay = Math.min(delay + 85, 240);
        }
      }) : null;

  if (!filters) {
    notes.forEach(note => reveal?.observe(note));
    return;
  }
  const gift = filters.querySelector('#rnGift');
  const rating = filters.querySelector('#rnRating');
  const clear = page.querySelector('.rn-clear');
  const title = page.querySelector('.rn-tools h2');
  const empty = page.querySelector('.rn-empty');

  function filter() {
    let matches = 0;
    reveal?.disconnect();
    for (const note of notes) {
      note.hidden = Boolean((gift.value && note.dataset.gift !== gift.value)
        || (rating.value && note.dataset.rating !== rating.value));
      if (!note.hidden) {
        matches++;
        reveal?.observe(note);
      }
    }
    title.textContent = `${matches} written review${matches === 1 ? '' : 's'}`;
    clear.hidden = !gift.value && !rating.value;
    empty.hidden = matches > 0;
  }
  filters.addEventListener('change', filter);
  clear.addEventListener('click', () => {
    gift.value = rating.value = '';
    filter();
    filters.querySelector('label:not([hidden]) select').focus({preventScroll:true});
  });
  filters.hidden = false;
  filter();
})();
