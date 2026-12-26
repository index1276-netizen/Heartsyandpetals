// Heartsyandpetals interactive stationery
window.Petals=(()=>{
const root='/Heartsyandpetals/'
const themes={
 'holiday-duet':['Holiday Duet','Two holidays, one envelope','933443','f4e5c6','✴','xmas year'],
 'year-in-bloom':['A Year in Bloom','Twelve months of memories','654b83','ede4f9','✷','year'],
 'santa-mail':['Santa Mail','A tree of photos and little gifts','9e292e','faebd2','❄','xmas'],
 'birthday-edition':['The Birthday Edition','A 16-page magazine','243b65','e5eafa','✎','mag'],
 'blue-confetti':['Blue Confetti','Make a wish and open three presents','315889','e3efff','✶','cake'],
 'pink-confetti':['Pink Confetti','A birthday party in pink','a33362','ffe0ef','✿','cake'],
 'secret-birthday':['Midnight Birthday','A birthday behind a four-digit code','284477','cae4ff','☾','pin cake'],
 'comic-promises':['The Promise Club','A birthday adventure in three promises','a42730','ffecce','ϟ','comic'],
 'secret-date':['Our Secret Date','Unlock the anniversary calendar','9b315c','ffebbb','♡','pin date'],
 'love-post':['Anniversary Post','Letters for the days apart','732533','ecd1bb','✉','mail'],
 'olive-branch':['A Little Olive Branch','An apology and a peace offering','8c492e','ffe49c','✿','sorry'],
 'ten-complaints':['Ten Little Complaints','A playful list with a sweet ending','365943','dfe9cc','❦','ten']
}
const clean=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const font='font:16px/1.5 system-ui,sans-serif;'
const skin=(ink,paper)=>'--ink:#'+ink+';--paper:#'+paper+';'
const css='.petals{'+font+'color:#462537;background:#fff9f2;margin:0}.petals *{box-sizing:border-box}.petals main{max-width:1060px;margin:auto;padding:24px}.petals a{color:inherit}.petals h1{font:normal clamp(34px,6vw,62px)/1 Georgia;margin:20px 0}.petals .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:20px}.petals .card{text-decoration:none;border-radius:20px;overflow:hidden;box-shadow:0 3px 16px #44132412;background:white;transition:transform .25s}.petals .card:hover{transform:translateY(-5px)}.petals .art{display:grid;place-items:center;color:var(--ink);height:172px;background:repeating-linear-gradient(90deg,#fff5 0 12px,transparent 12px 24px),var(--paper)}.petals .art b{display:grid;place-items:center;font:68px Georgia;background:#fffaf1;outline:1px dashed var(--ink);outline-offset:-7px;box-shadow:0 6px 18px #33121219;width:114px;height:114px;transform:rotate(-6deg);border-radius:50%}.petals .card span{display:block;padding:17px 20px 22px;font-size:14px}.petals strong{font:24px Georgia;display:block;margin-bottom:6px}.petals label{display:block;font-size:14px;font-weight:600;margin:14px 0}.petals input,.petals textarea{width:100%;border:1px solid #d4bdb2;border-radius:10px;background:#fff;padding:11px;font:16px system-ui;margin-top:6px}.petals button{background:var(--ink,#782639);color:white;border:0;padding:11px 18px;border-radius:40px;cursor:pointer;font:bold 15px system-ui}.petals .desk{display:grid;grid-template-columns:1fr 1fr;gap:32px}.petals iframe{border:0;border-radius:22px;width:100%;height:min(82vh,760px);position:sticky;top:15px;background:var(--paper)}.petals #photos button{border-radius:8px;padding:4px;margin:3px}.petals #photos img{display:block;width:62px;height:60px;object-fit:cover}.petals #storySave{width:100%;margin:20px 0;padding:16px}@media(max-width:710px){.petals .desk{display:block}.petals main{padding:18px}.petals iframe{height:690px}}'
function start(path,saved){
 const key=path.split('/').pop(),t=themes[key]
 document.body.className='petals'
 document.title=(t?t[0]:'Paper Hearts')+' · Heartsyandpetals'
 const head='<style>'+css+'</style><main><a href="'+root+'">Heartsyandpetals</a>　·　<a href="'+root+'studio/">My gifts</a>'
 if(!t){
  document.body.innerHTML=head+'<h1>Paper Hearts</h1><p>Pick a design, add your memories and send a little surprise.</p><div class="grid">'+Object.entries(themes).map(([k,[name,desc,ink,paper,icon]])=>'<a class="card" href="'+root+'petals/'+k+'/" style="'+skin(ink,paper)+'"><div class="art"><b>'+icon+'</b></div><span><strong>'+name+'</strong>'+desc+' ↗</span></a>').join('')+'</div></main>'
  return
 }
 const [name,desc,ink,paper,icon,mode]=t,has=s=>mode.includes(s)
 const lines=has('year')?12:has('mag')?16:has('ten')?10:has('comic')?3:0
 const months='January February March April May June July August September October November December'.split(' ')
 const sections='Front cover|Editor’s letter|The portrait|Our first adventure|The playlist|Little joys|Photo booth|Favourite words|In our messages|Our best day|Time capsule|The wishlist|A day to remember|Make a wish|The last photo|With love'.split('|')
 const phrases=has('year')?months:has('mag')?sections:has('ten')?['You steal the best bite.','You make me laugh mid-sip.','My hoodies keep disappearing.','One more episode is never one.','You always know when I need a hug.','You turn errands into adventures.','You make goodbyes impossible.','My camera roll is all you.','You make me miss you before you leave.','I cannot find a single thing to hate.']:['I’ll save you the last bite.','I’ll always cheer the loudest.','I’ll choose you on quiet days too.']
 const field=(id,label,value='',type='text')=>'<label>'+label+(type==='area'?'<textarea rows="4" maxlength="1500" id="'+id+'">'+clean(saved?.[id]??value)+'</textarea>':'<input id="'+id+'" type="'+type+'" maxlength="'+(id==='code'?4:60)+'" value="'+clean(saved?.[id]??value)+'">')+'</label>'
 document.body.innerHTML=head+'　·　<a href="'+root+'petals/">All designs</a><h1>'+name+'</h1><div class="desk" style="'+skin(ink,paper)+'"><div><p>'+desc+'</p>'+field('to','Their name')+field('from','Your name')+field('note','Your letter',has('sorry')?'I’m sorry for hurting you. I want to listen and make things right.':'Of all my favourite memories, the very best are the ones I share with you.','area')+(has('pin')?field('code','Playful four-digit lock · not a security feature','1234'):'')+(has('date')||has('mail')||has('mag')?field('date','Special day',new Date().toISOString().slice(0,10),'date'):'')+(has('mag')?field('words','Up to ten favourite words, separated by commas','Chai, Music, Rain, Home, Cake, Moon'):'')+(lines?'<details><summary>Edit '+lines+' '+(has('year')?'monthly captions':has('mag')?'page captions':has('comic')?'promises':'reasons')+'</summary>'+Array.from({length:lines},(_,i)=>field('line'+i,(i+1)+'. '+(has('mag')||has('year')?phrases[i]:has('comic')?'Promise':'Reason'),has('year')||has('mag')?'':phrases[i])).join('')+'</details>':'')+'<label>Up to 16 photos in story order<input id="files" type="file" accept="image/*" multiple></label><div id="photos"></div><small>Tap a photo to remove it. The preview updates as you edit.</small><p id="error" role="status"></p><button id="storySave">Save & share</button></div><iframe title="Gift preview" allow="autoplay" sandbox="allow-scripts"></iframe></div></main>'
 const el=id=>document.getElementById(id),frame=document.querySelector('iframe')
 let photos=saved?.photos||[],timer
 window.localConfig=()=>({...Object.fromEntries([...document.querySelectorAll('input:not([type=file]),textarea')].map(x=>[x.id,x.value.trim()])),photos})
 function paint(){frame.srcdoc=render(path,window.localConfig())}
 function thumbs(){
  el('photos').replaceChildren()
  photos.forEach((src,i)=>{let im=new Image(),b=document.createElement('button');im.src=src;b.append(im,'Remove');b.onclick=()=>{photos.splice(i,1);thumbs();paint()};el('photos').append(b)})
 }
 document.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(paint,350)})
 el('files').onchange=async e=>{
  el('storySave').disabled=true
  el('error').textContent=e.target.files.length+photos.length>16?'Only the first 16 photos fit.':''
  try{for(const f of Array.from(e.target.files).slice(0,16-photos.length)){
   const img=await createImageBitmap(f),c=document.createElement('canvas'),s=Math.min(1,1400/Math.max(img.width,img.height))
   c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
   photos.push(c.toDataURL('image/webp',.84))
  }}catch{el('error').textContent='One image could not be opened. Try a JPEG or PNG.'}
  finally{e.target.value='';thumbs();paint();el('storySave').disabled=false}
 }
 window.addEventListener('click',e=>{if(e.target.id==='storySave'&&has('pin')&&!/^\d{4}$/.test(el('code').value.trim())){e.stopImmediatePropagation();el('error').textContent='Enter four digits for your lock.';el('code').focus()}},true)
 const local=document.createElement('script');local.src=root+'local.js';document.head.append(local)
 thumbs();paint()
}

