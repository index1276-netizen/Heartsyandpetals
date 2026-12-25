(() => {
  const tab = crypto.randomUUID()
  const api = window.fetch.bind(window)
  const edit = new URLSearchParams(location.search).get('edit')
  if(new URLSearchParams(location.search).has('studio'))window.__EDITOR__={saved:true,details:location.pathname,login:'/studio'}
  const restored=window.localEdit
  window.localRestoreState=state=>{
    if(!restored)return
    for(const key of ['theme','variety','song','sig','peaks','gender','advanced']){
      if(key in state && key in restored)state[key]=restored[key]
    }
    if(restored.voice)state.voicePath=state.voiceUrl=restored.voice
    if(restored.hero_photo)state.hero={path:restored.hero_photo,url:restored.hero_photo}
    if(restored.photo_placements)state.placements=restored.photo_placements
    state.photos=(restored.studioPhotos||[]).map((p,i)=>({...p,caption:restored.photo_captions?.[i]||''}))
  }
  function snapshot(){
    const values={}
    for(const el of document.querySelectorAll('#giftBuilder input[id],#giftBuilder textarea[id],#giftBuilder select[id],#giftTo,#giftFrom,#lbTo,#lbFrom')){
      if(!/^(text|number|date|textarea|select-one|checkbox|radio|range|color)$/.test(el.type)||/buyer|email|phone|pass|lock|coupon|pin|search|otp/i.test(el.id)||el.closest('#buyBox'))continue
      values[el.id]=el.type==='checkbox'||el.type==='radio'?el.checked:el.value
    }
    return values
  }
  function localURL(value) {
    const u = new URL(value, location.href)
    if (u.origin===location.origin && /^\/gifts\/(preview|upload-|remove-|restore-draft)/.test(u.pathname)) u.searchParams.set('studio',tab)
    if(u.searchParams.has('studio'))u.searchParams.set('page',location.pathname)
    return u.href
  }
  // The photo progress bar uses XHR while removal uses fetch. Both need the same draft.
  const xhrOpen=XMLHttpRequest.prototype.open
  XMLHttpRequest.prototype.open=function(method,url,...args){
    return xhrOpen.call(this,method,localURL(url),...args)
  }
  let queue=Promise.resolve()
  window.fetch = (url, options) => {
    if(typeof url!=='string')return api(url,options)
    const target=localURL(url)
    if(new URL(target).pathname==='/gifts/preview' && options?.body instanceof FormData){
      options.body.set('studioFields',JSON.stringify(snapshot()))
      const pending=queue.then(()=>api(target,options))
      queue=pending.catch(()=>{})
      return pending
    }
    return api(target,options)
  }
  const prop = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,'src')
  Object.defineProperty(HTMLIFrameElement.prototype,'src',{...prop,set(v){prop.set.call(this,localURL(v))}})
  function notice(text,url) {
    const dialog=document.createElement('dialog')
    dialog.style.cssText='border:1px solid #e6c8bd;background:#fffaf1;color:#352226;border-radius:24px;padding:28px;width:min(400px,90vw);margin:auto;font:16px/1.55 system-ui;box-shadow:0 20px 100px #3212'
    dialog.innerHTML='<form method="dialog"><button style="float:right;border:none;background:none;cursor:pointer">✕</button></form><strong style="font:600 28px Georgia">Heartsyandpetals</strong><p></p><div style="display:flex;gap:12px;flex-wrap:wrap"><a href="/studio">My gifts</a></div>'
    dialog.querySelector('p').textContent=text
    if(url){
      const link=document.createElement('a'), copy=document.createElement('button')
      link.href=url;link.textContent='Open gift ↗';link.target='_blank'
      copy.textContent='Copy link'
      copy.onclick=async()=>{try{await navigator.clipboard.writeText(link.href);copy.textContent='Copied ✓'}catch{dialog.querySelector('p').textContent=link.href}}
      dialog.querySelector('div').prepend(link,copy)
      if(window.shareSavedGift){
        copy.textContent='Share gift'
        copy.onclick=()=>window.shareSavedGift(link.href)
      }
    }
    dialog.querySelectorAll('div>*').forEach(e=>e.style.cssText='color:white;background:#a82138;padding:10px 14px;border:none;border-radius:35px;cursor:pointer;font:600 14px system-ui')
    document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal()
  }
  async function save(){
    try{
      const cfg=window.localConfig()
      if(!cfg.to?.trim())return notice('Enter the recipient’s name first.')
      cfg.studioFields=snapshot()
      const result=await (await api('/local-save?page='+encodeURIComponent(location.pathname),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cfg)})).json()
      notice(result.error||'Saved on this PC. Your gift link works here while the local server is running.',result.url)
    }catch(e){notice('This editor could not save the gift. '+e.message)}
  }
  window.addEventListener('click',e=>{
    const btn=e.target.closest('button,a')
    if(!btn)return
    if(window.shareSavedGift && btn.matches('#invPay,[data-dsb-pay],#storySave')){
      e.preventDefault();e.stopImmediatePropagation();save();return
    }
    if(btn.id==='buyBtn'||btn.id==='localSave'||btn.querySelector('#gsPbGoTxt')){
      e.preventDefault();e.stopImmediatePropagation()
      if(window.localConfig)save();else notice('Online checkout is unavailable in this local copy.')
    }
  },true)
  window.addEventListener('load',async()=>{
    const buy=document.querySelector('#buyBtn')
    if(!buy||!window.localConfig)return
    const extra=document.createElement('button')
    extra.type='button';extra.id='localSave';extra.className=buy.className
    extra.textContent='♡  Save gift on this PC';extra.style.marginTop='10px'
    buy.after(extra)
    const style=document.createElement('style')
    style.textContent='.gs-pb-using,.gs-pb-amt,#gsPbGoTxt{display:none!important}.gs-pb-go:before{content:"Save locally · No payment"}.gs-co .gs-pb-go{margin:auto}#localSave{width:100%}'
    document.head.append(style)
    if(!edit||!restored)return
    if(restored.ks?.relation)document.querySelector('button[data-rel="'+CSS.escape(restored.ks.relation)+'"]')?.click()
    const input={giftTo:restored.to,giftFrom:restored.from,lbTo:restored.to,lbFrom:restored.from,...restored.studioFields}
    for(const [id,value] of Object.entries(input)){
      const el=document.getElementById(id)
      if(!el||value==null||el.type==='file'||el.closest('#buyBox'))continue
      if((typeof value==='boolean'?el.checked:el.value)===value)continue
      if(typeof value==='boolean')el.checked=value
      else el.value=value
      el.dispatchEvent(new Event('input',{bubbles:true}))
      el.dispatchEvent(new Event('change',{bubbles:true}))
    }
    const fd=new FormData()
    fd.set('photos',JSON.stringify(restored.photos||[]))
    await fetch('/gifts/restore-draft',{method:'POST',body:fd})
    window.DilSeReloadPreview?.()
  })
})()
