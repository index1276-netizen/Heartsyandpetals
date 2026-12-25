(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Pristine copy of this file, taken before anything is drawn. Used by "Download finished invite".
const TEMPLATE = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
const SAMPLE = typeof window.__W3D_BUILD__ === 'function' ? window.__W3D_BUILD__(JSON.parse($('#invite-data').textContent)) : JSON.parse($('#invite-data').textContent);
const KEY = 'dsc-wedding-invite-3d-draft-2';
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stage = $('#stage');

const THEMES = {
  sindoor: { label: 'Sindoor red',    bg: '#7a0c1c', accent: '#f59e0b', gold: '#e8c46a', paper: '#fff6e3', ink: '#3d0a12' },
  rani:    { label: 'Rani pink',      bg: '#8c0b4f', accent: '#ffb224', gold: '#f1d07c', paper: '#fff4ec', ink: '#44072a' },
  mayur:   { label: 'Peacock green',  bg: '#0b4c46', accent: '#f2a71b', gold: '#e4c56e', paper: '#fbf6e6', ink: '#0c2f2b' },
  neelam:  { label: 'Royal blue',     bg: '#15235f', accent: '#f0a92b', gold: '#e6c874', paper: '#f9f5e8', ink: '#131b45' },
  haldi:   { label: 'Haldi marigold', bg: '#f4b61f', accent: '#c2410c', gold: '#8f1622', paper: '#fffaf0', ink: '#4a0d12' },
  gulabi:  { label: 'Blush and gold', bg: '#f6dcd6', accent: '#c2416b', gold: '#a8782a', paper: '#fffaf6', ink: '#4a1524' }
};
const IC = {
  sun: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5M5.3 5.3l2.5 2.5M16.2 16.2l2.5 2.5M18.7 5.3l-2.5 2.5M7.8 16.2l-2.5 2.5"/>',
  leaf: '<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l8-8"/>',
  note: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  dhol: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v10c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 8l14 9M19 8L5 17"/>',
  flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2 0 2 .8 3 2 3 0-3 0-5.8 1-8.8z"/>',
  rings: '<circle cx="9" cy="14.5" r="5"/><circle cx="15" cy="14.5" r="5"/><path d="M10 6.5l1-2h2l1 2"/>',
  diya: '<path d="M4 13h16c0 4-3.5 6-8 6s-8-2-8-6zM12 4c1.5 2 2 3 2 4a2 2 0 0 1-4 0c0-1 .5-2 2-4z"/>',
  heart: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  mail: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 8l9 6 9-6"/>',
  img: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.5 9"/>',
  pin: '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.500-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>'
};
const KINDS = {
  haldi: ['Haldi', '#946600', 'sun'], mehndi: ['Mehndi', '#2f7d32', 'leaf'], sangeet: ['Sangeet', '#c2185b', 'note'],
  tilak: ['Tilak / Engagement', '#00796b', 'rings'], baraat: ['Baraat', '#d84315', 'dhol'], wedding: ['Wedding', '#b71c1c', 'flame'],
  reception: ['Reception', '#6a1b9a', 'diya'], other: ['Other', '#6d4c41', 'diya']
};
const icon = (k, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const ARCH = '<svg class="archbg" viewBox="0 0 300 440" preserveAspectRatio="none" aria-hidden="true"><path d="M12 440V100c0-30 34-30 50-48 22-24 58-22 88-44 30 22 66 20 88 44 16 18 50 18 50 48v340"/><path d="M24 440V104c0-24 30-26 46-42 20-22 54-22 80-40 26 18 60 18 80 40 16 16 46 18 46 42v336"/></svg>';
const GATE = '<div class="gate"><div class="leaf l"><i></i></div><div class="leaf r"><i></i></div></div>';
const ORN = '<div class="orn" aria-hidden="true"><i></i></div>';

let D = load();
function load() {
  let d = clone(SAMPLE);
  if (d.showEditor) { try { const s = localStorage.getItem(KEY); if (s) d = Object.assign(d, JSON.parse(s)); } catch (e) {} }
  ['messages', 'events', 'photos', 'contacts'].forEach(k => { if (!Array.isArray(d[k])) d[k] = []; });
  ['bride', 'groom', 'titles', 'venue'].forEach(k => { if (!d[k] || typeof d[k] !== 'object') d[k] = {}; });
  while (d.messages.length < 2) d.messages.push({ from: '', text: '', sign: '' });
  return d;
}
// What the guest has done so far. Kept across redraws while editing.
const ST = { opened: false, revealed: false, fi: 0, tab: 0, ang: 0, angT: 0, R: 0, step: 60, dragged: false, lit: [0, 0, 0, 0, 0] };

/* ---------- helpers ---------- */
function parts(d) { const [y, m, dd] = String(d || '').split('-').map(Number); return y && m && dd ? { y, m, d: dd, dow: new Date(Date.UTC(y, m - 1, dd)).getUTCDay() } : null; }
function fmtDate(d) { const p = parts(d); return p ? `${DOW[p.dow]}, ${p.d} ${MON[p.m - 1]} ${p.y}` : 'Date to be announced'; }
function fmtTime(t) { if (!/^\d{1,2}:\d{2}/.test(t || '')) return ''; let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; }
function instant(d, t) { if (!parts(d)) return null; const x = new Date(`${d}T${t || '00:00'}:00${D.utcOffset || '+05:30'}`); return isNaN(x) ? null : x; }
const pair = () => D.groomFirst ? [D.groom, D.bride] : [D.bride, D.groom];
const ini = p => esc((p.name || '').trim().charAt(0).toUpperCase());
const title = () => { const [a, b] = pair(); return `${a.name || 'Bride'} ${D.wedsWord || 'weds'} ${b.name || 'Groom'}`; };
const both = () => { const [a, b] = pair(); return `${a.name || 'the bride'} and ${b.name || 'the groom'}`; };
const guest = () => (new URLSearchParams(location.search).get('to') || D.guestName || '').trim();
const pageLink = () => location.href.split(/[?#]/)[0];
const mapLink = (name, address, url) => url || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([name, address].filter(Boolean).join(', '));
function calLink(e) {
  const s = instant(e.date, e.time || '10:00'); if (!s) return '';
  const f = x => x.toISOString().replace(/[-:]|\.\d{3}/g, '');
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(`${e.name} | ${title()}`) +
    `&dates=${f(s)}/${f(new Date(+s + 3 * 36e5))}&location=` + encodeURIComponent([e.venue, e.address].filter(Boolean).join(', '));
}
function wa(phone, text) { let n = String(phone || '').replace(/\D/g, ''); if (n.length === 10) n = '91' + n; return `https://wa.me/${n}?text=` + encodeURIComponent(text); }
const evKey = e => (parts(e.date) ? e.date : '9999') + (e.time || '');
const evs = () => D.events.filter(e => e && e.name).sort((a, b) => evKey(a).localeCompare(evKey(b)));
const msgs = () => D.messages.filter(m => m && m.text);
const photos = () => D.photos.filter(p => p && p.src);
const contacts = () => D.contacts.filter(c => c && (c.name || c.phone));
const ext = 'target="_blank" rel="noopener"';

/* ---------- theme ---------- */
function lum(hex) { const n = parseInt(String(hex).slice(1), 16); const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
const palette = () => ({ ...(THEMES[D.theme] || THEMES.sindoor), ...(D.custom || {}) });
function applyTheme() {
  const t = palette(), dark = lum(t.bg) < .32, s = document.documentElement.style;
  ['bg', 'accent', 'gold', 'paper', 'ink'].forEach(k => s.setProperty('--' + k, t[k]));
  s.setProperty('--on-bg', dark ? '#fff4de' : t.ink);
  s.setProperty('--paper-accent', dark ? t.bg : t.ink);
  s.setProperty('--on-gold', lum(t.gold) > .38 ? t.ink : '#fff8ea');
  s.setProperty('--deep-k', dark ? '70%' : '90%');
  s.setProperty('--shine', dark ? `color-mix(in srgb,${t.gold} 40%,#fff)` : t.accent);
  $('meta[name=theme-color]').content = t.bg;
}

/* ---------- decorations ---------- */
function toran() {
  let b = '';
  for (let x = 8; x < 96; x += 16) b += `<path class="lf" d="M${x} 0q-6 9 0 20q6-11 0-20z"/>`;
  for (let i = 0; i <= 12; i++) b += `<circle class="${i % 2 ? 'm1' : 'm2'}" cx="${i * 8}" cy="${(10 + 26 * Math.sin(Math.PI * i / 12)).toFixed(1)}" r="5.2"/>`;
  [0, 96].forEach(x => { b += `<circle class="m1" cx="${x}" cy="21" r="4.5"/><circle class="m2" cx="${x}" cy="30" r="4.5"/><circle class="m1" cx="${x}" cy="39" r="4.5"/><path class="lf" d="M${x} 44q-7 10 0 24q7-14 0-24z"/>`; });
  $('#toran').innerHTML = `<svg width="100%" height="44"><defs><pattern id="tp" width="96" height="70" patternUnits="userSpaceOnUse" patternTransform="scale(.62)">${b}</pattern></defs><rect width="100%" height="44" fill="url(#tp)"/></svg>`;
}
function mandala() {
  let s = '';
  [[16, 152, 36], [12, 106, 32], [8, 62, 28]].forEach(([n, r, w]) => {
    for (let i = 0; i < n; i++) s += `<path transform="rotate(${360 / n * i} 200 200)" d="M200 ${200 - r}q${w / 2} ${r * .3} 0 ${r * .6}q${-w / 2} ${-r * .3} 0 ${-r * .6}z"/>`;
  });
  for (let i = 0; i < 32; i++) s += `<circle transform="rotate(${11.25 * i} 200 200)" cx="200" cy="34" r="2.2" fill="currentColor"/>`;
  s += '<circle cx="200" cy="200" r="158"/><circle cx="200" cy="200" r="176"/><circle cx="200" cy="200" r="110"/><circle cx="200" cy="200" r="66"/>';
  return `<svg viewBox="0 0 400 400" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">${s}</svg>`;
}
// Falling marigold petals plus the bursts fired by the seal, the scratch card and "Shower flowers".
const P = [];
const cv = $('#petals'), cx = cv.getContext('2d');
function sizeCanvas() { cv.width = stage.clientWidth; cv.height = stage.clientHeight; }
function burst(n) {
  if (RM) return;
  for (let i = 0; i < n; i++) P.push({ x: .5 + (Math.random() - .5) * .6, y: 1.02, vx: (Math.random() - .5) * .012, vy: -(.012 + Math.random() * .017), r: 4 + Math.random() * 5, a: Math.random() * 6.28, w: .5 + Math.random(), life: 1 });
}

/* ---------- scenes ---------- */
const SC = [
  { id: 'cover', label: 'Invite' },
  { id: 'couple', label: 'Couple', ic: 'heart' },
  { id: 'date', label: 'Date', ic: 'cal' },
  { id: 'fn', label: 'Functions', ic: 'diya', show: () => evs().length },
  { id: 'msg', label: 'Messages', ic: 'mail', show: () => msgs().length },
  { id: 'ph', label: 'Photos', ic: 'img', show: () => photos().length || D.showEditor || D.photoSlots },
  { id: 'venue', label: 'Venue', ic: 'pin' },
  { id: 'rsvp', label: 'RSVP', ic: 'check', show: () => !!D.rsvp },
  { id: 'bless', label: 'Blessings', ic: 'sun' }
];
let order = [], cur = 0, curTilt = null, ringEl = null, lastId = '', enterT = 0;
const inn = id => $(`#s-${id} .in`);

function rCover() {
  const [a, b] = pair(), g = guest(), p = parts(D.weddingDate);
  inn('cover').className = 'in' + (ST.opened ? ' opening' : '');
  inn('cover').innerHTML = `
    ${D.showEditor ? '<p class="pill">Sample details. Tap Customize to add yours.</p>' : ''}
    ${D.blessing ? `<p class="bless">${esc(D.blessing)}</p>` : ''}
    <div class="hello">${g ? `<p class="dear">${esc(D.guestLabel || 'Dear')} <b>${esc(g)}</b>,</p>` : ''}
      <p class="lead">${esc(D.coverLine)}</p><h1 class="cnames">${esc(a.name)}<i>&amp;</i>${esc(b.name)}</h1></div>
    <div class="env ${ST.opened ? 'open half' : ''}" id="env">
      <div class="back"></div>
      <div class="card"><div><span class="mono">${ini(a)}<i>&amp;</i>${ini(b)}</span><small>Wedding invitation</small>${p ? `<b>${String(p.d).padStart(2, '0')} . ${String(p.m).padStart(2, '0')} . ${p.y}</b>` : ''}</div></div>
      <div class="pocket"></div>
      <svg class="seam" viewBox="0 0 100 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L50 36.4L100 0M0 70L39 28M100 70L61 28"/></svg>
      <div class="flap"></div>
      <button class="seal" id="seal" type="button" aria-label="Break the seal and open the invitation">${ini(a)}${ini(b)}</button>
    </div>
    <button class="btn" id="openBtn" type="button">${ST.opened ? 'View the invitation' : 'Tap the seal to open'}</button>`;
}
function openEnv() {
  if (ST.opened) { go(1); return; }
  ST.opened = true;
  const e = $('#env'); e.classList.add('open'); inn('cover').classList.add('opening');
  setTimeout(() => e.classList.add('half'), RM ? 0 : 450);
  $('#openBtn').textContent = 'View the invitation';
  burst(46); chime([659, 784, 988, 1319]); music(true);
  setTimeout(() => { if (cur === 0) go(1); }, RM ? 600 : 1900);
}
function rCouple() {
  const [a, b] = pair();
  const who = p => `<p class="name z1">${esc(p.name)}</p>${p.parents ? `<p class="parents">${esc(p.parents)}</p>` : ''}`;
  inn('couple').innerHTML = `
    <div class="portrait"><div class="halo">${mandala()}</div><button class="arch" id="archBtn" type="button" aria-label="Shower petals on the couple">${D.couplePhoto
      ? (D.couplePhoto2 ? `<span class="duo"><img src="${esc(D.couplePhoto)}" alt="${esc(a.name)}"><img src="${esc(D.couplePhoto2)}" alt="${esc(b.name)}"></span>` : `<img src="${esc(D.couplePhoto)}" alt="${esc(a.name)} and ${esc(b.name)}">`)
      : `<span class="mono" aria-hidden="true">${ini(a)}<i>&amp;</i>${ini(b)}</span>`}</button></div>
    ${D.inviteLine ? `<p class="lead">${esc(D.inviteLine)}</p>` : ''}
    ${who(a)}<p class="weds">${esc(D.wedsWord || 'weds')}</p>${who(b)}
    ${D.tagline ? `<p class="lead">${esc(D.tagline)}</p>` : ''}
    ${D.city ? `<p class="where">${esc(D.city)}</p>` : ''}`;
}
function rDate() {
  const p = parts(D.weddingDate), t = fmtTime(D.weddingTime);
  const cal = calLink({ name: 'Wedding', date: D.weddingDate, time: D.weddingTime, venue: D.venue.name, address: D.venue.address });
  inn('date').innerHTML = `<h2>${esc(D.titles.date || 'Save the date')}</h2>${ORN}
    <div class="scratch ${ST.revealed ? 'done' : ''}" id="scratch" data-noswipe>
      <div class="under">${p ? `<b>${p.d}</b><span>${MON[p.m - 1]} ${p.y}</span><small>${DOW[p.dow]}${t ? ', ' + t : ''}</small>` : '<span>Date to be announced</span>'}</div>
      <canvas id="scv" aria-hidden="true"></canvas>
    </div>
    <div class="row"><button class="btn ghost sm" id="revealBtn" type="button" ${ST.revealed ? 'hidden' : ''}>Reveal the date</button>
      ${cal ? `<a class="btn ghost sm" id="calBtn" ${ext} href="${esc(cal)}" ${ST.revealed ? '' : 'hidden'}>Add to calendar</a>` : ''}</div>
    <div class="cd" id="cd">${['Days', 'Hours', 'Minutes', 'Seconds'].map(l => `<div><b>00</b><span>${l}</span></div>`).join('')}</div>
    <p class="cdmsg" id="cdMsg" hidden></p>`;
  tick(); drawScratch();
}
function tick() {
  const el = $('#cd'); if (!el) return;
  const t = instant(D.weddingDate, D.weddingTime), msg = $('#cdMsg');
  if (!t) { el.hidden = true; msg.hidden = true; return; }
  const s = Math.floor((t - Date.now()) / 1000);
  if (s <= 0) { el.hidden = true; msg.hidden = false; msg.textContent = s > -86400 ? 'Today is the day. See you at the mandap!' : 'Happily married. Thank you for your blessings.'; return; }
  el.hidden = false; msg.hidden = true;
  const v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
  $$('b', el).forEach((b, i) => {
    const x = String(v[i]).padStart(2, '0'); if (b.textContent === x) return;
    b.textContent = x; b.classList.remove('flip'); void b.offsetWidth; b.classList.add('flip');
  });
}
function drawScratch() {
  const c = $('#scv'); if (!c || ST.revealed) return;
  const w = c.clientWidth, h = c.clientHeight; if (!w || c.dataset.ok === w + 'x' + h) return;
  c.width = w * 2; c.height = h * 2; c.dataset.ok = w + 'x' + h;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, w, h); x.scale(2, 2);
  [[0, '#b8862b'], [.3, '#f6e09a'], [.55, '#c9952f'], [.8, '#f3d47c'], [1, '#b8862b']].forEach(s => g.addColorStop(s[0], s[1]));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 70; i++) x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  x.fillStyle = '#4e3505'; x.textAlign = 'center'; x.font = '600 15px system-ui,sans-serif';
  x.fillText('Scratch here', w / 2, h / 2 - 5); x.fillText('to reveal the date', w / 2, h / 2 + 15);
  x.setTransform(1, 0, 0, 1, 0, 0);
}
let scr = false, scN = 0;
function scratchAt(e) {
  const c = $('#scv'); if (!c || !c.width) return;
  const r = c.getBoundingClientRect(), x = c.getContext('2d');
  x.globalCompositeOperation = 'destination-out'; x.beginPath();
  x.arc((e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height, 44, 0, 6.3); x.fill();
  x.globalCompositeOperation = 'source-over';
  if (++scN % 8 === 0) checkScratch();
}
function checkScratch() {
  const c = $('#scv'); if (!c || ST.revealed || !c.width) return;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 3; i < d.length; i += 16) if (d[i] < 40) n++;
  if (n / (d.length / 16) > .42) reveal();
}
function reveal() {
  if (ST.revealed) return; ST.revealed = true; chime([784, 1047, 1319]);
  $('#scratch').classList.add('done'); $('#revealBtn').hidden = true; if ($('#calBtn')) $('#calBtn').hidden = false; burst(34);
}
function rFn() {
  const ev = evs(); ST.fi = Math.max(0, Math.min(ST.fi, ev.length - 1));
  const dates = [...new Set(ev.map(e => parts(e.date) ? e.date : ''))];
  inn('fn').innerHTML = `<h2>${esc(D.titles.functions || 'Wedding functions')}</h2>
    <div class="chips">${dates.map(d => { const p = parts(d); return `<button class="chip" type="button" data-d="${d}">${p ? `<b>${p.d}</b>${MON[p.m - 1].slice(0, 3)}<span>${DOW[p.dow].slice(0, 3)}</span>` : '<b>?</b>Soon'}</button>`; }).join('')}</div>
    <div class="flow" id="flow" data-noswipe>${ev.map((e, i) => {
      const k = KINDS[e.kind] || KINDS.other, cal = calLink(e), has = e.venue || e.address || e.mapUrl;
      return `<div class="fc" data-i="${i}" style="--k:${k[1]}"><div class="flipper">
        <div class="face f"><span class="ico">${icon(k[2], 30)}</span><h3>${esc(e.name)}</h3><p class="d">${fmtDate(e.date)}</p>${fmtTime(e.time) ? `<p class="t">${fmtTime(e.time)} onwards</p>` : ''}
          <button class="btn sm" type="button" data-flip>Venue and directions</button></div>
        <div class="face b"><h3>${esc(e.name)}</h3>${e.venue ? `<p class="v">${esc(e.venue)}</p>` : ''}${e.address ? `<p class="ad">${esc(e.address)}</p>` : ''}${e.note ? `<p class="n">${esc(e.note)}</p>` : ''}
          <div class="row">${has ? `<a class="btn sm" ${ext} href="${esc(mapLink(e.venue, e.address, e.mapUrl))}">Directions</a>` : ''}${cal ? `<a class="btn sm ghost" ${ext} href="${esc(cal)}">Add to calendar</a>` : ''}</div>
          <button class="btn sm ghost" type="button" data-flip>Back</button></div>
      </div></div>`; }).join('')}</div>
    <div class="ctl"><button class="ib" type="button" data-fl="-1" aria-label="Previous function">${$('#prev').innerHTML}</button><span id="flN"></span><button class="ib" type="button" data-fl="1" aria-label="Next function">${$('#next').innerHTML}</button></div>`;
  layFlow();
}
function layFlow() {
  const ev = evs(), cards = $$('#flow .fc'); if (!cards.length) return;
  cards.forEach((c, i) => {
    const d = i - ST.fi, ad = Math.abs(d);
    c.style.transform = `translateX(${d * 60}%) translateZ(${-ad * 170}px) rotateY(${d ? (d > 0 ? -42 : 42) : 0}deg)`;
    c.style.zIndex = 20 - ad; c.style.opacity = ad > 2 ? 0 : 1; c.style.pointerEvents = ad > 2 ? 'none' : '';
    if (d) c.classList.remove('flipped');
  });
  const dk = parts(ev[ST.fi].date) ? ev[ST.fi].date : '';
  $$('#s-fn .chip').forEach(b => b.classList.toggle('on', b.dataset.d === dk));
  $('#flN').textContent = `${ST.fi + 1} of ${ev.length}`;
}
function rMsg() {
  const ms = msgs(); ST.tab = Math.max(0, Math.min(ST.tab, ms.length - 1));
  inn('msg').innerHTML = `<h2>${esc(D.titles.messages || 'A message for you')}</h2>
    <div class="tabs">${ms.map((m, i) => `<button type="button" data-tab="${i}" class="${i === ST.tab ? 'on' : ''}">${esc(m.from || 'Message ' + (i + 1))}</button>`).join('')}</div>
    <div class="scrollbox ${order[cur] && order[cur].id === 'msg' ? 'open' : ''}" id="scrollbox"><div class="rod"></div><div class="sheet"><div class="txt" id="msgTxt"></div></div><div class="rod"></div></div>`;
  fillMsg();
}
function fillMsg() { const m = msgs()[ST.tab]; if (m) $('#msgTxt').innerHTML = `<p>${esc(m.text)}</p>${m.sign ? `<p class="sign">${esc(m.sign)}</p>` : ''}`; }
function unroll() { const s = $('#scrollbox'); if (!s) return; s.classList.remove('open'); setTimeout(() => s.classList.add('open'), RM ? 0 : 450); }
function rPh() {
  const ph = photos(); let items = ph.length ? ph.map((p, i) => ({ ...p, i })) : Array(6).fill(null);
  while (items.length < 6) items = items.concat(items.slice(0, Math.min(items.length, 6 - items.length)));
  ST.step = 360 / items.length;
  inn('ph').innerHTML = `<h2>${esc(D.titles.gallery || 'Our moments')}</h2>${ORN}
    <div class="ringwrap" id="ringwrap" data-noswipe><div class="ring3d" id="ring">${items.map(p => p
      ? `<button class="pn" type="button" data-i="${p.i}" aria-label="Open photo ${p.i + 1}"><img src="${esc(p.src)}" alt="${esc(p.caption || 'Photo ' + (p.i + 1))}" draggable="false"></button>`
      : '<div class="pn empty">Your photo here</div>').join('')}</div></div>
    <div class="ctl"><button class="ib" type="button" data-ring="1" aria-label="Spin left">${$('#prev').innerHTML}</button><span>${ph.length ? 'Drag to spin, tap a photo to open' : 'Add photos in the builder'}</span><button class="ib" type="button" data-ring="-1" aria-label="Spin right">${$('#next').innerHTML}</button></div>`;
  ringEl = $('#ring'); layRing();
}
function layRing() {
  if (!ringEl || !ringEl.offsetWidth) return;
  const pn = $$('.pn', ringEl); ST.R = Math.round(ringEl.offsetWidth / 2 / Math.tan(Math.PI / pn.length)) + 14;
  pn.forEach((p, j) => p.style.transform = `rotateY(${j * ST.step}deg) translateZ(${ST.R}px)`);
}
function rVenue() {
  const v = D.venue, cs = contacts(), t = fmtTime(D.weddingTime);
  inn('venue').innerHTML = `<h2>${esc(D.titles.venue || 'The venue')}</h2>${ORN}
    ${v.name || v.address ? `<div class="paper venue"><div class="pin">${icon('pin', 30)}</div><small>Wedding venue</small><h3>${esc(v.name)}</h3><p>${esc(v.address)}</p>
      ${parts(D.weddingDate) ? `<p class="vd">${fmtDate(D.weddingDate)}${t ? ' at ' + t : ''}</p>` : ''}
      <a class="btn sm" ${ext} href="${esc(mapLink(v.name, v.address, v.mapUrl))}">Open in Google Maps</a></div>` : ''}
    ${cs.length ? `<div class="rsvp"><h3>For any help, contact</h3>${cs.map(x => `<p class="who">${x.label ? `<small>${esc(x.label)}</small>` : ''}${esc(x.name)}${x.phone ? ' · ' + esc(x.phone) : ''}</p>`).join('')}</div>` : ''}`;
}
const wishHref = () => { const c = contacts().find(x => x.phone), t = ($('#wish') && $('#wish').value.trim()) || `Wishing ${both()} a lifetime of love and happiness.`; return c ? wa(c.phone, t) : 'https://wa.me/?text=' + encodeURIComponent(t); };
function rBless() {
  inn('bless').innerHTML = `${D.closing ? `<p class="closing z1">${esc(D.closing)}</p>` : ''}${D.hashtag ? `<p class="tag">${esc(D.hashtag)}</p>` : ''}
    <div class="diyas">${ST.lit.map((on, i) => `<button class="dy ${on ? 'lit' : ''}" type="button" data-dy="${i}" aria-label="Light diya ${i + 1}"><span class="fl"></span><svg viewBox="0 0 52 30" aria-hidden="true"><path d="M4 8h44c0 12-9 20-22 20S4 20 4 8z"/></svg></button>`).join('')}</div>
    <p class="tiny" id="dyMsg">${ST.lit.every(Boolean) ? 'Thank you. Your blessings light up our wedding.' : 'Tap each diya to light it and bless the couple'}</p>
    <label class="sr" for="wish">Your blessing for the couple</label>
    <textarea id="wish" rows="2" placeholder="Write your blessing for the couple"></textarea>
    <a class="btn sm" id="wishGo" ${ext} href="${esc(wishHref())}">Send blessing on WhatsApp</a>
    <div class="row"><button class="btn sm ghost" id="replay" type="button">Replay</button></div>
    <p class="credit"><a href="/invites/wedding?design=card3d&utm_source=invite&utm_medium=footer&utm_campaign=card3d" target="_blank" rel="noopener">Made with love on DilSeCraft&trade;</a></p>`;
}

function render() {
  applyTheme();
  order = SC.filter(s => !s.show || s.show());
  SC.forEach(s => { const el = $('#s-' + s.id); el.hidden = !order.includes(s); if (!$('.archbg', el)) $('.tilt', el).insertAdjacentHTML('afterbegin', (s.id === 'cover' ? GATE : '') + ARCH); });
  $('#prog').innerHTML = order.map((s, i) => `<button type="button" data-n="${i}" aria-label="Go to ${s.label}"></button>`).join('');
  $('#nav').innerHTML = order.filter(s => s.ic).map(s => `<button type="button" data-id="${s.id}" aria-label="${s.label}">${icon(s.ic, 20)}<span>${s.label}</span></button>`).join('');
  rCover(); rCouple(); rDate(); if (evs().length) rFn(); if (msgs().length) rMsg(); if (photos().length || D.showEditor || D.photoSlots) rPh(); rVenue(); if (D.rsvp) rRsvp(); rBless();
  document.title = title() + ' | Wedding Invitation';
  $('#edBtn').hidden = !D.showEditor;
  if (D.music && $('#aud').getAttribute('src') !== D.music) $('#aud').src = D.music;
  go(cur);
}
function go(n) {
  n = Math.max(0, Math.min(order.length - 1, n));
  if (n > 0 && !ST.opened) { ST.opened = true; rCover(); }
  if (curTilt) curTilt.style.transform = '';
  cur = n; const id = order[n].id, fresh = id !== lastId; lastId = id;
  order.forEach((s, i) => { $('#s-' + s.id).className = 'scene ' + (i < n ? 'past' : i > n ? 'next' : 'cur' + (fresh ? ' enter' : '')); });
  if (fresh) { clearTimeout(enterT); enterT = setTimeout(() => $('#s-' + id).classList.remove('enter'), 1900); }
  stage.style.setProperty('--i', n);
  $$('#prog button').forEach((b, i) => b.classList.toggle('on', i <= n));
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  $('#nav').classList.toggle('off', n === 0);
  $('#prev').disabled = n === 0; $('#next').disabled = n === order.length - 1;
  curTilt = $(`#s-${id} .tilt`);
  if (n === 1 && !ST.hinted) { ST.hinted = true; const h = $('#hint'); h.classList.add('show'); setTimeout(() => h.classList.remove('show'), 4500); }
  else if (n !== 1) $('#hint').classList.remove('show');
  fit();
  if (id === 'msg') unroll();
  if (id === 'date') drawScratch();
  if (id === 'ph') layRing();
}
// Sizes every page to the screen: content grows to fill a tall phone and shrinks on a short one, so nothing is cut off.
// True when something in the page column no longer fits its width (the 3D widgets overflow on purpose and are skipped).
const tooWide = el => [...el.children].some(c => c.offsetWidth > el.clientWidth + 1 || (!c.matches('[data-noswipe],.portrait,.env,.scrollbox,.sr') && c.scrollWidth > c.clientWidth + 1));
function fit() {
  $$('.scene:not([hidden]) .in').forEach(el => {
    el.style.scale = ''; el.style.width = '';
    const p = el.parentElement, H = p.clientHeight - 8, W = p.clientWidth; let k = 0;
    for (const c of [1.45, 1.38, 1.3, 1.22, 1.15, 1.08, 1]) {      // largest size whose reflowed content still fits
      el.style.width = (W / c) + 'px'; if (el.offsetHeight * c <= H && !tooWide(el)) { k = c; break; }
    }
    if (!k) { el.style.width = ''; k = Math.max(.55, Math.min(1, H / el.offsetHeight)); }
    el.style.scale = k === 1 ? '' : k.toFixed(3);
  });
}
// Soft bell sounds made in the browser (no audio files), plus the optional background track.
let AC = null, soundOn = true;
function chime(notes, gap = .1) {
  if (!soundOn) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t0 = AC.currentTime;
    notes.forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain(), t = t0 + i * gap; o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.11, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .9);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 1);
    });
  } catch (e) {}
}
function music(on) {   // music(true): start the track if sound is on. music(): the sound button was tapped.
  const a = $('#aud'), b = $('#musicBtn');
  if (on === undefined) soundOn = !soundOn;
  b.classList.toggle('on', soundOn); b.setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on');
  if (!D.music) return;
  if (soundOn) a.play().catch(() => {}); else a.pause();
}

