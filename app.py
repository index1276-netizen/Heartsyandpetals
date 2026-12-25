"""Loopback-only Heartsyandpetals studio. No production services or credentials."""
import json, re, secrets, sqlite3, webbrowser, sys, mimetypes
from book import book
for suffix,kind in {'.webp':'image/webp','.woff2':'font/woff2','.glb':'model/gltf-binary','.js':'application/javascript'}.items():
    mimetypes.add_type(kind,suffix)
from pathlib import Path
from urllib.parse import urlsplit
from flask import Flask, request, abort, send_from_directory, make_response, g, redirect
from markupsafe import escape
from PIL import Image

BASE = Path(__file__).resolve().parent
DATA = BASE / 'data'
DATA.mkdir(exist_ok=True)
routes = json.loads((BASE/'routes.json').read_text('utf8'))
catalog = {p.replace('/demo/', '/').replace('?variety=', '/'): p for p in routes if p.startswith('/gifts/demo/')}
app = Flask(__name__,static_folder=None)
app.config['MAX_CONTENT_LENGTH']=32*1024*1024

def db():
    if 'db' not in g:
        g.db=sqlite3.connect(DATA/'studio.sqlite',timeout=10)
        g.db.execute('CREATE TABLE IF NOT EXISTS gifts (id TEXT PRIMARY KEY, route TEXT, config TEXT, changed TIMESTAMP DEFAULT CURRENT_TIMESTAMP)')
    return g.db

@app.teardown_appcontext
def close(error):
    if 'db' in g:g.db.close()

@app.before_request
def guard():
    if request.host not in ('127.0.0.1:5163','localhost:5163','localhost'):abort(403)
    if request.headers.get('Sec-Fetch-Site')=='cross-site' and request.method!='GET':abort(403)
    if request.method=='POST' and request.headers.get('Origin',request.host_url.rstrip('/'))!=request.host_url.rstrip('/'):abort(403)
    sid=request.cookies.get('studio','')
    g.sid=sid if re.fullmatch('[a-f0-9]{32}',sid) else secrets.token_hex(16)
    g.tab=re.sub('[^a-zA-Z0-9-]','',request.args.get('studio',''))[:50]
    g.key='draft:'+g.sid+':'+g.tab

@app.after_request
def headers(r):
    if hasattr(g,'sid') and g.sid!=request.cookies.get('studio'):r.set_cookie('studio',g.sid,httponly=True,samesite='Strict',max_age=31536000)
    r.headers['Content-Security-Policy']="default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://code.jquery.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; connect-src 'self' blob: data:; form-action 'self'; base-uri 'self'; frame-ancestors 'self'"
    r.headers['X-Content-Type-Options']='nosniff'
    r.headers['Referrer-Policy']='same-origin'
    if r.mimetype=='text/html':
        from branding import brand,mobile
        r.headers['Cache-Control']='no-store'
        if not r.direct_passthrough:
            r.set_data(brand(r.get_data(as_text=True)).replace('</head>',mobile+'</head>',1))
    return r

def load(key):
    row=db().execute('SELECT route,config FROM gifts WHERE id=?',(key,)).fetchone()
    return (row[0],json.loads(row[1])) if row else ('',{})

def save(key,route,cfg):
    with db() as c:c.execute('INSERT OR REPLACE INTO gifts(id,route,config) VALUES(?,?,?)',(key,route,json.dumps(cfg)))

def fields():
    d=request.get_json(silent=True) or request.form.to_dict()
    cfg={}
    for k,v in d.items():
        if k.startswith('_') or re.search('buyer|email|phone|password|csrf|token|payment',k):continue
        if isinstance(v,str) and v.startswith(('[','{')):
            try:v=json.loads(v)
            except ValueError:pass
        if k=='advanced':v=v in ('1',1,True)
        cfg['ks' if k=='ks_payload' else k]=v
    path=request.args.get('page') or urlsplit(request.referrer or '').path
    route='/gifts/'+str(cfg.get('gift_product',''))
    look=str(cfg.get('variety',''))
    if route+'/'+look in catalog:route+='/'+look
    elif path in catalog:route=path
    elif route not in catalog:route=next((u for u in catalog if u.startswith(route+'/')),path)
    return route,cfg

