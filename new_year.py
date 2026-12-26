"""Seasonal placements shared by the home page and shop."""
import re

designs={
 'midnight':('Midnight in Paris','Wind a golden pocket watch, count down together and light up the Paris sky with fireworks.'),
 'lanterns':('A Sky of Wishes','Write a wish on each photo and send it floating above a riverside village.'),
 'stars':('Written in the Stars','Spin a miniature solar system and connect your favourite moments under the northern lights.')
}
def route(key):
 return '/gifts/new-year/'+key

def feature():
 cards=''
 for i,(k,(name,desc)) in enumerate(designs.items()):
  path=route(k)
  cards+=f'''<article class="nye-card"><a href="{path}/?demo=1" class="nye-art" aria-label="Preview {name}">
  <img src="/newyear/{k}.png" loading="lazy" alt=""><span>▷　Play preview</span></a>
  <div class="nye-info"><small>0{i+1}　/　3D EXPERIENCE</small><h3>{name}</h3><p>{desc}</p><a class="nye-create" href="{path}/">Create gift　→</a></div></article>'''
 return '''<section id="new-year" class="nye" aria-labelledby="nyeTitle">
 <style>
 .nye{scroll-margin-top:76px;position:relative;isolation:isolate;overflow:hidden;color:#fff6e2;background:radial-gradient(ellipse at 90% 0%,#54283d,transparent 45%),radial-gradient(ellipse at 0% 100%,#1a4654,transparent 55%),#11172e;padding:clamp(42px,5vw,84px) 5%}
 .nye:before{position:absolute;inset:0;pointer-events:none;content:"";background:radial-gradient(1.5px 1.5px at 16px 18px,#fff9 60%,transparent 100%) 0 0/139px 115px,radial-gradient(1px 1px at 12px 24px,#ffe4b6 50%,transparent 100%) 10px 5px/75px 97px;opacity:.62;z-index:-1}
 .nye-top{text-align:center;margin:auto auto 34px;max-width:700px}.nye small{color:#ffdca1;font:bold 11px/1.5 system-ui;letter-spacing:.17em}
 .nye .nye-top h2{font:normal clamp(40px,5vw,72px)/1.06 var(--serif,Georgia,serif);letter-spacing:-.042em;margin:13px auto;color:#fff8e6;text-wrap:balance}.nye h2 em{color:#ffdb9f}
 .nye .nye-top p,.nye .nye-info p{color:#f4eee7d9;font:16px/1.5 system-ui;margin:0}
 .nye-deck{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px;max-width:1170px;margin:auto}
 .nye-card{display:flex;flex-direction:column;background:#171c35;border:1px solid #fddba746;border-radius:25px;overflow:hidden;box-shadow:0 15px 35px #04061647}
 .nye-card:nth-child(2){background:#382036}.nye-card:nth-child(3){background:#0d2b36}.nye-art{position:relative;display:block;overflow:hidden;aspect-ratio:1.3}
 .nye-art img{width:100%;height:100%;object-fit:cover;transition:transform .7s}.nye-art:hover img{transform:scale(1.05)}
 .nye-art span{position:absolute;bottom:16px;left:20px;border-radius:50px;color:#fff;padding:9px 15px;font:600 13px system-ui;background:#0a102aa3;backdrop-filter:blur(12px);border:1px solid #ffffff70}
 .nye-info{padding:21px 23px 24px;flex:auto;display:flex;flex-direction:column;align-items:start}
 .nye .nye-info h3{color:#fff7e7;font:normal clamp(26px,2.5vw,36px)/1.12 var(--serif,Georgia,serif);letter-spacing:-.03em;margin:10px 0}
 .nye .nye-info p{font-size:15px;margin-bottom:23px}.nye .nye-create{margin-top:auto;text-decoration:none;border-radius:50px;background:#ffe0ab;color:#381f2c;padding:12px 20px;font:700 14px system-ui}
 .nye-create:hover{background:white}@media(max-width:820px){.nye-deck{grid-template-columns:1fr;max-width:455px}.nye-art{aspect-ratio:1.7}.nye-top{margin-bottom:24px}}
 </style><div class="nye-top"><small>✦　NEW YEAR COLLECTION　·　2027　✦</small>
 <h2>Meet me at <em>midnight.</em></h2><p>Three little worlds for your photos, wishes and the first letter of a new year.</p></div>
 <div class="nye-deck">'''+cards+'</div></section>'

def transform(u,s):
 s=re.sub(r'<span class="xm-tag"[^>]*>.*?</span>','<span class="xm-tag" aria-hidden="true">✦ Happy New Year 2027</span>',s)
 s=s.replace('home, Merry Christmas','home, Happy New Year 2027').replace('</head>','<style>.xm-hat,.xm-peek,.xm-lights,.xm-snow,.xw-hat,.pick__hot-art--xtree{display:none!important}</style></head>',1)
 if u not in ('/','/gifts','/gifts/3d'):return s
 if u=='/':
  i=s.index('<span id="christmas"')
  j=s.index('</script>',s.index("var sec = document.getElementById('christmas-eve",i))+9
  s=s[:i]+feature()+s[j:]
  s=s.replace('/#christmas','/#new-year').replace('</i>Christmas</a>','</i>New Year</a>')
  s=re.sub(r'<a class="pick__hot pick__hot--xmas".*?</a>',"""<a class="pick__hot pick__hot--xmas" href="/#new-year"><span class="pick__hot-badge">1 January · 2027</span><span class="pick__hot-title">New Year gifts</span><span class="pick__hot-sub">Fireworks, glowing lanterns and a sky full of memories.</span><span class="pick__hot-go">See all three →</span><img class="pick__hot-art pick__hot-art--xmas" src="/newyear/midnight.png" alt="" loading="lazy"></a>""",s,flags=re.S)
 s=s.replace('>69</b>','>72</b>').replace('>69</small>','>72</small>')
 at=s.find('data-name="christmas wonderland 3d"')
 if at<0:return s
 pos=s.rfind('<article',0,at)
 cards=''
 for i,(k,(name,desc)) in enumerate(designs.items()):
  path=route(k)
  cards+=f'''<article class="tpl tpl--3d" data-group="Festivals" data-price="0" data-sales="0" data-pinned="{6-i}" data-new="1" data-name="{name.lower()}" data-search="new year 2027 3d {name.lower()} {desc.lower()}" data-order="{i-3}">
  <a class="tpl__shot tpl__shot--still" href="{path}/"><img src="/newyear/{k}.png" width="1280" height="720" style="object-fit:cover" loading="lazy" alt="{name}"><span class="tpl__3d">3D</span><span class="tpl__flag">New</span></a>
  <div class="tpl__body"><p class="tpl__kicker">New Year 2027</p><h3 class="tpl__name"><a href="{path}/">{name}</a></h3><p class="tpl__desc">{desc}</p>
  <div class="tpl__foot"><div class="tpl__actions"><a class="tpl__preview" href="{path}/?demo=1">Preview</a><a class="tpl__make" href="{path}/">Create gift</a></div></div></div></article>'''
 return s[:pos]+cards+s[pos:]

