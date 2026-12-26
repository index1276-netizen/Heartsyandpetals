"""Build the independent browser-only GitHub Pages edition."""
from pathlib import Path
import os,json,re,shutil
from branding import brand,mobile
import new_year
root=Path(__file__).resolve().parent
out=Path(os.environ.get('SITE_DIR',root/'_site'))
out.mkdir(parents=True,exist_ok=True)
prefix='/Heartsyandpetals'
routes=json.loads((root/'routes.json').read_text('utf8'))
cat={u.replace('/demo/','/').replace('?variety=','/'):p for u,p in routes.items() if '/demo/' in u}
stories=json.loads((root/'stories.json').read_text('utf8'))
petals=['/petals/'+slug for slug in re.findall(r"^ '([a-z-]+)':\[",(root/'public/petals.js').read_text('utf8'),re.M)]
assert len(petals)==12,petals
cat.update({path:'petals' for path in petals})
winter=[new_year.route(k) for k in new_year.designs]
cat.update({path:'new-year' for path in winter})
invites={}
for u,p in routes.items():
 if u.startswith('/invites/') and '?design=' in u:
  path,design=u.split('?design=')
  invites.setdefault(path,{})[design]=p
  if '/preview/' in path:cat[u.replace('/preview/','/')]=p
 if u.startswith('/magazine/') and u.endswith('/sample'):cat[u[:-7]]=p
cat.update({path:'story' for path in stories})
shutil.copytree(root/'public',out,dirs_exist_ok=True)
def save(path,content):
 p=out/path
 p.parent.mkdir(parents=True,exist_ok=True)
 p.write_text(content,'utf8')
def rebase(s):
 s=s.replace(r'https:\/\/dilsecraft.com','').replace('https://dilsecraft.com/','/')
 s=re.sub(r'/m/\d+/[0-9a-f]{64}/([\w-]+)',r'/samples/\1.webp',s)
 s=re.sub(r'''(?<=[("'=\s])/(assets/|uploads/|vendor/|local-fonts/|samples/|keepsake\.mp3|local\.js|images/|fonts/)''',prefix+r'/\1',s)
 s=s.replace(r'\/assets\/',prefix+r'\/assets\/')
 return s
def links(s):
 def adjust(m):
  u=m[2]
  if u.startswith(prefix+'/') or u.startswith('//'):return m[0]
  if u.startswith(('/account','/login')):u='/studio/'
  return m[1]+prefix+u
 return re.sub(r'''((?:href|data-demo|data-editor|src)=["'])(/[^"']*)''',adjust,s)
shield="""<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://dilsecraft-gifts.index1276-netizen.workers.dev blob: data:; form-action 'none'; base-uri 'self'">
"""
demo="""<style>#demoTag{position:fixed;bottom:3px;right:7px;z-index:2147483646;font:11px system-ui;background:#fff9ee;color:#81223b;padding:3px 8px;border-radius:10px;box-shadow:0 1px 5px #3012;text-decoration:none}
.gs-go-p,.gs-dock-p,.gs-co-body,.gs-co-head,#buyBox,.gs-pb-using,.gs-pb-amt,#gsPbGoTxt,.gs-co-foot,.gs-paybar,.gs-co,#swFab,#dsb,.dsb,#buyerName,#buyerEmail,#buyerPhone{display:none!important}</style>
<a id="demoTag" href="/Heartsyandpetals/studio/">Heartsyandpetals · My gifts</a>"""
def shell(page='',body=''):
 return '<!doctype html><html><head><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1">'+shield+'<title>Heartsyandpetals · A gift for you</title></head><body style="background:#fff9ef">'+body+'<script>const PAGE='+json.dumps(page)+'</script><script src="'+prefix+'/gift-share.js?v=12"></script><script src="'+prefix+'/newyear/midnight.js?v=11"></script><script src="'+prefix+'/petals.js?v=11"></script><script src="'+prefix+'/story-cards.js?v=11"></script><script src="'+prefix+'/pages-runtime.js?v=12"></script></body></html>'
for p in [*out.rglob('*.css'),*out.rglob('*.js')]:
 s=p.read_text('utf8',errors='ignore')
 t=brand(rebase(s))
 if p.name=='gift-studio.js':t=t.replace('Saved to account','Browser storage').replace('Create this gift','Save gift')
 if t!=s:p.write_text(t,'utf8')
