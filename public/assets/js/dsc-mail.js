(() => {
  'use strict';
  const footer = document.querySelector('footer.dm');
  if (!footer) return;
  if (!('IntersectionObserver' in window)) return;
  const view = new IntersectionObserver(([entry]) => {
    footer.classList.toggle('dm-visible', entry.isIntersecting);
    if (entry.isIntersecting) footer.classList.add('dm-seen');
  });
  view.observe(footer);

  // Keep floating site controls clear of links when the footer reaches the lower edge.
  let edge;
  function watchEdge() {
    edge?.disconnect();
    edge = new IntersectionObserver(([entry]) => {
      footer.classList.toggle('dm-near', entry.isIntersecting);
    }, {rootMargin:`-${Math.max(innerHeight - 180, 0)}px 0px 0px`});
    edge.observe(footer.querySelector('.dm-sky + .wrap'));
  }
  watchEdge();
  window.addEventListener('resize', watchEdge);
})();
