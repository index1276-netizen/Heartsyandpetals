window.NewYear=(()=>{
const root='/Heartsyandpetals/',art=root+'newyear/'
const styles={
 midnight:['Midnight in Paris','One last minute','Wind the clock','Count down to midnight','A year of us','The first wish of 2027','#ffb6bf',['That one evening I wanted to last forever.','The little moments we turned into traditions.','Here’s to another year of choosing each other.']],
 lanterns:['A Sky of Wishes','Just before dawn','Light a lantern','Release a wish','Wishes for you','Look how far we’ve come','#ffbd86',['May you find time for your favourite things.','May the people you love feel a little closer.','May we get that trip we keep talking about.']],
 stars:['Written in the Stars','Our little universe','Align the planets','Connect a star','The stars we share','Under the same sky','#94f6e9',['The day we met, a new star appeared in my sky.','Even on the quiet days, you made everything brighter.','Wherever we go next, I’ll look for you in every sky.']]
}
function esc(v){return String(v??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')}
function render(path,c){
 const k=path.split('/').pop(),t=styles[k]
 const state=JSON.stringify({c,k,t}).replaceAll('<','\\u003c')
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${t[0]} · Heartsyandpetals</title><link rel="stylesheet" href="${art}sky.css?v=1"></head><body style="--art:url('${art}${k}.png');--accent:${t[6]}"><canvas id="sky"></canvas><div id="world"><header><button id="restart" aria-label="Start over">↺</button><span>✦　1 JANUARY 2027　✦</span><button id="sound" aria-label="Play music" aria-pressed="false">♫</button></header><main id="reveal"></main><footer id="actions"></footer></div><audio id="tune" loop preload="none" src="${root}keepsake.mp3"></audio><script>window.nyData=${state}<\/script><script src="${root}assets/js/vendor/three-r128.min.js"><\/script><script src="${art}scenes.js?v=1"><\/script><script src="${art}play.js?v=1"><\/script></body></html>`
}
function edit(path,saved){
 const k=path.split('/').pop(),t=styles[k]
 document.title=t[0]+' · Heartsyandpetals'
 const demo=new URLSearchParams(location.search).has('demo')
 if(demo){document.open();document.write(render(path,{to:'Mira',from:'Dev',photos:[],lines:t[7],note:'A thousand tiny moments made this year ours. When the clock strikes twelve, I hope you know how glad I am that we found each other.'}));document.close();return}
 let photos=saved?.photos?.slice()||[],lines=saved?.lines?.slice()||[...t[7]],timer
 document.body.innerHTML=`<style>
 *{box-sizing:border-box}body{margin:0;background:#fff9f3!important;color:#391d28;font:15px/1.5 system-ui,sans-serif}
 nav{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:15px 5%;background:#fffdf8;border-bottom:1px solid #eaded6}a{color:#93283f;text-decoration:none;font-weight:650}
 nav a:first-child{font:600 23px Georgia;letter-spacing:-1px}main{display:grid;grid-template-columns:minmax(0,1fr) minmax(340px,440px);max-width:1090px;margin:auto;gap:6%;padding:36px 26px}
 h1{font:normal clamp(40px,4.5vw,63px)/1 Georgia;letter-spacing:-.044em;margin:10px 0}h2{font:normal 25px Georgia;margin:24px 0 5px}small{color:#902947;font-weight:bold;letter-spacing:.12em}
 label{display:block;font-size:14px;font-weight:600;min-width:0}input,textarea{width:100%;font:16px/1.45 system-ui;border:1px solid #e3cdc1;border-radius:12px;padding:11px 13px;margin:6px 0;background:#fff;color:inherit}input:focus,textarea:focus{outline:2px solid #aa4865}
 .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}p{color:#745761;margin:9px 0 18px}
 button,.file{border:none;border-radius:30px;padding:12px 18px;background:#8b233d;color:white;cursor:pointer;font:bold 15px system-ui}
 .file{display:block;text-align:center;background:#ffebed;color:#87213c;position:relative;border:1px dashed #c67282}
 .file input{position:absolute;inset:0;height:100%;margin:0;padding:0;opacity:0;cursor:pointer}
 .entry{display:flex;align-items:center;gap:12px;margin:9px 0}.entry label{flex:1}.entry img,.entry b{width:64px;height:79px;border-radius:8px;object-fit:cover}.entry b{display:grid;place-items:center;color:#a66b4c;background:#f6e4cc;font:32px Georgia}.entry button{background:transparent;color:#9d2440;padding:5px;font-size:21px}
 #storySave{width:100%;padding:16px;margin:14px auto;background:linear-gradient(110deg,#af2745,#861734)}button:disabled{opacity:.6}
 aside{align-self:start;position:sticky;top:15px;text-align:center}iframe{display:block;width:100%;height:clamp(575px,82dvh,830px);border:5px solid #2c1620;border-radius:34px;box-shadow:0 25px 65px #50202c40;background:#11162e}
 aside small{display:block;margin-bottom:12px}.mobile{display:none}#error{color:#9e1d41}
 @media(max-width:760px){main{display:block;padding:23px 16px}aside{margin:22px auto;max-width:430px;position:static}iframe{height:82svh;min-height:540px}.mobile{display:block;margin:15px 0}nav{font-size:13px}nav a:first-child{font-size:19px}}
 </style><nav><a href="${root}">Heartsyandpetals</a><a href="${root}#new-year">New Year</a><a href="${root}studio/">My gifts</a></nav>
 <main><section><small>NEW YEAR　/　3D KEEPSAKE</small><h1>${t[0]}</h1><p>${['Turn a pocket watch and count down to fireworks over the Seine.','Float your wishes above a glowing riverside village.','Turn a miniature solar system and trace your own constellation.'][Object.keys(styles).indexOf(k)]}</p>
 <a class="mobile" href="#preview">Play the preview ↓</a><div class="two"><label>Their name<input id="to" maxlength="34" placeholder="Mira"></label><label>Your name<input id="from" maxlength="34" placeholder="Dev"></label></div>
 <h2>${t[4]}</h2><p>Write three to six notes. Add a photo to each one or keep the illustrated scene.</p>
 <label class="file">＋ Add photos<input type="file" id="files" multiple accept="image/*"></label><div id="entries"></div>
 <button type="button" id="add">＋ Add a note</button>
 <h2>Your New Year letter</h2><textarea id="note" aria-label="Your New Year letter" rows="5" maxlength="960"></textarea>
 <div id="error" role="status"></div><button id="storySave">Save & share　→</button><p>Free preview · No login needed to open the gift.</p></section>
 <aside id="preview"><small>✦　INTERACTIVE PREVIEW　✦</small><iframe sandbox="allow-scripts" allow="autoplay" title="Your New Year gift"></iframe><a class="mobile" href="#to">↑ Back to edit</a></aside></main>`
 const el=id=>document.getElementById(id)
 for(let field of ['to','from','note'])el(field).value=saved?.[field]??(field==='note'?'My favourite part of this year was sharing it with you. I hope the next one brings us more slow mornings, unexpected adventures and a hundred little reasons to smile.':'')
 window.localConfig=()=>({to:el('to').value.trim(),from:el('from').value.trim(),note:el('note').value.trim(),lines:[...lines],photos:[...photos]})
 const update=()=>{clearTimeout(timer);timer=setTimeout(()=>document.querySelector('iframe').srcdoc=render(path,window.localConfig()),480)}
 function paint(){
  el('entries').innerHTML=lines.map((v,i)=>`<div class="entry">${photos[i]?'<img alt="Photo '+(i+1)+'" src="'+esc(photos[i])+'">':'<b>0'+(i+1)+'</b>'}<label>${k==='lanterns'?'Wish':k==='stars'?'Star':'Memory'} ${i+1}<textarea rows="2" maxlength="150">${esc(v)}</textarea></label>${photos[i]||lines.length>3?'<button aria-label="Remove '+(photos[i]?'photo':'note')+' '+(i+1)+'">×</button>':''}</div>`).join('')
  el('entries').querySelectorAll('.entry').forEach((row,i)=>{
   row.querySelector('textarea').oninput=e=>lines[i]=e.target.value
   const b=row.querySelector('button');if(b)b.onclick=()=>{if(photos[i])photos[i]='';else{lines.splice(i,1);photos.splice(i,1)}paint()}
  })
  el('add').hidden=lines.length>=6;update()
 }
 el('add').onclick=()=>{if(lines.length<6){lines.push('');paint();el('entries').lastChild.querySelector('textarea').focus()}}
 el('files').onchange=async e=>{
  el('storySave').disabled=true;el('error').textContent=''
  try{for(const file of e.target.files){
   let i=0;while(photos[i])i++
   if(i>=6){el('error').textContent='There’s room for six photos. Remove one to replace it.';break}
   const im=await createImageBitmap(file),c=document.createElement('canvas'),s=Math.min(1,1440/Math.max(im.width,im.height))
   c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close()
   photos[i]=c.toDataURL('image/webp',.88);if(i>=lines.length)lines.push('')
  }}catch{el('error').textContent='Please try a JPG or PNG photo.'}
  finally{e.target.value='';paint();el('storySave').disabled=false}
 }
 document.addEventListener('input',update)
 const js=document.createElement('script');js.src=root+'local.js';document.head.append(js);paint()
}
return {render,edit}
})()

