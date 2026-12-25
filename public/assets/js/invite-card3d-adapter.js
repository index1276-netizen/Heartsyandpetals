/**
 * Runs "3D Wedding Card" (storage/invites/card3d.html) as a wedding invite look.
 * Loaded first in <head>; the page's own script calls window.__W3D_BUILD__
 * with its sample JSON and draws whatever comes back.
 * Built by scripts/build-card3d-template.py.
 *
 * window.__INVITE__ = { preview, host, guest, details, photos, captions, rsvp }
 *   details: the wedding fields (config/festivals.php → wedding); `events` is a
 *            JSON list, `guestEvents` (one guest) is "id,id", `theme3d` the colours
 *   photos:  0 groom · 1 bride (side by side in the arch) · 2..7 gallery
 */
(function (w, d) {
  'use strict';

  var inv = w.__INVITE__ || {};
  var STORE = 'dsc-invite-card3d-preview' + (w.name ? ':' + w.name : '');
  var PAGE_STORE = STORE + ':page';
  var MUSIC = {
    'palace': '/assets/gifts/audio/rf-candlelight.mp3',
    'slow-bloom': '/assets/gifts/audio/rf-slow-bloom.mp3',
    'candlelight': '/assets/gifts/audio/rf-candlelight.mp3',
    'thread': '/assets/gifts/audio/rf-thread-of-us.mp3',
    'paper-boats': '/assets/gifts/audio/rf-paper-boats.mp3'
  };
  var THEMES = ['sindoor', 'rani', 'mayur', 'neelam', 'haldi', 'gulabi'];
  // the builder's form groups name Royal Maharaja's pages; these are this look's scenes
  var PAGES = { couple: 'couple', date: 'date', events: 'fn', invite: 'couple', message: 'msg', rsvp: 'rsvp', gallery: 'ph' };
  function scene(id) { id = String(id || ''); return PAGES[id] || id; }

  // ---- the builder's live preview ------------------------------------------
  // The page draws once, so an edit is parked in sessionStorage and the frame
  // reloads with it, opened straight to the page the buyer was looking at.
  var openAt = '';
  if (inv.preview) {
    try {
      var parked = JSON.parse(w.sessionStorage.getItem(STORE) || 'null');
      if (parked && typeof parked === 'object') {
        inv.details = parked.details || inv.details;
        inv.guest = typeof parked.guest === 'string' ? parked.guest : inv.guest;
        inv.photos = Array.isArray(parked.photos) ? parked.photos : inv.photos;
        inv.captions = Array.isArray(parked.captions) ? parked.captions : inv.captions;
      }
      var page = w.sessionStorage.getItem(PAGE_STORE);
      if (page && /^[a-z]+$/.test(page)) {
        openAt = page;
        w.sessionStorage.removeItem(PAGE_STORE);
      }
    } catch (e) {}

    var timer = null;
    var wantPage = '';
    var onScreen = function () {
      try { return (w.W3D && w.W3D.page()) || ''; } catch (e) { return ''; }
    };
    w.addEventListener('message', function (ev) {
      if (ev.origin !== w.location.origin || !ev.data) return;
      if (ev.data.type === 'invite:goto') {
        wantPage = scene(ev.data.page);
        if (w.W3D && wantPage) w.W3D.go(wantPage);
        return;
      }
      if (ev.data.type !== 'invite:update') return;
      var next = JSON.stringify({ details: ev.data.details || {}, guest: ev.data.guest || '', photos: ev.data.photos || [], captions: ev.data.captions || [] });
      var prev = null;
      try { prev = w.sessionStorage.getItem(STORE); } catch (e) {}
      if (prev === next) return;
      try { w.sessionStorage.setItem(STORE, next); } catch (e) { return; }
      clearTimeout(timer);
      timer = setTimeout(function () {
        var at = wantPage || onScreen();
        try { if (at) w.sessionStorage.setItem(PAGE_STORE, at); } catch (e) {}
        w.location.reload();
      }, 700);
    });
    d.addEventListener('DOMContentLoaded', function () {
      if (openAt && w.W3D) w.W3D.go(openAt);
    });
  }

  function s(v) { return v == null ? '' : String(v).trim(); }

  // what a function is, for its icon and colour on the card
  var KINDS = [
    [/haldi|pithi|ubtan/i, 'haldi'],
    [/mehendi|mehndi|henna/i, 'mehndi'],
    [/sangeet|sangit|cocktail|dance/i, 'sangeet'],
    [/tilak|tikka|roka|sagai|engagement|ring/i, 'tilak'],
    [/baraat|barat/i, 'baraat'],
    [/reception|party|dinner|walima/i, 'reception'],
    [/wedding|vivah|shaadi|shadi|phera|lagna|nikah|anand karaj|ceremony/i, 'wedding']
  ];
  function kindOf(name) {
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i][0].test(name)) return KINDS[i][1];
    return 'other';
  }

  // shown in the preview until the buyer types their own (the form's own samples)
  var SAMPLE = {
    groomFamily: 'Son of Shri Vikram Singh Rathore & Smt. Padmini Rathore',
    brideFamily: 'Daughter of Shri Mahendra Singh Sisodia & Smt. Gayatri Sisodia',
    familyMessage: 'As two families become one, our hearts overflow with gratitude. You have walked beside us through every season of life, and this celebration would not be complete without your love and blessings.',
    familySign: 'With warm regards, the Rathore & Sisodia families',
    contactName: 'Kunwar Rohan Rathore', contactPhone: '+91 98765 43210',
    contact2Name: 'Kavya Sisodia', contact2Phone: '+91 91234 56789',
    hashtag: '#AaravWedsAnanya',
    events: [
      { name: 'Haldi', date: '2027-02-10', time: '10:00', venue: 'Zenana Garden Pavilion', note: 'Shades of yellow' },
      { name: 'Mehendi', date: '2027-02-10', time: '16:00', venue: 'Zenana Garden Pavilion', note: 'Greens and florals' },
      { name: 'Sangeet', date: '2027-02-11', time: '19:30', venue: 'Durbar Hall', note: 'Indo-western glamour' },
      { name: 'Wedding Ceremony', kind: 'wedding', date: '2027-02-12', time: '19:30', venue: 'Sheesh Mahal Palace Gardens', note: 'Royal traditional' },
      { name: 'Reception', date: '2027-02-13', time: '20:00', venue: 'Sheesh Mahal Palace Gardens', note: 'Black-tie and sarees' }
    ]
  };

  w.__W3D_BUILD__ = function (D) {
    var det = inv.details || {};
    var preview = !!inv.preview;
    var photos = Array.isArray(inv.photos) ? inv.photos : [];
    var caps = Array.isArray(inv.captions) ? inv.captions : [];
    // a preview shows a sample wherever nothing is typed yet; a real invite
    // leaves an empty line out (only the generic wording keeps its sample)
    var pick = function (v, sample) { return s(v) !== '' ? s(v) : (preview ? sample : ''); };
    var keep = function (v, sample) { return s(v) !== '' ? s(v) : sample; };

    D.showEditor = false;
    D.custom = null;
    D.theme = THEMES.indexOf(s(det.theme3d)) >= 0 ? s(det.theme3d) : 'sindoor';
    D.utcOffset = '+05:30';
    D.guestLabel = 'Dear';
    D.guestName = s(inv.guest);
    D.blessing = keep(det.invocation, D.blessing);
    D.inviteLine = keep(det.inviteMessage, D.inviteLine);
    D.tagline = keep(det.tagline, D.tagline);
    D.groom = { name: keep(det.groomName, preview ? 'Aarav' : ''), parents: pick(det.groomFamily, SAMPLE.groomFamily) };
    D.bride = { name: keep(det.brideName, preview ? 'Ananya' : ''), parents: pick(det.brideFamily, SAMPLE.brideFamily) };
    D.groomFirst = s(det.nameOrder) !== 'bride';
    D.weddingDate = keep(det.date, preview ? '2027-02-12' : '');
    D.weddingTime = keep(det.time, preview ? '19:30' : '');
    D.city = pick(det.city, 'Udaipur');
    D.hashtag = pick(det.hashtag, SAMPLE.hashtag);
    D.venue = {
      name: keep(det.venue, preview ? 'Sheesh Mahal Palace Gardens' : ''),
      address: pick(det.venueAddress, 'Lake Pichola Road, Udaipur, Rajasthan 313001'),
      mapUrl: /^https:\/\//i.test(s(det.mapUrl)) ? s(det.mapUrl) : ''
    };

    // the arch: both portraits side by side, in the order the names read
    var first = D.groomFirst ? s(photos[0]) : s(photos[1]);
    var second = D.groomFirst ? s(photos[1]) : s(photos[0]);
    D.couplePhoto = first || second;
    D.couplePhoto2 = first && second ? second : '';
    D.photos = [];
    for (var g = 2; g < 8; g++) {
      if (photos[g]) D.photos.push({ src: String(photos[g]), caption: s(caps[g]) });
    }
    D.photoSlots = preview;

    // one message, from both families (the sample words have no names in them,
    // so an empty box keeps them, as Royal Maharaja does)
    D.messages = [{
      from: 'From our families',
      text: keep(det.familyMessage, SAMPLE.familyMessage),
      sign: keep(det.familySign, preview ? SAMPLE.familySign : 'With love and blessings, our families')
    }];

    // ---- functions ----
    var raw = s(det.events), rows = null;
    if (raw) { try { rows = JSON.parse(raw); } catch (e) { rows = []; } if (!Array.isArray(rows)) rows = []; }
    if (rows === null && preview) {
      D.events = SAMPLE.events.map(function (e) {
        return { name: e.name, kind: e.kind || kindOf(e.name), date: e.date, time: e.time, venue: e.venue, address: '', mapUrl: '', note: 'Dress code: ' + e.note };
      });
    } else {
      var only = s(det.guestEvents) ? s(det.guestEvents).split(',') : [];
      var mainSet = false;
      D.events = (rows || []).filter(function (r) {
        return r && (s(r.name) || s(r.date)) && (!only.length || only.indexOf(s(r.id)) >= 0);
      }).map(function (r) {
        var name = s(r.name) || 'Celebration';
        var kind = s(r.main) === '1' && !mainSet ? 'wedding' : kindOf(name);
        if (s(r.main) === '1') mainSet = true;
        var note = [s(r.about), s(r.dressCode) ? 'Dress code: ' + s(r.dressCode) : ''].filter(Boolean).join(' ');
        return { name: name, kind: kind, date: s(r.date), time: s(r.time), venue: s(r.venue), address: '', mapUrl: '', note: note };
      });
    }

    D.contacts = [
      { label: '', name: pick(det.contactName, SAMPLE.contactName), phone: pick(det.contactPhone, SAMPLE.contactPhone) },
      { label: '', name: pick(det.contact2Name, SAMPLE.contact2Name), phone: pick(det.contact2Phone, SAMPLE.contact2Phone) }
    ].filter(function (c) { return c.name || c.phone; });

    // ---- music ----
    var music = s(det.music) || 'palace';
    var ownSong = s(det.musicSongUrl);
    if (music === 'own') D.music = /^(https:\/\/|\/)/i.test(ownSong) ? ownSong : MUSIC.palace;
    else D.music = music === 'none' ? '' : (MUSIC[music] || MUSIC.palace);

    // ---- RSVP: replies come to the couple's page ----
    var rsvp = inv.rsvp || {};
    var max = Math.max(1, Math.min(20, parseInt(det.maxGuests, 10) || 5));
    var real = !preview && !inv.host && rsvp.url;
    D.rsvp = {
      by: pick(det.rsvpDate, ''),
      max: max,
      count: Math.max(1, Math.min(max, parseInt(rsvp.count, 10) || 1)),
      att: rsvp.answer === 'yes' || rsvp.answer === 'no' ? rsvp.answer : '',
      name: !preview ? s(inv.guest) : '',
      done: false
    };
    w.__W3D_RSVP__ = function (o) {
      if (!real) return Promise.resolve({ ok: true });
      return w.fetch(String(rsvp.url), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ attending: !!o.yes, guests: o.yes ? o.guests : 0, name: o.name, message: o.note || '' })
      }).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('rsvp ' + r.status)); });
    };

    return D;
  };
})(window, document);