def merge(old,new):
    if isinstance(old,dict) and isinstance(new,dict):
        return {**old,**{k:merge(old.get(k),v) for k,v in new.items() if v not in ('',None)}}
    return new if new not in ('',None) else old

def render(route,cfg):
    if route not in catalog:abort(404)
    page=(BASE/routes[catalog[route]]).read_text('utf8')
    marker='window.__GIFT_CFG__='
    if marker not in page:
        return book(page,cfg)
    start=page.index(marker)+len(marker)
    default,n=json.JSONDecoder().raw_decode(page[start:])
    default.update(song_url='',song='',audio='')
    payload=merge(default,{k:v for k,v in cfg.items() if not k.startswith('studio')})
    if route in list(catalog)[:10] and default.get('gift_product')!='love-story-book':
        if route.startswith('/gifts/new-year') or route=='/gifts/birthday/surprise' or cfg.get('song'):
            payload['song_url']='/keepsake.mp3'
    if cfg.get('voice'):payload['audio']=cfg['voice']
    if cfg.get('song_custom'):
        payload['song_url']=cfg['song_custom']
        payload['song_uploaded']=True
    encoded=json.dumps(payload,ensure_ascii=True).replace('<',r'\u003c').replace('>',r'\u003e').replace('&',r'\u0026')
    return page[:start]+encoded+page[start+n:]

@app.route('/gifts/preview',methods=['GET','POST'])
def preview():
    if request.method=='POST':
        route,cfg=fields()
        if route not in catalog:return {'error':'This look has no local preview.'}
        save(g.key,route,cfg)
        return {'ok':True,'success':True,'ks':cfg.get('ks'),'url':'/gifts/preview?studio='+g.tab}
    return render(*load(g.key))

@app.post('/local-save')
def publish():
    route,cfg=fields()
    if route not in catalog:return {'error':'Select a template first.'},400
    key=secrets.token_urlsafe(12)
    save(key,route,cfg)
    return {'url':'/gift/'+key}

@app.get('/gift/<key>')
def gift(key):
    if ':' in key:abort(404)
    return render(*load(key))

@app.post('/gifts/<action>')
def uploads(action):
    if action not in ['restore-draft','upload-photo','remove-photo','upload-audio','remove-audio','upload-song','remove-song']:return service(action)
    key='media:'+g.key+(request.args.get('page') or urlsplit(request.referrer or '').path)
    photos=load(key)[1].get('photos',[])
    if action=='restore-draft':
        try:paths=json.loads(request.form.get('photos','[]'))
        except ValueError:paths=[]
        photos=photo_records(paths)
        save(key,'',{'photos':photos})
        return dict(ok=True,photos=photos)
    path=request.form.get('path','')
    if action.startswith('remove'):
        photos=[p for p in photos if p['path']!=path]
    else:
        for f in request.files.values():
            if action=='upload-photo':
                try:
                    im=Image.open(f)
                    if im.width*im.height>36000000:raise ValueError()
                    from PIL import ImageOps
                    im=ImageOps.exif_transpose(im)
                    im.thumbnail((2400,2400))
                    name=secrets.token_hex(12)+'.webp'
                    im.save(DATA/name,quality=92)
                except Exception:return {'error':'Choose a valid image up to 36 megapixels.'}
            else:
                ext=Path(f.filename or '').suffix.lower()
                if ext not in ['.mp3','.wav','.mp4','.m4a','.webm','.ogg']:ext='.webm'
                name=secrets.token_hex(12)+ext
                f.save(DATA/name)
            path='/local-media/'+name
            if action=='upload-photo' and request.form.get('kind')!='hero':
                photos.append({'path':path,'url':path})
    save(key,'',{'photos':photos})
    return dict(ok=True,success=True,url=path,path=path,photos=photos)

def photo_records(paths):
    return [{'path':p,'url':p} for p in paths if isinstance(p,str) and
            re.fullmatch('/local-media/[a-f0-9]{24}[.]webp',p) and (DATA/p.split('/')[-1]).is_file()]

