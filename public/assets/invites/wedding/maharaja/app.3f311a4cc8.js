{
/* ================= utilities ================= */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const f=n=>Math.round(n*10)/10, f4=n=>+n.toFixed(4);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const G='#d4aa55', GG='url(#gg) #d4aa55', INK='#9a6a22';
const svg=(vb,inner,cls='',par='')=>`<svg viewBox="${vb}"${cls?` class="${cls}"`:''}${par?` preserveAspectRatio="${par}"`:''} aria-hidden="true" focusable="false">${inner}</svg>`;
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ================= default (sample) details ================= */
const DEF={
  groom:'Aarav', groomFull:'Kunwar Aarav Singh Rathore',
  groomParents:'Son of Shri Vikram Singh Rathore & Smt. Padmini Rathore',
  bride:'Ananya', brideFull:'Ananya Kumari Sisodia',
  brideParents:'Daughter of Shri Mahendra Singh Sisodia & Smt. Gayatri Sisodia',
  blessing:'॥ श्री गणेशाय नमः ॥',
  inviteMsg:'With the blessings of our beloved families, we joyfully invite you to celebrate the wedding of',
  tagline:'Two hearts, one beautiful journey, and a lifetime of love.',
  date:'2027-02-12', time:'19:30', tz:'+05:30',
  venue:'Sheesh Mahal Palace Gardens', address:'Lake Pichola Road, Udaipur, Rajasthan 313001', city:'Udaipur',
  familyMsg:'As two families become one, our hearts overflow with gratitude. You have walked beside us through every season of life, and this celebration would not be complete without your love and blessings.\n\nPlease join us as our children begin their journey together — come, share our joy, our music and our feasts, and bless the new couple as they step into forever.',
  familySign:'With warm regards,\nThe Rathore & Sisodia Families',
  rsvpBy:'2027-01-15', c1n:'Kunwar Rohan Rathore', c1p:'+91 98765 43210', c2n:'Kavya Sisodia', c2p:'+91 91234 56789',
  wa:'+91 98765 43210', email:'rsvp@example.com', hashtag:'#AaravWedsAnanya',
  events:[
    {id:'haldi',on:true,name:'Haldi',hi:'हल्दी',date:'2027-02-10',time:'10:00',venue:'The Sun Courtyard',dress:'Shades of yellow',desc:'A sunlit morning of turmeric, laughter and blessings as both families anoint the couple for the days ahead.'},
    {id:'mehendi',on:true,name:'Mehendi',hi:'मेहंदी',date:'2027-02-10',time:'17:00',venue:'Zenana Garden Pavilion',dress:'Greens & florals',desc:'Henna, folk songs and masala chai under the garden lanterns. The darker the mehendi, the deeper the love.'},
    {id:'sangeet',on:true,name:'Sangeet',hi:'संगीत',date:'2027-02-11',time:'19:30',venue:'The Durbar Hall',dress:'Indo-western glamour',desc:'An evening of music, dance and family performances. Bring your best moves for the dance floor.'},
    {id:'wedding',on:true,name:'Wedding Ceremony',hi:'शुभ विवाह',date:'2027-02-12',time:'19:30',venue:'The Lakeside Mandap',dress:'Royal traditional',desc:'The baraat arrives at sunset, followed by the jaimala and the sacred pheras beneath the stars.'},
    {id:'reception',on:true,name:'Reception',hi:'स्वागत समारोह',date:'2027-02-13',time:'20:00',venue:'The Crystal Ballroom',dress:'Black-tie & sarees',desc:'Dinner, toasts and dancing as we celebrate the newlyweds for the very first time.'}
  ]
};
const clone=o=>JSON.parse(JSON.stringify(o));
const KEY='rmw-config-v1', PKEY='rmw-photos-v1';
function merge(a,b){const o={...a,...b};o.events=a.events.map(e=>({...e,...((Array.isArray(b.events)&&b.events.find(x=>x&&x.id===e.id))||{})}));return o}
function b64e(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64d(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return decodeURIComponent(escape(atob(s)))}
function loadCfg(){let c=clone(DEF);
  try{const s=localStorage.getItem(KEY);if(s)c=merge(c,JSON.parse(s))}catch(e){}
  try{if(location.hash.startsWith('#i='))c=merge(clone(DEF),JSON.parse(b64d(location.hash.slice(3))))}catch(e){}
  return c}
const RMB=typeof window.__RM_BUILD__==='function'?window.__RM_BUILD__(clone(DEF)):null;
let cfg=RMB?RMB.cfg:loadCfg();
const save=()=>{if(RMB)return;try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}};
let photos={groom:'',bride:'',gallery:[]};
if(RMB)photos=RMB.photos;else try{const p=JSON.parse(localStorage.getItem(PKEY)||'null');if(p)photos={...photos,...p}}catch(e){}
const savePhotos=()=>{if(RMB)return true;try{localStorage.setItem(PKEY,JSON.stringify(photos));return true}catch(e){return false}};

/* ================= dates ================= */
const parseD=d=>{const [y,m,dd]=String(d||'').split('-').map(Number);return new Date(Date.UTC(y||2027,(m||1)-1,dd||1))};
const fmtD=(d,o)=>parseD(d).toLocaleDateString('en-GB',{timeZone:'UTC',...o});
const fmtT=t=>{let [h,m]=String(t||'00:00').split(':').map(Number);h=h||0;m=m||0;const ap=h>=12?'PM':'AM';h=h%12||12;return `${h}:${String(m).padStart(2,'0')} ${ap}`};
const at=(d,t)=>{const v=Date.parse(`${d}T${t||'00:00'}:00${cfg.tz||'+05:30'}`);return isNaN(v)?Date.now():v};
const gstamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
const maps=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
const initials=()=>`${(cfg.groom||'A').trim()[0]||'A'}&${(cfg.bride||'A').trim()[0]||'A'}`;
const C={
  dateLong:()=>fmtD(cfg.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}),
  timeLong:()=>fmtT(cfg.time),
  month:()=>fmtD(cfg.date,{month:'long'}),
  weekday:()=>fmtD(cfg.date,{weekday:'long'}),
  day:()=>String(parseD(cfg.date).getUTCDate()),
  year:()=>String(parseD(cfg.date).getUTCFullYear()),
  rsvpBy:()=>fmtD(cfg.rsvpBy,{day:'numeric',month:'long',year:'numeric'})
};

/* ================= ornaments ================= */
const P=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
function petals(n,r1,r2,w,off=0){let s='';const rc=(r1+r2)/2*1.04;
  for(let i=0;i<n;i++){const a=off+i*2*Math.PI/n;const [x1,y1]=P(r1,a),[x2,y2]=P(r2,a),[ax,ay]=P(rc,a-w),[bx,by]=P(rc,a+w);
    s+=`<path d="M${f(x1)} ${f(y1)}Q${f(ax)} ${f(ay)} ${f(x2)} ${f(y2)}Q${f(bx)} ${f(by)} ${f(x1)} ${f(y1)}Z"/>`}return s}
