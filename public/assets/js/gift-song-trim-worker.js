/**
 * DilSeCraft — encodes a trimmed song to MP3 off the main thread.
 *
 * In:  { left: Float32Array, right: Float32Array|null, rate, kbps }
 * Out: { type: 'progress', p } … then { type: 'done', parts: [Uint8Array…] }
 *      or { type: 'error', message }
 *
 * The web server cannot run ffmpeg (proc_open is disabled for PHP-FPM), so the
 * cut happens in the browser and only the short MP3 is uploaded.
 */
/* global lamejs */
self.importScripts('vendor/lamejs/lame.min.js');

function toInt16(f32) {
  var out = new Int16Array(f32.length);
  for (var i = 0; i < f32.length; i++) {
    var s = f32[i];
    s = s < -1 ? -1 : s > 1 ? 1 : s;
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

self.onmessage = function (e) {
  try {
    var m = e.data || {};
    var stereo = !!m.right;
    var enc = new lamejs.Mp3Encoder(stereo ? 2 : 1, m.rate, m.kbps || 128);
    var l = toInt16(m.left);
    var r = stereo ? toInt16(m.right) : null;
    var parts = [];
    var block = 1152 * 20;
    var lastSent = -1;
    for (var i = 0; i < l.length; i += block) {
      var ls = l.subarray(i, i + block);
      var buf = stereo ? enc.encodeBuffer(ls, r.subarray(i, i + block)) : enc.encodeBuffer(ls);
      if (buf.length) parts.push(new Uint8Array(buf));
      var p = Math.round((i / l.length) * 100);
      if (p !== lastSent) { lastSent = p; self.postMessage({ type: 'progress', p: p }); }
    }
    var end = enc.flush();
    if (end.length) parts.push(new Uint8Array(end));
    self.postMessage({ type: 'done', parts: parts });
  } catch (err) {
    self.postMessage({ type: 'error', message: String((err && err.message) || err) });
  }
};
