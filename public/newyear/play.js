(()=>{
 const {c,k,t}=window.nyData,$=id=>document.getElementById(id),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
 const canvas=$('sky'),ctx=canvas.getContext('2d'),dots=[],colors=['#ffce85','#ffeabb',t[6],'#fff8d0'],rand=Math.random
 const size=()=>{canvas.width=innerWidth;canvas.height=innerHeight}
 size();addEventListener('resize',size)
 const W=()=>canvas.width,H=()=>canvas.height
 let final=false,last=0,burstAt=0
 function burst(x=rand()*W(),y=(.1+rand()*.5)*H()){
  if(reduce)return
  const color=colors[Math.floor(rand()*4)]
  for(let j=0;j<72;j++){
   const a=j*2*Math.PI/72,s=(28+80*rand())*Math.min(1,W()/500)
   dots.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,age:0,color,life:1.1+rand()*.85})
  }
  if(dots.length>800)dots.splice(0,dots.length-800)
 }
 const sparks=Array.from({length:68},()=>[rand(),rand(),rand(),rand()])
 function draw(now){
  if(!reduce)requestAnimationFrame(draw)
  if(now-last<32&&!reduce)return
  const dt=Math.min(.08,(now-last)/1000);last=now
  ctx.clearRect(0,0,W(),H());ctx.globalCompositeOperation='lighter'
  for(const [x,y,z,r] of sparks){
   const u=x*W()+Math.sin(now*.00045+y*9)*14,v=((y+1-now*.000017*(z+1))%1+1)%1*H()
   ctx.globalAlpha=.5+.4*Math.sin(now*.002+100*r);ctx.fillStyle='#ffe59b'
   if(k==='lanterns'&&z>.7){
    const w=5+r*8;ctx.fillStyle='#ff8b31';ctx.shadowColor='#ff7333';ctx.shadowBlur=15;ctx.fillRect(u,v,w,w*1.3);ctx.shadowBlur=0;ctx.fillStyle='#ffdc98';ctx.fillRect(u+w/4,v+w/2,w/2,w*.7)
   }else{ctx.beginPath();ctx.arc(u,v,.4+z*1.4,0,Math.PI*2);ctx.fill()}
  }
  if(final&&now>burstAt){burst();burstAt=now+770}
  for(let i=dots.length-1;i>=0;i--){
   const d=dots[i];d.age+=dt
   if(d.age>d.life){dots.splice(i,1);continue}
   ctx.strokeStyle=d.color;ctx.lineWidth=1.65;ctx.globalAlpha=1-d.age/d.life
   ctx.beginPath();ctx.moveTo(d.x,d.y);d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=46*dt;ctx.lineTo(d.x,d.y);ctx.stroke()
  }
 }
 draw(0)
 const box=$('reveal'),actions=$('actions'),tune=$('tune')
 const text=x=>String(x||'').replace(/[&<>"']/g,l=>'&#'+l.charCodeAt(0)+';')
 const to=text(c.to||'you'),from=text(c.from||'someone who loves you')
 const lines=Array.isArray(c.lines)&&c.lines.length?c.lines.slice(0,6):t[7]
 let sculpture=null,version=0
 function reset(){
  version++;final=false
  sculpture?.stop();sculpture=null
  box.replaceChildren();actions.replaceChildren();window.scrollTo(0,0)
 }
 function next(label,fn,hint=''){
  actions.innerHTML='<button id="action">'+text(label)+'　→</button><p>'+text(hint)+'</p>'
  $('action').onclick=fn
 }
 $('sound').onclick=async()=>{
  try{if(tune.paused){tune.volume=.42;await tune.play()}else tune.pause()}catch{$('sound').textContent='×'}
  $('sound').setAttribute('aria-pressed',String(!tune.paused));$('sound').setAttribute('aria-label',tune.paused?'Play music':'Pause music')
 }
 $('restart').onclick=begin
 function begin(){
  reset()
  box.innerHTML='<small>'+t[1]+'</small><h1>'+t[0]+'</h1><div id="object"></div><p>For '+to+', with love from '+from+'</p>'
  try{sculpture=keepsake($('object'),k,reduce)}
  catch{$('object').innerHTML='<div class="alt">'+({midnight:'◷',lanterns:'🏮',stars:'✧'})[k]+'</div>'}
  next(t[2],open,sculpture?'Drag to turn  ·  Tap ♫ for music':'Tap ♫ for music')
 }
 function open(){
  if(reduce){memory(0);return}
  const id=version,start=performance.now(),duration=k==='midnight'?3000:1750
  actions.innerHTML='<p>'+t[3]+'…</p>'
  if(k!=='midnight')$('object').classList.add(k==='lanterns'?'fly':'flash')
  const count=document.createElement('div');count.className='count';$('object').append(count)
  function frame(now){
   if(id!==version)return
   const a=Math.min(1,(now-start)/duration)
   sculpture?.turn(a*a*(3-2*a))
   if(k==='midnight')count.textContent=String(Math.max(1,Math.ceil((1-a)*3)))
   if(a<1)requestAnimationFrame(frame)
   else{burst(.28*W(),.3*H());burst(.7*W(),.41*H());memory(0)}
  }
  requestAnimationFrame(frame)
 }
 function memory(i){
  reset()
  const photo=c.photos?.[i],label=k==='stars'?'Star':k==='midnight'?'Memory':'Wish'
  const points=lines.map((_,j)=>[24+300*j/Math.max(1,lines.length-1),[64,22,82,30,58,19][j]])
  const map=k==='stars'?'<svg id="map" viewBox="0 0 348 106"><path d="M'+points.slice(0,i+1).map(p=>p.join(' ')).join(' L')+'"/>'+points.map(([x,y],j)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(j===i?7:j<i?4:2)+'"/>').join('')+'</svg>':''
  box.innerHTML='<small>'+label+' 0'+(i+1)+'　/　0'+lines.length+'</small><h2>'+t[4]+'</h2>'+map+
   (photo&&/^data:image\/(webp|jpeg|png);base64,/.test(photo)?'<div class="photo"><img alt="Memory '+(i+1)+'" src="'+text(photo)+'">':'<div class="inset"><b>'+(['✦','✧','♡','✴','✦','♡'][i])+'</b>')+
   '<p>'+text(lines[i]||t[7][i%3])+'</p></div><div id="marks">'+lines.map((_,j)=>'<button aria-label="'+label+' '+(j+1)+'" class="'+(j<=i?'lit':'')+'">✦</button>').join('')+'</div>'
  Array.from($('marks').children).forEach((b,j)=>b.onclick=()=>memory(j))
  next(i===lines.length-1?'Open my letter':k==='lanterns'?'Release this wish':k==='stars'?'Light the next star':'Next memory',()=>{
   const follow=()=>i+1<lines.length?memory(i+1):letter()
   if(k==='lanterns'&&!reduce){
    const id=version
    $('action').disabled=true
    box.querySelector('.photo,.inset').animate([{opacity:1},{transform:'translateY(-55vh) scale(.35)',opacity:0}],{duration:720,easing:'ease-in',fill:'forwards'}).onfinish=()=>{if(version===id)follow()}
   }else follow()
   burst(.5*W(),.39*H())
  })
 }
 function letter(){
  reset()
  box.innerHTML='<div class="letter"><small>✦　'+t[5]+'　✦</small><h2>Dear '+to+',</h2><p>'+text(c.note||'May this year be full of good surprises.')+'</p><i>With love, '+from+'</i></div>'
  next('Welcome 2027',celebrate)
 }
 function celebrate(){
  reset();final=true
  box.innerHTML='<small>✦　A brand new beginning　✦</small><h1>Happy New Year,<br>'+to+'!</h1><p>2027</p>'
  burst(W()*.3,H()*.2);burst(W()*.7,H()*.4)
  next('Replay',begin,'Tap anywhere for fireworks')
 }
 document.addEventListener('pointerdown',e=>{if(final&&!e.target.closest('button'))burst(e.clientX,e.clientY)})
 begin()
})()