function dots(n,r,s,off=0){let o='';for(let i=0;i<n;i++){const [x,y]=P(r,off+i*2*Math.PI/n);o+=`<circle cx="${f(x)}" cy="${f(y)}" r="${s}"/>`}return o}
function mandalaInner(c=G,fill=GG,core='#5a0d18'){return `<g fill="none" stroke="${c}" stroke-width=".9"><circle r="50" stroke-width=".6"/><circle r="47"/>${petals(16,28,46,.16)}<circle r="28"/><circle r="25" stroke-dasharray="1.2 1.8"/>${petals(12,10,25,.26)}<circle r="10"/></g><g fill="${fill}" opacity=".55">${petals(16,30,42,.07,Math.PI/16)}</g><g fill="${c}">${dots(24,49,1)}${dots(12,18,1.2,Math.PI/12)}</g><circle r="6" fill="${fill}"/><circle r="2.6" fill="${core}"/>`}
const mandala=()=>svg('-52 -52 104 104',mandalaInner());
const mandalaInk=()=>svg('-52 -52 104 104',mandalaInner(INK,'#b58a3c','#8a1c25'));
function dividerSVG(c=G,fill=GG,core='#5a0d18'){return svg('0 0 320 32',`<g stroke="${c}" fill="none" stroke-width="1"><path d="M8 16H118M202 16H312"/><path d="M44 11.5H116M204 11.5H276M44 20.5H116M204 20.5H276" stroke-width=".5"/><path d="M118 16C130 4 142 4 148 16C142 28 130 28 118 16ZM202 16C190 4 178 4 172 16C178 28 190 28 202 16Z"/></g><g fill="${fill}"><path d="M160 2L170 16L160 30L150 16Z"/><circle cx="8" cy="16" r="2.6"/><circle cx="312" cy="16" r="2.6"/><circle cx="133" cy="16" r="2.2"/><circle cx="187" cy="16" r="2.2"/></g><circle cx="160" cy="16" r="3" fill="${core}"/>`,'divider')}
function cornerSVG(c){return svg('0 0 80 80',`<g fill="none" stroke="${c}" stroke-width="1.3" stroke-linecap="round"><path d="M4 4H64M4 4V64"/><path d="M10 10H48M10 10V48" stroke-width=".7"/><path d="M10 10C34 14 42 30 32 40C24 48 14 40 20 32C24 27 30 30 29 34"/><path d="M46 10C52 20 60 22 66 18M10 46C20 52 22 60 18 66"/></g><g fill="${c}"><circle cx="4" cy="4" r="3"/><path d="M64 4C70 0 76 4 72 8C70 6 66 6 64 4Z"/><path d="M4 64C0 70 4 76 8 72C6 70 6 66 4 64Z"/><circle cx="29" cy="34" r="1.8"/></g>`)}
function elephantSVG(){const D='#3a0812',E='#0f5a45';
  const leg=(x,y,h,dim)=>`<path d="M${x} ${y}h20v${h-6}q0 6-6 6h-8q-6 0-6-6z" fill="${dim?'#25040a':D}"/><path d="M${x+1} ${y+h-15}h18" stroke-width="2.6"/><path d="M${x+3} ${y+h}q3-4 6 0M${x+11} ${y+h}q3-4 6 0" stroke-width="1"/>`;
  let tas='';for(let x=64;x<=138;x+=8){const y=f(104+8*Math.sin(Math.PI*(x-58)/86));tas+=`<path d="M${x} ${y}v5" stroke-width=".9"/><circle cx="${x}" cy="${f(y+7)}" r="1.8" fill="${G}" stroke="none"/>`}
  const tr='M186 78C200 92 210 76 208 58C207 46 214 38 220 42';
  return svg('0 -26 226 192',`<g stroke="${G}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
  <path d="M38 84C26 96 30 112 24 124M24 124l-3 7M24 124l3 7" fill="none"/>
  ${leg(74,100,58,1)}${leg(104,100,58,1)}
  <ellipse cx="96" cy="82" rx="62" ry="42" fill="${D}"/>
  ${leg(44,104,56)}${leg(128,104,56)}
  <path d="${tr}" fill="none" stroke-width="15"/><path d="${tr}" fill="none" stroke="${D}" stroke-width="12"/>
  <path d="M196 88c4 1 8 0 10-3M204 70c3 1 6 0 8-2" fill="none" stroke-width=".8"/>
  <circle cx="170" cy="66" r="27" fill="${D}"/>
  <path d="M152 44C134 50 128 72 136 90C142 100 156 100 160 90C164 74 162 56 152 44Z" fill="${D}"/>
  <path d="M150 54C140 60 138 76 144 86M154 60C148 66 147 78 150 84" fill="none" stroke-width=".8"/>
  <path d="M178 86C186 98 198 100 206 92" fill="none" stroke="#f3e3bf" stroke-width="4"/>
  <path d="M154 44C162 33 182 35 190 48L184 52C176 44 164 44 158 50Z" fill="${GG}" stroke-width=".6"/>
  <path d="M184 54l4 7-4 6-4-6z" fill="${E}" stroke-width="1"/>
  <circle cx="176" cy="60" r="2.2" fill="${G}" stroke="none"/>
  <path d="M60 50C82 40 118 40 140 50L144 104C120 114 82 114 58 104Z" fill="${E}" stroke-width="2"/>
  <path d="M66 56C86 48 116 48 134 56L137 99C118 107 84 107 64 99Z" fill="none" stroke-width=".8" stroke-dasharray="2 2.4"/>
  ${tas}
  <g transform="translate(100 78) scale(.25)" stroke="none">${mandalaInner()}</g>
  <path d="M70 18Q100-22 130 18Z" fill="${GG}" stroke-width="1"/>
  <path d="M100-4V-16" fill="none"/><circle cx="100" cy="-18" r="2.6" fill="${G}"/>
  <rect x="74" y="18" width="4" height="10" fill="${G}" stroke="none"/><rect x="98" y="18" width="4" height="10" fill="${G}" stroke="none"/><rect x="122" y="18" width="4" height="10" fill="${G}" stroke="none"/>
  <rect x="68" y="28" width="64" height="16" rx="2" fill="#5a0d18" stroke-width="1.2"/>
  <path d="M72 36l6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5" fill="none" stroke-width=".9"/>
  </g>`)}
function featherSVG(){let b='';
  for(let i=0;i<40;i++){const y=f(78+i*4.4),l=f(24-i*.42),c=i%4===0?'#c9a24a':(i%2?'#1f7a5e':'#2f9a72');b+=`<path d="M40 ${y}q${f(-l*.5)} -6 ${-l} -15M40 ${y}q${f(l*.5)} -6 ${l} -15" stroke="${c}"/>`}
  let r='';for(let i=0;i<30;i++){const a=Math.PI*(i/29)*1.6-Math.PI*1.3;const [x,y]=P(36,a);r+=`<path d="M40 46L${f(40+x)} ${f(46+y*1.2)}" stroke="${i%3?'#1f7a5e':'#c9a24a'}"/>`}
  return svg('0 0 80 264',`<g fill="none" stroke-width=".9" opacity=".9">${b}${r}</g><path d="M40 262C41 200 39 120 40 40" stroke="${G}" stroke-width="1.6" fill="none"/><ellipse cx="40" cy="46" rx="24" ry="33" fill="#145a46"/><ellipse cx="40" cy="49" rx="16.5" ry="22.5" fill="#c9a24a"/><ellipse cx="40" cy="51" rx="11.5" ry="15.5" fill="#0f6f7a"/><path d="M40 40C30 46 32 62 40 64C48 62 50 46 40 40Z" fill="#17266b"/>`)}
function chandelierSVG(){let s='';const cups=[[30,118],[62,128],[138,128],[170,118]];
  for(let y=2;y<62;y+=8)s+=`<ellipse cx="100" cy="${y}" rx="2.6" ry="3.6" fill="none" stroke="${G}" stroke-width="1.1"/>`;
  s+=`<path d="M30 124Q46 152 62 134Q81 156 100 140Q119 156 138 134Q154 152 170 124" fill="none" stroke="${G}" stroke-width=".8" stroke-dasharray="1.5 2.5"/>`;
  cups.forEach(([x,y])=>{s+=`<path d="M100 104C${(100+x)/2} ${y+30} ${x} ${y+16} ${x} ${y}" fill="none" stroke="${G}" stroke-width="2.2"/>
   <circle class="flame-glow" cx="${x}" cy="${y-22}" r="12" fill="#ffcf7a" opacity=".5"/>
   <path d="M${x-9} ${y}h18l-4 6h-10z" fill="${GG}"/><rect x="${x-3}" y="${y-16}" width="6" height="16" fill="#f3e3bf"/>
   <path class="flame" d="M${x} ${y-30}C${x-5} ${y-23} ${x-4} ${y-16} ${x} ${y-16}C${x+4} ${y-16} ${x+5} ${y-23} ${x} ${y-30}Z" fill="#ffd27a"/>
   <path d="M${x} ${y+6}V${y+22}" stroke="${G}" stroke-width=".8"/><path d="M${x} ${y+20}l3 5-3 5-3-5z" fill="#f3e3bf"/>`});
  s+=`<path d="M84 70C84 58 116 58 116 70L110 104C106 113 94 113 90 104Z" fill="${GG}"/><ellipse cx="100" cy="104" rx="24" ry="6" fill="${GG}"/>
   <circle cx="100" cy="82" r="5" fill="#7a1226" stroke="${G}"/>
   <path d="M92 108V142M100 110V152M108 108V142" stroke="${G}" stroke-width=".8"/>
   <path d="M92 140l3 5-3 5-3-5zM108 140l3 5-3 5-3-5zM100 150l4 7-4 7-4-7z" fill="#f3e3bf"/>`;
  return svg('0 0 200 170',s)}
function toranSVG(){let s=`<path d="M0 5H1600" stroke="${G}" stroke-width="3"/>`;const cols=['#e3961e','#f2b632','#c96e12'];
  for(let k=0;k<8;k++){const x0=k*200,x1=x0+200,cx=x0+100;
    for(let i=0;i<=20;i++){const t=i/20,x=(1-t)**2*x0+2*(1-t)*t*cx+t*t*x1,y=(1-t)**2*6+2*(1-t)*t*112+t*t*6;
      s+=`<circle cx="${f(x)}" cy="${f(y)}" r="7" fill="${cols[i%3]}"/><circle cx="${f(x)}" cy="${f(y)}" r="2.5" fill="#8a3a08" opacity=".55"/>`;
      if(i%5===2)s+=`<path d="M${f(x)} ${f(y+5)}q-7 10 0 18q7-8 0-18z" fill="#1f6b4f"/>`}
    for(let j=0;j<6;j++)s+=`<circle cx="${x0}" cy="${12+j*13}" r="6" fill="${cols[j%3]}"/>`;
    s+=`<path d="M${x0-6} ${92}h12l-2 10h-8z" fill="${GG}"/><circle cx="${x0}" cy="106" r="3" fill="${G}"/>`}
  return svg('0 0 1600 120',s,'','xMidYMin slice')}
function diyaSVG(){return svg('0 0 60 56',`<circle class="flame-glow" cx="30" cy="18" r="16" fill="#ffcf7a" opacity=".45"/><path class="flame" d="M30 6C24 14 25 24 30 25C35 24 36 14 30 6Z" fill="#ffd27a"/><path d="M30 13C28 17 28 22 30 23C32 22 32 17 30 13Z" fill="#fff6d8"/><path d="M4 30Q30 58 56 30Q30 38 4 30Z" fill="${GG}"/><path d="M8 32Q30 38 52 32" stroke="#7a1226" stroke-width="1.4" fill="none"/><ellipse cx="30" cy="47" rx="10" ry="3" fill="#a7782d"/>`)}
function crownSVG(){return svg('0 0 200 70',`<path d="M0 64Q50 56 74 60Q86 40 100 36Q114 40 126 60Q150 56 200 64" fill="none" stroke="${G}" stroke-width="1.6"/><path d="M84 60C72 50 78 34 100 34C122 34 128 50 116 60Z" fill="${GG}"/><rect x="92" y="26" width="16" height="9" fill="${G}"/><path d="M100 26C86 22 84 12 92 8C96 16 100 18 100 26ZM100 26C114 22 116 12 108 8C104 16 100 18 100 26Z" fill="#1f7a5e"/><circle cx="100" cy="16" r="8" fill="#a7782d"/><circle cx="100" cy="47" r="4" fill="#7a1226"/><path d="M30 60C36 50 46 52 46 58M170 60C164 50 154 52 154 58" fill="none" stroke="${G}" stroke-width="1.2"/>`)}
function sealSVG(m){let pts=[];for(let i=0;i<36;i++){const a=i/36*Math.PI*2,r=44+2.6*Math.sin(i*2.3)+1.6*Math.sin(i*5.1);pts.push(P(r,a))}
  let d=`M${f((pts[0][0]+pts[35][0])/2)} ${f((pts[0][1]+pts[35][1])/2)}`;
  for(let i=0;i<36;i++){const p=pts[i],q=pts[(i+1)%36];d+=`Q${f(p[0])} ${f(p[1])} ${f((p[0]+q[0])/2)} ${f((p[1]+q[1])/2)}`}
  return svg('-50 -50 100 100',`<path d="${d}Z" fill="url(#wax) #8a0f22"/><circle r="33" fill="none" stroke="#4a050e" stroke-width="2.4" opacity=".7"/><circle r="31" fill="none" stroke="#e8b48a" stroke-width=".6" opacity=".55"/><g fill="#e9c08a" opacity=".6">${dots(16,37,1.2)}</g><text x="0" y="9" text-anchor="middle" font-family="Great Vibes, cursive" font-size="${m.length>3?22:28}" fill="#f6dca0">${esc(m)}</text><path d="M-22 -30Q-6 -40 12 -36" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none" stroke-linecap="round"/>`)}
