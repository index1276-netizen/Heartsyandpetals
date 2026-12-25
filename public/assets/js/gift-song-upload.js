/**
 * DilSeCraft — "use your own song".
 *
 * Every builder has its own soundtrack picker and its own price maths, so this
 * attaches to the shared markup instead of being copied into each of them:
 *
 *   - uploads the file and remembers it in the preview session
 *   - turns off the catalogue pick, because an upload replaces it
 *   - adds the soundtrack add-on to the price the builder already computes
 *   - nudges the builder to re-save, so the preview picks the track up
 */
(function (w, d) {
  'use strict';

  var box, input, title, sub, clear, trimBtn, err, progress, fill, label;
  var addon = 0;
  var state = { path: '', name: '', url: '', trim: null };
  // The file the buyer picked, kept so "Trim" can widen the part again later.
  var original = null;
  var TRIM_MAX_BYTES = 60000000;
  var switching = false;   // true while this script itself clears the catalogue pick

  w.DilSeGiftApplySong = function (cfg) {
    if (!cfg) return false;
    if (state.path) {
      cfg.song_uploaded = true;
      if (state.path !== 'saved') cfg.song_custom = state.path;
      if (state.url) {
        cfg.song_url = state.url;
        cfg.songUrl = state.url;
      }
      if (state.name) {
        cfg.song_title = state.name;
        cfg.song_label = state.name;
      }
      return true;
    }
    cfg.song_uploaded = false;
    return false;
  };

  function $(id) { return d.getElementById(id); }

  function csrf() {
    var m = d.querySelector('meta[name="csrf-token"]');
    return m ? (m.getAttribute('content') || '') : '';
  }

  function showError(msg) {
    if (!err) return;
    err.textContent = msg || '';
    err.hidden = !msg;
    // A failed upload says how to try again, right where the message is.
    if (msg && input) {
      var again = d.createElement('button');
      again.type = 'button';
      again.className = 'gift-song-own__retry';
      again.innerHTML = '<i class="bi bi-arrow-repeat" aria-hidden="true"></i> Try another file';
      again.addEventListener('click', function (e) {
        e.preventDefault();
        showError('');
        input.click();
      });
      err.appendChild(d.createTextNode(' '));
      err.appendChild(again);
    }
  }

  function setProgress(pct, text) {
    if (fill) fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
    if (label) label.textContent = text || ('Uploading… ' + Math.round(pct) + '%');
  }

  /** A builder can make its soundtrack free for a look (Favorite Person). */
  function songFree() {
    return typeof w.DilSeGiftSongFree === 'function' && !!w.DilSeGiftSongFree();
  }
  w.DilSeGiftSongPaint = function () { paint(); };

  function paint() {
    var on = state.path !== '';
    if (box) box.classList.toggle('is-on', on);
    if (title) title.textContent = on ? (state.name || 'Your audio') : 'Use your own audio';
    if (sub) {
      sub.textContent = on
        ? (state.trim ? 'Trimmed ' + fmt(state.trim.start) + '–' + fmt(state.trim.start + state.trim.length) + ' · playing in your gift' : 'Playing in your gift')
        : songFree() ? 'Free on this look · audio or MP4 · up to 25 MB'
        : (addon > 0.009 ? 'Add-on ' + (box.getAttribute('data-addon-label') ? '+' + box.getAttribute('data-addon-label') : '') + ' · audio or MP4 · up to 25 MB' : 'Audio or MP4 — we take the sound · up to 25 MB');
    }
    if (clear) clear.hidden = !on;
    if (trimBtn) trimBtn.hidden = !on || !canTrim() || (!original && !state.url);
  }

  function fmt(s) {
    s = Math.max(0, Math.round(s || 0));
    var m = Math.floor(s / 60), r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function canTrim() {
    return !!(w.DilSeSongTrim && w.DilSeSongTrim.supported());
  }

  function looksLikeVideo(file) {
    return /^video\//.test(file.type || '') || /\.(mp4|mov|m4v|avi)$/i.test(file.name || '');
  }

  function looksLikeAudio(file) {
    return looksLikeVideo(file) || /^audio\//.test(file.type || '') || /\.(mp3|m4a|wav|ogg|webm|aac)$/i.test(file.name || '');
  }

  /**
   * A picked file opens the trim sheet first (Instagram-style). "Full song"
   * uploads the file as it is; a trimmed part uploads as a small MP3.
   */
  function pick(file) {
    showError('');
    if (!file) return;
    if (!looksLikeAudio(file)) {
      showError('Please choose an audio file, or an MP4 and we will take the sound.');
      return;
    }
    if (!canTrim() || file.size > TRIM_MAX_BYTES) { upload(file); return; }
    original = file;
    w.DilSeSongTrim.open({
      source: file,
      name: file.name,
      canKeepFull: true,
      // the server cannot read a video's sound or shrink a big file, so the
      // whole song is made into an MP3 here too
      encodeFull: looksLikeVideo(file) || file.size > 9000000,
      onUse: function (blob, info) {
        if (blob) uploadTrimmed(blob, file.name, info && info.full ? { start: 0, length: 0 } : info);
        else upload(file);
      },
      onCancel: function () {
        if (!state.path) original = null;
      }
    });
  }

  function openTrim() {
    if (!canTrim() || !state.path) return;
    var src = original || state.url;
    if (!src) return;
    var fromOriginal = !!original;
    w.DilSeSongTrim.open({
      source: src,
      name: state.name,
      start: fromOriginal && state.trim ? state.trim.start : null,
      length: fromOriginal && state.trim ? state.trim.length : null,
      canKeepFull: fromOriginal,
      encodeFull: fromOriginal && (looksLikeVideo(original) || original.size > 9000000),
      onUse: function (blob, info) {
        if (blob) uploadTrimmed(blob, state.name || 'song', fromOriginal && info && !info.full ? info : null);
        else if (fromOriginal && state.trim) upload(original);   // back to the whole song
      }
    });
  }

  function uploadTrimmed(blob, name, info) {
    var base = String(name || 'song').replace(/\.[a-z0-9]{2,4}$/i, '').slice(0, 54) || 'song';
    upload(blob, base + '.mp3', info || { start: 0, length: 0 });
  }

  /** An upload replaces the catalogue pick, so switch that off in the builder. */
  function clearCataloguePick() {
    var on = d.querySelector('.gift-song-addon.is-on');
    if (!on) return;
    switching = true;
    try { on.click(); } finally { switching = false; }
  }

  /**
   * Make the builder re-save. Some bind their save on #liveControls, others on
   * each field, so fire on a real field and let it bubble.
   */
  function nudgeBuilder() {
    var scope = $('liveControls') || $('giftBuilder');
    if (!scope) return;
    var field = scope.querySelector('input:not([type=file]), textarea, select');
    try {
      if (field) field.dispatchEvent(new Event('input', { bubbles: true }));
      else scope.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (e) {}
  }

  /**
   * Swapping the soundtrack is a discrete action, not typing, so the preview is
   * refreshed rather than left to the builder's keystroke debounce. Builders
   * that push live updates over postMessage do not carry an uploaded track, so
   * a reload is the only way they show it.
   */
  function refreshPreview() {
    var frame = $('previewFrame');
    if (!frame || frame.offsetParent === null) return;
    w.setTimeout(function () {
      frame.src = w.location.origin + '/gifts/preview?t=' + Date.now();
    }, 900);
  }

  function syncPrice() {
    if (typeof w.DilSeGiftCouponSync === 'function') {
      try { w.DilSeGiftCouponSync(); } catch (e) {}
    }
  }

  /** trim: { start, length } when this is a part cut in the trim sheet. */
  function upload(file, fname, trim) {
    showError('');
    if (!file) return;
    fname = fname || file.name || 'song.mp3';
    var video = !trim && looksLikeVideo(file);
    if (!trim && !looksLikeAudio(file)) {
      showError('Please choose an audio file, or an MP4 and we will take the sound.');
      return;
    }
    if (file.size > (video ? 25000000 : 9000000)) {
      showError(video ? 'That video is too large. Please keep it under 25 MB.' : 'That track is too large. Please keep it under 9 MB.');
      return;
    }

    if (progress) progress.hidden = false;
    setProgress(4, video ? 'Taking the audio… 0%' : 'Uploading… 0%');

    var fd = new FormData();
    fd.append('_csrf_token', csrf());
    // On /editor/{token} the gift's own path is in __GIFT_PATH__.
    fd.append('gift_product', ((w.__GIFT_PATH__ || location.pathname).match(/\/gifts\/([a-z0-9-]+)/i) || [])[1] || '');
    fd.append('song', file, fname);

    var xhr = new XMLHttpRequest();
    xhr.open('POST', w.location.origin + '/gifts/upload-song');
    xhr.upload.onprogress = function (e) {
      if (!e.lengthComputable) { setProgress(35, 'Uploading…'); return; }
      setProgress(4 + (e.loaded / e.total) * 92);
    };
    xhr.onload = function () {
      var data = null;
      try { data = JSON.parse(xhr.responseText); } catch (e) {}
      if (progress) progress.hidden = true;
      setProgress(0, 'Uploading… 0%');

      if (xhr.status < 200 || xhr.status >= 300 || !data || data.error) {
        showError((data && data.error) || 'Upload failed. Please try another file.');
        return;
      }
      state.path = data.path || '';
      state.name = data.name || (fname || 'Your song');
      state.url = data.url || '';
      state.trim = trim && trim.length ? { start: trim.start, length: trim.length } : null;
      paint();
      clearCataloguePick();
      syncPrice();
      nudgeBuilder();
      refreshPreview();
    };
    xhr.onerror = function () {
      if (progress) progress.hidden = true;
      showError('Upload failed. Please try again.');
    };
    xhr.send(fd);
  }

  function remove() {
    var fd = new FormData();
    fd.append('_csrf_token', csrf());
    fd.append('path', state.path);
    state.path = '';
    state.name = '';
    state.url = '';
    state.trim = null;
    original = null;
    paint();
    syncPrice();
    fetch(w.location.origin + '/gifts/remove-song', { method: 'POST', body: fd })
      .catch(function () {})
      .then(function () { nudgeBuilder(); refreshPreview(); });
  }

  function init() {
    box = $('giftSongOwn');
    if (!box) return;
    input = $('giftSongOwnInput');
    title = $('giftSongOwnTitle');
    sub = $('giftSongOwnSub');
    clear = $('giftSongOwnClear');
    trimBtn = $('giftSongOwnTrim');
    err = $('giftSongOwnError');
    progress = $('giftSongOwnProgress');
    fill = $('giftSongOwnFill');
    label = $('giftSongOwnLabel');
    addon = parseFloat(box.getAttribute('data-addon') || '0') || 0;
    if (w.localEdit && /^\/local-media\//.test(w.localEdit.song_custom || '')) {
      box.classList.add('is-on');
      box.dataset.path = box.dataset.url = w.localEdit.song_custom;
      if (title) title.textContent = w.localEdit.song_custom_name || 'Your song';
    }
    state.path = box.classList.contains('is-on') ? (box.getAttribute('data-path') || 'saved') : '';
    state.name = title ? title.textContent : '';
    state.url = box.getAttribute('data-url') || '';

    // The builder owns the price; add the soundtrack fee when an upload is on.
    var baseTotal = w.DilSeGiftCartTotal;
    if (typeof baseTotal === 'function') {
      w.DilSeGiftCartTotal = function () {
        var n = baseTotal();
        if (state.path !== '' && !songFree() && !d.querySelector('.gift-song-addon.is-on')) n += addon;
        return n;
      };
    }

    // The tap that opens the file picker lets the trim sheet play sound later.
    $('giftSongOwnPick')?.addEventListener('click', function () {
      if (canTrim()) w.DilSeSongTrim.prime();
    });
    input?.addEventListener('change', function () {
      var f = this.files && this.files[0];
      this.value = '';
      if (f) pick(f);
    });
    trimBtn?.addEventListener('click', function (e) {
      e.preventDefault();
      w.DilSeSongTrim && w.DilSeSongTrim.prime();
      openTrim();
    });
    clear?.addEventListener('click', function (e) {
      e.preventDefault();
      remove();
    });
    // Picking from the catalogue turns the upload off — on the server too,
    // because a stored upload always wins over the catalogue pick.
    d.getElementById('giftSongList')?.addEventListener('click', function (e) {
      if (switching || !e.target.closest('.gift-song-addon')) return;
      if (state.path !== '') remove();
    });

    paint();
    syncPrice();
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();
})(window, document);
