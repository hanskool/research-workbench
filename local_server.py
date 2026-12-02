#!/usr/bin/env python3
"""Loopback-only library, atomic local notes, immutable PDF versions."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import base64,argparse,json,secrets,threading,hashlib,os,re,urllib.request,urllib.parse,socket,ipaddress,time,shutil
from latex_export import export_library
from notion_sync import Mirror, document
from paper_ai import PaperAI, original_abstract
from paper_identity import duplicate
ROOT=Path(__file__).resolve().parent
LATEX=ROOT.parent/'Masterarbeit LaTeX'
DATA=ROOT/'Meine Bibliothek';PDFS=DATA/'PDFs';STATE=DATA/'Notizen.json';LOCK=threading.RLock();TOKEN=os.environ.get('LIBRARY_SESSION_TOKEN') or secrets.token_urlsafe(32)
MAX=40*1024*1024
MIRROR=None
AI=None
EMPTY={'annotations':{},'papers':[],'documents':{},'highlights':{},'version':1}
def state():
 return json.loads(STATE.read_text()) if STATE.exists() else json.loads(json.dumps(EMPTY))
def write(s):
 DATA.mkdir(exist_ok=True);tmp=STATE.with_suffix('.tmp');tmp.write_text(json.dumps(s,ensure_ascii=False,indent=2));os.replace(tmp,STATE)
 if MIRROR:MIRROR.changed()
def snapshot():
 with LOCK:return state()
def ident(x):
 if not re.fullmatch(r'[A-Za-z0-9_-]{1,100}',str(x)):raise ValueError('Ungültige Paperkennung.')
 return str(x)
def catalog(pid):
 papers=json.loads((ROOT/'Recherche-Daten.json').read_text())['papers']+state()['papers']
 return next((p for p in papers if str(p['id'])==str(pid)),None)
def store_pdf(pid,body,name,source='Eigener Upload'):
 if len(body)>MAX or not body.startswith(b'%PDF-'):raise ValueError('Bitte eine gültige PDF bis 40 MB auswählen.')
 sha=hashlib.sha256(body).hexdigest();PDFS.mkdir(parents=True,exist_ok=True)
 dest=PDFS/(ident(pid)+'-'+sha[:16]+'.pdf')
 if not dest.exists():
  tmp=dest.with_suffix('.tmp');tmp.write_bytes(body);os.replace(tmp,dest)
 meta={'file':dest.name,'name':str(name)[:250],'sha256':sha,'bytes':len(body),'source':source,'addedAt':time.strftime('%Y-%m-%dT%H:%M:%S')}
 with LOCK:
  s=state();prev=s['documents'].get(str(pid));meta['history']=(prev.get('history',[])+[{k:v for k,v in prev.items() if k!='history'}]) if prev and prev['sha256']!=sha else (prev.get('history',[]) if prev else [])
  s['documents'][str(pid)]=meta;write(s)
 return meta
def public_url(url):
 p=urllib.parse.urlsplit(url)
 if p.scheme!='https' or p.username or p.password or p.port not in (None,443):raise ValueError('Nur öffentliche HTTPS-Quellen sind erlaubt.')
 for address in socket.getaddrinfo(p.hostname,443,type=socket.SOCK_STREAM):
  if not ipaddress.ip_address(address[4][0]).is_global:raise ValueError('Die Quelle ist keine öffentliche Adresse.')
 return url
class Redirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,req,fp,code,msg,headers,newurl):
  public_url(newurl);return super().redirect_request(req,fp,code,msg,headers,newurl)
def retrieve(url,limit=MAX):
 public_url(url)
 req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (Personal Research Library; local PDF reader)'})
 with urllib.request.build_opener(Redirect).open(req,timeout=15) as r:
  b=r.read(limit+1)
  if len(b)>limit:raise ValueError('Datei ist zu groß.')
  return b,r.geturl()
def fetch_pdf(pid):
 p=catalog(pid)
 if not p:raise ValueError('Paper nicht gefunden.')
 candidates=[]
 for u in [p.get('url'),p.get('alternative'),p.get('evidenceUrl')]:
  if not u:continue
  if 'arxiv.org/abs/' in u:candidates.append(u.replace('/abs/','/pdf/'))
  elif '.pdf' in u.lower():candidates.append(u)
 # OpenAlex only returns public locations; it receives a public paper identifier, no notes.
 work=p.get('citationUrl','').rsplit('/',1)[-1]
 if re.fullmatch(r'W\d+',work):
  try:
   meta=json.loads(retrieve('https://api.openalex.org/works/'+work,2*1024*1024)[0]);locations=[meta.get('best_oa_location'),meta.get('primary_location')]+meta.get('locations',[])
   candidates += [x['pdf_url'] for x in locations if x and x.get('pdf_url')]
  except Exception:pass
 attempts=[]
 for url in list(dict.fromkeys(candidates))[:5]:
  try:
   b,final=retrieve(url)
   if not b.startswith(b'%PDF-'):raise ValueError('Antwort ist keine PDF')
   return store_pdf(pid,b,p['title']+'.pdf',final)
  except Exception as e:attempts.append({'url':url,'status':str(e)[:180]})
 with LOCK:
  s=state();s.setdefault('pdfAttempts',{})[str(pid)]={'date':time.strftime('%Y-%m-%d'),'attempts':attempts};write(s)
 raise ValueError('Keine frei abrufbare PDF gefunden. Bitte die Datei herunterladen und hier zuordnen. Verlagszugänge werden nicht umgangen.')
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def log_message(self,fmt,*a):pass
 def headers_safe(self):
  self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('Cache-Control','no-store')
 def end_headers(self):self.headers_safe();super().end_headers()
 def valid_host(self):return self.headers.get('Host') in {f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}'}
 def json(self,obj,status=200):
  b=json.dumps(obj,ensure_ascii=False).encode();self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def do_GET(self):
  if not self.valid_host():return self.json({'error':'Ungültiger Host.'},403)
  path=urllib.parse.urlsplit(self.path).path
  if path=='/api/ai/status':return self.json(AI.status())
  if path.startswith('/api/abstract/'):
   pid=path.rsplit('/',1)[-1]
   with LOCK:meta=state()['documents'].get(pid)
   if not meta:return self.json({'abstract':None})
   try:return self.json({'abstract':original_abstract(AI.pages(meta)),'documentSha':meta['sha256']})
   except ValueError as e:return self.json({'abstract':None,'error':str(e)})

  if path.startswith('/api/ai/history/'):
   pid=path.rsplit('/',1)[-1]
   with LOCK:meta=state()['documents'].get(pid)
   return self.json({'turns':AI.history(pid,meta['sha256']) if meta else []})
  if path.startswith('/api/ai/scan/'):
   pid=path.rsplit('/',1)[-1]
   with LOCK:meta=state()['documents'].get(pid)
   return self.json({'scan':AI.scan_result(pid,meta['sha256']) if meta else None})
  if path=='/api/notion/status':return self.json(MIRROR.status())
  if path=='/api/notion/export':return self.json({'markdown':document(ROOT,snapshot())})
  if path=='/api/state':
   with LOCK:s=state()
   return self.json({**s,'token':TOKEN,'storagePath':str(DATA)})
  if path=='/api/backup':
   with LOCK:
    s=state();files={f.name:base64.b64encode(f.read_bytes()).decode('ascii') for f in PDFS.glob('*.pdf')}
   return self.json({**s,'format':'masterarbeit-library','version':3,'files':files,'aiConversations':AI.backup(),'aiScans':AI.scans()})
  if path.startswith('/api/pdf/'):
   pid=path.rsplit('/',1)[-1]
   with LOCK:d=state()['documents'].get(pid)
   if not d:return self.json({'error':'Noch keine PDF hinterlegt.'},404)
   sha=urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query).get('sha',[None])[0]
   if sha:
    d=next((m for m in [d]+d.get('history',[]) if m.get('sha256')==sha),None)
    if not d:return self.json({'error':'PDF-Version nicht gefunden.'},404)
   file=PDFS/d['file']
   if not file.is_file():return self.json({'error':'Die PDF-Datei fehlt im Projektordner.'},404)
   b=file.read_bytes();self.send_response(200);self.send_header('Content-Type','application/pdf');self.send_header('Content-Length',str(len(b)));self.end_headers();return self.wfile.write(b)
  # Only application resources are served, never notes, source code or directory listings.
  if path=='/':self.path='/Literaturdatenbank.html'
  elif not(path=='/Literaturdatenbank.html' or re.fullmatch(r'/assets/[A-Za-z0-9_./-]+',path) and '..' not in path or path.startswith('/qa/') and '..' not in path):return self.json({'error':'Nicht verfügbar.'},404)
  return super().do_GET()
 def do_POST(self):
  if not self.valid_host() or self.headers.get('Origin') not in (None,f'http://{self.headers.get("Host")}') or not secrets.compare_digest(self.headers.get('X-Library-Token',''),TOKEN):return self.json({'error':'Bitte Bibliothek neu laden.'},403)
  try:
   length=int(self.headers.get('Content-Length','0'))
   limit=512*1024*1024 if self.path=='/api/restore' else MAX
   if length<0 or length>limit:raise ValueError('Datei ist zu groß (maximal 40 MB).')
   body=self.rfile.read(length);path=urllib.parse.urlsplit(self.path).path
   if path.startswith('/api/pdf/'):
    pid=ident(path.rsplit('/',1)[-1]);return self.json(store_pdf(pid,body,urllib.parse.unquote(self.headers.get('X-File-Name','Paper.pdf'))))
   d=json.loads(body or '{}')
   if path=='/api/ai/configure':return self.json(AI.configure(d.get('key',''),d.get('model',''),d.get('effort')))
   if path=='/api/ai/models':return self.json(AI.models())
   if path=='/api/ai/disconnect':return self.json(AI.disconnect())
   if path=='/api/ai/overview':
    pid=ident(d.get('paperId',''))
    with LOCK:
     current=state();meta=current['documents'].get(pid);paper=next((p for p in current['papers'] if str(p['id'])==pid),None)
    if not paper:raise ValueError('Nur neu hinzugefügte Paper werden automatisch eingeordnet.')
    if not meta:raise ValueError('Bitte zuerst die PDF hochladen und danach die KI-Einordnung starten.')
    if d.get('documentSha')!=meta['sha256']:raise ValueError('Die PDF wurde geändert. Bitte erneut versuchen.')
    if paper.get('overviewSha')==meta['sha256']:return self.json({'paper':paper})
    catalog=json.loads((ROOT/'Recherche-Daten.json').read_text())
    result=AI.overview(meta,catalog.get('topics',[]))
    with LOCK:
     current=state()
     if current['documents'].get(pid,{}).get('sha256')!=meta['sha256']:raise ValueError('Die PDF wurde inzwischen ersetzt. Bitte erneut einordnen.')
     saved=next((p for p in current['papers'] if str(p['id'])==pid),None)
     if saved is None:raise ValueError('Paper nicht mehr vorhanden.')
     saved.update(result);write(current)
    return self.json({'paper':saved})
   if path in ('/api/ai/ask','/api/ai/review','/api/ai/scan'):
    pid=ident(d.get('paperId',''))
    with LOCK:meta=state()['documents'].get(pid)
    if not meta:raise ValueError('Bitte zuerst die PDF dieses Papers hochladen.')
    if d.get('documentSha')!=meta['sha256']:raise ValueError('Die PDF wurde geändert. Bitte das Paper erneut öffnen.')
    if path=='/api/ai/scan':return self.json(AI.quick_scan(pid,meta))
    if path=='/api/ai/review':return self.json(AI.review(pid,meta['sha256'],d.get('turnId'),d.get('index'),d.get('decision')))
    return self.json(AI.ask(pid,meta,d.get('question',''),d.get('mode','chat'),d.get('noteContext'),d.get('ephemeral',False)))
   if path=='/api/notion/connect':return self.json(MIRROR.configure(d.get('token',''),d.get('pageUrl','')))
   if path=='/api/notion/disconnect':return self.json(MIRROR.disconnect())
   if path=='/api/notion/sync':
    MIRROR.changed();return self.json({'ok':True})
   if path.startswith('/api/fetchpdf/'):
    return self.json(fetch_pdf(ident(path.rsplit('/',1)[-1])))
   with LOCK:
    s=state()
    if path=='/api/export-latex':
     return self.json(export_library(ROOT,s,LATEX))
    if path=='/api/restore':
     if d.get('format')!='masterarbeit-library' or d.get('version')!=3:raise ValueError('Ungültige Sicherung.')
     if 'aiConversations' in d:AI.restore(d['aiConversations'])
     if 'aiScans' in d:AI.restore_scans(d['aiScans'])
     decoded={}
     for name,encoded in d.get('files',{}).items():
      if not re.fullmatch(r'[A-Za-z0-9_-]+-[a-f0-9]{16}\.pdf',name):raise ValueError('Ungültiger PDF-Dateiname.')
      b=base64.b64decode(encoded,validate=True)
      if len(b)>MAX or not b.startswith(b'%PDF-') or hashlib.sha256(b).hexdigest()[:16]!=name[-20:-4]:raise ValueError('Ungültige PDF in der Sicherung.')
      decoded[name]=b
     for pid,meta in d.get('documents',{}).items():
      ident(pid)
      for m in [meta]+meta.get('history',[]):
       name=m.get('file','')
       if not re.fullmatch(re.escape(pid)+r'-[a-f0-9]{16}\.pdf',name):raise ValueError('Ungültige PDF-Zuordnung.')
       b=decoded.get(name)
       if b is None and (PDFS/name).is_file():b=(PDFS/name).read_bytes()
       if b is None or hashlib.sha256(b).hexdigest()!=m.get('sha256'):raise ValueError('PDF fehlt oder Prüfsumme stimmt nicht.')
     for pid,items in d.get('highlights',{}).items():
      ident(pid)
      for h in items:
       ident(h['id'])
       if not isinstance(h.get('quote'),str) or not isinstance(h.get('page'),int) or h['page']<1:raise ValueError('Ungültige Markierung.')
     for name,b in decoded.items():
      dest=PDFS/name
      if not dest.exists():dest.write_bytes(b)
     for k,v in d.get('annotations',{}).items():
      if k not in s['annotations']:s['annotations'][k]=v
     for paper in d.get('papers',[]):
      ident(paper['id'])
      if not any(str(x['id'])==str(paper['id']) for x in s['papers']):s['papers'].append(paper)
     for pid,meta in d.get('documents',{}).items():
      if pid not in s['documents']:s['documents'][pid]=meta
      else:
       current=s['documents'][pid];known={m['sha256'] for m in [current]+current.get('history',[])}
       for m in meta.get('history',[])+[{k:v for k,v in meta.items() if k!='history'}]:
        if m['sha256'] not in known:current.setdefault('history',[]).append(m);known.add(m['sha256'])
     for pid,items in d.get('highlights',{}).items():
      existing=s['highlights'].setdefault(pid,[]);ids={h['id'] for h in existing}
      existing.extend(h for h in items if h['id'] not in ids)
    elif path=='/api/import':
     for k,v in d.get('annotations',{}).items():
      if not isinstance(v,dict):raise ValueError('Ungültige Notiz.')
      if s.get('notesResetAt') and str(v.get('updated',''))<=s['notesResetAt']:continue
      previous=s['annotations'].get(k,{})
      if not previous or str(v.get('updated',''))>str(previous.get('updated','')):s['annotations'][k]={**previous,**v}
     for p in d.get('papers',[]):
      ident(p['id'])
      if not any(str(x['id'])==str(p['id']) for x in s['papers']):s['papers'].append(p)
    elif path=='/api/annotation':
     k=d['key'];v=d['value']
     if not isinstance(k,str) or not isinstance(v,dict) or len(str(v.get('note','')))>200000:raise ValueError('Ungültige Notiz.')
     if any(not isinstance(v.get(f,''),str) or len(v.get(f,''))>200000 for f in ['summary','usage','insights']):raise ValueError('Der Überblickstext ist ungültig oder zu lang.')
     s['annotations'][k]={**s['annotations'].get(k,{}),**v}
    elif path=='/api/paper':
     p=d['paper'];ident(p['id'])
     if not p.get('title'):raise ValueError('Titel fehlt.')
     existing=duplicate(json.loads((ROOT/'Recherche-Daten.json').read_text())['papers']+s['papers'],p)
     if existing:return self.json({'existing':True,'paper':existing})
     if any(str(x['id'])==str(p['id']) for x in s['papers']):raise ValueError('Paper ist bereits vorhanden.')
     s['papers'].append(p)
    elif path=='/api/highlight':
     pid=ident(d['paperId']);h=d['highlight'];ident(h['id'])
     if not isinstance(h.get('quote'),str) or not h['quote'].strip() or not isinstance(h.get('page'),int) or h['page']<1:raise ValueError('Ungültige Textmarkierung.')
     if len(h['quote'])>50000 or len(h.get('comment',''))>200000:raise ValueError('Kommentar ist zu lang.')
     h['updatedAt']=time.strftime('%Y-%m-%dT%H:%M:%S');arr=s['highlights'].setdefault(pid,[])
     idx=next((i for i,x in enumerate(arr) if x['id']==h['id']),None)
     if idx is None:arr.append(h)
     else:arr[idx]=h
    else:return self.json({'error':'Unbekannte Aktion.'},404)
    write(s)
   return self.json({'ok':True})
  except Exception as e:return self.json({'error':str(e)},400)
def main():
 global DATA,PDFS,STATE,LATEX,MIRROR,AI
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8732);parser.add_argument('--data-dir');parser.add_argument('--latex-dir');args=parser.parse_args()
 if args.latex_dir:LATEX=Path(args.latex_dir)
 if args.data_dir:DATA=Path(args.data_dir);PDFS=DATA/'PDFs';STATE=DATA/'Notizen.json'
 DATA.mkdir(parents=True,exist_ok=True);PDFS.mkdir(exist_ok=True)
 MIRROR=Mirror(ROOT,DATA,snapshot)
 AI=PaperAI(DATA,PDFS)
 server=ThreadingHTTPServer(('127.0.0.1',args.port),Handler);print(f'Bibliothek: http://127.0.0.1:{args.port}/Literaturdatenbank.html',flush=True);server.serve_forever()
if __name__=='__main__':main()