function palaceSVG(B='#1c0307',W='#ffcf7a'){let s=`<g fill="${B}" stroke="${G}" stroke-width=".8">
  <rect x="40" y="140" width="320" height="40"/><rect x="110" y="100" width="180" height="80"/><rect x="160" y="86" width="80" height="16"/>
  <path d="M156 88C156 40 244 40 244 88Z"/><path d="M200 54V38" fill="none"/><circle cx="200" cy="35" r="3" fill="${G}"/>`;
  [126,274].forEach(x=>{s+=`<rect x="${x-14}" y="88" width="28" height="12"/><path d="M${x-16} 88C${x-16} 66 ${x+16} 66 ${x+16} 88Z"/><path d="M${x} 72V62" fill="none"/>`});
  [56,344].forEach(x=>{s+=`<rect x="${x-7}" y="72" width="14" height="68"/><rect x="${x-10}" y="96" width="20" height="4"/><path d="M${x-10} 72C${x-10} 56 ${x+10} 56 ${x+10} 72Z"/><path d="M${x} 59V48" fill="none"/>`});
  s+='</g>';
  let w='';for(let x=120;x<=270;x+=25){if(x>180&&x<220)continue;w+=`<path d="M${x} 166v-14q7-10 14 0v14z"/><path d="M${x+2} 132v-10q5-7 10 0v10z"/>`}
  for(let x=48;x<=346;x+=22){if(x>100&&x<300)continue;w+=`<path d="M${x} 174v-12q5-7 10 0v12z"/>`}
  return s+`<g fill="${W}" opacity=".85">${w}</g><path d="M186 180V152Q200 132 214 152V180Z" fill="${W}"/>`}
function venueArt(){let st='';for(let i=0;i<34;i++)st+=`<circle cx="${f(rnd(0,400))}" cy="${f(rnd(0,110))}" r="${f(rnd(.4,1.3))}"/>`;
  let fl='';for(let i=0;i<9;i++){const x=f(rnd(30,370)),y=f(rnd(196,250));fl+=`<circle cx="${x}" cy="${y}" r="5" fill="#ffcf7a" opacity=".25"/><circle cx="${x}" cy="${y}" r="1.6" fill="#ffe4a0"/>`}
  return svg('0 0 400 260',`<rect width="400" height="180" fill="url(#sky) #5a0d18"/><g fill="#f3e3bf" opacity=".7">${st}</g><circle cx="318" cy="62" r="34" fill="#ffcf7a" opacity=".12"/><circle cx="318" cy="62" r="20" fill="#f3e3bf" opacity=".9"/>
  ${palaceSVG()}<rect y="180" width="400" height="80" fill="url(#lake) #0b2a22"/>
  <g transform="translate(0 360) scale(1 -1)" opacity=".22">${palaceSVG()}</g>
  <g stroke="#ffcf7a" stroke-width="1" opacity=".35"><path d="M150 196h100M120 210h60M220 210h70M170 226h80M90 240h50M260 240h60"/></g>${fl}`,'','xMidYMid slice')}
