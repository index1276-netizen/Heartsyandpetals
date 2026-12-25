/**
 * DilSeCraft — date fields that behave like people expect.
 *
 * A gift builder's date input is as wide as the panel, so its editable
 * segments and the little calendar button sit far apart: tapping the middle
 * of the field does nothing, and typing lands in whichever segment the
 * browser guessed. Opening the picker on any click (or on focus by keyboard)
 * makes the whole field one target.
 */
(function (w, d) {
  'use strict';

  function openPicker(input) {
    if (typeof input.showPicker !== 'function' || input.disabled || input.readOnly) return;
    try {
      input.showPicker();
    } catch (e) {
      /* not allowed here (no gesture, or unsupported) — the field still types */
    }
  }

  function wire(input) {
    if (input.dataset.pickerReady) return;
    input.dataset.pickerReady = '1';

    // A click is left alone: it belongs to the day/month/year segments, and
    // the calendar button next to them opens the picker natively. Enter or
    // Space on a focused field opens it without reaching for the mouse.
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPicker(input);
      }
    });
  }

  function boot() {
    Array.prototype.forEach.call(d.querySelectorAll('input[type="date"]'), wire);
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot);
  else boot();
  // panels appear as the builder moves between steps
  w.setTimeout(boot, 1200);
  w.setTimeout(boot, 3000);
})(window, document);
