const origin='https://index1276-netizen.github.io'
const limit=4*1024*1024
export default {
 async fetch(req,env){
   const headers={
     'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
     'Access-Control-Allow-Headers':'Content-Type','Content-Type':'application/octet-stream',
     'X-Content-Type-Options':'nosniff','Cache-Control':'no-store',
     'Content-Security-Policy':"default-src 'none'; sandbox"
   }
   const send=(status,data=null)=>new Response(data,{status,headers})
   if(req.headers.get('Origin')!==origin)return send(403)
   if(req.method==='OPTIONS')return send(204)
   const path=new URL(req.url).pathname
   // Individual invite mailboxes hold encrypted messages only.
   const reply=/^\/replies\/([a-f0-9-]{36})$/.exec(path)
   if(reply&&req.method==='GET'){
     const bytes=await env.GIFTS.get('reply:'+reply[1],{type:'arrayBuffer',cacheTtl:30})
     return bytes?send(200,bytes):send(204)
   }
   if(req.method==='POST'&&(path==='/gifts'||reply)){
     if(req.headers.get('Content-Type')!=='application/octet-stream')return send(415)
     const length=Number(req.headers.get('Content-Length'))
     if(!Number.isInteger(length)||length<30||length>(reply?8192:limit))return send(413)
     const {success}=await env.RATE.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})
     if(!success)return send(429)
     const body=await req.arrayBuffer()
     if(body.byteLength!==length)return send(400)
     if(reply){
       await env.GIFTS.put('reply:'+reply[1],body,{expirationTtl:2592000})
       return send(204)
     }
     const id=crypto.randomUUID()
     await env.GIFTS.put(id,body,{expirationTtl:2592000})
     return send(201,id)
   }
   if(req.method==='GET'&&/^\/gifts\/[a-f0-9-]{36}$/.test(path)){
     const data=await env.GIFTS.get(path.slice(7),{type:'arrayBuffer',cacheTtl:30})
     return data?send(200,data):send(404)
   }
   return send(404)
 }
}