const IC={
  haldi:()=>{let m='';for(let i=0;i<8;i++){const a=i*Math.PI/4,x=f(72+7*Math.cos(a)),y=f(30+7*Math.sin(a));m+=`<ellipse cx="${x}" cy="${y}" rx="4.2" ry="2.4" transform="rotate(${i*45} ${x} ${y})" fill="#e3961e"/>`}
    return svg('0 0 100 100',`<g stroke="${G}" stroke-width="1.8" stroke-linejoin="round"><path d="M28 50Q50 18 72 50" fill="currentColor"/><path d="M14 50H86Q82 84 50 86Q18 84 14 50Z" fill="#5a0d18"/><path d="M22 62H78M27 72H73" stroke-width=".8" fill="none"/><ellipse cx="50" cy="50" rx="36" ry="5" fill="#7a1226"/><path d="M58 42Q50 30 56 22Q66 30 58 42Z" fill="#1f7a5e"/></g>${m}<circle cx="72" cy="30" r="3.6" fill="#a3561a"/>`)},
  mehendi:()=>svg('0 0 100 100',`<g stroke="${G}" stroke-width="1.8" fill="none" stroke-linejoin="round"><path d="M58 12C84 14 92 46 76 68C62 88 32 94 22 80C12 66 28 56 40 60C54 64 62 50 52 40C40 28 40 12 58 12Z" fill="currentColor" fill-opacity=".28"/><path d="M58 22C76 24 82 46 70 62C60 76 40 82 33 74C27 67 36 63 44 65C58 68 70 52 60 38C52 28 50 22 58 22Z" stroke-width="1"/><path d="M48 70C56 62 66 56 68 44" stroke-width=".8" stroke-dasharray="1.5 2.5"/></g><circle cx="61" cy="40" r="5" fill="currentColor"/><g fill="${G}"><circle cx="86" cy="30" r="1.8"/><circle cx="90" cy="44" r="1.8"/><circle cx="88" cy="58" r="1.8"/><circle cx="14" cy="88" r="1.8"/><circle cx="28" cy="94" r="1.8"/></g>`),
  sangeet:()=>svg('0 0 100 100',`<g stroke="${G}" stroke-width="1.8" stroke-linejoin="round"><path d="M18 46Q50 34 82 46V72Q50 84 18 72Z" fill="#5a0d18"/><polyline points="22,50 30,72 38,48 46,74 54,48 62,74 70,48 78,72" fill="none" stroke-width=".9"/><ellipse cx="18" cy="59" rx="6" ry="13" fill="currentColor"/><ellipse cx="82" cy="59" rx="6" ry="13" fill="currentColor"/><path d="M62 30V12L78 8V26" fill="none" stroke-width="2.2"/></g><ellipse cx="58" cy="31" rx="5" ry="3.6" fill="${G}"/><ellipse cx="74" cy="27" rx="5" ry="3.6" fill="${G}"/><path d="M30 26V12" stroke="${G}" stroke-width="2"/><ellipse cx="26" cy="27" rx="5" ry="3.6" fill="${G}"/>`),
  wedding:()=>svg('0 0 100 100',`<g stroke="${G}" stroke-width="1.8" stroke-linejoin="round"><path d="M14 36Q50 2 86 36Z" fill="currentColor" fill-opacity=".4"/><path d="M50 19V11" fill="none"/><rect x="12" y="36" width="76" height="5" fill="#7a1226"/><path d="M18 41V84M82 41V84" stroke-width="3"/><path d="M18 44Q34 58 50 46Q66 58 82 44" fill="none" stroke="#e3961e" stroke-width="2.6" stroke-dasharray="2 3"/><path d="M36 84H64L60 74H40Z" fill="#5a0d18"/><path d="M10 86H90" stroke-width="2.4"/></g><circle cx="50" cy="9" r="2.6" fill="${G}"/><path class="flame" d="M50 52C42 62 44 72 50 74C56 72 58 62 50 52Z" fill="#ffcf7a"/><path d="M50 62C47 66 48 71 50 72C52 71 53 66 50 62Z" fill="#fff6d8"/>`),
  reception:()=>{let c='';[[18,46],[82,46],[32,58],[68,58]].forEach(([x,y],i)=>{if(i<2)c+=`<path d="M${x-5} ${y}h10l-2 4h-6z" fill="${G}"/><rect x="${x-1.6}" y="${y-8}" width="3.2" height="8" fill="#f3e3bf"/><path class="flame" d="M${x} ${y-16}C${x-3} ${y-12} ${x-2} ${y-8} ${x} ${y-8}C${x+2} ${y-8} ${x+3} ${y-12} ${x} ${y-16}Z" fill="#ffd27a"/>`;else c+=`<path d="M${x} ${y}V${y+12}" stroke="${G}"/><path d="M${x} ${y+12}l2.4 4-2.4 4-2.4-4z" fill="#f3e3bf"/>`});
    return svg('0 0 100 100',`<g stroke="${G}" stroke-width="1.8" stroke-linejoin="round" fill="none"><path d="M50 2V22"/><path d="M50 40C40 60 22 56 18 46M50 40C60 60 78 56 82 46M50 40C46 54 38 60 32 58M50 40C54 54 62 60 68 58"/><path d="M42 22H58L54 40H46Z" fill="currentColor" fill-opacity=".5"/><path d="M50 42V70" stroke-width="1"/></g><path d="M50 70l4 7-4 7-4-7z" fill="#f3e3bf"/>${c}`)}
};
const EVA={haldi:'#e8b12f',mehendi:'#3aa57a',sangeet:'#d0466a',wedding:'#e0b85c',reception:'#e8d3a2'};
function archPath(sp){const cub=(t,a,b,c,d)=>(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d;const N=6,pts=[];
  for(let i=0;i<=N;i++){const t=i/N;pts.push([cub(t,0,0,.27,.5),cub(t,sp,sp*.36,.035,.025)])}
  const all=pts.concat(pts.slice(0,-1).reverse().map(([x,y])=>[1-x,y]));let d=`M0 1L0 ${f4(sp)}`;
  for(let i=1;i<all.length;i++){const [x0,y0]=all[i-1],[x1,y1]=all[i],mx=(x0+x1)/2,my=(y0+y1)/2;let nx=mx-.5,ny=my-(sp+.2);const L=Math.hypot(nx,ny)||1;
    d+=`Q${f4(mx+nx/L*.05)} ${f4(my+ny/L*.05)} ${f4(x1)} ${f4(y1)}`}
  return d+'L1 1Z'}
const AP={door:archPath(.3),arch:archPath(.42),card:archPath(.2),hero:archPath(.34)};
$('#ap-door').setAttribute('d',AP.door);$('#ap-arch').setAttribute('d',AP.arch);$('#ap-card').setAttribute('d',AP.card);
const frame=(sp,cls,w=2)=>`<svg class="${cls}" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d="${sp}" fill="none" stroke="${G}" stroke-width="${w}" vector-effect="non-scaling-stroke"/></svg>`;
function doorSVG(){let st='';for(let y=40;y<600;y+=34)st+=`<circle cx="16" cy="${y}" r="3.2"/><circle cx="184" cy="${y}" r="3.2"/>`;
  let lat='';for(let y=262;y<=392;y+=22)for(let x=56;x<=146;x+=22){if(Math.hypot(x-100,y-325)<44)continue;lat+=`<path d="M${x} ${y-7}l7 7-7 7-7-7z"/>`}
  let lotus='';[-60,-30,0,30,60].forEach(a=>{lotus+=`<path transform="rotate(${a} 100 345)" d="M100 345C90 331 92 315 100 303C108 315 110 331 100 345Z"/>`});
  return `<svg viewBox="0 0 200 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="200" height="620" fill="url(#wood) #4a0b16"/>
  <rect x="6" y="6" width="188" height="608" fill="none" stroke="${G}" stroke-width="2.2"/><rect x="26" y="26" width="148" height="568" fill="none" stroke="${G}" stroke-width=".8"/>
  <path d="M36 220V112Q36 44 100 36Q164 44 164 112V220Z" fill="#430a14" stroke="${G}" stroke-width="1.6"/><path d="M44 212V114Q44 54 100 46Q156 54 156 114V212Z" fill="none" stroke="${G}" stroke-width=".6"/>
  <g transform="translate(100 140) scale(.5)">${mandalaInner()}</g>
  <rect x="36" y="240" width="128" height="170" fill="#430a14" stroke="${G}" stroke-width="1.6"/><g fill="none" stroke="${G}" stroke-width=".6" opacity=".8">${lat}</g>
  <g fill="${GG}" stroke="${G}" stroke-width=".6" opacity=".9">${lotus}</g><path d="M78 348Q100 358 122 348" stroke="${G}" fill="none"/>
  <rect x="36" y="430" width="128" height="150" fill="#430a14" stroke="${G}" stroke-width="1.6"/><g transform="translate(100 505) scale(.42)">${mandalaInner()}</g>
  <g fill="${GG}">${st}</g><path d="M6 80H54Q62 84 54 88H6ZM6 532H54Q62 536 54 540H6Z" fill="${GG}"/>
  <circle cx="172" cy="412" r="4.5" fill="${G}"/><circle cx="172" cy="428" r="12" fill="none" stroke="${GG}" stroke-width="3"/></svg>`}

/* sample gallery artwork (self-contained data URIs) */
function scene(inner,bg){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">${bg.map((c,i)=>`<stop offset="${i/(bg.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbeec0"/><stop offset=".5" stop-color="#c99a43"/><stop offset="1" stop-color="#f0d590"/></linearGradient><radialGradient id="wax"><stop offset="0" stop-color="#c0283f"/><stop offset="1" stop-color="#4a050e"/></radialGradient></defs><rect width="400" height="500" fill="url(#bg)"/>${inner}</svg>`)}
const strip=s=>s.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
function lotusFlower(x,y,s){let p='';[-70,-40,-14,14,40,70].forEach(a=>{p+=`<path transform="rotate(${a} 0 0)" d="M0 0C-12-16-10-36 0-50C10-36 12-16 0 0Z" fill="${Math.abs(a)>30?'#e7a0a8':'#f6c6cb'}" stroke="#a8455a" stroke-width="1"/>`});return `<g transform="translate(${x} ${y}) scale(${s})">${p}<ellipse cx="0" cy="-2" rx="10" ry="5" fill="#e8b12f"/></g>`}
let SCENES=null;
function buildScenes(){
  let bok='';for(let i=0;i<40;i++)bok+=`<circle cx="${f(rnd(0,400))}" cy="${f(rnd(0,380))}" r="${f(rnd(6,26))}" fill="#ffcf7a" opacity="${f(rnd(.05,.25))}"/>`;
  let diyas='';for(let i=0;i<5;i++)diyas+=`<g transform="translate(${30+i*72} ${380+(i%2)*26}) scale(1.1)">${strip(diyaSVG()).replace(/class="[^"]*"/g,'')}</g>`;
  let fan='';for(let i=0;i<9;i++)fan+=`<g transform="translate(200 520) rotate(${-64+i*16}) translate(-40 -420) scale(1.6)">${strip(featherSVG())}</g>`;
  let pads='';[[90,330,1],[300,390,1.2],[180,440,.9]].forEach(([x,y,s])=>{pads+=`<ellipse cx="${x}" cy="${y+18}" rx="${70*s}" ry="${18*s}" fill="#0b3d30" stroke="#1f7a5e"/>`+lotusFlower(x,y,s)});
  let rip='';for(let i=0;i<6;i++)rip+=`<ellipse cx="200" cy="300" rx="${40+i*40}" ry="${10+i*10}" fill="none" stroke="#d4aa55" stroke-opacity="${.3-i*.04}"/>`;
  SCENES=[
    {cap:'Palace at dusk',src:scene(`<circle cx="290" cy="150" r="70" fill="#ffcf7a" opacity=".18"/><circle cx="290" cy="150" r="40" fill="#f6dca0"/><g transform="translate(0 150)">${palaceSVG()}</g><rect y="330" width="400" height="170" fill="#1a0a0a"/><g transform="translate(0 660) scale(1 -1)" opacity=".25">${palaceSVG()}</g><g stroke="#ffcf7a" opacity=".35"><path d="M120 360h160M80 390h90M230 390h100M150 430h110"/></g>`,['#1c0307','#5a0d18','#b5552a','#e39a4a'])},
    {cap:'Lotus pond',src:scene(rip+pads,['#0b2a22','#0f5a45','#0b3d30'])},
    {cap:'Peacock grace',src:scene(fan,['#3f0912','#2a050b'])},
    {cap:'Royal procession',src:scene(`<g transform="translate(200 210) scale(1.6)" opacity=".35">${mandalaInner()}</g><g transform="translate(-30 250) scale(.95)">${strip(elephantSVG())}</g><g transform="translate(430 250) scale(-.95 .95)">${strip(elephantSVG())}</g>`,['#5a0d18','#2a050b'])},
    {cap:'Festival of lights',src:scene(bok+diyas,['#16020a','#3f0912','#5a0d18'])},
    {cap:'Sacred mandala',src:scene(`<g transform="translate(200 250) scale(3.4)">${mandalaInner()}</g><g transform="translate(200 250) scale(1.2)" opacity=".9">${mandalaInner()}</g>`,['#7a1226','#3f0912','#16020a'])}
  ]}

/* ================= inject ornaments ================= */
const ORN={mandala,mandalaInk,divider:()=>dividerSVG(),dividerInk:()=>dividerSVG(INK,'#b58a3c','#8a1c25'),corner:()=>cornerSVG('#a7782d'),cornerGold:()=>cornerSVG(G),
  elephant:elephantSVG,feather:featherSVG,chandelier:chandelierSVG,toran:toranSVG,diya:diyaSVG,crown:crownSVG,venueArt};
$$('[data-o]').forEach(el=>{const fn=ORN[el.dataset.o];if(fn)el.innerHTML=fn()});
$$('[data-frame="door"]').forEach(el=>{el.outerHTML=frame(AP.door,'door-frame a',2.4)+frame(AP.door,'door-frame b',1)});
$$('[data-frame="arch"]').forEach(el=>{el.outerHTML=frame(AP.arch,'pf a',2)+frame(AP.arch,'pf b',1)});
$$('[data-frame="hero"]').forEach(el=>{el.innerHTML=frame(AP.hero,'',1.2).replace('<svg ','<svg style="width:100%;height:100%" ')});
$$('.door').forEach(d=>d.innerHTML=doorSVG());
(function(){const s=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><g fill='none' stroke='#d4aa55' stroke-width='1'><path d='M60 8C74 24 74 40 60 52C46 40 46 24 60 8Z'/><path d='M60 112C74 96 74 80 60 68C46 80 46 96 60 112Z'/><path d='M8 60C24 46 40 46 52 60C40 74 24 74 8 60Z'/><path d='M112 60C96 46 80 46 68 60C80 74 96 74 112 60Z'/><circle cx='60' cy='60' r='5'/><circle cx='0' cy='0' r='10'/><circle cx='120' cy='0' r='10'/><circle cx='0' cy='120' r='10'/><circle cx='120' cy='120' r='10'/></g></svg>`;
  document.documentElement.style.setProperty('--damask',`url("data:image/svg+xml,${encodeURIComponent(s)}")`);
  const n=`<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .55 0 0 0 0 .4 0 0 0 0 .2 0 0 0 .35 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  document.documentElement.style.setProperty('--paper',`url("data:image/svg+xml,${encodeURIComponent(n)}")`)})();

/* ================= render ================= */
function portrait(el,src,name){el.innerHTML=src?`<img src="${src}" alt="${esc(name)}">`:`<div class="ph">${mandala()}<b class="gold">${esc((name||'A').trim()[0]||'A')}</b></div>`}
function gcal(e){const s=at(e.date,e.time);return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(`${e.name} · ${cfg.groom} & ${cfg.bride}`)+'&dates='+gstamp(s)+'/'+gstamp(s+3*36e5)+'&details='+encodeURIComponent(e.desc+'\nDress code: '+e.dress)+'&location='+encodeURIComponent(`${e.venue}, ${cfg.venue}, ${cfg.address}`)}
let evI=0,evDir=1;
function evCard(e){const dv=dividerSVG();return `<article class="ev enter${evDir<0?' fromL':''}" style="--a:${EVA[e.id]||G}">
   <div class="ev-in" tabindex="0" role="button" aria-expanded="false" aria-label="${esc(e.name)}: show details">
    <div class="ev-face front">${frame(AP.card,'ev-frame',1.6)}<div class="ev-ic">${(IC[e.id]||IC.wedding)()}</div><p class="ev-hi">${esc(e.hi)}</p><h3>${esc(e.name)}</h3>${dv}
     <p class="ev-when"><span>${esc(e.date?fmtD(e.date,{weekday:'long',day:'numeric',month:'long'}):'Date to be announced')}</span><span>${esc(e.time?fmtT(e.time):'')}</span></p><p class="ev-where">${esc(e.venue)}</p><span class="ev-tap">Tap for details ›</span></div>
    <div class="ev-face back">${frame(AP.card,'ev-frame',1.6)}<p class="ev-hi">${esc(e.hi)}</p><h3>${esc(e.name)}</h3><p class="ev-desc">${esc(e.desc)}</p><p class="ev-dress"><b>Dress code</b>${esc(e.dress)}</p>
     <div class="ev-links"><a class="mini-btn" href="${esc(gcal(e))}" target="_blank" rel="noopener">Add to Google Calendar</a><a class="mini-btn o" href="${esc(maps(cfg.venue+', '+cfg.address))}" target="_blank" rel="noopener">Directions</a></div><span class="ev-tap">‹ Tap to flip back</span></div>
   </div></article>`}
function renderEvents(){const list=cfg.events.filter(e=>e.on!==false);if(!list.length){$('#evPick').innerHTML='';$('#evGrid').innerHTML='';return}evI=Math.min(evI,list.length-1);
  $('#evPick').innerHTML=list.map((e,i)=>`<button class="pk" role="tab" style="--a:${EVA[e.id]||G}" data-ei="${i}" aria-selected="${i===evI}"><i>${(IC[e.id]||IC.wedding)()}</i>${esc(e.name.replace(' Ceremony',''))}</button>`).join('');
  $('#evGrid').innerHTML=evCard(list[evI])}
function pickEv(i){const n=cfg.events.filter(e=>e.on!==false).length;if(!n)return;const j=(i+n)%n;evDir=(i>evI)?1:-1;evI=j;renderEvents()}
function renderCal(){const d=parseD(cfg.date),y=d.getUTCFullYear(),m=d.getUTCMonth(),day=d.getUTCDate();
  const first=new Date(Date.UTC(y,m,1)).getUTCDay(),n=new Date(Date.UTC(y,m+1,0)).getUTCDate();const ev={};
  cfg.events.filter(e=>e.on!==false&&e.date).forEach(e=>{const x=parseD(e.date);if(x.getUTCFullYear()===y&&x.getUTCMonth()===m)(ev[x.getUTCDate()]=ev[x.getUTCDate()]||[]).push(e.name)});
  let c='';for(let i=0;i<first;i++)c+='<span></span>';let anyEv=false;
  for(let i=1;i<=n;i++){const w=i===day,e=ev[i];if(e&&!w)anyEv=true;c+=`<span class="cd${w?' wed':''}${e&&!w?' evd':''}" style="--i:${first+i}"${e?` title="${esc(e.join(', '))}"`:''}>${i}</span>`}
  $('#calGrid').innerHTML=c;$('#calHead').textContent=d.toLocaleDateString('en-GB',{timeZone:'UTC',month:'long',year:'numeric'});$('#calLegEv').hidden=!anyEv}
function galleryItems(){const up=(photos.gallery||[]).filter(Boolean);if(up.length)return up.map((src,i)=>({src,cap:(RMB&&RMB.captions[i])||`${cfg.groom} & ${cfg.bride} · ${i+1}`}));if(!SCENES)buildScenes();return SCENES}
function renderGallery(){const it=galleryItems();$('#gal').innerHTML=it.map((g,i)=>`<button class="gi" data-i="${i}" data-rv="zoom" aria-label="View ${esc(g.cap)}"><img src="${g.src}" alt="${esc(g.cap)}" loading="lazy"><span class="gi-cap">${esc(g.cap)}</span></button>`).join('');$('#galNote').hidden=!!(photos.gallery||[]).filter(Boolean).length||!!(RMB&&!RMB.preview);watch()}
function renderChips(){const prev=new Set($$('#rChips input:checked').map(i=>i.value));const first=!$('#rChips').children.length;
  $('#rChips').innerHTML=cfg.events.filter(e=>e.on!==false).map(e=>`<label><input type="checkbox" value="${esc(e.name)}"${first||prev.has(e.name)?' checked':''}><span>${esc(e.name)}</span></label>`).join('')}
const tel=p=>'tel:'+String(p||'').replace(/[^+\d]/g,'');
function render(){
  $$('[data-k]').forEach(el=>{const v=cfg[el.dataset.k];el.textContent=v==null?'':v});
  $$('[data-c]').forEach(el=>{el.textContent=C[el.dataset.c]()});
  const m=initials();$$('.seal-mono').forEach(el=>{const b=el.querySelector('svg');el.innerHTML=sealSVG(m)});
  portrait($('#picGroom'),photos.groom,cfg.groom);portrait($('#picBride'),photos.bride,cfg.bride);
  $('#mapBtn').href=maps(cfg.venue+', '+cfg.address);
  $('#c1a').href=tel(cfg.c1p);$('#c2a').href=tel(cfg.c2p);$('#ema').href='mailto:'+(cfg.email||'');
  document.title=`${cfg.groom} & ${cfg.bride} · Royal Wedding`;
  renderEvents();renderCal();renderChips();renderGallery();if(RMB)RMB.after();
  target=at(cfg.date,cfg.time);tick();requestAnimationFrame(sizeLetter)}

/* ================= countdown ================= */
let target=0;
function tick(){const diff=Math.max(0,target-Date.now());const v=[Math.floor(diff/864e5),Math.floor(diff/36e5)%24,Math.floor(diff/6e4)%60,Math.floor(diff/1e3)%60];
  ['d','h','m','s'].forEach((k,i)=>{const el=$('#cd-'+k),s=String(v[i]).padStart(2,'0');if(el.textContent!==s){el.textContent=s;if(!RM){el.classList.remove('tk');void el.offsetWidth;el.classList.add('tk')}}});
  $('#cdDone').hidden=diff>0}
setInterval(tick,1000);

/* ================= letter ================= */
const L=$('#letter'),LW=$('#letterWrap');let lOpen=false;
function sizeLetter(){const ps=$$('.pnl',L);ps.forEach(p=>p.style.minHeight='');const mx=Math.max(...ps.map(p=>p.querySelector('.front').offsetHeight));
  ps.forEach(p=>p.style.minHeight=mx+'px');LW.style.height=(lOpen?mx*3:mx)+'px';L.style.transform=lOpen?'none':`translateY(${-mx}px)`}
function setLetter(o){lOpen=o;L.classList.toggle('closed',!o);sizeLetter();const b=$('#letterBtn');b.textContent=o?'Fold the letter':'Open the letter';b.setAttribute('aria-expanded',String(o))}
L.addEventListener('click',()=>{if(!lOpen)setLetter(true)});
$('#letterBtn').addEventListener('click',()=>setLetter(!lOpen));
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(sizeLetter,150)});

/* ================= scroll ================= */
const SC=$('#scroll');
function setScroll(o){SC.classList.toggle('open',o);const b=$('#scrollBtn');b.textContent=o?'Roll up the scroll':'Unroll the royal scroll';b.setAttribute('aria-expanded',String(o))}
$('#tie').addEventListener('click',()=>setScroll(true));
$$('[data-scroll]').forEach(r=>r.addEventListener('click',()=>setScroll(!SC.classList.contains('open'))));
$('#scrollBtn').addEventListener('click',()=>setScroll(!SC.classList.contains('open')));

/* ================= events flip ================= */
function flip(c){const ev=c.closest('.ev');const on=!ev.classList.contains('flip');ev.classList.toggle('flip',on);c.setAttribute('aria-expanded',String(on))}
$('#evPick').addEventListener('click',e=>{const b=e.target.closest('[data-ei]');if(b)pickEv(+b.dataset.ei)});
$('#evPrev').addEventListener('click',()=>pickEv(evI-1));$('#evNext').addEventListener('click',()=>pickEv(evI+1));
$('#evGrid').addEventListener('click',e=>{if(e.target.closest('a'))return;const c=e.target.closest('.ev-in');if(c)flip(c)});
$('#evGrid').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('ev-in')){e.preventDefault();flip(e.target)}});

