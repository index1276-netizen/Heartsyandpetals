/**
 * The richer festival-invite fields (views/partials/invite-field.php):
 * colour swatches, repeating lists (a wedding's functions, its love story),
 * "only these functions" for one guest, fields that show for one choice, and
 * the form's sections. Every value still lives in one input carrying
 * data-detail / data-cz-detail, so dsc-invites.js reads, previews, saves and
 * restores drafts exactly as it does for a plain text box: this file only
 * keeps that input in step and fires `input` on it.
 *
 * Loaded after dsc-invites.js, so a restored draft is already in the inputs.
 */
(function (w, d) {
  'use strict';

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function fire(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function parse(v, fallback) {
    try { var x = JSON.parse(v); return x == null ? fallback : x; } catch (e) { return fallback; }
  }
  function newId() {
    return Math.random().toString(36).slice(2, 10).replace(/[^a-z0-9]/g, '') || String(Date.now() % 1e8);
  }
  function niceDate(v) {
    var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? Number(m[3]) + ' ' + MON[Number(m[2]) - 1] : '';
  }
  function niceTime(v) {
    var m = String(v || '').match(/^(\d{2}):(\d{2})$/);
    if (!m) return '';
    var h = Number(m[1]);
    return (h % 12 || 12) + (m[2] === '00' ? '' : ':' + m[2]) + ' ' + (h < 12 ? 'am' : 'pm');
  }

  // ---- colour swatches ----------------------------------------------------
  [].forEach.call(d.querySelectorAll('[data-swatches-for]'), function (box) {
    var input = d.getElementById(box.getAttribute('data-swatches-for'));
    if (!input) return;
    var buttons = [].slice.call(box.querySelectorAll('.inv-swatch'));
    function paint() {
      buttons.forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-value') === input.value ? 'true' : 'false'); });
    }
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        input.value = input.value === b.getAttribute('data-value') && input.hasAttribute('data-cz-detail') ? '' : b.getAttribute('data-value');
        paint();
        fire(input);
      });
    });
    input.addEventListener('invite:sync', paint);
    paint();
  });

  // ---- fields that only matter for one choice ("My own words") -------------
  var conditional = [].slice.call(d.querySelectorAll('[data-show-if]'));
  function paintConditional() {
    conditional.forEach(function (el) {
      var rule = parse(el.getAttribute('data-show-if'), {});
      var scope = el.closest('form') || d;
      var ok = Object.keys(rule).every(function (k) {
        // "@design": the look picked in the builder (the manage page leaves
        // out fields for other looks itself, so no picker there means show)
        if (k === '@design') {
          var look = scope.querySelector('input[name="design"]:checked') || scope.querySelector('input[name="design"][type="hidden"]');
          return !look || look.value === rule[k];
        }
        var src = scope.querySelector('[data-detail="' + k + '"]');
        return src && src.value === rule[k];
      });
      el.hidden = !ok;
    });
  }
  if (conditional.length) {
    d.addEventListener('change', paintConditional);
    d.addEventListener('input', paintConditional);
    paintConditional();
  }

  // ---- repeating lists ----------------------------------------------------
  function list(box) {
    var input = d.getElementById(box.getAttribute('data-list-for'));
    if (!input) return;
    var cols = parse(box.getAttribute('data-cols'), {});
    var keys = Object.keys(cols);
    var maxRows = Number(box.getAttribute('data-rows') || 10);
    var addLabel = box.getAttribute('data-add') || 'Add one';
    var item = box.getAttribute('data-item') || 'Item';
    var rows = [];
    var openIdx = -1;

    function blank(seed) {
      var r = {};
      keys.forEach(function (k) {
        var t = cols[k].type || 'text';
        r[k] = t === 'id' ? newId() : String((seed && seed[k] != null) ? seed[k] : '');
      });
      return r;
    }
    function load() {
      var v = input.value.trim();
      var raw = v === '' ? parse(input.getAttribute('data-list-start') || '[]', []) : parse(v, []);
      rows = (Array.isArray(raw) ? raw : []).map(blank);
      // a fresh form starts from the template rows; keep those ids from now on
      if (v === '' && rows.length) save(true);
    }
    function save(quiet) {
      input.value = JSON.stringify(rows);
      if (!quiet) fire(input);
    }
    function summary(r, i) {
      var name = r.name || r.title || (item + ' ' + (i + 1));
      var when = [niceDate(r.date) || (cols.date && cols.date.type !== 'date' ? r.date : ''), niceTime(r.time)].filter(Boolean).join(', ');
      return { name: name, when: when };
    }
    function field(r, i, k) {
      var spec = cols[k] || {};
      var t = spec.type || 'text';
      if (t === 'id') return null;
      var wrap = d.createElement('label');
      wrap.className = 'inv-field' + (spec.half || t === 'date' || t === 'time' ? ' inv-field--half' : '') + (t === 'bool' ? ' inv-field--check' : '');
      var el;
      if (t === 'bool') {
        el = d.createElement('input');
        el.type = 'checkbox';
        el.checked = r[k] === '1';
        wrap.appendChild(el);
        var tx = d.createElement('span');
        tx.textContent = spec.label || k;
        wrap.appendChild(tx);
      } else {
        var lab = d.createElement('span');
        lab.textContent = spec.label || k;
        wrap.appendChild(lab);
        el = d.createElement(t === 'textarea' ? 'textarea' : 'input');
        if (t === 'textarea') el.rows = 2; else el.type = ['date', 'time', 'url'].indexOf(t) >= 0 ? t : 'text';
        if (spec.max) el.maxLength = spec.max;
        if (spec.placeholder) el.placeholder = spec.placeholder;
        el.value = r[k] || '';
        wrap.appendChild(el);
      }
      el.addEventListener(t === 'bool' ? 'change' : 'input', function (ev) {
        ev.stopPropagation();
        if (t === 'bool') {
          // one main ceremony: ticking it here unticks the others
          if (el.checked) rows.forEach(function (o) { o[k] = ''; });
          r[k] = el.checked ? '1' : '';
          if (el.checked) { render(); }
        } else {
          r[k] = el.value;
          var s = summary(r, i);
          var card = box.querySelector('[data-row="' + i + '"]');
          if (card) {
            card.querySelector('.inv-row__name').textContent = s.name;
            card.querySelector('.inv-row__when').textContent = s.when;
          }
        }
        save();
      });
      if (t !== 'bool') el.addEventListener('change', function (ev) { ev.stopPropagation(); });
      return wrap;
    }
    function render() {
      box.textContent = '';
      rows.forEach(function (r, i) {
        var card = d.createElement('details');
        card.className = 'inv-row';
        card.setAttribute('data-row', String(i));
        if (i === openIdx) card.open = true;
        var sum = d.createElement('summary');
        sum.className = 'inv-row__sum';
        var s = summary(r, i);
        sum.innerHTML = '<span class="inv-row__n"></span><b class="inv-row__name"></b><small class="inv-row__when"></small>';
        sum.querySelector('.inv-row__n').textContent = String(i + 1);
        sum.querySelector('.inv-row__name').textContent = s.name;
        sum.querySelector('.inv-row__when').textContent = s.when;
        if (r.main === '1') {
          var star = d.createElement('span');
          star.className = 'inv-row__main';
          star.textContent = 'Main';
          sum.appendChild(star);
        }
        card.appendChild(sum);
        card.addEventListener('toggle', function () {
          if (card.open) {
            openIdx = i;
            [].forEach.call(box.querySelectorAll('.inv-row[open]'), function (o) { if (o !== card) o.open = false; });
          } else if (openIdx === i) {
            openIdx = -1;
          }
        });

        var body = d.createElement('div');
        body.className = 'inv-row__body';
        keys.forEach(function (k) { var f = field(r, i, k); if (f) body.appendChild(f); });

        var tools = d.createElement('div');
        tools.className = 'inv-row__tools';
        function tool(label, fn, cls) {
          var b = d.createElement('button');
          b.type = 'button';
          b.className = 'inv-row__tool' + (cls ? ' ' + cls : '');
          b.textContent = label;
          b.addEventListener('click', fn);
          tools.appendChild(b);
        }
        if (i > 0) tool('↑ Move up', function () { var t = rows[i - 1]; rows[i - 1] = rows[i]; rows[i] = t; openIdx = i - 1; render(); save(); });
        if (i < rows.length - 1) tool('↓ Move down', function () { var t = rows[i + 1]; rows[i + 1] = rows[i]; rows[i] = t; openIdx = i + 1; render(); save(); });
        tool('Remove', function () {
          if ((r.name || r.title || r.text) && !w.confirm('Remove “' + s.name + '”?')) return;
          rows.splice(i, 1);
          openIdx = -1;
          render(); save();
        }, 'is-del');
        body.appendChild(tools);
        card.appendChild(body);
        box.appendChild(card);
      });
      if (rows.length < maxRows) {
        var add = d.createElement('button');
        add.type = 'button';
        add.className = 'inv-row__add';
        add.textContent = '+ ' + addLabel;
        add.addEventListener('click', function () {
          rows.push(blank());
          openIdx = rows.length - 1;
          render(); save();
          var last = box.querySelector('[data-row="' + openIdx + '"] input, [data-row="' + openIdx + '"] textarea');
          if (last) last.focus();
        });
        box.appendChild(add);
      }
      if (!rows.length) {
        var none = d.createElement('p');
        none.className = 'inv-note inv-row__none';
        none.textContent = 'Nothing here — this part is left out of the invite.';
        box.insertBefore(none, box.firstChild);
      }
    }
    input.addEventListener('invite:sync', function () { load(); render(); });
    load();
    render();
  }
  [].forEach.call(d.querySelectorAll('[data-list-for]'), list);

  // ---- "only these functions" for one guest ---------------------------------
  [].forEach.call(d.querySelectorAll('[data-eventpick]'), function (box) {
    var input = box.querySelector('input[type=hidden]');
    var holder = box.querySelector('[data-eventpick-list]');
    var from = box.getAttribute('data-from') || 'events';
    var dlg = box.closest('dialog');
    function rowsNow(details) {
      var src = d.querySelector('#detailsForm [data-detail="' + from + '"]');
      var v = (details && details[from]) || (src ? src.value : '') || '[]';
      return parse(v, []).filter(function (r) { return r && r.id; });
    }
    function paint(details) {
      var rows = rowsNow(details);
      var picked = input.value ? input.value.split(',') : [];
      holder.textContent = '';
      box.hidden = rows.length < 2;
      rows.forEach(function (r) {
        var lab = d.createElement('label');
        lab.className = 'inv-pickevents__opt';
        var cb = d.createElement('input');
        cb.type = 'checkbox';
        cb.value = r.id;
        cb.checked = !picked.length || picked.indexOf(r.id) >= 0;
        var tx = d.createElement('span');
        tx.textContent = (r.name || 'Function') + (niceDate(r.date) ? ' · ' + niceDate(r.date) : '');
        lab.appendChild(cb); lab.appendChild(tx);
        holder.appendChild(lab);
        cb.addEventListener('change', function (ev) {
          ev.stopPropagation();
          var all = [].slice.call(holder.querySelectorAll('input'));
          var on = all.filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
          input.value = on.length === all.length ? '' : (on.length ? on.join(',') : all[0].value);
          if (!on.length) all[0].checked = true;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        });
      });
    }
    if (dlg) dlg.addEventListener('invite:cz-fill', function (e) { paint(e.detail && e.detail.details); });
    paint(null);
  });

  // ---- sections: one open at a time, and the preview turns to that part -----
  function previewGoto(page) {
    if (!page) return;
    var frame = d.getElementById('invPreview');
    if (frame && frame.contentWindow) frame.contentWindow.postMessage({ type: 'invite:goto', page: page }, w.location.origin);
  }
  [].forEach.call(d.querySelectorAll('.inv-acc'), function (acc) {
    acc.addEventListener('toggle', function () {
      if (!acc.open) return;
      [].forEach.call(acc.parentNode.querySelectorAll(':scope > .inv-acc[open]'), function (o) { if (o !== acc) o.open = false; });
      previewGoto(acc.getAttribute('data-preview-page'));
      var top = acc.getBoundingClientRect().top;
      if (top < 70) w.scrollBy({ top: top - 90, behavior: 'smooth' });
    });
  });
  // a required field inside a closed section: open it so the browser can point at it
  d.addEventListener('invalid', function (e) {
    var acc = e.target && e.target.closest && e.target.closest('.inv-acc');
    if (acc && !acc.open) acc.open = true;
  }, true);
})(window, document);
