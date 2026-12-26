// Hand-built objects in front of the three painted environments.
function keepsake(stage,theme,reduce){
 const T=window.THREE,pi=Math.PI,turn=2*pi
 if(!T)throw Error('No WebGL library')
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.setSize(360,360,false)
 renderer.outputEncoding=T.sRGBEncoding
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.1,50),obj=new T.Group()
 cam.position.z=5.85;scene.add(obj)
 scene.add(new T.HemisphereLight(0xfff7e2,0xd67866,1.15))
 const lamps=[[0xffeec3,1.4,3,5,4],[0xaadfff,1.1,-4,0,1],[0xffbe52,2,1,-4,-4]]
 lamps.forEach(([c,i,...pos])=>{let l=new T.DirectionalLight(c,i);l.position.set(...pos);scene.add(l)})
 function add(geo,mat,parent=obj,x=0,y=0,z=0){
  let m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
 }
 const gold=new T.MeshPhongMaterial({color:0xe9a742,specular:0xfff3cc,shininess:36})
 const bright=new T.MeshBasicMaterial({color:0xffebac})
 const navy=new T.MeshPhongMaterial({color:0x0c2148,specular:0x864823})
 const ring=(r,w,z=0,m=gold,g=obj)=>add(new T.TorusGeometry(r,w,12,80),m,g,0,0,z)
 const orb=(r,m,g,x,y,z)=>add(new T.SphereGeometry(r,22,16),m,g,x,y,z)
 function pole(a,b,r,m=gold,parent=obj){
  const v=new T.Vector3(...a),u=new T.Vector3(...b),dir=u.clone().sub(v),p=add(new T.CylinderGeometry(r,r,dir.length,10),m,parent)
  p.position.copy(v.lerp(u,.5));p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return p
 }
 let run=()=>{}
 if(theme==='midnight'){
  const disc=add(new T.CylinderGeometry(1.12,1.12,.21,80),navy);disc.rotation.x=pi/2
  ring(1.14,.075,.04);ring(1.03,.024,.13);ring(.73,.01,.12);ring(.12,.023,.18)
  const loop=ring(.165,.039);loop.position.y=1.37
  add(new T.CylinderGeometry(.11,.14,.18,12),gold,obj,0,1.21,0)
  const c=document.createElement('canvas');c.width=c.height=768
  const x=c.getContext('2d');x.translate(384,384)
  x.textAlign='center';x.textBaseline='middle';x.font='bold 54px Georgia';x.fillStyle='#ffe6ad'
  for(let i=0;i<60;i++){
   x.save();x.rotate(turn*i/60);x.fillRect(-2,-378,4,i%5===0?26:11)
   if(i%5===0)x.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5],0,-310)
   x.restore()
  }
  x.font='34px Georgia';x.fillText('2 0 2 7',0,152);x.fillText('✦',0,-155)
  const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding
  add(new T.PlaneGeometry(2.04,2.04),new T.MeshBasicMaterial({map:tex,transparent:true}),obj,0,0,.135)
  const hands=[.62,.89].map((h,i)=>{
    const g=new T.Group();obj.add(g);g.position.z=.18+.045*i
    pole([0,-.12,0],[0,h,0],i?.014:.026,bright,g)
    add(new T.OctahedronGeometry(.07),gold,g,0,h*.71,0).scale.y=2.6;return g
  })
  orb(.085,gold,obj,0,0,.27)
  run=(s,a)=>{hands[0].rotation.z=.38*(1-a);hands[1].rotation.z=(.94+turn)*(1-a)+.014*Math.sin(3*s)}
 }else if(theme==='lanterns'){
  const shape=[],profile=y=>.62+.29*Math.cos(y*1.76)
  for(let i=0;i<=30;i++){
   let y=(i/30-.5)*1.68;shape.push(new T.Vector2(profile(y)+.014*(i%2),y))
  }
  const paper=new T.MeshPhongMaterial({color:0xf35829,emissive:0xab2a02,side:T.DoubleSide})
  add(new T.LatheGeometry(shape,48),paper)
  const shade=new T.MeshPhongMaterial({color:0x7b1e1d,emissive:0x5e0e04})
  for(let j=0;j<12;j++){
   let theta=turn*j/12,points=shape.map(v=>new T.Vector3(v.x*Math.cos(theta),v.y,v.x*Math.sin(theta)))
   add(new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.009,6,false),gold)
  }
  for(let y of [-.85,.85]){
   add(new T.CylinderGeometry(.68,.68,.12,48),shade,obj,0,y,0)
   for(let d of [-.06,.06]){let band=ring(.68,.026);band.rotation.x=pi/2;band.position.y=y+d}
  }
  orb(.15,gold,obj,0,-.97,0)
  for(let k=-4;k<=4;k++)pole([0,-1,0],[k*.037,-1.42+.03*Math.abs(k),0],.016,k%2?gold:shade)
  const glow=orb(.62,bright,obj,0,0,0);glow.scale.y=1.5
  const emblem=ring(.315,.025,.926);emblem.scale.y=1.18
  add(new T.OctahedronGeometry(.17),bright,obj,0,0,.96).scale.y=1.55
  run=(s,a)=>{paper.emissive.setRGB(.52+.09*Math.cos(4*s)+.35*a,.055+.2*a,.005);obj.rotation.z=.085*Math.sin(s*1.4)}
 }else{
  const core=add(new T.IcosahedronGeometry(.37,0),new T.MeshPhongMaterial({color:0x8cfff2,emissive:0x12898a,flatShading:true}))
  const paths=[.65,1,1.31].map((r,i)=>{
    let g=new T.Group();obj.add(g);ring(r,.023,0,gold,g)
    const planet=orb([.12,.14,.095][i],i===1?gold:bright,g,r,0,0)
    if(i===1){let hoop=ring(.24,.02,0,bright,planet);hoop.rotation.x=1.25}
    orb(.057,bright,g,-r,0,0)
    g.rotation.x=[.45,1.2,-.87][i];g.rotation.y=[.83,-.3,.45][i]
    return g
  })
  run=(s,a)=>{paths.forEach((g,i)=>{g.rotation.z=s*(.68-i*.12)+i*2+a*turn;g.rotation.y+=0});core.rotation.y=s;core.rotation.x=.55*s}
 }
 stage.replaceChildren(renderer.domElement)
 let drag=0,last=null,progress=0,t0=performance.now(),stamp=0,raf
 const draw=now=>{
  if(!stage.isConnected)return
  if(!reduce)raf=requestAnimationFrame(draw)
  if(!reduce&&now-stamp<32)return
  stamp=now
  const t=reduce?0:(now-t0)/1000
  obj.rotation.y=.23*Math.sin(t*.9)+drag
  obj.rotation.x=.12*Math.cos(t*.7)
  obj.position.y=.052*Math.cos(t*1.6)
  run(t,progress);renderer.render(scene,cam)
 }
 stage.onpointerdown=e=>{last=e.clientX;stage.setPointerCapture(e.pointerId)}
 stage.onpointermove=e=>{if(last==null)return;drag+=(e.clientX-last)*.016;last=e.clientX;if(reduce)draw(performance.now())}
 stage.onpointerup=stage.onpointercancel=()=>{last=null}
 draw(performance.now())
 return {turn(a){progress=a;if(reduce)draw(performance.now())},stop(){cancelAnimationFrame(raf);renderer.dispose();renderer.forceContextLoss()}}
}

