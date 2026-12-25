/**
 * "Your own song" on a festival invite (views/partials/invite-field.php, type
 * "song"): pick a file → the Instagram-style trim sheet (gift-song-trim.js,
 * shared with the gift builders) → the cut MP3 goes to /invites/upload-song.
 *
 * The value lives in two hidden inputs, so dsc-invites.js saves, previews and
 * restores drafts as it does for any field: data-detail="musicSong" holds the
 * path the server keeps, data-detail="musicSongUrl" a playable link for the
 * live preview. Picking a song also switches the Music select to "own".
 */
(function (w, d) {
  'use strict';

  var TRIM_MAX_BYTES = 60000000;

  function csrf() {
    var m = d.querySelector('meta[name="csrf-token"]');
    return (m && m.getAttribute('content')) || '';
  }
  function fire(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function isVideo(f) { return /^video\//.test(f.type || '') || /\.(mp4|mov|m4v)$/i.test(f.name || ''); }
  function isAudio(f) { return isVideo(f) || /^audio\//.test(f.type || '') || /\.(mp3|m4a|wav|ogg|webm|aac)$/i.test(f.name || ''); }
  function canTrim() { return !!(w.DilSeSongTrim && w.DilSeSongTrim.supported()); }
  function clean(name) { return String(name || '').replace(/\.[a-z0-9]{2,4}$/i, '').slice(0, 54); }

  function song(box) {
    var pathIn = box.querySelector('[data-song-path]');
    var urlIn = box.querySelector('[data-song-url]');
    var file = box.querySelector('[data-song-file]');
    var title = box.querySelector('[data-song-title]');
    var sub = box.querySelector('[data-song-sub]');
    var trimBtn = box.querySelector('[data-song-trim]');
    var playBtn = box.querySelector('[data-song-play]');
    var bar = box.querySelector('[data-song-bar]');
    var err = box.querySelector('[data-song-err]');
    var scope = box.closest('form') || d;
    var original = null, trim = null, name = '', player = null;

    function showErr(msg) { err.textContent = msg || ''; err.hidden = !msg; }
    function paint() {
      var on = !!pathIn.value;
      box.classList.toggle('is-on', on);
      title.textContent = on ? (name || 'Your song') : 'Upload your song';
      sub.textContent = on
        ? (trim && trim.length ? 'Your ' + Math.round(trim.length) + 's part loops · tap to change' : 'Plays when a guest opens the gates · tap to change')
        : 'MP3 or any audio, or a video and we take the sound';
      playBtn.hidden = !on;
      trimBtn.hidden = !(on && original && canTrim());
    }
    function stop() {
      if (player) { player.pause(); player = null; }
      playBtn.textContent = 'Play';
      playBtn.classList.remove('is-playing');
    }
    // the Music select follows: an upload means "own"
    function selectOwn() {
      var sel = scope.querySelector('[data-detail="music"]');
      if (sel && sel.value !== 'own') { sel.value = 'own'; fire(sel); }
    }

    function upload(blob, fname, info) {
      showErr('');
      var video = !info && isVideo(blob);
      if (video) { showErr('This phone could not take the sound out of that video. Please pick an MP3 or audio file.'); return; }
      if (blob.size > 9000000) { showErr('That song is too large. Please keep it under 9 MB, or trim it.'); return; }
      stop();
      bar.hidden = false;
      var fill = bar.querySelector('i');
      fill.style.width = '4%';
      var fd = new FormData();
      fd.append('_csrf_token', csrf());
      fd.append('song', blob, fname);
      var xhr = new XMLHttpRequest();
      xhr.open('POST', box.getAttribute('data-upload-url'));
      xhr.upload.onprogress = function (e) {
        if (e.lengthComputable) fill.style.width = (4 + (e.loaded / e.total) * 92) + '%';
      };
      xhr.onload = function () {
        var j = null;
        try { j = JSON.parse(xhr.responseText); } catch (e) {}
        bar.hidden = true;
        if (xhr.status < 200 || xhr.status >= 300 || !j || j.error) {
          showErr((j && j.error) || 'Upload failed. Please try another file.');
          return;
        }
        trim = info && !info.full ? info : null;
        pathIn.value = j.path || '';
        urlIn.value = j.url || '';
        selectOwn();
        paint();
        fire(pathIn);
      };
      xhr.onerror = function () { bar.hidden = true; showErr('Upload failed. Check your connection and try again.'); };
      xhr.send(fd);
    }

    function openTrim(src, startAt) {
      w.DilSeSongTrim.open({
        source: src,
        name: name,
        canKeepFull: true,
        // the server cannot read a video's sound or shrink a big file
        encodeFull: isVideo(src) || src.size > 9000000,
        start: startAt ? startAt.start : null,
        length: startAt ? startAt.length : null,
        onUse: function (blob, info) {
          if (blob) upload(blob, (clean(name) || 'song') + '.mp3', info);
          else upload(src, src.name || 'song.mp3', null);
        }
      });
    }

    function pick(f) {
      showErr('');
      if (!f) return;
      if (!isAudio(f)) { showErr('Please choose a song or audio file, or an MP4 and we will take the sound.'); return; }
      name = clean(f.name);
      if (!canTrim() || f.size > TRIM_MAX_BYTES) { upload(f, f.name, null); return; }
      original = f;
      openTrim(f, null);
    }

    box.querySelector('.inv-song__pick').addEventListener('click', function () {
      if (canTrim()) w.DilSeSongTrim.prime();
    });
    file.addEventListener('change', function () {
      var f = this.files && this.files[0];
      this.value = '';
      pick(f);
    });
    trimBtn.addEventListener('click', function () {
      if (!original || !canTrim()) return;
      w.DilSeSongTrim.prime();
      stop();
      openTrim(original, trim);
    });
    playBtn.addEventListener('click', function () {
      if (player) { stop(); return; }
      if (!urlIn.value) return;
      player = new Audio(urlIn.value);
      player.addEventListener('ended', stop);
      player.play().then(function () {
        playBtn.textContent = 'Stop';
        playBtn.classList.add('is-playing');
      }).catch(function () { stop(); });
    });
    // a restored draft fills the inputs after this runs
    pathIn.addEventListener('input', function () { if (!pathIn.value) urlIn.value = ''; paint(); });
    w.setTimeout(paint, 0);
    paint();
  }

  [].forEach.call(d.querySelectorAll('[data-invite-song]'), song);
})(window, document);