/* ---------- photo viewer ---------- */
let li = 0;
function openLb(i) {
  const ph = photos(); if (!ph.length) return; li = (i + ph.length) % ph.length;
  $('#lbImg').src = ph[li].src; $('#lbImg').alt = ph[li].caption || 'Photo ' + (li + 1); $('#lbCap').textContent = ph[li].caption || '';
  if (!$('#lb').open) $('#lb').showModal();
}
$('#lb').addEventListener('click', e => { const a = e.target.dataset.lb; if (a === 'x' || e.target === $('#lb')) $('#lb').close(); else if (a) openLb(li + +a); });
$('#lb').addEventListener('keydown', e => { if (e.key === 'ArrowRight') openLb(li + 1); if (e.key === 'ArrowLeft') openLb(li - 1); });

/* ---------- every button on the stage ---------- */
stage.addEventListener('click', e => {
  const t = e.target, b = t.closest('button,a'), card = t.closest('.fc');
  if (card && +card.dataset.i !== ST.fi) { ST.fi = +card.dataset.i; layFlow(); return; }
  if (!b) { tapNav(e); return; }
  if (b.id === 'prev') go(cur - 1);
  else if (b.id === 'next') go(cur + 1);
  else if (b.dataset.n) go(+b.dataset.n);
  else if (b.dataset.id) go(order.findIndex(s => s.id === b.dataset.id));
  else if (b.id === 'seal' || b.id === 'openBtn') openEnv();
  else if (b.id === 'musicBtn') music();
  else if (b.id === 'edBtn') { document.body.classList.add('ed-open'); sizeCanvas(); fit(); layRing(); }
  else if (b.id === 'revealBtn') reveal();
  else if (b.dataset.d !== undefined) { ST.fi = Math.max(0, evs().findIndex(x => (parts(x.date) ? x.date : '') === b.dataset.d)); layFlow(); }
  else if (b.dataset.fl) { ST.fi = Math.max(0, Math.min(evs().length - 1, ST.fi + +b.dataset.fl)); layFlow(); }
  else if (b.hasAttribute('data-flip')) card.classList.toggle('flipped');
  else if (b.dataset.tab) {
    if (+b.dataset.tab === ST.tab) return; ST.tab = +b.dataset.tab;
    $$('#s-msg .tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('#scrollbox').classList.remove('open'); setTimeout(() => { fillMsg(); $('#msgTxt').scrollTop = 0; $('#scrollbox').classList.add('open'); }, RM ? 0 : 600);
  }
  else if (b.dataset.ring) ST.angT += +b.dataset.ring * ST.step;
  else if (b.classList.contains('pn') && b.dataset.i && !ST.dragged) openLb(+b.dataset.i);
  else if (b.id === 'archBtn') { burst(22); chime([988, 1319]); }
  else if (b.dataset.dy) {
    const i = +b.dataset.dy; if (ST.lit[i]) return; ST.lit[i] = 1; b.classList.add('lit'); chime([784 + i * 131]); burst(10);
    if (ST.lit.every(Boolean)) { $('#dyMsg').textContent = 'Thank you. Your blessings light up our wedding.'; burst(80); setTimeout(() => chime([659, 784, 988, 1319, 1568]), 250); }
  }
  else if (b.id === 'copyLink') navigator.clipboard.writeText(pageLink()).then(() => b.textContent = 'Link copied', () => b.textContent = 'Copy it from the address bar');
  else if (b.id === 'replay') { Object.assign(ST, { opened: false, revealed: false, fi: 0, tab: 0, lit: [0, 0, 0, 0, 0] }); cur = 0; render(); }
});
stage.addEventListener('input', e => { if (e.target.id === 'wish') $('#wishGo').href = wishHref(); });
// Story-style navigation: a tap on the right half goes to the next page, on the left half to the previous one.
// Taps on the things you play with (cards, photo ring, scratch card, letter, text boxes) are left alone.
function tapNav(e) {
  if (dn && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > 10) return;
  if (ST.dragged || e.target.closest('#scratch,.pn,.fc,.txt,.rv,input,textarea,select,label,#top,#nav')) return;
  if (cur === 0 && !ST.opened) { openEnv(); return; }
  const r = stage.getBoundingClientRect();
  go(cur + (e.clientX - r.left > r.width / 2 ? 1 : -1));
}

/* ---------- pointer: tilt, swipe, scratch, ring drag ---------- */
let mx = 0, my = 0, rx = 0, ry = 0, sw = null, fsw = null, drag = null, dn = null;
stage.addEventListener('pointerdown', e => {
  const t = e.target; dn = { x: e.clientX, y: e.clientY };
  if (t.id === 'scv') { scr = true; scratchAt(e); }
  if (t.closest('#ringwrap')) drag = { x: e.clientX, moved: 0 };
  if (t.closest('#flow')) fsw = e.clientX;
  sw = t.closest('[data-noswipe],button,a,input,textarea,.txt') ? null : { x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', e => {
  const r = stage.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
  if (scr) scratchAt(e);
  if (drag) { const dx = e.clientX - drag.x; drag.x = e.clientX; drag.moved += Math.abs(dx); ST.angT += dx * .45; }
});
addEventListener('pointerup', e => {
  if (scr) { scr = false; checkScratch(); }
  if (drag) { ST.dragged = drag.moved > 8; drag = null; setTimeout(() => ST.dragged = false, 60); }
  if (fsw !== null) { const dx = e.clientX - fsw; fsw = null; if (Math.abs(dx) > 40) { ST.fi = Math.max(0, Math.min(evs().length - 1, ST.fi + (dx < 0 ? 1 : -1))); layFlow(); } }
  if (sw) { const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1)); }
});
addEventListener('pointercancel', () => { scr = false; drag = null; fsw = null; sw = null; });
if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function')
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; mx = Math.max(-.5, Math.min(.5, e.gamma / 60)); my = Math.max(-.5, Math.min(.5, (e.beta - 45) / 70)); });
addEventListener('keydown', e => {
  if ($('#lb').open || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1);
});
addEventListener('resize', () => { sizeCanvas(); fit(); layRing(); drawScratch(); });

