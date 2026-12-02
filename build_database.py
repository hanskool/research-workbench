"""Assemble the offline library from SQLite and verified metadata snapshots."""
import collections, json, pathlib, re, sqlite3, unicodedata
ROOT=pathlib.Path(__file__).resolve().parent
db=sqlite3.connect(ROOT/'Literatur.sqlite')
db.row_factory=sqlite3.Row
def records(sql):return [dict(r) for r in db.execute(sql)]
enrichment=json.loads((ROOT/'Metadaten-2026-11-28.json').read_text())
new=json.loads((ROOT/'Recherche-IEEE-AIS-CMMC-2026-11-28.json').read_text())['papers']
if (ROOT/'Ergaenzende-Kernliteratur.json').exists():new+=json.loads((ROOT/'Ergaenzende-Kernliteratur.json').read_text())['papers']
new_by_id={p['id']:p for p in new}
refinements=json.loads((ROOT/'Erkenntnisse-Kernliteratur.json').read_text()) if (ROOT/'Erkenntnisse-Kernliteratur.json').exists() else {}
for source in ['Erkenntnisse-Abstracts.json','Erkenntnisse-Weitere-Originalquellen.json','Erkenntnisse-Ergaenzender-Quellenabgleich.json']:
 if (ROOT/source).exists():refinements.update(json.loads((ROOT/source).read_text()))
papers=records('select id,titel as title,autoren as authors,jahr as year,publikationsort as venue,publikationstyp as kind,doi,paperlink as url,weiterer_link as alternative,kurzbeschreibung as summary from publikationen order by id')
topics=records('select id,kapitel as "group",thema as name,leitfrage as question from themen order by id')
assignments=records('select thema_id as topic,rang as rank,publikation_id as paper from zuordnung order by thema_id,rang')
additions=records('select publikation_id as paper,datum as date,herkunft as origin,lesetiefe as depth,hinweis as note,quellen_url as source from ergaenzungen')
adds={a['paper']:a for a in additions}
core={1,2,3,4,6,7,9,10,21,22,23,28,31,32,34,36,37,41,47,56,57,76,79,96,114,115,128,129,134,137,143,144,156,159,170,172,174,177,192,195,197,217,230,236,263,264,265,267,275,277,278,288}
transfer={14,19,24,25,26,35,48,51,53,54,60,61,62,65,68,69,72,74,75,80,85,89,90,91,92,93,94,97,102,103,104,105,106,107,109,110,111,112,113,116,117,118,119,120,121,124,125,126,127,130,132,133,135,136,139,140,141,142,145,146,147,148,149,150,151,152,153,154,155,163,165,166,168,169,171,179,184,185,186,187,188,189,190,191,198,199,200,201,202,203,204,206,207,208,210,212,213,214,215,218,219,220,221,223,224,225,226,227,228,229,232,234,237,238,239,240,241,245,246,247,248,249,250,251,252,253,254,255,256,257,258,260,261,262,268,270,271,273,274,276,282,283,284,286,287}
peripheral={70,71}
reason={5:'Unmittelbarer Bezug zur Kernfrage oder zentrale Grundlage für Instrument, Studiendesign oder Auswertung.',4:'Starker Bezug zu einem Baustein der Masterarbeit; der konkrete Anwendungskontext kann abweichen.',3:'Nützliche Übertragung aus einem angrenzenden System, Forschungsfeld oder technischen Ansatz.',2:'Ergänzender Hintergrund mit begrenzter Übertragbarkeit auf die geplante Studie.',1:'Nur entfernter Bezug zur Forschungsfrage.'}
def clean_name(s):
 s=s.strip()
 if ',' in s:
  a=s.split(',');s=' '.join(a[1:]).strip()+' '+a[0].strip()
 return re.sub(r'\s+',' ',s).strip()
author_names=collections.defaultdict(collections.Counter)
for m in enrichment.values():
 for a in m.get('authorRecords',[]):
  if a.get('id'):author_names[a['id']][clean_name(a['name'])]+=1
