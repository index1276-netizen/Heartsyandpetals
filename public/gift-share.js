// Portable snapshots. The fragment stays client-side on the gift site.
(() => {
 const base='https://index1276-netizen.github.io/dilsecraft-studio/view.html'
 const encode=buf=>{
   let text=''
   for(let i=0;i<buf.length;i+=8192)text+=String.fromCharCode(...buf.subarray(i,i+8192))
   return btoa(text).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 }
 const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 async function compress(data){
   const blob=new Blob([JSON.stringify(data)])
   const stream=blob.stream().pipeThrough(new CompressionStream('gzip'))
   return new Uint8Array(await new Response(stream).arrayBuffer())
 }
 async function unpack(bytes){
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
   const parts=[]
   let length=0
   for(;;){
     const {done,value}=await stream.read()
     if(done)break
     length+=value.byteLength
     if(length>25000000){await stream.cancel();throw Error('Gift is too large.')}
     parts.push(value)
   }
   return JSON.parse(await new Blob(parts).text(),(k,v)=>{
     if(['__proto__','constructor','prototype'].includes(k))return
     if(typeof v==='string' && /^\s*(javascript|vbscript|file|blob|data):/i.test(v) && !/^data:image\/(webp|jpeg|png|gif|avif);base64,[a-zA-Z0-9+/=]+$/.test(v))return ''
     return v
   })
 }
 function keep(path,cfg){
   const out={}
   const prefix={'surprise':'bsurprise','handmade':'handmade','box':'bbox','party':'bparty','teddy':'bteddy','wonderland':'bwonder','countdown':'bcount','dreamy':'bdreamy','midnight':'bmidnight','kingdom':'bkingdom'}[path.split('/').pop()]
   for(const [k,v] of Object.entries(cfg)){
     if(/^(studio|buyer|payment|csrf|token|_)/i.test(k)||v==null||v==='')continue
     if(path.startsWith('/gifts/birthday/')&&k.endsWith('_payload')&&prefix&&k!==prefix+'_payload')continue
     if(k==='lb_payload'&&typeof v==='object'){
       out[k]={...v};delete out[k].email;continue
     }
     out[k]=v
   }
   return out
 }
 async function snapshot(item){
   const media=[],map=new Map()
   const json=JSON.stringify({path:item.path,cfg:keep(item.path,item.cfg)},(k,v)=>{
     if(typeof v==='string'&&/^(data:image\/|\/local-media\/|\/dilsecraft-studio\/samples\/)/.test(v)){
       if(!map.has(v)){map.set(v,media.length);media.push(v)}
       return {__photoRef:map.get(v)}
     }
     if(typeof v==='string'&&/^data:(audio|video|application)\//i.test(v))throw Error('Remove the uploaded audio before creating a portable link.')
     return v
   })
   const images=[]
   for(const src of media){
     const im=new Image()
     im.src=src
     await im.decode()
     images.push(im)
   }
   return {item:JSON.parse(json),images}
 }
 function shrink(im,side,q){
   const canvas=document.createElement('canvas')
   const scale=Math.min(1,side/Math.max(im.naturalWidth,im.naturalHeight))
   canvas.width=Math.max(1,Math.round(im.naturalWidth*scale))
   canvas.height=Math.max(1,Math.round(im.naturalHeight*scale))
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,canvas.width,canvas.height)
   const result=canvas.toDataURL('image/webp',q)
   return result.startsWith('data:image/webp')?result:canvas.toDataURL('image/jpeg',q)
 }
 async function pack(item){
   const {item:gift,images}=await snapshot(item)
   for(const size of [800,600,480,360,280,210,164,128,96,76,56]){
     const payload={gift,photos:images.map(i=>shrink(i,size,size>=360?.68:.5))}
     const bytes=await compress(payload)
     if(bytes.length<17000)return base+'#gift1.'+encode(bytes)
     if(!images.length)break
   }
   throw Error('This gift is too large for a portable link. Try fewer photos or a shorter message.')
 }
 async function read(hash){
   if(hash.length>50000||!/^#gift1\.[\w-]+$/.test(hash))throw Error('The gift link is incomplete. Ask for the full link.')
   const {gift,photos}=await unpack(decode(hash.slice(7)))
   if(!gift||!Array.isArray(photos)||photos.length>100)throw Error('Invalid gift.')
   return JSON.parse(JSON.stringify(gift),(k,v)=>v&&typeof v==='object'&&Number.isInteger(v.__photoRef)?photos[v.__photoRef]||'':v)
 }
 const btn=(text,action)=>{
   const b=document.createElement('button');b.type='button';b.textContent=text
   b.style.cssText='font:600 14px system-ui;border:0;background:#a82138;color:white;padding:12px 18px;border-radius:24px;cursor:pointer'
   b.onclick=action
   return b
 }
 async function show(item){
   const d=document.createElement('dialog')
   d.style.cssText='background:#fffaf3;color:#392527;padding:25px;border:1px solid #eacbc6;border-radius:24px;max-width:min(420px,92vw);width:100%;margin:auto;font:15px/1.5 system-ui;box-shadow:0 20px 90px #29001a45'
   d.innerHTML='<button style="float:right;border:none;cursor:pointer;background:none;font-size:20px;color:inherit" aria-label="Close">×</button><h2 style="font:30px Georgia;margin:0 0 12px">Send your gift</h2><p role="status">Preparing your gift…</p><div style="display:flex;gap:8px;flex-wrap:wrap"></div>'
   d.querySelector('button').onclick=()=>d.close()
   d.onclose=()=>d.remove();document.body.append(d);d.showModal()
   const status=d.querySelector('p'),actions=d.querySelector('div')
   try{
     const link=await pack(item)
     status.textContent='Anyone with the full link can open this copy without signing in. It includes compressed photos and text. Send it only to people you trust.'
     const manual=()=>{const field=document.createElement('textarea');field.readOnly=true;field.value=link;field.style.width='100%';d.append(field);field.select()}
     const copy=async()=>{try{await navigator.clipboard.writeText(link);return true}catch{return false}}
     const whatsapp=btn('WhatsApp',async()=>{
       if(link.length<1800){window.open('https://wa.me/?text='+encodeURIComponent(link),'_blank','noopener');return}
       if(navigator.share){try{await navigator.share({text:link});return}catch(e){if(e.name==='AbortError')return}}
       if(!await copy()){manual();return}
       status.textContent='Copied. Paste the entire link into your WhatsApp chat. Longer links can take a moment to appear.'
       const a=document.createElement('a');a.href='https://web.whatsapp.com/';a.target='_blank';a.rel='noopener';a.textContent='Open WhatsApp Web ↗';status.append(' ',a)
     })
     whatsapp.style.background='#117c50'
     const copyBtn=btn('Copy link',async()=>{if(await copy())copyBtn.textContent='Copied ✓';else manual()})
     actions.append(whatsapp,copyBtn,btn('Preview',()=>window.open(link,'_blank','noopener,noreferrer')))
   }catch(err){status.textContent=err.message}
 }
 async function showFromURL(href,load){
   const id=new URL(href,location.href).searchParams.get('gift')
   await show(await load('gift:'+id))
 }
 window.GiftShare={show,read,showFromURL,button:get=>btn('Share gift',async()=>show(await get()))}
})()