@app.get('/local-media/<name>')
def media(name):
    if not re.fullmatch(r'[a-f0-9]{24}\.(webp|mp3|wav|mp4|m4a|webm|ogg)',name):abort(404)
    return send_from_directory(DATA,name,mimetype=mimetypes.guess_type(name)[0])

@app.get('/login')
@app.get('/account')
@app.get('/studio')
def library():
    rows=db().execute("SELECT id,route,config FROM gifts WHERE id NOT LIKE 'media:%' ORDER BY changed DESC,rowid DESC").fetchall()
    items=''
    for key,path,data in rows:
        draft=key.startswith('draft:')
        if draft and not key.startswith('draft:'+g.sid+':'):continue
        cfg=json.loads(data)
        if draft and not(cfg.get('to') or cfg.get('from')):continue
        target='/gifts/preview?studio='+key.split(':')[-1] if draft else '/gift/'+key
        items+=f'<article><b>{escape(cfg.get("to") or "Gift")}</b> · {escape(path[7:])} <a href="{target}">{"View draft" if draft else "Open gift"} →</a> <a href="{path}?studio=1&edit={key}">Edit</a></article>'
    return """<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>My gifts · Heartsyandpetals</title><style>body{margin:8vh auto;max-width:760px;background:#fbf6ec;color:#362625;padding:20px;font:16px/1.8 system-ui}h1{font:52px Georgia}article{background:white;border-radius:18px;padding:20px;margin:10px 0}a{color:#aa263d;margin-right:15px}</style><a href="/">♡ Heartsyandpetals</a><a href="/gifts">Create a gift</a><h1>My gifts</h1>Saved on this PC. Anyone using this local studio can open saved gifts."""+(items or '<p>Your gifts will appear here.</p>')

@app.get('/local-edit')
def edit():
    key=request.args.get('id','')
    if ':' in key and not key.startswith('draft:'+g.sid+':'):abort(403)
    return load(key)[1]

@app.route('/<path:path>',methods=['POST'])
def service(path):
    if path.endswith(('ping','preview-palette','restore-draft')):return {'ok':True}
    return {'error':'This online service is unavailable in the local studio.'},400

@app.get('/editor/new')
def editor():
    path=request.args.get('path','')
    if path not in routes or not path.startswith('/gifts/'):abort(404)
    return redirect(path+'?studio=1')

@app.get('/m/<int:stamp>/<signature>/<key>')
def sample(stamp,signature,key):
    return send_from_directory(BASE/'public'/'samples',key+'.webp')

@app.route('/')
@app.route('/<path:path>')
def site(path=''):
    route='/'+path.rstrip('/')
    if route=='/gifts/ping':return {'ok':True}
    if route=='/api/live-visitors':return {'count':1}
    if route.startswith('/gifts/demo/') and request.args.get('variety'):route+='?variety='+request.args['variety']
    if route in routes:
        page=(BASE/routes[route]).read_text('utf8')
        if route in catalog and request.args.get('edit'):
            key=request.args['edit']
            if ':' in key and not key.startswith('draft:'+g.sid+':'):abort(403)
            saved_path,cfg=load(key)
            if saved_path!=route:abort(404)
            cfg['studioPhotos']=photo_records(cfg.get('photos') or [])
            data=json.dumps(cfg).replace('<',r'\u003c').replace('>',r'\u003e')
            page=page.replace('<script src="/local.js">','<script>window.localEdit='+data+'</script><script src="/local.js">',1)
        return page
    if route=='/plus/state':return {'active':False,'signedIn':False}
    if route.startswith('/gifts/demo/'):
        alt=next((v for v in catalog.values() if v.split('?')[0]==route),None)
        if alt:return redirect(alt)
    return send_from_directory(BASE/'public',path)

if __name__=='__main__':
    if '--open' in sys.argv:webbrowser.open('http://127.0.0.1:5163/')
    app.run(host='127.0.0.1',port=5163,threaded=True,use_reloader=False)

