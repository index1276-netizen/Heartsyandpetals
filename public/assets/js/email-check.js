/**
 * DilSeCraft — checkout email hint.
 *
 * Under every buyer email field: "Did you mean riya@gmail.com?" for the slips
 * people really make (gmail.con, gamil.com, gma.com…), and a warning when the
 * domain cannot receive mail. The typo lists mirror App\EmailCheck so the hint
 * and the server agree; the server asks DNS, so the hint asks the server.
 *
 * "No, mine is right" tells the server, which then lets that address through.
 */
(function (w, d) {
  'use strict';

  var POPULAR = ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'yahoo.in', 'hotmail.com', 'outlook.com',
    'icloud.com', 'rediffmail.com', 'live.com', 'ymail.com', 'protonmail.com', 'aol.com'];
  var LEGIT = ['mail.com', 'gmx.com', 'gmx.net', 'email.com', 'me.com', 'mac.com', 'live.in', 'outlook.in',
    'hotmail.co.uk', 'yahoo.co.uk', 'aol.in', 'zoho.com', 'zohomail.in', 'proton.me', 'pm.me',
    'yandex.com', 'mail.ru', 'rocketmail.com', 'msn.com', 'googlemail.com', 'icloud.in'];
  var SELECTOR = '#buyerEmail, #customerEmail, input[data-email-check]';
  var ENDPOINT = '/email-check';
  var seen = {};       // email -> server answer
  var kept = {};       // email -> true once the buyer said "mine is right"

  function distance(a, b) {
    var m = [], i, j;
    for (i = 0; i <= a.length; i++) { m[i] = [i]; }
    for (j = 0; j <= b.length; j++) { m[0][j] = j; }
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        var c = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
          m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1);
        }
      }
    }
    return m[a.length][b.length];
  }

  /** Same rules as EmailCheck::suggestDomain(). */
  function suggestDomain(domain) {
    domain = String(domain || '').toLowerCase().trim();
    if (!domain || POPULAR.indexOf(domain) > -1 || LEGIT.indexOf(domain) > -1) return null;
    var m = domain.match(/^(.+\.(?:com|in|co\.in))[a-z0-9]{1,6}$/);
    if (m && POPULAR.indexOf(m[1]) > -1) return m[1];
    var trimmed = domain.replace(/^\d+/, '');
    if (trimmed !== domain && POPULAR.indexOf(trimmed) > -1) return trimmed;
    var dot = domain.indexOf('.');
    var name = dot > -1 ? domain.slice(0, dot) : domain;
    var tld = dot > -1 ? domain.slice(dot + 1) : '';
    for (var i = 0; i < POPULAR.length; i++) {
      var p = POPULAR[i], pd = p.indexOf('.');
      if (name === p.slice(0, pd) && tld !== p.slice(pd + 1) && distance(tld, p.slice(pd + 1)) <= 2) return p;
    }
    var best = null, score = 99;
    for (var k = 0; k < POPULAR.length; k++) {
      var dd = distance(domain, POPULAR[k]);
      if (dd <= 2 && dd < score) { best = POPULAR[k]; score = dd; }
    }
    return best;
  }

  function localSuggestion(email) {
    var at = email.lastIndexOf('@');
    if (at < 1) return null;
    var dom = suggestDomain(email.slice(at + 1));
    return dom ? email.slice(0, at + 1) + dom : null;
  }

  function injectCss() {
    if (d.getElementById('email-check-css')) return;
    var s = d.createElement('style');
    s.id = 'email-check-css';
    s.textContent = '.email-check{margin:6px 0 0;padding:8px 10px;border-radius:10px;font-size:13px;line-height:1.4;'
      + 'background:#FFF6E0;border:1px solid #F3D9A0;color:#5A4420}'
      + '.email-check.is-bad{background:#FEF3F2;border-color:#FDA29B;color:#B42318;font-weight:600}'
      + '.email-check b{font-weight:700;word-break:break-all}'
      + '.email-check__row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}'
      + '.email-check button{font:inherit;font-size:12px;font-weight:600;padding:5px 10px;border-radius:999px;cursor:pointer;'
      + 'border:1px solid currentColor;background:transparent;color:inherit}'
      + '.email-check button.is-main{background:#2A2226;border-color:#2A2226;color:#fff}';
    d.head.appendChild(s);
  }

  function hintFor(input) {
    var id = input.id || '';
    var el = id ? d.getElementById(id + 'Check') : input.nextElementSibling;
    if (!el || !el.classList || !el.classList.contains('email-check')) {
      el = d.createElement('div');
      el.className = 'email-check';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      if (id) el.id = id + 'Check';
      input.insertAdjacentElement('afterend', el);
    }
    return el;
  }

  function hide(input) {
    var el = input.id ? d.getElementById(input.id + 'Check') : null;
    if (el) el.hidden = true;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /** reason: typo | no_mail | format */
  function show(input, email, suggestion, reason) {
    injectCss();
    var el = hintFor(input);
    var bad = reason === 'no_mail' || (reason === 'format' && !suggestion);
    el.classList.toggle('is-bad', bad);
    var html;
    if (suggestion) {
      html = 'Did you mean <b>' + esc(suggestion) + '</b>?'
        + (reason === 'no_mail' ? ' <span>“@' + esc(email.split('@')[1] || '') + '” can’t receive email.</span>' : '')
        + '<div class="email-check__row"><button type="button" class="is-main" data-ec="fix">Yes, use ' + esc(suggestion) + '</button>'
        + (reason === 'typo' ? '<button type="button" data-ec="keep">No, mine is right</button>' : '')
        + '</div>';
    } else if (reason === 'no_mail') {
      html = '“@' + esc(email.split('@')[1] || '') + '” can’t receive email — please check the spelling. Your gift link is sent here.';
    } else {
      html = 'Please enter a valid email address — your gift link is sent here.';
    }
    el.innerHTML = html;
    el.hidden = false;
    el.onclick = function (e) {
      var b = e.target.closest('[data-ec]');
      if (!b) return;
      if (b.getAttribute('data-ec') === 'fix') {
        input.value = suggestion;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        el.hidden = true;
      } else {
        kept[email] = true;
        el.hidden = true;
        post(email, true);
      }
    };
  }

  function post(email, keep) {
    var fd = new FormData();
    fd.append('email', email);
    if (keep) fd.append('keep', '1');
    return fetch(ENDPOINT, { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function check(input) {
    var email = String(input.value || '').trim().toLowerCase();
    if (!email) { hide(input); return; }
    if (kept[email]) { hide(input); return; }

    // Instant: the typo is known without asking anyone.
    var local = localSuggestion(email);
    if (local) show(input, email, local, 'typo');
    else if (email.indexOf('@') < 1) { show(input, email, null, 'format'); return; }
    else hide(input);

    // Then the server, which also knows whether the domain takes mail.
    var answer = seen[email];
    var p = answer ? Promise.resolve(answer) : post(email, false);
    p.then(function (res) {
      if (!res) return;
      seen[email] = res;
      if (String(input.value || '').trim().toLowerCase() !== email) return;   // they kept typing
      if (res.ok) { hide(input); return; }
      show(input, email, res.suggestion || null, res.reason);
    });
  }

  function onLeave(e) {
    var t = e.target;
    if (t && t.matches && t.matches(SELECTOR)) check(t);
  }
  d.addEventListener('focusout', onLeave, true);
  d.addEventListener('change', onLeave, true);
  // A browser autofill writes the value without focus ever leaving.
  d.addEventListener('animationstart', function (e) {
    if (e.animationName === 'onAutoFillStart' && e.target.matches && e.target.matches(SELECTOR)) check(e.target);
  }, true);

  // The pay button's own error ("Did you mean…?") already sits by the button;
  // put the actionable hint by the field as well.
  w.DilSeEmailCheck = { check: check, suggest: localSuggestion };
})(window, document);

/* Remember a guest's buyer name + email on this device (2026-11-30): the next
   gift opens with them filled in instead of blank boxes. Never overwrites what
   is already there (signed-in buyers get theirs from the account). */
(function (w, d) {
  'use strict';
  var KEY = 'dsc_buyer_v1';
  var FIELDS = { buyerName: 'name', buyerEmail: 'email' };
  function load() { try { return JSON.parse(w.localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(k, v) { try { var s = load(); s[k] = v; w.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function run() {
    var saved = load();
    Object.keys(FIELDS).forEach(function (id) {
      var el = d.getElementById(id);
      if (!el || el.dataset.dscRemember) return;
      el.dataset.dscRemember = '1';
      var k = FIELDS[id];
      if (!el.value && saved[k]) {
        el.value = saved[k];
        try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
      }
      el.addEventListener('change', function () {
        var v = el.value.trim();
        if (k === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return;
        if (v) save(k, v);
      });
    });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', run); else run();
  w.addEventListener('load', run);
})(window, document);