/* ================= toast / copy / modals ================= */
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}
async function copy(text,msg='Copied'){try{await navigator.clipboard.writeText(text);toast(msg)}catch(e){const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0;top:0';document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}ta.remove();toast(ok?msg:'Couldn’t copy — please select and copy the text')}}
let lastFocus=null;
function openM(id){lastFocus=document.activeElement;const m=$('#'+id);m.hidden=false;const f=m.querySelector('button,a,input');if(f)f.focus()}
function closeM(m){m.hidden=true;if(lastFocus&&lastFocus.focus)lastFocus.focus()}
$$('.modal').forEach(m=>{m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-close]'))closeM(m)})});
addEventListener('keydown',e=>{if(e.key==='Escape'){$$('.modal:not([hidden])').forEach(closeM);if($('#panel').classList.contains('open'))panel(false);return}
  if(!$('#lb').hidden){if(e.key==='ArrowRight')lbGo(1);if(e.key==='ArrowLeft')lbGo(-1);return}
  const typing=/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'');
  if(!started||typing||$('#panel').classList.contains('open')||$$('.modal:not([hidden])').length)return;
  if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();nextPg()}if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();prevPg()}});
$('#copyAddr').addEventListener('click',()=>copy(`${cfg.venue}, ${cfg.address}`,'Address copied'));

