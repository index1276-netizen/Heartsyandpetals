/* The homepage's header on the gift pages: sticky shadow + phone menu sheet
   (the same behaviour as the top of dsc-home.js, without the homepage parts). */
(function () {
    'use strict';

    var nav = document.getElementById('dscNav');
    var burger = document.getElementById('dscBurger');
    var sheet = document.getElementById('dscNavSheet');

    if (nav) {
        var onScroll = function () {
            nav.classList.toggle('is-stuck', window.scrollY > 8);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
    }

    if (burger && sheet) {
        var setSheet = function (open) {
            burger.setAttribute('aria-expanded', open ? 'true' : 'false');
            sheet.classList.toggle('is-open', open);
            sheet.setAttribute('aria-hidden', open ? 'false' : 'true');
        };
        burger.addEventListener('click', function () {
            setSheet(burger.getAttribute('aria-expanded') !== 'true');
        });
        sheet.addEventListener('click', function (e) {
            if (e.target.tagName === 'A') setSheet(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') setSheet(false);
        });
    }

    var year = document.getElementById('dscYear');
    if (year) year.textContent = String(new Date().getFullYear());
})();
