/**
 * Runs "The Invitation" (storage/gifts/navratri-invite.html) as a festival
 * invite page. Loaded first in <head>, before the gift's own host bridge,
 * which reads window.__GIFT_CFG__.ninvite_payload.
 *
 * window.__INVITE__ = { preview, host, guest, details, photos, captions, rsvp }
 */
(function (w, d) {
  'use strict';

  var inv = w.__INVITE__ || {};
  var STORE = 'dsc-invite-ninvite-preview' + (w.name ? ':' + w.name : '');

  // The builder's live preview: the gift only reads its words at load, so an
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

  var det = inv.details || {};
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function niceDate(v) {
    var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return String(v || '');
    var dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return DAYS[dt.getDay()] + ', ' + MONTHS[dt.getMonth()] + ' ' + dt.getDate();
  }
  function niceTime(v) {
    var m = String(v || '').match(/^(\d{2}):(\d{2})$/);
    if (!m) return String(v || '');
    var h = Number(m[1]);
    return (h % 12 || 12) + ':' + m[2] + ' ' + (h < 12 ? 'AM' : 'PM');
  }

  var photos = Array.isArray(inv.photos) ? inv.photos.slice(0, 3) : [];
  var captions = Array.isArray(inv.captions) ? inv.captions.slice(0, 3).map(function (c) { return String(c || ''); }) : [];
  w.__GIFT_CFG__ = {
    ninvite_payload: {
      senderName:  String(det.hosts || ''),
      partnerName: String(inv.guest || ''),
      date:        niceDate(det.date),
      time:        niceTime(det.time),
      location:    String(det.venue || ''),
      dressCode:   String(det.dressCode || ''),
      letter:      String(det.note || ''),
      photoData:   photos.some(Boolean) ? photos.map(function (u) { return u || null; }) : undefined,
      captions:    captions.some(Boolean) ? captions : undefined
    }
  };
  w.__GIFT_TOKEN__ = 'invite';

  // RSVP: the gift's own buttons answer for the guest.
  var rsvp = inv.rsvp || null;
  if (!rsvp || !rsvp.url || inv.preview || inv.host) return;
  var sent = '';
  function answer(a) {
    if (sent === a) return;
    sent = a;
    var fd = new FormData();
    fd.append('answer', a);
    fd.append('count', '1');
    fetch(rsvp.url, { method: 'POST', body: fd, credentials: 'same-origin' }).catch(function () {});
  }
  d.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('#yesBtn, #thinkYes, #thinkBtn') : null;
    if (!t) return;
    answer(t.id === 'thinkBtn' ? 'maybe' : 'yes');
  }, true);
})(window, document);
