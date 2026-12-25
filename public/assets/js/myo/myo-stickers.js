/*
 * Make Your Own: the sticker library. Hand-drawn SVG stickers in the
 * DilSeCraft palette (cream, ink, dusty rose), plus word stickers and emoji.
 * Each sticker is a 100x100 drawing with an ink outline; the die-cut white
 * edge comes from CSS (.myo-stk). Keys are stable: saved gifts refer to them.
 */
(function (root) {
    'use strict';

    var INK = '#2B2320', ROSE = '#E79AA4', DEEP = '#C25B6A', PINK = '#F8CFCF', GOLD = '#E8B04B',
        YEL = '#F6D77A', SAGE = '#9DBF9A', LEAF = '#6E9A6B', SKY = '#A9CCE3', LILAC = '#C8B6E2',
        PEACH = '#F5B98E', CREAM = '#FFF6EA', WHITE = '#FFFFFF', BROWN = '#B7835A', TAN = '#E0B98F',
        RED = '#D9534F', ORANGE = '#F08A4B';
    var O = ' stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"';

    function p(d, f) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + O + '/>'; }
    function c(x, y, r, f) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (f || 'none') + '"' + O + '/>'; }
    function e(x, y, rx, ry, f) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + (f || 'none') + '"' + O + '/>'; }
    function r(x, y, w, h, rr, f) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rr + '" fill="' + (f || 'none') + '"' + O + '/>'; }
    function dot(x, y, rr, f) { return '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="' + (f || INK) + '"/>'; }
    function shine(x, y, rx, ry, rot) {
        return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="#fff" opacity=".75" transform="rotate(' + (rot || -30) + ' ' + x + ' ' + y + ')"/>';
    }
    function face(x, y, s) {
        s = s || 1;
        return dot(x - 9 * s, y, 2.6 * s) + dot(x + 9 * s, y, 2.6 * s)
            + '<ellipse cx="' + (x - 15 * s) + '" cy="' + (y + 6 * s) + '" rx="' + 4.5 * s + '" ry="' + 2.6 * s + '" fill="' + ROSE + '" opacity=".8"/>'
            + '<ellipse cx="' + (x + 15 * s) + '" cy="' + (y + 6 * s) + '" rx="' + 4.5 * s + '" ry="' + 2.6 * s + '" fill="' + ROSE + '" opacity=".8"/>'
            + '<path d="M' + (x - 4 * s) + ' ' + (y + 5 * s) + ' q' + 4 * s + ' ' + 4 * s + ' ' + 8 * s + ' 0" fill="none" stroke="' + INK + '" stroke-width="' + 2.6 * s + '" stroke-linecap="round"/>';
    }
    var HEART = 'M50 86C22 67 9 50 9 33 9 19 19 10 31 10c9 0 15 5 19 12 4-7 10-12 19-12 12 0 22 9 22 23 0 17-13 34-41 53z';
    function heartAt(x, y, s, f) {
        return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ') translate(-50 -48)">' + p(HEART, f) + '</g>';
    }
    function star(cx, cy, R, rr, f) {
        var pts = [];
        for (var i = 0; i < 10; i++) {
            var a = Math.PI / 5 * i - Math.PI / 2, rad = i % 2 ? rr : R;
            pts.push((cx + Math.cos(a) * rad).toFixed(1) + ' ' + (cy + Math.sin(a) * rad).toFixed(1));
        }
        return p('M' + pts.join('L') + 'Z', f);
    }
    function sparkle(cx, cy, s, f) {
        return p('M' + cx + ' ' + (cy - s) + 'Q' + (cx + s * .18) + ' ' + (cy - s * .18) + ' ' + (cx + s) + ' ' + cy
            + 'Q' + (cx + s * .18) + ' ' + (cy + s * .18) + ' ' + cx + ' ' + (cy + s)
            + 'Q' + (cx - s * .18) + ' ' + (cy + s * .18) + ' ' + (cx - s) + ' ' + cy
            + 'Q' + (cx - s * .18) + ' ' + (cy - s * .18) + ' ' + cx + ' ' + (cy - s) + 'Z', f || YEL);
    }
    function petals(cx, cy, n, len, w, f, rot) {
        var out = '';
        for (var i = 0; i < n; i++) {
            out += '<ellipse cx="' + cx + '" cy="' + (cy - len) + '" rx="' + w + '" ry="' + len + '" fill="' + f + '"' + O
                + ' transform="rotate(' + ((360 / n) * i + (rot || 0)) + ' ' + cx + ' ' + cy + ')"/>';
        }
        return out;
    }
    function bearHead(x, y, f, inner) {
        return c(x - 20, y - 18, 10, f) + c(x + 20, y - 18, 10, f) + dot(x - 20, y - 18, 5, inner) + dot(x + 20, y - 18, 5, inner)
            + c(x, y, 26, f) + e(x, y + 9, 10, 7.5, inner) + dot(x, y + 6, 3.2) + face(x, y - 3, 0.9);
    }

    var S = {};
    var CAT = {};
    function add(cat, key, label, svg) {
        S[key] = { label: label, cat: cat, svg: svg };
        (CAT[cat] = CAT[cat] || []).push(key);
    }

    /* ---------------- love ---------------- */
    add('love', 'heart', 'Heart', p(HEART, ROSE) + shine(30, 30, 7, 4));
    add('love', 'heart-red', 'Red heart', p(HEART, DEEP) + shine(30, 30, 7, 4));
    add('love', 'heart-double', 'Two hearts', heartAt(38, 46, .62, ROSE) + heartAt(64, 58, .58, DEEP) + shine(28, 36, 4, 2.5));
    add('love', 'heart-arrow', 'Heart & arrow', p('M8 80 92 20', 'none') + p('M80 16l14 2-2 14', 'none') + p('M8 80l-2 10 10-2', GOLD)
        + heartAt(50, 52, .62, ROSE) + p('M30 66 70 38', 'none'));
    add('love', 'heart-face', 'Happy heart', p(HEART, PINK) + face(50, 42, 1.05));
    add('love', 'heart-sparkle', 'Sparkly heart', p(HEART, ROSE) + sparkle(80, 18, 11) + sparkle(18, 78, 7) + shine(30, 30, 7, 4));
    add('love', 'heart-lock', 'Heart lock', p('M34 46V34a16 16 0 0 1 32 0v12', 'none') + heartAt(50, 64, .58, GOLD) + dot(50, 62, 4) + p('M50 64v8', 'none'));
    add('love', 'heart-balloon', 'Heart balloon', heartAt(50, 40, .7, ROSE) + p('M50 72c-6 8 6 12 0 24', 'none') + shine(36, 28, 5, 3));
    add('love', 'love-letter', 'Love letter', r(10, 26, 80, 54, 6, CREAM) + p('M12 30l38 28 38-28', 'none') + heartAt(50, 58, .26, DEEP));
    add('love', 'kiss', 'Kiss', p('M12 48c10-12 20-16 28-10 6-4 14-4 20 0 8-6 18-2 28 10-10 18-22 26-38 26S22 66 12 48z', DEEP)
        + p('M12 48c14 6 52 6 76 0', 'none') + shine(36, 42, 6, 2.5, -10));
    add('love', 'ring', 'Ring', c(50, 64, 24, 'none') + '<circle cx="50" cy="64" r="24" fill="none" stroke="' + GOLD + '" stroke-width="6"/>' + c(50, 64, 28, 'none')
        + p('M36 26h28l8 10-22 16-22-16z', SKY) + p('M28 36h44M42 26l-4 10 12 16 12-16-4-10', 'none'));
    add('love', 'rose', 'Rose', p('M50 54c-2 14 0 26 2 38', 'none') + p('M51 74c8-8 18-8 24-4-6 8-16 8-24 4z', SAGE) + p('M50 82c-8-6-16-6-22-2 6 6 14 6 22 2z', SAGE)
        + p('M30 32c0-14 10-22 20-22s20 8 20 22c0 14-9 22-20 22S30 46 30 32z', DEEP) + p('M40 30c4-8 16-8 20 0-4 10-16 10-20 0zM44 22c4 4 10 4 12 0', 'none'));
    add('love', 'bouquet', 'Bouquet', p('M30 54l20 40 20-40z', CREAM) + p('M36 66l28 0', 'none') + c(36, 40, 12, ROSE) + c(64, 40, 12, LILAC) + c(50, 28, 13, DEEP)
        + c(50, 50, 10, PEACH) + dot(36, 40, 3, GOLD) + dot(64, 40, 3, GOLD) + dot(50, 28, 3.5, GOLD));
    add('love', 'teddy-heart', 'Teddy with heart', bearHead(50, 40, TAN, PEACH) + e(50, 80, 22, 16, TAN) + heartAt(50, 80, .32, DEEP));
    add('love', 'infinity', 'Forever', p('M50 50c-10-14-34-18-34 0s24 14 34 0 34-14 34 0-24 18-34 0z', 'none')
        + '<path d="M50 50c-10-14-34-18-34 0s24 14 34 0 34-14 34 0-24 18-34 0z" fill="none" stroke="' + ROSE + '" stroke-width="5"/>');
    add('love', 'cupid-bow', 'Bow', p('M50 50C36 32 14 30 14 46s22 18 36 4c14 14 36 12 36-4S64 32 50 50z', ROSE) + c(50, 50, 7, DEEP)
        + p('M46 56l-10 30 10-4 4 8 2-34zM54 56l10 30-10-4-4 8-2-34z', ROSE));

    /* ---------------- nature ---------------- */
    add('nature', 'daisy', 'Daisy', petals(50, 50, 10, 18, 8, WHITE) + c(50, 50, 11, YEL));
    add('nature', 'tulip', 'Tulip', p('M50 56v36', 'none') + p('M50 80c10-12 22-12 28-8-8 10-20 12-28 8z', SAGE)
        + p('M32 22c4 10 6 14 18 12 12 2 14-2 18-12 4 18 2 34-18 36-20-2-22-18-18-36z', ROSE) + p('M42 30l8-14 8 14', 'none'));
    add('nature', 'sunflower', 'Sunflower', petals(50, 50, 12, 20, 8, YEL) + c(50, 50, 15, BROWN) + dot(45, 46, 2) + dot(55, 52, 2) + dot(50, 56, 2));
    add('nature', 'blossom', 'Blossom', petals(50, 50, 5, 18, 13, PINK) + c(50, 50, 8, ROSE) + dot(50, 50, 3, GOLD));
    add('nature', 'leaf', 'Leaf', p('M20 84C16 44 44 14 84 14c2 40-26 70-64 70z', SAGE) + p('M20 84C38 62 54 44 76 24', 'none'));
    add('nature', 'clover', 'Clover', c(38, 38, 14, SAGE) + c(62, 38, 14, SAGE) + c(38, 60, 14, SAGE) + c(62, 60, 14, SAGE) + p('M50 50c4 16 10 28 22 38', 'none'));
    add('nature', 'rainbow', 'Rainbow', p('M8 76a42 42 0 0 1 84 0h-12a30 30 0 0 0-60 0z', ROSE) + p('M20 76a30 30 0 0 1 60 0h-10a20 20 0 0 0-40 0z', YEL)
        + p('M30 76a20 20 0 0 1 40 0h-9a11 11 0 0 0-22 0z', SKY) + e(18, 78, 14, 9, WHITE) + e(82, 78, 14, 9, WHITE));
    add('nature', 'cloud', 'Cloud', p('M24 74c-12 0-18-8-16-18 2-8 10-12 18-10 2-14 14-22 28-18 8 2 14 10 14 18 10-2 20 6 20 16 0 8-8 12-14 12z', WHITE) + face(50, 56, .8));
    add('nature', 'sun', 'Sun', petals(50, 50, 10, 30, 5, GOLD) + c(50, 50, 24, YEL) + face(50, 47, .9));
    add('nature', 'moon', 'Moon', p('M62 10A40 40 0 1 0 90 66 32 32 0 1 1 62 10z', YEL) + dot(44, 52, 2.4) + dot(56, 58, 2.4)
        + p('M46 64q5 4 10 0', 'none') + sparkle(80, 22, 8, WHITE));
    add('nature', 'star', 'Star', star(50, 52, 42, 19, YEL) + face(50, 54, .8));
    add('nature', 'sparkles', 'Sparkles', sparkle(42, 54, 30) + sparkle(78, 22, 13, WHITE) + sparkle(80, 78, 9, ROSE));
    add('nature', 'shooting-star', 'Shooting star', p('M10 86c20-12 36-28 44-40', 'none') + p('M16 70c14-8 24-18 30-28', 'none') + star(66, 34, 26, 12, YEL));
    add('nature', 'butterfly', 'Butterfly', p('M50 48C40 22 10 18 12 38c2 14 20 18 38 12zM50 48c10-26 40-30 38-10-2 14-20 18-38 12z', LILAC)
        + p('M50 52c-12 6-28 16-22 28 6 8 18 0 22-20zM50 52c12 6 28 16 22 28-6 8-18 0-22-20z', PINK) + e(50, 54, 4, 18, INK) + p('M48 36c-4-8-8-12-12-14M52 36c4-8 8-12 12-14', 'none'));
    add('nature', 'mushroom', 'Mushroom', p('M38 58h24v26c0 4-24 4-24 0z', CREAM) + p('M12 58c0-24 18-40 38-40s38 16 38 40z', RED) + c(34, 40, 6, WHITE) + c(60, 32, 5, WHITE) + c(70, 50, 4, WHITE));
    add('nature', 'cherry-tree', 'Little tree', p('M46 92V60h8v32z', BROWN) + c(50, 40, 28, PINK) + c(36, 34, 4, ROSE) + c(60, 30, 4, ROSE) + c(56, 50, 4, ROSE));

    /* ---------------- party ---------------- */
    add('party', 'balloon', 'Balloon', e(50, 40, 26, 30, ROSE) + p('M46 70h8l-4 6z', ROSE) + p('M50 76c-6 8 6 12 0 20', 'none') + shine(38, 28, 6, 4));
    add('party', 'balloons', 'Balloons', p('M30 62l18 32M70 58 52 94M50 56v38', 'none') + e(30, 40, 18, 22, SKY) + e(70, 38, 18, 22, YEL) + e(50, 32, 18, 22, ROSE)
        + shine(44, 22, 4, 3) + shine(24, 30, 4, 3) + shine(64, 28, 4, 3));
    add('party', 'cake', 'Cake', r(16, 50, 68, 38, 6, PINK) + p('M16 60c8 8 14 8 22 0 8 8 14 8 22 0 8 8 16 8 24 0', 'none') + r(10, 86, 80, 6, 3, CREAM)
        + r(46, 28, 8, 22, 2, SKY) + p('M50 12c6 6 6 12 0 14-6-2-6-8 0-14z', GOLD) + dot(30, 74, 3, DEEP) + dot(50, 76, 3, DEEP) + dot(70, 74, 3, DEEP));
    add('party', 'cupcake', 'Cupcake', p('M24 54h52l-8 36H32z', SKY) + p('M30 56l4 32M44 56l2 32M56 56l-2 32M70 56l-4 32', 'none')
        + p('M20 54c-4-14 8-22 16-20 2-12 26-12 28 0 8-2 20 6 16 20z', PINK) + c(50, 22, 7, DEEP));
    add('party', 'gift', 'Gift box', r(14, 42, 72, 46, 4, ROSE) + r(10, 30, 80, 16, 4, PINK) + p('M44 30h12v58H44z', GOLD)
        + p('M50 30C40 10 22 14 28 24c4 6 14 6 22 6zM50 30c10-20 28-16 22-6-4 6-14 6-22 6z', GOLD));
    add('party', 'party-hat', 'Party hat', p('M50 10 80 84H20z', LILAC) + p('M30 60l34-16M24 76l50-22', 'none') + c(50, 10, 7, YEL) + e(50, 84, 32, 6, PINK));
    add('party', 'popper', 'Party popper', p('M14 88 34 36l30 30z', GOLD) + p('M24 62l14 14', 'none') + sparkle(70, 20, 9, ROSE) + c(84, 44, 4, SKY) + c(56, 12, 4, LILAC)
        + p('M44 30c4-8 10-12 18-12M60 46c8-2 16 0 22 6', 'none'));
    add('party', 'crown', 'Crown', p('M14 74 10 30l22 18 18-30 18 30 22-18-4 44z', YEL) + r(14, 74, 72, 12, 3, GOLD) + c(50, 60, 5, ROSE) + c(30, 62, 4, SKY) + c(70, 62, 4, SKY));
    add('party', 'trophy', 'Trophy', p('M28 14h44v22c0 14-10 24-22 24S28 50 28 36z', YEL) + p('M28 22H14c0 14 6 20 16 20M72 22h14c0 14-6 20-16 20', 'none')
        + p('M44 60h12v14H44z', GOLD) + r(30, 74, 40, 12, 3, BROWN) + star(50, 34, 10, 4.5, WHITE));
    add('party', 'candle', 'Candle', r(38, 40, 24, 50, 4, LILAC) + p('M38 52l24-8M38 66l24-8M38 80l24-8', 'none') + p('M50 10c10 10 10 20 0 24-10-4-10-14 0-24z', GOLD) + p('M50 34v6', 'none'));
    add('party', 'confetti', 'Confetti', r(14, 20, 10, 16, 2, ROSE) + r(70, 14, 10, 16, 2, SKY) + c(40, 30, 5, YEL) + r(56, 46, 10, 16, 2, LILAC)
        + c(24, 62, 5, SAGE) + r(36, 70, 10, 16, 2, GOLD) + c(78, 72, 5, ROSE) + c(60, 86, 4, SKY) + sparkle(84, 44, 7, YEL));
    add('party', 'medal', 'Medal', p('M30 10h14l10 30H40zM70 10H56L46 40h14z', ROSE) + c(50, 62, 24, YEL) + star(50, 62, 14, 6.5, GOLD));

    /* ---------------- cute ---------------- */
    add('cute', 'teddy', 'Teddy', bearHead(50, 52, TAN, PEACH));
    add('cute', 'cat', 'Kitty', p('M22 40 20 12l22 16M78 40l2-28-22 16', CREAM) + e(50, 54, 32, 28, CREAM) + face(50, 52, 1) + p('M14 56l14 2M14 66l14-2M86 56l-14 2M86 66l-14-2', 'none'));
    add('cute', 'bunny', 'Bunny', e(36, 26, 8, 20, WHITE) + e(64, 26, 8, 20, WHITE) + e(36, 28, 3.5, 13, PINK) + e(64, 28, 3.5, 13, PINK) + e(50, 62, 30, 26, WHITE) + face(50, 62, 1));
    add('cute', 'panda', 'Panda', c(26, 30, 11, INK) + c(74, 30, 11, INK) + e(50, 56, 32, 28, WHITE) + e(38, 52, 8, 10, INK) + e(62, 52, 8, 10, INK)
        + dot(38, 52, 2.5, WHITE) + dot(62, 52, 2.5, WHITE) + e(50, 64, 4, 3, INK) + p('M46 70q4 3 8 0', 'none'));
    add('cute', 'chick', 'Chick', c(50, 56, 32, YEL) + p('M44 22c2-8 6-10 6-10s4 4 2 10', 'none') + p('M44 60l6 6 6-6z', ORANGE) + dot(40, 50, 3) + dot(60, 50, 3)
        + e(32, 62, 5, 3, ROSE) + e(68, 62, 5, 3, ROSE));
    add('cute', 'duck', 'Duck', p('M18 60c0-14 12-18 24-16 0-14 8-26 22-26 12 0 20 10 18 22l12 4-12 6c0 22-16 28-36 28S18 76 18 60z', YEL) + dot(66, 34, 3) + p('M30 62c8 6 18 6 24 0', 'none'));
    add('cute', 'frog', 'Froggy', c(32, 32, 12, SAGE) + c(68, 32, 12, SAGE) + e(50, 60, 36, 26, SAGE) + dot(32, 32, 5) + dot(68, 32, 5) + p('M34 64q16 12 32 0', 'none')
        + e(26, 64, 5, 3, ROSE) + e(74, 64, 5, 3, ROSE));
    add('cute', 'puppy', 'Puppy', e(24, 46, 10, 22, BROWN) + e(76, 46, 10, 22, BROWN) + e(50, 52, 28, 30, CREAM) + face(50, 50, .95) + e(50, 64, 6, 4.5, INK));
    add('cute', 'ghost', 'Cute ghost', p('M22 86V46c0-18 12-32 28-32s28 14 28 32v40l-9-8-10 8-9-8-9 8-10-8z', WHITE) + face(50, 46, .9));
    add('cute', 'bear-pair', 'Two bears', '<g transform="translate(-4 22) scale(.62)">' + bearHead(50, 52, TAN, PEACH) + '</g>'
        + '<g transform="translate(42 26) scale(.62)">' + bearHead(50, 52, BROWN, TAN) + '</g>' + heartAt(50, 20, .22, DEEP));

    /* ---------------- food ---------------- */
    add('food', 'chai', 'Chai', p('M18 40h56l-6 40c-1 6-6 10-12 10H36c-6 0-11-4-12-10z', CREAM) + p('M74 48c12 0 14 18-2 18', 'none') + e(46, 40, 28, 6, PEACH)
        + p('M36 26c-4-6 4-10 0-16M50 26c-4-6 4-10 0-16M64 26c-4-6 4-10 0-16', 'none'));
    add('food', 'coffee', 'Coffee', p('M24 30h52l-6 58H30z', WHITE) + r(20, 22, 60, 10, 3, BROWN) + r(26, 50, 48, 18, 2, ROSE) + heartAt(50, 59, .14, WHITE));
    add('food', 'ice-cream', 'Ice cream', p('M30 50h40L50 94z', TAN) + p('M36 56l26 18M44 52l20 14M60 56 40 72', 'none') + c(38, 40, 14, PINK) + c(62, 40, 14, SAGE) + c(50, 26, 14, CREAM) + c(50, 12, 5, DEEP));
    add('food', 'donut', 'Donut', c(50, 50, 38, TAN) + p('M18 46c6-22 58-30 66 0 2 8-4 10-8 6-4 8-12 4-14 0-6 6-14 4-16-2-6 4-14 4-16-2-6 4-14 4-12-2z', PINK) + c(50, 50, 11, CREAM)
        + r(30, 34, 6, 2.5, 1, SKY) + r(62, 30, 6, 2.5, 1, YEL) + r(70, 44, 6, 2.5, 1, WHITE));
    add('food', 'pizza', 'Pizza', p('M50 92 14 22c22-10 50-10 72 0z', YEL) + p('M14 22c22-12 50-12 72 0l-4 8c-20-8-44-8-64 0z', TAN) + c(46, 40, 6, RED) + c(60, 56, 5, RED) + c(42, 62, 4, RED));
    add('food', 'strawberry', 'Strawberry', p('M50 92C26 76 16 52 22 38c6-10 50-10 56 0 6 14-4 38-28 54z', RED) + p('M30 34l10-14 10 10 10-10 10 14', SAGE)
        + dot(40, 52, 2, YEL) + dot(56, 50, 2, YEL) + dot(48, 66, 2, YEL) + dot(60, 66, 2, YEL));
    add('food', 'cherries', 'Cherries', p('M34 62c4-20 12-36 26-48M66 60c-2-18-2-32-6-46', 'none') + p('M60 14c10-4 20 2 22 8-10 4-18 0-22-8z', SAGE) + c(32, 70, 16, DEEP) + c(68, 68, 16, DEEP) + shine(26, 64, 4, 2.5) + shine(62, 62, 4, 2.5));
    add('food', 'boba', 'Bubble tea', p('M26 30h48l-6 60H32z', PEACH) + r(22, 22, 56, 10, 4, LILAC) + p('M58 6 52 32', 'none') + dot(40, 78, 4) + dot(52, 82, 4) + dot(60, 74, 4) + dot(44, 70, 4) + face(50, 50, .7));
    add('food', 'laddoo', 'Laddoo', c(32, 64, 20, GOLD) + c(68, 64, 20, GOLD) + c(50, 38, 20, YEL) + dot(44, 32, 1.6) + dot(54, 40, 1.6) + dot(30, 60, 1.6) + dot(70, 66, 1.6));

    /* ---------------- festive ---------------- */
    add('festive', 'diya', 'Diya', p('M10 56c8 22 72 22 80 0-10 6-70 6-80 0z', ORANGE) + p('M10 56c20 8 60 8 80 0', 'none') + p('M50 14c12 12 12 26 0 30-12-4-12-18 0-30z', YEL)
        + p('M50 28c5 6 5 12 0 14-5-2-5-8 0-14z', ORANGE) + dot(30, 66, 2.5, YEL) + dot(50, 69, 2.5, YEL) + dot(70, 66, 2.5, YEL));
    add('festive', 'rangoli', 'Rangoli', petals(50, 50, 8, 26, 11, ROSE) + petals(50, 50, 8, 16, 7, YEL, 22.5) + c(50, 50, 10, SAGE) + dot(50, 50, 4, DEEP));
    add('festive', 'marigold', 'Marigold', petals(50, 50, 14, 22, 9, ORANGE) + petals(50, 50, 10, 13, 7, YEL, 18) + c(50, 50, 8, GOLD));
    add('festive', 'lantern', 'Lantern', p('M50 4v12', 'none') + p('M30 16h40l12 28-32 30-32-30z', ROSE) + p('M18 44h64M50 16v58', 'none') + p('M40 74h20l-4 8h-12z', GOLD)
        + p('M44 82l-4 12M50 82v14M56 82l4 12', 'none'));
    add('festive', 'rakhi', 'Rakhi', p('M4 50h92', 'none') + '<path d="M4 50h92" stroke="' + DEEP + '" stroke-width="3"/>' + petals(50, 50, 8, 16, 8, GOLD) + c(50, 50, 12, DEEP) + c(50, 50, 5, YEL));
    add('festive', 'sparkler', 'Sparkler', p('M14 90 56 44', 'none') + sparkle(64, 36, 22, YEL) + sparkle(82, 16, 8, GOLD) + sparkle(86, 54, 6, ROSE) + sparkle(46, 18, 6, WHITE));
    add('festive', 'kite', 'Kite', p('M50 8 84 42 50 76 16 42z', ROSE) + p('M50 8v68M16 42h68', 'none') + p('M50 76c-8 8 6 10-2 20', 'none') + p('M48 84l-6 4 6 2zM48 94l-6 2 6 2z', YEL));
    add('festive', 'mithai-box', 'Mithai box', r(10, 40, 80, 44, 4, DEEP) + r(10, 30, 80, 14, 4, ROSE) + p('M10 58h80', 'none') + c(30, 70, 7, YEL) + c(50, 70, 7, YEL) + c(70, 70, 7, YEL) + p('M44 30v-10h12v10', GOLD));
    add('festive', 'christmas-tree', 'Xmas tree', p('M50 8 76 46H62l18 26H20l18-26H24z', SAGE) + r(44, 72, 12, 16, 2, BROWN) + star(50, 10, 10, 4.5, YEL) + c(40, 40, 3.5, ROSE) + c(60, 58, 3.5, SKY) + c(42, 62, 3.5, YEL));
    add('festive', 'pumpkin', 'Pumpkin', e(32, 58, 18, 28, ORANGE) + e(68, 58, 18, 28, ORANGE) + e(50, 58, 18, 30, ORANGE) + p('M50 28c0-8 4-14 10-16', 'none') + face(50, 58, .8));

    /* ---------------- things ---------------- */
    add('things', 'camera', 'Camera', r(10, 30, 80, 54, 8, LILAC) + r(30, 20, 22, 12, 3, LILAC) + c(54, 56, 18, WHITE) + c(54, 56, 9, SKY) + r(16, 38, 10, 7, 2, YEL));
    add('things', 'polaroid', 'Polaroid', '<g transform="rotate(-6 50 50)">' + r(18, 10, 64, 78, 3, WHITE) + r(24, 16, 52, 50, 1, SKY) + c(40, 34, 7, YEL) + p('M24 60l16-14 12 10 10-8 14 12v6H24z', SAGE) + '</g>');
    add('things', 'music', 'Music notes', p('M34 74V24l40-10v50', 'none') + e(26, 76, 10, 8, ROSE) + e(66, 66, 10, 8, ROSE) + p('M34 36l40-10', 'none'));
    add('things', 'headphones', 'Headphones', p('M18 62V50a32 32 0 0 1 64 0v12', 'none') + r(10, 56, 18, 30, 7, ROSE) + r(72, 56, 18, 30, 7, ROSE));
    add('things', 'envelope', 'Envelope', r(10, 24, 80, 56, 5, CREAM) + p('M12 28l38 30 38-30M12 76l28-24M88 76 60 52', 'none') + c(50, 56, 8, DEEP));
    add('things', 'stamp', 'Stamp', p('M14 12h72v76H14z', WHITE).replace('fill="#FFFFFF"', 'fill="#FFFFFF" stroke-dasharray="4 4"') + r(22, 20, 56, 60, 2, PINK) + heartAt(50, 50, .34, DEEP));
    add('things', 'plane', 'Paper plane', p('M8 46 92 14 64 86 48 58z', WHITE) + p('M48 58 92 14M48 58l-4 22 14-12', 'none') + p('M8 70c10 2 18 0 26-8', 'none'));
    add('things', 'map-pin', 'Map pin', p('M50 92C30 66 20 52 20 38a30 30 0 0 1 60 0c0 14-10 28-30 54z', ROSE) + c(50, 38, 11, WHITE));
    add('things', 'house', 'Home', p('M14 48 50 16l36 32v40H14z', CREAM) + p('M8 52 50 14l42 38', 'none') + r(40, 62, 20, 26, 2, ROSE) + r(22, 54, 12, 12, 1, SKY) + r(66, 54, 12, 12, 1, SKY));
    add('things', 'key', 'Key', c(30, 50, 16, GOLD) + c(30, 50, 6, CREAM) + p('M46 50h44M78 50v12M88 50v10', 'none'));
    add('things', 'bow', 'Bow', p('M50 50C36 32 14 30 14 46s22 18 36 4c14 14 36 12 36-4S64 32 50 50z', PINK) + c(50, 50, 7, ROSE) + p('M46 56 36 84l10-4 4 8M54 56l10 28-10-4-4 8', 'none'));
    add('things', 'washi', 'Washi tape', '<g transform="rotate(-12 50 50)">' + p('M6 36h88l-4 8 4 6-4 6 4 8H6l4-8-4-6 4-6z', PINK) + c(24, 50, 3, WHITE) + c(42, 50, 3, WHITE) + c(60, 50, 3, WHITE) + c(78, 50, 3, WHITE) + '</g>');
    add('things', 'pencil', 'Pencil', '<g transform="rotate(-40 50 50)">' + r(26, 40, 52, 20, 2, YEL) + p('M26 40 8 50l18 10z', TAN) + p('M8 50l6-3v6z', INK) + r(78, 40, 12, 20, 2, PINK) + '</g>');
    add('things', 'book', 'Book', p('M10 24c14-6 28-6 40 4v58c-12-10-26-10-40-4z', ROSE) + p('M90 24c-14-6-28-6-40 4v58c12-10 26-10 40-4z', PINK) + heartAt(70, 46, .2, DEEP));
    add('things', 'phone', 'Phone', r(28, 8, 44, 84, 10, INK) + r(32, 16, 36, 64, 4, PINK) + heartAt(50, 46, .3, DEEP) + c(50, 86, 3, WHITE));
    add('things', 'clock', 'Clock', c(50, 52, 36, CREAM) + p('M50 28v24l16 10', 'none') + dot(50, 52, 3.5) + p('M22 18l-8 8M78 18l8 8', 'none'));

    /* ---------------- doodles ---------------- */
    add('doodle', 'arrow-curly', 'Curly arrow', p('M10 70c20 10 34-6 26-18s-22 2-12 14 40 10 58-16', 'none') + p('M76 40l8 10 4-14', 'none'));
    add('doodle', 'squiggle', 'Squiggle', p('M8 50c8-16 16-16 21 0s13 16 21 0 13-16 21 0 13 16 21 0', 'none') + '<path d="M8 50c8-16 16-16 21 0s13 16 21 0 13-16 21 0 13 16 21 0" fill="none" stroke="' + ROSE + '" stroke-width="2.4"/>');
    add('doodle', 'stars-three', 'Three stars', star(30, 60, 18, 8, YEL) + star(70, 34, 14, 6.5, ROSE) + star(74, 76, 10, 4.5, SKY));
    add('doodle', 'hearts-three', 'Three hearts', heartAt(28, 64, .34, ROSE) + heartAt(56, 40, .42, DEEP) + heartAt(80, 70, .26, PINK));
    add('doodle', 'circle-scribble', 'Circle', p('M20 50c0-22 26-36 50-28 22 8 22 36 0 46-26 10-54-2-50-24 4-14 18-22 36-22', 'none'));
    add('doodle', 'exclaim', 'Wow!', p('M44 10h14l-3 54h-8z', DEEP) + c(51, 80, 7, DEEP) + p('M22 22l8 8M80 22l-8 8M18 50h10M74 50h10', 'none'));
    add('doodle', 'speech', 'Speech bubble', p('M14 20h72c4 0 6 2 6 6v38c0 4-2 6-6 6H40l-18 16 4-16H14c-4 0-6-2-6-6V26c0-4 2-6 6-6z', WHITE) + heartAt(50, 44, .3, ROSE));
    add('doodle', 'flower-doodle', 'Doodle flower', petals(50, 46, 6, 14, 9, 'none') + c(50, 46, 7, YEL) + p('M50 60v32M50 80c8-8 14-8 20-6', 'none'));

    /* ---------------- word stickers (text is the buyer's) ---------------- */
    /* ================= more stickers (2026-12-15) =================
       Colour families of the favourites, then new drawings in the same
       chunky ink-outline style. Keys are stable: saved gifts refer to them. */
    var BLUE = '#7BB6E8', TEAL = '#5CC8C2', PURPLE = '#9A6BD6', GREEN = '#6FAE4E', GREY = '#C9CDD4', DARK = '#4A4A55', NAVY = '#3E5C8A', MINT = '#BFE8D4';
    function ln(d, col, w) { return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + (w + 5) + '" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
    var FAM = [['blue', 'Blue', BLUE], ['purple', 'Purple', PURPLE], ['yellow', 'Yellow', YEL], ['green', 'Green', GREEN], ['orange', 'Orange', ORANGE], ['teal', 'Teal', TEAL], ['white', 'White', WHITE], ['black', 'Black', DARK]];
    FAM.forEach(function (f) { add('love', 'heart-' + f[0], f[1] + ' heart', p(HEART, f[2]) + shine(30, 30, 7, 4)); });
    FAM.slice(0, 6).concat([['pink', 'Pink', ROSE]]).forEach(function (f) { if (f[0] !== 'yellow') add('nature', 'star-' + f[0], f[1] + ' star', star(50, 52, 42, 19, f[2]) + face(50, 54, .8)); });
    FAM.slice(0, 6).forEach(function (f) { add('party', 'balloon-' + f[0], f[1] + ' balloon', e(50, 40, 26, 30, f[2]) + p('M46 70h8l-4 6z', f[2]) + p('M50 76c-6 8 6 12 0 20', 'none') + shine(38, 28, 6, 4)); });
    [['red', 'Red', DEEP], ['blue', 'Blue', BLUE], ['yellow', 'Yellow', YEL], ['purple', 'Purple', PURPLE], ['green', 'Green', GREEN], ['black', 'Black', DARK]].forEach(function (f) {
        add('things', 'bow-' + f[0], f[1] + ' bow', p('M50 50C36 32 14 30 14 46s22 18 36 4c14 14 36 12 36-4S64 32 50 50z', f[2]) + c(50, 50, 7, f[2]) + p('M46 56 36 84l10-4 4 8M54 56l10 28-10-4-4 8', 'none'));
    });
    [['blue', 'Blue', SKY], ['yellow', 'Yellow', YEL], ['green', 'Green', SAGE], ['purple', 'Lilac', LILAC], ['peach', 'Peach', PEACH], ['mint', 'Mint', MINT]].forEach(function (f, i) {
        var marks = i % 2 ? p('M18 44l10 12M36 44l10 12M54 44l10 12M72 44l10 12', 'none') : c(24, 50, 3, WHITE) + c(42, 50, 3, WHITE) + c(60, 50, 3, WHITE) + c(78, 50, 3, WHITE);
        add('things', 'washi-' + f[0], f[1] + ' tape', '<g transform="rotate(' + (i % 2 ? 10 : -12) + ' 50 50)">' + p('M6 36h88l-4 8 4 6-4 6 4 8H6l4-8-4-6 4-6z', f[2]) + marks + '</g>');
    });
    [['pink', 'Pink', ROSE], ['blue', 'Blue', BLUE], ['yellow', 'Yellow', YEL], ['orange', 'Orange', ORANGE]].forEach(function (f) {
        add('nature', 'butterfly-' + f[0], f[1] + ' butterfly', p('M50 48C40 22 10 18 12 38c2 14 20 18 38 12zM50 48c10-26 40-30 38-10-2 14-20 18-38 12z', f[2]) + p('M50 52c-10 4-26 8-24 22 2 10 18 6 24-14zM50 52c10 4 26 8 24 22-2 10-18 6-24-14z', f[2]) + e(50, 54, 4, 20, INK) + p('M48 34q-4-10-10-12M52 34q4-10 10-12', 'none'));
    });
    [['pink', 'Pink', ROSE, YEL], ['yellow', 'Yellow', YEL, ORANGE], ['blue', 'Blue', BLUE, YEL], ['purple', 'Purple', LILAC, YEL], ['white', 'White', WHITE, YEL], ['orange', 'Orange', ORANGE, BROWN], ['red', 'Red', DEEP, YEL]].forEach(function (f) {
        add('nature', 'flower-' + f[0], f[1] + ' flower', petals(50, 50, 6, 17, 11, f[2]) + c(50, 50, 11, f[3]));
    });
    [['pink', 'Pink', ROSE], ['blue', 'Blue', BLUE], ['white', 'White', WHITE], ['purple', 'Purple', LILAC]].forEach(function (f) { add('doodle', 'sparkle-' + f[0], f[1] + ' sparkle', sparkle(46, 54, 38, f[2]) + sparkle(80, 20, 13, f[2])); });
    function blob(i) { return ['M50 8c20-2 38 12 40 34s-8 44-34 48S10 76 8 52 28 10 50 8z', 'M30 14c18-12 44-4 56 14s6 46-14 56-48 6-60-14S12 26 30 14z', 'M52 6c14 2 20 14 32 22s10 30-2 42-30 24-48 16S6 62 8 42 34 4 52 6z'][i % 3]; }
    [['pink', 'Pink', PINK], ['yellow', 'Yellow', YEL], ['blue', 'Blue', SKY], ['green', 'Green', MINT], ['purple', 'Lilac', LILAC], ['peach', 'Peach', PEACH]].forEach(function (f, i) { add('doodle', 'blob-' + f[0], f[1] + ' blob', p(blob(i), f[2])); });
    function burst(f) { var pts = []; for (var i = 0; i < 24; i++) { var a = Math.PI / 12 * i, rad = i % 2 ? 36 : 44; pts.push((50 + Math.cos(a) * rad).toFixed(1) + ' ' + (50 + Math.sin(a) * rad).toFixed(1)); } return p('M' + pts.join('L') + 'Z', f); }
    [['pink', 'Pink', ROSE], ['yellow', 'Yellow', YEL], ['blue', 'Blue', BLUE], ['green', 'Green', SAGE], ['purple', 'Purple', LILAC], ['red', 'Red', DEEP]].forEach(function (f) { add('doodle', 'burst-' + f[0], f[1] + ' burst', burst(f[2])); });
    [['pink', 'Pink', ROSE], ['yellow', 'Yellow', YEL], ['blue', 'Blue', BLUE], ['green', 'Green', SAGE], ['red', 'Red', DEEP]].forEach(function (f) {
        add('doodle', 'ribbon-' + f[0], f[1] + ' ribbon', p('M4 40h22v30H4l9-15zM96 40H74v30h22l-9-15z', f[2]) + r(18, 30, 64, 32, 4, f[2]));
        add('party', 'rosette-' + f[0], f[1] + ' rosette', p('M38 62 28 94l12-6 8 8 2-30zM62 62l10 32-12-6-8 8-2-30z', f[2]) + burst(f[2]).replace('<path', '<path transform="translate(50 40) scale(.78) translate(-50 -50)"') + c(50, 40, 17, WHITE));
    });

    /* ---------------- faces ---------------- */
    var EYE = {
        dot: dot(36, 44, 4) + dot(64, 44, 4),
        happy: p('M29 46q7-9 14 0M57 46q7-9 14 0', 'none'),
        wink: dot(36, 44, 4) + p('M57 46q7-7 14 0', 'none'),
        heart: heartAt(36, 44, .2, DEEP) + heartAt(64, 44, .2, DEEP),
        closed: p('M29 43q7 7 14 0M57 43q7 7 14 0', 'none'),
        shades: r(22, 36, 24, 15, 6, INK) + r(54, 36, 24, 15, 6, INK) + p('M46 41h8', 'none'),
        big: c(36, 44, 8, WHITE) + dot(37, 45, 3.6) + c(64, 44, 8, WHITE) + dot(65, 45, 3.6),
        angry: p('M27 35l15 6M73 35l-15 6', 'none') + dot(36, 47, 3.6) + dot(64, 47, 3.6),
        star: star(36, 44, 9, 4, GOLD) + star(64, 44, 9, 4, GOLD)
    };
    var MOUTH = {
        smile: p('M36 60q14 14 28 0', 'none'), open: p('M34 58q16 24 32 0z', DEEP), o: e(50, 67, 6, 8, DEEP), flat: p('M40 65h20', 'none'),
        sad: p('M38 70q12-11 24 0', 'none'), kiss: p('M48 60q9 3 0 6 9 3 0 6', 'none') + heartAt(72, 62, .12, DEEP),
        tongue: p('M36 58q14 12 28 0', 'none') + p('M45 64q5 13 11 0z', ROSE), smirk: p('M40 65q12 6 22-5', 'none'), teeth: p('M32 58h36q-4 18-18 18T32 58z', WHITE) + p('M32 66h36', 'none')
    };
    var BLUSH = '<ellipse cx="26" cy="58" rx="6" ry="3.6" fill="' + ROSE + '" opacity=".8"/><ellipse cx="74" cy="58" rx="6" ry="3.6" fill="' + ROSE + '" opacity=".8"/>';
    function fc(key, label, eye, mouth, extra) { add('faces', 'face-' + key, label, c(50, 50, 40, YEL) + BLUSH + EYE[eye] + MOUTH[mouth] + (extra || '')); }
    fc('smile', 'Smile', 'dot', 'smile'); fc('laugh', 'Laughing', 'happy', 'open'); fc('wink', 'Wink', 'wink', 'smirk'); fc('love', 'In love', 'heart', 'smile');
    fc('joy', 'Happy tears', 'happy', 'teeth', p('M20 46q-7 11 0 15 7-4 0-15zM80 46q-7 11 0 15 7-4 0-15z', SKY)); fc('shy', 'Shy', 'closed', 'smile');
    fc('angry', 'Cute angry', 'angry', 'flat'); fc('sleepy', 'Sleepy', 'closed', 'o', p('M74 18h12l-12 12h12', 'none')); fc('cool', 'Cool', 'shades', 'smirk');
    fc('kiss', 'Kiss', 'wink', 'kiss'); fc('wow', 'Wow', 'big', 'o'); fc('silly', 'Silly', 'wink', 'tongue'); fc('sad', 'Sad', 'big', 'sad', p('M30 54q-6 10 0 14 6-4 0-14z', SKY));
    fc('starry', 'Star-struck', 'star', 'open'); fc('pleading', 'Please', 'big', 'sad');

    /* ---------------- sky and outdoors ---------------- */
    add('nature', 'raindrop', 'Raindrop', p('M50 10C34 34 24 48 24 62a26 26 0 0 0 52 0c0-14-10-28-26-52z', SKY) + shine(38, 58, 5, 8, 10));
    add('nature', 'umbrella', 'Umbrella', p('M50 52v30q0 8-8 8t-8-8M50 12V6', 'none') + p('M10 52a40 40 0 0 1 80 0q-7-8-13 0-7-8-14 0-6-8-13 0-7-8-14 0-6-8-13 0-6-8-13 0z', ROSE));
    add('nature', 'snowflake', 'Snowflake', petals(50, 50, 6, 20, 4.5, SKY) + c(50, 50, 8, WHITE));
    add('nature', 'lightning', 'Lightning', p('M56 6 22 56h22l-8 38 42-54H54z', YEL));
    add('nature', 'planet', 'Planet', c(50, 50, 26, LILAC) + '<g transform="rotate(-20 50 50)">' + e(50, 50, 44, 10, 'none') + '</g>' + shine(40, 38, 6, 4) + sparkle(84, 18, 8));
    add('nature', 'rocket', 'Rocket', p('M44 76q6 18 6 18t6-18z', ORANGE) + p('M34 50 20 68h14zM66 50l14 18H66z', DEEP) + p('M50 6c16 14 20 34 16 56H34C30 40 34 20 50 6z', WHITE) + c(50, 34, 8, SKY) + p('M40 62h20l-4 12H44z', GREY));
    add('nature', 'comet', 'Comet', p('M52 44 12 84M60 52 32 88M46 38 10 62', 'none') + star(66, 34, 22, 10, YEL));
    add('nature', 'crescent', 'Crescent moon', p('M62 10a42 42 0 1 0 28 62A34 34 0 0 1 62 10z', YEL) + sparkle(80, 28, 10, WHITE));
    add('nature', 'mountain', 'Mountains', c(76, 22, 9, YEL) + p('M6 84 38 26l18 30 12-16 26 44z', SAGE) + p('M30 40l8-14 8 14-8 6z', WHITE));
    add('nature', 'wave', 'Wave', p('M6 66c10-30 34-36 44-14-10-6-18 0-16 10 14 4 30-2 38-14 10 8 18 12 18 22v8H6z', SKY));
    add('nature', 'palm', 'Palm tree', p('M46 92c0-20 2-36 6-52h6c-4 16-4 32-4 52z', BROWN) + p('M54 40C40 24 22 26 12 36c14-4 28 0 42 4zM54 40c14-16 32-14 40-2-14-6-28-2-40 2zM54 40c-6-18-22-26-34-22 14 4 26 12 34 22zM54 40c4-18 18-28 32-26-12 6-24 14-32 26z', LEAF));
    add('nature', 'cactus', 'Cactus', r(16, 36, 14, 26, 7, SAGE) + r(70, 28, 14, 26, 7, SAGE) + r(24, 52, 18, 10, 4, SAGE) + r(58, 44, 18, 10, 4, SAGE) + r(38, 20, 24, 64, 12, SAGE) + face(50, 46, .6) + p('M28 84h44l-4 12H32z', ORANGE));
    add('nature', 'tree', 'Tree', r(44, 60, 12, 30, 3, BROWN) + c(50, 38, 28, LEAF) + shine(40, 26, 6, 4));
    add('nature', 'fire', 'Fire', p('M50 6c6 18 26 26 26 50a26 26 0 0 1-52 0c0-12 6-18 10-26 2 8 6 12 10 12-4-14 0-26 6-36z', ORANGE) + p('M50 50c4 8 12 12 12 22a12 12 0 0 1-24 0c0-8 8-12 12-22z', YEL));
    add('nature', 'hot-air-balloon', 'Hot air balloon', p('M40 72v8M60 72v8', 'none') + p('M50 6c22 0 34 16 34 32 0 14-14 26-24 34H40C30 64 16 52 16 38 16 22 28 6 50 6z', ROSE) + p('M50 6c-8 10-10 44-4 66M50 6c8 10 10 44 4 66', 'none') + r(40, 80, 20, 14, 3, BROWN));
    add('nature', 'pin-heart', 'Map pin heart', p('M50 92C30 64 18 50 18 36a32 32 0 0 1 64 0c0 14-12 28-32 56z', DEEP) + heartAt(50, 38, .26, WHITE));

    /* ---------------- party and music ---------------- */
    add('party', 'disco-ball', 'Disco ball', p('M50 6v18', 'none') + c(50, 54, 30, GREY) + p('M22 46h56M22 62h56M38 27v54M62 27v54', 'none') + sparkle(84, 24, 9) + sparkle(14, 74, 7));
    add('party', 'bunting', 'Bunting', p('M4 18q46 22 92 0', 'none') + p('M12 24l14 5-9 22z', ROSE) + p('M34 32l14 2-7 24z', YEL) + p('M56 33l14-3-3 25z', SKY) + p('M76 27l13-6 1 25z', SAGE));
    add('party', 'firework', 'Firework', p('M50 50V12M50 50l27-27M50 50h38M50 50l27 27M50 50v38M50 50 23 77M50 50H12M50 50 23 23', 'none') + c(50, 50, 8, YEL) + dot(50, 9, 4.5, DEEP) + dot(79, 21, 4.5, GOLD) + dot(91, 50, 4.5, DEEP) + dot(79, 79, 4.5, GOLD) + dot(50, 91, 4.5, DEEP) + dot(21, 79, 4.5, GOLD) + dot(9, 50, 4.5, DEEP) + dot(21, 21, 4.5, GOLD));
    add('party', 'ticket', 'Ticket', p('M8 30h84v14a8 8 0 0 0 0 16v14H8V60a8 8 0 0 0 0-16z', YEL) + p('M66 34v36', 'none') + star(38, 52, 13, 6, ORANGE));
    add('party', 'mic', 'Microphone', p('M28 40a22 22 0 0 0 44 0M50 62v22M36 88h28', 'none') + r(38, 8, 24, 44, 12, GREY) + p('M38 24h24M38 34h24', 'none'));
    add('party', 'notes', 'Music notes', p('M40 70V20l40-10v50M40 32l40-10', 'none') + e(30, 72, 11, 8, DEEP) + e(70, 62, 11, 8, DEEP));
    add('party', 'vinyl', 'Vinyl record', c(50, 50, 40, DARK) + '<circle cx="50" cy="50" r="28" fill="none" stroke="#fff" stroke-width="1.4" opacity=".45"/><circle cx="50" cy="50" r="21" fill="none" stroke="#fff" stroke-width="1.2" opacity=".35"/>' + c(50, 50, 13, ROSE) + dot(50, 50, 3));
    add('party', 'cassette', 'Mixtape', r(10, 24, 80, 52, 6, PEACH) + r(22, 34, 56, 24, 4, WHITE) + c(36, 46, 6, INK) + c(64, 46, 6, INK) + p('M26 76l6-10h36l6 10', 'none'));
    add('party', 'gamepad', 'Game controller', p('M26 34h48c12 0 18 12 18 26 0 10-8 14-14 8L68 58H32L22 68c-6 6-14 2-14-8 0-14 6-26 18-26z', LILAC) + p('M28 44v10M23 49h10', 'none') + dot(68, 44, 3.6, DEEP) + dot(76, 52, 3.6, GOLD));
    add('party', 'dice', 'Dice', r(16, 16, 68, 68, 14, WHITE) + dot(34, 34, 5) + dot(66, 34, 5) + dot(50, 50, 5, DEEP) + dot(34, 66, 5) + dot(66, 66, 5));
    add('party', 'playing-card', 'Card', r(22, 10, 56, 80, 8, WHITE) + heartAt(50, 50, .32, DEEP) + dot(32, 22, 3, DEEP) + dot(68, 78, 3, DEEP));
    add('party', 'wand', 'Magic wand', p('M14 86 60 40', 'none') + star(70, 30, 19, 8, YEL) + sparkle(30, 28, 7) + sparkle(86, 62, 6));
    add('party', 'crystal-ball', 'Crystal ball', p('M26 72h48l6 16H20z', BROWN) + c(50, 44, 30, LILAC) + sparkle(42, 38, 9, WHITE) + shine(64, 30, 5, 3));
    add('party', 'puzzle', 'Puzzle piece', p('M14 30h22c-4-12 16-12 12 0h22v22c12-4 12 16 0 12v22H48c4-12-16-12-12 0H14z', SAGE));

    /* ---------------- things ---------------- */
    add('things', 'laptop', 'Laptop', r(18, 22, 64, 44, 4, GREY) + r(24, 28, 52, 32, 2, SKY) + p('M8 70h84l-6 10H14z', WHITE) + heartAt(50, 44, .2, DEEP));
    add('things', 'lightbulb', 'Idea', p('M50 8a28 28 0 0 0-16 50c4 4 6 8 6 12h20c0-4 2-8 6-12A28 28 0 0 0 50 8z', YEL) + r(40, 72, 20, 14, 3, GREY) + p('M44 52l6-10 6 10', 'none'));
    add('things', 'glasses', 'Glasses', c(30, 52, 16, SKY) + c(70, 52, 16, SKY) + p('M46 50q4-4 8 0M14 50 6 40M86 50l8-10', 'none'));
    add('things', 'sunglasses', 'Sunglasses', p('M10 40h34v10a17 17 0 0 1-34 0zM56 40h34v10a17 17 0 0 1-34 0z', DARK) + p('M44 44h12', 'none') + shine(22, 48, 4, 2.4) + shine(68, 48, 4, 2.4));
    add('things', 'grad-cap', 'Graduation cap', p('M24 49v18c14 12 38 12 52 0V49L50 61z', DARK) + p('M50 20 6 40l44 20 44-20z', DARK) + p('M88 42v22', 'none') + c(88, 68, 4.5, GOLD));
    add('things', 'diploma', 'Certificate', r(12, 30, 76, 34, 6, CREAM) + p('M26 42h30M26 52h20', 'none') + p('M66 54l-6 26 10-6 10 6-6-26', DEEP) + c(70, 50, 10, GOLD));
    add('things', 'pushpin', 'Push pin', p('M50 50v42', 'none') + c(50, 30, 20, DEEP) + shine(42, 22, 5, 3));
    add('things', 'paperclip', 'Paper clip', ln('M34 30v38a16 16 0 0 0 32 0V24a11 11 0 0 0-22 0v42a5 5 0 0 0 10 0V32', GREY, 3));
    add('things', 'scissors', 'Scissors', p('M36 66 70 10M64 66 30 10', 'none') + c(28, 76, 12, ROSE) + c(72, 76, 12, ROSE) + dot(50, 44, 3));
    add('things', 'palette', 'Paint palette', p('M50 10C24 10 8 28 8 50s18 38 40 38c8 0 10-6 6-12-4-8 2-14 10-14h10c10 0 18-8 18-20C92 24 74 10 50 10z', TAN) + dot(30, 40, 6, DEEP) + dot(48, 26, 6, GOLD) + dot(68, 32, 6, LEAF) + dot(26, 60, 6, SKY));
    add('things', 'magnifier', 'Magnifier', p('M62 62 88 88', 'none') + c(42, 42, 26, SKY) + shine(34, 32, 6, 4));
    add('things', 'calendar', 'Calendar', r(12, 18, 76, 70, 8, WHITE) + p('M12 40V26q0-8 8-8h60q8 0 8 8v14z', DEEP) + p('M30 10v16M70 10v16', 'none') + heartAt(50, 64, .3, ROSE));
    add('things', 'hourglass', 'Hourglass', p('M28 10c0 22 22 26 22 40S28 68 28 90h44c0-22-22-26-22-40s22-18 22-40z', CREAM) + p('M38 84c4-10 20-10 24 0z', GOLD) + p('M22 10h56M22 90h56', 'none'));
    add('things', 'paper-plane', 'Paper plane', p('M6 46 94 8 62 92 46 58z', WHITE) + p('M94 8 46 58', 'none'));
    add('things', 'postbox', 'Post box', r(44, 68, 12, 26, 2, BROWN) + r(26, 18, 48, 52, 12, DEEP) + r(34, 34, 32, 7, 3, INK) + heartAt(50, 56, .14, WHITE));
    add('things', 'letter-open', 'Open letter', p('M10 40 50 12l40 28v46H10z', CREAM) + r(22, 24, 56, 44, 3, WHITE) + heartAt(50, 40, .18, DEEP) + p('M10 88V44l40 26 40-26v44z', PINK));
    add('things', 'suitcase', 'Suitcase', p('M38 30V20q0-6 6-6h12q6 0 6 6v10', 'none') + r(12, 30, 76, 54, 8, TAN) + p('M12 54h76', 'none') + r(44, 47, 12, 13, 3, GOLD));
    add('things', 'passport', 'Passport', r(22, 10, 56, 80, 6, NAVY) + c(50, 42, 14, GOLD) + p('M36 42h28M50 28v28', 'none') + '<path d="M36 70h28" stroke="' + GOLD + '" stroke-width="4" stroke-linecap="round"/>');
    add('things', 'globe', 'Globe', c(50, 50, 38, SKY) + e(50, 50, 16, 38, 'none') + p('M12 50h76M19 30h62M19 70h62', 'none'));
    add('things', 'compass', 'Compass', c(50, 50, 38, CREAM) + p('M50 20 60 50H40z', DEEP) + p('M40 50h20L50 80z', WHITE) + dot(50, 50, 3));
    add('things', 'tent', 'Tent', p('M50 14V6', 'none') + p('M50 14 8 84h84z', ORANGE) + p('M50 44 36 84h28z', BROWN));
    add('things', 'car', 'Car', p('M10 62c0-8 4-12 10-12l8-18q2-6 10-6h24q8 0 10 6l8 18c6 0 10 4 10 12v12H10z', DEEP) + p('M32 34h36l6 16H26z', SKY) + c(28, 76, 9, DARK) + c(72, 76, 9, DARK));
    add('things', 'bicycle', 'Bicycle', c(24, 66, 16, WHITE) + c(76, 66, 16, WHITE) + p('M24 66 42 36h24l10 30M42 36l12 30H24M62 26h12M36 30h12', 'none'));
    add('things', 'auto', 'Auto rickshaw', p('M12 72V50h76q2 10 0 22z', YEL) + p('M14 50q2-24 24-24h20q22 0 30 24z', DARK) + r(22, 52, 24, 12, 3, SKY) + c(30, 76, 9, DARK) + c(72, 76, 9, DARK));
    add('things', 'cricket', 'Cricket bat', '<g transform="rotate(35 50 50)">' + r(46, 4, 8, 28, 3, DEEP) + r(41, 30, 18, 60, 6, TAN) + '</g>' + c(80, 76, 10, DEEP) + p('M73 72q7 4 14 0', 'none'));
    add('things', 'football', 'Football', c(50, 50, 38, WHITE) + p('M50 34l14 10-5 17H41l-5-17z', DARK) + p('M50 34V13M64 44l19-8M59 61l12 17M41 61 29 78M36 44l-19-8', 'none'));
    add('things', 'basketball', 'Basketball', c(50, 50, 38, ORANGE) + p('M12 50h76M50 12v76M22 24c14 12 14 40 0 52M78 24c-14 12-14 40 0 52', 'none'));
    add('things', 'shuttle', 'Shuttlecock', p('M38 66 22 14h56L62 66z', WHITE) + p('M38 14l6 52M50 14v52M62 14l-6 52', 'none') + p('M36 66h28v8a14 14 0 0 1-28 0z', DEEP));
    add('things', 'dumbbell', 'Dumbbell', r(32, 45, 36, 10, 2, GREY) + r(8, 36, 12, 28, 3, DARK) + r(80, 36, 12, 28, 3, DARK) + r(20, 30, 12, 40, 3, GREY) + r(68, 30, 12, 40, 3, GREY));
    add('things', 'tshirt', 'T-shirt', p('M30 12 8 28l10 16 12-6v50h40V38l12 6 10-16-22-16c-4 10-36 10-40 0z', SKY) + heartAt(50, 56, .18, DEEP));
    add('things', 'sneaker', 'Sneaker', p('M8 60c10 0 16-10 20-22l20 12c8 6 22 6 34 12 8 4 10 8 10 10H8z', WHITE) + p('M8 72h84v6q0 4-4 4H12q-4 0-4-4z', DEEP) + p('M36 44l8 8M44 40l8 8', 'none'));
    add('things', 'cap', 'Cap', p('M50 58h44q-6 14-44 12z', DARK) + p('M16 58a34 34 0 0 1 68 0z', DEEP) + c(50, 24, 4, GOLD));
    add('things', 'lipstick', 'Lipstick', p('M42 36V20l16-10v26z', DEEP) + r(40, 36, 20, 16, 2, GOLD) + r(36, 50, 28, 40, 4, DARK));
    add('things', 'perfume', 'Perfume', r(44, 10, 12, 14, 3, DARK) + r(40, 24, 20, 16, 3, GOLD) + r(26, 40, 48, 48, 10, PINK) + heartAt(50, 64, .18, DEEP));
    add('things', 'ring-box', 'Ring box', p('M18 52 26 24h48l8 28z', ROSE) + c(50, 44, 9, GOLD) + p('M44 34l6-8 6 8z', SKY) + r(18, 52, 64, 34, 4, DEEP));
    add('things', 'handbag', 'Handbag', p('M34 40V30a16 16 0 0 1 32 0v10', 'none') + p('M18 40h64l6 46H12z', ROSE) + r(44, 54, 12, 10, 3, GOLD));
    add('things', 'watch', 'Watch', r(38, 6, 24, 88, 6, BROWN) + c(50, 50, 24, WHITE) + p('M50 36v14l10 6', 'none'));
    add('things', 'flag', 'Flag', p('M20 92V10', 'none') + p('M20 14h56l-12 16 12 16H20z', DEEP));
    add('things', 'eye', 'Eye', p('M6 50q44-44 88 0-44 44-88 0z', WHITE) + c(50, 50, 14, SKY) + dot(50, 50, 6));

    /* ---------------- food ---------------- */
    add('food', 'burger', 'Burger', p('M14 72h72v6q0 10-10 10H24q-10 0-10-10z', TAN) + r(14, 58, 72, 14, 5, BROWN) + p('M10 50h80l-6 9H16z', LEAF) + p('M14 46a36 30 0 0 1 72 0z', TAN) + dot(36, 30, 2) + dot(52, 24, 2) + dot(66, 32, 2));
    add('food', 'fries', 'Fries', r(30, 14, 8, 40, 2, YEL) + r(41, 8, 8, 46, 2, YEL) + r(52, 12, 8, 42, 2, YEL) + r(62, 18, 8, 36, 2, YEL) + p('M26 44h48l-6 46H32z', DEEP) + heartAt(50, 66, .14, WHITE));
    add('food', 'samosa', 'Samosa', p('M50 10 90 82q-40 14-80 0z', TAN) + p('M30 76q20 6 40 0', 'none') + face(50, 56, .7));
    add('food', 'momo', 'Momo', p('M12 70a38 34 0 0 1 76 0q-38 14-76 0z', WHITE) + p('M30 42q6-14 12 0M44 38q6-16 12 0M58 42q6-14 12 0', 'none') + face(50, 62, .7));
    add('food', 'golgappa', 'Golgappa', c(50, 54, 32, TAN) + e(50, 32, 16, 7, BROWN) + dot(44, 32, 2.6, LEAF) + dot(55, 31, 2.6, LEAF) + face(50, 62, .75));
    add('food', 'jalebi', 'Jalebi', ln('M50 50c0-6 10-6 10 2s-14 12-22 2-4-26 12-28 30 12 28 28-22 30-40 22-22-34-10-50', ORANGE, 6));
    add('food', 'chocolate', 'Chocolate', r(22, 10, 56, 60, 6, BROWN) + p('M22 30h56M22 50h56M50 10v60', 'none') + p('M22 56l56 8v20q0 6-6 6H28q-6 0-6-6z', DEEP));
    add('food', 'lollipop', 'Lollipop', p('M50 58v36', 'none') + c(50, 36, 26, ROSE) + p('M50 36c0-8 12-8 12 2s-16 14-22 2 4-24 16-18', 'none'));
    add('food', 'candy', 'Candy', p('M30 50 8 34v32zM70 50l22-16v32z', PINK) + c(50, 50, 22, ROSE) + p('M40 38q10 12 0 24M52 36q10 14 0 28', 'none'));
    add('food', 'popcorn', 'Popcorn', c(34, 32, 10, YEL) + c(50, 26, 11, YEL) + c(66, 32, 10, YEL) + c(42, 38, 8, CREAM) + c(58, 38, 8, CREAM) + p('M24 42h52l-8 48H32z', WHITE) + p('M36 42l4 48M50 42v48M64 42l-4 48', 'none'));
    add('food', 'cookie', 'Cookie', c(50, 50, 36, TAN) + dot(38, 38, 5, BROWN) + dot(60, 36, 4, BROWN) + dot(64, 58, 5, BROWN) + dot(42, 62, 4, BROWN) + dot(50, 50, 3, BROWN));
    add('food', 'watermelon', 'Watermelon', p('M8 40a42 42 0 0 0 84 0z', LEAF) + p('M16 40a34 34 0 0 0 68 0z', DEEP) + dot(36, 52, 2.6) + dot(50, 60, 2.6) + dot(64, 52, 2.6));
    add('food', 'mango', 'Mango', p('M70 20c14 14 16 40-2 56S26 88 18 70 22 26 46 18c8-2 18-2 24 2z', YEL) + p('M66 20c2-8 10-12 18-10-2 8-10 12-18 10z', LEAF) + face(46, 54, .7));
    add('food', 'noodles', 'Noodles', p('M66 8 54 50M80 12 62 50', 'none') + p('M24 50c0-14 8-14 8 0M40 50c0-18 8-18 8 0', 'none') + p('M10 50h80a40 36 0 0 1-80 0z', DEEP));
    add('food', 'kulhad', 'Kulhad chai', p('M40 22q-6-8 0-14M54 22q-6-8 0-14', 'none') + p('M26 34h48l-8 54H34z', BROWN) + e(50, 34, 24, 7, TAN));
    add('food', 'cola', 'Cold drink', p('M56 20 66 4', 'none') + p('M30 26h40l-6 64H36z', DEEP) + r(26, 18, 48, 10, 3, WHITE) + p('M34 50h32', 'none'));
    add('food', 'cake-slice', 'Cake slice', p('M12 84V56l64-26 12 10v44z', CREAM) + p('M12 56l64-26 12 10-64 26z', PINK) + p('M24 72h64', 'none') + c(58, 36, 6, DEEP));
    add('food', 'pancakes', 'Pancakes', e(50, 72, 34, 10, TAN) + e(50, 60, 32, 10, TAN) + e(50, 48, 30, 10, TAN) + p('M26 46q24-14 48 0-6 10-12 4-8 12-14 2-10 8-22-6z', BROWN) + r(44, 32, 12, 8, 2, YEL));
    add('food', 'egg', 'Egg', p('M50 10c18 0 34 22 34 46S70 92 50 92 16 80 16 56 32 10 50 10z', WHITE) + c(50, 58, 17, YEL) + face(50, 56, .55));
    add('food', 'avocado', 'Avocado', p('M50 8c12 0 16 16 22 30s10 20 10 30c0 14-14 24-32 24S18 82 18 68c0-10 4-16 10-30S38 8 50 8z', SAGE) + c(50, 66, 14, BROWN) + face(50, 38, .5));

    /* ---------------- festive ---------------- */
    add('festive', 'firecracker', 'Cracker', '<g transform="rotate(20 50 50)">' + p('M50 30q-2-12 8-16', 'none') + r(36, 30, 28, 56, 5, DEEP) + p('M36 44h28M36 72h28', 'none') + '</g>' + sparkle(70, 12, 9));
    add('festive', 'dhol', 'Dhol', p('M20 26h60v48H20z', ORANGE) + p('M28 28 72 72M72 28 28 72', 'none') + e(20, 50, 10, 24, CREAM) + e(80, 50, 10, 24, CREAM));
    add('festive', 'jhumka', 'Jhumka', p('M50 23v9', 'none') + c(50, 16, 7, GOLD) + p('M26 56a24 24 0 0 1 48 0z', GOLD) + dot(32, 66, 4.5, DEEP) + dot(44, 70, 4.5, DEEP) + dot(56, 70, 4.5, DEEP) + dot(68, 66, 4.5, DEEP));
    add('festive', 'peacock-feather', 'Peacock feather', p('M50 96V56', 'none') + e(50, 38, 24, 32, LEAF) + e(50, 36, 14, 20, SKY) + e(50, 34, 7, 10, NAVY));
    add('festive', 'lotus', 'Lotus', p('M8 60c16-4 32 2 42 16-18 6-34 0-42-16zM92 60c-16-4-32 2-42 16 18 6 34 0 42-16z', PINK) + p('M22 36c14 2 26 14 28 36-18-2-28-16-28-36zM78 36c-14 2-26 14-28 36 18-2 28-16 28-36z', ROSE) + p('M50 20c10 12 14 32 0 52-14-20-10-40 0-52z', PINK));
    add('festive', 'toran', 'Toran', p('M4 16h92', 'none') + p('M8 16l8 26 8-26zM28 16l8 30 8-30zM48 16l8 26 8-26zM68 16l8 30 8-30z', LEAF) + c(16, 52, 5, ORANGE) + c(36, 56, 5, YEL) + c(56, 52, 5, ORANGE) + c(76, 56, 5, YEL));
    add('festive', 'pichkari', 'Pichkari', p('M34 58l-8 28h16l6-28z', DEEP) + r(72, 44, 18, 10, 2, GREY) + r(22, 38, 52, 22, 6, SKY) + r(8, 43, 16, 12, 3, GOLD) + dot(95, 40, 3, DEEP) + dot(97, 54, 3, GOLD));
    add('festive', 'gulal', 'Gulal', e(50, 70, 40, 14, GREY) + p('M18 66c6-20 16-20 22 0z', ROSE) + p('M39 64c6-26 16-26 22 0z', YEL) + p('M60 66c6-20 16-20 22 0z', SKY));
    add('festive', 'eid-moon', 'Moon & star', p('M56 10a40 40 0 1 0 30 68A32 32 0 0 1 56 10z', GOLD) + star(74, 38, 12, 5, GOLD));
    add('festive', 'santa-hat', 'Santa hat', p('M14 74C22 40 44 14 74 18c10 2 14 14 6 20-4-8-12-4-8 4 4 14 8 22 10 32z', DEEP) + r(8, 70, 84, 16, 8, WHITE) + c(84, 38, 9, WHITE));
    add('festive', 'bell', 'Bell', p('M50 12V4', 'none') + c(50, 80, 7, GOLD) + p('M50 12c16 0 24 14 24 32 0 12 6 18 10 24H16c4-6 10-12 10-24 0-18 8-32 24-32z', GOLD) + shine(38, 30, 4, 8, 20));
    add('festive', 'stocking', 'Stocking', p('M34 14h30v40l18 14q8 8 0 16t-20 4L34 70z', DEEP) + r(30, 8, 38, 14, 4, WHITE));
    add('festive', 'gingerbread', 'Gingerbread', p('M36 40h28l22 6v12l-20-2v8l10 26H62L50 70 38 90H24l10-26v-8l-20 2V46z', BROWN) + c(50, 24, 17, BROWN) + face(50, 24, .5) + dot(50, 50, 2.8, WHITE) + dot(50, 60, 2.8, WHITE));
    add('festive', 'candy-cane', 'Candy cane', '<path d="M40 90V36a16 16 0 0 1 32 0v6" fill="none" stroke="' + INK + '" stroke-width="17" stroke-linecap="round"/><path d="M40 90V36a16 16 0 0 1 32 0v6" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/><path d="M40 90V36a16 16 0 0 1 32 0v6" fill="none" stroke="' + DEEP + '" stroke-width="11" stroke-dasharray="9 11"/>');
    add('festive', 'holly', 'Holly', p('M50 56C36 42 20 46 12 58c12 2 14 12 26 12 6 0 10-6 12-14zM50 56c14-14 30-10 38 2-12 2-14 12-26 12-6 0-10-6-12-14z', LEAF) + c(43, 44, 7, DEEP) + c(57, 44, 7, DEEP) + c(50, 33, 7, DEEP));
    add('festive', 'snowman', 'Snowman', c(50, 68, 24, WHITE) + c(50, 34, 17, WHITE) + r(36, 46, 28, 7, 3, DEEP) + r(38, 6, 24, 14, 2, DARK) + p('M30 20h40', 'none') + dot(44, 31, 2.4) + dot(56, 31, 2.4) + p('M50 35l10 3-10 3z', ORANGE) + dot(50, 62, 2.6) + dot(50, 74, 2.6));

    /* ---------------- animals ---------------- */
    add('cute', 'fox', 'Fox', p('M14 16l22 12h28l22-12-6 34c0 22-14 36-30 36S20 72 20 50z', ORANGE) + p('M32 62c6-10 30-10 36 0-4 14-12 22-18 22s-14-8-18-22z', WHITE) + dot(40, 50, 3) + dot(60, 50, 3) + dot(50, 66, 3.6));
    add('cute', 'koala', 'Koala', c(22, 34, 16, GREY) + c(78, 34, 16, GREY) + dot(22, 34, 8, PINK) + dot(78, 34, 8, PINK) + c(50, 54, 32, GREY) + e(50, 60, 8, 11, INK) + dot(36, 50, 3) + dot(64, 50, 3));
    add('cute', 'penguin', 'Penguin', e(50, 54, 32, 38, DARK) + e(50, 62, 20, 26, WHITE) + c(40, 38, 5.5, WHITE) + dot(40, 38, 2.4) + c(60, 38, 5.5, WHITE) + dot(60, 38, 2.4) + p('M44 46h12l-6 8z', ORANGE));
    add('cute', 'owl', 'Owl', p('M22 26l12 12M78 26 66 38', 'none') + e(50, 54, 32, 36, BROWN) + c(38, 44, 12, WHITE) + c(62, 44, 12, WHITE) + dot(38, 44, 5) + dot(62, 44, 5) + p('M46 54h8l-4 8z', ORANGE));
    add('cute', 'bee', 'Bee', e(36, 30, 14, 10, WHITE) + e(60, 28, 14, 10, WHITE) + e(50, 58, 30, 22, YEL) + p('M38 38v40M52 36v44', 'none') + dot(68, 54, 2.8) + p('M68 62q5 3 8-2', 'none'));
    add('cute', 'ladybug', 'Ladybug', c(50, 56, 34, DEEP) + p('M50 24v66', 'none') + p('M24 34a28 28 0 0 1 52 0z', INK) + dot(34, 54, 5) + dot(66, 54, 5) + dot(36, 74, 4) + dot(64, 74, 4));
    add('cute', 'fish', 'Fish', p('M70 50 92 32v36z', ORANGE) + p('M12 50c14-22 44-22 58 0-14 22-44 22-58 0z', ORANGE) + dot(30, 46, 3) + p('M46 36c6 8 6 20 0 28', 'none'));
    add('cute', 'whale', 'Whale', p('M78 52c4-10 2-18-4-24 10 0 14 6 14 6s2-6 8-8c0 12-6 20-18 26z', SKY) + p('M8 56c0-18 16-28 36-28 24 0 36 14 36 30 0 14-12 24-34 24S8 74 8 56z', SKY) + dot(26, 52, 3) + p('M40 22q-4-10-10-8M44 22q4-10 10-8', 'none'));
    add('cute', 'turtle', 'Turtle', c(86, 50, 9, SAGE) + e(26, 76, 8, 6, SAGE) + e(70, 76, 8, 6, SAGE) + e(50, 52, 32, 24, LEAF) + p('M32 46l10-10h16l10 10-6 18H38z', 'none') + dot(89, 48, 2));
    add('cute', 'snail', 'Snail', p('M82 54l-4-14M90 54l4-12', 'none') + p('M8 84h66c14 0 20-12 16-30H78c2 10-2 14-10 14H14z', TAN) + c(42, 48, 26, PEACH) + p('M42 48c0-6 10-6 10 2s-14 12-20 2 4-22 14-20', 'none'));

    /* ---------------- more doodles ---------------- */
    add('doodle', 'arrow-right', 'Arrow', p('M10 50h72M62 30l20 20-20 20', 'none'));
    add('doodle', 'underline', 'Underline', ln('M8 56q22-14 42 0t42 0', ROSE, 4));
    add('doodle', 'swirl', 'Swirl', p('M50 50c0-8 12-8 12 2s-18 16-26 4 2-32 20-30 30 18 24 34', 'none'));
    add('doodle', 'rays', 'Burst lines', p('M50 10v16M50 74v16M10 50h16M74 50h16M22 22l11 11M67 67l11 11M78 22 67 33M33 67 22 78', 'none') + c(50, 50, 12, YEL));
    add('doodle', 'check', 'Tick', c(50, 50, 38, SAGE) + p('M30 52l14 14 28-30', 'none'));
    add('doodle', 'cross', 'Cross', c(50, 50, 38, PINK) + p('M34 34l32 32M66 34 34 66', 'none'));
    add('doodle', 'question', 'Question', c(50, 50, 38, YEL) + p('M38 38a12 12 0 1 1 18 10c-4 3-6 5-6 10', 'none') + dot(50, 72, 3.6));
    add('doodle', 'quote', 'Quote marks', p('M14 62c0-18 8-30 24-34v12c-6 2-10 6-10 12h10v22H14zM56 62c0-18 8-30 24-34v12c-6 2-10 6-10 12h10v22H56z', ROSE));
    add('doodle', 'heart-outline', 'Heart outline', p(HEART, 'none'));
    add('doodle', 'star-outline', 'Star outline', star(50, 52, 42, 19, 'none'));
    add('doodle', 'anchor', 'Anchor', c(50, 20, 9, 'none') + p('M50 29v56M32 44h36M16 60c2 16 16 26 34 26s32-10 34-26', 'none'));
    add('doodle', 'frame-corner', 'Corner', p('M12 88V28q0-16 16-16h60', 'none') + c(12, 88, 5, ROSE) + c(88, 12, 5, ROSE));
    add('doodle', 'tape-cross', 'Crossed tape', '<g transform="rotate(35 50 50)">' + r(10, 40, 80, 20, 2, YEL) + '</g><g transform="rotate(-35 50 50)">' + r(10, 40, 80, 20, 2, PINK) + '</g>');

    var WORD_SHAPES = {
        pill:   { label: 'Pill', w: 220, h: 80 },
        bubble: { label: 'Bubble', w: 220, h: 96 },
        badge:  { label: 'Badge', w: 140, h: 140 },
        tag:    { label: 'Tag', w: 230, h: 84 },
        banner: { label: 'Banner', w: 260, h: 84 },
        heart:  { label: 'Heart', w: 160, h: 148 }
    };
    var WORD_PRESETS = [
        ['I ♡ you', 'pill', '#C25B6A'], ['Miss you!', 'bubble', '#A9CCE3'], ['HBD!', 'badge', '#E8B04B'],
        ['Sorry :(', 'bubble', '#C8B6E2'], ['Yay!', 'badge', '#9DBF9A'], ['Forever', 'banner', '#E79AA4'],
        ['Cutie', 'heart', '#F8CFCF'], ['Best friend', 'tag', '#F6D77A'], ['Chai?', 'bubble', '#F5B98E'],
        ['Mine ♡', 'pill', '#2B2320'], ['Thank you', 'banner', '#9DBF9A'], ['Hug!', 'heart', '#E79AA4'],
        ['Shubh Diwali', 'banner', '#E8B04B'], ['Jaan', 'heart', '#C25B6A'], ['Proud of you', 'tag', '#A9CCE3'],
        ['Always', 'pill', '#C8B6E2']
    ];

    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }
    function lum(hex) {
        var n = parseInt(String(hex || '#ffffff').slice(1), 16);
        return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    }

    function wordSvg(text, shape, color) {
        var sh = WORD_SHAPES[shape] || WORD_SHAPES.pill;
        var fill = /^#[0-9a-f]{6}$/i.test(color || '') ? color : ROSE;
        var ink = lum(fill) < 0.5 ? '#FFF6EA' : INK;
        var w = sh.w, h = sh.h, body;
        var o = ' stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"';
        if (shape === 'bubble') body = '<path d="M14 6h' + (w - 28) + 'q8 0 8 8v' + (h - 38) + 'q0 8-8 8H62l-22 18 4-18H14q-8 0-8-8V14q0-8 8-8z" fill="' + fill + '"' + o + '/>';
        else if (shape === 'badge') body = star(70, 70, 64, 52, fill).replace(/stroke-width="3.2"/, 'stroke-width="4"').replace('<path', '<path transform="translate(0 0)"');
        else if (shape === 'tag') body = '<path d="M6 14q0-8 8-8h' + (w - 52) + 'l36 36-36 36H14q-8 0-8-8z" fill="' + fill + '"' + o + '/><circle cx="' + (w - 34) + '" cy="42" r="6" fill="#fff"' + o + '/>';
        else if (shape === 'banner') body = '<path d="M4 18h36v58H4l12-29zM' + (w - 4) + ' 18h-36v58h36l-12-29z" fill="' + fill + '" opacity=".75"' + o + '/><rect x="26" y="8" width="' + (w - 52) + '" height="60" rx="4" fill="' + fill + '"' + o + '/>';
        else if (shape === 'heart') body = '<g transform="scale(1.6 1.5) translate(0 -4)"><path d="' + HEART + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/></g>';
        else body = '<rect x="5" y="5" width="' + (w - 10) + '" height="' + (h - 10) + '" rx="' + (h / 2 - 5) + '" fill="' + fill + '"' + o + '/>';
        var len = String(text).length || 1;
        var size = Math.min(shape === 'badge' || shape === 'heart' ? 34 : 40, Math.floor((shape === 'badge' || shape === 'heart' ? w * 0.95 : w * 1.25) / len));
        var cy = shape === 'bubble' ? (h - 18) / 2 + 2 : shape === 'heart' ? h * 0.42 : shape === 'banner' ? 38 : h / 2;
        var cx = shape === 'tag' ? (w - 30) / 2 : w / 2;
        return '<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg"><g>' + body + '</g>'
            + '<text x="' + cx + '" y="' + cy + '" dy=".35em" text-anchor="middle" font-family="\'Caveat\',\'DM Sans\',sans-serif" font-weight="700" font-size="' + size + '" fill="' + ink + '">' + esc(text) + '</text></svg>';
    }

    var EMOJI = ('❤️ 💖 💕 💞 💌 💘 😘 🥰 😍 🤗 🥺 😂 😊 😇 🫶 🙈 ✨ 🌟 🌙 ☀️ 🌈 ☁️ 🌸 🌹 🌷 🌻 🌼 💐 🍀 🦋 🐻 🧸 🐱 🐶 🐰 🐼 🐥 🦄 '
        + '🎂 🧁 🎈 🎉 🎊 🎁 🕯️ 👑 🏆 🍫 🍰 🍩 🍕 🍦 🍓 ☕ 🧋 🪔 🎆 🎇 🪁 🌺 💍 💎 📷 🎵 🎧 ✈️ 🏡 🔑 💯 🔥 👀 🤞 🙏 💪').split(' ');

    var CATS = [
        ['love', 'Love'], ['nature', 'Sky & flowers'], ['party', 'Party'], ['cute', 'Cute'],
        ['faces', 'Faces'], ['food', 'Food'], ['festive', 'Festive'], ['things', 'Things'], ['doodle', 'Doodles']
    ];

    function svg(key) {
        var s = S[key];
        if (!s) return '';
        return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' + s.svg + '</svg>';
    }

    root.MYOStickers = {
        all: S,
        cats: CATS,
        byCat: CAT,
        svg: svg,
        has: function (k) { return !!S[k]; },
        word: wordSvg,
        wordShapes: WORD_SHAPES,
        wordPresets: WORD_PRESETS,
        emoji: EMOJI,
        count: function () { return Object.keys(S).length; }
    };
})(window);
