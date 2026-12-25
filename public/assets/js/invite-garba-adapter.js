/**
 * Runs "Garba Night" (storage/gifts/garba-night.html) as a festival invite
 * page. Loaded first in <head>; the page reads window.__GN_PRESET__ and keeps
 * its saved progress under window.__GN_NS__.
 *
 * window.__INVITE__ = { preview, host, guest, details, photos, captions, rsvp }
 */
(function (w, d) {
  'use strict';

  var inv = w.__INVITE__ || {};
  var STORE = 'dsc-invite-garba-preview' + (w.name ? ':' + w.name : '');

  // The builder's live preview: the page only reads its words at load, so an
  // update is parked in sessionStorage and the frame reloads with it.
  if (inv.preview) {
    try {
      var parked = JSON.parse(w.sessionStorage.getItem(STORE) || 'null');
      if (parked && typeof parked === 'object') {
        inv.details = parked.details || inv.details;
        inv.guest = typeof parked.guest === 'string' ? parked.guest : inv.guest;
        inv.photos = Array.isArray(parked.photos) ? parked.photos : inv.photos;
        inv.captions = Array.isArray(parked.captions) ? parked.captions : inv.captions;
      }
    } catch (e) {}

    var timer = null;
    w.addEventListener('message', function (ev) {
      if (ev.origin !== w.location.origin || !ev.data || ev.data.type !== 'invite:update') return;
      var next = JSON.stringify({ details: ev.data.details || {}, guest: ev.data.guest || '', photos: ev.data.photos || [], captions: ev.data.captions || [] });
      var prev = null;
      try { prev = w.sessionStorage.getItem(STORE); } catch (e) {}
      if (prev === next) return;
      try { w.sessionStorage.setItem(STORE, next); } catch (e) { return; }
      clearTimeout(timer);
      timer = setTimeout(function () { w.location.reload(); }, 700);
    });
  }

  // Each guest link remembers its own progress; previews start fresh.
  var ns = inv.preview ? 'preview.' : String(w.location.pathname || '').replace(/[^A-Za-z0-9]/g, '') + '.';
  if (inv.preview) {
    try {
      for (var k = w.localStorage.length - 1; k >= 0; k--) {
        var key = w.localStorage.key(k);
        if (key && key.indexOf('garbaNight.preview.') === 0) w.localStorage.removeItem(key);
      }
    } catch (e) {}
  }
  w.__GN_NS__ = ns;

  var det = inv.details || {};
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function niceDate(v) {
    var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return String(v || '');
    return Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1];
  }
  function niceTime(v) {
    var m = String(v || '').match(/^(\d{2}):(\d{2})$/);
    if (!m) return String(v || '');
    var h = Number(m[1]);
    return (h % 12 || 12) + ':' + m[2] + ' ' + (h < 12 ? 'AM' : 'PM');
  }

  // "Green Park Lawn, Ahmedabad" → venue + the smaller address line
  var place = String(det.venue || '');
  var cut = place.indexOf(',');
  var edits = {
    senderName:   String(det.hosts || ''),
    receiverName: String(inv.guest || ''),
    date:         niceDate(det.date),
    time:         niceTime(det.time),
    venue:        cut > 0 ? place.slice(0, cut).trim() : place,
    location:     cut > 0 ? place.slice(cut + 1).trim() : '',
    dressCode:    String(det.dressCode || ''),
    songName:     ''
  };
  if (String(det.note || '').trim()) edits.message = String(det.note);
  var caps = Array.isArray(inv.captions) ? inv.captions : [];
  if (caps.some(function (c) { return String(c || '').trim(); })) {
    edits.captions = caps.slice(0, 5).map(function (c) { return String(c || '').trim() || null; });
  }

  var photos = {};
  (Array.isArray(inv.photos) ? inv.photos : []).slice(0, 5).forEach(function (u, i) {
    if (u) photos[i] = String(u);
  });

  w.__GN_PRESET__ = { sent: true, edits: edits, photos: photos };

  // RSVP: the page's own "yes" buttons answer for the guest.
  var rsvp = inv.rsvp || null;
  if (!rsvp || !rsvp.url || inv.preview || inv.host) return;
  var sent = false;
  d.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-yes]') : null;
    if (!t || sent) return;
    sent = true;
    var fd = new FormData();
    fd.append('answer', 'yes');
    fd.append('count', '1');
    fetch(rsvp.url, { method: 'POST', body: fd, credentials: 'same-origin' }).catch(function () {});
  }, true);
})(window, document);
