(() => {
  'use strict';
  const root = document.querySelector('#reviews.hn');
  if (!root) return;
  const rail = root.querySelector('.hn-rail');
  const notes = [...rail.querySelectorAll('.hn-note')];
  const quotes = notes.map(note => note.querySelector('blockquote'));
  const controls = root.querySelector('.hn-controls');
  const auto = controls.querySelector('[data-auto]');
  const position = controls.querySelector('.hn-position');
  const dialog = root.querySelector('dialog');
  const summary = root.querySelector('details');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let first = 0, count = 1, stride = 0, timer, scrollFrame;
  let playing = !reduced.matches && 'IntersectionObserver' in window;
  let visible = false, hover = false;
  const last = () => Math.max(0, notes.length - count);
  const format = n => String(n).padStart(2, '0');

  function schedule() {
    clearTimeout(timer);
    if (!playing || !visible || document.hidden || hover || dialog.open || summary?.open || !last()) return;
    timer = setTimeout(() => {
      if (first === last()) {
        setPlaying(false);
        return;
      }
      move(first + 1);
    }, 6800);
  }
  function setPlaying(on) {
    playing = on;
    root.classList.toggle('hn-still', !on);
    auto.classList.toggle('is-stopped', !on);
    auto.title = on ? 'Pause slideshow' : 'Play slideshow';
    auto.setAttribute('aria-label', auto.title);
    position.setAttribute('aria-live', on ? 'off' : 'polite');
    schedule();
  }
  function update() {
    scrollFrame = null;
    const next = Math.max(0, Math.min(last(), Math.round(rail.scrollLeft / stride)));
    first = next;
    const range = count === 1 ? format(first + 1) : `${format(first + 1)}–${format(first + count)}`;
    const text = `${range} / ${format(notes.length)}`;
    if (position.textContent !== text) position.textContent = text;
  }
  function measure() {
    count = Math.min(notes.length, Number(getComputedStyle(rail).getPropertyValue('--across')) || 1);
    stride = notes.length > 1 ? notes[1].offsetLeft - notes[0].offsetLeft : notes[0].offsetWidth;
    const clipped = quotes.map(quote => quote.scrollHeight > quote.clientHeight + 1);
    quotes.forEach((quote, i) => { quote.nextElementSibling.hidden = !clipped[i]; });
    controls.hidden = !last();
    update();
    schedule();
  }
  function move(index) {
    const wrap = index > last() || index < 0;
    const target = index > last() ? 0 : index < 0 ? last() : index;
    rail.scrollTo({left:stride * target, behavior:wrap || reduced.matches ? 'instant' : 'smooth'});
    schedule();
  }

  for (const button of controls.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => {
      setPlaying(false);
      move(first + Number(button.dataset.step));
    });
  }
  auto.addEventListener('click', () => {
    if (!playing && first === last()) move(0);
    setPlaying(!playing);
  });
  rail.addEventListener('scroll', () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(update);
  }, {passive:true});
  rail.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const keys = {ArrowLeft:first - 1, ArrowRight:first + 1, Home:0, End:last()};
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    setPlaying(false);
    move(keys[event.key]);
  });
  rail.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') { hover = true; schedule(); }
  });
  rail.addEventListener('pointerleave', () => { hover = false; schedule(); });
  rail.addEventListener('pointerdown', () => setPlaying(false), {passive:true});
  rail.addEventListener('focusin', () => setPlaying(false));
  rail.addEventListener('wheel', event => { if (event.deltaX) setPlaying(false); }, {passive:true});
  document.addEventListener('visibilitychange', schedule);
  summary?.addEventListener('toggle', schedule);
  reduced.addEventListener?.('change', () => setPlaying(false));

  // The full text is already server-rendered and escaped. No extra review request.
  if (dialog.showModal) {
    rail.querySelectorAll('.hn-read').forEach(link => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        setPlaying(false);
        const paper = link.closest('.hn-paper');
        const parts = ['.hn-top', 'blockquote', 'figcaption'].map(selector => paper.querySelector(selector).cloneNode(true));
        dialog.querySelector('figure').replaceChildren(...parts);
        dialog.showModal();
        dialog.scrollTop = 0;
      });
    });
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  }
  if ('IntersectionObserver' in window) {
    const view = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === rail) {
          visible = entry.intersectionRatio >= .28;
          if (entry.isIntersecting) rail.classList.add('hn-arrived');
        } else {
          root.classList.toggle('hn-live', entry.isIntersecting);
          if (entry.isIntersecting) root.classList.add('hn-start');
        }
      }
      schedule();
    }, {threshold:.28});
    view.observe(root);
    view.observe(rail);
    let edge;
    const fit = () => {
      edge?.disconnect();
      edge = new IntersectionObserver(([entry]) => root.classList.toggle('hn-edge',entry.isIntersecting),
        {rootMargin:`-${Math.max(0,innerHeight - 185)}px 0px 0px`});
      edge.observe(root);
    };
    fit();
    window.addEventListener('resize',fit);
  }
  root.classList.add('hn-ready');
  setPlaying(playing);
  measure();
  document.fonts?.ready.then(measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(rail);
  else window.addEventListener('resize',measure);
})();
