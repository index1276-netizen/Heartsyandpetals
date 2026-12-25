// Independent, silent photo-story player for the catalog's poster designs.
(() => {
 const root='/Heartsyandpetals/'
 const esc=s=>String(s||'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const cover=path=>root+'posters/'+path.split('/').pop()+'.jpg'
 function player(path,cfg){
   const style=STORIES[path],pics=(cfg.photos||[]).filter(p=>typeof p==='string'&&/^data:image\/(webp|jpeg|png|gif|avif);base64,[a-z0-9+/=]+$/i.test(p))
   const theme=style.name.toLowerCase(),duration=Math.max(style.seconds,3*(pics.length+1))
   const foil=/gold|royal|luxe|diwali|classic|wedding/.test(theme),modern=/neon|movie|comic|gamer|party|disco|trailer|bold/.test(theme)
   const font=modern?'900 2.45em/1 system-ui':'italic 2.5em/1.05 Georgia'
   const accent=foil?'#ffe294':modern?'#79fdee':'#fff0dd'
   const captions=[cfg.to||'For you',cfg.from?'With love, '+cfg.from:'Made for you']
   const photos=[cover(path),...pics]
   if(!pics.length&&(cfg.note||cfg.from))photos.push(cover(path))
   const finalText=[cfg.note,cfg.from?captions[1]:''].filter(Boolean).join('\n')||captions[1]
   const sequence=photos.map((p,i)=>'<section class="slide" style="--i:'+i+';--tilt:'+(modern?0:(i%2?-4:4))+'deg"><img alt="" src="'+esc(p)+'"><h2>'+esc(i?i===photos.length-1?finalText:cfg.to:captions[0])+'</h2></section>').join('')
   return `<style>
   .motion{isolation:isolate;position:relative;overflow:hidden;aspect-ratio:9/16;height:min(100dvh,177.77vw);margin:auto;color:${accent};font-size:min(4.6vw,2.55vh);background:#201820;--period:${duration}s;--piece:${duration/photos.length}s}
   .motion:before{content:"";position:absolute;inset:-15%;background:url("${cover(path)}") center/cover;filter:blur(22px) brightness(.53)}
   .slide{position:absolute;inset:0;display:grid;place-items:center;opacity:0;animation:slidein var(--period) linear infinite;animation-delay:calc(var(--i)*var(--piece))}
   .slide img{width:82%;height:66%;object-fit:cover;border:solid .35em ${accent};transform:rotate(var(--tilt));box-shadow:0 8px 40px #0006;border-radius:${modern?'0':foil?'50% 50% 2% 2%':'4px'}}
   .slide:first-child img{width:100%;height:100%;border:0;transform:none;border-radius:0}
   .slide h2{white-space:pre-line;line-height:1.15;font:${font};text-shadow:0 2px 9px #100611;position:absolute;text-align:center;bottom:6%;width:90%;overflow-wrap:anywhere;margin:0}
   .slide:last-of-type h2{font-size:1.55em;background:#190917ac;padding:.65em;border-radius:12px}.slide:first-child h2{bottom:12%;padding:14px 0;background:linear-gradient(90deg,transparent,#240c1ec4,transparent)}
   .bar{position:absolute;left:0;bottom:0;height:4px;background:currentColor;animation:progress var(--period) linear infinite;z-index:4}
   .motion button{position:absolute;right:12px;top:12px;background:#180e19a8;color:white;border:1px solid #fff6;border-radius:44px;padding:10px 15px;cursor:pointer;z-index:3}
   .motion.paused *{animation-play-state:paused}
   @keyframes progress{from{width:0}to{width:100%}}
   @keyframes slidein{0%{opacity:0;transform:scale(.94)}${8/photos.length}%{opacity:1} ${92/photos.length}%{opacity:1;transform:scale(1.04)}${100/photos.length}%{opacity:0;transform:scale(1.08)}100%{opacity:0}}
   </style><div class="motion">${sequence}<div class="bar"></div><button type="button" onclick="this.textContent=this.parentElement.classList.toggle('paused')?'Play':'Pause'">Pause</button></div>`
 }
 function render(path,cfg){
   return '<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Your story</title></head><body style="margin:0;background:#17121a">'+player(path,cfg)+'</body></html>'
 }
 function edit(path,saved){
   const info=STORIES[path]
   let photos=saved?.photos||[]
   document.title=info.name+' · Photo story'
   document.body.innerHTML=`<style>*{box-sizing:border-box}body{margin:0;color:#36212a;background:#fff9ef;font:16px/1.5 system-ui}main{max-width:910px;margin:auto;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:42px;padding:30px}h1{font:48px/1 Georgia;margin:20px 0}a{color:#a32440}label{display:block;margin-top:15px;font-weight:600}input,textarea{display:block;width:100%;padding:12px;border:1px solid #dfc7c0;border-radius:12px;margin-top:6px;font:inherit;background:white}#stage .motion{width:100%;height:auto;font-size:min(4vw,18px);border-radius:24px}#storySave{background:#a6223e;color:white;font:600 16px system-ui;padding:15px;border:none;border-radius:30px;width:100%;margin-top:20px;cursor:pointer}#pics button{margin:4px;padding:6px;border:none;border-radius:8px;background:#eedad2}#pics img{width:50px;height:56px;object-fit:cover;vertical-align:middle}small{display:block;margin-top:12px;color:#714b51}@media(max-width:680px){main{grid-template-columns:1fr;padding:22px;gap:20px}#stage{width:80%;margin:auto}h1{font-size:39px}}</style>
   <main><div><a href="${root}videos/all/">← All photo stories</a><h1>${esc(info.name)}</h1><small>Animated photo story · Browser edition</small>
   <label>Their name<input id="giftTo" maxlength="32" placeholder="Aanya"></label><label>Your name<input id="giftFrom" maxlength="32" placeholder="Kabir"></label><label>Short message<textarea id="note" maxlength="70" rows="2"></textarea></label>
   <label>Choose up to ${info.count} photos<input id="files" type="file" multiple accept="image/*"></label><div id="pics"></div><small id="feedback">Tap a thumbnail to remove it. Your story plays on a loop.</small>
   <button id="storySave" type="button">Save & share</button></div><div id="stage"></div></main>`
   const el=id=>document.getElementById(id)
   for(const [id,k] of [['giftTo','to'],['giftFrom','from'],['note','note']])el(id).value=saved?.[k]||''
   window.localConfig=()=>({to:el('giftTo').value.trim(),from:el('giftFrom').value.trim(),note:el('note').value.trim(),photos})
   function draw(){
     el('stage').innerHTML=player(path,window.localConfig())
     el('pics').replaceChildren()
     photos.forEach((src,i)=>{
       const b=document.createElement('button'),im=new Image()
       im.src=src;b.append(im,' ×');b.setAttribute('aria-label','Remove photo '+(i+1))
       b.onclick=()=>{photos.splice(i,1);draw()};el('pics').append(b)
     })
   }
   document.querySelectorAll('input[type=text],input:not([type]),textarea').forEach(e=>e.oninput=draw)
   el('files').onchange=async e=>{
     el('storySave').disabled=true
     try{
       const remaining=Math.max(0,info.count-photos.length)
       el('feedback').textContent=e.target.files.length>remaining?'This design fits '+info.count+' photos. Remove a photo to replace it.':'Tap a thumbnail to remove it.'
       for(const f of Array.from(e.target.files).slice(0,remaining)){
         const img=await createImageBitmap(f),c=document.createElement('canvas'),s=Math.min(1,1440/Math.max(img.width,img.height))
         c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
         photos.push(c.toDataURL('image/webp',.86))
       }
       e.target.value='';draw()
     }catch{el('feedback').textContent='Choose a supported image file.'}finally{el('storySave').disabled=false}
   }
   const js=document.createElement('script');js.src=root+'local.js';document.head.append(js)
   draw()
 }
 window.StoryCards={edit,render}
})()
