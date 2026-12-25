/**
 * Tap-to-insert name chips under letter fields (views/partials/name-tokens.php).
 * Typing {{NAME}} with braces on a phone is fiddly, so a chip drops the token in
 * at the cursor and fires `input`, which is what every live preview listens to.
 *
 * A field nobody has tapped into still reports selectionStart 0, so a chip used to
 * glue the token to the very start of the prefilled words ("{{NAME}}{{NAME}}By
 * royal invitation…"). Until the buyer places the cursor, the token goes at the end.
 * A space is added where the token would touch a word.
 */
(function (d) {
  var CARET = 'tokCaret';
  function mark(ev) {
    var t = ev.target;
    if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) t.dataset[CARET] = '1';
  }
  d.addEventListener('focusin', mark);
  d.addEventListener('pointerdown', mark, true);
  d.addEventListener('keydown', mark, true);

  // keep the cursor (and the phone keyboard) in the field when a chip is tapped
  d.addEventListener('mousedown', function (ev) {
    if (ev.target.closest && ev.target.closest('[data-token]')) ev.preventDefault();
  });

  d.addEventListener('click', function (ev) {
    var chip = ev.target.closest ? ev.target.closest('[data-token]') : null;
    if (!chip) return;
    var box = chip.closest('[data-target]');
    var field = box ? d.getElementById(box.getAttribute('data-target')) : null;
    if (!field) return;
    ev.preventDefault();
    var token = chip.getAttribute('data-token');
    var v = field.value;
    var placed = field.dataset[CARET] === '1' && typeof field.selectionStart === 'number';
    var start = placed ? field.selectionStart : v.length;
    var end = placed ? field.selectionEnd : v.length;
    var before = v.slice(0, start), after = v.slice(end);
    var ins = token;
    if (before !== '' && !/[\s(“"'‘]$/.test(before)) ins = ' ' + ins;
    if (after !== '' && /^[^\s,.!?;:…)”"'’]/.test(after)) ins = ins + ' ';
    var max = parseInt(field.getAttribute('maxlength') || '0', 10);
    if (max && before.length + ins.length + after.length > max) return;
    field.value = before + ins + after;
    var at = before.length + ins.length;
    field.focus();
    field.dataset[CARET] = '1';
    try { field.setSelectionRange(at, at); } catch (e) {}
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  });
})(document);