function play(t,c){
 const [name,desc,ink,paper,icon,mode]=t,has=k=>mode.includes(k)
 const safe=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const to=safe(c.to||'you'),from=safe(c.from||'me'),note=safe(c.note),pics=(c.photos||[]).filter(s=>/^data:image\/(webp|png|jpeg);base64,/.test(s))
 const photo=(i=0)=>pics.length?'<img src="'+safe(pics[i%pics.length])+'" alt="Memory '+(i+1)+'">':'<b class="motif">'+icon+'</b>'
 const strip=(i=0,n=3)=>'<div class="strip">'+Array.from({length:n},(_,j)=>photo(i+j)).join('')+'</div>'
 const pages=[],add=(title,body,actions)=>{pages.push({title,body,actions});return pages.length-1}
 const music='<div class="disc">♥</div><audio controls preload="none" src="/Heartsyandpetals/keepsake.mp3"></audio>'
 const letter=()=>add('Dear '+to+',',photo(0)+'<p>'+note+'</p><i>With love, '+from+'</i>')
 const calendar=()=>{
  let date=new Date((c.date||'')+'T00:00:00')
  if(isNaN(date))date=new Date()
  const y=date.getFullYear(),m=date.getMonth(),first=new Date(y,m,1).getDay()
  return '<h3>'+date.toLocaleDateString('en',{month:'long',year:'numeric'})+'</h3><div class="cal">'+Array.from('SMTWTFS',x=>'<b>'+x+'</b>').join('')+'<span></span>'.repeat(first)+Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>'<span class="'+(i+1===date.getDate()?'day':'')+'">'+(i+1)+'</span>').join('')+'</div>'
 }
 const cake=()=>add('Make a wish','<div class="cake">🎂</div>',['Blow out the candles'])
 const choice=()=>add('Ready for a surprise?',strip(1,2),['Yes, please','Not yet'])
 const gifts=(labels,contents)=>{
  const hub=add('Pick a present','<div class="big">🎁</div>',labels)
  contents.forEach((fn,j)=>{fn();pages.at(-1).actions=['More presents','Finish'];pages.at(-1).hub=hub})
  pages[hub].targets=labels.map((_,i)=>hub+i+1)
  for(let j=1;j<=labels.length;j++)pages[hub+j].end=pages.length
 }
 if(has('pin'))add('A secret for '+to,photo()+'<div id="dots">○ ○ ○ ○</div><div class="keys">'+['1','2','3','4','5','6','7','8','9','⌫','0','Clear'].map(v=>'<button data-key="'+v+'">'+v+'</button>').join('')+'</div><p id="hint" role="status"></p>',[])
 if(has('xmas')){
  add('Special delivery for '+to,'<div class="big">🎅</div><i>Your secret Santa</i>',['Break the seal'])
  add('Merry Christmas!','<div class="tree">★'+strip(0,1)+strip(1,2)+strip(3,3)+'</div>')
  choice();gifts(['✉ Letter','✿ Flowers','★ Memory'],[letter,()=>add('For you','<div class="big">💐</div>'+strip()),()=>add('A favourite moment',photo(2)+'<p>'+note+'</p>')])
 }
 if(has('year')){
  add('Happy New Year, '+to,photo(),['Unwrap the year'])
  add('A song for us',music)
  const months='January February March April May June July August September October November December'.split(' ')
  for(let i=0;i<12;i+=2)add('Our year in pictures',[i,i+1].map(j=>'<article>'+photo(j)+'<b>'+months[j]+'</b><p>'+safe(c['line'+j])+'</p></article>').join(''))
 }
 if(has('mag')){
  const names='Happy Birthday|Editor’s letter|Portrait of '+to+'|Our first adventure|On repeat|Little joys|Photo booth|Find your favourites|Our messages|Our best day|Time capsule|The wishlist|A date to remember|Make a wish|One more picture|With love'
  names.split('|').forEach((title,j)=>{
   let body=j===1?'<p>'+note+'</p>':j===4?music:j===6?strip(j):j===12?calendar():j===13?'<div class="cake">🎂</div>':j===8?'<p class="chat">'+safe(c.line8||'Hey, birthday star!')+'</p><p class="chat">'+from+' ♥</p>':photo(j)
   if(j===7){
    const words=[...new Set(String(c.words||'').toUpperCase().split(',').map(w=>w.replace(/[^A-Z]/g,'').slice(0,10)).filter(Boolean))].slice(0,10)
    body='<small>Tap a row for each hidden word</small><p>'+words.join(' · ')+'</p>'+Array.from({length:10},(_,i)=>{
     let w=words[i]||'',start=(i*3)%(11-w.length),s='QWERTYUIOPASDFGHJKLZXCVBNM'.slice(i,i+10)
     return '<button class="word" data-find="'+!!w+'">'+s.slice(0,start)+w+s.slice(start+w.length)+'</button>'
    }).join('')
   }
   add(title,body+(j!==8?'<p>'+safe(c['line'+j])+'</p>':'')+(j===15?'<i>'+from+'</i>':''),j===13?['Blow out the candles']:undefined)
  })
 }else if(has('cake')||has('date')){
  add((has('cake')?'Happy Birthday, ':'Happy Anniversary, ')+to,photo())
  if(has('cake'))cake()
  choice();gifts(['✉ A letter','✿ Memories',has('date')?'♡ Our date':'♫ A song'],[letter,()=>add('Flowers for you','<div class="big">💐</div>'+strip()),()=>add(has('date')?'The day we met':'Press play',has('date')?calendar():music)])
 }else if(has('comic')){
  add('Happy birthday, hero!',photo()+'<b>Issue no. 01 • '+to+'</b>',['Open the letter']);letter()
  gifts(['♥ Promise 1','♥ Promise 2','♥ Promise 3'],[0,1,2].map(j=>()=>add('I promise…',photo(j)+'<p>'+safe(c['line'+j])+'</p>')))
  add('Our soundtrack',music)
 }else if(has('mail')){
  add('Post for '+to,'<div class="big">💌</div><i>Sent by '+from+'</i>',['Unseal']);letter()
  add('Our anniversary',calendar());add('When you miss me',strip())
 }else if(has('sorry')){
  letter();add('I’m sorry, '+to,photo(),['Let’s talk','I need time'])
  for(let s of ['💐 Flowers','🍰 Cake','🥟 Momos','🚲 A ride','🐇 A hug'])add(s,photo(pages.length),['Thank you','Another idea'])
  add('I’ll give you space','<p>Take the time you need. I’m here whenever you’re ready.</p>')
 }else if(has('ten')){
  add('Ten things about you',photo()+'<i>A very serious list of complaints</i>',['Open my letter'])
  for(let j=0;j<10;j++)add('No. '+(j+1),photo(j)+'<p>'+safe(c['line'+j])+'</p>')
  letter()
 }
 if(!has('mag'))add(has('sorry')?'Thank you for reading':'For '+to+', always',strip(0,3)+'<p>'+note+'</p><i>'+from+'</i>')
 let n=0,code='',trail=[]
 const box=document.querySelector('main')
 function show(){
  const p=pages[n]
  code=''
  box.innerHTML='<small>'+icon+'　'+safe(name)+'　·　'+(n+1)+' / '+pages.length+'</small><section><h1>'+p.title+'</h1>'+p.body+'</section><nav>'+(p.actions||[n===pages.length-1?'Replay':'Next →']).map((v,i)=>'<button data-go="'+i+'">'+v+'</button>').join('')+'</nav>'+(trail.length?'<button class="back" data-back>← Back</button>':'')
  window.scrollTo(0,0)
 }
 function go(k){if(k>=pages.length){trail=[];n=0}else{trail.push(n);n=k}show()}
 box.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset,p=pages[n]
  if('find'in d){b.classList.toggle(d.find==='true'?'found':'miss');return}
  if('back'in d){n=trail.pop()??0;show();return}
  if('key'in d){
   code=d.key==='⌫'?code.slice(0,-1):d.key==='Clear'?'':code+d.key
   document.getElementById('dots').textContent='● '.repeat(code.length)+'○ '.repeat(4-code.length)
   document.getElementById('hint').textContent=''
   if(code.length===4){
    if(code===c.code)return go(n+1)
    code='';document.getElementById('dots').textContent='○ ○ ○ ○';document.getElementById('hint').textContent='Almost! Try another date.'
   }
   return
  }
  const j=Number(d.go)
  if(p.targets)return go(p.targets[j])
  if(p.hub!=null)return go(j?p.end:p.hub)
  if(p.actions?.[j]==='Not yet'){box.querySelector('section').innerHTML='<div class="big">🧸</div><p>Take your time. Your surprise will be here.</p>';b.remove();return}
  if(p.actions?.[j]==='I need time')return go(pages.length-2)
  if(p.actions?.[j]==='Thank you')return go(pages.length-1)
  if(p.actions?.[j]==='Blow out the candles'){box.querySelector('.cake').textContent='🍰';b.textContent='Next →';b.dataset.go=1;return}
  go(n+1)
 }
 show()
}

