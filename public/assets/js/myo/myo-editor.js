/*
 * Make Your Own: the builder. Mounts into one element and edits a payload
 * (see models/MakeYourOwn.php for the shape). The canvas is the real page
 * renderer (myo-core.js) in "edit" mode, so what is arranged here is exactly
 * what the recipient opens.
 *
 *   MYOEditor.mount(el, {
 *     payload, sample, photoUrls: {slot: url}, names: {to, from},
 *     songs: [{key, title, url}],
 *     upload(blob, slot) -> Promise<{url}>, remove(slot) -> Promise,
 *     onChange(payload, names), openPreview(payload, names, pageIndex),
 *     songUploadTarget: '#selector' (optional), mode: 'builder' | 'manage'
 *   })
 */
(function (root) {
    'use strict';

    var MYO = root.MYO, ST = root.MYOStickers;
    var MAX_PAGES = 15, MAX_BLOCKS = 30, MAX_FREE = 40, MAX_SLOTS = 24;
    // /assets/ on this site, for the sample photos the piece previews use.
    var ASSET_BASE = (function () {
        var src = document.currentScript && document.currentScript.src || '';
        var i = src.indexOf('/assets/');
        return i >= 0 ? src.slice(0, i + 8) : '/assets/';
    })();
    var SAMPLE_PHOTOS = [1, 2, 3, 4].map(function (n) { return ASSET_BASE + 'gifts/make-your-own/demo/photo-' + n + '.webp'; });

    /* ------------------------------------------------------------------ */
    /* helpers                                                             */
    /* ------------------------------------------------------------------ */

    function h(tag, attrs, kids) {
        var n = document.createElement(tag);
        if (attrs) Object.keys(attrs).forEach(function (k) {
            var v = attrs[k];
            if (v == null || v === false) return;
            if (k === 'class') n.className = v;
            else if (k === 'text') n.textContent = v;
            else if (k === 'html') n.innerHTML = v;
            else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
            else if (k === 'style') n.style.cssText = v;
            else n.setAttribute(k, v === true ? '' : v);
        });
        (kids || []).forEach(function (c) {
            if (c == null) return;
            if (typeof c === 'string' && c.slice(0, 3) === 'bi:') {
                // "bi:trash3 Delete" = a Bootstrap icon, then the words
                var sp = c.indexOf(' ');
                n.appendChild(ic(sp < 0 ? c.slice(3) : c.slice(3, sp)));
                if (sp > 0) n.appendChild(document.createTextNode(c.slice(sp)));
                return;
            }
            n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
        });
        return n;
    }
    function ic(name) {
        var i = document.createElement('i');
        i.className = 'bi bi-' + name;
        i.setAttribute('aria-hidden', 'true');
        return i;
    }
    function uid(p) { return (p || 'x') + Math.random().toString(36).slice(2, 8); }
    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
    function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }

    var DEVICES = [['phone', 'phone', 'Phone'], ['tab', 'tablet', 'Tablet'], ['desk', 'laptop', 'Desktop'], ['all', 'columns-gap', 'All sizes']];
    var OWN_COLORS = [['bg', 'Page'], ['card', 'Cards'], ['ink', 'Text'], ['accent', 'Accent'], ['accent2', 'Second accent']];
    var FREE_ICONS = { sticker: 'stars', emoji: 'emoji-smile', word: 'chat-square-text', photo: 'image', text: 'fonts' };
    var FREE_LABELS = { sticker: 'Sticker', emoji: 'Emoji', word: 'Word sticker', photo: 'Photo', text: 'Text' };
    // A short line of what a piece says, for the layers list.
    function layerText(o) {
        var keys = ['text', 'title', 'head', 'line', 'q', 'msg', 'body', 'label', 'name', 'caption', 'sub'];
        for (var i = 0; i < keys.length; i++) {
            var v = o[keys[i]];
            if (typeof v === 'string' && v.trim().length > 1) {
                v = v.replace(/\{\{NAME\}\}/g, 'their name').replace(/\{\{SENDER_NAME\}\}/g, 'your name').replace(/\s+/g, ' ').trim();
                return v.length > 42 ? v.slice(0, 40) + '\u2026' : v;
            }
        }
        return o.t === 'sticker' && o.k ? String(o.k).replace(/[-_]/g, ' ') : '';
    }

    var SWATCHES = ['#2B2320', '#FFFFFF', '#C25B6A', '#C9858D', '#E79AA4', '#E8B04B', '#E07A55', '#6E9A6B', '#4E86A2', '#8C76B0', '#A0603A', '#7A6A63'];
    var BG_SWATCHES = ['#FBF5EC', '#FFFFFF', '#F9E6E4', '#FCE6E6', '#FDE9DD', '#FFF4D6', '#EDF1E7', '#E7F0F4', '#F0EBF7', '#EAD9C0', '#1D1A2C', '#5A1424', '#2B2320', '#C9858D', '#8C76B0', '#4E86A2'];
    var GRADIENTS = [['#F9E6E4', '#FBF5EC'], ['#FDE9DD', '#F8CFCF'], ['#F0EBF7', '#E7F0F4'], ['#FFF4D6', '#FDE9DD'], ['#EDF1E7', '#FBF5EC'], ['#1D1A2C', '#5A1424'], ['#2A2640', '#4E86A2'], ['#C9858D', '#E8B04B']];
    var FONT_LABELS = MYO.FONT_LABELS;
    var ANIMS = [['none', 'None'], ['fade', 'Fade in'], ['rise', 'Rise up'], ['pop', 'Pop'], ['float', 'Float'], ['wiggle', 'Wiggle'], ['pulse', 'Pulse'], ['spin', 'Spin'], ['bounce', 'Bounce'], ['swing', 'Swing'], ['heartbeat', 'Heartbeat'], ['sway', 'Sway'], ['glow', 'Glow'], ['tilt', 'Tilt'], ['jelly', 'Jelly'], ['drop', 'Drop in'], ['zoom', 'Zoom in'], ['slideleft', 'Slide from left'], ['slideright', 'Slide from right'], ['flipin', 'Flip in'], ['tada', 'Ta-da'], ['blur', 'Blur in']];

    /* inspector fields per block type */
    var F = {
        name: [['text', 'Their name', 'text', { tok: 1 }], ['sub', 'Line under it', 'text', { tok: 1 }],
            ['deco', 'Decoration', 'seg', { o: [['hearts', 'Hearts'], ['stars', 'Stars'], ['underline', 'Underline'], ['sparkle', 'Glow'], ['none', 'None']] }]],
        heading: [['text', 'Heading', 'text', { tok: 1 }]],
        text: [['text', 'Text', 'area', { tok: 1, rows: 4 }]],
        letter: [['text', 'Your letter', 'area', { tok: 1, rows: 9 }], ['sign', 'Sign-off', 'text', { tok: 1 }],
            ['paper', 'Paper', 'seg', { o: [['lined', 'Lined'], ['plain', 'Plain'], ['grid', 'Grid'], ['blush', 'Blush'], ['kraft', 'Kraft']] }]],
        typewriter: [['text', 'Words that type out', 'area', { tok: 1, rows: 4 }]],
        chat: [['title', 'Chat name', 'text', { tok: 1 }], ['msgs', 'Messages', 'list', { max: 20, item: [['me', '', 'who'], ['text', '', 'text', { tok: 1 }]], blank: { me: false, text: '' }, add: '+ Add a message' }]],
        reasons: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Reasons', 'list', { max: 15, item: 'text', blank: '', add: '+ Add a reason' }]],
        timeline: [['title', 'Title', 'text', { tok: 1 }], ['items', 'Moments', 'list', { max: 10, item: [['date', 'When', 'text'], ['title', 'What', 'text', { tok: 1 }], ['text', 'A line about it', 'text', { tok: 1 }], ['slot', 'Photo (optional)', 'photo']], blank: { date: '', title: '', text: '', slot: -1 }, add: '+ Add a moment' }]],
        quote: [['text', 'Quote', 'area', { tok: 1, rows: 3 }], ['by', 'Who said it', 'text', { tok: 1 }]],
        counter: [['date', 'Since (your special day)', 'date'], ['label', 'Label', 'text', { tok: 1 }], ['unit', 'Show as', 'seg', { o: [['days', 'Days'], ['full', 'Years · months · days']] }]],
        countdown: [['date', 'Counting down to', 'datetime'], ['label', 'Label', 'text', { tok: 1 }], ['done', 'When it arrives, show', 'text', { tok: 1 }]],
        photo: [['slot', 'Photo', 'photo'], ['frame', 'Frame', 'seg', { o: [['polaroid', 'Polaroid'], ['plain', 'Rounded'], ['round', 'Circle'], ['arch', 'Arch'], ['heart', 'Heart'], ['tape', 'Taped'], ['stamp', 'Stamp']] }],
            ['caption', 'Caption', 'text', { tok: 1 }], ['tilt', 'Tilt', 'range', { min: -12, max: 12 }]],
        collage: [['slots', 'Photos (up to 9)', 'photos', { max: 9 }], ['style', 'Layout', 'seg', { o: [['scatter', 'Scattered'], ['grid', 'Grid'], ['row', 'Swipe row']] }], ['caption', 'Caption', 'text', { tok: 1 }]],
        stack: [['slots', 'Photos (up to 12)', 'photos', { max: 12 }], ['captions', 'Captions (in order)', 'list', { max: 12, item: 'text', blank: '', add: '+ Add a caption' }]],
        flip: [['slot', 'Photo on the front', 'photo'], ['back', 'Secret note on the back', 'area', { tok: 1, rows: 3 }], ['hint', 'Hint', 'text']],
        film: [['slots', 'Photos (up to 10)', 'photos', { max: 10 }], ['caption', 'Caption', 'text', { tok: 1 }]],
        drawing: [['slot', 'Your drawing', 'draw'], ['caption', 'Caption', 'text', { tok: 1 }]],
        sticker: [['k', 'Sticker', 'sticker'], ['big', 'Size', 'seg', { o: [['s', 'Small'], ['m', 'Medium'], ['l', 'Big']] }]],
        reveal: [['style', 'What they tap', 'seg', { o: [['gift', 'Gift box'], ['envelope', 'Envelope'], ['heart', 'Heart'], ['egg', 'Egg']] }], ['label', 'Label', 'text', { tok: 1 }],
            ['text', 'Inside (hidden)', 'area', { tok: 1, rows: 3 }], ['slot', 'Photo inside (optional)', 'photo']],
        scratch: [['label', 'Label on the foil', 'text'], ['text', 'Under the foil (hidden)', 'area', { tok: 1, rows: 3 }], ['slot', 'Photo under it (optional)', 'photo']],
        quiz: [['title', 'Title', 'text', { tok: 1 }], ['qs', 'Questions', 'quiz'], ['win', 'Message at the end', 'text', { tok: 1 }]],
        yesno: [['q', 'Your question', 'text', { tok: 1 }], ['yes', '"Yes" button', 'text', { tok: 1 }], ['no', '"No" button (it runs away)', 'text'],
            ['after', 'After they say yes', 'area', { tok: 1, rows: 3 }], ['slot', 'Photo after yes (optional)', 'photo']],
        puzzle: [['slot', 'Puzzle photo', 'photo'], ['grid', 'Difficulty', 'seg', { o: [['3', '3×3 easy'], ['4', '4×4 tricky']] }], ['win', 'When solved', 'text', { tok: 1 }]],
        memory: [['slots', 'Card photos (up to 6)', 'photos', { max: 6 }], ['win', 'When all pairs match', 'text', { tok: 1 }]],
        openwhen: [['items', 'Envelopes', 'list', { max: 8, item: [['label', 'Open when…', 'text', { tok: 1 }], ['text', 'The letter inside', 'area', { tok: 1, rows: 3 }]], blank: { label: 'Open when ', text: '' }, add: '+ Add an envelope' }]],
        jar: [['title', 'Title', 'text', { tok: 1 }], ['notes', 'Notes in the jar', 'list', { max: 20, item: 'text', blank: '', add: '+ Add a note' }]],
        candles: [['count', 'Candles', 'range', { min: 1, max: 9 }], ['label', 'Label', 'text', { tok: 1 }], ['wish', 'The wish (shows after)', 'area', { tok: 1, rows: 3 }]],
        hold: [['label', 'Hint', 'text'], ['text', 'What opens (hidden)', 'area', { tok: 1, rows: 3 }]],
        lovecalc: [['a', 'First name', 'text', { tok: 1 }], ['b', 'Second name', 'text', { tok: 1 }], ['score', 'The score', 'range', { min: 0, max: 100, unit: '%' }], ['text', 'Result line', 'text', { tok: 1 }]],
        divider: [['style', 'Style', 'seg', { o: [['hearts', 'Hearts'], ['stars', 'Stars'], ['vine', 'Vine'], ['line', 'Line'], ['dots', 'Dots']] }]],
        spacer: [['h', 'Height', 'range', { min: 8, max: 240, unit: 'px' }]],
        button: [['label', 'Button text', 'text', { tok: 1 }], ['act', 'It goes to', 'seg', { o: [['next', 'Next page'], ['first', 'First page'], ['replay', 'Play again']] }]]
    };
    var BLOCK_ICONS = {
        name: 'person-heart', heading: 'type-h1', text: 'text-paragraph', letter: 'envelope-paper-heart', typewriter: 'keyboard',
        chat: 'chat-heart', reasons: 'list-ol', timeline: 'signpost-split', quote: 'quote', counter: 'calendar-heart', countdown: 'hourglass-split',
        photo: 'image', collage: 'images', stack: 'stack', flip: 'arrow-repeat', film: 'film', drawing: 'brush', sticker: 'emoji-heart-eyes',
        reveal: 'gift', scratch: 'magic', quiz: 'patch-question', yesno: 'emoji-wink', puzzle: 'puzzle', memory: 'grid-3x3-gap',
        openwhen: 'envelope-heart', jar: 'cup-straw', candles: 'cake2', hold: 'fingerprint', lovecalc: 'calculator',
        divider: 'dash-lg', spacer: 'arrows-vertical', button: 'arrow-right-circle'
    };
    var NO_STYLE = { spacer: 1, divider: 1, sticker: 1 };
    var PHOTO_FIRST = { photo: 'slot', collage: 'slots', stack: 'slots', film: 'slots', flip: 'slot', puzzle: 'slot', memory: 'slots' };

    /* ready-made pages */
    var PAGE_TPL = [
        { key: 'blank', label: 'Blank page', icon: 'file-earmark', make: function () { return { blocks: [], free: [] }; } },
        { key: 'cover', label: 'Cover', icon: 'heart', make: function () {
            return { fx: 'hearts', bg: { kind: 'theme', pat: 'dots' }, blocks: [blk('sticker', { k: 'heart-face', big: 's', anim: 'float' }), blk('name', { anim: 'rise' }), blk('button', { label: 'Open →' })],
                free: [fr('sticker', { k: 'sparkles', x: 16, y: 22, w: 18, r: -8, anim: 'pulse' }), fr('sticker', { k: 'blossom', x: 86, y: 30, w: 16, r: 10 })] };
        } },
        { key: 'letter', label: 'Letter', icon: 'envelope-paper-heart', make: function () { return { blocks: [blk('letter', { anim: 'rise' })], free: [fr('sticker', { k: 'rose', x: 88, y: 16, w: 18, r: 14 })] }; } },
        { key: 'photos', label: 'Photos', icon: 'images', make: function () { return { bg: { kind: 'theme', pat: 'paper' }, blocks: [blk('heading', { text: 'Us, lately' }), blk('collage', { style: 'scatter' }), blk('text', { text: 'My favourite place is next to you.' })], free: [] }; } },
        { key: 'question', label: 'The question', icon: 'question-circle', make: function () { return { fx: 'hearts', blocks: [blk('yesno')], free: [fr('sticker', { k: 'teddy-heart', x: 84, y: 16, w: 20, r: 8, anim: 'float' })] }; } },
        { key: 'game', label: 'Game page', icon: 'controller', make: function () { return { gate: true, bg: { kind: 'gradient', c1: '#f9e6e4', c2: '#fbf5ec', pat: 'none' }, blocks: [blk('heading', { text: 'First, a tiny game' }), blk('scratch'), blk('reveal')], free: [] }; } },
        { key: 'quiz', label: 'Quiz', icon: 'patch-question', make: function () { return { bg: { kind: 'theme', pat: 'grid' }, blocks: [blk('quiz')], free: [] }; } },
        { key: 'openwhen', label: 'Open when…', icon: 'envelope-heart', make: function () { return { blocks: [blk('heading', { text: 'Little letters for later' }), blk('openwhen')], free: [] }; } },
        { key: 'birthday', label: 'Birthday', icon: 'cake2', make: function () { return { fx: 'confetti', blocks: [blk('heading', { text: 'Happy birthday, {{NAME}}!' }), blk('candles'), blk('reasons', { title: 'Things I love about you' })], free: [fr('sticker', { k: 'balloons', x: 86, y: 18, w: 20, anim: 'float' }), fr('sticker', { k: 'party-hat', x: 14, y: 16, w: 14, r: -12 })] }; } },
        { key: 'ending', label: 'Ending', icon: 'stars', make: function () { return { fx: 'sparkles', blocks: [blk('quote', { text: 'Thank you for being you.' }), blk('counter'), blk('button', { label: 'Play again ↺', act: 'replay' })], free: [] }; } },
        { key: 'news', label: 'Front page', icon: 'newspaper', make: function () { return { bg: { kind: 'theme', pat: 'paper' }, valign: 'top', blocks: [blk('newspaper'), blk('stats')], free: [] }; } },
        { key: 'movie', label: 'Movie night', icon: 'film', make: function () { return { bg: { kind: 'solid', c1: '#1d1a2c', pat: 'none' }, blocks: [blk('poster'), blk('credits')], free: [] }; } },
        { key: 'music', label: 'Our songs', icon: 'vinyl', make: function () { return { bg: { kind: 'theme', pat: 'dots' }, blocks: [blk('vinyl'), blk('playlist')], free: [] }; } },
        { key: 'travel', label: 'Our places', icon: 'airplane', make: function () { return { bg: { kind: 'theme', pat: 'grid' }, blocks: [blk('distance'), blk('passport'), blk('mappins')], free: [] }; } },
        { key: 'lock', label: 'Secret page', icon: 'shield-lock', make: function () { return { gate: true, fx: 'sparkles', blocks: [blk('heading', { text: 'Only you know the code' }), blk('passcode')], free: [] }; } },
        { key: 'games2', label: 'Play time', icon: 'controller', make: function () { return { gate: true, bg: { kind: 'gradient', c1: '#f0ebf7', c2: '#fbf5ec', pat: 'none' }, blocks: [blk('heading', { text: 'Play first, then read' }), blk('bubbles'), blk('fortune')], free: [] }; } },
        { key: 'diwali', label: 'Diwali', icon: 'brightness-high', make: function () { return { fx: 'sparkles', bg: { kind: 'gradient', c1: '#5a1424', c2: '#1d1a2c', pat: 'none' }, blocks: [blk('rangoli', { text: 'Shubh Deepavali, {{NAME}}' }), blk('diyas')], free: [] }; } },
        { key: 'desi', label: 'Desi masti', icon: 'cup-hot', make: function () { return { bg: { kind: 'theme', pat: 'stripes' }, blocks: [blk('chaibanao'), blk('golgappa')], free: [] }; } },
        { key: 'wrapped', label: 'Year wrapped', icon: 'collection-play', make: function () { return { blocks: [blk('wrapped'), blk('lockscreen')], free: [] }; } },
        { key: 'cards3d', label: 'Pop-up card', icon: 'envelope-open-heart', make: function () { return { fx: 'hearts', blocks: [blk('popup'), blk('coupons')], free: [] }; } }
    ];

    /* ------------------------------------------------------------------ */
    /* Ready pages by occasion (2026-12-15): 11 occasions x 10 pages.      */
    /* They follow the gift's theme (no fixed colours), so any of the 60   */
    /* themes works with them.                                             */
    /* ------------------------------------------------------------------ */
    var OCCASIONS = [
        { key: 'bday', label: 'Birthday', st: ['cake', 'balloons', 'party-hat', 'popper'], fx: ['balloons', 'confetti'], pat: ['confetti', 'polka', 'checks'],
            cover: ['It is your day. I planned a few things.', 'HAPPY BIRTHDAY', 'Start the party'],
            reasons: ['Why today matters', ['The world got you on this day', 'You make every room louder and kinder', 'You remember everyone else\'s birthday', 'You deserve a full day about you']],
            game: ['cakecut', {}, 'First, cut the cake'], card: ['certificate', { title: 'Birthday Legend Award', reason: 'for turning one year older and somehow even more fun to be around' }],
            rev: ['balloons', {}, 'Pop your birthday balloons'], play: ['spinwheel', { label: 'Spin for your birthday treat', items: ['Cake', 'A long hug', 'Your pick', 'Movie night', 'Ice cream', 'Day off'], text: 'It is yours. Claim it today.' }],
            mem: ['flipcards', { title: 'This year, you were', items: [{ front: 'One', back: 'Brave' }, { front: 'Two', back: 'Funny as ever' }, { front: 'Three', back: 'So kind' }, { front: 'Four', back: 'Stubborn' }, { front: 'Five', back: 'Glowing' }, { front: 'Six', back: 'Mine' }] }, ''],
            letter: ['Happy birthday, {{NAME}}.\n\nI wanted to say this properly, not in a rushed midnight text. You make ordinary days feel like something to look forward to. I hope this year gives back even half of what you give everyone around you.\n\nEat too much cake today. You have earned it.', 'Yours, {{SENDER_NAME}}', 'lined'],
            gift: ['coupons', { items: [{ title: 'Birthday wish, granted', text: 'One wish. No questions asked.' }, { title: 'Dinner on me', text: 'Your pick of place' }, { title: 'One lazy day', text: 'I do all the chores' }] }, 'Your birthday coupons'],
            fin: ['candles', { label: 'Make a wish and blow', wish: 'May it come true before your next birthday.' }] },
        { key: 'love', label: 'Anniversary', st: ['heart-double', 'rose', 'ring', 'love-letter'], fx: ['hearts', 'petals'], pat: ['hearts', 'glow', 'scallop'],
            cover: ['Another year of us. I made you something.', 'HAPPY ANNIVERSARY', 'Open our story'],
            reasons: ['Why I would choose you again', ['You still make me laugh mid-argument', 'You know my order by heart', 'Home is wherever you are', 'You make the boring days soft']],
            game: ['constellation', { text: 'Every night sky has had you in it since the day we met.' }, 'Join our stars'], card: ['receipt', {}],
            rev: ['bouquet', {}, 'A bouquet, built by you'], play: ['slider', {}],
            mem: ['timeline', { title: 'Us, so far', items: [{ date: 'Day one', title: 'We met', text: 'I had no idea what was coming.', slot: -1 }, { date: 'Soon after', title: 'The first long talk', text: 'We lost track of time.', slot: -1 }, { date: 'Today', title: 'Still here', text: 'Still my favourite person.', slot: -1 }] }, ''],
            letter: ['{{NAME}},\n\nAnother year, and I still look for you first in every room. Thank you for the small things: the saved last bite, the texts to check I reached home, the patience on my worst days.\n\nI would choose this again. Every single time.', 'Always yours, {{SENDER_NAME}}', 'blush'],
            gift: ['stampcard', {}, ''], fin: ['yesno', { q: 'Another year with me?', yes: 'Yes, always', no: 'Let me think', after: 'Then it is settled. Happy anniversary.' }] },
        { key: 'propose', label: 'Proposal', st: ['ring', 'heart-sparkle', 'shooting-star', 'crescent'], fx: ['moons', 'dust'], pat: ['stardust', 'moons', 'glow'],
            cover: ['I have a question. It is at the end.', 'FOR YOU ONLY', 'Go on'],
            reasons: ['Why it is you', ['You feel like coming home', 'You make me want to be better', 'I can be silly and quiet with you', 'I cannot picture a future without you in it']],
            game: ['constellation', { label: 'Join the stars first', text: 'That is what you did to my life. You joined the dots.' }, ''], card: ['dictionary', {}],
            rev: ['curtain', { label: 'Tap when you are ready', text: 'Everything before you was a rehearsal.' }, ''], play: ['daisy', {}],
            mem: ['flipcards', { title: 'What I am sure about', items: [{ front: 'One', back: 'You' }, { front: 'Two', back: 'Us' }, { front: 'Three', back: 'This' }] }, ''],
            letter: ['{{NAME}},\n\nI have rewritten this a dozen times. Here is the simple version: life is better with you in it, and I do not want to do any of it without you.\n\nThere is one more page after this. Take a breath first.', 'Nervously yours, {{SENDER_NAME}}', 'plain'],
            gift: ['hold', { label: 'Hold here for a moment', text: 'I have been holding this in for a long time.' }, ''],
            fin: ['yesno', { q: 'Will you be mine, for all of it?', yes: 'Yes!', no: 'No', after: 'You just made me the happiest person alive.' }] },
        { key: 'sorry', label: 'Sorry', st: ['heart', 'daisy', 'envelope', 'cloud'], fx: ['none', 'petals'], pat: ['paper', 'lined', 'dots'],
            cover: ['I owe you an apology. A proper one.', 'I AM SORRY', 'Please read'],
            reasons: ['What I got wrong', ['I did not listen when you needed me to', 'I made it about me', 'I should have said sorry sooner', 'You deserved better from me']],
            game: ['hold', { label: 'Hold here, and I will say it', text: 'I am sorry. No excuses, no "but". Just sorry.' }, ''], card: ['prescription', { doctor: 'For us, from {{SENDER_NAME}}', items: ['One honest talk, whenever you are ready', 'Listening first, replying later', 'No phones at dinner', 'A hug, only if you want one'], note: 'I will follow this. You do not have to do anything.' }],
            rev: ['torch', { label: 'I know it feels dark right now', text: 'I am still here. I am not going anywhere.' }, ''], play: ['faq', { title: 'What you might be thinking', items: [{ q: 'Do you even understand why I am hurt?', a: 'Yes. And I should have understood it without being told.' }, { q: 'Will this happen again?', a: 'I am working on it, not just promising it.' }, { q: 'Do you still care?', a: 'More than I have managed to show.' }] }],
            mem: ['checklist', { title: 'What I will do differently', items: [{ text: 'Listen before I defend myself', done: 'no' }, { text: 'Say sorry the same day', done: 'no' }, { text: 'Show up when I say I will', done: 'no' }] }, ''],
            letter: ['{{NAME}},\n\nI am sorry. I have thought about what happened, and you were right to be upset. I am not writing this to be forgiven quickly. I am writing it so you know I understand.\n\nTake the time you need. I will be here.', '{{SENDER_NAME}}', 'lined'],
            gift: ['coupons', { items: [{ title: 'One honest conversation', text: 'Your time, your place' }, { title: 'One do-over', text: 'Let me try that day again' }, { title: 'Chai and silence', text: 'No talking needed' }] }, 'For whenever you are ready'],
            fin: ['yesno', { q: 'Can we talk?', yes: 'Okay', no: 'Not yet', after: 'Thank you. That is all I wanted.' }] },
        { key: 'miss', label: 'Miss you', st: ['plane', 'moon', 'envelope', 'cloud'], fx: ['rain', 'fireflies'], pat: ['clouds', 'waves', 'stardust'],
            cover: ['From far away, with a lot of missing.', 'I MISS YOU', 'Come closer'],
            reasons: ['What I miss most', ['Your voice when you are sleepy', 'Walking with no plan', 'Stealing food from your plate', 'Just sitting next to you']],
            game: ['catch', { label: 'Catch the hugs I am sending', text: 'That is how many I owe you when we meet.' }, ''], card: ['weather', {}],
            rev: ['lanterns', { items: ['I hope today was kind to you', 'I hope you ate properly', 'I hope you know I am thinking of you'], text: 'Same sky. I checked.' }, 'Wishes, sent your way'], play: ['search', { q: 'how many days until I see {{NAME}}', items: ['how to make time go faster', 'cheap tickets to {{NAME}}', 'is missing someone this much normal', 'yes it is'] }],
            mem: ['openwhen', { items: [{ label: 'Open when you miss me', text: 'I miss you more. Call me, any hour.' }, { label: 'Open when you had a bad day', text: 'Breathe. You have survived every bad day so far.' }, { label: 'Open when you cannot sleep', text: 'Close your eyes. I am saying goodnight right now.' }] }, 'Letters for later'],
            letter: ['{{NAME}},\n\nThe distance is annoying, I will not pretend otherwise. But it has also shown me how much of my day is quietly about you.\n\nWe will be in the same place again soon. Until then, this is me, sitting next to you.', 'Missing you, {{SENDER_NAME}}', 'plain'],
            gift: ['stampcard', { title: 'Days we got through', count: 10, reward: 'Card full. That means I am closer to you than when you started.' }, ''],
            fin: ['quote', { text: 'Distance is just a test of how far love can travel.', by: 'us, apparently' }] },
        { key: 'friend', label: 'Friends', st: ['face-cool', 'pizza', 'gamepad', 'stars-three'], fx: ['confetti', 'balloons'], pat: ['zigzag', 'plus', 'checks'],
            cover: ['A full gift about how annoying you are. Kidding. Mostly.', 'TO MY PERSON', 'Fine, open it'],
            reasons: ['Why you are stuck with me', ['You know too much', 'Nobody else gets my jokes', 'You show up, every time', 'We are too lazy to find new friends']],
            game: ['bingo', {}, ''], card: ['idcard', {}],
            rev: ['poll', { q: 'Who is the funnier one?', items: ['Me, clearly', 'You (lies)', 'We share one brain cell'], win: 2, text: 'The results are in. Makes sense.' }, ''], play: ['truefalse', { title: 'How well do you know us?', items: [{ q: 'We have been late to everything together', a: 'true' }, { q: 'I have never stolen your food', a: 'false' }, { q: 'You are my emergency contact for gossip', a: 'true' }], win: 'Full marks or not, you are stuck with me.' }],
            mem: ['wrapped', {}, ''],
            letter: ['{{NAME}},\n\nWe do not say nice things to each other, so I am writing this once and we never speak of it again. You are the easiest person to be around. Thank you for every dumb plan, every rescue and every voice note.\n\nOkay, that is enough feelings for a year.', 'Your idiot, {{SENDER_NAME}}', 'kraft'],
            gift: ['coupons', { items: [{ title: 'One treat on me', text: 'Momos count' }, { title: 'Free rant session', text: 'I will just nod' }, { title: 'I pick you up', text: 'One time. No questions.' }] }, 'Friendship coupons'],
            fin: ['scoreboard', { title: 'Dumb ideas, all time', sa: '87', sb: '94', note: 'Still undefeated as a team.' }] },
        { key: 'thanks', label: 'Thank you', st: ['flower-yellow', 'sunflower', 'leaf', 'heart'], fx: ['flowers', 'leaves'], pat: ['flowers', 'leaves', 'paper'],
            cover: ['I never said it properly. So here it is.', 'THANK YOU', 'Read it'],
            reasons: ['What you did for me', ['You made time when you had none', 'You believed in me first', 'You never made me feel small for asking', 'You did it without wanting credit']],
            game: ['bouquet', { text: 'These are for you. All of them.' }, 'Flowers, picked for you'], card: ['certificate', { title: 'Certificate of Thanks', reason: 'for kindness, patience and help that changed more than you know' }],
            rev: ['award', { award: 'Kindest Person I Know', text: 'For showing up quietly, again and again.' }, ''], play: ['review', { title: 'Best help I ever got', text: 'Patient, generous and always on time. Never once made me feel like a bother. Would trust again with anything.' }],
            mem: ['stats', { title: 'In numbers', items: [{ n: '100+', label: 'times you helped' }, { n: '0', label: 'times you complained' }, { n: '1', label: 'grateful me' }] }, ''],
            letter: ['Dear {{NAME}},\n\nSome help is so steady that it is easy to forget to say thank you. I did not want to be that person. What you did mattered, and I have not forgotten any of it.\n\nThank you. Truly.', 'With gratitude, {{SENDER_NAME}}', 'plain'],
            gift: ['coupons', { items: [{ title: 'One favour, any size', text: 'Your turn to ask' }, { title: 'Lunch on me', text: 'You choose' }] }, 'My turn now'],
            fin: ['quote', { text: 'Thank you for being the reason I believe good people exist.', by: '{{SENDER_NAME}}' }] },
        { key: 'parents', label: 'Parents', st: ['house', 'flower-white', 'heart', 'chai'], fx: ['flowers', 'petals'], pat: ['scallop', 'paper', 'flowers'],
            cover: ['A small thank you for a very big love.', 'FOR YOU, WITH LOVE', 'Open'],
            reasons: ['What you gave me', ['A home I always want to return to', 'Values I carry everywhere', 'Food that fixes every bad day', 'Love I never had to earn']],
            game: ['bouquet', { items: [{ name: 'Rose', text: 'for your love' }, { name: 'Marigold', text: 'for your blessings' }, { name: 'Jasmine', text: 'for your patience' }], text: 'For you, with all my respect.' }, ''], card: ['recipe', { title: 'Recipe for our home', items: [{ amt: 'Endless', name: 'patience' }, { amt: 'Daily', name: 'home food' }, { amt: 'Many', name: 'sacrifices, never mentioned' }, { amt: 'A lot', name: 'of love' }], method: 'Mix quietly for years. Ask for nothing back. Serves a whole family.' }],
            rev: ['doors', { title: 'What I never said', items: ['Thank you for every school morning', 'I noticed all you gave up', 'I am proud to be yours', 'I will call more often'] }, ''], play: ['faq', { title: 'Things I want you to know', items: [{ q: 'Do I remember what you did?', a: 'Every bit of it.' }, { q: 'Am I doing okay?', a: 'Yes, because of how you raised me.' }, { q: 'Will I come home soon?', a: 'Sooner than you think.' }] }],
            mem: ['timeline', { title: 'Through the years', items: [{ date: 'Childhood', title: 'You held my hand', text: 'On every first day.', slot: -1 }, { date: 'Growing up', title: 'You let me try', text: 'And caught me when I fell.', slot: -1 }, { date: 'Now', title: 'I understand', text: 'How much it took.', slot: -1 }] }, ''],
            letter: ['Dear {{NAME}},\n\nI do not say this enough. Everything good in me started with you. Thank you for the things I noticed and the many I did not.\n\nI hope I make you proud.', 'Your child, {{SENDER_NAME}}', 'plain'],
            gift: ['checklist', { title: 'My promises', items: [{ text: 'Call home more often', done: 'no' }, { text: 'Visit without a reason', done: 'no' }, { text: 'Take care of myself, as you ask', done: 'no' }] }, ''],
            fin: ['quote', { text: 'Whatever I become, I will always be yours first.', by: '{{SENDER_NAME}}' }] },
        { key: 'sibling', label: 'Siblings', st: ['rakhi', 'laddoo', 'face-silly', 'crown'], fx: ['confetti', 'flowers'], pat: ['rangoli', 'checks', 'polka'],
            cover: ['For the one who knows all my secrets and uses them.', 'DEAR TROUBLEMAKER', 'Open, fast'],
            reasons: ['Why you are tolerable', ['You cover for me with the parents', 'You share food, sometimes', 'You fight with me and for me', 'Home is boring without you']],
            game: ['rakhi', {}, 'Tie it first'], card: ['reportcard', { title: 'Sibling Report Card', items: [{ sub: 'Sharing the remote', grade: 'D' }, { sub: 'Keeping secrets', grade: 'A' }, { sub: 'Annoying me', grade: 'A++' }, { sub: 'Being there', grade: 'A+' }], remark: 'Very irritating. Cannot be replaced. Keep.' }],
            rev: ['dice', { label: 'Roll to see what you get from me', items: ['Your favourite sweets', 'One day of no teasing', 'I do your chore', 'A treat, my money', 'The front seat', 'Nothing. Roll again.'] }, ''], play: ['tictactoe', { label: 'Beat me, for once', text: 'Okay, you won. Do not tell anyone.' }],
            mem: ['thisorthat', {}, ''],
            letter: ['{{NAME}},\n\nWe fight over everything and I would still pick you for my team every time. Thank you for being the one person who has seen all of it and stayed.\n\nNow give me my share of the sweets.', 'Your favourite sibling, {{SENDER_NAME}}', 'kraft'],
            gift: ['coupons', { items: [{ title: 'One secret kept', text: 'Even from the parents' }, { title: 'One free treat', text: 'Small size only' }, { title: 'Win one fight', text: 'No arguments' }] }, 'Sibling coupons'],
            fin: ['scoreboard', { title: 'Fights won, lifetime', sa: '412', sb: '413', note: 'Rematch at dinner.' }] },
        { key: 'fest', label: 'Festival', st: ['diya', 'lantern', 'marigold', 'sparkler'], fx: ['lanterns', 'dust'], pat: ['rangoli', 'stardust', 'diamonds'],
            cover: ['Light, sweets and a little love, sent your way.', 'SHUBH DEEPAVALI', 'Light it up'],
            reasons: ['My wishes for you', ['A home full of light and laughter', 'Good news in every month', 'Health for everyone you love', 'Sweets without counting']],
            game: ['diyas', {}, 'Light the diyas'], card: ['receipt', { shop: 'FESTIVAL STORE', items: [{ name: 'Boxes of mithai', price: 'x 5' }, { name: 'Light for your home', price: 'x 108' }, { name: 'Good luck', price: 'UNLIMITED' }, { name: 'My love', price: 'FREE' }], total: 'A VERY HAPPY YEAR', note: 'Delivered with warm wishes.' }],
            rev: ['crackers', { text: 'A sky full of light, just for you. Happy Diwali.' }, ''], play: ['lanterns', {}],
            mem: ['rangoli', { text: 'Shubh Deepavali, {{NAME}}' }, ''],
            letter: ['Dear {{NAME}},\n\nThis festival, I am thinking of you. I hope your home is bright, your plate is full and the people you love are close.\n\nWishing you light, today and all year.', 'With love, {{SENDER_NAME}}', 'kraft'],
            gift: ['spinwheel', { label: 'Spin for your festive gift', items: ['Mithai box', 'A visit soon', 'Dry fruits', 'Your pick', 'Extra laddoo', 'A long call'], text: 'It is on its way.' }, ''],
            fin: ['quote', { text: 'May the light you bring to others come back to you a hundred times.', by: '{{SENDER_NAME}}' }] },
        { key: 'cheer', label: 'Congrats', st: ['trophy', 'medal', 'grad-cap', 'rocket'], fx: ['confetti', 'stars'], pat: ['sparkle', 'rays', 'confetti'],
            cover: ['You did it. I knew you would.', 'CONGRATULATIONS', 'See your award'],
            reasons: ['Why I am not surprised', ['You worked when nobody was watching', 'You did not quit on the bad days', 'You helped others on the way', 'You were always going to get here']],
            game: ['award', { award: 'Hardest Worker I Know' }, ''], card: ['certificate', { title: 'Certificate of Achievement', reason: 'for late nights, early mornings and never giving up on it' }],
            rev: ['loading', { label: 'Your next chapter is loading', steps: ['Packing your hard work', 'Adding confidence', 'Removing self-doubt', 'Almost there'], text: 'Loaded. Go get it. I am cheering the loudest.' }, ''], play: ['slots', { label: 'Luck had nothing to do with it. Pull anyway.', text: 'Jackpot. But you earned this one yourself.' }],
            mem: ['stats', { title: 'What it took', items: [{ n: '100s', label: 'of hours' }, { n: '0', label: 'shortcuts' }, { n: '1', label: 'proud me' }] }, ''],
            letter: ['{{NAME}},\n\nI watched how hard you worked for this. The result is great, but I am prouder of the person who showed up every day to earn it.\n\nCelebrate properly. Then go do the next big thing.', 'Proud of you, {{SENDER_NAME}}', 'plain'],
            gift: ['coupons', { items: [{ title: 'Celebration dinner', text: 'On me, your choice' }, { title: 'One full day off', text: 'You have earned it' }] }, 'To celebrate'],
            fin: ['quote', { text: 'This is not luck. This is you.', by: '{{SENDER_NAME}}' }] }
    ];
    function readyPages() {
        var out = [];
        var CORNERS = [[[14, 20, 18, -10], [86, 30, 16, 10], [85, 150, 18, 6]], [[86, 16, 18, 12], [14, 150, 16, -8]], [[14, 16, 16, -12], [86, 150, 18, 8]], [[85, 18, 17, 10], [15, 28, 14, -8]]];
        var MOVES = ['float', 'bounce', 'sway', 'wiggle', 'swing', 'tilt'];
        OCCASIONS.forEach(function (o) {
            function stick(n) { return CORNERS[n % CORNERS.length].map(function (c, i) { return fr('sticker', { k: o.st[(n + i) % o.st.length], x: c[0], y: c[1], w: c[2], r: c[3], anim: MOVES[(n + i) % MOVES.length] }); }); }
            function head(t, anim) { return t ? [blk('heading', { text: t, anim: anim || 'drop' })] : []; }
            function add(kind, label, icon, make) { out.push({ key: o.key + '-' + kind, occ: o.key, label: label, icon: icon, make: make }); }
            add('cover', o.label + ' cover', 'heart', function () { return { fx: o.fx[0], bg: { kind: 'theme', pat: o.pat[0] }, blocks: [blk('sticker', { k: o.st[0], big: 's', anim: 'bounce' }), blk('name', { sub: o.cover[0], anim: 'drop' }), blk('animtext', { text: o.cover[1], style: 'wave', anim: 'pop' }), blk('button', { label: o.cover[2], anim: 'rise' })], free: stick(0) }; });
            add('reasons', 'Reasons', 'list-stars', function () { return { bg: { kind: 'theme', pat: o.pat[1] }, blocks: head(o.reasons[0], 'slideleft').concat([blk('reasons', { title: '', items: o.reasons[1], anim: 'rise' })]), free: stick(1) }; });
            add('game', 'Game', 'controller', function () { return { gate: true, bg: { kind: 'theme', pat: o.pat[2] }, blocks: head(o.game[2]).concat([blk(o.game[0], Object.assign({ anim: 'pop' }, o.game[1]))]), free: stick(2) }; });
            add('card', 'Fun card', 'card-text', function () { return { bg: { kind: 'theme', pat: o.pat[1] }, blocks: [blk(o.card[0], Object.assign({ anim: 'zoom' }, o.card[1]))], free: stick(3) }; });
            add('reveal', 'Surprise', 'gift', function () { return { bg: { kind: 'theme', pat: 'glow' }, blocks: head(o.rev[2], 'blur').concat([blk(o.rev[0], Object.assign({ anim: 'pop' }, o.rev[1]))]), free: stick(1) }; });
            add('play', 'Play', 'dice-5', function () { return { bg: { kind: 'theme', pat: o.pat[2] }, blocks: [blk(o.play[0], Object.assign({ anim: 'flipin' }, o.play[1]))], free: stick(2) }; });
            add('memories', 'Memories', 'clock-history', function () { return { valign: 'top', bg: { kind: 'theme', pat: o.pat[0] }, blocks: head(o.mem[2]).concat([blk(o.mem[0], Object.assign({ anim: 'rise' }, o.mem[1]))]), free: stick(3) }; });
            add('letter', 'Letter', 'envelope-paper-heart', function () { return { valign: 'top', bg: { kind: 'theme', pat: 'paper' }, blocks: [blk('letter', { text: o.letter[0], sign: o.letter[1], paper: o.letter[2], anim: 'fade' })], free: [fr('sticker', { k: o.st[1], x: 88, y: 14, w: 16, r: 12, anim: 'sway' })] }; });
            add('gift', 'Little gift', 'ticket-perforated', function () { return { bg: { kind: 'theme', pat: o.pat[1] }, blocks: head(o.gift[2], 'slideright').concat([blk(o.gift[0], Object.assign({ anim: 'rise' }, o.gift[1]))]), free: stick(0) }; });
            add('finale', 'Finale', 'stars', function () { return { fx: o.fx[1], bg: { kind: 'theme', pat: 'glow' }, blocks: [blk(o.fin[0], Object.assign({ anim: 'tada' }, o.fin[1])), blk('button', { label: 'Play again', act: 'replay', anim: 'fade' })], free: stick(1) }; });
        });
        return out;
    }
    PAGE_TPL = PAGE_TPL.concat(readyPages());
    var PAGE_CATS = [['', 'Basics']].concat(OCCASIONS.map(function (o) { return [o.key, o.label]; }));

    function blk(t, over) {
        var d = MYO.DEFS[t];
        var b = Object.assign({ id: uid('b'), t: t }, d ? d.make() : {}, over || {});
        return b;
    }
    function fr(t, over) {
        return Object.assign({ id: uid('f'), t: t, k: '', text: '', slot: -1, font: '', color: '', x: 50, y: 60, w: 22, r: 0, z: 0, anim: 'none' }, over || {});
    }
    function newPage(tplKey) {
        var tpl = PAGE_TPL.filter(function (t) { return t.key === tplKey; })[0] || PAGE_TPL[0];
        var p = Object.assign({ id: uid('p'), name: tpl.key === 'blank' ? '' : tpl.label, fx: 'none', gate: false, valign: 'center', bg: { kind: 'theme', c1: '', c2: '', pat: 'none', slot: -1, dim: 30 } }, tpl.make());
        p.bg = Object.assign({ kind: 'theme', c1: '', c2: '', pat: 'none', slot: -1, dim: 30 }, p.bg || {});
        return p;
    }
    function blankPayload() {
        return { v: 1, theme: 'cream', font: 'classic', transition: 'slide', music: 'rf-slow-bloom', sfx: 'soft', colors: {}, intro: { on: true, text: 'I made something just for you.' }, pages: [newPage('blank')] };
    }

    /* ------------------------------------------------------------------ */
    /* the editor                                                          */
    /* ------------------------------------------------------------------ */

    /* Pieces from myo-pieces-*.js bring their own fields and icon. */
    var merged = false;
    function mergePieces() {
        if (merged) return;
        merged = true;
        Object.keys(MYO.DEFS).forEach(function (t) {
            var d = MYO.DEFS[t];
            if (d.fields && !F[t]) F[t] = d.fields;
            if (d.bi && !BLOCK_ICONS[t]) BLOCK_ICONS[t] = d.bi;
            if (d.photoKey && !PHOTO_FIRST[t]) PHOTO_FIRST[t] = d.photoKey;
        });
    }

    function Editor(el, opts) {
        mergePieces();
        this.el = el;
        this.o = opts;
        this.photos = {};
        var self = this;
        Object.keys(opts.photoUrls || {}).forEach(function (k) { if (opts.photoUrls[k]) self.photos[+k] = opts.photoUrls[k]; });
        this.names = { to: (opts.names && opts.names.to) || '', from: (opts.names && opts.names.from) || '' };
        var p = opts.payload && opts.payload.pages && opts.payload.pages.length ? clone(opts.payload) : null;
        this.fresh = !p;
        this.d = p || blankPayload();
        this.pi = 0;
        this.sel = null; // {kind:'b'|'f', id}
        this.hist = [JSON.stringify(this.d)];
        this.hi = 0;
        this.reserved = {};
        this.build();
        this.renderAll();
        if (this.fresh && opts.mode !== 'manage') this.welcome();
    }

    var E = Editor.prototype;

    E.page = function () { return this.d.pages[this.pi]; };
    E.findBlock = function (id) { return (this.page().blocks || []).filter(function (b) { return b.id === id; })[0]; };
    E.findFree = function (id) { return (this.page().free || []).filter(function (f) { return f.id === id; })[0]; };

    /* ---------------- shell ---------------- */

    E.build = function () {
        var self = this;
        this.el.innerHTML = '';
        this.el.classList.add('myoe');

        // names
        this.inTo = h('input', { type: 'text', maxlength: 24, placeholder: 'e.g. Aanya', value: this.names.to, autocomplete: 'off', id: 'myoeTo' });
        this.inFrom = h('input', { type: 'text', maxlength: 24, placeholder: 'e.g. Kabir', value: this.names.from, autocomplete: 'off', id: 'myoeFrom' });
        var onName = debounce(function () { self.names.to = self.inTo.value.trim(); self.names.from = self.inFrom.value.trim(); self.renderCanvas(); self.changed(false); }, 250);
        this.inTo.addEventListener('input', onName);
        this.inFrom.addEventListener('input', onName);

        this.btnUndo = h('button', { type: 'button', class: 'myoe-ic', title: 'Undo', 'aria-label': 'Undo', onclick: function () { self.undo(); } }, ['bi:arrow-counterclockwise']);
        this.btnRedo = h('button', { type: 'button', class: 'myoe-ic', title: 'Redo', 'aria-label': 'Redo', onclick: function () { self.redo(); } }, ['bi:arrow-clockwise']);
        var btnPrev = h('button', { type: 'button', class: 'myoe-btn myoe-btn--dark', onclick: function () { self.preview(); } }, ['bi:play-fill Preview']);
        this.status = h('span', { class: 'myoe-status' });

        var top = h('div', { class: 'myoe-top' }, [
            h('div', { class: 'myoe-names' }, [
                h('label', { class: 'myoe-nf' }, [h('span', { text: 'For' }), this.inTo]),
                h('label', { class: 'myoe-nf' }, [h('span', { text: 'From' }), this.inFrom])
            ]),
            h('div', { class: 'myoe-actions' }, [this.status, this.btnUndo, this.btnRedo, btnPrev])
        ]);

        // pages strip
        this.strip = h('div', { class: 'myoe-strip', role: 'tablist', 'aria-label': 'Pages' });
        this.addPageBtn = h('button', { type: 'button', class: 'myoe-addpage', onclick: function () { self.openPanel('pages'); } }, ['bi:plus-lg Page']);
        var stripWrap = h('div', { class: 'myoe-stripw' }, [this.strip, this.addPageBtn]);

        // canvas
        this.screen = h('div', { class: 'myoe-screen' });
        this.phone = h('div', { class: 'myoe-phone' }, [this.screen]);
        this.pageBar = h('div', { class: 'myoe-pagebar' });

        // side panels (desktop: left column; phone: bottom sheet)
        this.tabs = {};
        this.panels = {};
        var tabDefs = [['add', 'plus-square', 'Add'], ['stickers', 'stars', 'Stickers'], ['pages', 'files', 'Pages'], ['layers', 'layers', 'Layers'], ['page', 'palette', 'Page style'], ['style', 'type', 'Gift style'], ['music', 'music-note-beamed', 'Music & sounds']];
        var tabRow = h('div', { class: 'myoe-tabs', role: 'tablist' });
        tabDefs.forEach(function (t) {
            var b = h('button', { type: 'button', class: 'myoe-tab', 'data-tab': t[0], onclick: function () { self.openPanel(t[0]); } }, [h('span', { class: 'myoe-tab-i' }, ['bi:' + t[1]]), h('span', { text: t[2] })]);
            self.tabs[t[0]] = b;
            tabRow.appendChild(b);
            self.panels[t[0]] = h('div', { class: 'myoe-panel', 'data-panel': t[0], hidden: true });
        });
        this.sheetClose = h('button', { type: 'button', class: 'myoe-sheet-x', 'aria-label': 'Close', onclick: function () { self.closeSheet(); } }, ['bi:x-lg']);
        this.sheetTitle = h('strong', { class: 'myoe-sheet-t' });
        this.side = h('aside', { class: 'myoe-side' }, [
            h('div', { class: 'myoe-sheet-h' }, [h('span', { class: 'myoe-grab' }), this.sheetTitle, this.sheetClose]),
            tabRow
        ].concat(tabDefs.map(function (t) { return self.panels[t[0]]; })));

        this.insp = h('aside', { class: 'myoe-insp' });

        // phone dock
        var dock = h('nav', { class: 'myoe-dock' });
        [['add', 'plus-square', 'Add'], ['stickers', 'stars', 'Stickers'], ['pages', 'files', 'Pages'], ['layers', 'layers', 'Layers'], ['page', 'palette', 'Page'], ['style', 'type', 'Style'], ['music', 'music-note-beamed', 'Music']].forEach(function (t) {
            dock.appendChild(h('button', { type: 'button', 'data-tab': t[0], onclick: function () { self.openPanel(t[0], true); } }, [h('span', { class: 'myoe-dock-i' }, ['bi:' + t[1]]), h('span', { text: t[2] })]));
        });
        this.dock = dock;

        // Desktop screens: see the page on a phone, a tablet, a laptop, or
        // all three at once (the phone stays editable, the others follow).
        this.devBar = h('div', { class: 'myoe-dev', role: 'tablist' });
        DEVICES.forEach(function (d) {
            self.devBar.appendChild(h('button', { type: 'button', 'data-dev': d[0], role: 'tab', onclick: function () {
                if (d[0] === self.dev) return;
                var go = function () { self.setDevice(d[0], true); };
                if (window.dscDeviceMorph) window.dscDeviceMorph(self.el.querySelector('.myoe-phone'), go); else go();
            } }, ['bi:' + d[1] + ' ' + d[2]]));
        });
        this.sizes = h('div', { class: 'myoe-sizes', hidden: true });
        var center = h('div', { class: 'myoe-center' }, [this.devBar, stripWrap, this.phone, this.pageBar, this.sizes]);
        this.main = h('div', { class: 'myoe-main' }, [this.side, center, this.insp]);
        this.el.appendChild(top);
        this.el.appendChild(this.main);
        this.el.appendChild(dock);

        // hidden file input for photo uploads
        this.file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/heic,image/heif', multiple: true, hidden: true });
        this.el.appendChild(this.file);

        var savedDev = 'phone';
        try { savedDev = localStorage.getItem('myoe-dev') || 'phone'; } catch (e) {}
        this.setDevice(savedDev, false);

        this.buildAdd();
        this.buildStickers();
        this.buildPagesPanel();
        this.buildStyle();
        this.buildMusic();

        // canvas events
        this.bindCanvas();

        document.addEventListener('keydown', function (e) {
            if (!self.el.isConnected) return;
            var tag = (e.target && e.target.tagName) || '';
            var typing = /INPUT|TEXTAREA|SELECT/.test(tag);
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); if (e.shiftKey) self.redo(); else self.undo(); }
            if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && self.sel) { e.preventDefault(); self.removeSel(); }
            if (e.key === 'Escape') { self.select(null); self.closeSheet(); }
        });
        window.addEventListener('resize', debounce(function () { self.placeToolbar(); }, 100));
        // While the builder is on screen, the site's sticky pay bar and chat
        // bubble step aside so they never cover the dock or the canvas.
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (en) {
                document.documentElement.classList.toggle('myoe-inview', en[0].isIntersecting);
            }, { threshold: 0.2 }).observe(this.el);
        }
        this.openPanel(window.matchMedia('(max-width: 979px)').matches ? null : 'add');
    };

    E.isPhone = function () { return window.matchMedia('(max-width: 979px)').matches; };

    E.setDevice = function (dev, save) {
        if (!DEVICES.some(function (d) { return d[0] === dev; })) dev = 'phone';
        this.dev = dev;
        this.el.classList.toggle('is-desk', dev === 'desk');
        this.el.classList.toggle('is-tab', dev === 'tab');
        this.el.classList.toggle('is-all', dev === 'all');
        Array.prototype.forEach.call(this.devBar.children, function (b) { b.classList.toggle('is-on', b.getAttribute('data-dev') === dev); });
        if (save) { try { localStorage.setItem('myoe-dev', dev); } catch (e) {} }
        this.sizes.hidden = dev !== 'all';
        if (dev === 'all') this.renderSizes(); else this.sizes.innerHTML = '';
        var self = this;
        setTimeout(function () { self.placeToolbar(); }, 60);
    };

    /* "All sizes": the page as it looks on a tablet and a laptop, scaled down */
    E.renderSizes = function () {
        if (this.dev !== 'all' || this.isPhone() || !this.d) return;
        var self = this, box = this.sizes;
        (this._sizeViews || []).forEach(function (v) { v.destroy(); });
        this._sizeViews = [];
        box.innerHTML = '';
        [['tablet', 'Tablet', 768, 1024], ['laptop', 'Laptop', 1280, 800]].forEach(function (s) {
            var view;
            try {
                view = MYO.renderPage(self.page(), { mode: 'edit', payload: self.d, names: self.names, photo: self.photoFn(), eager: true });
            } catch (e) { return; }
            self._sizeViews.push(view);
            view.el.classList.add('is-on', 'is-edit');
            var inner = h('div', { class: 'myoe-size-in', style: 'width:' + s[2] + 'px;height:' + s[3] + 'px' }, [view.el]);
            var vp = h('div', { class: 'myoe-size-vp' }, [inner]);
            var card = h('figure', { class: 'myoe-size myoe-size--' + s[0] }, [
                vp, h('figcaption', {}, ['bi:' + s[0] + ' ' + s[1] + ' \u00b7 ' + s[2] + ' px'])
            ]);
            box.appendChild(card);
            var fit = function () {
                var w = vp.clientWidth;
                if (!w) return;
                var k = w / s[2];
                inner.style.transform = 'scale(' + k + ')';
                vp.style.height = Math.round(s[3] * k) + 'px';
            };
            fit();
            requestAnimationFrame(fit);
        });
    };

    E.openPanel = function (key, fromDock) {
        var self = this;
        Object.keys(this.panels).forEach(function (k) {
            self.panels[k].hidden = k !== key;
            self.tabs[k].classList.toggle('is-on', k === key);
        });
        Array.prototype.forEach.call(this.dock.children, function (b) { b.classList.toggle('is-on', b.dataset.tab === key); });
        if (!key) return;
        if (key === 'page') this.fillPagePanel();
        if (key === 'pages') this.fillPagesPanel();
        if (key === 'layers') this.fillLayers();
        this.sheetTitle.textContent = this.tabs[key].textContent.trim();
        if (this.isPhone()) {
            this.closeInsp();
            this.side.classList.add('is-open');
            document.documentElement.classList.add('myoe-sheet-on');
        }
    };
    E.closeSheet = function () {
        this.side.classList.remove('is-open');
        this.insp.classList.remove('is-open');
        document.documentElement.classList.remove('myoe-sheet-on');
        Array.prototype.forEach.call(this.dock.children, function (b) { b.classList.remove('is-on'); });
    };
    E.closeInsp = function () { this.insp.classList.remove('is-open'); };

    /* ---------------- state changes ---------------- */

    E.changed = function (hist) {
        var self = this;
        if (hist !== false) this.pushHist();
        if (this.o.onChange) {
            clearTimeout(this._saveT);
            this.setStatus('Saving…');
            this._saveT = setTimeout(function () {
                var r = self.o.onChange(self.d, self.names);
                if (r && r.then) r.then(function () { self.setStatus('Saved ✓'); }, function () { self.setStatus('Not saved, retrying…'); });
                else self.setStatus('Saved ✓');
            }, 800);
        }
    };
    E.setStatus = function (t) { this.status.textContent = t; };

    E.pushHist = debounce(function () {
        var snap = JSON.stringify(this.d);
        if (snap === this.hist[this.hi]) return;
        this.hist = this.hist.slice(0, this.hi + 1);
        this.hist.push(snap);
        if (this.hist.length > 80) this.hist.shift();
        this.hi = this.hist.length - 1;
        this.paintUndo();
    }, 450);

    E.paintUndo = function () {
        this.btnUndo.disabled = this.hi <= 0;
        this.btnRedo.disabled = this.hi >= this.hist.length - 1;
    };
    E.undo = function () {
        if (this.hi <= 0) return;
        this.hi--;
        this.d = JSON.parse(this.hist[this.hi]);
        this.afterJump();
    };
    E.redo = function () {
        if (this.hi >= this.hist.length - 1) return;
        this.hi++;
        this.d = JSON.parse(this.hist[this.hi]);
        this.afterJump();
    };
    E.afterJump = function () {
        this.pi = clamp(this.pi, 0, this.d.pages.length - 1);
        this.sel = null;
        this.renderAll();
        this.paintUndo();
        this.changed(false);
    };

    E.renderAll = function () {
        this.renderStrip();
        this.renderCanvas();
        this.renderInsp();
        this.paintStyle();
        this.paintMusic();
        this.paintUndo();
        if (!this.panels.page.hidden) this.fillPagePanel();
        if (!this.panels.pages.hidden) this.fillPagesPanel();
    };

    /* ---------------- pages strip ---------------- */

    E.renderStrip = function () {
        var self = this;
        this.strip.innerHTML = '';
        this.d.pages.forEach(function (p, i) {
            var chip = h('button', { type: 'button', class: 'myoe-chip' + (i === self.pi ? ' is-on' : ''), role: 'tab', 'aria-selected': i === self.pi ? 'true' : 'false', 'data-i': i },
                [h('b', { text: String(i + 1) }), h('span', { text: p.name || (p.blocks[0] ? (MYO.DEFS[p.blocks[0].t] || {}).label || 'Page' : 'Blank') })]);
            self.strip.appendChild(chip);
        });
        this.addPageBtn.disabled = this.d.pages.length >= MAX_PAGES;
        var cur = this.strip.children[this.pi];
        if (cur && cur.scrollIntoView) { try { cur.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} }
        this.renderPageBar();
        this.bindStripDrag();
    };

    E.bindStripDrag = function () {
        var self = this;
        if (this._stripBound) return;
        this._stripBound = true;
        var drag = null;
        this.strip.addEventListener('pointerdown', function (e) {
            var chip = e.target.closest('.myoe-chip');
            if (!chip) return;
            drag = { chip: chip, i: +chip.dataset.i, x: e.clientX, moved: false, id: e.pointerId };
        });
        this.strip.addEventListener('pointermove', function (e) {
            if (!drag) return;
            var dx = e.clientX - drag.x;
            if (!drag.moved && Math.abs(dx) > 10) {
                drag.moved = true;
                try { self.strip.setPointerCapture(drag.id); } catch (x) {}
                drag.chip.classList.add('is-drag');
            }
            if (drag.moved) drag.chip.style.transform = 'translateX(' + dx + 'px)';
        });
        function end(e) {
            if (!drag) return;
            var d = drag;
            drag = null;
            if (!d.moved) { self.goPage(d.i); return; }
            d.chip.classList.remove('is-drag');
            d.chip.style.transform = '';
            var chips = Array.prototype.slice.call(self.strip.children);
            var to = d.i;
            chips.forEach(function (c, i) {
                var r = c.getBoundingClientRect();
                if (e.clientX > r.left + r.width / 2) to = i >= d.i ? i : i + 1;
            });
            if (e.clientX < chips[0].getBoundingClientRect().left + 10) to = 0;
            to = clamp(to, 0, self.d.pages.length - 1);
            if (to !== d.i) self.movePage(d.i, to);
        }
        this.strip.addEventListener('pointerup', end);
        this.strip.addEventListener('pointercancel', function () { if (drag) { drag.chip.classList.remove('is-drag'); drag.chip.style.transform = ''; } drag = null; });
    };

    E.renderPageBar = function () {
        var self = this, n = this.d.pages.length;
        this.pageBar.innerHTML = '';
        this.pageBar.appendChild(h('button', { type: 'button', class: 'myoe-ic', title: 'Previous page', disabled: this.pi === 0, onclick: function () { self.goPage(self.pi - 1); } }, ['bi:chevron-left']));
        this.pageBar.appendChild(h('span', { class: 'myoe-pagenum', text: 'Page ' + (this.pi + 1) + ' of ' + n }));
        this.pageBar.appendChild(h('button', { type: 'button', class: 'myoe-ic', title: 'Next page', disabled: this.pi >= n - 1, onclick: function () { self.goPage(self.pi + 1); } }, ['bi:chevron-right']));
        this.pageBar.appendChild(h('span', { class: 'myoe-sep' }));
        this.pageBar.appendChild(h('button', { type: 'button', class: 'myoe-ic', title: 'Move page left', disabled: this.pi === 0, onclick: function () { self.movePage(self.pi, self.pi - 1); } }, ['bi:arrow-bar-left']));
        this.pageBar.appendChild(h('button', { type: 'button', class: 'myoe-ic', title: 'Move page right', disabled: this.pi >= n - 1, onclick: function () { self.movePage(self.pi, self.pi + 1); } }, ['bi:arrow-bar-right']));
        this.pageBar.appendChild(h('button', { type: 'button', class: 'myoe-ic', title: 'Duplicate page', disabled: n >= MAX_PAGES, onclick: function () { self.dupPage(); } }, ['bi:copy']));
        this.pageBar.appendChild(h('button', { type: 'button', class: 'myoe-ic myoe-ic--danger', title: 'Delete page', disabled: n <= 1, onclick: function () { self.delPage(); } }, ['bi:trash3']));
    };

    E.goPage = function (i) {
        if (i < 0 || i >= this.d.pages.length) return;
        this.pi = i;
        this.sel = null;
        this.renderStrip();
        this.renderCanvas();
        this.renderInsp();
        if (!this.panels.page.hidden) this.fillPagePanel();
        if (!this.panels.pages.hidden) this.fillPagesPanel();
    };
    E.movePage = function (from, to) {
        var p = this.d.pages.splice(from, 1)[0];
        this.d.pages.splice(to, 0, p);
        this.pi = to;
        this.renderStrip(); this.renderCanvas();
        this.changed();
    };
    E.addPage = function (tpl) {
        if (this.d.pages.length >= MAX_PAGES) { this.toast('A gift can have up to ' + MAX_PAGES + ' pages.'); return; }
        var p = newPage(tpl);
        this.d.pages.splice(this.pi + 1, 0, p);
        this.pi++;
        this.sel = null;
        this.renderAll();
        this.changed();
        if (this.isPhone()) this.closeSheet();
        this.toast('Page added');
    };
    E.dupPage = function () {
        if (this.d.pages.length >= MAX_PAGES) return;
        var p = clone(this.page());
        p.id = uid('p');
        p.blocks.forEach(function (b) { b.id = uid('b'); });
        p.free.forEach(function (f) { f.id = uid('f'); });
        if (p.name) p.name = (p.name + ' copy').slice(0, 30);
        this.d.pages.splice(this.pi + 1, 0, p);
        this.pi++;
        this.renderAll();
        this.changed();
    };
    E.delPage = function () {
        if (this.d.pages.length <= 1) return;
        var p = this.page();
        if ((p.blocks.length || p.free.length) && !confirm('Delete page ' + (this.pi + 1) + ' and everything on it?')) return;
        this.d.pages.splice(this.pi, 1);
        this.pi = Math.max(0, this.pi - 1);
        this.sel = null;
        this.renderAll();
        this.changed();
    };

    /* ---------------- canvas ---------------- */

    E.photoFn = function () {
        var self = this;
        return function (slot) { return self.photos[slot] || ''; };
    };

    E.renderCanvas = function () {
        var keepScroll = this.view ? this.view.scroller.scrollTop : 0;
        var samePage = this.view && this._viewPage === this.page().id;
        if (this.view) this.view.destroy();
        this.screen.innerHTML = '';
        MYO.loadFonts(MYO.fontsFor(this.d));
        this.view = MYO.renderPage(this.page(), {
            mode: 'edit', payload: this.d, names: this.names, photo: this.photoFn(), eager: true
        });
        this._viewPage = this.page().id;
        this.view.el.classList.add('is-on', 'is-edit');
        this.screen.appendChild(this.view.el);
        if (samePage) this.view.scroller.scrollTop = keepScroll;
        var empty = !this.page().blocks.length && !this.page().free.length;
        if (empty) {
            var self = this;
            this.view.flow.appendChild(h('div', { class: 'myoe-empty' }, [
                h('div', { class: 'myoe-empty-i' }, ['bi:stars']),
                h('strong', { text: 'A blank page' }),
                h('p', { text: 'Add words, photos, stickers, a drawing or a little game.' }),
                h('div', { class: 'myoe-empty-b' }, [
                    h('button', { type: 'button', class: 'myoe-btn', onclick: function () { self.openPanel('add', true); } }, ['bi:plus-lg Add something']),
                    h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost', onclick: function () { self.openPanel('stickers', true); } }, ['bi:stars Stickers'])
                ])
            ]));
        }
        this.paintSel();
        if (!this.panels.layers.hidden) this.fillLayers();
        if (this.dev === 'all') {
            var me = this;
            if (!this._sizesLater) this._sizesLater = debounce(function () { me.renderSizes(); }, 350);
            this._sizesLater();
        }
    };

    E.paintSel = function () {
        var self = this;
        if (!this.view) return;
        Array.prototype.forEach.call(this.view.el.querySelectorAll('.is-sel'), function (n) { n.classList.remove('is-sel'); });
        // the resize handle lives inside the sticker, so drop old ones too (a stale one crashed on a null selection)
        Array.prototype.forEach.call(this.view.el.querySelectorAll('.myoe-handle'), function (n) { n.remove(); });
        if (this.tb) { this.tb.remove(); this.tb = null; }
        if (!this.sel) return;
        var node = this.view.el.querySelector((this.sel.kind === 'b' ? '.myo-b' : '.myo-free-i') + '[data-id="' + this.sel.id + '"]');
        if (!node) { this.sel = null; return; }
        node.classList.add('is-sel');
        var tb = h('div', { class: 'myoe-tb' });
        if (this.sel.kind === 'b') {
            var grip = h('button', { type: 'button', class: 'myoe-tb-b myoe-grip', title: 'Drag to move', 'aria-label': 'Drag to move' }, ['bi:grip-vertical']);
            tb.appendChild(grip);
            tb.appendChild(h('button', { type: 'button', class: 'myoe-tb-b', title: 'Move up', onclick: function () { self.moveBlock(-1); } }, ['bi:arrow-up']));
            tb.appendChild(h('button', { type: 'button', class: 'myoe-tb-b', title: 'Move down', onclick: function () { self.moveBlock(1); } }, ['bi:arrow-down']));
            this.bindBlockDrag(grip, node);
        } else {
            tb.appendChild(h('button', { type: 'button', class: 'myoe-tb-b', title: 'Bring to front', onclick: function () { self.layer(1); } }, ['bi:front']));
            tb.appendChild(h('button', { type: 'button', class: 'myoe-tb-b', title: 'Send to back', onclick: function () { self.layer(-1); } }, ['bi:back']));
            var rs = h('span', { class: 'myoe-handle', title: 'Drag to resize and turn' });
            node.appendChild(rs);
            this.bindHandle(rs, node);
        }
        tb.appendChild(h('button', { type: 'button', class: 'myoe-tb-b', title: 'Edit', onclick: function () { self.showInsp(); } }, ['bi:pencil']));
        tb.appendChild(h('button', { type: 'button', class: 'myoe-tb-b', title: 'Duplicate', onclick: function () { self.dupSel(); } }, ['bi:copy']));
        tb.appendChild(h('button', { type: 'button', class: 'myoe-tb-b myoe-tb-del', title: 'Delete', onclick: function () { self.removeSel(); } }, ['bi:trash3']));
        this.tb = tb;
        this.view.sheet.appendChild(tb);
        this.placeToolbar();
    };

    E.placeToolbar = function () {
        if (!this.tb || !this.sel || !this.view) return;
        var node = this.view.el.querySelector('.is-sel');
        if (!node) return;
        var sr = this.view.sheet.getBoundingClientRect(), nr = node.getBoundingClientRect();
        var top = nr.top - sr.top - this.tb.offsetHeight - 10;
        if (top < 4) top = nr.bottom - sr.top + 10;
        var left = nr.left - sr.left + nr.width / 2 - this.tb.offsetWidth / 2;
        left = clamp(left, 4, sr.width - this.tb.offsetWidth - 4);
        this.tb.style.top = top + 'px';
        this.tb.style.left = left + 'px';
    };

    E.select = function (sel, openInsp) {
        this.sel = sel;
        this.paintSel();
        this.renderInsp();
        if (!this.panels.layers.hidden) this.fillLayers();
        if (sel && openInsp) this.showInsp();
        if (!sel && this.isPhone()) this.closeInsp();
    };
    E.showInsp = function () {
        if (this.isPhone()) {
            this.side.classList.remove('is-open');
            this.insp.classList.add('is-open');
            document.documentElement.classList.add('myoe-sheet-on');
        }
    };

    E.bindCanvas = function () {
        var self = this;
        // tap = select; a second tap on a selected photo/drawing opens its picker
        this.screen.addEventListener('click', function (e) {
            if (self._justDragged) { self._justDragged = false; return; }
            if (e.target.closest('.myoe-tb, .myoe-empty, .myoe-handle')) return;
            var b = e.target.closest('.myo-b');
            var f = e.target.closest('.myo-free-i');
            if (f) return; // handled on pointerup
            if (b) {
                var id = b.dataset.id;
                var already = self.sel && self.sel.kind === 'b' && self.sel.id === id;
                self.select({ kind: 'b', id: id }, true);
                if (already) self.quickAction(self.findBlock(id));
                return;
            }
            self.select(null);
            if (!self.isPhone()) self.openPanel('page');
        });
        // free items: drag, pinch, rotate
        var pts = {}, g = null;
        this.screen.addEventListener('pointerdown', function (e) {
            var f = e.target.closest('.myo-free-i');
            if (!f || e.target.closest('.myoe-handle, .myoe-tb')) return;
            e.preventDefault();
            var item = self.findFree(f.dataset.id);
            if (!item) return;
            if (!self.sel || self.sel.id !== item.id) self.select({ kind: 'f', id: item.id }, false);
            f = self.view.el.querySelector('.myo-free-i[data-id="' + item.id + '"]');
            try { self.screen.setPointerCapture(e.pointerId); } catch (x) {}
            pts[e.pointerId] = { x: e.clientX, y: e.clientY };
            var ids = Object.keys(pts);
            var W = self.view.sheet.getBoundingClientRect().width;
            g = { item: item, node: f, W: W, x0: item.x, y0: item.y, w0: item.w, r0: item.r, start: clone(pts), moved: false, two: ids.length === 2 };
        });
        this.screen.addEventListener('pointermove', function (e) {
            if (!g || !pts[e.pointerId]) return;
            pts[e.pointerId] = { x: e.clientX, y: e.clientY };
            var ids = Object.keys(pts);
            var it = g.item;
            if (ids.length >= 2 && g.start[ids[0]] && g.start[ids[1]]) {
                var a0 = g.start[ids[0]], b0 = g.start[ids[1]], a1 = pts[ids[0]], b1 = pts[ids[1]];
                var d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1, d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
                var ang0 = Math.atan2(b0.y - a0.y, b0.x - a0.x), ang1 = Math.atan2(b1.y - a1.y, b1.x - a1.x);
                it.w = clamp(g.w0 * d1 / d0, 4, 130);
                it.r = Math.round(((g.r0 + (ang1 - ang0) * 180 / Math.PI) + 540) % 360 - 180);
                g.moved = true;
            } else if (ids.length === 1 && !g.two) {
                var s = g.start[ids[0]] || pts[ids[0]];
                var dx = pts[ids[0]].x - s.x, dy = pts[ids[0]].y - s.y;
                if (!g.moved && Math.hypot(dx, dy) < 4) return;
                g.moved = true;
                it.x = clamp(g.x0 + dx / g.W * 100, -30, 130);
                it.y = clamp(g.y0 + dy / g.W * 100, -30, 600);
            }
            self.paintFree(g.node, it);
        });
        function up(e) {
            if (!pts[e.pointerId]) return;
            delete pts[e.pointerId];
            if (!g) return;
            if (Object.keys(pts).length === 0) {
                var moved = g.moved, it = g.item;
                g = null;
                it.x = Math.round(it.x * 10) / 10; it.y = Math.round(it.y * 10) / 10; it.w = Math.round(it.w * 10) / 10;
                if (moved) { self._justDragged = true; self.changed(); self.placeToolbar(); self.renderInsp(); }
                else self.showInsp();
            } else {
                // one finger left after a pinch: restart the move from here
                g.start = clone(pts); g.x0 = g.item.x; g.y0 = g.item.y; g.w0 = g.item.w; g.r0 = g.item.r; g.two = true;
            }
        }
        this.screen.addEventListener('pointerup', up);
        this.screen.addEventListener('pointercancel', up);
        // desktop: ctrl/trackpad wheel resizes the selected sticker
        this.screen.addEventListener('wheel', function (e) {
            if (!self.sel || self.sel.kind !== 'f' || !e.ctrlKey) return;
            e.preventDefault();
            var it = self.findFree(self.sel.id);
            if (!it) return;
            it.w = clamp(it.w * (e.deltaY < 0 ? 1.05 : 0.95), 4, 130);
            self.paintFree(self.view.el.querySelector('.myo-free-i[data-id="' + it.id + '"]'), it);
            self.changed();
        }, { passive: false });
        this.screen.addEventListener('scroll', function () { self.placeToolbar(); }, true);
    };

    E.paintFree = function (node, it) {
        if (!node) return;
        node.style.setProperty('--x', it.x);
        node.style.setProperty('--y', it.y);
        node.style.setProperty('--w', it.w);
        node.style.setProperty('--r', it.r + 'deg');
        this.placeToolbar();
    };

    E.bindHandle = function (handle, node) {
        var self = this;
        handle.addEventListener('pointerdown', function (e) {
            e.preventDefault(); e.stopPropagation();
            var it = self.sel && self.sel.kind === 'f' ? self.findFree(self.sel.id) : null;
            if (!it || it.id !== node.dataset.id) return;
            var nr = node.getBoundingClientRect();
            var cx = nr.left + nr.width / 2, cy = nr.top + nr.height / 2;
            var d0 = Math.hypot(e.clientX - cx, e.clientY - cy) || 1, a0 = Math.atan2(e.clientY - cy, e.clientX - cx);
            var w0 = it.w, r0 = it.r;
            try { handle.setPointerCapture(e.pointerId); } catch (x) {}
            function mv(ev) {
                var d1 = Math.hypot(ev.clientX - cx, ev.clientY - cy), a1 = Math.atan2(ev.clientY - cy, ev.clientX - cx);
                it.w = clamp(w0 * d1 / d0, 4, 130);
                it.r = Math.round(((r0 + (a1 - a0) * 180 / Math.PI) + 540) % 360 - 180);
                if (Math.abs(it.r) < 3) it.r = 0;
                self.paintFree(node, it);
            }
            function upH() {
                handle.removeEventListener('pointermove', mv);
                handle.removeEventListener('pointerup', upH);
                handle.removeEventListener('pointercancel', upH);
                it.w = Math.round(it.w * 10) / 10;
                self._justDragged = true;
                self.changed();
                self.renderInsp();
            }
            handle.addEventListener('pointermove', mv);
            handle.addEventListener('pointerup', upH);
            handle.addEventListener('pointercancel', upH);
        });
    };

    E.bindBlockDrag = function (grip, node) {
        var self = this;
        grip.addEventListener('pointerdown', function (e) {
            e.preventDefault(); e.stopPropagation();
            if (!self.sel) return;
            var blocks = self.page().blocks, id = self.sel.id;
            var from = blocks.findIndex(function (b) { return b.id === id; });
            var nodes = Array.prototype.slice.call(self.view.flow.querySelectorAll(':scope > .myo-b'));
            var y0 = e.clientY, scroller = self.view.scroller, s0 = scroller.scrollTop;
            node.classList.add('is-dragging');
            if (self.tb) self.tb.style.visibility = 'hidden';
            try { grip.setPointerCapture(e.pointerId); } catch (x) {}
            var to = from, raf = 0, lastY = e.clientY;
            function edgeScroll() {
                var r = scroller.getBoundingClientRect();
                if (lastY < r.top + 50) scroller.scrollTop -= 8;
                else if (lastY > r.bottom - 50) scroller.scrollTop += 8;
                place();
                raf = requestAnimationFrame(edgeScroll);
            }
            function place() {
                var dy = lastY - y0 + (scroller.scrollTop - s0);
                node.style.transform = 'translateY(' + dy + 'px)';
                var mid = node.getBoundingClientRect().top + node.offsetHeight / 2;
                to = 0;
                nodes.forEach(function (n, i) {
                    if (n === node) return;
                    var r = n.getBoundingClientRect();
                    if (mid > r.top + r.height / 2) to = i < from ? i + 1 : i;
                });
                to = clamp(to, 0, nodes.length - 1);
                nodes.forEach(function (n, i) {
                    if (n === node) return;
                    var shift = 0, gap = node.offsetHeight + 18;
                    if (from < to && i > from && i <= to) shift = -gap;
                    if (from > to && i >= to && i < from) shift = gap;
                    n.style.transform = shift ? 'translateY(' + shift + 'px)' : '';
                });
            }
            raf = requestAnimationFrame(edgeScroll);
            function mv(ev) { lastY = ev.clientY; }
            function upD() {
                cancelAnimationFrame(raf);
                grip.removeEventListener('pointermove', mv);
                grip.removeEventListener('pointerup', upD);
                grip.removeEventListener('pointercancel', upD);
                nodes.forEach(function (n) { n.style.transform = ''; });
                node.classList.remove('is-dragging');
                if (to !== from) {
                    var b = blocks.splice(from, 1)[0];
                    blocks.splice(to, 0, b);
                    self.changed();
                }
                self.renderCanvas();
            }
            grip.addEventListener('pointermove', mv);
            grip.addEventListener('pointerup', upD);
            grip.addEventListener('pointercancel', upD);
        });
    };

    E.moveBlock = function (dir) {
        var blocks = this.page().blocks, id = this.sel.id;
        var i = blocks.findIndex(function (b) { return b.id === id; });
        var j = i + dir;
        if (j < 0 || j >= blocks.length) return;
        var b = blocks.splice(i, 1)[0];
        blocks.splice(j, 0, b);
        this.renderCanvas();
        this.changed();
        var node = this.view.el.querySelector('.is-sel');
        if (node && node.scrollIntoView) node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    E.layer = function (dir) {
        var it = this.findFree(this.sel.id);
        if (!it) return;
        var zs = this.page().free.map(function (f) { return f.z || 0; });
        it.z = clamp(dir > 0 ? Math.max.apply(null, zs) + 1 : Math.min.apply(null, zs) - 1, 0, 99);
        if (dir < 0 && it.z === 0) this.page().free.forEach(function (f) { if (f !== it) f.z = clamp((f.z || 0) + 1, 0, 99); });
        this.renderCanvas();
        this.changed();
    };
    E.dupSel = function () {
        var pg = this.page();
        if (this.sel.kind === 'b') {
            if (pg.blocks.length >= MAX_BLOCKS) { this.toast('Up to ' + MAX_BLOCKS + ' pieces on one page.'); return; }
            var i = pg.blocks.findIndex(function (b) { return b.id === this.sel.id; }, this);
            var c = clone(pg.blocks[i]); c.id = uid('b');
            pg.blocks.splice(i + 1, 0, c);
            this.sel = { kind: 'b', id: c.id };
        } else {
            if (pg.free.length >= MAX_FREE) { this.toast('Up to ' + MAX_FREE + ' stickers on one page.'); return; }
            var f = clone(this.findFree(this.sel.id)); f.id = uid('f'); f.x = clamp(f.x + 6, -30, 130); f.y += 6;
            pg.free.push(f);
            this.sel = { kind: 'f', id: f.id };
        }
        this.renderCanvas(); this.renderInsp();
        this.changed();
    };
    E.removeSel = function () {
        if (!this.sel) return;
        var pg = this.page(), id = this.sel.id;
        if (this.sel.kind === 'b') pg.blocks = pg.blocks.filter(function (b) { return b.id !== id; });
        else pg.free = pg.free.filter(function (f) { return f.id !== id; });
        this.sel = null;
        this.renderCanvas(); this.renderInsp(); this.renderStrip();
        if (this.isPhone()) this.closeInsp();
        this.changed();
    };

    E.quickAction = function (b) {
        if (!b) return;
        if (b.t === 'drawing') { this.drawFor(b); return; }
        if (PHOTO_FIRST[b.t]) {
            var k = PHOTO_FIRST[b.t];
            var photos = this.photos;
            var empty = k === 'slot' ? !(b.slot >= 0 && photos[b.slot]) : !(b.slots || []).some(function (s) { return photos[s]; });
            if (empty) this.pickPhotos(b, k, k === 'slots' ? (F[b.t].filter(function (f) { return f[0] === 'slots'; })[0][3].max) : 1);
        }
    };

    /* ---------------- adding things ---------------- */

    E.addBlock = function (t) {
        var pg = this.page();
        if (pg.blocks.length >= MAX_BLOCKS) { this.toast('Up to ' + MAX_BLOCKS + ' pieces on one page. Add a new page?'); return; }
        var b = blk(t);
        var at = pg.blocks.length;
        if (this.sel && this.sel.kind === 'b') {
            var i = pg.blocks.findIndex(function (x) { return x.id === this.sel.id; }, this);
            if (i >= 0) at = i + 1;
        }
        pg.blocks.splice(at, 0, b);
        this.sel = { kind: 'b', id: b.id };
        this.renderCanvas();
        this.renderInsp();
        this.renderStrip();
        this.changed();
        var node = this.view.el.querySelector('.is-sel');
        if (node && node.scrollIntoView) node.scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (this.isPhone()) this.showInsp();
        var self = this;
        setTimeout(function () { self.placeToolbar(); }, 350);
        if (t === 'drawing') this.drawFor(b);
        else if (PHOTO_FIRST[t]) this.quickAction(b);
    };

    E.visibleY = function () {
        var sc = this.view.scroller, W = this.view.sheet.getBoundingClientRect().width || 360;
        return (sc.scrollTop + sc.clientHeight * 0.45) / W * 100;
    };

    E.addFree = function (t, over) {
        var pg = this.page();
        if (pg.free.length >= MAX_FREE) { this.toast('Up to ' + MAX_FREE + ' stickers on one page.'); return null; }
        var zs = pg.free.map(function (f) { return f.z || 0; });
        var it = fr(t, Object.assign({ x: 50 + (Math.random() * 30 - 15), y: this.visibleY() + (Math.random() * 20 - 10), w: t === 'word' ? 40 : (t === 'text' ? 60 : (t === 'photo' ? 38 : 24)), r: Math.round(Math.random() * 16 - 8), z: clamp((zs.length ? Math.max.apply(null, zs) : 0) + 1, 0, 99) }, over || {}));
        it.x = Math.round(it.x); it.y = Math.round(it.y);
        pg.free.push(it);
        this.sel = { kind: 'f', id: it.id };
        this.renderCanvas();
        this.renderInsp();
        this.changed();
        if (this.isPhone()) this.closeSheet();
        return it;
    };

    /* ---------------- the piece picker: live previews, search, chips ---------------- */

    var RECENT_KEY = 'myoe-recent';
    function recentList() { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter(function (t) { return MYO.DEFS[t]; }); } catch (e) { return []; } }
    function pushRecent(t) {
        try {
            var r = recentList().filter(function (x) { return x !== t; });
            r.unshift(t);
            localStorage.setItem(RECENT_KEY, JSON.stringify(r.slice(0, 8)));
        } catch (e) {}
    }
    var fontsAll = false;

    /* A block filled with sample photos so its preview looks like the real thing. */
    function previewBlock(t) {
        var d = MYO.DEFS[t];
        var b = Object.assign({ id: 'pv-' + t, t: t }, d.make(), d.demo ? d.demo() : {});
        var n = 0;
        if (b.slot === -1 && (d.photoKey === 'slot' || /^(photo|flip|puzzle|frame|kenburns|hotspots|poster|magazine|newspaper|postcard|lockscreen)$/.test(t))) b.slot = n++ % 4;
        if (Array.isArray(b.slots) && !b.slots.length) b.slots = [0, 1, 2, 3];
        (b.items || []).forEach(function (it, i) { if (it && typeof it === 'object' && it.slot === -1) it.slot = i % 4; });
        if (t === 'counter' || t === 'countdown') b.date = b.date || '2023-02-14';
        if (t === 'drawing') b.slot = 1;
        return b;
    }

    E.piecePreview = function (t, box) {
        if (box.dataset.done) return;
        box.dataset.done = '1';
        if (!fontsAll) { fontsAll = true; MYO.loadFonts(MYO.TEXT_FONTS); }
        var page = { id: 'pv', name: '', fx: 'none', gate: false, valign: 'center', bg: { kind: 'theme', pat: 'none' }, blocks: [previewBlock(t)], free: [] };
        var view;
        try {
            view = MYO.renderPage(page, {
                mode: 'edit', payload: { theme: this.d.theme, font: this.d.font, colors: this.d.colors, pages: [] },
                names: { to: this.names.to || 'Aanya', from: this.names.from || 'Kabir' },
                photo: function (slot) { return slot >= 0 ? SAMPLE_PHOTOS[slot % SAMPLE_PHOTOS.length] : ''; },
                eager: false
            });
        } catch (e) { return; }
        view.el.classList.add('is-on', 'is-pv');
        var inner = h('div', { class: 'myoe-pv-in' });
        inner.appendChild(view.el);
        box.appendChild(inner);
        var fit = function () { var w = box.clientWidth; if (w) inner.style.transform = 'scale(' + (w / 340) + ')'; };
        fit();
        requestAnimationFrame(fit);
    };

    E.buildAdd = function () {
        var self = this, p = this.panels.add;
        var total = Object.keys(MYO.DEFS).length;
        var search = h('input', { type: 'search', class: 'myoe-search-in', placeholder: 'Search ' + total + ' pieces: chai, quiz, photo…', 'aria-label': 'Search pieces' });
        var searchBox = h('label', { class: 'myoe-search' }, [ic('search'), search]);
        var chips = h('div', { class: 'myoe-chips myoe-pchips' });
        var body = h('div', { class: 'myoe-pbody' });
        p.appendChild(searchBox);
        p.appendChild(chips);
        p.appendChild(body);
        var cat = 'all', q = '';
        var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
            en.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); self.piecePreview(x.target.dataset.t, x.target); } });
        }, { root: null, rootMargin: '200px' }) : null;

        var cats = [['all', 'All']].concat(MYO.CATS);
        cats.forEach(function (c) {
            var count = c[0] === 'all' ? total : Object.keys(MYO.DEFS).filter(function (t) { return MYO.DEFS[t].cat === c[0]; }).length + (c[0] === 'draw' ? 1 : 0);
            chips.appendChild(h('button', { type: 'button', class: 'myoe-chip' + (c[0] === 'all' ? ' is-on' : ''), 'data-cat': c[0], onclick: function () {
                cat = c[0];
                Array.prototype.forEach.call(chips.children, function (x) { x.classList.toggle('is-on', x.dataset.cat === cat); });
                paint();
                body.scrollTop = 0;
            } }, [c[1] + ' ', h('small', { text: String(count) })]));
        });

        function card(t) {
            var d = MYO.DEFS[t];
            var pv = h('span', { class: 'myoe-pv', 'data-t': t });
            var b = h('button', { type: 'button', class: 'myoe-pcard', title: d.label, onclick: function () { pushRecent(t); self.addBlock(t); } }, [
                pv,
                h('span', { class: 'myoe-pcard-t' }, [h('i', { class: 'bi bi-' + (BLOCK_ICONS[t] || 'plus'), 'aria-hidden': 'true' }), ' ' + d.label]),
                h('span', { class: 'myoe-pcard-d', text: d.desc })
            ]);
            if (io) io.observe(pv); else setTimeout(function () { self.piecePreview(t, pv); }, 0);
            return b;
        }
        function match(t) {
            if (!q) return true;
            var d = MYO.DEFS[t];
            return (d.label + ' ' + d.desc + ' ' + t + ' ' + d.cat).toLowerCase().indexOf(q) >= 0;
        }
        function section(title, list, extra) {
            if (!list.length && !extra) return;
            body.appendChild(h('h4', { class: 'myoe-h', text: title }));
            var grid = h('div', { class: 'myoe-plib' });
            list.forEach(function (t) { grid.appendChild(card(t)); });
            if (extra) grid.appendChild(extra);
            body.appendChild(grid);
        }
        function stickersCard() {
            return h('button', { type: 'button', class: 'myoe-pcard myoe-pcard--stk', onclick: function () { self.openPanel('stickers', true); } }, [
                h('span', { class: 'myoe-pv myoe-pv--stk' }, ['bi:stars']),
                h('span', { class: 'myoe-pcard-t', text: 'Stickers' }),
                h('span', { class: 'myoe-pcard-d', text: '90+ stickers you can drag, pinch and turn' })
            ]);
        }
        function paint() {
            body.innerHTML = '';
            var all = Object.keys(MYO.DEFS);
            if (cat === 'all' && !q) {
                var rec = recentList();
                if (rec.length) section('Recent', rec);
            }
            var shown = 0;
            MYO.CATS.forEach(function (c) {
                if (cat !== 'all' && cat !== c[0]) return;
                var list = all.filter(function (t) { return MYO.DEFS[t].cat === c[0] && match(t); });
                var extra = c[0] === 'draw' && (!q || 'stickers'.indexOf(q) >= 0) ? stickersCard() : null;
                shown += list.length;
                section(c[1], list, extra);
            });
            if (!shown && q) body.appendChild(h('p', { class: 'myoe-hint', text: 'Nothing called "' + q + '" yet. Try "photo", "game" or "letter".' }));
        }
        var t0 = 0;
        search.addEventListener('input', function () {
            clearTimeout(t0);
            t0 = setTimeout(function () {
                q = search.value.trim().toLowerCase();
                // a search looks through every piece, whatever chip was on
                if (q && cat !== 'all') { cat = 'all'; Array.prototype.forEach.call(chips.children, function (x) { x.classList.toggle('is-on', x.dataset.cat === 'all'); }); }
                paint();
            }, 120);
        });
        paint();
    };

    E.buildStickers = function () {
        var self = this, p = this.panels.stickers;
        var cats = MYO_STK_CATS();
        var chips = h('div', { class: 'myoe-chips' });
        var grid = h('div', { class: 'myoe-stkgrid' });
        function show(cat) {
            Array.prototype.forEach.call(chips.children, function (c) { c.classList.toggle('is-on', c.dataset.cat === cat); });
            grid.innerHTML = '';
            grid.className = 'myoe-stkgrid' + (cat === 'emoji' ? ' is-emoji' : '') + (cat === 'words' ? ' is-words' : '');
            if (cat === 'emoji') {
                ST.emoji.forEach(function (em) {
                    grid.appendChild(h('button', { type: 'button', class: 'myoe-stk', title: em, onclick: function () { self.addFree('emoji', { text: em, w: 16 }); } }, [h('span', { class: 'myo-emoji', text: em })]));
                });
            } else if (cat === 'words') {
                ST.wordPresets.forEach(function (wp) {
                    var b = h('button', { type: 'button', class: 'myoe-stk myoe-stk--word', title: wp[0], onclick: function () { self.addFree('word', { text: wp[0], k: wp[1], color: wp[2].toLowerCase() }); } });
                    b.innerHTML = ST.word(wp[0], wp[1], wp[2]);
                    grid.appendChild(b);
                });
            } else if (cat === 'more') {
                grid.appendChild(h('button', { type: 'button', class: 'myoe-card', onclick: function () { self.addFree('text', { text: 'Write here', font: 'hand', color: '' }); self.showInsp(); } }, [h('span', { class: 'myoe-card-i' }, ['bi:fonts']), h('span', { class: 'myoe-card-t', text: 'Floating text' }), h('span', { class: 'myoe-card-d', text: 'Words you can place anywhere' })]));
                grid.appendChild(h('button', { type: 'button', class: 'myoe-card', onclick: function () { var it = self.addFree('photo', { w: 40 }); if (it) self.pickPhotos(it, 'slot', 1); } }, [h('span', { class: 'myoe-card-i' }, ['bi:image']), h('span', { class: 'myoe-card-t', text: 'Photo sticker' }), h('span', { class: 'myoe-card-d', text: 'A little polaroid you can move' })]));
            } else {
                (ST.byCat[cat] || []).forEach(function (k) {
                    var b = h('button', { type: 'button', class: 'myoe-stk', title: ST.all[k].label, 'aria-label': ST.all[k].label, onclick: function () { self.addFree('sticker', { k: k }); } });
                    b.innerHTML = ST.svg(k);
                    grid.appendChild(b);
                });
            }
        }
        cats.forEach(function (c) { chips.appendChild(h('button', { type: 'button', class: 'myoe-chipf', 'data-cat': c[0], onclick: function () { show(c[0]); } }, [c[1]])); });
        p.appendChild(h('p', { class: 'myoe-hint', text: 'Tap to add. On the page: drag to move, pinch (or the corner dot) to resize and turn.' }));
        p.appendChild(chips);
        p.appendChild(grid);
        show('love');
    };
    function MYO_STK_CATS() { return ST.cats.concat([['words', 'Word stickers'], ['emoji', 'Emoji'], ['more', 'Text & photo']]); }

    /* ---------------- pages panel ---------------- */

    E.buildPagesPanel = function () { /* filled on open */ };
    E.pagePreview = function (tpl, box) {
        if (!fontsAll) { fontsAll = true; MYO.loadFonts(MYO.TEXT_FONTS); }
        var page = newPage(tpl.key);
        page.blocks = page.blocks.map(function (b) { var pb = previewBlock(b.t); return Object.assign(pb, b, { slot: b.slot === -1 && pb.slot >= 0 ? pb.slot : b.slot, slots: b.slots && b.slots.length ? b.slots : pb.slots }); });
        var view;
        try {
            view = MYO.renderPage(page, {
                mode: 'edit', payload: { theme: this.d.theme, font: this.d.font, colors: this.d.colors, pages: [] },
                names: { to: this.names.to || 'Aanya', from: this.names.from || 'Kabir' },
                photo: function (slot) { return slot >= 0 ? SAMPLE_PHOTOS[slot % SAMPLE_PHOTOS.length] : ''; }
            });
        } catch (e) { return; }
        view.el.classList.add('is-on', 'is-pv');
        var inner = h('div', { class: 'myoe-pv-in myoe-pv-in--page' });
        inner.appendChild(view.el);
        box.appendChild(inner);
        var fit = function () { var w = box.clientWidth; if (w) inner.style.transform = 'scale(' + (w / 360) + ')'; };
        fit(); requestAnimationFrame(fit);
    };
    E.fillPagesPanel = function () {
        var self = this, p = this.panels.pages;
        p.innerHTML = '';
        p.appendChild(h('h4', { class: 'myoe-h', text: 'Add a page after page ' + (this.pi + 1) }));
        var cat = this.pageCat || '';
        var chips = h('div', { class: 'myoe-chips' });
        PAGE_CATS.forEach(function (c) {
            chips.appendChild(h('button', { type: 'button', class: 'myoe-chipf' + (c[0] === cat ? ' is-on' : ''), onclick: function () { self.pageCat = c[0]; var x = chips.scrollLeft; self.fillPagesPanel(); var n = self.panels.pages.querySelector('.myoe-chips'); if (n) n.scrollLeft = x; } }, [c[1]]));
        });
        p.appendChild(chips);
        var grid = h('div', { class: 'myoe-plib myoe-plib--pages' });
        PAGE_TPL.filter(function (t) { return (t.occ || '') === cat; }).forEach(function (t) {
            var pv = h('span', { class: 'myoe-pv myoe-pv--page' });
            grid.appendChild(h('button', { type: 'button', class: 'myoe-pcard myoe-pcard--page', disabled: self.d.pages.length >= MAX_PAGES, onclick: function () { self.addPage(t.key); } }, [
                pv, h('span', { class: 'myoe-pcard-t' }, [h('i', { class: 'bi bi-' + t.icon, 'aria-hidden': 'true' }), ' ' + t.label])
            ]));
            setTimeout(function () { self.pagePreview(t, pv); }, 0);
        });
        p.appendChild(grid);
        p.appendChild(h('h4', { class: 'myoe-h', text: 'Your pages (' + this.d.pages.length + '/' + MAX_PAGES + ')' }));
        var list = h('div', { class: 'myoe-plist' });
        this.d.pages.forEach(function (pg, i) {
            list.appendChild(h('div', { class: 'myoe-prow' + (i === self.pi ? ' is-on' : '') }, [
                h('button', { type: 'button', class: 'myoe-prow-n', onclick: function () { self.goPage(i); if (self.isPhone()) self.closeSheet(); } }, [h('b', { text: String(i + 1) }), ' ' + (pg.name || 'Page ' + (i + 1)) + ' · ' + pg.blocks.length + ' pieces']),
                h('button', { type: 'button', class: 'myoe-ic', title: 'Move up', disabled: i === 0, onclick: function () { self.movePage(i, i - 1); self.fillPagesPanel(); } }, ['bi:arrow-up']),
                h('button', { type: 'button', class: 'myoe-ic', title: 'Move down', disabled: i === self.d.pages.length - 1, onclick: function () { self.movePage(i, i + 1); self.fillPagesPanel(); } }, ['bi:arrow-down'])
            ]));
        });
        p.appendChild(list);
        p.appendChild(h('p', { class: 'myoe-hint', text: 'Tip: drag the page chips above the phone to reorder.' }));
    };

    /* ---------------- page style panel ---------------- */

    E.fillPagePanel = function () {
        var self = this, p = this.panels.page, pg = this.page();
        p.innerHTML = '';
        p.appendChild(field('Page name (only you see it)', input('text', pg.name || '', function (v) { pg.name = v.slice(0, 30); self.renderStrip(); self.changed(); }, { maxlength: 30, placeholder: 'e.g. Cover' })));

        var bg = pg.bg;
        p.appendChild(field('Background', seg([['theme', 'Gift colour'], ['solid', 'Colour'], ['gradient', 'Gradient'], ['photo', 'Photo']], bg.kind, function (v) {
            bg.kind = v;
            if (v === 'solid' && !bg.c1) bg.c1 = '#f9e6e4';
            if (v === 'gradient' && !bg.c1) { bg.c1 = GRADIENTS[0][0]; bg.c2 = GRADIENTS[0][1]; }
            self.renderCanvas(); self.changed(); self.fillPagePanel();
            if (v === 'photo' && !(bg.slot >= 0 && self.photos[bg.slot])) self.pickPhotos(bg, 'slot', 1, true);
        })));
        if (bg.kind === 'solid') p.appendChild(swatches(BG_SWATCHES, bg.c1, function (c) { bg.c1 = c; self.renderCanvas(); self.changed(); }, true));
        if (bg.kind === 'gradient') {
            var gr = h('div', { class: 'myoe-swatches' });
            GRADIENTS.forEach(function (g) {
                gr.appendChild(h('button', { type: 'button', class: 'myoe-sw myoe-sw--g' + (bg.c1 === g[0] && bg.c2 === g[1] ? ' is-on' : ''), style: 'background:linear-gradient(160deg,' + g[0] + ',' + g[1] + ')', onclick: function () { bg.c1 = g[0]; bg.c2 = g[1]; self.renderCanvas(); self.changed(); self.fillPagePanel(); } }));
            });
            p.appendChild(gr);
            p.appendChild(h('div', { class: 'myoe-row2' }, [
                field('From', colorIn(bg.c1, function (c) { bg.c1 = c; self.renderCanvas(); self.changed(); })),
                field('To', colorIn(bg.c2 || bg.c1, function (c) { bg.c2 = c; self.renderCanvas(); self.changed(); }))
            ]));
        }
        if (bg.kind === 'photo') {
            p.appendChild(this.photoField(bg, 'slot', 'Background photo', true));
            p.appendChild(field('Darken photo', range(bg.dim == null ? 30 : bg.dim, 0, 80, function (v) { bg.dim = v; self.renderCanvas(); self.changed(); }, '%')));
        }
        p.appendChild(field('Pattern', seg([['none', 'None'], ['dots', 'Dots'], ['grid', 'Grid'], ['hearts', 'Hearts'], ['stars', 'Stars'], ['stripes', 'Stripes'], ['paper', 'Paper'], ['polka', 'Polka'], ['checks', 'Gingham'], ['pinstripe', 'Pinstripe'], ['diagonal', 'Diagonal'], ['lined', 'Notebook'], ['graph', 'Graph paper'], ['plaid', 'Plaid'], ['rays', 'Sun rays'], ['bokeh', 'Bokeh'], ['glow', 'Soft glow'], ['scallop', 'Scallops'], ['stardust', 'Stardust'], ['waves', 'Waves'], ['zigzag', 'Zigzag'], ['confetti', 'Confetti'], ['clouds', 'Clouds'], ['moons', 'Moons'], ['flowers', 'Flowers'], ['leaves', 'Leaves'], ['sparkle', 'Sparkle'], ['triangles', 'Triangles'], ['honeycomb', 'Honeycomb'], ['plus', 'Plus signs'], ['bubbles', 'Bubbles'], ['diamonds', 'Diamonds'], ['rangoli', 'Rangoli'], ['notes', 'Music notes'], ['kisses', 'XOXO']], bg.pat || 'none', function (v) { bg.pat = v; self.renderCanvas(); self.changed(); })));
        p.appendChild(field('Falling effect', seg([['none', 'None'], ['hearts', 'Hearts'], ['petals', 'Petals'], ['confetti', 'Confetti'], ['stars', 'Stars'], ['sparkles', 'Sparkles'], ['snow', 'Snow'], ['bubbles', 'Bubbles'], ['lanterns', 'Lanterns'], ['fireflies', 'Fireflies'], ['balloons', 'Balloons'], ['notes', 'Music notes'], ['leaves', 'Leaves'], ['rain', 'Rain'], ['moons', 'Moons'], ['diamonds', 'Diamonds'], ['kisses', 'XOXO'], ['flowers', 'Flowers'], ['clover', 'Clover'], ['crowns', 'Crowns'], ['dust', 'Gold dust']], pg.fx || 'none', function (v) { pg.fx = v; self.renderCanvas(); self.changed(); })));
        p.appendChild(field('Place things', seg([['center', 'In the middle'], ['top', 'From the top']], pg.valign || 'center', function (v) { pg.valign = v; self.renderCanvas(); self.changed(); })));
        var hasGame = MYO.gamesOn(pg).length > 0;
        p.appendChild(toggle('Lock this page until its games are played', !!pg.gate, function (v) { pg.gate = v; self.changed(); }, hasGame ? 'They can only go next after finishing the games here.' : 'Add a little game to this page to use the lock.'));
        p.appendChild(h('div', { class: 'myoe-row-btns' }, [
            h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost', onclick: function () { self.dupPage(); } }, ['bi:copy Duplicate page']),
            h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost myoe-btn--danger', disabled: this.d.pages.length <= 1, onclick: function () { self.delPage(); } }, ['bi:trash3 Delete page'])
        ]));
    };

    /* ---------------- layers panel ---------------- */

    E.fillLayers = function () {
        var self = this, p = this.panels.layers, pg = this.page();
        var keep = p.scrollTop;
        p.innerHTML = '';
        p.appendChild(h('p', { class: 'myoe-hint', text: 'Everything on page ' + (this.pi + 1) + '. Tap one to select it, use the arrows to change the order.' }));

        p.appendChild(h('h4', { class: 'myoe-h', text: 'Pieces \u00b7 top to bottom (' + pg.blocks.length + ')' }));
        var list = h('div', { class: 'myoe-layers' });
        pg.blocks.forEach(function (b, i) {
            var d = MYO.DEFS[b.t] || {};
            list.appendChild(self.layerRow({ kind: 'b', id: b.id }, BLOCK_ICONS[b.t] || 'square', d.label || b.t, layerText(b), [
                ['arrow-up', 'Move up', i === 0, function () { self.sel = { kind: 'b', id: b.id }; self.moveBlock(-1); }],
                ['arrow-down', 'Move down', i === pg.blocks.length - 1, function () { self.sel = { kind: 'b', id: b.id }; self.moveBlock(1); }]
            ]));
        });
        if (!pg.blocks.length) list.appendChild(h('p', { class: 'myoe-layers-none', text: 'No pieces yet.' }));
        p.appendChild(list);

        // Stickers and free items, the one in front first.
        var free = pg.free.map(function (f, i) { return { f: f, i: i }; })
            .sort(function (a, b) { return ((b.f.z || 0) - (a.f.z || 0)) || (b.i - a.i); });
        p.appendChild(h('h4', { class: 'myoe-h', text: 'Stickers \u00b7 front to back (' + free.length + ')' }));
        var list2 = h('div', { class: 'myoe-layers' });
        free.forEach(function (it, n) {
            var f = it.f;
            list2.appendChild(self.layerRow({ kind: 'f', id: f.id }, FREE_ICONS[f.t] || 'stars', FREE_LABELS[f.t] || 'Sticker', f.t === 'sticker' ? (f.k || '').replace(/[-_]/g, ' ') : layerText(f), [
                ['front', 'Bring to front', n === 0, function () { self.sel = { kind: 'f', id: f.id }; self.layer(1); }],
                ['back', 'Send to back', n === free.length - 1, function () { self.sel = { kind: 'f', id: f.id }; self.layer(-1); }]
            ]));
        });
        if (!free.length) list2.appendChild(h('p', { class: 'myoe-layers-none', text: 'No stickers on this page.' }));
        p.appendChild(list2);
        p.scrollTop = keep;
    };
    E.layerRow = function (sel, icon, label, sub, moves) {
        var self = this;
        var on = this.sel && this.sel.kind === sel.kind && this.sel.id === sel.id;
        var acts = h('span', { class: 'myoe-layer-a' });
        moves.forEach(function (m) {
            acts.appendChild(h('button', { type: 'button', class: 'myoe-ic', title: m[1], 'aria-label': m[1], disabled: m[2], onclick: function (e) { e.stopPropagation(); m[3](); } }, ['bi:' + m[0]]));
        });
        acts.appendChild(h('button', { type: 'button', class: 'myoe-ic', title: 'Edit', 'aria-label': 'Edit', onclick: function (e) { e.stopPropagation(); self.pickLayer(sel, true); } }, ['bi:pencil']));
        acts.appendChild(h('button', { type: 'button', class: 'myoe-ic myoe-layer-del', title: 'Delete', 'aria-label': 'Delete', onclick: function (e) { e.stopPropagation(); self.sel = sel; self.removeSel(); } }, ['bi:trash3']));
        return h('div', { class: 'myoe-layer' + (on ? ' is-on' : ''), role: 'button', tabindex: 0, onclick: function () { self.pickLayer(sel, false); } }, [
            h('span', { class: 'myoe-layer-i' }, ['bi:' + icon]),
            h('span', { class: 'myoe-layer-t' }, [h('b', { text: label }), sub ? h('small', { text: sub }) : null]),
            acts
        ]);
    };
    E.pickLayer = function (sel, edit) {
        if (this.isPhone()) this.closeSheet();
        this.select(sel, edit);
        var node = this.view && this.view.el.querySelector('.is-sel');
        if (node && node.scrollIntoView) { try { node.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
        var self = this;
        setTimeout(function () { self.placeToolbar(); }, 360);
    };

    /* ---------------- gift style panel ---------------- */

    E.buildStyle = function () {
        var self = this, p = this.panels.style;
        this.themeGrid = h('div', { class: 'myoe-themes' });
        Object.keys(MYO.THEMES).forEach(function (k) {
            var t = MYO.THEMES[k];
            self.themeGrid.appendChild(h('button', { type: 'button', class: 'myoe-theme', 'data-k': k, onclick: function () { self.d.theme = k; self.d.colors = {}; self.renderCanvas(); self.paintStyle(); self.changed(); } }, [
                h('span', { class: 'myoe-theme-sw', style: 'background:' + t.bg + ';box-shadow:inset -14px 0 0 ' + t.accent + ',inset -22px 0 0 ' + t.accent2 }),
                h('span', { text: t.label })
            ]));
        });
        p.appendChild(h('h4', { class: 'myoe-h', text: 'Colours' }));
        p.appendChild(this.themeGrid);
        p.appendChild(h('h4', { class: 'myoe-h', text: 'Your colours' }));
        p.appendChild(h('p', { class: 'myoe-hint', text: 'Start from a theme above, then change any colour you like.' }));
        this.ownColors = h('div', { class: 'myoe-owncol' });
        var redraw = debounce(function () { self.renderCanvas(); }, 120);
        this.colorIns = {};
        this._paintCols = debounce(function () { self.paintStyle(); }, 200);
        OWN_COLORS.forEach(function (c) {
            var ci = h('input', { type: 'color', class: 'myoe-owncol-in', 'aria-label': c[1] });
            ci.addEventListener('input', function () {
                self.d.colors = self.d.colors || {};
                self.d.colors[c[0]] = ci.value.toLowerCase();
                ci.parentNode.classList.add('is-own');
                self.resetColors.hidden = false;
                redraw();
                self._paintCols();
                self.changed();
            });
            self.colorIns[c[0]] = ci;
            self.ownColors.appendChild(h('label', { class: 'myoe-owncol-c' }, [ci, h('span', { text: c[1] })]));
        });
        p.appendChild(this.ownColors);
        this.resetColors = h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost myoe-owncol-reset', onclick: function () {
            self.d.colors = {}; self.renderCanvas(); self.paintStyle(); self.changed();
        } }, ['bi:arrow-counterclockwise Back to the theme colours']);
        p.appendChild(this.resetColors);
        this.fontGrid = h('div', { class: 'myoe-fonts' });
        Object.keys(MYO.PAIRS).forEach(function (k) {
            var pr = MYO.PAIRS[k];
            self.fontGrid.appendChild(h('button', { type: 'button', class: 'myoe-font', 'data-k': k, onclick: function () { self.d.font = k; self.renderCanvas(); self.paintStyle(); self.changed(); } }, [
                h('span', { class: 'myoe-font-a', style: 'font-family:' + MYO.FONT_STACK[pr.head], text: 'Aa' }),
                h('span', { text: pr.label })
            ]));
        });
        MYO.loadFonts(MYO.TEXT_FONTS);
        p.appendChild(h('h4', { class: 'myoe-h', text: 'Fonts' }));
        p.appendChild(this.fontGrid);
        p.appendChild(h('h4', { class: 'myoe-h', text: 'Page turn' }));
        this.trSeg = h('div');
        p.appendChild(this.trSeg);
        p.appendChild(h('h4', { class: 'myoe-h', text: 'Opening' }));
        this.introBox = h('div');
        p.appendChild(this.introBox);
    };
    E.paintStyle = function () {
        var self = this;
        Array.prototype.forEach.call(this.themeGrid.children, function (b) { b.classList.toggle('is-on', b.dataset.k === self.d.theme); });
        Array.prototype.forEach.call(this.fontGrid.children, function (b) { b.classList.toggle('is-on', b.dataset.k === self.d.font); });
        // the circles show what the page really uses (a dark page brings light text)
        var base = MYO.THEMES[this.d.theme] || MYO.THEMES.cream, now = MYO.palette(this.d), own = this.d.colors || {}, anyOwn = false;
        OWN_COLORS.forEach(function (c) {
            var mine = /^#[0-9a-f]{6}$/i.test(own[c[0]] || '');
            anyOwn = anyOwn || mine;
            var ci = self.colorIns[c[0]];
            ci.value = mine ? own[c[0]] : (/^#[0-9a-f]{6}$/i.test(now[c[0]]) ? now[c[0]] : base[c[0]]);
            ci.parentNode.classList.toggle('is-own', mine);
        });
        this.resetColors.hidden = !anyOwn;
        this.trSeg.innerHTML = '';
        this.trSeg.appendChild(seg([['slide', 'Slide'], ['fade', 'Fade'], ['flip', 'Flip'], ['zoom', 'Zoom'], ['curtain', 'Curtain'], ['rise', 'Rise'], ['drop', 'Drop'], ['spin', 'Spin'], ['blur', 'Blur'], ['stack', 'Stack'], ['swing', 'Swing'], ['iris', 'Iris']], this.d.transition, function (v) { self.d.transition = v; self.changed(); }));
        this.introBox.innerHTML = '';
        var it = this.d.intro || (this.d.intro = { on: true, text: '' });
        this.introBox.appendChild(toggle('Start with a sealed envelope', it.on !== false, function (v) { it.on = v; self.changed(); self.paintStyle(); }, 'They tap it to open the gift, and the music starts.'));
        if (it.on !== false) this.introBox.appendChild(field('Line on the envelope', input('text', it.text || '', function (v) { it.text = v.slice(0, 120); self.changed(); }, { maxlength: 120, placeholder: 'I made something just for you.' }), true));
    };

    /* ---------------- music panel ---------------- */

    E.buildMusic = function () {
        var self = this, p = this.panels.music;
        this.musicList = h('div', { class: 'myoe-songs' });
        p.appendChild(h('h4', { class: 'myoe-h', text: 'Music' }));
        p.appendChild(h('p', { class: 'myoe-hint', text: 'A soft background track plays after they open the gift. These are free.' }));
        p.appendChild(this.musicList);
        this.sfxList = h('div', { class: 'myoe-songs myoe-sfx' });
        this.sfxBox = h('div', {}, [
            h('h4', { class: 'myoe-h', text: 'Sound effects' }),
            h('p', { class: 'myoe-hint', text: 'Little sounds when they tap, turn a page or win a game.' }),
            this.sfxList
        ]);
        this.audio = new Audio();
        this.audio.preload = 'none';
        if (this.o.songUploadTarget) {
            p.appendChild(h('div', { class: 'myoe-upsong' }, [
                h('strong', { text: 'Want your own song?' }),
                h('p', { text: 'Upload any song you like (paid add-on). It replaces the track above.' }),
                h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost', onclick: function () {
                    self.closeSheet();
                    var t = document.querySelector(self.o.songUploadTarget);
                    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' });
                } }, ['bi:music-note-beamed Upload a song'])
            ]));
        }
        p.appendChild(this.sfxBox);
    };
    E.paintMusic = function () {
        var self = this;
        this.musicList.innerHTML = '';
        var songs = [{ key: 'none', title: 'No music' }].concat(this.o.songs || []);
        songs.forEach(function (s) {
            var on = self.d.music === s.key;
            var play = s.url ? h('button', { type: 'button', class: 'myoe-ic', title: 'Listen', onclick: function (e) {
                e.stopPropagation();
                if (self.audio.dataset.k === s.key && !self.audio.paused) { self.audio.pause(); this.innerHTML = '<i class="bi bi-play-fill"></i>'; return; }
                self.audio.src = s.url; self.audio.dataset.k = s.key; self.audio.play().catch(function () {});
                Array.prototype.forEach.call(self.musicList.querySelectorAll('.myoe-ic'), function (b) { b.innerHTML = '<i class="bi bi-play-fill"></i>'; });
                this.innerHTML = '<i class="bi bi-pause-fill"></i>';
            } }, ['bi:play-fill']) : null;
            self.musicList.appendChild(h('div', { class: 'myoe-song' + (on ? ' is-on' : ''), onclick: function () { self.d.music = s.key; self.paintMusic(); self.changed(); } }, [
                h('span', { class: 'myoe-radio' }), h('span', { class: 'myoe-song-t', text: s.title }), play
            ]));
        });
        this.sfxList.innerHTML = '';
        var cur = this.d.sfx || 'none';
        [['none', 'No sounds']].concat(Object.keys(MYO.SFX).map(function (k) { return [k, MYO.SFX[k].label]; })).forEach(function (o) {
            var demo = function () {
                MYO.playSfx(o[0], 'tap');
                setTimeout(function () { MYO.playSfx(o[0], 'turn'); }, 380);
                setTimeout(function () { MYO.playSfx(o[0], 'win'); }, 850);
            };
            var listen = o[0] === 'none' ? null : h('button', { type: 'button', class: 'myoe-ic', title: 'Listen', 'aria-label': 'Listen', onclick: function (e) { e.stopPropagation(); demo(); } }, ['bi:volume-up']);
            self.sfxList.appendChild(h('div', { class: 'myoe-song' + (cur === o[0] ? ' is-on' : ''), onclick: function () {
                self.d.sfx = o[0]; self.paintMusic(); self.changed();
                if (o[0] !== 'none') MYO.playSfx(o[0], 'tap');
            } }, [h('span', { class: 'myoe-radio' }), h('span', { class: 'myoe-song-t', text: o[1] }), listen]));
        });
    };

    /* ---------------- inspector ---------------- */

    E.renderInsp = function () {
        var self = this, box = this.insp;
        box.innerHTML = '';
        var head = h('div', { class: 'myoe-sheet-h' }, [h('span', { class: 'myoe-grab' }), h('strong', { class: 'myoe-sheet-t', text: '' }), h('button', { type: 'button', class: 'myoe-sheet-x', 'aria-label': 'Close', onclick: function () { self.closeSheet(); } }, ['bi:x-lg'])]);
        box.appendChild(head);
        var title = head.querySelector('.myoe-sheet-t');
        if (!this.sel) {
            title.textContent = 'Nothing selected';
            box.appendChild(h('div', { class: 'myoe-insp-empty' }, [
                h('div', { class: 'myoe-empty-i' }, ['bi:hand-index']),
                h('p', { text: 'Tap anything on the page to change it. Tap an empty spot for the page style.' })
            ]));
            return;
        }
        if (this.sel.kind === 'b') {
            var b = this.findBlock(this.sel.id);
            if (!b) return;
            title.textContent = (MYO.DEFS[b.t] || {}).label || 'Piece';
            var body = h('div', { class: 'myoe-insp-b' });
            (F[b.t] || []).forEach(function (spec) { body.appendChild(self.fieldFor(b, spec)); });
            if (MYO.GAMES[b.t]) body.appendChild(h('p', { class: 'myoe-hint', text: 'Little games play in the Preview. Lock the page (Page style) if they must finish it before going on.' }));
            box.appendChild(body);
            if (!NO_STYLE[b.t]) box.appendChild(this.styleSection(b));
            else box.appendChild(this.animOnly(b));
        } else {
            var f = this.findFree(this.sel.id);
            if (!f) return;
            title.textContent = { sticker: 'Sticker', emoji: 'Emoji', word: 'Word sticker', photo: 'Photo sticker', text: 'Floating text' }[f.t] || 'Sticker';
            box.appendChild(this.freeFields(f));
        }
        box.appendChild(h('div', { class: 'myoe-row-btns' }, [
            h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost', onclick: function () { self.dupSel(); } }, ['bi:copy Duplicate']),
            h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost myoe-btn--danger', onclick: function () { self.removeSel(); } }, ['bi:trash3 Delete'])
        ]));
    };

    E.live = function () {
        var self = this;
        if (!this._live) this._live = debounce(function () { self.renderCanvas(); }, 140);
        this._live();
        this.changed();
    };

    E.fieldFor = function (obj, spec) {
        var self = this, k = spec[0], label = spec[1], type = spec[2], o = spec[3] || {};
        var set = function (v) { obj[k] = v; self.live(); };
        switch (type) {
            case 'text': return field(label, input('text', obj[k] || '', set, { maxlength: 300 }), false, o.tok);
            case 'area': return field(label, area(obj[k] || '', set, o.rows), false, o.tok);
            case 'date': return field(label, input('date', obj[k] || '', set), false);
            case 'datetime': return field(label, input('datetime-local', obj[k] || '', set), false);
            case 'seg': return field(label, seg(o.o, String(obj[k] == null ? o.o[0][0] : obj[k]), function (v) { obj[k] = v; self.renderCanvas(); self.changed(); }));
            case 'range': return field(label, range(+obj[k] || 0, o.min, o.max, set, o.unit || ''));
            case 'photo': return this.photoField(obj, k, label);
            case 'photos': return this.photosField(obj, k, label, o.max);
            case 'draw': return this.drawField(obj, label);
            case 'sticker': return this.stickerField(obj, label);
            case 'list': return this.listField(obj, k, label, o);
            case 'quiz': return this.quizField(obj, label);
        }
        return h('div');
    };

    E.styleSection = function (b) {
        var self = this;
        var d = h('details', { class: 'myoe-more' });
        d.appendChild(h('summary', { text: 'Style: font, colour, size, card, animation' }));
        d.appendChild(field('Align', seg([['center', 'Center'], ['left', 'Left'], ['right', 'Right']], b.align || 'center', function (v) { b.align = v; self.renderCanvas(); self.changed(); })));
        var fs = h('select', { class: 'myoe-in', onchange: function () { b.font = this.value; self.renderCanvas(); self.changed(); } });
        FONT_LABELS.forEach(function (f) { var op = h('option', { value: f[0], text: f[1] }); if ((b.font || '') === f[0]) op.selected = true; fs.appendChild(op); });
        d.appendChild(field('Font', fs));
        d.appendChild(field('Size', seg([['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL']], b.size || 'm', function (v) { b.size = v; self.renderCanvas(); self.changed(); })));
        d.appendChild(field('Text colour', swatches([''].concat(SWATCHES), b.color || '', function (c) { b.color = c; self.renderCanvas(); self.changed(); }, true)));
        d.appendChild(field('Card behind it', seg([['none', 'None'], ['card', 'Card'], ['paper', 'Paper'], ['glass', 'Glass']], b.card || 'none', function (v) { b.card = v; self.renderCanvas(); self.changed(); })));
        d.appendChild(this.animOnly(b, true));
        return d;
    };
    E.animOnly = function (b, plain) {
        var self = this;
        var s = h('select', { class: 'myoe-in', onchange: function () { b.anim = this.value; self.changed(); } });
        ANIMS.forEach(function (a) { var op = h('option', { value: a[0], text: a[1] }); if ((b.anim || 'none') === a[0]) op.selected = true; s.appendChild(op); });
        var f = field('Animation (plays in Preview)', s);
        return plain ? f : h('div', { class: 'myoe-insp-b' }, [f]);
    };

    E.freeFields = function (f) {
        var self = this, box = h('div', { class: 'myoe-insp-b' });
        var re = function () { self.renderCanvas(); self.changed(); };
        if (f.t === 'word') {
            box.appendChild(field('Words', input('text', f.text || '', function (v) { f.text = v.slice(0, 40); self.live(); }, { maxlength: 40 }), false, true));
            box.appendChild(field('Shape', seg(Object.keys(ST.wordShapes).map(function (k) { return [k, ST.wordShapes[k].label]; }), f.k || 'pill', function (v) { f.k = v; re(); })));
            box.appendChild(field('Colour', swatches(['#c25b6a', '#e79aa4', '#f8cfcf', '#e8b04b', '#f6d77a', '#9dbf9a', '#a9cce3', '#c8b6e2', '#f5b98e', '#2b2320', '#ffffff'], f.color || '', function (c) { f.color = c; re(); }, true)));
        } else if (f.t === 'text') {
            box.appendChild(field('Text', area(f.text || '', function (v) { f.text = v.slice(0, 120); self.live(); }, 3), false, true));
            var fs = h('select', { class: 'myoe-in', onchange: function () { f.font = this.value; re(); } });
            FONT_LABELS.slice(1).forEach(function (x) { var op = h('option', { value: x[0], text: x[1] }); if ((f.font || 'hand') === x[0]) op.selected = true; fs.appendChild(op); });
            box.appendChild(field('Font', fs));
            box.appendChild(field('Colour', swatches([''].concat(SWATCHES), f.color || '', function (c) { f.color = c; re(); }, true)));
        } else if (f.t === 'emoji') {
            var g = h('div', { class: 'myoe-stkgrid is-emoji is-small' });
            ST.emoji.slice(0, 48).forEach(function (em) { g.appendChild(h('button', { type: 'button', class: 'myoe-stk' + (f.text === em ? ' is-on' : ''), onclick: function () { f.text = em; re(); self.renderInsp(); } }, [h('span', { class: 'myo-emoji', text: em })])); });
            box.appendChild(field('Emoji', g));
        } else if (f.t === 'photo') {
            box.appendChild(this.photoField(f, 'slot', 'Photo'));
        } else if (f.t === 'sticker') {
            box.appendChild(this.stickerField(f, 'Swap sticker'));
        }
        box.appendChild(field('Size', range(Math.round(f.w), 4, 130, function (v) { f.w = v; self.paintFree(self.view.el.querySelector('.myo-free-i[data-id="' + f.id + '"]'), f); self.changed(); })));
        box.appendChild(field('Turn', range(Math.round(f.r), -180, 180, function (v) { f.r = v; self.paintFree(self.view.el.querySelector('.myo-free-i[data-id="' + f.id + '"]'), f); self.changed(); }, '°')));
        var s = h('select', { class: 'myoe-in', onchange: function () { f.anim = this.value; self.changed(); } });
        ANIMS.forEach(function (a) { var op = h('option', { value: a[0], text: a[1] }); if ((f.anim || 'none') === a[0]) op.selected = true; s.appendChild(op); });
        box.appendChild(field('Animation (plays in Preview)', s));
        box.appendChild(h('div', { class: 'myoe-row-btns' }, [
            h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost', onclick: function () { self.layer(1); } }, ['bi:front Front']),
            h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost', onclick: function () { self.layer(-1); } }, ['bi:back Back'])
        ]));
        return box;
    };

    E.stickerField = function (obj, label) {
        var self = this;
        var wrap = h('div', { class: 'myoe-field' }, [h('span', { class: 'myoe-label', text: label })]);
        var chips = h('div', { class: 'myoe-chips' });
        var grid = h('div', { class: 'myoe-stkgrid is-small' });
        var cats = ST.cats.concat(obj.t === 'sticker' && obj.big ? [['emoji', 'Emoji']] : []);
        function show(cat) {
            Array.prototype.forEach.call(chips.children, function (c) { c.classList.toggle('is-on', c.dataset.cat === cat); });
            grid.innerHTML = '';
            if (cat === 'emoji') {
                grid.classList.add('is-emoji');
                ST.emoji.forEach(function (em) { grid.appendChild(h('button', { type: 'button', class: 'myoe-stk' + (obj.text === em ? ' is-on' : ''), onclick: function () { obj.text = em; obj.k = ''; self.renderCanvas(); self.changed(); show(cat); } }, [h('span', { class: 'myo-emoji', text: em })])); });
                return;
            }
            grid.classList.remove('is-emoji');
            (ST.byCat[cat] || []).forEach(function (k) {
                var b = h('button', { type: 'button', class: 'myoe-stk' + (obj.k === k && !obj.text ? ' is-on' : ''), title: ST.all[k].label, onclick: function () { obj.k = k; obj.text = ''; self.renderCanvas(); self.changed(); show(cat); } });
                b.innerHTML = ST.svg(k);
                grid.appendChild(b);
            });
        }
        cats.forEach(function (c) { chips.appendChild(h('button', { type: 'button', class: 'myoe-chipf', 'data-cat': c[0], onclick: function () { show(c[0]); } }, [c[1]])); });
        wrap.appendChild(chips);
        wrap.appendChild(grid);
        show(obj.text ? 'emoji' : (ST.all[obj.k] ? ST.all[obj.k].cat : 'love'));
        return wrap;
    };

    E.listField = function (obj, k, label, o) {
        var self = this, list = obj[k] || (obj[k] = []);
        var wrap = h('div', { class: 'myoe-field' }, [h('span', { class: 'myoe-label', text: label })]);
        var rows = h('div', { class: 'myoe-list' });
        function paint() {
            rows.innerHTML = '';
            list.forEach(function (item, i) {
                var row = h('div', { class: 'myoe-li' });
                var body = h('div', { class: 'myoe-li-b' });
                if (o.item === 'text') {
                    body.appendChild(input('text', item || '', function (v) { list[i] = v; self.live(); }, { maxlength: 200, placeholder: (i + 1) + '.' }));
                    attachTokens(body, true);
                } else {
                    o.item.forEach(function (spec) {
                        if (spec[2] === 'who') {
                            body.appendChild(seg([[false, 'Them'], [true, 'Me']].map(function (x) { return [String(x[0]), x[1]]; }), String(!!item.me), function (v) { item.me = v === 'true'; self.renderCanvas(); self.changed(); }, true));
                        } else {
                            body.appendChild(self.fieldFor(item, spec));
                        }
                    });
                }
                row.appendChild(body);
                row.appendChild(h('div', { class: 'myoe-li-a' }, [
                    h('button', { type: 'button', class: 'myoe-ic', title: 'Up', disabled: i === 0, onclick: function () { list.splice(i - 1, 0, list.splice(i, 1)[0]); paint(); self.renderCanvas(); self.changed(); } }, ['bi:arrow-up']),
                    h('button', { type: 'button', class: 'myoe-ic myoe-ic--danger', title: 'Remove', onclick: function () { list.splice(i, 1); paint(); self.renderCanvas(); self.changed(); } }, ['bi:x-lg'])
                ]));
                rows.appendChild(row);
            });
            addBtn.disabled = list.length >= o.max;
        }
        var addBtn = h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost myoe-btn--sm', onclick: function () {
            if (list.length >= o.max) return;
            list.push(typeof o.blank === 'object' ? clone(o.blank) : o.blank);
            paint(); self.renderCanvas(); self.changed();
            var last = rows.lastChild && rows.lastChild.querySelector('input,textarea');
            if (last) last.focus();
        } }, [o.add || '+ Add']);
        wrap.appendChild(rows);
        wrap.appendChild(addBtn);
        paint();
        return wrap;
    };

    E.quizField = function (obj, label) {
        var self = this, qs = obj.qs || (obj.qs = []);
        var wrap = h('div', { class: 'myoe-field' }, [h('span', { class: 'myoe-label', text: label })]);
        var rows = h('div', { class: 'myoe-list' });
        function paint() {
            rows.innerHTML = '';
            qs.forEach(function (q, i) {
                var row = h('div', { class: 'myoe-li myoe-li--q' });
                var body = h('div', { class: 'myoe-li-b' });
                body.appendChild(input('text', q.q || '', function (v) { q.q = v; self.live(); }, { maxlength: 160, placeholder: 'Question ' + (i + 1) }));
                attachTokens(body, true);
                q.opts = q.opts || ['', ''];
                q.opts.forEach(function (op, j) {
                    var r = h('label', { class: 'myoe-qopt' + (q.a === j ? ' is-right' : '') }, [
                        h('input', { type: 'radio', name: 'q' + obj.id + '-' + i, checked: q.a === j, title: 'Right answer', onchange: function () { q.a = j; paint(); self.renderCanvas(); self.changed(); } }),
                        input('text', op || '', function (v) { q.opts[j] = v; self.live(); }, { maxlength: 80, placeholder: 'Answer ' + (j + 1) }),
                        q.opts.length > 2 ? h('button', { type: 'button', class: 'myoe-ic', title: 'Remove answer', onclick: function (e) { e.preventDefault(); q.opts.splice(j, 1); if (q.a >= q.opts.length) q.a = 0; paint(); self.renderCanvas(); self.changed(); } }, ['bi:x-lg']) : null
                    ]);
                    body.appendChild(r);
                });
                if (q.opts.length < 4) body.appendChild(h('button', { type: 'button', class: 'myoe-link', onclick: function () { q.opts.push(''); paint(); } }, ['+ answer']));
                body.appendChild(h('small', { class: 'myoe-hint', text: '● marks the right answer' }));
                row.appendChild(body);
                row.appendChild(h('div', { class: 'myoe-li-a' }, [h('button', { type: 'button', class: 'myoe-ic myoe-ic--danger', title: 'Remove question', onclick: function () { qs.splice(i, 1); paint(); self.renderCanvas(); self.changed(); } }, ['bi:x-lg'])]));
                rows.appendChild(row);
            });
            add.disabled = qs.length >= 8;
        }
        var add = h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost myoe-btn--sm', onclick: function () { qs.push({ q: '', opts: ['', '', ''], a: 0 }); paint(); self.renderCanvas(); self.changed(); } }, ['+ Add a question']);
        wrap.appendChild(rows);
        wrap.appendChild(add);
        paint();
        return wrap;
    };

    /* ---------------- photos ---------------- */

    E.photoField = function (obj, k, label, isBg) {
        var self = this;
        var url = obj[k] >= 0 ? this.photos[obj[k]] : '';
        var wrap = h('div', { class: 'myoe-field' }, [h('span', { class: 'myoe-label', text: label })]);
        var row = h('div', { class: 'myoe-photo1' });
        row.appendChild(url ? h('img', { src: url, alt: '' }) : h('span', { class: 'myoe-photo1-e' }, ['bi:image']));
        row.appendChild(h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost myoe-btn--sm', onclick: function () { self.pickPhotos(obj, k, 1, isBg); } }, [url ? 'Change' : 'Choose photo']));
        if (url) row.appendChild(h('button', { type: 'button', class: 'myoe-link', onclick: function () { obj[k] = -1; self.renderCanvas(); self.renderInsp(); if (isBg) self.fillPagePanel(); self.changed(); } }, ['Remove']));
        wrap.appendChild(row);
        return wrap;
    };

    E.photosField = function (obj, k, label, max) {
        var self = this, list = obj[k] || (obj[k] = []);
        var wrap = h('div', { class: 'myoe-field' }, [h('span', { class: 'myoe-label', text: label })]);
        var grid = h('div', { class: 'myoe-thumbs' });
        list.forEach(function (s, i) {
            var u = self.photos[s];
            grid.appendChild(h('div', { class: 'myoe-thumb' }, [
                u ? h('img', { src: u, alt: '' }) : h('span', { text: '?' }),
                h('button', { type: 'button', class: 'myoe-thumb-x', title: 'Take out', onclick: function () { list.splice(i, 1); self.renderCanvas(); self.renderInsp(); self.changed(); } }, ['bi:x-lg']),
                i > 0 ? h('button', { type: 'button', class: 'myoe-thumb-l', title: 'Move earlier', onclick: function () { list.splice(i - 1, 0, list.splice(i, 1)[0]); self.renderCanvas(); self.renderInsp(); self.changed(); } }, ['bi:chevron-left']) : null
            ]));
        });
        if (list.length < max) grid.appendChild(h('button', { type: 'button', class: 'myoe-thumb myoe-thumb--add', onclick: function () { self.pickPhotos(obj, k, max); } }, ['bi:plus-lg']));
        wrap.appendChild(grid);
        return wrap;
    };

    E.freeSlot = function () {
        for (var i = 0; i < MAX_SLOTS; i++) if (!this.photos[i] && !this.reserved[i]) return i;
        return -1;
    };

    E.usedSlots = function () {
        var used = {};
        JSON.stringify(this.d, function (key, val) {
            if (key === 'slot' && typeof val === 'number' && val >= 0) used[val] = 1;
            if (key === 'slots' && Array.isArray(val)) val.forEach(function (s) { used[s] = 1; });
            return val;
        });
        return used;
    };

    /* Photo library: pick from uploaded photos or upload new ones. */
    E.pickPhotos = function (obj, k, max, isBg) {
        var self = this, multi = k === 'slots';
        var chosen = multi ? (obj[k] || []).slice() : [];
        var ov = h('div', { class: 'myoe-modal' });
        var box = h('div', { class: 'myoe-modal-b' });
        var grid = h('div', { class: 'myoe-lib-ph' });
        var err = h('p', { class: 'myoe-err', hidden: true });
        var count = h('span', { class: 'myoe-hint' });
        function close() { ov.remove(); document.documentElement.classList.remove('myoe-modal-on'); }
        function apply() {
            if (multi) obj[k] = chosen.slice(0, max);
            self.renderCanvas(); self.renderInsp();
            if (isBg) self.fillPagePanel();
            self.changed();
        }
        function paint() {
            grid.innerHTML = '';
            var any = false;
            for (var i = 0; i < MAX_SLOTS; i++) {
                if (!self.photos[i] && !self.reserved[i]) continue;
                any = true;
                (function (s) {
                    var idx = chosen.indexOf(s);
                    var cell = h('button', { type: 'button', class: 'myoe-libp' + (idx >= 0 ? ' is-on' : '') + (self.reserved[s] ? ' is-busy' : ''), onclick: function () {
                        if (self.reserved[s]) return;
                        if (!multi) { obj[k] = s; apply(); close(); return; }
                        var at = chosen.indexOf(s);
                        if (at >= 0) chosen.splice(at, 1);
                        else if (chosen.length < max) chosen.push(s);
                        paint();
                    } }, [
                        self.photos[s] ? h('img', { src: self.photos[s], alt: '' }) : h('span', { class: 'myoe-spin' }),
                        idx >= 0 ? h('b', { class: 'myoe-libp-n', text: multi ? String(idx + 1) : '✓' }) : null
                    ]);
                    var del = h('span', { class: 'myoe-libp-x', title: 'Delete photo', role: 'button', onclick: function (e) {
                        e.stopPropagation();
                        if (!confirm('Delete this photo from your gift?')) return;
                        self.deletePhoto(s).then(function () { chosen = chosen.filter(function (c) { return c !== s; }); paint(); });
                    } }, ['bi:x-lg']);
                    if (self.photos[s]) cell.appendChild(del);
                    grid.appendChild(cell);
                })(i);
            }
            if (!any) grid.appendChild(h('p', { class: 'myoe-hint', text: 'No photos yet. Upload from your phone or computer.' }));
            count.textContent = multi ? chosen.length + ' of ' + max + ' picked' : '';
        }
        var up = h('button', { type: 'button', class: 'myoe-btn', onclick: function () {
            self.file.multiple = multi || true;
            self.file.onchange = function () {
                var files = Array.prototype.slice.call(self.file.files || []);
                self.file.value = '';
                err.hidden = true;
                files.forEach(function (file) {
                    var slot = self.freeSlot();
                    if (slot < 0) { err.textContent = 'You can use up to ' + MAX_SLOTS + ' photos and drawings in one gift. Delete one to add more.'; err.hidden = false; return; }
                    self.reserved[slot] = true;
                    if (multi && chosen.length < max) chosen.push(slot);
                    paint();
                    self.uploadTo(file, slot).then(function () {
                        if (!multi && !(obj[k] >= 0 && self.photos[obj[k]])) { obj[k] = slot; apply(); close(); return; }
                        paint();
                    }, function (msg) {
                        chosen = chosen.filter(function (c) { return c !== slot; });
                        err.textContent = msg || 'Upload failed. Please try again.'; err.hidden = false;
                        paint();
                    });
                });
            };
            self.file.click();
        } }, ['bi:upload Upload photos']);
        box.appendChild(h('div', { class: 'myoe-modal-h' }, [h('strong', { text: multi ? 'Pick photos (up to ' + max + ')' : 'Pick a photo' }), h('button', { type: 'button', class: 'myoe-sheet-x', onclick: close }, ['bi:x-lg'])]));
        box.appendChild(h('div', { class: 'myoe-modal-up' }, [up, count]));
        box.appendChild(err);
        box.appendChild(grid);
        if (multi) box.appendChild(h('div', { class: 'myoe-modal-f' }, [h('button', { type: 'button', class: 'myoe-btn myoe-btn--dark', onclick: function () { apply(); close(); } }, ['Done'])]));
        ov.appendChild(box);
        ov.addEventListener('click', function (e) { if (e.target === ov) { if (multi) apply(); close(); } });
        document.body.appendChild(ov);
        document.documentElement.classList.add('myoe-modal-on');
        paint();
        var has = Object.keys(self.photos).some(function (s) { return self.photos[s]; });
        if (!has) up.click();
    };

    E.uploadTo = function (file, slot) {
        var self = this;
        self.reserved[slot] = true;
        var ready = (root.DilSeCompressImage && file.type !== 'image/png') ? root.DilSeCompressImage(file).catch(function () { return file; }) : Promise.resolve(file);
        return ready.then(function (img) { return self.o.upload(img, slot); }).then(function (res) {
            delete self.reserved[slot];
            if (!res || !res.url) throw (res && res.error) || 'Upload failed.';
            self.photos[slot] = res.url;
            self.renderCanvas();
            self.changed(false);
            return res;
        }, function (e) {
            delete self.reserved[slot];
            throw typeof e === 'string' ? e : 'Upload failed. Please try again.';
        });
    };

    E.deletePhoto = function (slot) {
        var self = this;
        return Promise.resolve(this.o.remove(slot)).then(function () {
            delete self.photos[slot];
            // take it out of every block that showed it
            JSON.stringify(self.d, function (key, val) {
                if (val && typeof val === 'object' && !Array.isArray(val)) {
                    if (val.slot === slot) val.slot = -1;
                    if (Array.isArray(val.slots)) val.slots = val.slots.filter(function (s) { return s !== slot; });
                }
                return val;
            });
            self.renderCanvas(); self.renderInsp();
            self.changed();
        });
    };

    /* ---------------- drawing pad ---------------- */

    E.drawField = function (obj, label) {
        var self = this, url = obj.slot >= 0 ? this.photos[obj.slot] : '';
        var wrap = h('div', { class: 'myoe-field' }, [h('span', { class: 'myoe-label', text: label })]);
        wrap.appendChild(h('div', { class: 'myoe-photo1' }, [
            url ? h('img', { src: url, alt: '' }) : h('span', { class: 'myoe-photo1-e' }, ['bi:brush']),
            h('button', { type: 'button', class: 'myoe-btn myoe-btn--sm', onclick: function () { self.drawFor(obj); } }, [url ? 'Draw again' : 'bi:brush Start drawing'])
        ]));
        return wrap;
    };

    E.drawFor = function (obj) {
        var self = this;
        var COLORS = ['#2B2320', '#C25B6A', '#E79AA4', '#E8B04B', '#E07A55', '#6E9A6B', '#4E86A2', '#8C76B0', '#FFFFFF'];
        var PAPERS = [['#FFFDF6', 'Cream'], ['#FFFFFF', 'White'], ['#FCE6E6', 'Blush'], ['#EAD9C0', 'Kraft'], ['#1D1A2C', 'Night']];
        var color = COLORS[0], size = 6, erase = false, paper = PAPERS[0][0], strokes = [], cur = null;
        var ov = h('div', { class: 'myoe-modal myoe-draw' });
        var box = h('div', { class: 'myoe-modal-b' });
        var cv = h('canvas', { class: 'myoe-draw-c' });
        var err = h('p', { class: 'myoe-err', hidden: true });
        function close() { ov.remove(); document.documentElement.classList.remove('myoe-modal-on'); }
        var colorsEl = h('div', { class: 'myoe-draw-cols' });
        COLORS.forEach(function (c) {
            colorsEl.appendChild(h('button', { type: 'button', class: 'myoe-sw' + (c === color ? ' is-on' : ''), style: 'background:' + c, 'aria-label': c, onclick: function () { color = c; erase = false; paintTools(); } }));
        });
        var sizesEl = h('div', { class: 'myoe-draw-sizes' });
        [3, 6, 12, 22].forEach(function (s) {
            sizesEl.appendChild(h('button', { type: 'button', class: 'myoe-dsz' + (s === size ? ' is-on' : ''), 'data-s': s, onclick: function () { size = s; paintTools(); } }, [h('i', { style: 'width:' + s + 'px;height:' + s + 'px' })]));
        });
        var eraserBtn = h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost myoe-btn--sm', onclick: function () { erase = !erase; paintTools(); } }, ['bi:eraser Eraser']);
        var undoBtn = h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost myoe-btn--sm', onclick: function () { strokes.pop(); redraw(); } }, ['bi:arrow-counterclockwise Undo']);
        var clearBtn = h('button', { type: 'button', class: 'myoe-btn myoe-btn--ghost myoe-btn--sm', onclick: function () { if (!strokes.length || confirm('Clear the whole drawing?')) { strokes = []; redraw(); } } }, ['Clear']);
        var paperEl = h('div', { class: 'myoe-draw-paper' });
        PAPERS.forEach(function (pp) {
            paperEl.appendChild(h('button', { type: 'button', class: 'myoe-sw' + (pp[0] === paper ? ' is-on' : ''), style: 'background:' + pp[0], title: pp[1] + ' paper', onclick: function () { paper = pp[0]; redraw(); paintTools(); } }));
        });
        function paintTools() {
            Array.prototype.forEach.call(colorsEl.children, function (b, i) { b.classList.toggle('is-on', !erase && COLORS[i] === color); });
            Array.prototype.forEach.call(sizesEl.children, function (b) { b.classList.toggle('is-on', +b.dataset.s === size); });
            Array.prototype.forEach.call(paperEl.children, function (b, i) { b.classList.toggle('is-on', PAPERS[i][0] === paper); });
            eraserBtn.classList.toggle('is-on', erase);
        }
        var saveBtn = h('button', { type: 'button', class: 'myoe-btn myoe-btn--dark', onclick: save }, ['Save drawing']);
        box.appendChild(h('div', { class: 'myoe-modal-h' }, [h('strong', { text: 'Draw something' }), h('button', { type: 'button', class: 'myoe-sheet-x', onclick: function () { if (!strokes.length || confirm('Close without saving?')) close(); } }, ['bi:x-lg'])]));
        box.appendChild(h('div', { class: 'myoe-draw-wrap' }, [cv]));
        box.appendChild(h('div', { class: 'myoe-draw-tools' }, [colorsEl, sizesEl]));
        box.appendChild(h('div', { class: 'myoe-draw-tools' }, [eraserBtn, undoBtn, clearBtn, h('span', { class: 'myoe-hint', text: 'Paper' }), paperEl]));
        box.appendChild(err);
        box.appendChild(h('div', { class: 'myoe-modal-f' }, [saveBtn]));
        ov.appendChild(box);
        document.body.appendChild(ov);
        document.documentElement.classList.add('myoe-modal-on');

        var W = 900, H = 900;
        cv.width = W; cv.height = H;
        var g = cv.getContext('2d');
        function line(s) {
            g.save();
            g.lineCap = 'round'; g.lineJoin = 'round';
            g.lineWidth = s.size * (W / cv.getBoundingClientRect().width || 2);
            g.strokeStyle = s.erase ? paper : s.color;
            g.beginPath();
            s.pts.forEach(function (p, i) { if (i === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); });
            if (s.pts.length === 1) g.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
            g.stroke();
            g.restore();
        }
        function redraw() {
            g.fillStyle = paper;
            g.fillRect(0, 0, W, H);
            strokes.forEach(line);
        }
        redraw();
        function pos(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
        cv.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            try { cv.setPointerCapture(e.pointerId); } catch (x) {}
            cur = { color: color, size: size, erase: erase, pts: [pos(e)] };
            strokes.push(cur);
            line(cur);
        });
        cv.addEventListener('pointermove', function (e) {
            if (!cur) return;
            var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
            evs.forEach(function (ev) { cur.pts.push(pos(ev)); });
            redraw();
        });
        function end() { cur = null; }
        cv.addEventListener('pointerup', end);
        cv.addEventListener('pointercancel', end);

        function save() {
            if (!strokes.length) { err.textContent = 'Draw something first ♡'; err.hidden = false; return; }
            var slot = obj.slot >= 0 && self.photos[obj.slot] ? obj.slot : self.freeSlot();
            if (slot < 0) { err.textContent = 'You have used all ' + MAX_SLOTS + ' photo spots. Delete a photo to save this drawing.'; err.hidden = false; return; }
            saveBtn.disabled = true;
            saveBtn.textContent = 'Saving…';
            cv.toBlob(function (blob) {
                if (!blob) { saveBtn.disabled = false; saveBtn.textContent = 'Save drawing'; return; }
                var file = new File([blob], 'drawing.png', { type: 'image/png' });
                self.uploadTo(file, slot).then(function () {
                    obj.slot = slot;
                    self.renderCanvas(); self.renderInsp();
                    self.changed();
                    close();
                }, function (msg) {
                    saveBtn.disabled = false; saveBtn.textContent = 'Save drawing';
                    err.textContent = msg || 'Could not save the drawing.'; err.hidden = false;
                });
            }, 'image/png');
        }
    };

    /* ---------------- welcome + preview + toast ---------------- */

    E.welcome = function () {
        var self = this;
        var ov = h('div', { class: 'myoe-welcome' });
        function start(kind) {
            if (kind === 'sample' && self.o.sample) {
                self.d = clone(self.o.sample);
                self.pi = 0;
                self.dropMissingSlots();
            }
            self.hist = [JSON.stringify(self.d)]; self.hi = 0;
            ov.remove();
            self.renderAll();
            self.changed(false);
        }
        ov.appendChild(h('div', { class: 'myoe-welcome-b' }, [
            h('strong', { class: 'myoe-welcome-t', text: 'How do you want to start?' }),
            h('div', { class: 'myoe-welcome-g' }, [
                h('button', { type: 'button', class: 'myoe-wcard', onclick: function () { start('blank'); } }, [h('span', { class: 'myoe-wcard-i' }, ['bi:file-earmark']), h('b', { text: 'A blank page' }), h('span', { text: 'Start from nothing and add exactly what you want.' })]),
                h('button', { type: 'button', class: 'myoe-wcard is-hot', onclick: function () { start('sample'); } }, [h('span', { class: 'myoe-wcard-i' }, ['bi:stars']), h('b', { text: 'A 6-page sample' }), h('span', { text: 'Cover, photos, a game, a quiz, a letter and a question. Change anything.' })])
            ])
        ]));
        this.main.appendChild(ov);
    };

    /* The sample points at demo photos (slots 0..3); a buyer's own gift starts empty. */
    E.dropMissingSlots = function () {
        var photos = this.photos;
        JSON.stringify(this.d, function (key, val) {
            if (val && typeof val === 'object' && !Array.isArray(val)) {
                if (typeof val.slot === 'number' && val.slot >= 0 && !photos[val.slot]) val.slot = -1;
                if (Array.isArray(val.slots)) val.slots = val.slots.filter(function (s) { return !!photos[s]; });
            }
            return val;
        });
    };

    E.preview = function () {
        if (this.o.openPreview) this.o.openPreview(this.d, this.names, this.pi, this.photos);
    };

    E.toast = function (msg) {
        var t = h('div', { class: 'myoe-toast', text: msg });
        this.el.appendChild(t);
        setTimeout(function () { t.classList.add('is-on'); }, 10);
        setTimeout(function () { t.classList.remove('is-on'); setTimeout(function () { t.remove(); }, 300); }, 2200);
    };

    E.getPayload = function () { return clone(this.d); };
    E.getNames = function () { return { to: this.inTo.value.trim(), from: this.inFrom.value.trim() }; };
    E.focusName = function (which) {
        var el = which === 'from' ? this.inFrom : this.inTo;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus({ preventScroll: true });
        el.classList.add('is-err');
        setTimeout(function () { el.classList.remove('is-err'); }, 2000);
    };
    E.hasContent = function () {
        return this.d.pages.some(function (p) { return p.blocks.length || p.free.length; });
    };

    /* ------------------------------------------------------------------ */
    /* form widgets                                                        */
    /* ------------------------------------------------------------------ */

    function field(label, control, wide, tokens) {
        var w = h('label', { class: 'myoe-field' + (wide ? ' is-wide' : '') }, [h('span', { class: 'myoe-label', text: label }), control]);
        if (tokens) attachTokens(w);
        return w;
    }
    function input(type, val, onIn, attrs) {
        var a = Object.assign({ type: type, class: 'myoe-in', value: val }, attrs || {});
        var n = h('input', a);
        n.addEventListener('input', function () { onIn(n.value); });
        if (type === 'date' || type === 'datetime-local') n.addEventListener('change', function () { onIn(n.value); });
        return n;
    }
    function area(val, onIn, rows) {
        var n = h('textarea', { class: 'myoe-in', rows: rows || 3, maxlength: 5000 });
        n.value = val;
        n.addEventListener('input', function () { onIn(n.value); });
        return n;
    }
    function seg(opts, cur, onPick, small) {
        var w = h('div', { class: 'myoe-seg' + (small ? ' is-sm' : ''), role: 'radiogroup' });
        opts.forEach(function (o) {
            w.appendChild(h('button', { type: 'button', class: String(o[0]) === String(cur) ? 'is-on' : '', role: 'radio', 'aria-checked': String(o[0]) === String(cur) ? 'true' : 'false', onclick: function (e) {
                e.preventDefault();
                Array.prototype.forEach.call(w.children, function (b) { b.classList.remove('is-on'); b.setAttribute('aria-checked', 'false'); });
                this.classList.add('is-on'); this.setAttribute('aria-checked', 'true');
                onPick(o[0]);
            } }, [o[1]]));
        });
        return w;
    }
    function range(val, min, max, onIn, unit) {
        var out = h('output', { text: val + (unit || '') });
        var n = h('input', { type: 'range', min: min, max: max, value: val, class: 'myoe-range' });
        n.addEventListener('input', function () { out.textContent = n.value + (unit || ''); onIn(+n.value); });
        return h('div', { class: 'myoe-rangew' }, [n, out]);
    }
    function swatches(list, cur, onPick, withCustom) {
        var w = h('div', { class: 'myoe-swatches' });
        list.forEach(function (c) {
            w.appendChild(h('button', { type: 'button', class: 'myoe-sw' + (c === '' ? ' myoe-sw--auto' : '') + ((cur || '').toLowerCase() === c.toLowerCase() ? ' is-on' : ''), style: c ? 'background:' + c : '', title: c || 'Automatic', 'aria-label': c || 'Automatic', onclick: function (e) {
                e.preventDefault();
                Array.prototype.forEach.call(w.querySelectorAll('.myoe-sw'), function (b) { b.classList.remove('is-on'); });
                this.classList.add('is-on');
                onPick(c.toLowerCase());
            } }));
        });
        if (withCustom) {
            var ci = h('input', { type: 'color', class: 'myoe-color', value: /^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#c9858d', title: 'Any colour' });
            ci.addEventListener('input', function () { onPick(ci.value.toLowerCase()); });
            w.appendChild(ci);
        }
        return w;
    }
    function colorIn(cur, onPick) {
        var ci = h('input', { type: 'color', class: 'myoe-color myoe-color--wide', value: /^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#f9e6e4' });
        ci.addEventListener('input', function () { onPick(ci.value.toLowerCase()); });
        return ci;
    }
    function toggle(label, on, onFlip, hint) {
        var cb = h('input', { type: 'checkbox', checked: on });
        cb.addEventListener('change', function () { onFlip(cb.checked); });
        return h('label', { class: 'myoe-toggle' }, [cb, h('span', { class: 'myoe-toggle-s' }), h('span', { class: 'myoe-toggle-t' }, [h('b', { text: label }), hint ? h('small', { text: hint }) : null])]);
    }
    /* "+ Their name / + Your name" chips under a field (gift-tokens.js style) */
    function attachTokens(wrap, compact) {
        var target = wrap.querySelector('input[type="text"], textarea');
        if (!target) return;
        var bar = h('div', { class: 'myoe-tokens' + (compact ? ' is-compact' : '') });
        [['{{NAME}}', '+ Their name'], ['{{SENDER_NAME}}', '+ Your name']].forEach(function (t) {
            bar.appendChild(h('button', { type: 'button', class: 'myoe-token', onclick: function (e) {
                e.preventDefault();
                var s = target.selectionStart == null ? target.value.length : target.selectionStart;
                var en = target.selectionEnd == null ? s : target.selectionEnd;
                target.value = target.value.slice(0, s) + t[0] + target.value.slice(en);
                target.focus();
                try { target.setSelectionRange(s + t[0].length, s + t[0].length); } catch (x) {}
                target.dispatchEvent(new Event('input', { bubbles: true }));
            } }, [t[1]]));
        });
        wrap.appendChild(bar);
    }

    root.MYOEditor = {
        mount: function (el, opts) { return new Editor(el, opts); },
        blankPayload: blankPayload
    };
})(window);
