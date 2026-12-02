"""Refresh public page metadata. Does not log in or download image files."""
import concurrent.futures,json,urllib.request,urllib.parse
from html.parser import HTMLParser
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class Meta(HTMLParser):
 def __init__(self):super().__init__();self.meta={}
 def handle_starttag(self,tag,attrs):
  d=dict(attrs)
  if tag=='meta': self.meta[d.get('property',d.get('name','')).lower()]=d.get('content','')
def check(p):
 url={'chatgpt':'https://help.openai.com/en/articles/8590148-memory-in-chatgpt','claude':'https://claude.com/resources/articles/claudes-memory-works-everywhere-and-you-decide-whats-in-it','gemini':'https://gemini.google/about/','bee':'https://www.aboutamazon.com/news/devices/amazon-personal-ai-bee-frontier-bee-eclipse','delphi':'https://www.delphi.ai/'}.get(p['id'],p['website'])
 result={'page':url,'checked':'2026-11-28'}
 try:
  req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; AcademicProductReview/1.0)'})
  with urllib.request.urlopen(req,timeout=25) as r:
   html=r.read(4000000).decode('utf-8',errors='replace');h=r.headers;final=r.url
  m=Meta();m.feed(html)
  raw=m.meta.get('og:image') or m.meta.get('twitter:image') or ''
  img=urllib.parse.urljoin(final,raw) if raw else None
  if img and not img.startswith('https://'):img=None
  frame=h.get('X-Frame-Options','');csp=h.get('Content-Security-Policy','')
  directive=next((v.strip() for v in csp.split(';') if v.strip().startswith('frame-ancestors')),'')
  blocked=bool(frame or directive)
  result.update(finalUrl=final,image=img,title=m.meta.get('og:title',''),description=m.meta.get('og:description',''),framePolicy=frame or directive,embedAllowed=not blocked,embedNote='Einbettung durch Servervorgaben eingeschränkt.' if blocked else 'Keine Sperre im geprüften HTTP-Header; Darstellung kann trotzdem scheitern.')
 except Exception as e:result.update(image=None,embedAllowed=False,embedNote='Website-Vorschau konnte nicht automatisch geprüft werden.',error=str(e)[:160])
 return p['id'],result
if __name__=='__main__':
 path=ROOT/'Produktrecherche-2026-11-28.json';d=json.loads(path.read_text())
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
  found=dict(pool.map(check,d['products']))
 for p in d['products']:p['preview']=found[p['id']]
 path.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
 for p in d['products']:print(p['id'],json.dumps(p['preview'],ensure_ascii=False))
