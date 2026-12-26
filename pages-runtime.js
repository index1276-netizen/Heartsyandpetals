// The GitHub Pages edition keeps drafts local and only uploads encrypted copies on request.
(() => {
 const root='/Heartsyandpetals/', originalFetch=window.fetch.bind(window)
 const route=location.pathname.slice(root.length-1).replace(/\/$/,'')||'/'
 const args=new URLSearchParams(location.search)
 const key=crypto.randomUUID()
 const db=new Promise((resolve,reject)=>{
   const r=indexedDB.open('gift-demo-v1',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('items')
   r.onsuccess=()=>resolve(r.result)
   r.onerror=()=>reject(r.error)
 })
 async function store(action,...args){
   const tx=(await db).transaction('items','readwrite')
   const req=tx.objectStore('items')[action](...args)
   return new Promise((resolve,reject)=>{
     tx.oncomplete=()=>resolve(req.result)
     tx.onabort=()=>reject(tx.error)
   })
 }
 const load=k=>store('get',k)
 const put=(k,v)=>store('put',v,k)
 const respond=obj=>new Response(JSON.stringify(obj),{headers:{'Content-Type':'application/json'}})
 const relative=v=>new URL(v,location.href).pathname.replace(/^\/Heartsyandpetals\//,'/').replace(/\/$/,'')
 const url=v=>root+v.replace(/^\//,'')
 function display(page,portable){
   page=page.replace(/<div id="dscPreviewMark"[^>]*>[\s\S]*?<\/div>/gi,'')
   if(!portable){inject(page);return}
   // A received gift must never run with access to the recipient's drafts.
   const frame=document.createElement('iframe')
   frame.title='Your gift'
   frame.setAttribute('sandbox','allow-scripts allow-modals allow-downloads allow-popups')
   frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff8ee'
   frame.allow='autoplay; fullscreen'
   frame.srcdoc=page.replace(/<head[^>]*>/i,m=>m+'<meta name="referrer" content="no-referrer">')
   document.body.replaceChildren(frame)
 }
 const safeJSON=x=>JSON.stringify(x).replace(/</g,'\\u003c').replace(/>/g,'\\u003e')
 const flatten=value=>{
   if(typeof value!=='string'||!['[','{'].includes(value[0]))return value
   try{return JSON.parse(value)}catch{return value}
 }
 function config(raw){
   const cfg={}
   for(const [k,v] of Object.entries(raw)){
     if(k.startsWith('_')||/buyer|email|phone|password|csrf|token|payment/i.test(k))continue
     cfg[k==='ks_payload'?'ks':k]=k==='advanced'?['1',true,1].includes(v):flatten(v)
   }
   return cfg
 }
 function choose(cfg){
   if(route.startsWith('/invites/'))return route+'?design='+cfg.design
   if(CATALOG[route]&& !route.startsWith('/gifts/'))return route
   let path='/gifts/'+cfg.gift_product
   if(cfg.variety&&CATALOG[path+'/'+cfg.variety])return path+'/'+cfg.variety
   if(CATALOG[route])return route
   if(CATALOG[path])return path
   return Object.keys(CATALOG).find(p=>p.startsWith((cfg.gift_product?path:route)+'/'))||route
 }
 let photos=[]
 const dataURL=f=>new Promise((resolve,reject)=>{
   let reader=new FileReader()
   reader.onload=()=>resolve(reader.result)
   reader.onerror=()=>reject(reader.error)
   reader.readAsDataURL(f)
 })
 async function media(path,fd){
   const type=path.split('-').pop()
   let item=fd.get('path')
   if(path.includes('upload')){
     const file=[...fd.values()].find(x=>x instanceof Blob)
     if(!file||file.size>32*1024*1024)return {error:'Choose a file under 32 MB.'}
     if(type==='photo'&&!/^image\/(webp|png|jpeg|gif|avif)$/i.test(file.type))return {error:'Choose a JPG, WebP, PNG, AVIF or GIF.'}
     item=await dataURL(file)
     if(type==='photo'&&fd.get('kind')!=='hero')photos.push({url:item,path:item})
   }else photos=photos.filter(p=>p.path!==item)
   return {ok:true,success:true,photos,path:item,url:item}
 }
 async function api(value,options={}){
   const path=relative(value)
   const fd=options.body
   if(path==='/local-save'){
     const cfg=config(JSON.parse(fd)), id=crypto.randomUUID()
     const path=choose(cfg)
     if(!CATALOG[path])return respond({error:'Select a template first.'})
     await put('gift:'+id,{cfg,path,when:Date.now()})
     return respond({url:url('view.html?gift='+id)})
   }
   if(path==='/gifts/preview'&&fd instanceof FormData){
     const cfg=config(Object.fromEntries(fd))
     const path=choose(cfg)
     await put('preview:'+key,{path,cfg,when:Date.now()})
     return respond({ok:true,success:true,ks:cfg.ks,url:url('view.html?preview='+key)})
   }
   if(path==='/gifts/restore-draft'){
     photos=JSON.parse(fd.get('photos')||'[]').filter(x=>x.startsWith('data:image/')).map(path=>({path,url:path}))
     return respond({ok:true,photos})
   }
   if(/^\/(gifts|invites)\/(upload|remove)-/.test(path))return respond(await media(path,fd))
   if(path==='/gifts/ping'||path==='/gifts/preview-palette')return respond({ok:true})
   if(path==='/api/live-visitors')return respond({count:1})
   if(path==='/plus/state')return respond({active:false,signedIn:false})
   if((options.method||'GET').toUpperCase()!=='GET')return respond({error:'Online services are off in this demo.'})
   return originalFetch(value,options)
 }
 const nativeOpen=XMLHttpRequest.prototype.open,nativeSend=XMLHttpRequest.prototype.send
 XMLHttpRequest.prototype.open=function(method,v,...args){
   this.isMedia=/^\/(gifts|invites)\/(upload|remove)-/.test(relative(v))?v:null
   return nativeOpen.call(this,method,v,...args)
 }
 XMLHttpRequest.prototype.send=function(body){
   if(!this.isMedia)return nativeSend.call(this,body)
   api(this.isMedia,{body,method:'POST'}).then(r=>r.text()).then(text=>{
     Object.defineProperties(this,{status:{value:200},readyState:{value:4},responseText:{value:text},response:{value:this.responseType==='json'?JSON.parse(text):text}})
     for(const type of ['readystatechange','load','loadend'])this.dispatchEvent(new Event(type))
   }).catch(()=>this.dispatchEvent(new Event('error')))
 }
 const frame=Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,'src')
 Object.defineProperty(HTMLIFrameElement.prototype,'src',{...frame,set(v){
   const p=relative(v)
   if(p==='/gifts/preview')v=url('view.html?preview='+key+'&t='+Date.now())
   else if(p.startsWith('/gifts/demo/'))v=url(p+'/')+new URL(v,location.href).search
   else if(p.startsWith('/invites/preview/'))v=url(p+'/')+new URL(v,location.href).search
   frame.set.call(this,v)
 }})
 window.fetch=api
 function inject(page){
   document.open()
   document.write(page)
   document.close()
 }
 const mailbox='https://dilsecraft-gifts.index1276-netizen.workers.dev/replies/'
 const oaep={name:'RSA-OAEP',hash:'SHA-256'}
 window.saveDate=async card=>{
   const id=crypto.randomUUID()
   const keys=await crypto.subtle.generateKey({...oaep,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},false,['encrypt','decrypt'])
   const cfg={...card,inbox:id,replyKey:await crypto.subtle.exportKey('jwk',keys.publicKey)}
   const item={path:'/chalein',cfg,when:Date.now()}
   await put('inbox:'+id,keys.privateKey)
   await put('gift:'+id,item)
   await GiftShare.show(item)
 }
 async function receiveDate(cfg,portable){
   const res=await originalFetch(url('chalein/preview/index.html'))
   if(!res.ok)throw Error('Invite unavailable')
   const template=await res.text()
   const live=portable&&/^[a-f0-9-]{36}$/.test(cfg.inbox)&&!!cfg.replyKey
   const page=template.replace(/window\.__CHALEIN__ = .*?;<\/script>/,()=> 'window.__CHALEIN__ = '+safeJSON({mode:live?'live':'preview',card:cfg})+';</script>')
   display(live?page.replace('ch ch--preview','ch'):page,true)
   if(!live)return
   const frame=document.querySelector('iframe')
   window.addEventListener('message',async e=>{
     const msg=e.data,port=e.ports[0]
     if(e.source!==frame.contentWindow||!port||msg?.type!=='heartsy:reply'||!['yes','no'].includes(msg.kind))return
     try{
       const pub=await crypto.subtle.importKey('jwk',cfg.replyKey,oaep,false,['encrypt'])
       const aes=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt'])
       const iv=crypto.getRandomValues(new Uint8Array(12))
       const wrapped=await crypto.subtle.encrypt(oaep,pub,await crypto.subtle.exportKey('raw',aes))
       const data=new TextEncoder().encode(JSON.stringify({answer:msg.kind,when:String(msg.when).slice(0,100),note:String(msg.note).slice(0,600)}))
       const enc=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,data)
       const response=await originalFetch(mailbox+cfg.inbox,{method:'POST',credentials:'omit',body:new Blob([wrapped,iv,enc],{type:'application/octet-stream'})})
       port.postMessage(response.status===429?'limited':response.ok)
     }catch{port.postMessage(false)}
   })
 }
 function replyPanel(row,id){
   const status=document.createElement('p'),check=document.createElement('button')
   check.type='button';check.textContent='Check reply';check.style.cssText='margin:8px;border:1px solid #a82138;border-radius:22px;padding:11px 16px;background:white;color:#92213b;cursor:pointer'
   status.setAttribute('role','status');status.style.overflowWrap='anywhere';status.style.whiteSpace='pre-wrap';status.textContent='Check here for the latest reply to this invite.'
   check.onclick=async()=>{
     check.disabled=true;status.textContent='Checking…'
     try{
       const response=await originalFetch(mailbox+id,{cache:'no-store',credentials:'omit'})
       if(response.status===204){status.textContent='No reply yet. New replies can take a minute to appear.';return}
       if(!response.ok)throw Error()
       const a=new Uint8Array(await response.arrayBuffer())
       const raw=await crypto.subtle.decrypt(oaep,await load('inbox:'+id),a.slice(0,256))
       const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
       const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(256,268)},key,a.slice(268))
       const reply=JSON.parse(new TextDecoder().decode(plain))
       status.textContent=[reply.answer==='yes'?'Haan, chalo!':'Not this time',reply.when,reply.note].filter(Boolean).join('\n')
     }catch{status.textContent='Could not read the reply. Try again in the browser that created the invite.'}
     finally{check.disabled=false}
   }
   row.append(check,status)
 }
 async function view(){
   const id=args.get('gift')
   const portable=/^#gift[12]\./.test(location.hash)
   let item=portable?await GiftShare.read(location.hash):await load(id?'gift:'+id:'preview:'+args.get('preview'))
   if(!item){document.body.textContent='Open this gift in the browser where it was created.';return}
   const {cfg,path}=item
   if(path==='/chalein')return receiveDate(cfg,portable)
   if(typeof path!=='string'||!Object.hasOwn(CATALOG,path))throw Error('Unknown design')
   if(CATALOG[path]==='new-year')return display(NewYear.render(path,cfg),portable)
   if(path.startsWith('/petals/'))return display(Petals.render(path,cfg),portable)
   if(path.startsWith('/videos/')){
     display(StoryCards.render(path,cfg),portable)
     return
   }
   let page=await (await originalFetch(url(CATALOG[path]))).text()
   if(path.startsWith('/invites/')){
     const marker='window.__INVITE__=',start=page.indexOf(marker)+marker.length
     const end=page.indexOf(';</script>',start)
     if(start<marker.length||end===-1)throw Error('Invalid invitation template')
     const invite={preview:true,guest:cfg.to,details:cfg.details,photos:cfg.photos,captions:cfg.captions}
     display(page.slice(0,start)+safeJSON(invite)+page.slice(end),portable)
     return
   }
   const marker='window.__GIFT_CFG__=', start=page.indexOf(marker)
   if(start===-1){
     const doc=new DOMParser().parseFromString(page,'text/html')
     const info=cfg.lb_payload||{}
     const values={...info,to:cfg.to,from:cfg.from,title:info.title||[cfg.from,cfg.to].join(' & ')}
     doc.querySelectorAll('[data-lb]').forEach(el=>{if(values[el.dataset.lb])el.textContent=values[el.dataset.lb]})
     const pics=Object.values(info.photos||{})
     doc.querySelectorAll('[data-lb-slot]').forEach(el=>{if(pics[el.dataset.lbSlot])el.src=pics[el.dataset.lbSlot]})
     const chapters=[info.met,info.first,info.firstdate,...(info.memories||[]).map(m=>[m.t,m.n].join('\n')),info.love,info.quirks,info.jokes,info.promise,info.words].filter(Boolean)
     doc.querySelectorAll('.prose').forEach((el,i)=>{if(chapters[i])el.textContent=chapters[i]})
     doc.querySelectorAll('script').forEach(el=>{if(el.textContent.includes('sample.pdf'))el.remove()})
     const print=doc.getElementById('lbDl')
     if(print){print.hidden=false;print.textContent='Print / Save PDF';print.href='#';print.setAttribute('onclick','window.print();return false')}
     display('<!doctype html>'+doc.documentElement.outerHTML,portable)
     return
   }
   const i=start+marker.length, end=page.indexOf(';window.',i)
   const defaults=JSON.parse(page.slice(i,end))
   const payload={...defaults}
   for(const [k,v] of Object.entries(cfg))if(v!==''&&v!=null&&!k.startsWith('studio'))payload[k]=v
   if(cfg.ks)payload.ks={...defaults.ks,...cfg.ks}
   if(path.startsWith('/magazine/'))payload.ks.photos=cfg.ks?.ph||{}
   if(cfg.voice)payload.audio=cfg.voice
   if(cfg.song_custom){payload.song_url=cfg.song_custom;payload.song_uploaded=true}
   else if(cfg.song)payload.song_url=url('keepsake.mp3')
   display(page.slice(0,i)+safeJSON(payload)+page.slice(end),portable)
 }
 async function library(){
   const list=document.querySelector('main')
   const keys=(await store('getAllKeys')).filter(k=>k.startsWith('gift:'))
   if(!keys.length)list.append('No gifts saved in this browser yet.')
   const rows=[]
   for(const k of keys){
     const item=await load(k),id=k.slice(5)
     if(!item)continue
     const row=document.createElement('article'), title=document.createElement('b')
     title.textContent=(item.cfg.to||'Gift')+' · '+(item.path==='/chalein'?'Chalein · '+item.cfg.label:item.path.split('/').pop())
     row.append(title)
     for(const [text,link] of [['Open','view.html?gift='+id],['Edit',(item.path.includes('?')?item.path.replace('?','/?')+'&':item.path+'/?')+'studio=1&edit='+id]]){
       const a=document.createElement('a');a.href=url(link);a.textContent=text;row.append(a)
     }
     row.append(GiftShare.button(()=>item))
     if(item.path==='/chalein')replyPanel(row,id)
     rows.push({when:Number(item.when)||0,row})
   }
   rows.sort((a,b)=>b.when-a.when)
   list.append(...rows.map(entry=>entry.row))
 }
 async function boot(){
   window.shareSavedGift=href=>GiftShare.showFromURL(href,load)
   if(route==='/view.html'){
     window.addEventListener('hashchange',()=>location.reload())
     return view()
   }
   if(route==='/studio')return library()
   if(route.startsWith('/invites/')&&INVITES[route]){
     if(args.has('edit')){
       const item=await load('gift:'+args.get('edit'))
       if(item?.path===route+'?design='+args.get('design'))window.localEdit=item.cfg
     }
     const variants=INVITES[route]
     const selected=args.get('design')
     const file=Object.hasOwn(variants,selected)?variants[selected]:Object.values(variants)[0]
     inject(await (await originalFetch(url(file))).text())
     return
   }
   if(route==='/editor/new'){
     const path=args.get('path')
     location.replace(url(path?.startsWith('/gifts/')?path+'/?studio=1':'gifts/'));return
   }
   if(route.startsWith('/gifts/demo/')){
     const look=route.replace('/demo/','/')+(args.has('variety')?'/'+args.get('variety'):'')
     const file=CATALOG[look]||CATALOG[Object.keys(CATALOG).find(p=>p.startsWith(look+'/'))]
     if(!file)throw Error('No demo for this selection')
     inject(await (await originalFetch(url(file))).text());return
   }
   if(args.has('edit')){
     const item=await load('gift:'+args.get('edit'))
     if(item&&item.path===route){
       window.localEdit=item.cfg
       window.localEdit.studioPhotos=(item.cfg.photos||[]).map(path=>({path,url:path}))
     }
   }
   if(CATALOG[route]==='new-year')return NewYear.edit(route,window.localEdit)
   if(route==='/petals'||route.startsWith('/petals/'))return Petals.start(route,window.localEdit)
   if(Object.hasOwn(STORIES,route)){StoryCards.edit(route,window.localEdit);return}
   if(PAGE)inject(await (await originalFetch(url(PAGE))).text())
 }
 window.addEventListener('click',e=>{
   const a=e.target.closest('a[href]')
   if(!a)return
   const p=relative(a.href)
   if(/^\/(login|account|studio)(\/|$)/.test(p)){e.preventDefault();location.href=url('studio/')}
 },true)
 boot().catch(e=>{document.body.textContent='This preview could not open. '+e.message})
})()

