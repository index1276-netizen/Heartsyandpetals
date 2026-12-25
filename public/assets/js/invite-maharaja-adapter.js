/**
 * Runs Royal Maharaja (storage/invites/maharaja.html) as the wedding invite.
 * Loaded first in <head>; the page's own script calls window.__RM_BUILD__
 * with its sample `DEF` and renders whatever comes back.
 * Built by scripts/build-maharaja-template.py.
 *
 * window.__INVITE__ = { preview, host, guest, details, photos, captions, rsvp }
 *   details: the host's fields (config/festivals.php → wedding); `events` is a
 *            JSON list, `guestEvents` (one guest) is "id,id"
 *   photos:  0 groom · 1 bride · 2..7 gallery
 */
(function (w, d) {
  'use strict';

  var inv = w.__INVITE__ || {};
  var STORE = 'dsc-invite-maharaja-preview' + (w.name ? ':' + w.name : '');
  var PAGE_STORE = STORE + ':page';
  var MUSIC = {
    'slow-bloom': '/assets/gifts/audio/rf-slow-bloom.mp3',
    'candlelight': '/assets/gifts/audio/rf-candlelight.mp3',
    'thread': '/assets/gifts/audio/rf-thread-of-us.mp3',
    'paper-boats': '/assets/gifts/audio/rf-paper-boats.mp3'
  };
  d.documentElement.classList.add('rmb');

  // ---- the builder's live preview ------------------------------------------
  // The page renders once, so an edit is parked in sessionStorage and the frame
  // reloads with it — opened straight to the page the buyer was looking at.
  var autoOpen = false;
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
        autoOpen = true;
        w.sessionStorage.removeItem(PAGE_STORE);
        try { history.replaceState(null, '', location.pathname + location.search + '#' + page); } catch (e) {}
      }
    } catch (e) {}

    var timer = null;
    var wantPage = '';
    var onScreen = function () {
      try { return (w.RoyalInvite && w.RoyalInvite.page()) || ''; } catch (e) { return ''; }
    };
    w.addEventListener('message', function (ev) {
      if (ev.origin !== w.location.origin || !ev.data) return;
      if (ev.data.type === 'invite:goto') {
        wantPage = String(ev.data.page || '');
        if (w.RoyalInvite && wantPage) w.RoyalInvite.go(wantPage);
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
  }

  function s(v) { return v == null ? '' : String(v).trim(); }

  // what a function is, for its icon, colour and Hindi name
  var KINDS = [
    [/haldi|pithi|ubtan/i, 'haldi'],
    [/mehendi|mehndi|henna/i, 'mehendi'],
    [/sangeet|sangit|cocktail|dance/i, 'sangeet'],
    [/reception|party|dinner|walima/i, 'reception'],
    [/wedding|vivah|shaadi|shadi|phera|lagna|nikah|anand karaj|ceremony|baraat/i, 'wedding']
  ];
  var HI = { haldi: 'हल्दी', mehendi: 'मेहंदी', sangeet: 'संगीत', wedding: 'शुभ विवाह', reception: 'स्वागत समारोह' };
  function kindOf(name) {
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i][0].test(name)) return KINDS[i][1];
    return 'e';
  }

  w.__RM_BUILD__ = function (DEF) {
    var det = inv.details || {};
    var preview = !!inv.preview;
    var photos = Array.isArray(inv.photos) ? inv.photos : [];
    var caps = Array.isArray(inv.captions) ? inv.captions : [];
    // a preview shows the sample wherever nothing is typed yet; a real invite
    // leaves an empty line out (only the generic wording keeps its sample)
    var pick = function (v, sample) { return s(v) !== '' ? s(v) : (preview ? sample : ''); };
    var keep = function (v, sample) { return s(v) !== '' ? s(v) : sample; };

    var cfg = DEF;
    cfg.groom = keep(det.groomName, preview ? DEF.groom : '');
    cfg.bride = keep(det.brideName, preview ? DEF.bride : '');
    cfg.groomFull = pick(det.groomFull, DEF.groomFull);
    cfg.brideFull = pick(det.brideFull, DEF.brideFull);
    cfg.groomParents = pick(det.groomFamily, DEF.groomParents);
    cfg.brideParents = pick(det.brideFamily, DEF.brideParents);
    cfg.hashtag = pick(det.hashtag, DEF.hashtag);
    cfg.blessing = keep(det.invocation, DEF.blessing);
    cfg.inviteMsg = keep(det.inviteMessage, DEF.inviteMsg);
    cfg.tagline = keep(det.tagline, DEF.tagline);
    cfg.date = keep(det.date, DEF.date);
    cfg.time = keep(det.time, DEF.time);
    cfg.tz = '+05:30';
    cfg.venue = keep(det.venue, preview ? DEF.venue : '');
    cfg.address = pick(det.venueAddress, DEF.address);
    cfg.city = pick(det.city, DEF.city);
    cfg.familyMsg = keep(det.familyMessage, DEF.familyMsg);
    cfg.familySign = keep(det.familySign, preview ? DEF.familySign : 'With love and blessings,\nOur families');
    cfg.rsvpBy = pick(det.rsvpDate, DEF.rsvpBy);
    cfg.c1n = pick(det.contactName, DEF.c1n);
    cfg.c1p = pick(det.contactPhone, DEF.c1p);
    cfg.c2n = pick(det.contact2Name, DEF.c2n);
    cfg.c2p = pick(det.contact2Phone, DEF.c2p);
    cfg.wa = '';
    cfg.email = '';

    var photoSet = { groom: s(photos[0]), bride: s(photos[1]), gallery: [] };
    var galCaps = [];
    for (var g = 2; g < 8; g++) {
      if (photos[g]) { photoSet.gallery.push(String(photos[g])); galCaps.push(s(caps[g])); }
    }

    // "Bride first": the page reads left → right, so the two trade places
    var swapped = s(det.nameOrder) === 'bride';
    if (swapped) {
      [['groom', 'bride'], ['groomFull', 'brideFull'], ['groomParents', 'brideParents']].forEach(function (p) {
        var t = cfg[p[0]]; cfg[p[0]] = cfg[p[1]]; cfg[p[1]] = t;
      });
      var tp = photoSet.groom; photoSet.groom = photoSet.bride; photoSet.bride = tp;
    }

    // ---- functions ----
    var raw = s(det.events), rows = null;
    if (raw) { try { rows = JSON.parse(raw); } catch (e) { rows = []; } if (!Array.isArray(rows)) rows = []; }
    if (rows !== null || !preview) {
      var only = s(det.guestEvents) ? s(det.guestEvents).split(',') : [];
      var mainSet = false;
      cfg.events = (rows || []).filter(function (r) {
        return r && (s(r.name) || s(r.date)) && (!only.length || only.indexOf(s(r.id)) >= 0);
      }).map(function (r) {
        var name = s(r.name) || 'Celebration';
        var kind = s(r.main) === '1' && !mainSet ? 'wedding' : kindOf(name);
        if (s(r.main) === '1') mainSet = true;
        return {
          id: kind, on: true, name: name, hi: HI[kind] || '',
          date: s(r.date), time: s(r.time), venue: s(r.venue), dress: s(r.dressCode), desc: s(r.about)
        };
      });
    }
    // with no functions at all, the page is left out of the book (its buttons
    // stay in the DOM: the template wires them up by id)
    if (!cfg.events.length) {
      var evPage = d.getElementById('events');
      if (evPage) { evPage.classList.remove('page'); evPage.hidden = true; }
    }

    var rsvp = inv.rsvp || {};
    var real = !preview && !inv.host && rsvp.url;
    var music = s(det.music) || 'palace';
    // the host's own song: a playable link the server (or the builder) adds;
    // "own" with nothing uploaded yet falls back to the built-in melody
    var ownSong = s(det.musicSongUrl);
    if (music === 'own' && !/^(https:\/\/|\/)/i.test(ownSong)) music = 'palace';
    var guest = s(inv.guest);
    var names = [cfg.groom, cfg.bride].filter(Boolean).join(' & ');
    var maxGuests = Math.max(1, Math.min(20, parseInt(det.maxGuests, 10) || 5));
    var mapUrl = s(det.mapUrl);

    function text(id, v) { var el = d.getElementById(id); if (el) el.textContent = v; }
    // the template's buttons and rows set their own display, which beats [hidden]
    function show(el, on) { if (el) { el.hidden = !on; el.style.display = on ? '' : 'none'; } }

    return {
      cfg: cfg,
      photos: photoSet,
      captions: galCaps,
      preview: preview,
      autoOpen: autoOpen,
      music: music,
      musicUrl: music === 'own' ? ownSong : (MUSIC[music] || ''),
      maxGuests: maxGuests,
      sendRsvp: function (o) {
        if (!real) return Promise.resolve({ ok: true });
        var lines = [];
        if (o.note) lines.push(o.note);
        if (o.yes && o.evs && o.evs.length && cfg.events.length > 1) lines.push('Coming to: ' + o.evs.join(', '));
        return w.fetch(String(rsvp.url), {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ attending: !!o.yes, guests: o.yes ? o.guests : 0, name: o.name, message: lines.join('\n') })
        }).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('rsvp ' + r.status)); });
      },
      // after every render: the parts the template has no switch for
      after: function () {
        if (swapped) { text('roleA', 'The bride'); text('roleB', 'The groom'); }
        if (guest) {
          var gg = d.getElementById('gateGuest');
          if (gg) { gg.textContent = 'Dear ' + guest + ','; gg.hidden = false; }
          text('backTo', 'For ' + guest);
        }
        if (mapUrl && /^https:\/\//i.test(mapUrl)) {
          var mb = d.getElementById('mapBtn');
          if (mb) mb.href = mapUrl;
        }
        // RSVP side: contacts only when given; replies come to the couple's page
        [].forEach.call(d.querySelectorAll('#rsvp .ct'), function (row) {
          var v = row.querySelector('a span');
          show(row, !!(v && v.textContent.trim()) && !(v.getAttribute('data-k') === 'email'));
        });
        var by = d.querySelector('#rsvp .by');
        show(by, !!cfg.rsvpBy);
        var contacts = d.querySelector('#rsvp .contacts');
        if (contacts) show(contacts, !!cfg.rsvpBy || !!(cfg.c1p || cfg.c2p));
        var sb = d.querySelector('#rsvpForm button[type=submit]');
        if (sb) sb.textContent = 'Send my RSVP';
        var gc = d.getElementById('gCount');
        if (gc) { gc.max = String(maxGuests); if (+gc.value > maxGuests) gc.value = String(maxGuests); }
        var done = d.getElementById('rsvpDone');
        if (done) {
          var h3 = done.querySelector('h3'), small = done.querySelector('.small');
          if (h3) h3.textContent = 'Thank you — your reply is sent';
          if (small) small.textContent = names ? names + ' can see it now. Here is what you told them:' : 'Here is what you told them:';
          show(d.getElementById('rsvpWa'), false);
          show(d.getElementById('rsvpEm'), false);
          show(d.getElementById('rsvpCopy'), false);
        }
        var rn = d.getElementById('rName');
        if (rn && !rn.value && guest && !preview) rn.value = guest;
        if (rsvp.answer === 'yes' || rsvp.answer === 'no') {
          var radio = d.querySelector('#rsvpForm input[name=att][value=' + rsvp.answer + ']');
          if (radio && !radio.checked) { radio.checked = true; radio.dispatchEvent(new Event('change', { bubbles: true })); }
          if (rsvp.answer === 'yes' && gc && rsvp.count > 0) gc.value = String(Math.min(maxGuests, rsvp.count));
        }
        if (music === 'none') show(d.getElementById('musicBtn'), false);
      }
    };
  };
})(window, document);