canon={i:c.most_common(1)[0][0] for i,c in author_names.items()}
for p in papers:
 i=p['id'];m=enrichment.get(str(i),{});n=new_by_id.get(i,{});a=adds.get(i,{})
 sentences=re.split(r'(?<=[.!?])\s+(?=[A-ZÄÖÜ])',p['summary'])
 p['relevance']=n.get('relevance') or m.get('relevance') or sentences[-1]
 p['insights']=n.get('insights') or [m.get('insight') or ' '.join(sentences[:-1]) or p['summary']]
 p['limitations']=n.get('limitations') or a.get('note') or 'Kurzbeschreibung als Arbeitshilfe; Befunde, Messinstrumente und Übertragbarkeit vor dem Zitieren im Original prüfen.'
 p['evidence']=n.get('readingDepth') or a.get('depth') or 'Bestehende Kurzbeschreibung; keine neue Volltextprüfung'
 p['aiFit']=5 if i in core else 2 if i in peripheral else 3 if i in transfer else 4
 p['aiReason']=reason[p['aiFit']]+' '+p['relevance']
 p['aiDate']='2026-11-28';p['citations']=m.get('citations');p['citationSource']=m.get('countProvider') or '';p['citationUrl']=m.get('countSource') or '';p['citationDate']=m.get('countDate') or ''
 ars=m.get('authorRecords',[])
 names=[canon.get(x.get('id'),clean_name(x['name'])) for x in ars] if ars else [clean_name(x) for x in m.get('authors',[])]
 if not names:names=n.get('authors') or [x.strip() for x in p['authors'].split(',') if x.strip()]
 p['authorList']=list(dict.fromkeys(names));p['origin']=n.get('sourceDatabase') or ('Consensus / ergänzender Quellenabgleich' if i>256 else 'Ausgangsrecherche');p['addedDate']=a.get('date','2026-11-16')
 if str(i) in refinements:
  p['insights']=refinements[str(i)]['insights'];p['evidence']=refinements[str(i)]['evidence']
  p['relevance']=refinements[str(i)].get('relevance') or p['relevance']
  p['evidenceUrl']=refinements[str(i)].get('evidenceUrl') or p['url']
 if i==76:
  p['insights']=['Bei 1.052 Personen erreichte die Kombination aus Interviews und Fragebogendaten 72,8 % Übereinstimmung bei zurückgehaltenen GSS-Antworten; die zweiwöchige Wiederholungsübereinstimmung der Menschen lag bei 79,5 %.','Mehrere Verzerrungen wurden geringer, verschwanden aber nicht; incentivierte ökonomische Entscheidungen wurden durch die reicheren Selbstauskünfte nicht besser vorhergesagt.']
  p['relevance']='Zentrale Grundlage für die Kombination von Interview und Fragebogen; begründet keine automatische Validität eines kurzen Persönlichkeitsinterviews.'
  p['limitations']='Version 4 vom 16.11.2026, Erstfassung 2024; zweistündige Interviews statt der geplanten 20 Minuten. Die Analyse betrifft simulierte Antworten, nicht die Gebrauchstauglichkeit eines Feedbacksystems.'
  p['evidence']='Abstract der Originalfassung v4 geprüft; frühere Fassungen unter derselben Quellen-ID.'
 p['aiReason']=reason[p['aiFit']]+' '+p['relevance']
publication_sources=json.loads((ROOT/'Publikationsquellen.json').read_text()) if (ROOT/'Publikationsquellen.json').exists() else {}
for p in papers:p['publicationSource']=publication_sources.get(str(p['id']),{'label':p['venue'],'type':'Publikationsort','basis':'Vorhandene bibliografische Angaben'})
data={'date':'2026-11-28','papers':papers,'topics':topics,'assignments':assignments,'additions':additions,'protocol':records('select id,thema_id as topic,quelle as service,suchweg as route,suchanfrage as query,anzahl as count,bedeutung_der_anzahl as unit,status from suchprotokoll order by id')}
for q in data['protocol']:
 q['service']={'IEEE':'IEEE Xplore','Communication & Mass Media Complete (CMMC)':'CMMC'}.get(q['service'],q['service'])
from provenance import augment
augment(db,data,ROOT)
with db:
 db.execute('create table if not exists paper_analyse(publikation_id integer primary key references publikationen(id), daten_json text not null)')
 for p in papers:db.execute('insert or replace into paper_analyse values(?,?)',(p['id'],json.dumps(p,ensure_ascii=False)))
 db.execute('insert into methode values(?,?) on conflict(aspekt) do update set beschreibung=excluded.beschreibung',('Aktueller Umfang',f"{len(papers)} verschiedene Publikationen; ergänzt um 2 IEEE-, 4 AIS- und 3 CMMC-Arbeiten sowie einen weiteren Kernliteraturabgleich. Themenzuordnungen sind Mehrfachzuordnungen und keine unabhängigen Publikationen."))
payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
(ROOT/'Recherche-Daten.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
if (ROOT/'hero-ui/package.json').exists():
 import subprocess, shutil
 subprocess.run(['npm','run','build'],cwd=ROOT/'hero-ui',check=True)
 shutil.copyfile(ROOT/'hero-ui/dist/index.html',ROOT/'Literaturdatenbank.html')
elif (ROOT/'ui.js').exists():
 template=(ROOT/'ui-template.html').read_text()
 html=template.replace('__DATASET_JSON__',payload).replace('__CSS__',(ROOT/'ui.css').read_text()).replace('__JS__',(ROOT/'ui.js').read_text())
 assert '__DATASET_JSON__' not in html and '__CSS__' not in html and '__JS__' not in html
 (ROOT/'Literaturdatenbank.html').write_text(html)
assert db.execute('pragma integrity_check').fetchone()[0]=='ok'
assert not db.execute('pragma foreign_key_check').fetchall()
print(json.dumps({'papers':len(papers),'citation_counts':sum(p['citations'] is not None for p in papers),'assignments':len(assignments),'summaries':len([p for p in papers if p['relevance'] and p['insights']]),'scores':dict(collections.Counter(p['aiFit'] for p in papers))}))
