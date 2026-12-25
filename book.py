"""Lay out a personal book using the submitted writing and the public sample's typography."""
import copy,re
from bs4 import BeautifulSoup

def book(page,cfg):
    info=cfg.get('lb_payload') or {}
    b=BeautifulSoup(page,'html.parser')
    to,author=cfg.get('to') or 'You',cfg.get('from') or 'Me'
    title=info.get('title') or f'{author} & {to}'
    theme=info.get('theme','ivory')
    if theme in ('ivory','blush','midnight','sage'):
        b.html['class']=['lb','lb--'+theme,'lb-mode--web']
    b.title.string=title
    for tag in b.select('[data-lb]'):
        tag.string=str(dict(title=title,to=to,**{'from':author},since=info.get('since',''),nick=info.get('nick','')).get(tag['data-lb'],''))
    b.select_one('.ht-sub').string=f'The story of {author} and {to}, written for {to}'
    b.select_one('.dd-text').string=info.get('words') or 'For '+to
    b.select_one('.us-facts').decompose()
    sections=[('How we met','met'),('First impressions','first'),('Our first date','firstdate')]
    chapters=[(name,info[k],'') for name,k in sections if info.get(k)]
    chapters.extend((m.get('t') or 'A memory',m.get('n',''),m.get('w','')) for m in info.get('memories',[]) if isinstance(m,dict))
    for k,name in [('love','What I love about you'),('quirks','The little things'),('jokes','Our jokes'),('song','Our song'),('place','Our place'),('hard','The days we got through'),('promise','My promise'),('future','What comes next'),('words','In my own words'),('sign','With love')]:
        if info.get(k):chapters.append((name,info[k],''))
    opener,flow,photo=[copy.deepcopy(b.select_one(c)) for c in ['.pg-opener','.pg-flow','.pg-photo']]
    for pg in b.select('.pg')[5:]:pg.decompose()
    toc=b.select_one('.toc')
    item=copy.deepcopy(toc.li)
    toc.clear()
    images=info.get('photos',{})
    images=list(images.items()) if isinstance(images,dict) else list(enumerate(images))
    images=[(key,url) for key,url in images if isinstance(url,str) and re.fullmatch('/local-media/[a-f0-9]+.webp',url)]
    if images:b.select_one('.cv-bleed')['style']="background-image:url('"+images[0][1]+"')"
    else:b.select_one('.cv-bleed').decompose()
    for i in range(max(len(chapters),len(images))):
        if i<len(chapters):
            heading,body,date=chapters[i]
            line,op,pg=map(copy.deepcopy,[item,opener,flow])
            line.select_one('.toc-n').string=str(i+1)
            line.select_one('.toc-t').string=heading
            toc.append(line)
            op.select_one('.op-title').string=heading
            op.select_one('.op-word').string='Chapter '+str(i+1)
            op.select_one('.op-num').string=str(i+1)
            op.select_one('.op-epi').string=date
            b.main.append(op)
            pg.clear()
            prose=b.new_tag('div',attrs={'class':'prose prose--first','style':'white-space:pre-line'})
            para=b.new_tag('p')
            para.string=body
            prose.append(para)
            pg.append(prose)
            if body:b.main.append(pg)
        if i<len(images):
            key,url=images[i]
            ph=copy.deepcopy(photo)
            ph.img['src']=url
            ph.select_one('.ph-line').string=info.get('captions',{}).get(str(key),'')
            ph.select_one('.ph-folio').string=title
            b.main.append(ph)
    dl=b.select_one('#lbDl')
    if dl:
        dl['href']='#'
        dl['onclick']='window.print();return false'
        dl.attrs.pop('hidden',None)
        dl.attrs.pop('download',None)
        dl.string='Print / Save PDF'
    for s in b.find_all('script'):
        if 'sample.pdf' in s.text:s.decompose()
    return str(b)