for u,p in routes.items():
 s=brand(links(rebase(new_year.transform(u,(root/p).read_text('utf8'))))).replace("</head>",mobile+"</head>",1)
 s=re.sub('<head[^>]*>',lambda m:m[0]+shield,s,count=1,flags=re.I)
 demoPage='/demo/' in u or '/preview/' in u or u.endswith(('/sample','/studio'))
 if u.startswith('/invites/') and not demoPage:
  s=s.replace('</head>','<style>fieldset:has(#buyerName),.inv-coupon,.inv-fine:not(.inv-live),#invPayLabel,#scFab{display:none!important}#invPay:after{content:"Save & share invitation"}</style></head>')
  s=s.replace('type="submit" id="invPay"','type="button" id="invPay"')
 if u.startswith('/magazine/') and not demoPage:
  s=s.replace('</head>','<style>.dsb-dock-p,.dsb-pay{display:none!important}</style></head>')
 if not demoPage:
  s=re.sub(r'(<body\b[^>]*>)',lambda m:m[0]+demo,s,count=1)
  s=re.sub(r'<input\b[^>]*\bid="buyer(?:Name|Phone|Email)"[^>]*>',lambda m:m[0].replace('<input','<input disabled hidden autocomplete="off"'),s)
  s=s.replace('>Sign in<','>My gifts<')
  s=s.replace('>Pay now<','>Save in browser<')
  s=s.replace('>Pay when you are ready.<','>Saved in your browser.<')
 if u in ('/','/gifts'):
  promo='<a href="'+prefix+'/petals/" style="display:block;text-align:center;padding:12px 14px;font:600 14px/1.45 system-ui;background:#70243a;color:#fffaf2;text-decoration:none">♡　Paper Hearts　·　12 new designs　→</a>'
  s=re.sub(r'(<main\b[^>]*>)',lambda m:m[0]+promo,s,count=1)
 save(p,s)
 dest=u.split('?')[0].strip('/')
 save((dest+'/' if dest else '')+'index.html',shell('' if '/demo/' in u else p))
for route in [*stories, *petals, *winter, '/petals']:save(route.strip('/')+'/index.html',shell())
save('gifts/new-year/index.html','<meta http-equiv="refresh" content="0;url=../../#new-year">')
save('editor/new/index.html',shell())
save('view.html',shell())
save('studio/index.html',shell(body="""<style>body{max-width:800px;margin:6vh auto;padding:24px;font:16px/1.6 system-ui;color:#44232d}a{color:#9f2842;margin-right:14px}h1{font:48px Georgia}article{margin:14px 0;padding:20px;background:#fff;border-radius:16px}b{display:block}</style><main><a href="../">♡ Home</a><a href="../gifts/">Gift shop</a><a href="../#new-year">New Year</a><a href="../chalein/">Date invites</a><a href="../petals/">Paper Hearts</a><a href="../invites/">Invites</a><a href="../magazine/">Magazines</a><a href="../videos/all/">Stories</a><h1>My gifts</h1><p>Independent demo. Originals stay on this device. Use Share gift to make a copy anyone with the link can open. Clearing browser storage removes them. No payments or account needed.</p></main>"""))
js=(root/'public/local.js').read_text('utf8')
js=js.replace("const tab = crypto.randomUUID()","const tab = window.pageTab || crypto.randomUUID()").replace("if(btn.id==='buyBtn'","if(btn.matches('.gs-go,.gs-dock-go,#lbDone')||btn.id==='buyBtn'")
js=js.replace("api('/local-save?page=","api('/local-save?page=").replace('href="/studio"','href="'+prefix+'/studio/"')
js=js.replace("Saved on this PC. Your gift link works here while the local server is running.","Saved in this browser on this device. This link works here only.").replace("Save gift on this PC","Save in this browser").replace("Copy link","Copy browser-only link")
js=js.replace("if(!buy||!window.localConfig)return","if(!buy||!window.localConfig)return")
js=js.replace("buy.after(extra)","if(!document.getElementById('giftDetails')){extra.style.cssText='position:fixed;bottom:24px;left:15%;width:70%;z-index:10000';document.body.append(extra)}")
js=js.replace("const restored=window.localEdit","const restored=window.localEdit")
save('local.js',js)
js=js.replace('Saved in this browser on this device. This link works here only.', 'Saved in this browser. Choose Share gift to make a link for someone else.')
js=js.replace("if(!document.getElementById('giftDetails'))","if(!document.getElementById('giftDetails')&&!document.getElementById('dsbDock'))")
save('local.js',js)
save('pages-runtime.js','const CATALOG='+json.dumps(cat)+',INVITES='+json.dumps(invites)+',STORIES='+json.dumps(stories)+';\n'+(root/'pages-runtime.js').read_text('utf8'))
s=(root/'public/compare.html').read_text('utf8')
s=s.replace('href="/"','href="./"').replace('href="/studio"','href="studio/"').replace('href="/editor/new?', 'href="editor/new/?').replace("href=\"'+demo+","href=\"/Heartsyandpetals'+demo+").replace('stay on this PC','stay in this browser')
save('compare.html',s)
save('.nojekyll','')
print('Generated',len(routes),'pages including',len(cat),'templates')

