/**
 * Client-side photo compress for DilSeCraft gift builders.
 * Shrinks large camera photos before upload so users don't hit size errors.
 */
(function (global) {
  'use strict';

  var DEFAULT_MAX_BYTES = 2200000;
  var DEFAULT_MAX_EDGE = 1920;

  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read image'));
      };
      img.src = url;
    });
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise(function (resolve) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) { resolve(blob); }, type, quality);
        return;
      }
      try {
        var data = canvas.toDataURL(type, quality);
        var bin = atob(data.split(',')[1] || '');
        var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        resolve(new Blob([arr], { type: type }));
      } catch (e) {
        resolve(null);
      }
    });
  }

  function drawFit(img, maxEdge) {
    var w = img.naturalWidth || img.width;
    var h = img.naturalHeight || img.height;
    var scale = 1;
    if (w > maxEdge || h > maxEdge) {
      scale = Math.min(maxEdge / w, maxEdge / h);
    }
    var nw = Math.max(1, Math.round(w * scale));
    var nh = Math.max(1, Math.round(h * scale));
    var canvas = document.createElement('canvas');
    canvas.width = nw;
    canvas.height = nh;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, nw, nh);
    ctx.drawImage(img, 0, 0, nw, nh);
    return canvas;
  }

  /**
   * @param {File} file
   * @param {{maxBytes?:number,maxEdge?:number}} [opts]
   * @returns {Promise<File>}
   */
  function compressImageFile(file, opts) {
    opts = opts || {};
    var maxBytes = opts.maxBytes || DEFAULT_MAX_BYTES;
    var maxEdge = opts.maxEdge || DEFAULT_MAX_EDGE;

    if (!file || !/^image\/(jpeg|jpg|png|webp)$/i.test(file.type || '')) {
      return Promise.resolve(file);
    }

    // Already small enough and not huge dimensions — still normalize very large dims.
    return loadImage(file).then(function (img) {
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      if (file.size <= maxBytes && w <= maxEdge && h <= maxEdge) {
        return file;
      }

      var edge = maxEdge;
      var qualities = [0.86, 0.78, 0.7, 0.62, 0.54, 0.46, 0.38];
      var preferWebp = typeof HTMLCanvasElement !== 'undefined';

      function attempt(edgeNow, qi) {
        var canvas = drawFit(img, edgeNow);
        var type = preferWebp ? 'image/webp' : 'image/jpeg';
        var q = qualities[Math.min(qi, qualities.length - 1)];
        return canvasToBlob(canvas, type, q).then(function (blob) {
          if (!blob || blob.size < 1) {
            // Fallback jpeg
            return canvasToBlob(canvas, 'image/jpeg', q).then(function (jpegBlob) {
              return finish(jpegBlob, 'image/jpeg', edgeNow, qi);
            });
          }
          return finish(blob, type, edgeNow, qi);
        });
      }

      function finish(blob, type, edgeNow, qi) {
        if (!blob) return file;
        if (blob.size <= maxBytes) {
          var ext = type.indexOf('webp') >= 0 ? 'webp' : 'jpg';
          var name = (file.name || 'photo').replace(/\.[^.]+$/, '') + '.' + ext;
          try {
            return new File([blob], name, { type: type, lastModified: Date.now() });
          } catch (e) {
            blob.name = name;
            return blob;
          }
        }
        if (qi + 1 < qualities.length) {
          return attempt(edgeNow, qi + 1);
        }
        if (edgeNow > 720) {
          return attempt(Math.max(720, Math.round(edgeNow * 0.72)), 0);
        }
        // Best effort — still return compressed blob even if slightly over; server will compress too.
        var ext2 = type.indexOf('webp') >= 0 ? 'webp' : 'jpg';
        var name2 = (file.name || 'photo').replace(/\.[^.]+$/, '') + '.' + ext2;
        try {
          return new File([blob], name2, { type: type, lastModified: Date.now() });
        } catch (e2) {
          return blob;
        }
      }

      return attempt(edge, 0);
    }).catch(function () {
      return file;
    });
  }

  global.DilSeCompressImage = compressImageFile;
})(window);