/* ================= share ================= */
const pageURL=()=>location.href.split('#')[0];
const shareText=()=>`${cfg.groom} & ${cfg.bride} are getting married! ${C.dateLong()} · ${cfg.city}. You are warmly invited — view the royal invitation:`;
function openShare(){const u=pageURL();$('#shLink').value=u;$('#shWa').href='https://wa.me/?text='+encodeURIComponent(shareText()+' '+u);
  $('#shEm').href='mailto:?subject='+encodeURIComponent(`Wedding invitation · ${cfg.groom} & ${cfg.bride}`)+'&body='+encodeURIComponent(shareText()+'\n\n'+u);
  $('#shNative').hidden=!(navigator.share&&window.top===window);openM('shareM')}
$('#shCopy').addEventListener('click',()=>copy($('#shLink').value,'Invitation link copied'));
$('#shNative').addEventListener('click',async()=>{try{await navigator.share({title:document.title,text:shareText(),url:pageURL()})}catch(e){}});

/* ================= gallery lightbox ================= */
let lbI=0;
function lbShow(i){const it=galleryItems();lbI=(i+it.length)%it.length;$('#lbImg').src=it[lbI].src;$('#lbImg').alt=it[lbI].cap;$('#lbCap').textContent=it[lbI].cap}
const lbGo=d=>lbShow(lbI+d);
$('#gal').addEventListener('click',e=>{const b=e.target.closest('.gi');if(!b)return;lbShow(+b.dataset.i);openM('lb')});
$('#lbPrev').addEventListener('click',e=>{e.stopPropagation();lbGo(-1)});$('#lbNext').addEventListener('click',e=>{e.stopPropagation();lbGo(1)});
let tx=0;$('#lb').addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});
$('#lb').addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-tx;if(Math.abs(dx)>45)lbGo(dx<0?1:-1)});

/* ================= RSVP ================= */
const gC=$('#gCount');
$('#gMinus').addEventListener('click',()=>{gC.value=Math.max(1,(+gC.value||1)-1)});
$('#gPlus').addEventListener('click',()=>{gC.value=Math.min(RMB?RMB.maxGuests:12,(+gC.value||1)+1)});
$('#rsvpForm').addEventListener('change',e=>{if(e.target.name==='att'){const no=e.target.value==='no';$$('#rChips input').forEach(i=>i.disabled=no);gC.disabled=no}});
$('#rsvpForm').addEventListener('submit',e=>{e.preventDefault();const name=$('#rName').value.trim();if(!name){$('#rName').focus();toast('Please add your name');return}
  const yes=$('input[name=att]:checked').value==='yes';const evs=$$('#rChips input:checked').map(i=>i.value);const note=$('#rMsg').value.trim();
  const txt=`Namaste! RSVP for the wedding of ${cfg.groom} & ${cfg.bride}\n\nName: ${name}\nReply: ${yes?'Joyfully accepts':'Regretfully declines'}`+(yes?`\nGuests: ${+gC.value||1}\nAttending: ${evs.join(', ')||'All celebrations'}`:'')+(note?`\nNote: ${note}`:'');
  if(RMB){const sb=$('#rsvpForm button[type=submit]');sb.disabled=true;
    RMB.sendRsvp({yes,name,guests:Math.max(1,Math.min(RMB.maxGuests,+gC.value||1)),evs,note}).then(()=>{$('#rsvpText').textContent=txt;
      $('#rsvpForm').hidden=true;$('#rsvpDone').hidden=false;$('#rsvpDone').scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'})})
    .catch(()=>toast('Your reply could not be sent — please try again')).finally(()=>{sb.disabled=false});return}
  $('#rsvpText').textContent=txt;const num=String(cfg.wa||'').replace(/\D/g,'');
  $('#rsvpWa').href=`https://wa.me/${num}?text=${encodeURIComponent(txt)}`;
  $('#rsvpEm').href=`mailto:${cfg.email||''}?subject=${encodeURIComponent('RSVP · '+name)}&body=${encodeURIComponent(txt)}`;
  try{localStorage.setItem('rmw-rsvp',JSON.stringify({name,yes,evs,note,g:gC.value}))}catch(_){}
  $('#rsvpForm').hidden=true;$('#rsvpDone').hidden=false;$('#rsvpDone').scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'})});
$('#rsvpCopy').addEventListener('click',()=>copy($('#rsvpText').textContent,'RSVP message copied'));
$('#rsvpEdit').addEventListener('click',()=>{$('#rsvpForm').hidden=false;$('#rsvpDone').hidden=true});
if(!RMB)try{const r=JSON.parse(localStorage.getItem('rmw-rsvp')||'null');if(r){$('#rName').value=r.name||'';$('#rMsg').value=r.note||'';gC.value=r.g||2}}catch(_){}

/* ================= music (generated palace melody) ================= */
const R=[15/16,1,9/8,5/4,45/32,3/2,5/3,15/8,2,9/4];
const PHR=[[[0,1],[2,1],[3,2],[2,1],[1,3]],[[3,1],[4,1],[6,1.5],[7,1],[8,3]],[[7,1],[6,1],[5,1.5],[4,1],[3,2],[2,1],[1,3]],[[3,1],[4,1],[5,2],[4,1],[3,1],[2,1],[3,3]],[[5,1],[6,1],[7,1],[9,1.5],[8,3]],[[8,1],[7,1],[6,1],[5,2],[3,1],[2,1],[1,3]]];
const Music={ctx:null,on:false,iv:null,el:null,
  init(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;const c=this.ctx=new AC();
    this.master=c.createGain();this.master.gain.value=0;this.master.connect(c.destination);
    const rev=c.createConvolver(),len=Math.floor(c.sampleRate*3.4),b=c.createBuffer(2,len,c.sampleRate);
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.8)}
    rev.buffer=b;this.rev=rev;const wet=c.createGain();wet.gain.value=.5;rev.connect(wet);wet.connect(this.master);
    this.dry=c.createGain();this.dry.gain.value=.7;this.dry.connect(this.master);return true},
  out(n){n.connect(this.dry);n.connect(this.rev)},
  pluck(fq,t,v,dur=4.6){const c=this.ctx,o1=c.createOscillator(),o2=c.createOscillator(),fl=c.createBiquadFilter(),g=c.createGain();
    o1.type='sawtooth';o2.type='triangle';o1.frequency.value=fq;o2.frequency.value=fq*2.003;fl.type='lowpass';fl.Q.value=3;
    fl.frequency.setValueAtTime(fq*12,t);fl.frequency.exponentialRampToValueAtTime(fq*2,t+dur*.8);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o1.connect(fl);o2.connect(fl);fl.connect(g);this.out(g);[o1,o2].forEach(o=>{o.start(t);o.stop(t+dur+.1)})},
  flute(fq,t,d,v=.06){const c=this.ctx,o=c.createOscillator(),o2=c.createOscillator(),lfo=c.createOscillator(),lg=c.createGain(),g=c.createGain(),g2=c.createGain(),fl=c.createBiquadFilter();
    o.type='sine';o2.type='triangle';o.frequency.value=fq;o2.frequency.value=fq;lfo.frequency.value=5.1;lg.gain.value=fq*.007;lfo.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);
    g2.gain.value=.22;o2.connect(g2);g2.connect(fl);o.connect(fl);fl.type='lowpass';fl.frequency.value=2600;fl.connect(g);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.2);g.gain.setValueAtTime(v,t+Math.max(.25,d*.7));g.gain.exponentialRampToValueAtTime(.0001,t+d+.4);
    this.out(g);[o,o2,lfo].forEach(x=>{x.start(t);x.stop(t+d+.5)})},
  loop(){const now=this.ctx.currentTime,S=146.83;
    while(this.tn<now+1.6){const k=this.ti%4;this.pluck(S*[.75,2,2,1][k],this.tn,k===3?.16:.1);this.ti++;this.tn+=1.15}
    while(this.mn<now+1.6){if(!this.q.length){this.q=PHR[Math.floor(Math.random()*PHR.length)].slice();this.mn+=2.6+Math.random()*2.6;
        if(Math.random()<.35)for(let k=0;k<7;k++)this.pluck(587.33*R[k+1],this.mn-1.2+k*.07,.022,2.2);continue}
      const [n,b]=this.q.shift();this.flute(293.66*R[n],this.mn,b*.62);this.mn+=b*.62}},
  play(){if(this.el){this.el.play().catch(()=>{});this.set(true);return}
    if(!this.ctx&&!this.init()){toast('Music isn’t supported on this browser');return}
    this.ctx.resume();const t=this.ctx.currentTime;this.master.gain.cancelScheduledValues(t);this.master.gain.setValueAtTime(this.master.gain.value,t);this.master.gain.linearRampToValueAtTime(.6,t+1.6);
    if(!this.iv){this.tn=t+.1;this.mn=t+1.5;this.ti=0;this.q=[];this.iv=setInterval(()=>this.loop(),250);this.loop()}this.set(true)},
  pause(){if(this.el){this.el.pause();this.set(false);return}if(!this.ctx)return;const t=this.ctx.currentTime;this.master.gain.cancelScheduledValues(t);this.master.gain.setValueAtTime(this.master.gain.value,t);this.master.gain.linearRampToValueAtTime(0,t+.7);
    clearInterval(this.iv);this.iv=null;this.set(false)},
  set(o){this.on=o;$('#musicBtn').setAttribute('aria-pressed',String(o))},
  custom(url){this.pause();if(this.el){this.el.pause()}this.el=url?new Audio(url):null;if(this.el){this.el.loop=true;this.el.volume=.6}this.play()}
};
$('#musicBtn').addEventListener('click',()=>Music.on?Music.pause():Music.play());
if(RMB&&RMB.musicUrl){Music.el=new Audio(RMB.musicUrl);Music.el.loop=true;Music.el.volume=.6}
document.addEventListener('visibilitychange',()=>{if(Music.ctx){document.hidden?Music.ctx.suspend():(Music.on&&Music.ctx.resume())}});

