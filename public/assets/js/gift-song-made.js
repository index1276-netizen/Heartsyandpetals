/**
 * DilSeCraft — "A song written for them": the Custom Song as an add-on in a gift builder.
 *
 * The card sits under the soundtrack picker (views/partials/gift-song-upload.php). It opens
 * a sheet: the story + sound → free lyrics (POST /gifts/custom-song/lyrics) → edit → "Add to
 * my gift". The lyrics are kept in the builder session (POST /gifts/made-song/save); the
 * server bills the add-on at checkout and the song is sung after payment, then plays as the
 * gift's own soundtrack. One soundtrack per gift: adding the song turns off an upload or a
 * catalogue pick, and picking one of those takes the song off again.
 */
(function (w, d) {
  'use strict';

  var CFG = w.__GIFT_MADE_SONG__;
  if (!CFG) return;

  var box, sheet, body, foot, headSub;
  var addon = Number(CFG.addon) || 0;
  var saved = CFG.saved || null;         // what the server holds for this gift
  var draft = null;                      // what the sheet is showing
  var busy = false, switching = false, audio = null;

  function $(id) { return d.getElementById(id); }
  function csrf() {
    var m = d.querySelector('meta[name="csrf-token"]');
    return m ? (m.getAttribute('content') || '') : '';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function giftProduct() {
    return ((w.__GIFT_PATH__ || location.pathname).match(/\/gifts\/([a-z0-9-]+)/i) || [])[1] || '';
  }
  function nameOf(id) {
    var el = $(id);
    return el && el.value ? el.value.trim() : '';
  }
  function post(url, fields) {
    var fd = new FormData();
    fd.append('_csrf_token', csrf());
    fd.append('gift_product', giftProduct());
    Object.keys(fields || {}).forEach(function (k) { fd.append(k, fields[k]); });
    return fetch(w.location.origin + url, { method: 'POST', body: fd, credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Something went wrong. Please try again.' }; }); });
  }

  /* ---------- the card ---------- */
  function paint() {
    var on = !!saved;
    box.classList.toggle('is-on', on);
    $('giftSongMadeTitle').textContent = on ? (saved.title || 'Your song') : 'Get a song written for them';
    $('giftSongMadeSub').textContent = on
      ? 'Sung after you pay. Until then the preview plays the gift\'s own music.'
      : 'Add-on +' + CFG.label + ' · their name in a real song, made only for them';
    $('giftSongMadeTag').textContent = on ? 'EDIT' : 'NEW';
    $('giftSongMadeClear').hidden = !on;
  }

  function syncPrice() {
    if (typeof w.DilSeGiftCouponSync === 'function') {
      try { w.DilSeGiftCouponSync(); } catch (e) {}
    }
  }
  /** Make the builder re-save, so the price label and the saved draft follow. */
  function nudgeBuilder() {
    var scope = $('liveControls') || $('giftBuilder');
    if (!scope) return;
    var field = scope.querySelector('input:not([type=file]), textarea, select');
    try { (field || scope).dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
  }

  /** One soundtrack: the song replaces an upload and a catalogue pick. */
  function clearOtherSongs() {
    switching = true;
    try {
      var own = $('giftSongOwn'), clear = $('giftSongOwnClear');
      if (own && own.classList.contains('is-on') && clear) clear.click();
      var pick = d.querySelector('.gift-song-addon.is-on');
      if (pick) pick.click();
    } finally { switching = false; }
  }

  function removeMade(quiet) {
    if (!saved) return;
    saved = null;
    paint();
    syncPrice();
    post('/gifts/made-song/remove', {}).catch(function () {}).then(function () { if (!quiet) nudgeBuilder(); });
  }

  /* ---------- the sheet ---------- */
  function build() {
    sheet = d.createElement('div');
    sheet.className = 'gsm';
    sheet.hidden = true;
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'gsmTitle');
    sheet.innerHTML =
      '<div class="gsm__card">' +
        '<div class="gsm__head"><div><h2 id="gsmTitle">A song written for them</h2><p id="gsmSub"></p></div>' +
        '<button type="button" class="gsm__x" id="gsmClose" aria-label="Close">&times;</button></div>' +
        '<div class="gsm__body" id="gsmBody"></div>' +
        '<div class="gsm__foot" id="gsmFoot"></div>' +
      '</div>';
    d.body.appendChild(sheet);
    body = $('gsmBody');
    foot = $('gsmFoot');
    headSub = $('gsmSub');
    $('gsmClose').addEventListener('click', close);
    // one choice per row of chips
    body.addEventListener('click', function (e) {
      var chip = e.target.closest('.gsm__chip');
      if (!chip) return;
      var row = chip.parentNode;
      row.querySelectorAll('.gsm__chip').forEach(function (c) {
        c.classList.toggle('is-on', c === chip);
        c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
      });
      if (row.id === 'gsmLang') stopSample();
    });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet && !sheet.hidden) close(); });
  }

  function open() {
    if (!sheet) build();
    draft = saved ? JSON.parse(JSON.stringify(saved)) : (draft || {
      story: '', for: 'partner', vibe: guessVibe(), lang: 'hinglish', voice: 'male', title: '', lyrics: null
    });
    sheet.hidden = false;
    d.documentElement.style.overflow = 'hidden';
    w.requestAnimationFrame(function () { sheet.classList.add('is-open'); });
    if (draft.lyrics) showLyrics(); else showForm();
  }

  function close() {
    if (!sheet || busy) return;
    stopSample();
    sheet.classList.remove('is-open');
    d.documentElement.style.overflow = '';
    w.setTimeout(function () { sheet.hidden = true; }, 200);
  }

  /** The gift's occasion is a fair first guess for the song's mood. */
  function guessVibe() {
    var p = giftProduct();
    if (/birthday/.test(p)) return 'birthday';
    if (/apolog|sorry/.test(p)) return 'sorry';
    if (/friend|bestie/.test(p)) return 'friendship';
    if (/raksha|bhai|mother|father|mens-day|princess/.test(p)) return 'family';
    return 'romantic';
  }

  function chips(id, list, value) {
    return '<div class="gsm__chips" id="' + id + '">' + list.map(function (o) {
      return '<button type="button" class="gsm__chip' + (o.key === value ? ' is-on' : '') + '" data-v="' + esc(o.key) + '">' + esc(o.label) + '</button>';
    }).join('') + '</div>';
  }
  function picked(id, fallback) {
    var el = d.querySelector('#' + id + ' .gsm__chip.is-on');
    return el ? el.getAttribute('data-v') : fallback;
  }

  function readForm() {
    if (!$('gsmStory')) return;
    draft.story = $('gsmStory').value;
    draft.to = $('gsmTo').value.trim();
    draft.from = $('gsmFrom').value.trim();
    draft.for = picked('gsmFor', 'other');
    draft.vibe = picked('gsmVibe', 'romantic');
    draft.lang = picked('gsmLang', 'hinglish');
    draft.voice = picked('gsmVoice', 'male');
  }

  function showForm(error) {
    headSub.textContent = 'Just their name is enough. We write the lyrics now, free.';
    var to = draft.to || nameOf('giftTo'), from = draft.from || nameOf('giftFrom');
    body.innerHTML =
      '<div class="gsm__names">' +
        '<div><label class="gsm__lbl" for="gsmTo">Their name</label><input type="text" id="gsmTo" maxlength="24" autocomplete="off" value="' + esc(to) + '" placeholder="Aanya"></div>' +
        '<div><label class="gsm__lbl" for="gsmFrom">Your name</label><input type="text" id="gsmFrom" maxlength="24" autocomplete="off" value="' + esc(from) + '" placeholder="Kabir"></div>' +
      '</div>' +
      '<label class="gsm__lbl" for="gsmStory">Your story <small>· optional, makes the song more yours</small></label>' +
      '<textarea id="gsmStory" maxlength="' + CFG.storyMax + '" placeholder="Leave it empty and we write from their name and the mood. Or add a memory, an inside joke, what you want to say…">' + esc(draft.story || '') + '</textarea>' +
      '<span class="gsm__lbl">Who is it for?</span>' + chips('gsmFor', CFG.relations, draft.for) +
      '<span class="gsm__lbl">Mood</span>' + chips('gsmVibe', CFG.vibes, draft.vibe) +
      '<span class="gsm__lbl">Language</span>' + chips('gsmLang', CFG.langs, draft.lang) +
      '<span class="gsm__lbl">Singer</span>' + chips('gsmVoice', CFG.voices, draft.voice) +
      '<div class="gsm__sample"><button type="button" id="gsmSample" aria-label="Play a sample song"><i class="bi bi-play-fill"></i></button>' +
        '<span><strong>Hear one we made</strong>About a minute long, with real singing and music.</span></div>' +
      (error ? '<p class="gsm__err" role="alert">' + esc(error) + '</p>' : '') +
      '<p class="gsm__note">You pay only at checkout (+' + esc(CFG.label) + '). The song is sung right after payment and starts playing in your gift about a minute later.</p>';
    foot.innerHTML = '<button type="button" class="gsm__btn" id="gsmWrite"><i class="bi bi-stars"></i> Write my lyrics</button>';
    body.scrollTop = 0;
    $('gsmWrite').addEventListener('click', write);
    $('gsmSample').addEventListener('click', toggleSample);
    if (error) { var e = body.querySelector('.gsm__err'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); }
  }

  function showWriting() {
    headSub.textContent = 'This takes about twenty seconds.';
    body.innerHTML = '<div class="gsm__wait"><span class="gift-song-made__disc"><i></i></span>' +
      '<strong>Writing your lyrics…</strong><span>Putting ' + esc(draft.to || 'their name') + ' into the chorus.</span></div>';
    foot.innerHTML = '';
  }

  function showLyrics(error, left) {
    headSub.textContent = 'Change any line you like. This is what gets sung.';
    var html = '<label class="gsm__lbl" for="gsmSongTitle">Song title</label>' +
      '<input type="text" id="gsmSongTitle" maxlength="' + CFG.titleMax + '" value="' + esc(draft.title || '') + '">';
    CFG.sections.forEach(function (sec) {
      var lines = (draft.lyrics && draft.lyrics[sec.key]) || [];
      html += '<div class="gsm__sec' + (sec.key === 'chorus' ? ' gsm__sec--chorus' : '') + '"><h3>' + esc(sec.name) +
        (sec.key === 'chorus' ? ' <em>· the part they will hum</em>' : '') + '</h3>';
      for (var i = 0; i < sec.lines; i++) {
        html += '<input type="text" class="gsm__line" data-sec="' + esc(sec.key) + '" data-i="' + i + '" maxlength="' + CFG.lineMax +
          '" value="' + esc(lines[i] || '') + '" aria-label="' + esc(sec.name) + ' line ' + (i + 1) + '">';
      }
      html += '</div>';
    });
    if (error) html += '<p class="gsm__err" role="alert">' + esc(error) + '</p>';
    html += '<p class="gsm__note">' + (left === 0 ? 'No fresh drafts left today, but you can edit every line by hand. ' : '') +
      'The song is about a minute long. It is sung right after payment and then plays in your gift by itself.</p>';
    body.innerHTML = html;
    foot.innerHTML =
      '<button type="button" class="gsm__btn gsm__btn--line" id="gsmBack"><i class="bi bi-arrow-left"></i> Change</button>' +
      '<button type="button" class="gsm__btn" id="gsmAdd">' + (saved ? 'Save my song' : 'Add to my gift · +' + esc(CFG.label)) + '</button>';
    body.scrollTop = 0;
    $('gsmBack').addEventListener('click', function () { readLyrics(); showForm(); });
    $('gsmAdd').addEventListener('click', add);
  }

  function readLyrics() {
    if (!$('gsmSongTitle')) return;
    draft.title = $('gsmSongTitle').value.trim();
    var out = {};
    body.querySelectorAll('.gsm__line').forEach(function (el) {
      var k = el.getAttribute('data-sec');
      (out[k] = out[k] || [])[+el.getAttribute('data-i')] = el.value.trim();
    });
    draft.lyrics = out;
  }

  function write() {
    if (busy) return;
    readForm();
    if (!draft.to) { showForm('Type their name first, so it goes into the song.'); return; }
    busy = true;
    stopSample();
    showWriting();
    post('/gifts/custom-song/lyrics', {
      to: draft.to, from: draft.from, story: draft.story, for: draft.for, vibe: draft.vibe, lang: draft.lang, voice: draft.voice
    }).then(function (res) {
      busy = false;
      if (!res || !res.ok) { showForm((res && res.error) || 'Something went wrong. Please try again.'); return; }
      draft.title = res.title || '';
      draft.lyrics = res.lyrics || {};
      showLyrics('', Math.max(0, (+res.left || 0) - 1));
    }).catch(function () {
      busy = false;
      showForm('No connection. Please try again.');
    });
  }

  function add() {
    if (busy) return;
    readLyrics();
    var chorus = (draft.lyrics.chorus || []).filter(function (l) { return l; }).length;
    var verse = (draft.lyrics.verse1 || []).filter(function (l) { return l; }).length;
    if (chorus < 2 || verse < 2) { showLyrics('Your first verse and your chorus need at least two lines each.'); return; }
    busy = true;
    var btn = $('gsmAdd');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    post('/gifts/made-song/save', {
      story: draft.story || '', for: draft.for, vibe: draft.vibe, lang: draft.lang, voice: draft.voice,
      title: draft.title || '', lyrics: JSON.stringify(draft.lyrics)
    }).then(function (res) {
      busy = false;
      if (!res || !res.ok) { showLyrics((res && res.error) || 'Could not save your song. Please try again.'); return; }
      saved = JSON.parse(JSON.stringify(draft));
      saved.title = res.title || draft.title;
      // the gift's own name boxes follow, when the buyer had not typed them yet
      fillName('giftTo', draft.to);
      fillName('giftFrom', draft.from);
      clearOtherSongs();
      paint();
      syncPrice();
      nudgeBuilder();
      close();
    }).catch(function () {
      busy = false;
      showLyrics('No connection. Please try again.');
    });
  }

  function fillName(id, value) {
    var el = $(id);
    if (!el || !value || (el.value || '').trim() !== '') return;
    el.value = value;
    try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
  }

  /* ---------- sample ---------- */
  function toggleSample() {
    var btn = $('gsmSample');
    if (audio && !audio.paused) { stopSample(); return; }
    var lang = picked('gsmLang', 'hinglish') === 'english' ? 'english' : 'hinglish';
    if (!audio || audio.getAttribute('data-lang') !== lang) {
      audio = new Audio(CFG.samples[lang]);
      audio.setAttribute('data-lang', lang);
      audio.addEventListener('ended', stopSample);
    }
    audio.play().then(function () {
      if (btn) btn.innerHTML = '<i class="bi bi-pause-fill"></i>';
    }).catch(function () {});
  }
  function stopSample() {
    if (audio) { try { audio.pause(); } catch (e) {} }
    var btn = $('gsmSample');
    if (btn) btn.innerHTML = '<i class="bi bi-play-fill"></i>';
  }

  /* ---------- wiring ---------- */
  function init() {
    box = $('giftSongMade');
    if (!box) return;
    if (w.__DILSE_IAP__) { box.hidden = true; return; }

    // The builder owns the price; the song is its own add-on on top.
    var baseTotal = w.DilSeGiftCartTotal;
    if (typeof baseTotal === 'function') {
      w.DilSeGiftCartTotal = function () {
        return baseTotal() + (saved ? addon : 0);
      };
    }

    $('giftSongMadePick').addEventListener('click', open);
    $('giftSongMadeClear').addEventListener('click', function (e) {
      e.preventDefault();
      draft = null;
      removeMade(false);
    });

    // Picking a catalogue song or uploading a track takes the made song off again.
    var list = $('giftSongList');
    if (list) {
      list.addEventListener('click', function (e) {
        if (switching || !e.target.closest('.gift-song-addon')) return;
        w.setTimeout(function () {
          if (saved && d.querySelector('.gift-song-addon.is-on')) removeMade(false);
        }, 0);
      });
    }
    var own = $('giftSongOwn');
    if (own && w.MutationObserver) {
      new MutationObserver(function () {
        if (!switching && saved && own.classList.contains('is-on')) removeMade(true);
      }).observe(own, { attributes: true, attributeFilter: ['class'] });
    }
    if (saved) syncPrice();
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();
})(window, document);