/* ---------- one animation loop: tilt, photo ring, petals ---------- */
const SP = Array.from({ length: 24 }, () => ({ x: Math.random(), y: Math.random(), r: 3 + Math.random() * 4, p: Math.random() * 6.28 }));
for (let i = 0; i < 20; i++) P.push({ x: Math.random(), y: Math.random(), r: 4 + Math.random() * 5, s: .0006 + Math.random() * .0011, a: Math.random() * 6.28, w: .5 + Math.random() });
function loop(t) {
  if (!RM && curTilt) {
    rx += ((-my * 9 + Math.cos(t / 2500) * 1.2) - rx) * .06; ry += ((mx * 12 + Math.sin(t / 1900) * 1.8) - ry) * .06;
    curTilt.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  }
  if (ringEl) {
    if (!RM && !drag && order[cur] && order[cur].id === 'ph') ST.angT -= .06;
    ST.ang += (ST.angT - ST.ang) * .12;
    ringEl.style.transform = `translateZ(${-ST.R}px) rotateY(${ST.ang.toFixed(2)}deg)`;
  }
  if (!RM) {
    const W = cv.width, H = cv.height; cx.clearRect(0, 0, W, H);
    cx.fillStyle = '#fff1b8';
    for (const k of SP) {   // twinkling gold dust
      const al = (Math.sin(t / 520 + k.p) + 1) / 2, x0 = k.x * W, y0 = k.y * H, r = k.r * (.5 + al * .7); cx.globalAlpha = al * .75;
      cx.beginPath(); cx.moveTo(x0, y0 - r); cx.quadraticCurveTo(x0, y0, x0 + r, y0); cx.quadraticCurveTo(x0, y0, x0, y0 + r); cx.quadraticCurveTo(x0, y0, x0 - r, y0); cx.quadraticCurveTo(x0, y0, x0, y0 - r); cx.fill();
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.a += .012 * p.w;
      if (p.life === undefined) { p.y += p.s; if (p.y > 1.05) { p.y = -.05; p.x = Math.random(); } }
      else { p.x += p.vx; p.y += p.vy; p.vy += .00042; p.life -= .006; if (p.life <= 0 || p.y > 1.1) { P.splice(i, 1); continue; } }
      cx.save(); cx.translate(p.x * W + Math.sin(p.a) * 22, p.y * H); cx.rotate(p.a);
      cx.globalAlpha = p.life === undefined ? .6 : Math.min(.95, p.life * 2); cx.fillStyle = p.w > 1 ? '#f08c00' : '#ffc533';
      cx.beginPath(); cx.ellipse(0, 0, p.r, p.r * .55, 0, 0, 6.283); cx.fill(); cx.restore();
    }
  }
  requestAnimationFrame(loop);
}