/* ================= personalize panel ================= */
const TZ=[['+05:30','India (IST)'],['+05:45','Nepal'],['+06:00','Bangladesh'],['+04:00','UAE'],['+03:00','Saudi Arabia'],['+00:00','UK (GMT)'],['+01:00','Central Europe'],['+08:00','Singapore'],['+10:00','Sydney'],['-05:00','US Eastern'],['-06:00','US Central'],['-08:00','US Pacific'],['-04:00','Canada Atlantic']];
const FIELDS=[
  ['The couple',[['groom','Groom’s name (as shown large)'],['groomFull','Groom’s full name'],['groomParents','Groom’s parents','ta'],['bride','Bride’s name (as shown large)'],['brideFull','Bride’s full name'],['brideParents','Bride’s parents','ta'],['hashtag','Wedding hashtag']]],
  ['Invitation words',[['blessing','Blessing line'],['inviteMsg','Invitation message','ta'],['tagline','Tagline','ta']]],
  ['Wedding date & venue',[['date','Wedding date','date'],['time','Wedding time','time'],['tz','Time zone of the wedding','tz'],['venue','Venue name'],['address','Venue address','ta'],['city','City']]],
  ['Message on the royal scroll',[['familyMsg','Message from the families','ta'],['familySign','Signed by','ta']]],
  ['RSVP & contacts',[['rsvpBy','Reply-by date','date'],['c1n','Contact 1 name'],['c1p','Contact 1 phone','tel'],['c2n','Contact 2 name'],['c2p','Contact 2 phone','tel'],['wa','WhatsApp number for RSVPs','tel'],['email','RSVP email','email']]]
];
function fld(k,label,t,v,attr=''){const id='f-'+k;if(t==='ta')return `<label class="fld"><span>${label}</span><textarea class="inp" id="${id}" ${attr}>${esc(v)}</textarea></label>`;
  if(t==='tz')return `<label class="fld"><span>${label}</span><select class="inp" id="${id}" ${attr}>${TZ.map(([o,n])=>`<option value="${o}"${o===v?' selected':''}>${n} (UTC${o})</option>`).join('')}</select></label>`;
  return `<label class="fld"><span>${label}</span><input class="inp" id="${id}" type="${t||'text'}" value="${esc(v)}" ${attr}></label>`}
function buildPanel(){let h=FIELDS.map(([title,fs],i)=>`<details${i===0?' open':''}><summary>${title}</summary><div class="db">${fs.map(([k,l,t])=>fld(k,l,t,cfg[k],`data-f="${k}"`)).join('')}</div></details>`).join('');
  h+=`<details><summary>Celebrations</summary><div class="db">${cfg.events.map(e=>`<div class="evbox"><label class="on"><input type="checkbox" data-ev="${e.id}" data-ef="on"${e.on!==false?' checked':''}> Show ${esc(e.name)}</label>
    ${fld(e.id+'-name','Name','text',e.name,`data-ev="${e.id}" data-ef="name"`)}${fld(e.id+'-hi','Hindi name','text',e.hi,`data-ev="${e.id}" data-ef="hi"`)}
    <div class="two">${fld(e.id+'-date','Date','date',e.date,`data-ev="${e.id}" data-ef="date"`)}${fld(e.id+'-time','Time','time',e.time,`data-ev="${e.id}" data-ef="time"`)}</div>
    ${fld(e.id+'-venue','Venue / hall','text',e.venue,`data-ev="${e.id}" data-ef="venue"`)}${fld(e.id+'-dress','Dress code','text',e.dress,`data-ev="${e.id}" data-ef="dress"`)}${fld(e.id+'-desc','Description','ta',e.desc,`data-ev="${e.id}" data-ef="desc"`)}</div>`).join('')}</div></details>`;
  h+=`<details><summary>Photos</summary><div class="db">
    <div class="two"><label class="file">Groom photo<input type="file" accept="image/*" data-ph="groom"></label><label class="file">Bride photo<input type="file" accept="image/*" data-ph="bride"></label></div>
    <label class="file" style="margin-top:10px">Add gallery photos (up to 9)<input type="file" accept="image/*" multiple data-ph="gallery"></label>
    <div class="thumbs" id="thumbs"></div><button class="ghost-btn" type="button" id="phClear" style="width:100%">Remove all photos</button>
    <p class="note">Photos are resized and kept in this browser only.</p></div></details>`;
  h+=`<details><summary>Music</summary><div class="db"><label class="file">Use your own song (MP3)<input type="file" accept="audio/*" id="muFile"></label>
    <button class="ghost-btn" type="button" id="muDef" style="width:100%;margin-top:10px">Use the built-in palace melody</button><p class="note">Your own song plays for this visit only.</p></div></details>`;
  $('#panelBody').innerHTML=h;renderThumbs()}
function renderThumbs(){const t=$('#thumbs');if(!t)return;t.innerHTML=[photos.groom,photos.bride,...(photos.gallery||[])].filter(Boolean).map(s=>`<img src="${s}" alt="">`).join('')}
let deb;const later=()=>{clearTimeout(deb);deb=setTimeout(()=>{render();save()},160)};
$('#panelBody').addEventListener('input',e=>{const t=e.target;
  if(t.dataset.f){cfg[t.dataset.f]=t.value;later()}
  else if(t.dataset.ev){const ev=cfg.events.find(x=>x.id===t.dataset.ev);ev[t.dataset.ef]=t.type==='checkbox'?t.checked:t.value;later()}});
$('#panelBody').addEventListener('change',async e=>{const t=e.target;
  if(t.dataset.ev&&t.type==='checkbox'){const ev=cfg.events.find(x=>x.id===t.dataset.ev);ev.on=t.checked;later()}
  if(t.dataset.ph&&t.files&&t.files.length){try{const k=t.dataset.ph;
      if(k==='gallery'){const arr=[];for(const fl of [...t.files].slice(0,9))arr.push(await readImg(fl,1100));photos.gallery=[...(photos.gallery||[]),...arr].slice(-9)}
      else photos[k]=await readImg(t.files[0],900);
      render();renderThumbs();toast(savePhotos()?'Photos added':'Photos added for this visit (too large to remember)')}catch(err){toast('That image couldn’t be read')}t.value=''}
  if(t.id==='muFile'&&t.files&&t.files[0]){Music.custom(URL.createObjectURL(t.files[0]));toast('Now playing your song')}});
$('#panelBody').addEventListener('click',e=>{if(e.target.id==='phClear'){photos={groom:'',bride:'',gallery:[]};savePhotos();render();renderThumbs();toast('Photos removed')}
  if(e.target.id==='muDef'){Music.custom(null);toast('Palace melody playing')}});
function readImg(file,max){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.84))};im.src=fr.result};fr.readAsDataURL(file)})}
function panel(o){$('#panel').classList.toggle('open',o);$('#panel').setAttribute('aria-hidden',String(!o));$('#scrim').classList.toggle('on',o);if(o){if(!$('#panelBody').children.length)buildPanel();setTimeout(()=>$('#panelX').focus(),300)}}
$('#panelX').addEventListener('click',()=>panel(false));$('#scrim').addEventListener('click',()=>panel(false));$('#pDone').addEventListener('click',()=>panel(false));
$('#pReset').addEventListener('click',()=>{cfg=clone(DEF);save();buildPanel();render();toast('Sample details restored')});
$('#pLink').addEventListener('click',()=>copy(pageURL()+'#i='+b64e(JSON.stringify(cfg)),'Personalized link copied'));
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;const k=a.dataset.act;
  if(k==='share')openShare();if(k==='edit')panel(true);if(k==='rsvp')goTo(PAGES.findIndex(p=>p.id==='rsvp'));if(k==='next')nextPg();if(k==='prev')prevPg();if(k==='home')goTo(0);if(k==='pages')openM('tocM')});

