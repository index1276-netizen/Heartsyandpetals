/* Look picker as picture cards (owner, 2026-12-01).
   Every builder's "Variety" row (.gift-varieties > .gift-variety[data-variety]) gets
   the look's own template card on top, scrolls sideways as one row, and the look
   that is open in the editor moves to the front. Thumbnails come from
   window.__DSC_LOOK_THUMBS = { parent: url, looks: { key: url } } (views/layouts/gifts.php).
   Rows of other things that reuse .gift-varieties (songs, themes, pieces) have no
   data-variety, so they stay as they are. */
(function () {
    'use strict';
    var T = window.__DSC_LOOK_THUMBS;
    if (!T) return;
    var looks = T.looks || {};

    function enhance(row) {
        var btns = Array.prototype.filter.call(row.children, function (b) {
            return b.classList && b.classList.contains('gift-variety') && b.hasAttribute('data-variety');
        });
        if (btns.length < 2) return;
        if (!row.classList.contains('gift-varieties--cards')) {
            row.classList.add('gift-varieties--cards');
            btns.forEach(function (b) {
                if (b.querySelector('.gift-variety-thumb')) return;
                var src = looks[b.getAttribute('data-variety')] || T.parent;
                var box = document.createElement('span');
                box.className = 'gift-variety-thumb';
                box.setAttribute('aria-hidden', 'true');
                if (src) {
                    var img = document.createElement('img');
                    img.src = src; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
                    img.width = 320; img.height = 180;
                    box.appendChild(img);
                }
                b.insertBefore(box, b.firstChild);
            });
        }
        front(row);
    }

    /* the open look first; only on load, so a tap never makes the row jump */
    function front(row) {
        var act = row.querySelector(':scope > .gift-variety.is-active');
        if (act && act !== row.firstElementChild) row.insertBefore(act, row.firstElementChild);
        row.scrollLeft = 0;
    }

    function run() { document.querySelectorAll('.gift-varieties').forEach(enhance); }
    run();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    /* some builders mark the open look from script after load */
    window.addEventListener('load', function () { setTimeout(run, 60); });
})();