function render(path,cfg){
 const t=themes[path.split('/').pop()]
 const json=JSON.stringify([t,cfg]).replaceAll('<','\\u003c')
 return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${t[0]} · Heartsyandpetals</title><style>
 *{box-sizing:border-box}body{${skin(t[2],t[3])}color:var(--ink);margin:0;background:repeating-linear-gradient(90deg,#fff4 0 15px,transparent 15px 30px),var(--paper);min-height:100svh;display:grid;place-items:center;padding:25px 15px;text-align:center;${font}}
 main{width:min(100%,490px);min-width:0;background:#fffaf0;border-radius:9px;box-shadow:0 15px 50px #390e1b24;outline:1px dashed currentColor;outline-offset:-9px;padding:32px clamp(18px,5vw,38px);overflow-wrap:anywhere}
 small{text-transform:uppercase;letter-spacing:.12em;font:bold 11px system-ui}section{animation:open .55s both}h1{font:normal clamp(30px,7vw,50px)/1 Georgia;letter-spacing:-.04em;margin:24px 0}p,i{font:italic 21px/1.45 Georgia;white-space:pre-wrap}button{background:var(--ink);color:white;border-radius:30px;border:0;padding:13px 19px;cursor:pointer;font:bold 15px system-ui;transition:transform .2s}button:hover{transform:translateY(-2px)}button:active{transform:scale(.96)}nav,.strip{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-top:22px}.back{background:none;color:var(--ink);margin-top:10px}.motif,.big,.cake{display:grid;place-items:center;font:92px/1.5 Georgia;animation:float 3s ease-in-out infinite}.motif{background:radial-gradient(#fff8 1px,transparent 2px) 0 0/9px 9px,var(--paper);width:72%;height:180px;margin:15px auto;border-radius:50%}
 img{display:block;margin:12px auto;object-fit:cover;width:78%;max-height:320px;border:8px solid white;box-shadow:0 5px 16px #340e1627;transform:rotate(-3deg)}.strip>*{width:30%;height:auto;aspect-ratio:3/4;margin:0;font-size:38px}.strip>*:nth-child(2){transform:rotate(7deg)}.tree .strip{margin:4px}.tree .strip>*{width:22%;aspect-ratio:1;border-radius:50%}
 .disc{background:repeating-radial-gradient(#282125 0 3px,#453c38 4px 5px);color:var(--paper);border-radius:50%;display:grid;place-items:center;font-size:65px;width:178px;height:178px;margin:25px auto;animation:spin 8s linear infinite}audio{max-width:100%}.keys,.cal{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px auto;max-width:290px}.keys button{padding:10px}.cal{grid-template-columns:repeat(7,1fr)}.day,.found{background:var(--ink)!important;color:white!important;border-radius:20px}.miss{opacity:.6}.word{display:block;margin:3px auto;padding:4px 12px;background:var(--paper);color:var(--ink);letter-spacing:.32em;font:16px monospace;letter-spacing:.32em}.chat{background:var(--paper);padding:12px;border-radius:22px 22px 22px 0}.chat+.chat{background:var(--ink);color:white;border-radius:22px 22px 0 22px}article{display:inline-block;width:48%;vertical-align:top}article p{font-size:16px}article img{width:95%;aspect-ratio:3/4}
 @keyframes open{from{opacity:0;transform:translateY(15px) rotate(-2deg)}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes float{50%{transform:translateY(-5px) rotate(3deg)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}
 </style></head><body><main></main><script>(${play.toString()})(...${json})<\/script></body></html>`
}
return {start,render,themes}
})()