/* ================= reveal on scroll ================= */
/* ================= the royal book (pages) ================= */
const PAGES=$$('.page'),book=$('#site');let cur=-1,busy=false,started=false;
function watch(){const p=PAGES[cur];if(p)$$('[data-rv]:not(.in)',p).forEach(el=>el.classList.add('in'))}
function reveal(p){const els=$$('[data-rv]',p);els.forEach((el,i)=>{el.classList.remove('in');el.style.transitionDelay=Math.min(i,8)*110+150+'ms'});void p.offsetWidth;requestAnimationFrame(()=>els.forEach(el=>el.classList.add('in')))}
function buildNav(){$('#dots').innerHTML=PAGES.map((p,i)=>`<button aria-label="Page ${i+1}: ${esc(p.dataset.t)}"></button>`).join('');
  $('#toc').innerHTML=PAGES.map((p,i)=>`<li><button data-go="${i}"><b>${i+1}</b>${esc(p.dataset.t)}<span>${esc(p.dataset.hi||'')}</span></button></li>`).join('')}
function syncNav(){$$('#dots button').forEach((b,i)=>b.setAttribute('aria-current',String(i===cur)));$$('#toc button').forEach((b,i)=>b.setAttribute('aria-current',String(i===cur)));
  $('#pgPrev').disabled=cur<=0;const nx=$('#pgNext');nx.disabled=cur>=PAGES.length-1;
  PAGES.forEach((p,i)=>{p.setAttribute('aria-hidden',String(i!==cur));if(i===cur)p.removeAttribute('inert');else p.setAttribute('inert','')})}
function goTo(i,instant){i=Math.max(0,Math.min(PAGES.length-1,i));if(i===cur||busy)return;const from=PAGES[cur],to=PAGES[i],fwd=i>cur;cur=i;
  to.scrollTop=0;try{history.replaceState(null,'','#'+to.id)}catch(e){}
  if(instant||RM||!from){if(from)from.classList.remove('on');to.classList.add('on');reveal(to);syncNav();onShow(to);return}
  busy=true;if(fwd){to.classList.add('on','rise');from.classList.add('turn-out')}else{to.classList.add('on','turn-back')}
  reveal(to);syncNav();onShow(to);
  setTimeout(()=>{from.classList.remove('on','turn-out');to.classList.remove('rise','turn-back');busy=false},1180)}
function onShow(p){if(p.id==='invite'&&!lOpen&&started){setTimeout(()=>{if(PAGES[cur]===p&&!lOpen)setLetter(true)},RM?0:900)}}
const nextPg=()=>goTo(cur+1),prevPg=()=>goTo(cur-1);
$('#dots').addEventListener('click',e=>{const b=e.target.closest('button');if(b)goTo($$('#dots button').indexOf(b))});
$('#toc').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){closeM($('#tocM'));goTo(+b.dataset.go)}});
let sx=0,sy=0,st=0;
book.addEventListener('touchstart',e=>{const t=e.touches[0];sx=t.clientX;sy=t.clientY;st=Date.now()},{passive:true});
book.addEventListener('touchend',e=>{const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.8&&Date.now()-st<800){dx<0?nextPg():prevPg()}},{passive:true});
addEventListener('hashchange',()=>{const i=PAGES.findIndex(p=>'#'+p.id===location.hash);if(i>=0&&started)goTo(i)});
buildNav();

/* ================= background FX ================= */
const FX=(()=>{const cv=$('#fx'),c=cv.getContext('2d');let W=0,H=0,D=1,Pt=[],Q=[],S=[],lastW=0;
  const mk=(w,h,fn)=>{const o=document.createElement('canvas');o.width=w;o.height=h;fn(o.getContext('2d'));return o};
  const PS=[['#d0304e','#7a0c22'],['#b81f3c','#5c0816'],['#e0566f','#9a1530'],['#c9405a','#6e0d20']].map(([a,b])=>mk(48,48,x=>{const g=x.createRadialGradient(20,16,2,24,26,24);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.beginPath();x.moveTo(24,4);x.bezierCurveTo(42,6,46,30,24,44);x.bezierCurveTo(2,30,6,6,24,4);x.fill();x.strokeStyle='rgba(255,215,225,.28)';x.lineWidth=1;x.beginPath();x.moveTo(24,10);x.quadraticCurveTo(21,26,24,40);x.stroke()}));
  const GS=mk(32,32,x=>{const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,242,195,1)');g.addColorStop(.25,'rgba(240,200,110,.8)');g.addColorStop(1,'rgba(212,170,85,0)');x.fillStyle=g;x.fillRect(0,0,32,32)});
  const SS=mk(40,40,x=>{x.fillStyle='rgba(255,238,185,.95)';x.beginPath();x.moveTo(20,0);x.quadraticCurveTo(22,18,40,20);x.quadraticCurveTo(22,22,20,40);x.quadraticCurveTo(18,22,0,20);x.quadraticCurveTo(18,18,20,0);x.fill();x.drawImage(GS,8,8,24,24)});
  const petal=y=>({x:rnd(0,W),y:y==null?rnd(-H,0):y,s:rnd(.42,.85),vy:rnd(.35,.8),vx:0,sw:rnd(.3,1),ph:rnd(0,6.3),fr:rnd(.006,.014),r:rnd(0,6.3),vr:rnd(-.012,.012),fp:rnd(0,6.3),fl:rnd(.01,.03),img:PS[Math.floor(Math.random()*PS.length)]});
  const dust=()=>({x:rnd(0,W),y:rnd(0,H),s:rnd(.2,.7),vy:rnd(-.35,-.08),ph:rnd(0,6.3),tw:rnd(.01,.04)});
  const spark=()=>({x:rnd(0,W),y:rnd(0,H),life:0,sp:rnd(.005,.012),s:rnd(.3,.7)});
  function size(){D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;cv.style.width=W+'px';cv.style.height=H+'px';
    if(Math.abs(W-lastW)>80){lastW=W;const a=W*H;Pt=Array.from({length:Math.round(Math.min(30,Math.max(12,a/45000))*(RM?.4:1))},()=>petal(rnd(-H,H)));Q=Array.from({length:Math.round(Math.min(70,a/16000))},dust);S=RM?[]:Array.from({length:Math.round(Math.min(12,a/90000)+4)},spark)}}
  function draw(){c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
    for(const d of Q){if(!RM){d.y+=d.vy;d.ph+=d.tw}if(d.y<-10){d.y=H+10;d.x=rnd(0,W)}c.globalAlpha=.2+.6*Math.abs(Math.sin(d.ph));const z=32*d.s;c.drawImage(GS,d.x-z/2,d.y-z/2,z,z)}
    for(const s of S){s.life+=s.sp;if(s.life>=1)Object.assign(s,spark());const a=Math.sin(Math.PI*s.life);c.globalAlpha=a*.85;const z=40*s.s*(.6+.4*a);c.save();c.translate(s.x,s.y);c.rotate(s.life*1.5);c.drawImage(SS,-z/2,-z/2,z,z);c.restore()}
    for(let i=Pt.length-1;i>=0;i--){const p=Pt[i];if(!RM){p.ph+=p.fr;p.y+=p.vy;p.x+=Math.sin(p.ph)*p.sw+p.vx;p.vx*=.975;if(p.tv){p.vy=Math.min(p.tv,p.vy+.07)}p.r+=p.vr;p.fp+=p.fl}
      if(p.y>H+40||p.x<-80||p.x>W+80){if(p.tmp){Pt.splice(i,1);continue}Object.assign(p,petal(-30))}
      c.globalAlpha=.9;c.save();c.translate(p.x,p.y);c.rotate(p.r);c.scale(Math.cos(p.fp)*p.s,p.s);c.drawImage(p.img,-24,-24);c.restore()}
    c.globalAlpha=1}
  function loop(){requestAnimationFrame(loop);if(!document.hidden)draw()}
  size();addEventListener('resize',size);if(RM)draw();else loop();
  return{burst(n){if(RM)return;for(let i=0;i<n;i++){const a=rnd(0,6.3),v=rnd(2,8),p=petal(0);p.x=W/2+rnd(-20,20);p.y=H*.5;p.vx=Math.cos(a)*v;p.vy=Math.sin(a)*v-3;p.tv=rnd(.7,1.3);p.tmp=1;Pt.push(p)}},redraw:draw}})();
(function(){if(RM)return;const box=$('#lanterns');let h='';for(let i=0;i<8;i++)h+=`<span class="lantern" style="left:${f(rnd(4,94))}%;animation-duration:${f(rnd(38,62))}s;animation-delay:${f(-rnd(0,60))}s;scale:${f(rnd(.6,1.1))}"></span>`;box.innerHTML=h})();

/* ================= the gate ================= */
const gate=$('#gate');
function openGate(){if(gate.classList.contains('opening'))return;gate.classList.add('opening');if(!RMB||RMB.music!=='none')Music.play();
  setTimeout(()=>{gate.classList.add('open');FX.burst(46)},RM?0:420);
  setTimeout(()=>{$('#site').removeAttribute('inert');gate.classList.add('zoom');started=true;
    const h=PAGES.findIndex(p=>'#'+p.id===location.hash);goTo(h>=0?h:0,true);if(PAGES[cur].id==='invite'){LW.classList.add('arrive')}},RM?150:2400);
  setTimeout(()=>{gate.remove();$('#fx').style.zIndex='0';document.body.classList.add('ready')},RM?500:3600)}
$('#gateBtn').addEventListener('click',openGate);$('#gateSeal').addEventListener('click',openGate);

render();
function openNow(i){if(gate.isConnected)gate.remove();$('#site').removeAttribute('inert');$('#fx').style.zIndex='0';document.body.classList.add('ready');started=true;goTo(i>=0?i:0,true)}
window.RoyalInvite=Object.freeze({go(id){const i=PAGES.findIndex(p=>p.id===id);if(i<0)return;if(!started)openNow(i);else goTo(i,true)},page(){return started&&PAGES[cur]?PAGES[cur].id:''}});
if(RMB&&RMB.autoOpen)openNow(PAGES.findIndex(p=>'#'+p.id===location.hash));else $('#gateBtn').focus({preventScroll:true});
}