/* ---------- editor ---------- */
const get = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
const set = (o, p, v) => { const ks = p.split('.'), l = ks.pop(); ks.reduce((a, k) => a[k] ??= {}, o)[l] = v; };
const say = m => $('#edStatus').textContent = m;
function save() {
  if (!D.showEditor) return;
  try { localStorage.setItem(KEY, JSON.stringify(D)); say('Draft saved in this browser.'); }
  catch (e) { say('Draft is too large to auto-save here, usually because of photos. Download the invite to keep your work.'); }
}
let tm; const changed = () => { clearTimeout(tm); tm = setTimeout(() => { save(); render(); }, 180); };
function fld(p, label, type = 'text', ph = '') {
  const v = get(D, p) ?? '', id = 'f-' + p.replace(/\./g, '-');
  if (type === 'area') return `<label class="f" for="${id}"><span>${label}</span><textarea id="${id}" data-p="${p}" rows="4">${esc(v)}</textarea></label>`;
  if (type === 'check') return `<label class="f chk" for="${id}"><input type="checkbox" id="${id}" data-p="${p}" ${v ? 'checked' : ''}><span>${label}</span></label>`;
  if (type === 'kind') return `<label class="f" for="${id}"><span>${label}</span><select id="${id}" data-p="${p}">${Object.entries(KINDS).map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></label>`;
  return `<label class="f" for="${id}"><span>${label}</span><input type="${type}" id="${id}" data-p="${p}" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
}
function buildEd() {
  const grp = (t, h, sc = '') => `<details data-go="${sc}"><summary>${t}</summary><div class="g">${h}</div></details>`;
  const msg = i => fld(`messages.${i}.from`, 'Tab name') + fld(`messages.${i}.text`, 'Message', 'area') + fld(`messages.${i}.sign`, 'Signed by');
  $('#edBody').innerHTML = '<p class="hint" style="padding:10px 0">Open a section below. The invitation jumps to that page so you can see your changes.</p>' +
    grp('Cover and guest name', fld('guestName', 'Guest name on the cover (optional)', 'text', 'Sharma family') + fld('guestLabel', 'Greeting word', 'text', 'Dear') +
      '<p class="hint">For a different name per guest, add ?to=Name at the end of the link you send.</p>' + fld('coverLine', 'Line above the names') + fld('blessing', 'Blessing line (leave empty to hide)'), 'cover') +
    grp('Bride and groom', fld('bride.name', "Bride's name") + fld('bride.parents', "Bride's parents line") + fld('groom.name', "Groom's name") + fld('groom.parents', "Groom's parents line") +
      fld('groomFirst', "Show the groom's name first", 'check') + fld('wedsWord', 'Word between the names', 'text', 'weds') + fld('inviteLine', 'Opening line') + fld('tagline', 'Invitation line') + fld('city', 'City') +
      `<label class="f" for="f-couple"><span>Couple photo for the arch (portrait works best)</span><input type="file" id="f-couple" accept="image/*"></label>
       <button class="eb del" type="button" data-act="delCouple">Remove couple photo</button>`, 'couple') +
    grp('Wedding date and countdown', `<div class="two">${fld('weddingDate', 'Wedding date', 'date')}${fld('weddingTime', 'Muhurat / start time', 'time')}</div>` +
      '<p class="hint">The scratch card and the countdown use this date and time (India time).</p>', 'date') +
    grp('Functions, dates and venues', '<p class="hint">Functions are sorted by date and time automatically.</p><div id="edEv" class="g"></div><button class="eb" type="button" data-act="addEv">Add a function</button>', 'fn') +
    grp('Messages to relatives', `<fieldset class="item"><legend>Bride's side</legend>${msg(0)}</fieldset><fieldset class="item"><legend>Groom's side</legend>${msg(1)}</fieldset>`, 'msg') +
    grp('Photos', `<p class="hint">Photos are resized inside this browser and stored in the invite itself.</p>
      <label class="f" for="f-photos"><span>Gallery photos (you can choose several)</span><input type="file" id="f-photos" accept="image/*" multiple></label>
      <div class="two"><label class="f" for="f-url"><span>Or paste an image link</span><input type="url" id="f-url" placeholder="https://"></label><button class="eb alt" type="button" data-act="addUrl">Add link</button></div>
      <div id="edPh" class="g"></div>`, 'ph') +
    grp('Wedding venue and contacts', fld('venue.name', 'Main venue name') + fld('venue.address', 'Main venue address') + fld('venue.mapUrl', 'Google Maps link (optional)', 'url') +
      '<p class="hint">Contacts are shown on the venue page. Blessings from the last page go to the first contact\'s WhatsApp number.</p><div id="edCt" class="g"></div><button class="eb" type="button" data-act="addCt">Add a contact</button>', 'venue') +
    grp('Last page, hashtag and music', fld('closing', 'Closing line') + fld('hashtag', 'Wedding hashtag') + fld('music', 'Background music link (MP3, optional)', 'url', 'https://'), 'bless') +
    grp('Colours', '<div class="sw" id="edSw"></div><p class="hint">Or pick your own colours:</p><div class="cols" id="edCol"></div>') +
    grp('Page headings', fld('titles.date', 'Date page') + fld('titles.functions', 'Functions page') + fld('titles.messages', 'Messages page') + fld('titles.gallery', 'Photos page') + fld('titles.venue', 'Venue page')) +
    grp('Save and export', `<button class="eb" type="button" data-act="download">Download finished invite (.html)</button>
      <p class="hint">The downloaded file opens as the guest view, without this panel. Upload it and share its link.</p>
      <button class="eb alt" type="button" data-act="copy">Copy details as JSON</button>
      <label class="f" for="edJson" id="edJsonWrap" hidden><span>Copy this text</span><textarea id="edJson" readonly></textarea></label>
      <button class="eb del" type="button" data-act="reset">Reset to the sample</button>`);
  drawLists();
}
function drawLists() {
  $('#edEv').innerHTML = D.events.map((e, i) => `<fieldset class="item"><legend>${esc(e.name || 'Function ' + (i + 1))}</legend>
    ${fld(`events.${i}.name`, 'Function name')}${fld(`events.${i}.kind`, 'Type (sets icon and colour)', 'kind')}
    <div class="two">${fld(`events.${i}.date`, 'Date', 'date')}${fld(`events.${i}.time`, 'Time', 'time')}</div>
    ${fld(`events.${i}.venue`, 'Venue name')}${fld(`events.${i}.address`, 'Venue address')}${fld(`events.${i}.mapUrl`, 'Google Maps link (optional)', 'url')}${fld(`events.${i}.note`, 'Short note, such as dress code (optional)')}
    <button class="eb del" type="button" data-act="delEv" data-i="${i}">Remove this function</button></fieldset>`).join('');
  $('#edCt').innerHTML = D.contacts.map((c, i) => `<fieldset class="item"><legend>Contact ${i + 1}</legend>
    ${fld(`contacts.${i}.label`, 'Label', 'text', "Bride's side")}${fld(`contacts.${i}.name`, 'Name')}${fld(`contacts.${i}.phone`, 'WhatsApp number', 'tel')}
    <button class="eb del" type="button" data-act="delCt" data-i="${i}">Remove this contact</button></fieldset>`).join('');
  $('#edPh').innerHTML = D.photos.map((p, i) => `<div class="pitem"><img src="${esc(p.src)}" alt=""><input type="text" id="f-photos-${i}-caption" data-p="photos.${i}.caption" value="${esc(p.caption)}" placeholder="Caption (optional)" aria-label="Caption for photo ${i + 1}"><button class="eb del" type="button" data-act="delPh" data-i="${i}">Remove</button></div>`).join('');
  const t = palette();
  $('#edSw').innerHTML = Object.entries(THEMES).map(([k, x]) => `<button type="button" data-act="theme" data-k="${k}" aria-pressed="${!D.custom && D.theme === k}"><i style="background:linear-gradient(90deg,${x.bg} 60%,${x.gold} 60% 80%,${x.accent} 80%)"></i>${x.label}</button>`).join('');
  $('#edCol').innerHTML = [['bg', 'Background'], ['gold', 'Ornaments'], ['accent', 'Highlight']].map(([k, l]) => `<label class="f" for="c-${k}"><span>${l}</span><input type="color" id="c-${k}" data-c="${k}" value="${t[k]}"></label>`).join('');
}
function shrink(file, max = 1200) {
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .82)); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(); }; img.src = u;
  });
}
function exportHtml() {
  const json = JSON.stringify({ ...D, showEditor: false }).replace(/</g, '\\u003c');
  return TEMPLATE.replace(/(<script id="invite-data" type="application\/json">)[\s\S]*?(<\/script>)/, (m, a, b) => a + '\n' + json + '\n' + b)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title())} | Wedding Invitation</title>`);
}
const ed = $('#ed');
ed.addEventListener('toggle', e => {
  if (!e.target.open || !document.body.classList.contains('ed-open')) return;
  const i = order.findIndex(s => s.id === e.target.dataset.go); if (i >= 0 && i !== cur) go(i);
}, true);
ed.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.c) { D.custom = { ...(D.custom || {}), [el.dataset.c]: el.value }; changed(); return; }
  if (el.dataset.p) { set(D, el.dataset.p, el.type === 'checkbox' ? el.checked : el.value); changed(); }
});
ed.addEventListener('change', async e => {
  const el = e.target; if (el.type !== 'file' || !el.files.length) return;
  say('Adding photos…');
  for (const f of el.files) {
    try { const src = await shrink(f, el.id === 'f-couple' ? 900 : 1200); if (el.id === 'f-couple') D.couplePhoto = src; else D.photos.push({ src, caption: '' }); }
    catch (err) { say(`Could not read ${f.name}. Try a JPG or PNG.`); }
  }
  el.value = ''; drawLists(); save(); render();
});
let resetArmed = false;
ed.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, i = +b.dataset.i;
  if (a === 'close') { document.body.classList.remove('ed-open'); sizeCanvas(); fit(); layRing(); return; }
  if (a === 'addEv') D.events.push({ name: 'New function', kind: 'other', date: D.weddingDate, time: '', venue: '', address: '', mapUrl: '', note: '' });
  else if (a === 'delEv') D.events.splice(i, 1);
  else if (a === 'addCt') D.contacts.push({ label: '', name: '', phone: '' });
  else if (a === 'delCt') D.contacts.splice(i, 1);
  else if (a === 'delPh') D.photos.splice(i, 1);
  else if (a === 'delCouple') D.couplePhoto = '';
  else if (a === 'addUrl') { const u = $('#f-url').value.trim(); if (!/^https?:\/\//.test(u)) { say('Paste a full image link starting with https://'); return; } D.photos.push({ src: u, caption: '' }); $('#f-url').value = ''; }
  else if (a === 'theme') { D.theme = b.dataset.k; D.custom = null; }
  else if (a === 'download') {
    try {
      const [x, y] = pair(), l = document.createElement('a');
      l.href = URL.createObjectURL(new Blob([exportHtml()], { type: 'text/html' }));
      l.download = `${x.name || 'bride'}-weds-${y.name || 'groom'}-invite.html`.replace(/[^\w.-]+/g, '-');
      document.body.append(l); l.click(); l.remove();
      say('Download started. If nothing downloads, open this file in Chrome and try again.');
    } catch (err) { say('Download is blocked here. Open this file in Chrome and try again.'); }
    return;
  }
  else if (a === 'copy') {
    const j = JSON.stringify(D, null, 2), show = () => { $('#edJsonWrap').hidden = false; $('#edJson').value = j; $('#edJson').select(); say('Copy the text from the box below.'); };
    navigator.clipboard ? navigator.clipboard.writeText(j).then(() => say('Details copied as JSON.'), show) : show();
    return;
  }
  else if (a === 'reset') {
    if (!resetArmed) { resetArmed = true; b.textContent = 'Tap again to erase your changes'; return; }
    resetArmed = false; try { localStorage.removeItem(KEY); } catch (err) {}
    D = load(); buildEd(); render(); say('Back to the sample invitation.'); return;
  }
  drawLists(); save(); render();
});

