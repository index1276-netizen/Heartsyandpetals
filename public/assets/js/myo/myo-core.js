/*
 * Make Your Own: the page renderer. One file draws a page the same way in the
 * builder's canvas (mode "edit") and in the delivered gift (mode "play"), so
 * what the buyer arranges is exactly what the recipient opens.
 *
 * Text is always set with textContent; nothing the buyer types becomes HTML.
 * Needs myo-stickers.js first.
 */
(function (root) {
    'use strict';

    var ST = root.MYOStickers;

    /* ------------------------------------------------------------------ */
    /* themes, fonts                                                       */
    /* ------------------------------------------------------------------ */

    var THEMES = {
        cream:    { label: 'Cream & rose', bg: '#FBF5EC', ink: '#2B2320', soft: '#7A6A63', accent: '#C9858D', accent2: '#E8B04B', card: '#FFFDF9', line: '#EADFD3' },
        blush:    { label: 'Blush', bg: '#F9E6E4', ink: '#3A2426', soft: '#8A6266', accent: '#B5636C', accent2: '#E79AA4', card: '#FFF7F6', line: '#F0CFCF' },
        sage:     { label: 'Sage', bg: '#EDF1E7', ink: '#25302A', soft: '#5F6E63', accent: '#6E9A6B', accent2: '#E8B04B', card: '#FBFCF8', line: '#D6E0D0' },
        lavender: { label: 'Lavender', bg: '#F0EBF7', ink: '#2E2738', soft: '#6C6180', accent: '#8C76B0', accent2: '#E79AA4', card: '#FDFBFF', line: '#DDD3EC' },
        sunshine: { label: 'Sunshine', bg: '#FFF4D6', ink: '#3A2E14', soft: '#7D6A3C', accent: '#D9912B', accent2: '#E07A6A', card: '#FFFCF2', line: '#F2DFAE' },
        ocean:    { label: 'Ocean', bg: '#E7F0F4', ink: '#1F2F3A', soft: '#56707F', accent: '#4E86A2', accent2: '#E79AA4', card: '#FAFDFE', line: '#CFE0E8' },
        kraft:    { label: 'Kraft paper', bg: '#EAD9C0', ink: '#3B2B1E', soft: '#73593F', accent: '#A0603A', accent2: '#C25B6A', card: '#F7EEDF', line: '#D6BF9C' },
        peach:    { label: 'Peach', bg: '#FDE9DD', ink: '#3D2A22', soft: '#86655A', accent: '#E07A55', accent2: '#C9858D', card: '#FFF8F3', line: '#F4D2BF' },
        midnight: { label: 'Midnight', bg: '#1D1A2C', ink: '#F7EFE6', soft: '#B9AFC8', accent: '#E7A9B6', accent2: '#F2CB6B', card: '#2A2640', line: '#3C3756', dark: true },
        festive:  { label: 'Festive maroon', bg: '#5A1424', ink: '#FCEBD0', soft: '#E8C6A8', accent: '#E8B04B', accent2: '#F39A6B', card: '#6E1E30', line: '#86354A', dark: true },
        rosegold: { label: 'Rose gold', bg: '#F7E9E3', ink: '#3A2A27', soft: '#8A6A63', accent: '#B76E79', accent2: '#D4A373', card: '#FFF8F5', line: '#EBD3CB' },
        mint: { label: 'Mint', bg: '#E3F4EC', ink: '#1F332B', soft: '#557366', accent: '#3FA37F', accent2: '#F2A65A', card: '#F8FDFA', line: '#C6E6D8' },
        sky: { label: 'Sky', bg: '#E4F1FB', ink: '#1E2D3D', soft: '#5A7186', accent: '#3B8FD0', accent2: '#F2B84B', card: '#F8FCFF', line: '#C8DFF2' },
        lemon: { label: 'Lemonade', bg: '#FFF9C9', ink: '#3A3413', soft: '#7B7238', accent: '#E2A400', accent2: '#EE6C8A', card: '#FFFEEE', line: '#F0E69A' },
        coral: { label: 'Coral', bg: '#FFE3DC', ink: '#40221C', soft: '#8C5A50', accent: '#F0624D', accent2: '#F5B841', card: '#FFF6F3', line: '#F8C7BC' },
        bubblegum: { label: 'Bubblegum', bg: '#FFE0F0', ink: '#40172C', soft: '#8F5672', accent: '#EC4F9B', accent2: '#7BC6F5', card: '#FFF5FA', line: '#F9BFDC' },
        lilacmist: { label: 'Lilac mist', bg: '#EFE6FA', ink: '#2D2140', soft: '#6F5F8A', accent: '#9A6BD6', accent2: '#F29BC1', card: '#FCF9FF', line: '#DACBEF' },
        cottoncandy: { label: 'Cotton candy', bg: '#FDE7F3', ink: '#2F2A45', soft: '#6E6A8C', accent: '#7FB6F0', accent2: '#F58DBB', card: '#FFFAFD', line: '#F2CFE2' },
        matcha: { label: 'Matcha', bg: '#EAF0D8', ink: '#2A3118', soft: '#65704A', accent: '#7A9A3A', accent2: '#D98C5F', card: '#FAFCF1', line: '#D3DDB6' },
        linen: { label: 'Linen', bg: '#F3EEE6', ink: '#2C2824', soft: '#76695C', accent: '#8C7B6B', accent2: '#B5654A', card: '#FDFBF7', line: '#E0D6C8' },
        latte: { label: 'Latte', bg: '#EFE2D2', ink: '#3A2A1E', soft: '#7D6552', accent: '#8B5E3C', accent2: '#D9A066', card: '#FBF4EA', line: '#DCC8B0' },
        rosewater: { label: 'Rosewater', bg: '#FCEEEF', ink: '#3B2529', soft: '#8A656B', accent: '#D4647C', accent2: '#E9B872', card: '#FFF9F9', line: '#F3D5D9' },
        porcelain: { label: 'Porcelain blue', bg: '#F4F6F8', ink: '#1E2A3A', soft: '#5E6C7E', accent: '#2F5D9E', accent2: '#C9A24A', card: '#FFFFFF', line: '#DCE2EA' },
        apricot: { label: 'Apricot', bg: '#FFEBD2', ink: '#3D2A12', soft: '#84683F', accent: '#F08C2E', accent2: '#D9596B', card: '#FFF8EC', line: '#F4D4A8' },
        seafoam: { label: 'Seafoam', bg: '#DFF5F2', ink: '#16302E', soft: '#4F7370', accent: '#1FA39A', accent2: '#F28B7D', card: '#F6FDFC', line: '#BDE5E0' },
        butter: { label: 'Butter', bg: '#FFF6DD', ink: '#332C19', soft: '#7A6E4A', accent: '#C99A2E', accent2: '#7FA36B', card: '#FFFCF1', line: '#EFE2B8' },
        terracotta: { label: 'Terracotta', bg: '#F5E1D3', ink: '#3C2217', soft: '#845845', accent: '#C4572F', accent2: '#D9A441', card: '#FCF3EC', line: '#E7C6B0' },
        dustyblue: { label: 'Dusty blue', bg: '#E6ECF2', ink: '#222C38', soft: '#5F6E80', accent: '#5C7FA6', accent2: '#D98F8F', card: '#F9FBFD', line: '#CED8E3' },
        mauve: { label: 'Mauve', bg: '#F1E4EC', ink: '#36232F', soft: '#7D6172', accent: '#A65E8A', accent2: '#D9A35B', card: '#FCF6FA', line: '#E1CBD8' },
        pistachio: { label: 'Pistachio', bg: '#EAF5DC', ink: '#25331B', soft: '#5F7350', accent: '#6FAE4E', accent2: '#F29C6B', card: '#F9FDF3', line: '#D1E6BD' },
        vanilla: { label: 'Vanilla', bg: '#FFFAEB', ink: '#2F2A20', soft: '#7A705C', accent: '#B8935A', accent2: '#C9707C', card: '#FFFFFA', line: '#EEE4C8' },
        newsprint: { label: 'Newsprint', bg: '#F2F0EA', ink: '#1B1B1B', soft: '#5E5C57', accent: '#B3261E', accent2: '#3A3A3A', card: '#FBFAF6', line: '#D6D3CA' },
        polaroid: { label: 'Polaroid', bg: '#F7F7F4', ink: '#222222', soft: '#6B6B68', accent: '#E0533D', accent2: '#2E86AB', card: '#FFFFFF', line: '#DEDEDA' },
        pastelparty: { label: 'Pastel party', bg: '#FFF3F8', ink: '#33264A', soft: '#74688C', accent: '#FF7BAC', accent2: '#5CC8C2', card: '#FFFFFF', line: '#F0DCEB' },
        haldi: { label: 'Haldi', bg: '#FFF0B8', ink: '#3D2B0A', soft: '#806422', accent: '#E08E00', accent2: '#C2334D', card: '#FFF9DD', line: '#F0D97A' },
        mehendi: { label: 'Mehendi', bg: '#EDF0D5', ink: '#2B3013', soft: '#67703F', accent: '#6B7F1F', accent2: '#B5482E', card: '#FAFBEE', line: '#D5DBA9' },
        gulabi: { label: 'Gulabi', bg: '#FFE1EA', ink: '#45142A', soft: '#91506A', accent: '#E0336F', accent2: '#F0A030', card: '#FFF4F7', line: '#F8BCD0' },
        jaipur: { label: 'Jaipur pink', bg: '#F9DDD3', ink: '#40211C', soft: '#8A574E', accent: '#D9614F', accent2: '#2E8C8C', card: '#FFF4EF', line: '#EDC2B4' },
        kasavu: { label: 'Kasavu gold', bg: '#FBF7EA', ink: '#2E2A1C', soft: '#776E52', accent: '#C39A2B', accent2: '#2F7A4D', card: '#FFFEF7', line: '#E8DFC0' },
        noir: { label: 'Noir & gold', bg: '#121212', ink: '#F5EFE0', soft: '#B5AD9B', accent: '#D4AF37', accent2: '#E8C877', card: '#1E1E1E', line: '#343434', dark: true },
        navygold: { label: 'Navy & gold', bg: '#101B33', ink: '#F4ECD8', soft: '#AEB6C8', accent: '#E0B84C', accent2: '#F08A7A', card: '#1A2848', line: '#2D3D63', dark: true },
        emerald: { label: 'Emerald night', bg: '#0E2A22', ink: '#EFF7EE', soft: '#A4C2B5', accent: '#E3C567', accent2: '#F2907A', card: '#173A30', line: '#285446', dark: true },
        wine: { label: 'Wine', bg: '#3A0E1C', ink: '#FBEADF', soft: '#D9B3B0', accent: '#F0B35A', accent2: '#F27E93', card: '#4D1627', line: '#6B2A3D', dark: true },
        plum: { label: 'Plum', bg: '#2A1533', ink: '#F7EBFA', soft: '#C1A9CB', accent: '#E58BD0', accent2: '#F5C15C', card: '#3A2046', line: '#553566', dark: true },
        galaxy: { label: 'Galaxy', bg: '#151233', ink: '#EEF0FF', soft: '#A9A8D6', accent: '#8F8BFF', accent2: '#FF8AC6', card: '#201C47', line: '#37336B', dark: true },
        deepsea: { label: 'Deep sea', bg: '#0B2233', ink: '#E8F6FA', soft: '#9DBCCB', accent: '#45C4D6', accent2: '#FFB36B', card: '#12303F', line: '#24495C', dark: true },
        forest: { label: 'Forest', bg: '#1A2A1C', ink: '#F1F5E6', soft: '#AFC0A6', accent: '#9CCB6B', accent2: '#F2B45C', card: '#243826', line: '#3A523C', dark: true },
        espresso: { label: 'Espresso', bg: '#2A1D17', ink: '#F8EDE0', soft: '#C9B29F', accent: '#E0A15E', accent2: '#F28B82', card: '#3A2A22', line: '#554036', dark: true },
        charcoal: { label: 'Charcoal', bg: '#24262B', ink: '#F3F3F1', soft: '#ABAEB5', accent: '#FF7A66', accent2: '#FFD166', card: '#30333A', line: '#464A53', dark: true },
        neonnight: { label: 'Neon night', bg: '#0F0F1A', ink: '#F4F4FF', soft: '#A7A7C8', accent: '#FF3D9A', accent2: '#2EE6D6', card: '#1A1A2B', line: '#2F2F4A', dark: true },
        dusk: { label: 'Sunset dusk', bg: '#2B1B3D', ink: '#FFEFE3', soft: '#D1B5C4', accent: '#FF8E5E', accent2: '#FFC857', card: '#3A2650', line: '#573C73', dark: true },
        royalblue: { label: 'Royal blue', bg: '#142A6B', ink: '#F3F0E2', soft: '#B5BEDD', accent: '#F2C14E', accent2: '#FF8FA3', card: '#1D3785', line: '#3350A6', dark: true },
        rosenoir: { label: 'Rose noir', bg: '#1F1418', ink: '#FBE9EC', soft: '#C9A9B0', accent: '#F0718C', accent2: '#E8C07A', card: '#2C1D22', line: '#473038', dark: true },
        peacock: { label: 'Peacock', bg: '#0E3640', ink: '#EAF7F4', soft: '#A3C6C6', accent: '#2EC4B6', accent2: '#F2C14E', card: '#154652', line: '#29616E', dark: true },
        diwali: { label: 'Diwali night', bg: '#2A0F33', ink: '#FFF1D6', soft: '#D9B8C4', accent: '#FFB347', accent2: '#FF5E8A', card: '#3A1845', line: '#582B66', dark: true },
        velvet: { label: 'Velvet red', bg: '#5C0A14', ink: '#FFF0E0', soft: '#E6BFB3', accent: '#F2C76E', accent2: '#FFB3A0', card: '#72131E', line: '#8F2A35', dark: true },
        aurora: { label: 'Aurora', bg: '#0F2433', ink: '#ECFBF5', soft: '#A3C7C2', accent: '#5DE6B1', accent2: '#B48CFF', card: '#173245', line: '#2B4D63', dark: true },
        cocoa: { label: 'Cocoa & cream', bg: '#3B2A22', ink: '#FFF4E6', soft: '#D4BFA9', accent: '#F2C9A0', accent2: '#E88D8D', card: '#4A372D', line: '#65503F', dark: true },
        graphite: { label: 'Graphite mint', bg: '#1E2226', ink: '#EFF5F2', soft: '#A6B2AE', accent: '#6FE0B5', accent2: '#F2A9C4', card: '#2A2F35', line: '#40474E', dark: true },
        midnightblue: { label: 'Midnight blue', bg: '#0D1B2A', ink: '#E8EEF5', soft: '#9FB1C4', accent: '#7FB4E6', accent2: '#F2C078', card: '#162739', line: '#2A3F57', dark: true }
    };

    var FONT_STACK = {
        serif:   "'Cormorant Garamond', Georgia, serif",
        sans:    "'DM Sans', system-ui, sans-serif",
        hand:    "'Caveat', 'Comic Sans MS', cursive",
        script:  "'Dancing Script', 'Caveat', cursive",
        display: "'Playfair Display', Georgia, serif",
        round:   "'Fredoka', 'DM Sans', sans-serif",
        mono: "'Space Mono', ui-monospace, monospace",
        slab: "'Zilla Slab', Georgia, serif",
        brush: "'Pacifico', cursive",
        marker: "'Permanent Marker', cursive",
        elegant: "'Great Vibes', cursive",
        retro: "'Righteous', sans-serif",
        typewriter: "'Special Elite', monospace",
        bold: "'Bebas Neue', Impact, sans-serif",
        cute: "'Baloo 2', sans-serif",
        soft: "'Quicksand', sans-serif",
        poster: "'Abril Fatface', Georgia, serif",
        chalk: "'Gochi Hand', cursive",
        neat: "'Poppins', sans-serif",
        calli: "'Sacramento', cursive",
        comic: "'Bangers', sans-serif"
    };
    var FONT_FAMILY = {
        serif: 'Cormorant+Garamond:ital,wght@0,500;0,600;1,500',
        sans: 'DM+Sans:wght@400;500;700',
        hand: 'Caveat:wght@500;700',
        script: 'Dancing+Script:wght@600;700',
        display: 'Playfair+Display:ital,wght@0,600;1,600',
        round: 'Fredoka:wght@400;500;600',
        mono: 'Space+Mono:wght@400;700',
        slab: 'Zilla+Slab:wght@500;700',
        brush: 'Pacifico',
        marker: 'Permanent+Marker',
        elegant: 'Great+Vibes',
        retro: 'Righteous',
        typewriter: 'Special+Elite',
        bold: 'Bebas+Neue',
        cute: 'Baloo+2:wght@500;700',
        soft: 'Quicksand:wght@500;700',
        poster: 'Abril+Fatface',
        chalk: 'Gochi+Hand',
        neat: 'Poppins:wght@400;600',
        calli: 'Sacramento',
        comic: 'Bangers'
    };
    var PAIRS = {
        classic: { label: 'Classic', head: 'serif', body: 'sans' },
        modern:  { label: 'Modern', head: 'display', body: 'sans' },
        hand:    { label: 'Handwritten', head: 'hand', body: 'sans' },
        playful: { label: 'Playful', head: 'round', body: 'round' },
        royal:   { label: 'Royal', head: 'display', body: 'serif' },
        scrapbook: { label: 'Scrapbook', head: 'marker', body: 'soft' },
        vintage: { label: 'Vintage', head: 'typewriter', body: 'serif' },
        poster: { label: 'Poster', head: 'bold', body: 'neat' },
        romantic: { label: 'Romantic', head: 'elegant', body: 'serif' },
        retro: { label: 'Retro', head: 'retro', body: 'soft' },
        kawaii: { label: 'Kawaii', head: 'cute', body: 'cute' },
        magazine: { label: 'Magazine', head: 'poster', body: 'neat' },
        journal: { label: 'Journal', head: 'chalk', body: 'sans' },
        minimal: { label: 'Minimal', head: 'neat', body: 'neat' },
        code: { label: 'Typed', head: 'mono', body: 'mono' },
        wedding: { label: 'Wedding', head: 'calli', body: 'serif' },
        comic: { label: 'Comic', head: 'comic', body: 'soft' },
        beachy: { label: 'Beachy', head: 'brush', body: 'soft' },
        editorial: { label: 'Editorial', head: 'slab', body: 'sans' },
        dreamy: { label: 'Dreamy', head: 'script', body: 'soft' }
    };
    var SIZE = { s: 0.85, m: 1, l: 1.25, xl: 1.6 };
    var GAMES = { reveal: 1, scratch: 1, quiz: 1, yesno: 1, puzzle: 1, memory: 1, openwhen: 1, jar: 1, candles: 1, hold: 1, lovecalc: 1 };

    // The buyer's own colours sit on top of the chosen theme. Any of them
    // can be blank (keep the theme's); soft text and lines follow the ink.
    var COLOR_KEYS = ['bg', 'card', 'ink', 'accent', 'accent2'];
    function lum(hex) {
        var n = parseInt(String(hex).slice(1), 16);
        return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    }
    function rgba(hex, a) {
        var n = parseInt(String(hex).slice(1), 16);
        return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    function palette(payload) {
        var base = THEMES[(payload || {}).theme] || THEMES.cream;
        var own = (payload || {}).colors || {};
        var t = {};
        Object.keys(base).forEach(function (k) { t[k] = base[k]; });
        var any = false;
        COLOR_KEYS.forEach(function (k) {
            if (/^#[0-9a-f]{6}$/i.test(own[k] || '')) { t[k] = own[k]; any = true; }
        });
        if (!any) return t;
        if (own.bg) t.dark = lum(t.bg) < 0.45;
        if (own.ink) { t.soft = rgba(t.ink, 0.72); t.line = rgba(t.ink, 0.16); }
        else if (own.bg && t.dark !== !!base.dark) {
            // a dark page on a light theme (or the other way) needs readable text
            t.ink = t.dark ? '#FFF7EE' : '#2B2320';
            t.soft = t.dark ? 'rgba(255,247,238,.8)' : '#6B5D57';
            t.line = t.dark ? 'rgba(255,255,255,.24)' : '#E6DCD2';
            if (!own.card) t.card = t.dark ? 'rgba(255,255,255,.12)' : '#FFFDF9';
        }
        return t;
    }

    function themeVars(key) {
        var t = typeof key === 'object' && key ? palette(key) : (THEMES[key] || THEMES.cream);
        return {
            '--m-bg': t.bg, '--m-ink': t.ink, '--m-soft': t.soft, '--m-accent': t.accent,
            '--m-accent2': t.accent2, '--m-card': t.card, '--m-line': t.line
        };
    }

    function fontsFor(payload) {
        var used = {};
        var pair = PAIRS[payload && payload.font] || PAIRS.classic;
        used[pair.head] = 1; used[pair.body] = 1;
        (payload && payload.pages || []).forEach(function (pg) {
            (pg.blocks || []).forEach(function (b) {
                if (b.font) used[b.font] = 1;
                if (b.t === 'letter' && !b.font) used.hand = 1;
                if (b.t === 'name' && !b.font) used.script = 1;
                if (b.t === 'photo' && b.frame === 'polaroid') used.hand = 1;
                var d = DEFS[b.t];
                if (d && d.fonts) d.fonts.forEach(function (f) { used[f] = 1; });
            });
            (pg.free || []).forEach(function (f) {
                if (f.t === 'text') used[f.font || 'hand'] = 1;
                if (f.t === 'word') used.hand = 1;
            });
        });
        return Object.keys(used).filter(function (k) { return FONT_FAMILY[k]; });
    }

    function loadFonts(list, doc) {
        doc = doc || document;
        if (!list || !list.length) return;
        var id = 'myo-fonts-' + list.slice().sort().join('-');
        if (doc.getElementById(id)) return;
        var link = doc.createElement('link');
        link.id = id;
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?' + list.map(function (k) { return 'family=' + FONT_FAMILY[k]; }).join('&') + '&display=swap';
        doc.head.appendChild(link);
    }

    /* ------------------------------------------------------------------ */
    /* small helpers                                                       */
    /* ------------------------------------------------------------------ */

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null && text !== '') n.textContent = text;
        return n;
    }
    function svgEl(markup, cls) {
        var w = document.createElement('span');
        w.className = cls || '';
        w.innerHTML = markup; // our own drawings only, never buyer text
        return w;
    }
    function on(node, ev, fn, opt) { node.addEventListener(ev, fn, opt || false); }
    function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }

    function tokens(ctx) {
        var to = (ctx.names && ctx.names.to) || '';
        var from = (ctx.names && ctx.names.from) || '';
        return function (s) {
            s = String(s == null ? '' : s);
            return s.replace(/\{\{\s*SENDER_NAME\s*\}\}/gi, from || (ctx.mode === 'edit' ? 'You' : ''))
                .replace(/\{\{\s*NAME\s*\}\}|\[NAME\]/gi, to || (ctx.mode === 'edit' ? 'Their name' : ''));
        };
    }

    function photoBox(ctx, slot, cls) {
        var url = slot >= 0 ? ctx.photo(slot) : '';
        var box = el('div', 'myo-ph ' + (cls || ''));
        if (url) {
            var img = el('img');
            img.alt = '';
            img.decoding = 'async';
            img.loading = ctx.eager ? 'eager' : 'lazy';
            img.draggable = false;
            img.src = url;
            box.appendChild(img);
            box.classList.add('has-img');
        } else {
            box.classList.add('is-empty');
            if (ctx.mode === 'edit') box.appendChild(el('i', 'myo-ph-ic bi bi-camera'));
            else box.appendChild(el('span', 'myo-ph-ic', '♡'));
            if (ctx.mode === 'edit') box.appendChild(el('span', 'myo-ph-tx', 'Add photo'));
            box.dataset.slotPick = '1';
        }
        return box;
    }

    function hiddenNote(ctx, text) {
        if (ctx.mode !== 'edit' || !text) return null;
        var n = el('div', 'myo-hidden-note');
        n.appendChild(el('i', 'bi bi-lock-fill'));
        n.appendChild(document.createTextNode(' Hidden until they play: ' + text));
        return n;
    }

    /* Hearts / confetti bursting out of an element. */
    function burst(target, kind) {
        if (!target || !target.getBoundingClientRect) return;
        var host = target.closest('.myo-page') || document.body;
        var hb = host.getBoundingClientRect();
        var tb = target.getBoundingClientRect();
        var cx = tb.left - hb.left + tb.width / 2 + (host.scrollLeft || 0);
        var cy = tb.top - hb.top + tb.height / 2 + (host.scrollTop || 0);
        var glyphs = kind === 'confetti' ? ['▮', '●', '▲', '✦', '■'] : ['♥', '♥', '✦', '♥', '❀'];
        var cols = ['var(--m-accent)', 'var(--m-accent2)', '#E79AA4', '#A9CCE3', '#9DBF9A', '#F6D77A'];
        for (var i = 0; i < 22; i++) {
            var s = el('span', 'myo-burst', glyphs[i % glyphs.length]);
            var a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120;
            s.style.left = cx + 'px';
            s.style.top = cy + 'px';
            s.style.color = cols[i % cols.length];
            s.style.setProperty('--dx', Math.cos(a) * d + 'px');
            s.style.setProperty('--dy', Math.sin(a) * d - 40 + 'px');
            s.style.setProperty('--rot', (Math.random() * 360 - 180) + 'deg');
            s.style.fontSize = (12 + Math.random() * 14) + 'px';
            host.appendChild(s);
            setTimeout(function (n) { return function () { n.remove(); }; }(s), 1400);
        }
    }

    function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

    /* ------------------------------------------------------------------ */
    /* block definitions: label, category, default content                 */
    /* ------------------------------------------------------------------ */

    var DEFS = {
        name:       { cat: 'words', label: 'Their name', icon: 'Aa', desc: 'Their name, big and pretty', make: function () { return { text: '{{NAME}}', sub: 'I made something just for you', deco: 'hearts', size: 'l' }; } },
        heading:    { cat: 'words', label: 'Heading', icon: 'H', desc: 'A title for this page', make: function () { return { text: 'A little something for you', size: 'm' }; } },
        text:       { cat: 'words', label: 'Text', icon: '¶', desc: 'A few lines in your words', make: function () { return { text: 'Some people make the whole world feel softer. You are one of them.' }; } },
        letter:     { cat: 'words', label: 'Letter', icon: '✉', desc: 'A handwritten letter on paper', make: function () { return { text: 'Dear {{NAME}},\n\nI don\'t say it enough, so here it is: you make every ordinary day feel like a little festival.\n\nThank you for the late-night talks, the chai, and for always saving me the last bite.', sign: 'Yours, {{SENDER_NAME}}', paper: 'lined', align: 'left' }; } },
        typewriter: { cat: 'words', label: 'Typewriter', icon: '⌨', desc: 'Words that type themselves', make: function () { return { text: 'Hey you. Yes, you. I made this whole thing just to make you smile.' }; } },
        chat:       { cat: 'words', label: 'Chat', icon: '💬', desc: 'A cute chat, bubble by bubble', make: function () { return { title: '{{NAME}} ♡', msgs: [{ me: false, text: 'u up? 👀' }, { me: true, text: 'always, for you' }, { me: false, text: 'ok but did u eat?? 🥺' }, { me: true, text: 'you\'re the cutest, I swear' }] }; } },
        reasons:    { cat: 'words', label: 'Reasons', icon: '01', desc: 'Numbered reasons they\'re the best', make: function () { return { title: 'Reasons I adore you', items: ['Your laugh is my favourite song', 'You remember exactly how I like my chai', 'You make Mondays feel like Fridays', 'You are my safe place'] }; } },
        timeline:   { cat: 'words', label: 'Our story', icon: '⋮', desc: 'Your moments, in order', make: function () { return { title: 'Our story', items: [{ date: 'Jan 2024', title: 'The first hello', text: 'You texted first. I\'ve been smiling since.', slot: -1 }, { date: 'Mar 2024', title: 'First chai date', text: 'Two cutting chais and four hours of talking.', slot: -1 }, { date: 'Today', title: 'Still choosing you', text: 'Every single day.', slot: -1 }] }; } },
        quote:      { cat: 'words', label: 'Quote', icon: '❝', desc: 'A big quote with who said it', make: function () { return { text: 'You\'re the reason I look down at my phone and smile.', by: '{{SENDER_NAME}}' }; } },
        counter:    { cat: 'words', label: 'Days together', icon: '⏱', desc: 'Live count since a special day', make: function () { return { label: 'Days of us', date: '', unit: 'days' }; } },
        countdown:  { cat: 'words', label: 'Countdown', icon: '⏳', desc: 'Days, hours, minutes until…', make: function () { return { label: 'Until I see you', date: '', done: 'It\'s today! ♡' }; } },

        photo:      { cat: 'photos', label: 'Photo', icon: '▣', desc: 'One photo in a cute frame', make: function () { return { slot: -1, frame: 'polaroid', caption: 'us ♡', tilt: -3 }; } },
        collage:    { cat: 'photos', label: 'Collage', icon: '▦', desc: 'Up to 9 photos: grid, scatter or row', make: function () { return { slots: [], style: 'scatter', caption: '' }; } },
        stack:      { cat: 'photos', label: 'Swipe stack', icon: '❐', desc: 'Photos they swipe one by one', make: function () { return { slots: [], captions: [] }; } },
        flip:       { cat: 'photos', label: 'Flip card', icon: '↻', desc: 'A photo that flips to a secret note', make: function () { return { slot: -1, back: 'This is my favourite photo of us. Look how happy we are.', hint: 'tap to flip' }; } },
        film:       { cat: 'photos', label: 'Film roll', icon: '🎞', desc: 'Photos on a strip of film', make: function () { return { slots: [], caption: '' }; } },
        drawing:    { cat: 'draw', label: 'Drawing', icon: '✎', desc: 'Draw something with your finger', make: function () { return { slot: -1, caption: 'I drew this for you' }; } },
        sticker:    { cat: 'decor', label: 'Big sticker', icon: '★', desc: 'One big sticker in the flow', make: function () { return { k: 'heart-face', text: '', big: 'm', anim: 'float' }; } },

        reveal:     { cat: 'games', label: 'Tap to open', icon: '🎁', desc: 'A gift box they tap open', make: function () { return { style: 'gift', label: 'Tap to open', text: 'You are my favourite person in the whole world ♡', slot: -1 }; } },
        scratch:    { cat: 'games', label: 'Scratch card', icon: '🪙', desc: 'Scratch with a finger to reveal', make: function () { return { label: 'Scratch me', text: 'One free hug, valid forever ♡', slot: -1 }; } },
        quiz:       { cat: 'games', label: 'Quiz', icon: '?', desc: 'How well do they know you?', make: function () { return { title: 'How well do you know us?', qs: [{ q: 'Where did we first meet?', opts: ['College', 'A friend\'s party', 'Online'], a: 0 }, { q: 'Who says sorry first?', opts: ['{{NAME}}', '{{SENDER_NAME}}', 'Nobody, we send memes'], a: 2 }], win: 'You know me so well ♡' }; } },
        yesno:      { cat: 'games', label: 'Runaway "No"', icon: '🙈', desc: 'A question where "No" runs away', make: function () { return { q: 'Will you be mine forever?', yes: 'Yes!', no: 'No', after: 'I knew it! ♡', slot: -1 }; } },
        puzzle:     { cat: 'games', label: 'Photo puzzle', icon: '🧩', desc: 'Slide the tiles back into place', make: function () { return { slot: -1, grid: '3', win: 'You put us back together ♡' }; } },
        memory:     { cat: 'games', label: 'Memory match', icon: '🃏', desc: 'Flip cards to find the pairs', make: function () { return { slots: [], win: 'Perfect match, just like us!' }; } },
        openwhen:   { cat: 'games', label: 'Open when…', icon: '💌', desc: 'Envelopes for different moods', make: function () { return { items: [{ label: 'Open when you miss me', text: 'Close your eyes. I\'m right there, holding your hand.' }, { label: 'Open when you\'re sad', text: 'You are stronger than you think, and I am always on your side.' }, { label: 'Open when you can\'t sleep', text: 'Count the times I\'ve thought of you today. You\'ll run out of numbers.' }] }; } },
        jar:        { cat: 'games', label: 'Jar of notes', icon: '🫙', desc: 'Pull out little notes one by one', make: function () { return { title: 'Little notes for you', notes: ['You make me laugh the hardest', 'Your hugs fix everything', 'I love how you say my name', 'You are my favourite notification'] }; } },
        candles:    { cat: 'games', label: 'Blow the candles', icon: '🕯', desc: 'Tap each flame, then the wish shows', make: function () { return { count: 5, label: 'Make a wish and blow them out', wish: 'May all your wishes come true, today and always ♡' }; } },
        hold:       { cat: 'games', label: 'Hold to reveal', icon: '◎', desc: 'Press and hold until it opens', make: function () { return { label: 'Hold here', text: 'I love you more than chai. And that is saying a lot.' }; } },
        lovecalc:   { cat: 'games', label: 'Love calculator', icon: '♥%', desc: 'Two names in, a (scientific) score out', make: function () { return { a: '{{SENDER_NAME}}', b: '{{NAME}}', score: 100, text: 'Science has spoken. Perfect match.' }; } },

        divider:    { cat: 'decor', label: 'Divider', icon: '—', desc: 'A cute line between things', make: function () { return { style: 'hearts' }; } },
        spacer:     { cat: 'decor', label: 'Space', icon: '↕', desc: 'Empty room between things', make: function () { return { h: 40 }; } },
        button:     { cat: 'decor', label: 'Button', icon: '→', desc: 'Go to the next page', make: function () { return { label: 'Next →', act: 'next' }; } }
    };

    var CATS = [
        ['words', 'Words'], ['photos', 'Photos'], ['games', 'Little games'], ['draw', 'Drawing'], ['decor', 'Decor']
    ];

    /* ------------------------------------------------------------------ */
    /* block renderers                                                     */
    /* ------------------------------------------------------------------ */

    var R = {};

    R.name = function (b, ctx, T) {
        var w = el('div', 'myo-name');
        var n = el('div', 'myo-name-t deco-' + (b.deco || 'none'), T(b.text) || ' ');
        if (!b.font) n.style.fontFamily = FONT_STACK.script;
        w.appendChild(n);
        if (b.deco === 'underline') w.appendChild(svgEl('<svg viewBox="0 0 200 16" preserveAspectRatio="none"><path d="M4 10c30-8 60-8 96-2s68 4 96-4" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>', 'myo-name-ul'));
        if (b.sub) w.appendChild(el('div', 'myo-name-sub', T(b.sub)));
        return w;
    };

    R.heading = function (b, ctx, T) { return el('h2', 'myo-h', T(b.text)); };
    R.text = function (b, ctx, T) { return el('p', 'myo-p', T(b.text)); };

    R.letter = function (b, ctx, T) {
        var w = el('div', 'myo-letter paper-' + (b.paper || 'lined'));
        var t = el('div', 'myo-letter-t', T(b.text));
        if (!b.font) t.style.fontFamily = FONT_STACK.hand;
        w.appendChild(t);
        if (b.sign) {
            var s = el('div', 'myo-letter-s', T(b.sign));
            if (!b.font) s.style.fontFamily = FONT_STACK.hand;
            w.appendChild(s);
        }
        return w;
    };

    R.typewriter = function (b, ctx, T) {
        var w = el('p', 'myo-type');
        var full = T(b.text);
        if (ctx.mode === 'edit') { w.textContent = full; return w; }
        var span = el('span', 'myo-type-t');
        var cur = el('span', 'myo-type-c', '|');
        w.appendChild(span); w.appendChild(cur);
        var started = false;
        ctx.onShow(function () {
            if (started) return;
            started = true;
            var i = 0;
            (function tick() {
                i++;
                span.textContent = full.slice(0, i);
                if (i < full.length) setTimeout(tick, /[.,!?\n]/.test(full[i - 1]) ? 260 : 42);
            })();
        });
        return w;
    };

    R.chat = function (b, ctx, T) {
        var w = el('div', 'myo-chat');
        var head = el('div', 'myo-chat-h');
        var title = T(b.title) || 'Us';
        head.appendChild(el('span', 'myo-chat-av', (title.trim()[0] || '♡').toUpperCase()));
        var hv = el('div', 'myo-chat-hv');
        hv.appendChild(el('strong', '', title));
        hv.appendChild(el('small', '', 'online'));
        head.appendChild(hv);
        w.appendChild(head);
        var list = el('div', 'myo-chat-l');
        w.appendChild(list);
        var msgs = (b.msgs || []).filter(function (m) { return m && m.text; });
        var bubbles = msgs.map(function (m) {
            var bb = el('div', 'myo-bub ' + (m.me ? 'is-me' : 'is-them'), T(m.text));
            list.appendChild(bb);
            return bb;
        });
        if (ctx.mode === 'play' && bubbles.length) {
            bubbles.forEach(function (bb) { bb.classList.add('is-wait'); });
            var shown = false;
            ctx.onShow(function () {
                if (shown) return;
                shown = true;
                bubbles.forEach(function (bb, i) {
                    setTimeout(function () { bb.classList.remove('is-wait'); }, 500 + i * 900);
                });
            });
        }
        return w;
    };

    R.reasons = function (b, ctx, T) {
        var w = el('div', 'myo-reasons');
        if (b.title) w.appendChild(el('h3', 'myo-h3', T(b.title)));
        (b.items || []).forEach(function (it, i) {
            if (!it) return;
            var row = el('div', 'myo-reason');
            row.style.setProperty('--i', i);
            row.appendChild(el('span', 'myo-reason-n', pad(i + 1)));
            row.appendChild(el('span', 'myo-reason-t', T(it)));
            w.appendChild(row);
        });
        return w;
    };

    R.timeline = function (b, ctx, T) {
        var w = el('div', 'myo-tl');
        if (b.title) w.appendChild(el('h3', 'myo-h3', T(b.title)));
        var list = el('div', 'myo-tl-l');
        (b.items || []).forEach(function (it, i) {
            var row = el('div', 'myo-tl-i');
            row.style.setProperty('--i', i);
            row.appendChild(el('span', 'myo-tl-dot'));
            var body = el('div', 'myo-tl-b');
            if (it.date) body.appendChild(el('small', 'myo-tl-d', T(it.date)));
            if (it.title) body.appendChild(el('strong', 'myo-tl-t', T(it.title)));
            if (it.text) body.appendChild(el('p', 'myo-tl-x', T(it.text)));
            if (it.slot >= 0) body.appendChild(photoBox(ctx, it.slot, 'myo-tl-ph'));
            row.appendChild(body);
            list.appendChild(row);
        });
        w.appendChild(list);
        return w;
    };

    R.quote = function (b, ctx, T) {
        var w = el('figure', 'myo-quote');
        w.appendChild(el('span', 'myo-quote-m', '“'));
        w.appendChild(el('blockquote', '', T(b.text)));
        if (b.by) w.appendChild(el('figcaption', '', '— ' + T(b.by)));
        return w;
    };

    function parseDate(s) {
        if (!s) return null;
        var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
        if (!m) return null;
        return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
    }

    R.counter = function (b, ctx, T) {
        var w = el('div', 'myo-count');
        var big = el('div', 'myo-count-n');
        var lab = el('div', 'myo-count-l', T(b.label));
        var small = el('div', 'myo-count-s');
        w.appendChild(big); w.appendChild(lab); w.appendChild(small);
        var start = parseDate(b.date);
        function paint() {
            if (!start) { big.textContent = '365'; small.textContent = ctx.mode === 'edit' ? 'Pick your special date →' : ''; return; }
            var now = new Date();
            var ms = Math.max(0, now - start);
            var days = Math.floor(ms / 86400000);
            if (b.unit === 'full') {
                var y = now.getFullYear() - start.getFullYear();
                var mo = now.getMonth() - start.getMonth();
                var d = now.getDate() - start.getDate();
                if (d < 0) { mo--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
                if (mo < 0) { y--; mo += 12; }
                big.textContent = (y > 0 ? y + 'y ' : '') + mo + 'm ' + d + 'd';
            } else {
                big.textContent = days.toLocaleString('en-IN');
            }
            var s = Math.floor(ms / 1000) % 86400;
            small.textContent = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60) + ' and counting';
        }
        paint();
        if (ctx.mode === 'play' && start) ctx.timer(setInterval(paint, 1000));
        return w;
    };

    R.countdown = function (b, ctx, T) {
        var w = el('div', 'myo-cd');
        if (b.label) w.appendChild(el('div', 'myo-cd-l', T(b.label)));
        var row = el('div', 'myo-cd-r');
        var cells = ['Days', 'Hours', 'Min', 'Sec'].map(function (u) {
            var c = el('div', 'myo-cd-c');
            var n = el('strong', '', '00');
            c.appendChild(n);
            c.appendChild(el('small', '', u));
            row.appendChild(c);
            return n;
        });
        w.appendChild(row);
        var doneEl = el('div', 'myo-cd-done', T(b.done));
        doneEl.hidden = true;
        w.appendChild(doneEl);
        var target = parseDate(b.date);
        function paint() {
            if (!target) { cells[0].textContent = '07'; if (ctx.mode === 'edit') doneEl.hidden = true; return; }
            var ms = target - new Date();
            if (ms <= 0) { row.hidden = true; doneEl.hidden = false; return; }
            var s = Math.floor(ms / 1000);
            cells[0].textContent = pad(Math.floor(s / 86400));
            cells[1].textContent = pad(Math.floor(s / 3600) % 24);
            cells[2].textContent = pad(Math.floor(s / 60) % 60);
            cells[3].textContent = pad(s % 60);
        }
        paint();
        if (ctx.mode === 'play' && target) ctx.timer(setInterval(paint, 1000));
        return w;
    };

    /* photos */

    R.photo = function (b, ctx, T) {
        var frame = b.frame || 'polaroid';
        var w = el('figure', 'myo-photo fr-' + frame);
        if (b.tilt) w.style.setProperty('--tilt', b.tilt + 'deg');
        w.appendChild(photoBox(ctx, b.slot, 'myo-photo-ph'));
        if (frame === 'tape') { w.appendChild(el('span', 'myo-tape t1')); w.appendChild(el('span', 'myo-tape t2')); }
        if (b.caption) w.appendChild(el('figcaption', '', T(b.caption)));
        return w;
    };

    var SCATTER = [[-6, 4, 18], [5, 54, 6], [-3, 30, 38], [7, 2, 56], [-8, 58, 52], [4, 26, 2], [-4, 6, 86], [6, 50, 84], [-2, 28, 70]];

    function slotsOrPlaceholders(ctx, slots, min) {
        var list = (slots || []).slice();
        // The recipient never sees an empty frame: slots without a photo drop out.
        if (ctx.mode !== 'edit') return list.filter(function (s) { return s >= 0 && ctx.photo(s); });
        if (list.length < min) {
            for (var i = list.length; i < min; i++) list.push(-1);
        }
        return list;
    }

    R.collage = function (b, ctx, T) {
        var style = b.style || 'grid';
        var slots = slotsOrPlaceholders(ctx, b.slots, 3);
        var w = el('div', 'myo-collage st-' + style + ' n-' + Math.min(slots.length, 9));
        var inner = el('div', 'myo-collage-in');
        slots.forEach(function (s, i) {
            var cell = el('div', 'myo-col-c');
            if (style === 'scatter') {
                var pos = SCATTER[i % SCATTER.length];
                cell.style.setProperty('--r', pos[0] + 'deg');
                cell.style.left = pos[1] + '%';
                cell.style.top = pos[2] + '%';
                cell.style.zIndex = i + 1;
            }
            cell.appendChild(photoBox(ctx, s, ''));
            inner.appendChild(cell);
        });
        if (style === 'scatter') inner.style.setProperty('--rows', Math.ceil(slots.length / 3));
        w.appendChild(inner);
        if (b.caption) w.appendChild(el('div', 'myo-cap', T(b.caption)));
        return w;
    };

    R.stack = function (b, ctx, T) {
        var slots = slotsOrPlaceholders(ctx, b.slots, 3);
        var w = el('div', 'myo-stack');
        var deck = el('div', 'myo-stack-d');
        var cards = slots.map(function (s, i) {
            var card = el('div', 'myo-stack-c');
            card.appendChild(photoBox(ctx, s, ''));
            var cap = (b.captions || [])[i];
            if (cap) card.appendChild(el('div', 'myo-stack-cap', T(cap)));
            deck.appendChild(card);
            return card;
        });
        function order() {
            cards.forEach(function (c, i) {
                c.style.zIndex = cards.length - i;
                c.style.setProperty('--i', i);
                c.style.setProperty('--r', (i === 0 ? 0 : (i % 2 ? 4 : -4)) + 'deg');
            });
        }
        order();
        w.appendChild(deck);
        if (ctx.mode === 'play' && cards.length > 1) {
            w.appendChild(el('div', 'myo-hint', 'swipe or tap ↔'));
            var sx = 0, dx = 0, drag = false;
            function top() { return cards[0]; }
            function throwTop(dir) {
                var c = top();
                c.style.transition = 'transform .35s ease, opacity .35s';
                c.style.transform = 'translateX(' + (dir * 120) + '%) rotate(' + (dir * 18) + 'deg)';
                c.style.opacity = '0';
                setTimeout(function () {
                    cards.push(cards.shift());
                    c.style.transition = 'none';
                    c.style.transform = '';
                    c.style.opacity = '';
                    order();
                    requestAnimationFrame(function () { c.style.transition = ''; });
                }, 340);
            }
            on(deck, 'pointerdown', function (e) { drag = true; sx = e.clientX; dx = 0; try { deck.setPointerCapture(e.pointerId); } catch (x) {} });
            on(deck, 'pointermove', function (e) {
                if (!drag) return;
                dx = e.clientX - sx;
                top().style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 12 + 'deg)';
            });
            on(deck, 'pointerup', function () {
                if (!drag) return;
                drag = false;
                if (Math.abs(dx) > 50 || Math.abs(dx) < 6) throwTop(dx < 0 ? -1 : 1);
                else top().style.transform = '';
            });
            on(deck, 'pointercancel', function () { drag = false; top().style.transform = ''; });
        }
        return w;
    };

    R.flip = function (b, ctx, T) {
        var w = el('div', 'myo-flip');
        var inner = el('div', 'myo-flip-in');
        var front = el('div', 'myo-flip-f');
        front.appendChild(photoBox(ctx, b.slot, ''));
        var back = el('div', 'myo-flip-b');
        back.appendChild(el('p', '', T(b.back)));
        inner.appendChild(front); inner.appendChild(back);
        w.appendChild(inner);
        if (b.hint) w.appendChild(el('div', 'myo-hint', T(b.hint)));
        if (ctx.mode === 'play') on(w, 'click', function () { w.classList.toggle('is-flipped'); });
        return w;
    };

    R.film = function (b, ctx, T) {
        var slots = slotsOrPlaceholders(ctx, b.slots, 3);
        var w = el('div', 'myo-film');
        var strip = el('div', 'myo-film-s');
        slots.forEach(function (s) {
            var f = el('div', 'myo-film-f');
            f.appendChild(photoBox(ctx, s, ''));
            strip.appendChild(f);
        });
        w.appendChild(strip);
        if (b.caption) w.appendChild(el('div', 'myo-cap', T(b.caption)));
        return w;
    };

    R.drawing = function (b, ctx, T) {
        var w = el('figure', 'myo-drawing');
        var box = photoBox(ctx, b.slot, '');
        if (!box.classList.contains('has-img') && ctx.mode === 'edit') {
            box.innerHTML = '';
            box.appendChild(el('i', 'myo-ph-ic bi bi-brush'));
            box.appendChild(el('span', 'myo-ph-tx', 'Tap to draw'));
            box.dataset.drawPick = '1';
        }
        w.appendChild(box);
        if (b.caption) w.appendChild(el('figcaption', '', T(b.caption)));
        return w;
    };

    R.sticker = function (b, ctx) {
        var w = el('div', 'myo-bigstk sz-' + (b.big || 'm'));
        if (b.text) {
            w.appendChild(el('span', 'myo-emoji', b.text));
        } else if (ST && ST.has(b.k)) {
            w.appendChild(svgEl(ST.svg(b.k), 'myo-stk'));
        }
        return w;
    };

    /* games */

    function doneOnce(ctx, b) {
        var fired = false;
        return function () {
            if (fired) return;
            fired = true;
            ctx.done(b.id);
        };
    }

    var BOX_ART = {
        gift: '<svg viewBox="0 0 120 120"><g class="lid"><rect x="14" y="34" width="92" height="20" rx="5" fill="var(--m-accent2)" stroke="#2B2320" stroke-width="3.2"/><path d="M60 34C48 12 26 16 32 28c4 6 16 6 28 6zM60 34c12-22 34-18 28-6-4 6-16 6-28 6z" fill="var(--m-accent)" stroke="#2B2320" stroke-width="3.2" stroke-linejoin="round"/><rect x="53" y="34" width="14" height="20" fill="var(--m-accent)" stroke="#2B2320" stroke-width="3.2"/></g><rect x="20" y="54" width="80" height="54" rx="5" fill="var(--m-accent)" stroke="#2B2320" stroke-width="3.2"/><rect x="53" y="54" width="14" height="54" fill="var(--m-accent2)" stroke="#2B2320" stroke-width="3.2"/></svg>',
        envelope: '<svg viewBox="0 0 120 120"><rect x="12" y="34" width="96" height="64" rx="6" fill="#FFF6EA" stroke="#2B2320" stroke-width="3.2"/><path class="lid" d="M12 38l48 34 48-34" fill="var(--m-accent2)" stroke="#2B2320" stroke-width="3.2" stroke-linejoin="round"/><circle cx="60" cy="68" r="9" fill="var(--m-accent)" stroke="#2B2320" stroke-width="3.2"/></svg>',
        heart: '<svg viewBox="0 0 120 120"><path d="M60 104C26 82 12 62 12 42 12 26 24 16 38 16c10 0 18 6 22 14 4-8 12-14 22-14 14 0 26 10 26 26 0 20-14 40-48 62z" fill="var(--m-accent)" stroke="#2B2320" stroke-width="3.2" stroke-linejoin="round"/><path class="lid" d="M60 30v74" stroke="#2B2320" stroke-width="3" stroke-dasharray="6 5"/></svg>',
        egg: '<svg viewBox="0 0 120 120"><ellipse cx="60" cy="64" rx="38" ry="48" fill="#FFF6EA" stroke="#2B2320" stroke-width="3.2"/><path class="lid" d="M24 56l10-8 10 8 10-8 10 8 10-8 10 8 10-8 8 8" fill="none" stroke="#2B2320" stroke-width="3.2" stroke-linejoin="round"/><circle cx="44" cy="80" r="5" fill="var(--m-accent)"/><circle cx="70" cy="90" r="6" fill="var(--m-accent2)"/><circle cx="78" cy="70" r="4" fill="var(--m-accent)"/></svg>'
    };

    R.reveal = function (b, ctx, T) {
        var w = el('div', 'myo-reveal st-' + (b.style || 'gift'));
        var art = svgEl(BOX_ART[b.style] || BOX_ART.gift, 'myo-reveal-art');
        var lab = el('div', 'myo-reveal-l', T(b.label) || 'Tap to open');
        var inside = el('div', 'myo-reveal-in');
        if (b.slot >= 0) inside.appendChild(photoBox(ctx, b.slot, 'myo-reveal-ph'));
        if (b.text) inside.appendChild(el('p', '', T(b.text)));
        w.appendChild(art); w.appendChild(lab); w.appendChild(inside);
        var n = hiddenNote(ctx, T(b.text)); if (n) w.appendChild(n);
        if (ctx.mode === 'play') {
            var done = doneOnce(ctx, b);
            on(w, 'click', function () {
                if (w.classList.contains('is-open') || w.classList.contains('is-shake')) return;
                w.classList.add('is-shake');
                vibrate(30);
                setTimeout(function () {
                    w.classList.remove('is-shake');
                    w.classList.add('is-open');
                    burst(art, 'hearts');
                    done();
                }, 650);
            });
        }
        return w;
    };

    R.scratch = function (b, ctx, T) {
        var w = el('div', 'myo-scratch');
        var under = el('div', 'myo-scratch-u');
        if (b.slot >= 0) under.appendChild(photoBox(ctx, b.slot, ''));
        if (b.text) under.appendChild(el('p', '', T(b.text)));
        w.appendChild(under);
        var cv = el('canvas', 'myo-scratch-c');
        w.appendChild(cv);
        var n = hiddenNote(ctx, T(b.text)); if (n) w.appendChild(n);
        var label = T(b.label) || 'Scratch me';
        function paintFoil() {
            var r = w.getBoundingClientRect();
            if (r.width < 10) return false;
            var dpr = Math.min(2, window.devicePixelRatio || 1);
            cv.width = Math.round(r.width * dpr);
            cv.height = Math.round(r.height * dpr);
            var g = cv.getContext('2d');
            g.scale(dpr, dpr);
            var cs = getComputedStyle(w);
            var a = cs.getPropertyValue('--m-accent').trim() || '#C9858D';
            var a2 = cs.getPropertyValue('--m-accent2').trim() || '#E8B04B';
            var grad = g.createLinearGradient(0, 0, r.width, r.height);
            grad.addColorStop(0, a); grad.addColorStop(0.5, a2); grad.addColorStop(1, a);
            g.fillStyle = grad;
            g.fillRect(0, 0, r.width, r.height);
            g.fillStyle = 'rgba(255,255,255,.22)';
            for (var i = 0; i < 60; i++) g.fillRect(Math.random() * r.width, Math.random() * r.height, 2, 2);
            g.fillStyle = '#fff';
            g.font = '700 22px "DM Sans", sans-serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(label + ' ✦', r.width / 2, r.height / 2);
            return true;
        }
        if (ctx.mode === 'edit') {
            requestAnimationFrame(function again() { if (!paintFoil() && w.isConnected) setTimeout(again, 120); });
            return w;
        }
        var ready = false, drawing = false, last = null, moves = 0;
        var done = doneOnce(ctx, b);
        function prep() { if (!ready) ready = paintFoil(); }
        ctx.onShow(function () { setTimeout(prep, 60); });
        function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
        function scratchAt(p) {
            var g = cv.getContext('2d');
            var dpr = cv.width / cv.getBoundingClientRect().width;
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.globalCompositeOperation = 'destination-out';
            g.lineWidth = 38; g.lineCap = 'round'; g.lineJoin = 'round';
            g.beginPath();
            g.moveTo((last || p).x, (last || p).y);
            g.lineTo(p.x, p.y);
            g.stroke();
            last = p;
            if (++moves % 12 === 0) check();
        }
        function check() {
            var g = cv.getContext('2d');
            var data = g.getImageData(0, 0, cv.width, cv.height).data, clear = 0, total = 0;
            for (var i = 3; i < data.length; i += 4 * 40) { total++; if (data[i] < 20) clear++; }
            if (total && clear / total > 0.5) {
                cv.classList.add('is-gone');
                burst(w, 'confetti');
                done();
            }
        }
        on(cv, 'pointerdown', function (e) { prep(); drawing = true; last = null; try { cv.setPointerCapture(e.pointerId); } catch (x) {} scratchAt(pos(e)); });
        on(cv, 'pointermove', function (e) { if (drawing) scratchAt(pos(e)); });
        on(cv, 'pointerup', function () { drawing = false; last = null; });
        on(cv, 'pointercancel', function () { drawing = false; last = null; });
        return w;
    };

    R.quiz = function (b, ctx, T) {
        var w = el('div', 'myo-quiz');
        if (b.title) w.appendChild(el('h3', 'myo-h3', T(b.title)));
        var qs = (b.qs || []).filter(function (q) { return q && q.q && (q.opts || []).filter(Boolean).length >= 2; });
        var box = el('div', 'myo-quiz-b');
        w.appendChild(box);
        if (!qs.length) { box.appendChild(el('p', 'myo-soft', 'Add a question')); return w; }
        if (ctx.mode === 'edit') {
            qs.forEach(function (q, i) {
                var row = el('div', 'myo-quiz-q');
                row.appendChild(el('strong', '', (i + 1) + '. ' + T(q.q)));
                var ul = el('div', 'myo-quiz-o');
                q.opts.forEach(function (o, j) { if (o) ul.appendChild(el('span', 'myo-opt' + (j === q.a ? ' is-right' : ''), T(o))); });
                row.appendChild(ul);
                box.appendChild(row);
            });
            return w;
        }
        var done = doneOnce(ctx, b), idx = 0, score = 0;
        function show() {
            box.innerHTML = '';
            if (idx >= qs.length) {
                box.appendChild(el('div', 'myo-quiz-score', score + ' / ' + qs.length));
                if (b.win) box.appendChild(el('p', 'myo-quiz-win', T(b.win)));
                burst(box, 'hearts');
                done();
                return;
            }
            var q = qs[idx];
            box.appendChild(el('small', 'myo-soft', 'Question ' + (idx + 1) + ' of ' + qs.length));
            box.appendChild(el('strong', 'myo-quiz-qt', T(q.q)));
            var opts = el('div', 'myo-quiz-o');
            q.opts.forEach(function (o, j) {
                if (!o) return;
                var btn = el('button', 'myo-opt', T(o));
                btn.type = 'button';
                on(btn, 'click', function () {
                    if (opts.dataset.locked) return;
                    opts.dataset.locked = '1';
                    var right = j === (q.a || 0);
                    if (right) score++;
                    btn.classList.add(right ? 'is-right' : 'is-wrong');
                    if (!right) {
                        var good = opts.children[q.a || 0];
                        if (good) good.classList.add('is-right');
                        vibrate(60);
                    }
                    setTimeout(function () { idx++; show(); }, 1000);
                });
                opts.appendChild(btn);
            });
            box.appendChild(opts);
        }
        show();
        return w;
    };

    R.yesno = function (b, ctx, T) {
        var w = el('div', 'myo-yesno');
        w.appendChild(el('h3', 'myo-h3 myo-yesno-q', T(b.q)));
        var arena = el('div', 'myo-yesno-a');
        var yes = el('button', 'myo-btn myo-yes', T(b.yes) || 'Yes!');
        var no = el('button', 'myo-btn myo-no is-ghost', T(b.no) || 'No');
        yes.type = no.type = 'button';
        arena.appendChild(yes); arena.appendChild(no);
        w.appendChild(arena);
        var after = el('div', 'myo-yesno-after');
        if (b.slot >= 0) after.appendChild(photoBox(ctx, b.slot, 'myo-yesno-ph'));
        if (b.after) after.appendChild(el('p', '', T(b.after)));
        w.appendChild(after);
        var n = hiddenNote(ctx, T(b.after)); if (n) w.appendChild(n);
        if (ctx.mode !== 'play') return w;
        var done = doneOnce(ctx, b);
        var lines = ['Pakka? 🥺', 'Soch lo!', 'Galat button 😛', 'Nope, try again', 'Arre!', 'Not allowed 🙈'];
        var dodges = 0;
        function run(e) {
            if (e) { e.preventDefault(); e.stopPropagation(); }
            var a = arena.getBoundingClientRect();
            var bw = no.offsetWidth, bh = no.offsetHeight;
            var x = Math.random() * Math.max(10, a.width - bw);
            var y = Math.random() * Math.max(10, a.height - bh);
            no.classList.add('is-run');
            no.style.left = x + 'px';
            no.style.top = y + 'px';
            no.textContent = lines[dodges % lines.length];
            dodges++;
            yes.style.transform = 'scale(' + Math.min(1.6, 1 + dodges * 0.08) + ')';
            vibrate(15);
        }
        on(no, 'pointerenter', function (e) { if (e.pointerType === 'mouse') run(e); });
        on(no, 'pointerdown', run);
        on(no, 'click', run);
        on(yes, 'click', function () {
            if (w.classList.contains('is-yes')) return;
            w.classList.add('is-yes');
            burst(yes, 'hearts');
            setTimeout(function () { burst(after, 'confetti'); }, 300);
            if (typeof root.notifyGiftReply === 'function') {
                try { root.notifyGiftReply('choice', (T(b.q) + ' → ' + (T(b.yes) || 'Yes')).slice(0, 170)); } catch (x) {}
            }
            done();
        });
        return w;
    };

    R.puzzle = function (b, ctx, T) {
        var n = b.grid === '4' ? 4 : 3;
        var w = el('div', 'myo-puzzle');
        var url = b.slot >= 0 ? ctx.photo(b.slot) : '';
        var board = el('div', 'myo-puz-b');
        board.style.setProperty('--n', n);
        w.appendChild(board);
        if (!url) {
            board.appendChild(photoBox(ctx, -1, 'myo-puz-empty'));
            if (ctx.mode === 'edit') { board.firstChild.dataset.slotPick = '1'; board.firstChild.dataset.slotField = 'slot'; }
            return w;
        }
        var tiles = [], empty = n * n - 1, cells = [];
        for (var i = 0; i < n * n; i++) cells.push(i);
        function place(t) {
            var at = cells.indexOf(t.id);
            t.el.style.setProperty('--x', at % n);
            t.el.style.setProperty('--y', Math.floor(at / n));
        }
        for (var k = 0; k < n * n; k++) {
            var tEl = el('div', 'myo-puz-t' + (k === empty ? ' is-empty' : ''));
            tEl.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
            tEl.style.backgroundPosition = (k % n) * 100 / (n - 1) + '% ' + Math.floor(k / n) * 100 / (n - 1) + '%';
            tEl.style.backgroundSize = n * 100 + '%';
            board.appendChild(tEl);
            tiles.push({ id: k, el: tEl });
        }
        var solvedMsg = el('p', 'myo-puz-win', T(b.win));
        w.appendChild(solvedMsg);
        function solved() { for (var i = 0; i < cells.length; i++) if (cells[i] !== i) return false; return true; }
        function swap(tileId) {
            var a = cells.indexOf(tileId), e = cells.indexOf(empty);
            var ax = a % n, ay = Math.floor(a / n), ex = e % n, ey = Math.floor(e / n);
            if (Math.abs(ax - ex) + Math.abs(ay - ey) !== 1) return false;
            cells[a] = empty; cells[e] = tileId;
            return true;
        }
        if (ctx.mode === 'play') {
            var last = -1;
            for (var m = 0; m < n * n * 30; m++) {
                var e2 = cells.indexOf(empty), nb = [];
                [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
                    var x = e2 % n + d[0], y = Math.floor(e2 / n) + d[1];
                    if (x >= 0 && y >= 0 && x < n && y < n) nb.push(cells[y * n + x]);
                });
                nb = nb.filter(function (id) { return id !== last; });
                var pickId = nb[Math.floor(Math.random() * nb.length)];
                swap(pickId); last = pickId;
            }
            if (solved()) {
                var e3 = cells.indexOf(empty);
                swap(cells[e3 % n > 0 ? e3 - 1 : e3 + 1]);
            }
        }
        tiles.forEach(place);
        if (ctx.mode !== 'play') { w.classList.add('is-solved'); return w; }
        var done = doneOnce(ctx, b);
        function finish() {
            w.classList.add('is-solved');
            cells = []; for (var i = 0; i < n * n; i++) cells.push(i);
            tiles.forEach(place);
            burst(board, 'confetti');
            done();
        }
        tiles.forEach(function (t) {
            on(t.el, 'click', function () {
                if (w.classList.contains('is-solved') || t.id === empty) return;
                if (swap(t.id)) { tiles.forEach(place); if (solved()) finish(); }
            });
        });
        var give = el('button', 'myo-link', 'Too hard? Show me');
        give.type = 'button';
        give.hidden = true;
        on(give, 'click', finish);
        w.appendChild(give);
        ctx.onShow(function () { setTimeout(function () { give.hidden = false; }, 40000); });
        return w;
    };

    var MEM_EMOJI = ['💖', '🌸', '🧸', '🍫', '⭐', '🎈'];
    R.memory = function (b, ctx, T) {
        var w = el('div', 'myo-memory');
        var slots = (b.slots || []).filter(function (s) { return s >= 0 && ctx.photo(s); });
        var pairs = Math.min(6, Math.max(4, slots.length));
        var faces = [];
        for (var i = 0; i < pairs; i++) faces.push(i < slots.length ? { slot: slots[i] } : { emoji: MEM_EMOJI[i] });
        var deck = faces.concat(faces).map(function (f, i) { return { f: f, key: faces.indexOf(f), i: i }; });
        if (ctx.mode === 'play') deck.sort(function () { return Math.random() - 0.5; });
        var grid = el('div', 'myo-mem-g');
        var open = [], matched = 0, done = doneOnce(ctx, b);
        var win = el('p', 'myo-mem-win', T(b.win));
        deck.forEach(function (card) {
            var c = el('button', 'myo-mem-c');
            c.type = 'button';
            var back = el('span', 'myo-mem-back', '♡');
            var face = el('span', 'myo-mem-face');
            if (card.f.slot != null) face.appendChild(photoBox(ctx, card.f.slot, ''));
            else face.appendChild(el('span', 'myo-emoji', card.f.emoji));
            c.appendChild(back); c.appendChild(face);
            grid.appendChild(c);
            if (ctx.mode !== 'play') return;
            on(c, 'click', function () {
                if (c.classList.contains('is-up') || open.length === 2) return;
                c.classList.add('is-up');
                open.push({ c: c, key: card.key });
                if (open.length === 2) {
                    if (open[0].key === open[1].key) {
                        open.forEach(function (o) { o.c.classList.add('is-match'); });
                        open = [];
                        matched++;
                        if (matched === pairs) { w.classList.add('is-won'); burst(grid, 'hearts'); done(); }
                    } else {
                        setTimeout(function () { open.forEach(function (o) { o.c.classList.remove('is-up'); }); open = []; }, 800);
                    }
                }
            });
        });
        w.appendChild(grid);
        w.appendChild(win);
        if (ctx.mode === 'edit') {
            w.appendChild(el('div', 'myo-hidden-note', 'They flip cards to find ' + pairs + ' pairs' + (slots.length ? ' of your photos' : '') + '.'));
        }
        return w;
    };

    R.openwhen = function (b, ctx, T) {
        var w = el('div', 'myo-ow');
        var grid = el('div', 'myo-ow-g');
        var sheet = el('div', 'myo-ow-sheet');
        sheet.hidden = true;
        var paper = el('div', 'myo-ow-paper');
        var pt = el('strong', 'myo-ow-pt'), px = el('p', 'myo-ow-px');
        var close = el('button', 'myo-btn is-ghost', 'Fold it back');
        close.type = 'button';
        paper.appendChild(pt); paper.appendChild(px); paper.appendChild(close);
        sheet.appendChild(paper);
        var done = doneOnce(ctx, b);
        (b.items || []).forEach(function (it, i) {
            if (!it || !it.label) return;
            var env = el('button', 'myo-ow-e');
            env.type = 'button';
            env.style.setProperty('--i', i);
            env.appendChild(svgEl('<svg viewBox="0 0 100 70"><rect x="3" y="3" width="94" height="64" rx="5" fill="#FFF6EA" stroke="#2B2320" stroke-width="3"/><path d="M4 6l46 34 46-34" fill="var(--m-accent2)" stroke="#2B2320" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="38" r="7" fill="var(--m-accent)" stroke="#2B2320" stroke-width="2.6"/></svg>', 'myo-ow-art'));
            env.appendChild(el('span', 'myo-ow-l', T(it.label)));
            grid.appendChild(env);
            if (ctx.mode !== 'play') return;
            on(env, 'click', function () {
                env.classList.add('is-opened');
                pt.textContent = T(it.label);
                px.textContent = T(it.text);
                sheet.hidden = false;
                requestAnimationFrame(function () { sheet.classList.add('is-on'); });
                done();
            });
        });
        on(close, 'click', function () { sheet.classList.remove('is-on'); setTimeout(function () { sheet.hidden = true; }, 250); });
        on(sheet, 'click', function (e) { if (e.target === sheet) close.click(); });
        w.appendChild(grid);
        w.appendChild(sheet);
        return w;
    };

    R.jar = function (b, ctx, T) {
        var w = el('div', 'myo-jar');
        if (b.title) w.appendChild(el('h3', 'myo-h3', T(b.title)));
        var notes = (b.notes || []).filter(Boolean);
        var art = svgEl('<svg viewBox="0 0 120 140"><rect x="30" y="8" width="60" height="16" rx="4" fill="var(--m-accent2)" stroke="#2B2320" stroke-width="3.2"/><path d="M34 24h52v10c14 8 20 20 20 36v46c0 10-8 18-18 18H32c-10 0-18-8-18-18V70c0-16 6-28 20-36z" fill="rgba(255,255,255,.55)" stroke="#2B2320" stroke-width="3.2" stroke-linejoin="round"/>'
            + '<g stroke="#2B2320" stroke-width="2.4"><rect x="30" y="96" width="22" height="14" rx="2" fill="#F8CFCF" transform="rotate(-14 41 103)"/><rect x="56" y="100" width="22" height="14" rx="2" fill="#F6D77A" transform="rotate(10 67 107)"/><rect x="44" y="80" width="22" height="14" rx="2" fill="#A9CCE3" transform="rotate(6 55 87)"/><rect x="70" y="82" width="20" height="14" rx="2" fill="#C8B6E2" transform="rotate(-8 80 89)"/><rect x="28" y="76" width="20" height="14" rx="2" fill="#9DBF9A" transform="rotate(12 38 83)"/></g>'
            + '<path d="M28 50c0-6 4-10 8-12" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/></svg>', 'myo-jar-art');
        w.appendChild(art);
        var note = el('div', 'myo-jar-note');
        note.hidden = true;
        w.appendChild(note);
        var hint = el('div', 'myo-hint', ctx.mode === 'edit' ? notes.length + ' notes inside' : 'tap the jar');
        w.appendChild(hint);
        if (ctx.mode !== 'play' || !notes.length) return w;
        var i = 0, done = doneOnce(ctx, b);
        on(art, 'click', function () {
            art.classList.remove('is-shake'); void art.offsetWidth; art.classList.add('is-shake');
            note.hidden = false;
            note.classList.remove('is-pop'); void note.offsetWidth; note.classList.add('is-pop');
            note.textContent = T(notes[i % notes.length]);
            note.style.setProperty('--r', ((i % 3) - 1) * 3 + 'deg');
            i++;
            hint.textContent = (i >= notes.length ? 'all ' + notes.length + ' read ♡ tap again' : i + ' of ' + notes.length);
            done();
        });
        return w;
    };

    R.candles = function (b, ctx, T) {
        var count = clamp(b.count || 5, 1, 9);
        var w = el('div', 'myo-candles');
        if (b.label) w.appendChild(el('div', 'myo-cand-l', T(b.label)));
        var cake = el('div', 'myo-cake');
        var row = el('div', 'myo-cand-row');
        var lit = count, done = doneOnce(ctx, b);
        var wish = el('p', 'myo-cand-wish', T(b.wish));
        for (var i = 0; i < count; i++) {
            var c = el('button', 'myo-cand');
            c.type = 'button';
            c.style.setProperty('--h', (['#F8CFCF', '#A9CCE3', '#F6D77A', '#C8B6E2', '#9DBF9A'][i % 5]));
            c.appendChild(el('span', 'myo-flame'));
            row.appendChild(c);
            if (ctx.mode !== 'play') continue;
            on(c, 'click', function (btn) {
                return function () {
                    if (btn.classList.contains('is-out')) return;
                    btn.classList.add('is-out');
                    vibrate(20);
                    lit--;
                    if (lit === 0) { w.classList.add('is-wished'); burst(cake, 'confetti'); done(); }
                };
            }(c));
        }
        cake.appendChild(row);
        cake.appendChild(svgEl('<svg viewBox="0 0 200 110"><rect x="20" y="10" width="160" height="80" rx="10" fill="#F8CFCF" stroke="#2B2320" stroke-width="3.5"/><path d="M20 34c14 14 26 14 40 0 14 14 26 14 40 0 14 14 26 14 40 0 14 14 26 14 40 0" fill="#FFF6EA" stroke="#2B2320" stroke-width="3.5" stroke-linejoin="round"/><rect x="8" y="88" width="184" height="14" rx="7" fill="var(--m-accent2)" stroke="#2B2320" stroke-width="3.5"/><circle cx="60" cy="64" r="5" fill="var(--m-accent)"/><circle cx="100" cy="70" r="5" fill="var(--m-accent)"/><circle cx="140" cy="64" r="5" fill="var(--m-accent)"/></svg>', 'myo-cake-art'));
        w.appendChild(cake);
        w.appendChild(wish);
        var n = hiddenNote(ctx, T(b.wish)); if (n) w.appendChild(n);
        return w;
    };

    R.hold = function (b, ctx, T) {
        var w = el('div', 'myo-hold');
        var btn = el('button', 'myo-hold-b');
        btn.type = 'button';
        btn.appendChild(svgEl('<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--m-line)" stroke-width="8"/><circle class="ring" cx="60" cy="60" r="52" fill="none" stroke="var(--m-accent)" stroke-width="8" stroke-linecap="round" stroke-dasharray="327" stroke-dashoffset="327" transform="rotate(-90 60 60)"/></svg>', 'myo-hold-ring'));
        btn.appendChild(el('span', 'myo-hold-h', '♥'));
        w.appendChild(btn);
        w.appendChild(el('div', 'myo-hint', T(b.label) || 'Hold here'));
        var out = el('p', 'myo-hold-out', T(b.text));
        w.appendChild(out);
        var n = hiddenNote(ctx, T(b.text)); if (n) w.appendChild(n);
        if (ctx.mode !== 'play') return w;
        var ring = btn.querySelector('.ring'), t0 = 0, raf = 0, done = doneOnce(ctx, b);
        function step(ts) {
            if (!t0) t0 = ts;
            var p = Math.min(1, (ts - t0) / 1600);
            ring.style.strokeDashoffset = String(327 * (1 - p));
            if (p >= 1) { w.classList.add('is-open'); burst(btn, 'hearts'); vibrate(40); done(); return; }
            raf = requestAnimationFrame(step);
        }
        function start(e) { if (w.classList.contains('is-open')) return; e.preventDefault(); t0 = 0; btn.classList.add('is-holding'); raf = requestAnimationFrame(step); }
        function stop() {
            cancelAnimationFrame(raf);
            btn.classList.remove('is-holding');
            if (!w.classList.contains('is-open')) ring.style.strokeDashoffset = '327';
        }
        on(btn, 'pointerdown', start);
        on(btn, 'pointerup', stop);
        on(btn, 'pointerleave', stop);
        on(btn, 'pointercancel', stop);
        on(btn, 'contextmenu', function (e) { e.preventDefault(); });
        return w;
    };

    R.lovecalc = function (b, ctx, T) {
        var w = el('div', 'myo-lc');
        var names = el('div', 'myo-lc-n');
        names.appendChild(el('span', '', T(b.a) || 'You'));
        names.appendChild(el('span', 'myo-lc-h', '♥'));
        names.appendChild(el('span', '', T(b.b) || 'Me'));
        w.appendChild(names);
        var bar = el('div', 'myo-lc-bar');
        var fill = el('span');
        bar.appendChild(fill);
        var num = el('div', 'myo-lc-num', ctx.mode === 'edit' ? (b.score || 0) + '%' : '?');
        var txt = el('p', 'myo-lc-t', T(b.text));
        var go = el('button', 'myo-btn', 'Calculate ♥');
        go.type = 'button';
        w.appendChild(num); w.appendChild(bar); w.appendChild(go); w.appendChild(txt);
        if (ctx.mode !== 'play') { fill.style.width = (b.score || 0) + '%'; w.classList.add('is-done'); return w; }
        var done = doneOnce(ctx, b);
        on(go, 'click', function () {
            go.disabled = true;
            var target = clamp(b.score == null ? 100 : b.score, 0, 100), cur = 0;
            (function tick() {
                cur = Math.min(target, cur + Math.max(1, Math.round((target - cur) / 8)));
                num.textContent = cur + '%';
                fill.style.width = cur + '%';
                if (cur < target) setTimeout(tick, 45);
                else { w.classList.add('is-done'); go.hidden = true; burst(num, 'hearts'); done(); }
            })();
        });
        return w;
    };

    /* decor */

    R.divider = function (b) {
        var s = b.style || 'hearts';
        var w = el('div', 'myo-div st-' + s);
        if (s === 'hearts') w.textContent = '♡  ♥  ♡';
        else if (s === 'stars') w.textContent = '✦  ✧  ✦';
        else if (s === 'vine') w.appendChild(svgEl('<svg viewBox="0 0 240 24"><path d="M4 12c20-10 36 10 56 0s36-10 56 0 36 10 56 0 36-10 56 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><g fill="currentColor"><ellipse cx="34" cy="6" rx="5" ry="2.6" transform="rotate(-30 34 6)"/><ellipse cx="88" cy="18" rx="5" ry="2.6" transform="rotate(30 88 18)"/><ellipse cx="146" cy="6" rx="5" ry="2.6" transform="rotate(-30 146 6)"/><ellipse cx="200" cy="18" rx="5" ry="2.6" transform="rotate(30 200 18)"/></g></svg>', ''));
        return w;
    };

    R.spacer = function (b) {
        var w = el('div', 'myo-spacer');
        w.style.height = clamp(b.h || 40, 8, 240) + 'px';
        return w;
    };

    R.button = function (b, ctx, T) {
        var w = el('div', 'myo-btnrow');
        var btn = el('button', 'myo-btn myo-cta', T(b.label) || 'Next →');
        btn.type = 'button';
        if (ctx.mode === 'play') on(btn, 'click', function () { ctx.action(b.act || 'next'); });
        w.appendChild(btn);
        return w;
    };

    /* ------------------------------------------------------------------ */
    /* assembling a block, a free item, a page                              */
    /* ------------------------------------------------------------------ */

    /* In the delivered gift a piece still waiting for its photo or date stays out of sight. */
    function unfinished(b, ctx) {
        if (ctx.mode === 'edit') return false;
        var has = function (slot) { return slot >= 0 && !!ctx.photo(slot); };
        switch (b.t) {
            case 'photo': case 'flip': case 'puzzle': case 'drawing': return !has(b.slot);
            case 'collage': case 'stack': case 'film': return !(b.slots || []).some(has);
            case 'counter': case 'countdown': return !b.date;
        }
        // Pieces added by myo-pieces-*.js say for themselves what they need.
        var d = DEFS[b.t];
        if (d && typeof d.needs === 'function') {
            try { return !!d.needs(b, has); } catch (e) { return false; }
        }
        return false;
    }

    function renderBlock(b, ctx) {
        var T = tokens(ctx);
        if (unfinished(b, ctx)) {
            var gone = el('div', 'myo-b is-unfinished');
            gone.hidden = true;
            gone.dataset.id = b.id;
            return gone;
        }
        var fn = R[b.t];
        var wrap = el('div', 'myo-b myo-b-' + b.t);
        wrap.dataset.id = b.id;
        wrap.dataset.t = b.t;
        if (b.align) wrap.dataset.align = b.align;
        if (b.card && b.card !== 'none') wrap.classList.add('cd-' + b.card);
        if (b.anim && b.anim !== 'none') wrap.classList.add('an-' + b.anim);
        if (b.size && b.size !== 'm') wrap.style.setProperty('--fs', SIZE[b.size] || 1);
        if (b.font && FONT_STACK[b.font]) wrap.style.setProperty('--m-font', FONT_STACK[b.font]);
        if (b.color) wrap.style.setProperty('--m-col', b.color);
        if (GAMES[b.t]) wrap.classList.add('is-game');
        if (!fn) return wrap;
        try {
            wrap.appendChild(fn(b, ctx, T));
        } catch (e) {
            // One broken piece must not take the whole page down with it.
            if (window.console) console.error('myo block ' + b.t, e);
        }
        return wrap;
    }

    function renderFree(f, ctx) {
        var T = tokens(ctx);
        var n = el('div', 'myo-free-i ft-' + f.t);
        n.dataset.id = f.id;
        n.style.setProperty('--x', f.x);
        n.style.setProperty('--y', f.y);
        n.style.setProperty('--w', f.w);
        n.style.setProperty('--r', (f.r || 0) + 'deg');
        n.style.zIndex = 10 + (f.z || 0);
        var inner = el('div', 'myo-free-in' + (f.anim && f.anim !== 'none' ? ' an-' + f.anim : ''));
        if (f.t === 'sticker' && ST && ST.has(f.k)) inner.appendChild(svgEl(ST.svg(f.k), 'myo-stk'));
        else if (f.t === 'word' && ST) inner.appendChild(svgEl(ST.word(T(f.text) || 'Hi!', f.k || 'pill', f.color), 'myo-stk'));
        else if (f.t === 'emoji') inner.appendChild(el('span', 'myo-emoji', f.text || '💖'));
        else if (f.t === 'photo') {
            var ph = photoBox(ctx, f.slot, 'myo-free-ph');
            inner.appendChild(ph);
        } else if (f.t === 'text') {
            var tx = el('div', 'myo-free-tx', T(f.text) || 'Text');
            tx.style.fontFamily = FONT_STACK[f.font || 'hand'] || FONT_STACK.hand;
            if (f.color) tx.style.color = f.color;
            inner.appendChild(tx);
        }
        n.appendChild(inner);
        return n;
    }

    function pageBg(page, ctx) {
        var bg = page.bg || {};
        var layer = el('div', 'myo-bg pat-' + (bg.pat || 'none'));
        if (bg.kind === 'solid' && bg.c1) layer.style.background = bg.c1;
        else if (bg.kind === 'gradient' && bg.c1) layer.style.background = 'linear-gradient(160deg,' + bg.c1 + ',' + (bg.c2 || bg.c1) + ')';
        else if (bg.kind === 'photo' && bg.slot >= 0 && ctx.photo(bg.slot)) {
            layer.style.backgroundImage = 'linear-gradient(rgba(0,0,0,' + (clamp(bg.dim == null ? 30 : bg.dim, 0, 80) / 100) + '),rgba(0,0,0,' + (clamp(bg.dim == null ? 30 : bg.dim, 0, 80) / 100) + ')),url("' + ctx.photo(bg.slot).replace(/"/g, '%22') + '")';
            layer.classList.add('is-photo');
        }
        return layer;
    }

    function isDarkBg(page, payload) {
        var bg = page.bg || {};
        if (bg.kind === 'photo' && bg.slot >= 0) return true;
        var hex = (bg.kind === 'solid' || bg.kind === 'gradient') ? bg.c1 : '';
        if (hex) {
            var n = parseInt(hex.slice(1), 16);
            return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.45;
        }
        return !!palette(payload).dark;
    }

    var FX_GLYPH = { hearts: ['♥', '♡', '♥'], petals: ['❀', '✿', '❁'], confetti: ['▮', '●', '▲', '■'], stars: ['✦', '✧', '⋆'], snow: ['❄', '•', '❅'], sparkles: ['✧', '✦', '·'],
        bubbles: ['○', '◯', '∘'], lanterns: ['▮', '◆', '▮'], fireflies: ['•', '·', '•'], balloons: ['●', '⬤', '●'], notes: ['♪', '♫', '♬'], leaves: ['❧', '☙', '❦'], rain: ['❘', '|', '❘'], moons: ['☽', '☾', '✦'], diamonds: ['◆', '◇', '❖'], kisses: ['x', 'o', 'x', '♥'], flowers: ['✾', '❃', '✽'], clover: ['☘', '♧', '☘'], crowns: ['♛', '♕', '✦'], dust: ['·', '•', '·', '⋅'] };
    var FX_UP = { bubbles: 1, lanterns: 1, fireflies: 1, balloons: 1 };
    function pageFx(kind) {
        if (!kind || kind === 'none' || !FX_GLYPH[kind]) return null;
        var layer = el('div', 'myo-fx fx-' + kind + (FX_UP[kind] ? ' fx-up' : ''));
        var g = FX_GLYPH[kind];
        for (var i = 0; i < 16; i++) {
            var s = el('span', '', g[i % g.length]);
            s.style.left = (i * 6.3 + (i % 3) * 3) % 100 + '%';
            s.style.setProperty('--d', (7 + (i % 5) * 1.6) + 's');
            s.style.setProperty('--delay', (-(i * 0.9)) + 's');
            s.style.setProperty('--s', (0.7 + (i % 4) * 0.22));
            s.style.setProperty('--drift', ((i % 2 ? 1 : -1) * (10 + i % 4 * 8)) + 'px');
            layer.appendChild(s);
        }
        return layer;
    }

    /**
     * ctx: { mode, payload, names{to,from}, photo(slot)->url, done(blockId),
     *        action(act), eager }
     * Returns { el, sheet, flow, free, show(), hide(), destroy() }.
     */
    function renderPage(page, ctx) {
        var showFns = [], timers = [];
        var c = {
            mode: ctx.mode || 'play',
            names: ctx.names || {},
            photo: ctx.photo || function () { return ''; },
            done: ctx.done || function () {},
            action: ctx.action || function () {},
            eager: !!ctx.eager,
            onShow: function (fn) { showFns.push(fn); },
            timer: function (id) { timers.push(id); }
        };
        var payload = ctx.payload || {};
        var pair = PAIRS[payload.font] || PAIRS.classic;

        var pg = el('section', 'myo-page' + (page.valign === 'top' ? ' va-top' : ''));
        pg.dataset.id = page.id;
        var vars = themeVars(payload);
        Object.keys(vars).forEach(function (k) { pg.style.setProperty(k, vars[k]); });
        pg.style.setProperty('--m-head', FONT_STACK[pair.head]);
        pg.style.setProperty('--m-body', FONT_STACK[pair.body]);
        // A page colour can disagree with the theme (a dark solid on a light
        // theme, or the other way round); the text follows the page.
        var themeDark = !!palette(payload).dark;
        var dark = isDarkBg(page, payload);
        var swap = dark && !themeDark
            ? { '--m-ink': '#FFF7EE', '--m-soft': 'rgba(255,247,238,.8)', '--m-card': 'rgba(255,255,255,.12)', '--m-line': 'rgba(255,255,255,.24)' }
            : (!dark && themeDark ? { '--m-ink': '#2B2320', '--m-soft': '#6B5D57', '--m-card': '#FFFDF9', '--m-line': '#E6DCD2' } : null);
        if (swap) Object.keys(swap).forEach(function (k) { pg.style.setProperty(k, swap[k]); });
        if (dark) pg.classList.add('is-dark');
        if (c.mode === 'play') pg.classList.add('is-play');
        if ((page.bg || {}).kind === 'photo' && (page.bg || {}).slot >= 0) pg.classList.add('on-photo');

        pg.appendChild(pageBg(page, c));
        var fx = pageFx(page.fx);
        if (fx) pg.appendChild(fx);

        var scroller = el('div', 'myo-scroll');
        var sheet = el('div', 'myo-sheet');
        var flow = el('div', 'myo-flow');
        (page.blocks || []).forEach(function (b) { flow.appendChild(renderBlock(b, c)); });
        var free = el('div', 'myo-free');
        (page.free || []).forEach(function (f) { free.appendChild(renderFree(f, c)); });
        sheet.appendChild(flow);
        sheet.appendChild(free);
        scroller.appendChild(sheet);
        pg.appendChild(scroller);

        return {
            el: pg, sheet: sheet, flow: flow, free: free, scroller: scroller, ctx: c,
            show: function () {
                pg.classList.add('is-on');
                var fns = showFns.slice();
                fns.forEach(function (fn) { try { fn(); } catch (e) {} });
            },
            destroy: function () { timers.forEach(clearInterval); }
        };
    }

    /* ---------------- sound effects ----------------
     * Small synth sounds for taps, page turns and a won game. Made in the
     * browser (no files to load); each style is a few notes:
     * [frequency, end frequency, length s, wave, start delay s, volume]. */
    var SFX = {
        soft:   { label: 'Soft chimes', tap: [[880, 880, 0.12, 'sine', 0, 0.5]],
                  turn: [[523, 659, 0.22, 'sine', 0, 0.35], [784, 784, 0.25, 'sine', 0.07, 0.25]],
                  win: [[523, 523, 0.3, 'sine', 0, 0.4], [659, 659, 0.3, 'sine', 0.1, 0.4], [784, 784, 0.45, 'sine', 0.2, 0.4], [1047, 1047, 0.6, 'sine', 0.32, 0.35]] },
        pop:    { label: 'Pops', tap: [[620, 180, 0.08, 'triangle', 0, 0.7]],
                  turn: [[300, 900, 0.12, 'triangle', 0, 0.45]],
                  win: [[500, 160, 0.07, 'triangle', 0, 0.6], [700, 200, 0.07, 'triangle', 0.09, 0.6], [900, 240, 0.07, 'triangle', 0.18, 0.6], [1200, 300, 0.1, 'triangle', 0.27, 0.6]] },
        bubble: { label: 'Bubbles', tap: [[300, 1100, 0.1, 'sine', 0, 0.6]],
                  turn: [[250, 700, 0.14, 'sine', 0, 0.45], [400, 1200, 0.12, 'sine', 0.1, 0.4]],
                  win: [[260, 900, 0.1, 'sine', 0, 0.5], [340, 1100, 0.1, 'sine', 0.1, 0.5], [420, 1400, 0.12, 'sine', 0.2, 0.5], [520, 1800, 0.16, 'sine', 0.3, 0.5]] },
        kawaii: { label: 'Kawaii', tap: [[1568, 1760, 0.06, 'square', 0, 0.16], [2093, 2093, 0.07, 'square', 0.07, 0.14]],
                  turn: [[1175, 1568, 0.1, 'triangle', 0, 0.4]],
                  win: [[1319, 1319, 0.09, 'square', 0, 0.14], [1568, 1568, 0.09, 'square', 0.1, 0.14], [2093, 2093, 0.09, 'square', 0.2, 0.14], [2637, 2637, 0.22, 'square', 0.3, 0.12]] },
        bells:  { label: 'Temple bells', tap: [[1320, 1320, 0.5, 'sine', 0, 0.3], [2640, 2640, 0.3, 'sine', 0, 0.12]],
                  turn: [[988, 988, 0.7, 'sine', 0, 0.3], [1976, 1976, 0.4, 'sine', 0, 0.1]],
                  win: [[784, 784, 1.1, 'sine', 0, 0.35], [1568, 1568, 0.6, 'sine', 0, 0.12], [1175, 1175, 1.1, 'sine', 0.25, 0.3], [2350, 2350, 0.5, 'sine', 0.25, 0.1]] }
    };
    var actx = null, lastSfx = 0;
    function playSfx(style, kind) {
        var def = SFX[style];
        if (!def || !def[kind]) return;
        var now = Date.now();
        if (kind === 'tap' && now - lastSfx < 70) return;
        lastSfx = now;
        try {
            if (!actx) {
                var AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return;
                actx = new AC();
            }
            if (actx.state === 'suspended') actx.resume();
            var t0 = actx.currentTime + 0.01;
            def[kind].forEach(function (n) {
                var o = actx.createOscillator(), g = actx.createGain();
                var at = t0 + n[4], len = n[2];
                o.type = n[3];
                o.frequency.setValueAtTime(n[0], at);
                if (n[1] !== n[0]) o.frequency.exponentialRampToValueAtTime(n[1], at + len);
                g.gain.setValueAtTime(0.0001, at);
                g.gain.exponentialRampToValueAtTime(0.16 * n[5], at + 0.012);
                g.gain.exponentialRampToValueAtTime(0.0001, at + len);
                o.connect(g); g.connect(actx.destination);
                o.start(at); o.stop(at + len + 0.05);
            });
        } catch (e) {}
    }

    function gamesOn(page) {
        return (page.blocks || []).filter(function (b) { return GAMES[b.t]; }).map(function (b) { return b.id; });
    }

    /* More pieces live in myo-pieces-*.js and register here. */
    function addPiece(t, def, render) {
        DEFS[t] = def;
        R[t] = render;
        if (def.game) GAMES[t] = 1;
    }
    function addCat(key, label, after) {
        if (CATS.some(function (c) { return c[0] === key; })) return;
        var at = after ? CATS.map(function (c) { return c[0]; }).indexOf(after) : -1;
        if (at < 0) CATS.push([key, label]); else CATS.splice(at + 1, 0, [key, label]);
    }

    root.MYO = {
        add: addPiece,
        addCat: addCat,
        util: {
            el: el, svgEl: svgEl, on: on, clamp: clamp, pad: pad, photoBox: photoBox, hiddenNote: hiddenNote,
            burst: burst, vibrate: vibrate, doneOnce: doneOnce, parseDate: parseDate, FONT_STACK: FONT_STACK
        },
        THEMES: THEMES,
        COLOR_KEYS: COLOR_KEYS,
        palette: palette,
        PAIRS: PAIRS,
        FONT_LABELS: [['', 'Gift font'], ['serif', 'Elegant serif'], ['sans', 'Clean sans'], ['hand', 'Handwritten'], ['script', 'Script'], ['display', 'Playfair'], ['round', 'Rounded'], ['mono', 'Mono'], ['slab', 'Slab'], ['brush', 'Brush'], ['marker', 'Marker'], ['elegant', 'Calligraphy'], ['retro', 'Retro'], ['typewriter', 'Typewriter'], ['bold', 'Tall bold'], ['cute', 'Cute'], ['soft', 'Soft'], ['poster', 'Poster'], ['chalk', 'Chalk'], ['neat', 'Neat'], ['calli', 'Signature'], ['comic', 'Comic']],
        TEXT_FONTS: Object.keys(FONT_FAMILY),
        FONT_STACK: FONT_STACK,
        DEFS: DEFS,
        CATS: CATS,
        GAMES: GAMES,
        renderPage: renderPage,
        renderBlock: renderBlock,
        renderFree: renderFree,
        fontsFor: fontsFor,
        loadFonts: loadFonts,
        gamesOn: gamesOn,
        SFX: SFX,
        playSfx: playSfx,
        burst: burst,
        tokens: tokens
    };
})(window);
