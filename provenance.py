"""Link publications to recorded search hits, never infer discovery from a publisher."""
import re,unicodedata,urllib.parse,collections,json

def norm(s):
 return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',str(s)).encode('ascii','ignore').decode().lower())
def urlkey(s):
 return urllib.parse.unquote(str(s)).lower().rstrip('/').replace('http://','https://').replace('www.','')
def doi(s):
 m=re.search(r'10\.\d{4,9}/[^\s?#]+',urllib.parse.unquote(str(s)),re.I)
 return m.group(0).lower().rstrip('/.,') if m else ''
def augment(db,data,root):
 searches={x['id']:x for x in data['protocol']}
 hits=[dict(r) for r in db.execute('select suche_id,titel,url from suchtreffer')]
 titles=collections.defaultdict(list);urls=collections.defaultdict(list);dois=collections.defaultdict(list)
 for h in hits:
  titles[norm(h['titel'])].append(h);urls[urlkey(h['url'])].append(h)
  if doi(h['url']):dois[doi(h['url'])].append(h)
 additions={a['paper']:a for a in data['additions']};aggregate=collections.defaultdict(set)
 for p in data['papers']:
  matched={}
  for h in titles[norm(p['title'])]:matched[(h['suche_id'],h['url'])]=(h,'Exakter Titelabgleich')
  for u in [p['url'],p.get('alternative','')]:
   if u:
    for h in urls[urlkey(u)]:matched[(h['suche_id'],h['url'])]=(h,'Exakter Linkabgleich')
  if p.get('doi'):
   for h in dois[p['doi'].lower()]:matched[(h['suche_id'],h['url'])]=(h,'DOI-Abgleich')
  records=[]
  for (sid,_),(h,method) in sorted(matched.items()):
   q=searches[sid];records.append({'searchId':sid,'service':q['service'],'route':q['route'],'query':q['query'],'status':q['status'],'hitTitle':h['titel'],'url':h['url'],'match':method,'kind':'recorded-hit'})
  a=additions.get(p['id'])
  if a:
   service='Consensus' if a['origin'].startswith('Consensus') else a['origin']
   records.append({'service':service,'route':a['origin'],'query':'','url':a['source'],'match':'Expliziter Ergänzungsnachweis','status':a['depth'],'kind':'addition'})
  p['provenance']=records
  p['discoverySources']=sorted({r['service'] for r in records})
  p['provenanceStatus']='Treffernachweis vorhanden' if records else 'Ursprünglicher Fundweg nicht dokumentiert'
  p['originNote']='Nachweise aus gespeicherten Treffern und Ergänzungsprotokollen. Kein Nachweis, in welcher Datenbank das Paper zuerst entdeckt wurde.' if records else 'Im ursprünglichen Bestand enthalten; kein eindeutig zuordenbarer Treffer gespeichert. Verlagslink und spätere Abstractprüfung belegen nicht den ursprünglichen Suchweg.'
  p['publicationHost']=urllib.parse.urlparse(p.get('alternative') or p['url']).hostname or ''
  for src in p['discoverySources']:aggregate[src].add(p['id'])
 searched=[]
 for service in sorted({q['service'] for q in data['protocol']}):
  qs=[q for q in data['protocol'] if q['service']==service]
  searched.append({'name':service,'searches':len(qs),'matchedPapers':len(aggregate.get(service,set())),'routes':list(dict.fromkeys(q['route'] for q in qs)),'statuses':list(dict.fromkeys(q['status'] for q in qs))})
 data['provenanceAudit']={'date':'2026-11-28','method':'Exakte Zuordnung über DOI, gespeicherten Link oder normalisierten vollständigen Titel; keine unscharfe Titelähnlichkeit. Ergänzungsnachweise separat. Ein Paper kann mehrere Fundstellen haben. Reihenfolge der Suche ist kein Beleg des ersten Fundes.','total':len(data['papers']),'matched':sum(bool(p['provenance']) for p in data['papers']),'unresolved':[p['id'] for p in data['papers'] if not p['provenance']],'sources':[{'name':k,'papers':len(v)} for k,v in sorted(aggregate.items())],'searchedSources':searched}
 (root/'Fundstellenpruefung.json').write_text(json.dumps({'audit':data['provenanceAudit'],'papers':[{'id':p['id'],'title':p['title'],'status':p['provenanceStatus'],'records':p['provenance']} for p in data['papers']]},ensure_ascii=False,indent=2))