/* ---------- RSVP (DilSeCraft) ---------- */
function rRsvp() {
  const R = D.rsvp;
  inn('rsvp').innerHTML = `<h2>${esc(R.title || 'Will you join us?')}</h2>${ORN}
    ${parts(R.by) ? `<p class="tiny">Kindly reply by ${fmtDate(R.by)}</p>` : ''}
    <form class="paper rv" id="rvForm" data-noswipe novalidate ${R.done ? 'hidden' : ''}>
      <div class="rvc" role="group" aria-label="Will you attend?">
        <button type="button" data-rv="yes" aria-pressed="${R.att === 'yes'}">Yes, joyfully</button>
        <button type="button" data-rv="no" aria-pressed="${R.att === 'no'}">Sorry, can't make it</button>
      </div>
      <label class="rvf" for="rvName"><span>Your name</span><input id="rvName" maxlength="60" autocomplete="name" value="${esc(R.name || '')}"></label>
      <div class="rvn" ${R.att === 'no' ? 'hidden' : ''}><span>How many of you are coming?</span>
        <div class="rvs"><button type="button" data-rvn="-1" aria-label="One less">&minus;</button><b id="rvCount">${R.count}</b><button type="button" data-rvn="1" aria-label="One more">+</button></div></div>
      <label class="rvf" for="rvMsg"><span>A note for the couple (optional)</span><textarea id="rvMsg" rows="2" maxlength="300"></textarea></label>
      <p class="rverr" id="rvErr" role="alert" hidden></p>
      <button class="btn" type="submit" id="rvGo">Send my RSVP</button>
    </form>
    <div class="paper rv rvdone" id="rvDone" data-noswipe ${R.done ? '' : 'hidden'}>
      <h3>Thank you, your reply is sent</h3><p id="rvSum">${esc(R.sum || '')}</p>
      <button class="btn sm ghost" type="button" data-rvedit>Change my reply</button>
    </div>`;
}
stage.addEventListener('click', e => {
  const b = e.target.closest('[data-rv],[data-rvn],[data-rvedit]'), R = D.rsvp; if (!b || !R) return;
  if (b.dataset.rv) {
    R.att = b.dataset.rv; $$('#rvForm [data-rv]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $('#rvForm .rvn').hidden = R.att === 'no'; $('#rvErr').hidden = true; if (R.att === 'yes') chime([784, 988]); fit();
  } else if (b.dataset.rvn) {
    R.count = Math.max(1, Math.min(R.max, R.count + +b.dataset.rvn)); $('#rvCount').textContent = R.count;
  } else { $('#rvDone').hidden = true; $('#rvForm').hidden = false; fit(); }
});
stage.addEventListener('submit', e => {
  if (e.target.id !== 'rvForm') return; e.preventDefault();
  const R = D.rsvp, err = $('#rvErr'), name = $('#rvName').value.trim(), btn = $('#rvGo');
  const fail = m => { err.textContent = m; err.hidden = false; fit(); };
  if (R.att !== 'yes' && R.att !== 'no') return fail('Please choose yes or no first.');
  if (!name) { $('#rvName').focus(); return fail('Please write your name.'); }
  const yes = R.att === 'yes', n = yes ? R.count : 0, note = $('#rvMsg').value.trim();
  btn.disabled = true; err.hidden = true;
  Promise.resolve(typeof window.__W3D_RSVP__ === 'function' ? window.__W3D_RSVP__({ yes, name, guests: n, note }) : null)
    .then(() => {
      R.done = true; R.name = name;
      R.sum = yes ? `${name}, coming${n > 1 ? ' with ' + n + ' people in all' : ''}.` : `${name}, sorry you can't make it. Your wishes reached them.`;
      $('#rvSum').textContent = R.sum; $('#rvForm').hidden = true; $('#rvDone').hidden = false;
      if (yes) { burst(40); chime([659, 784, 988, 1319]); } fit();
    })
    .catch(() => fail('Your reply could not be sent. Please try again.'))
    .finally(() => { btn.disabled = false; });
});
// the builder's preview turns to a page (scene id) and asks which one is on screen
window.W3D = Object.freeze({
  go(id) { const i = order.findIndex(s => s.id === id); if (i >= 0) go(i); },
  page() { return order[cur] ? order[cur].id : ''; }
});

/* ---------- start ---------- */
toran(); $('#bgm').innerHTML = mandala(); sizeCanvas(); render();
if (D.showEditor) buildEd();
setInterval(tick, 1000); requestAnimationFrame(loop);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fit(); layRing(); });
})();
