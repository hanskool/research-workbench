"""One-way, debounced Notion mirror. Local notes remain the source of truth."""
from pathlib import Path
import hashlib, json, os, re, threading, time, urllib.request, urllib.error, uuid
from latex_export import annotation_key

MARKER = 'Literaturnotizen · lokale Bibliothek'

def plain(value):
    # Keep user prose literal; it must not create Notion XML or new structures.
    value = str(value or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    return re.sub(r'([\\`*_\[\]{}#!|~])', r'\\\1', value)

def reference(p):
    authors = p.get('authors') or '; '.join(p.get('authorList', []))
    if isinstance(authors, list): authors = '; '.join(authors)
    return f"{authors} ({p.get('year') or 'o. J.'}). {p['title']}. {p.get('venue', '')}".strip()

def document(root, state):
    papers = {str(p['id']): p for p in json.loads((root/'Recherche-Daten.json').read_text())['papers']}
    papers.update({str(p['id']): p for p in state.get('papers', [])})
    out = [MARKER, 'Diese Seite sammelt deine eigenen Zusammenfassungen, Einsatzideen und Gedanken. Bearbeite sie in der lokalen Bibliothek; Notion dient als Lesefassung.', '## Paper']
    count = 0
    for pid, p in papers.items():
        a = state.get('annotations', {}).get(annotation_key(p), {})
        hs = state.get('highlights', {}).get(pid, [])
        if not (hs or any(a.get(k) for k in ['summary', 'usage', 'note', 'rating', 'reviewed'])): continue
        count += 1
        out += ['## '+plain(p['title']), plain(reference(p))]
        url = 'https://doi.org/'+p['doi'] if p.get('doi') else p.get('url','')
        if url.startswith(('https://', 'http://')): out += ['[Originalquelle]('+url.replace(')', '%29')+')']
        out += [f"Meine Wertung: {a.get('rating') or '—'}/5 · {'Bereits evaluiert' if a.get('reviewed') else 'Noch zu evaluieren'}"]
        for key,label in [('summary','Meine Zusammenfassung'),('usage','Dafür möchte ich das Paper nutzen'),('note','Weitere Notizen')]:
            if a.get(key, '').strip(): out += ['### '+label, plain(a[key])]
        if hs:
            out += ['### Textstellen & Gedanken']
            for h in sorted(hs, key=lambda x:(x.get('archived',False),x.get('page',0),x.get('createdAt',''))):
                page = 'S. '+str(h['printedPage']) if h.get('printedPage') else f"PDF-S. {h.get('page')} (Druckseite prüfen)"
                flags = ' · Archiviert' if h.get('archived') else ''
                current = state.get('documents',{}).get(pid,{})
                if current and current.get('sha256') != h.get('documentSha'): flags += ' · Frühere PDF-Version'
                out += ['**'+plain(page+flags)+'**', plain(h.get('comment') or 'Noch kein eigener Gedanke.')]
                if h.get('chapter'): out += ['Kapitel: '+plain(h['chapter'])]
                if h.get('quote'): out += ['Originalstelle:\n\n'+ '\n'.join('> '+plain(line) for line in h['quote'].splitlines())]
                out += ['Quelle: '+plain(reference(p))+' · '+plain(page)]
    products_path=root/'Produktrecherche-2026-11-28.json'
    if products_path.exists():
        products=json.loads(products_path.read_text()).get('products',[])
        selected=[(p,state.get('annotations',{}).get('product:'+p['id'],{})) for p in products]
        selected=[(p,a) for p,a in selected if a.get('note') or a.get('rating') or a.get('reviewed')]
        if selected: out+=['## Produktrecherche']
        for p,a in selected:
            out+=['### '+plain(p['name']),f"Meine Wertung: {a.get('rating') or '—'}/5",plain(a.get('note',''))]
    if not count: out+=['Noch keine eigenen Paper-Notizen.']
    return '\n\n'.join(out)+'\n'

def atomic(path, data):
    path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_suffix('.tmp')
    fd=os.open(temp, os.O_WRONLY|os.O_CREAT|os.O_TRUNC, 0o600)
    with os.fdopen(fd,'w') as f: f.write(data)
    os.replace(temp,path)
    os.chmod(path,0o600)

def digest(s): return hashlib.sha256(s.encode()).hexdigest()

class Mirror:
    def __init__(self,root,data,snapshot):
        self.root,self.data,self.snapshot=Path(root),Path(data),snapshot
        self.file=self.data/'Notion-Verbindung.json'
        self.lock=threading.RLock();self.event=threading.Event();self.revision=0
        self.info={'state':'unconfigured','message':'Notion noch nicht verbunden'}
        self.config=json.loads(self.file.read_text()) if self.file.exists() else {}
        threading.Thread(target=self.worker,daemon=True).start()
        self.changed()

    def status(self):
        with self.lock:
            return {**self.info,'configured':bool(self.config.get('token')), 'pageUrl':self.config.get('pageUrl',''), 'lastSynced':self.config.get('lastSynced','')}

    def changed(self):
        with self.lock: self.revision+=1
        self.event.set()

    def request(self,method,path,payload=None,token=None):
        req=urllib.request.Request('https://api.notion.com/v1/'+path,method=method,
            headers={'Authorization':'Bearer '+(token or self.config['token']),'Notion-Version':'2026-03-11','Content-Type':'application/json'},
            data=json.dumps(payload).encode() if payload is not None else None)
        try:
            # Never forward credentials to a redirect destination.
            class NoRedirect(urllib.request.HTTPRedirectHandler):
                def redirect_request(self,*args,**kwargs): return None
            with urllib.request.build_opener(NoRedirect).open(req,timeout=30) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            messages={401:'Notion-Schlüssel ungültig.',403:'Der Notion-Verbindung fehlen Schreibrechte.',404:'Notion-Seite nicht erreichbar. Bitte für die Verbindung freigeben.',429:'Notion ist gerade ausgelastet. Erneuter Versuch folgt.'}
            raise ValueError(messages.get(e.code,f'Notion antwortet mit Fehler {e.code}.')) from None

    def configure(self, token, url):
        match=re.search(r'([a-fA-F0-9]{32}|[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12})(?:[/?#]|$)',url)
        if not match: raise ValueError('Bitte einen gültigen Notion-Seitenlink einfügen.')
        if not isinstance(token,str) or len(token)<20 or len(token)>500: raise ValueError('Bitte den Notion-Verbindungsschlüssel eintragen.')
        pid=str(uuid.UUID(match.group(1)))
        with self.lock:
            remote=self.request('GET',f'pages/{pid}/markdown?markdown_version=v2',token=token)
            md=remote.get('markdown','')
            if remote.get('truncated'): raise ValueError('Die Zielseite ist zu groß für einen sicheren Abgleich.')
            if md.strip() and MARKER not in md: raise ValueError('Bitte die vorbereitete Literaturnotizen-Seite oder eine leere Seite verwenden. Andere Inhalte werden nicht überschrieben.')
            self.config={'token':token,'pageId':pid,'pageUrl':'https://www.notion.so/'+pid.replace('-',''),'remoteHash':digest(md)}
            atomic(self.file,json.dumps(self.config,ensure_ascii=False,indent=2))
        self.changed()
        return self.status()

    def disconnect(self):
        with self.lock:
            self.config={k:v for k,v in self.config.items() if k in ('pageId','pageUrl')}
            atomic(self.file,json.dumps(self.config));self.info={'state':'unconfigured','message':'Notion-Verbindung pausiert'}
        return self.status()

    def sync(self):
        md=document(self.root,self.snapshot())
        atomic(self.data/'Literaturnotizen.md',md)
        with self.lock:
            if not self.config.get('token'): return
            content_hash=digest(md)
            if content_hash==self.config.get('localHash'):
                self.info={'state':'synced','message':'In Notion gespeichert'};return
            self.info={'state':'syncing','message':'Wird an Notion übertragen …'}
            path=f"pages/{self.config['pageId']}/markdown"
            remote=self.request('GET',path+'?markdown_version=v2')
            if remote.get('truncated'): raise ValueError('Notion-Seite unvollständig geladen. Lokale Daten sind sicher.')
            if digest(remote.get('markdown','')) != self.config.get('remoteHash'):
                self.info={'state':'conflict','message':'Die Notion-Seite wurde außerhalb der Bibliothek geändert. Abgleich pausiert; lokale Notizen bleiben gespeichert.'};return
            result=self.request('PATCH',path,{'type':'replace_content','replace_content':{'new_str':md},'allow_async':False,'markdown_version':'v2'})
            if result.get('object')=='async_task' or result.get('warnings') or result.get('truncated'):
                raise ValueError('Notion hat die Übertragung nicht vollständig bestätigt. Bitte den Seiteninhalt prüfen.')
            saved=result.get('markdown')
            if saved is None: saved=self.request('GET',path+'?markdown_version=v2').get('markdown','')
            self.config.update(remoteHash=digest(saved),localHash=content_hash,lastSynced=time.strftime('%Y-%m-%dT%H:%M:%S'))
            atomic(self.file,json.dumps(self.config,ensure_ascii=False,indent=2))
            self.info={'state':'synced','message':'In Notion gespeichert'}

    def worker(self):
        while True:
            self.event.wait();self.event.clear()
            # Collapse typing bursts, but persist local state immediately elsewhere.
            while self.event.wait(3): self.event.clear()
            try: self.sync()
            except Exception as e:
                message=str(e) if isinstance(e,ValueError) else 'Notion ist momentan nicht erreichbar.'
                with self.lock: self.info={'state':'error','message':message+' Lokal gespeichert; erneuter Versuch in einer Minute.'}
                if not self.event.wait(60): self.event.set()
