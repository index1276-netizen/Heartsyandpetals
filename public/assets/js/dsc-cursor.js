/* DilSeCraft cursor: heart on clickable things, a little heart burst on click. Mouse only. */
(function () {
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var html = document.documentElement;
  html.classList.add('dsc-cur');
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var colors = ['#C98287', '#E3A9AE', '#F0C35C', '#C98287', '#302A2C', '#E3A9AE'];
  var busy = 0;

  // Things the site makes clickable with a class (cursor: pointer) also get the heart.
  var last = null;
  document.addEventListener('mouseover', function (e) {
    var t = e.target;
    if (t === last || !(t instanceof Element) || t.hasAttribute('data-dcur')) return;
    last = t;
    if (t.closest('.myoe, [data-nocur]')) return;
    if (getComputedStyle(t).cursor === 'pointer') t.setAttribute('data-dcur', '');
  }, { passive: true });

  function burst(x, y) {
    if (busy > 3) return;
    busy++;
    var b = document.createElement('div');
    b.className = 'dcur-burst';
    b.setAttribute('aria-hidden', 'true');
    b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    var parts = '<i class="dcur-ring"></i>';
    var spin = Math.random() * 60;
    for (var i = 0; i < 6; i++) {
      var a = spin + i * 60 + (Math.random() * 18 - 9);
      var d = 22 + Math.random() * 14;
      var s = 7 + Math.random() * 4;
      var r = Math.random() * 50 - 25;
      parts += '<i class="dcur-h" style="--a:' + a.toFixed(1) + 'deg;--d:' + d.toFixed(1) + 'px;--s:' + s.toFixed(1)
        + 'px;--r:' + r.toFixed(1) + 'deg;--c:' + colors[i] + '"></i>';
    }
    b.innerHTML = parts;
    document.body.appendChild(b);
    setTimeout(function () { b.remove(); busy--; }, 720);
  }

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || calm.matches) return;
    if (html.classList.contains('gs-on')) return; // the full-screen gift editor
    var t = e.target;
    if (t instanceof Element && t.closest('input, textarea, select, [contenteditable="true"], .myoe, [data-nocur]')) return;
    burst(e.clientX, e.clientY);
  }, { passive: true });
})();
