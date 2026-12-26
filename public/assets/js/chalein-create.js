/* Chalein? — one form, the phone preview follows live. */
(function (w, d) {
  'use strict';

  var C = w.__CHALEIN_MAKE__;
  var root = d.getElementById('chm');
  var form = d.getElementById('chmForm');
  if (!C || !root || !form) return;

  var frame = d.getElementById('chmFrame');
  var DRAFT = 'heartsy-date-draft';
  var EMOJIS = ['💌', '🍕', '🎡', '🏏', '🎤', '🍜', '🏖️', '🎨', '🌮', '🚗', '💃', '🍰'];

  var state = { plan: C.start || 'coffee', to: '', from: '', ask: '', emoji: '', when: [], place: '', line: '', photo: null, email: '', phone: '' };
  var lineTouched = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function el(tag, cls, html) {
    var e = d.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function light(hex) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    return ((n >> 16 & 255) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 160;
  }
  function plan() { return C.plans[state.plan] || C.plans.coffee; }
  function nameTo() { return state.to || 'unhe'; }

  function cardData() {
    var p = plan();
    var out = {};
    Object.keys(p).forEach(function (k) { out[k] = p[k]; });
    out.to = state.to || 'Riya';
    out.from = state.from || 'Aarav';
    if (state.plan === 'custom') {
      if (state.ask) out.ask = state.ask;
      if (state.emoji) out.emoji = state.emoji;
    }
    out.line = state.line || p.line;
    out.place = state.place;
    out.when = state.when.slice();
    out.photo = state.photo ? state.photo.url : null;
    return out;
  }

  var frameReady = false;
  frame.addEventListener('load',function(){frameReady=true;push()});
  function push() {
    var p = plan();
    var accent = p.accent && p.accent !== '#2B2420' ? p.accent : '#E5336D';
    root.style.setProperty('--c-accent', accent);
    root.style.setProperty('--c-on', light(accent) ? '#24121B' : '#FFFFFF');
    root.style.setProperty('--c-tint', accent);
    if (frameReady && frame.contentWindow) {
      frame.contentWindow.postMessage({ type: 'chalein:card', card: cardData() }, w.location.origin);
    }
    saveDraft();
  }
  w.addEventListener('message', function (ev) {
    if (ev.source!==frame.contentWindow || ev.origin !== w.location.origin || !ev.data || ev.data.type !== 'chalein:ready') return;
    frameReady = true;
    push();
  });
  [].forEach.call(root.querySelectorAll('[data-screen]'), function (b) {
    b.addEventListener('click', function () {
      if (!frame.contentWindow) return;
      var screen = b.getAttribute('data-screen');
      frame.contentWindow.postMessage({ type: 'chalein:screen', screen: screen, card: screen === 'intro' ? cardData() : undefined }, w.location.origin);
    });
  });

  function saveDraft() {
    try { w.localStorage.setItem(DRAFT, JSON.stringify({ s: state, lineTouched: lineTouched, t: Date.now() })); } catch (e) {}
  }
  function loadDraft() {
    try {
      var raw = JSON.parse(w.localStorage.getItem(DRAFT) || 'null');
      if (!raw || !raw.s || Date.now() - (raw.t || 0) > 14 * 864e5) return;
      Object.keys(state).forEach(function (k) { if (raw.s[k] !== undefined) state[k] = raw.s[k]; });
      if (!C.plans[state.plan]) state.plan = 'coffee';
      if (!Array.isArray(state.when)) state.when = [];
      lineTouched = !!raw.lineTouched || !!state.line;
    } catch (e) {}
  }

  function field(title, hint) {
    var box = el('div', 'chm-field');
    box.appendChild(el('span', '', esc(title) + (hint ? '<small>' + esc(hint) + '</small>' : '')));
    return box;
  }

  function build() {
    form.innerHTML = '';

    var plans = el('div', 'chm-field');
    plans.appendChild(el('span', '', 'Plan<small>Card ka rang aur mood isi se aayega.</small>'));
    var grid = el('div', 'chm-plans');
    Object.keys(C.plans).forEach(function (key) {
      var p = C.plans[key];
      var b = el('button', 'chm-plan' + (key === state.plan ? ' is-on' : ''), (p.icon ? '<img class="chm-plan-ic" src="' + esc(p.icon) + '" alt="" width="52" height="52" loading="lazy" decoding="async">' : '<span>' + esc(p.emoji) + '</span>') + esc(p.label));
      b.type = 'button';
      b.style.setProperty('--p1', p.bg[0]);
      b.style.setProperty('--p2', p.bg[1]);
      b.style.setProperty('--p-ink', p.ink);
      b.addEventListener('click', function () {
        var prev = state.plan;
        state.plan = key;
        [].forEach.call(grid.children, function (c) { c.classList.toggle('is-on', c === b); });
        if (prev !== key && !lineTouched) {
          state.line = '';
          line.value = plan().line;
        }
        custom.classList.toggle('is-off', key !== 'custom');
        push();
      });
      grid.appendChild(b);
    });
    plans.appendChild(grid);
    form.appendChild(plans);

    var custom = el('div', 'chm-field' + (state.plan === 'custom' ? '' : ' is-off'));
    custom.appendChild(el('span', '', 'Apna sawaal<small>Jaise “Golgappe khane chalein?”</small>'));
    var askIn = el('input', 'chm-in');
    askIn.maxLength = 90;
    askIn.placeholder = 'Golgappe khane chalein?';
    askIn.value = state.ask;
    askIn.addEventListener('input', function () { state.ask = askIn.value.trim(); push(); });
    custom.appendChild(askIn);
    var emos = el('div', 'chm-emojis');
    EMOJIS.forEach(function (x) {
      var b = el('button', state.emoji === x ? 'is-on' : '', x);
      b.type = 'button';
      b.addEventListener('click', function () {
        state.emoji = x;
        [].forEach.call(emos.children, function (c) { c.classList.toggle('is-on', c === b); });
        push();
      });
      emos.appendChild(b);
    });
    custom.appendChild(emos);
    form.appendChild(custom);

    var toBox = field('Unka naam', 'Card pe sabse upar aayega.');
    var toIn = el('input', 'chm-in');
    toIn.id = 'chmTo';
    toIn.maxLength = 40;
    toIn.placeholder = 'Riya';
    toIn.autocomplete = 'off';
    toIn.value = state.to;
    toIn.addEventListener('input', function () { state.to = toIn.value.trim(); push(); });
    toBox.appendChild(toIn);
    form.appendChild(toBox);

    var fromBox = field('Tumhara naam', 'Unhe pata ho kaun pooch raha hai.');
    var fromIn = el('input', 'chm-in');
    fromIn.id = 'chmFrom';
    fromIn.maxLength = 40;
    fromIn.placeholder = 'Aarav';
    fromIn.autocomplete = 'name';
    fromIn.value = state.from;
    fromIn.addEventListener('input', function () { state.from = fromIn.value.trim(); push(); });
    fromBox.appendChild(fromIn);
    form.appendChild(fromBox);

    toIn.setAttribute('aria-label','Unka naam')
    fromIn.setAttribute('aria-label','Tumhara naam')
    askIn.setAttribute('aria-label','Apna sawaal')
    var jump=el('button','chm-ghost-jump','Sawaal dekho ↑')
    jump.type='button'
    jump.onclick=function(){
      root.querySelector('[data-screen="ask"]').click()
      d.getElementById('chmPhoneWrap').scrollIntoView({block:'center'})
    }
    fromBox.appendChild(jump)
    var whenBox = field('Kab?', '2–3 options. Woh ek chun lenge. Khali chhodo toh woh khud batayenge.');
    var chips = el('div', 'chm-chips');
    var limitHint=el('small','chm-hint')
    limitHint.setAttribute('role','status')
    var opts = C.when.slice();
    state.when.forEach(function (x) { if (opts.indexOf(x) < 0) opts.push(x); });
    function paintWhen() {
      chips.innerHTML = '';
      opts.forEach(function (x) {
        var b = el('button', 'chm-chip' + (state.when.indexOf(x) >= 0 ? ' is-on' : ''), esc(x));
        b.type = 'button';
        b.setAttribute('aria-pressed',String(state.when.includes(x)))
        b.addEventListener('click', function () {
          limitHint.textContent=''
          var i = state.when.indexOf(x);
          if (i >= 0) state.when.splice(i, 1);
          else if (state.when.length < 3) state.when.push(x);
          else {limitHint.textContent='3 options selected. Remove one to add another.';return}
          paintWhen();
          push();
        });
        chips.appendChild(b);
      });
    }
    paintWhen();
    var whenRow = el('div', 'chm-row');
    var whenOwn = el('input', 'chm-in');
    whenOwn.maxLength = 40;
    whenOwn.placeholder = 'Apna — jaise Saturday 6 baje';
    var whenAdd = el('button', 'chm-go', '+ Add');
    whenAdd.type = 'button';
    function addWhen() {
      var v = whenOwn.value.trim();
      if (!v) return;
      limitHint.textContent=''
      if(!state.when.includes(v)&&state.when.length>=3){limitHint.textContent='3 options selected. Remove one to add another.';return}
      if (opts.indexOf(v) < 0) opts.push(v);
      if (state.when.indexOf(v) < 0 && state.when.length < 3) state.when.push(v);
      whenOwn.value = '';
      paintWhen();
      push();
    }
    whenAdd.addEventListener('click', addWhen);
    whenOwn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addWhen(); } });
    whenRow.appendChild(whenOwn);
    whenRow.appendChild(whenAdd);
    whenBox.appendChild(chips);
    whenBox.append(whenRow,limitHint);
    form.appendChild(whenBox);

    var placeBox = field('Kahan?', 'Optional — jaise Blue Tokai ya Marine Drive.');
    var placeIn = el('input', 'chm-in');
    placeIn.maxLength = 70;
    placeIn.placeholder = 'Marine Drive';
    placeIn.value = state.place;
    placeIn.addEventListener('input', function () { state.place = placeIn.value.trim(); push(); });
    placeBox.appendChild(placeIn);
    form.appendChild(placeBox);

    var lineBox = field('Dil ki baat', 'Humne likh di hai — chaaho toh badlo.');
    var line = el('textarea', 'chm-in');
    line.rows = 3;
    line.maxLength = 280;
    line.value = state.line || plan().line;
    line.addEventListener('input', function () { state.line = line.value.trim(); lineTouched = true; push(); });
    var sugs = el('div', 'chm-sugs');
    function paintSugs() {
      sugs.innerHTML = '';
      [plan().line, 'Bas ek shaam, tumhare saath.', 'Kab se poochna tha, aaj himmat ki 🙈', 'Mana mat karna, warna main udaas ho jaunga 🥺'].forEach(function (s) {
        var b = el('button', '', esc(s));
        b.type = 'button';
        b.addEventListener('click', function () { line.value = s; state.line = s; lineTouched = true; push(); });
        sugs.appendChild(b);
      });
    }
    paintSugs();
    var oldPlanClick = grid.querySelector('.is-on');
    if (oldPlanClick) {
      /* suggestions refresh when the plan changes — hook after the click above */
    }
    grid.addEventListener('click', paintSugs);
    lineBox.appendChild(line);
    lineBox.appendChild(sugs);
    form.appendChild(lineBox);

    line.setAttribute('aria-label','Dil ki baat')
    placeIn.setAttribute('aria-label','Kahan?')
    var photoBox = field('Photo', 'Optional. Sirf woh dekhenge.');
    var photoRow = el('div', 'chm-photo');
    var photoImg = el('img');
    photoImg.alt = '';
    photoImg.hidden = !state.photo;
    if (state.photo) photoImg.src = state.photo.url;
    var up = el('label', 'chm-go chm-upload', '<span>' + (state.photo ? 'Badlo' : 'Photo chuno') + '</span>');
    up.style.display = 'inline-grid';
    up.style.placeItems = 'center';
    var file = el('input');
    file.type = 'file';
    file.accept = 'image/jpeg,image/png,image/webp';
    up.appendChild(file);
    var photoMsg = el('span', 'chm-hint');
    var clear = el('button', 'chm-skip', 'Hatao');
    clear.type = 'button';
    clear.hidden = !state.photo;
    file.addEventListener('change', function () {
      if (!file.files || !file.files[0]) return;
      photoMsg.textContent = 'Upload ho rahi hai…';
      file.disabled=clear.disabled=submit.disabled=true;readPhoto(file.files[0]).then(function (j) {file.disabled=clear.disabled=submit.disabled=false;
        if (j && j.ok) {
          state.photo = { path: j.path, url: j.url };
          photoImg.src = j.url;
          photoImg.hidden = false;
          clear.hidden = false;
          up.querySelector('span').textContent = 'Badlo';
          photoMsg.textContent = '';
          push();
        } else {
          photoMsg.textContent = (j && j.error) || 'The upload didn’t work.';
        }
      });
    });
    clear.addEventListener('click', function () {
      state.photo = null;
      photoImg.hidden = true;
      clear.hidden = true;
      up.querySelector('span').textContent = 'Photo chuno';
      file.value = '';
      push();
    });
    photoRow.appendChild(photoImg);
    photoRow.appendChild(up);
    photoRow.appendChild(clear);
    photoBox.appendChild(photoRow);
    photoBox.appendChild(photoMsg);
    form.appendChild(photoBox);


    var box=el('div','chm-field chm-pay')
    var submit=el('button','chm-go','Free invite banao →')
    submit.type='submit'
    var err=el('p','chm-hint');err.setAttribute('role','status')
    box.append(submit,err,el('p','chm-fine','No payment. Replies appear in <a href="/Heartsyandpetals/studio/">My gifts</a> on this browser.'))
    form.appendChild(box)
    form.onsubmit=async function(e){
      e.preventDefault()
      if(submit.disabled)return
      if(whenOwn.value.trim()){addWhen();if(whenOwn.value.trim()){whenOwn.focus();return}}
      if(!state.to||!state.from){
        err.textContent='Pehle dono naam likho.'
        ;(state.to?fromIn:toIn).focus();return
      }
      if(state.plan==='custom'&&!state.ask){err.textContent='Apna sawaal likho.';askIn.focus();return}
      submit.disabled=true
      err.textContent='Card ban raha hai…'
      try{
        await window.saveDate(cardData())
        err.textContent='Saved in My gifts. Share the link to invite them.'
      }catch(e){err.textContent='Invite save nahi hua. '+e.message}
      finally{submit.disabled=false}
    }
  }
  async function readPhoto(file){
    try{
      var img=await createImageBitmap(file), canvas=d.createElement('canvas')
      var scale=Math.min(1,1200/Math.max(img.width,img.height))
      canvas.width=img.width*scale;canvas.height=img.height*scale
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close()
      return {ok:true,url:canvas.toDataURL('image/webp',.84)}
    }catch{return {error:'Try a JPG or PNG photo.'}}
  }
  loadDraft()
  var saved=w.localEdit
  if(saved){
    state={plan:saved.plan,to:saved.to,from:saved.from,ask:saved.plan==='custom'?saved.ask:'',emoji:saved.plan==='custom'?saved.emoji:'',when:saved.when||[],place:saved.place,line:saved.line,photo:saved.photo?{url:saved.photo}:null}
    lineTouched=saved.line!==plan().line
  }
  var qp=new URLSearchParams(w.location.search).get('plan')
  if(qp&&Object.hasOwn(C.plans,qp)&&qp!==state.plan){state.plan=qp;if(!lineTouched)state.line=''}
  build();push()
})(window,document);
