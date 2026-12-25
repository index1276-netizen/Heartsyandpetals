/* Phone ↔ Desktop preview switch: the frame grows (or shrinks) into its new
   shape while the page inside fades back in, instead of jumping.
   Used by gift-studio.js, the Make Your Own editor and its preview. */
(function (w) {
    'use strict';
    w.dscDeviceMorph = function (el, apply) {
        var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduce || !el) { apply(); return; }
        // Pin the old size, switch, then let the box travel to the new size.
        var from = el.getBoundingClientRect();
        el.classList.remove('dsc-dev-morph');
        apply();
        var to = el.getBoundingClientRect();
        if (!from.width || !to.width) return;
        // (inline !important: the desktop frame's own size is !important)
        var size = function (r) {
            el.style.setProperty('width', r.width + 'px', 'important');
            el.style.setProperty('height', r.height + 'px', 'important');
        };
        el.style.setProperty('transition', 'none', 'important');
        size(from);
        void el.offsetWidth;
        el.style.removeProperty('transition');
        el.classList.add('dsc-dev-morph');
        size(to);
        clearTimeout(el.__dscMorphT);
        el.__dscMorphT = setTimeout(function () {
            el.classList.remove('dsc-dev-morph');
            el.style.removeProperty('width');
            el.style.removeProperty('height');
            // Builders fit their preview on resize. Whatever they measured
            // mid-morph was the old size (desktop -> phone left the gift
            // scaled 2x and zoomed in), so they measure again now.
            w.dispatchEvent(new Event('resize'));
        }, 680);
    };
})(window);
