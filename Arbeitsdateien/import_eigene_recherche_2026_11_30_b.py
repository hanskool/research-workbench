from pathlib import Path
import json,shutil,datetime
R=Path(__file__).resolve().parents[1];D=json.loads((R/'Recherche-Daten.json').read_text());P=json.loads((R/'Produktrecherche-2026-11-28.json').read_text())
b=R/'Sicherungen'/('Vor_Eigener_Recherche_B_'+datetime.datetime.now().strftime('%Y-%m-%d_%H-%M-%S'));b.mkdir()
for f in ['Recherche-Daten.json','Produktrecherche-2026-11-28.json','Meine Bibliothek/Notizen.json']:
 dest=b/f;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(R/f,dest)
items=[
 dict(title='Practices for Governing Agentic AI Systems',year=2023,publicationDate='2023-12-14',authorList=['Yonadav Shavit','Sandhini Agarwal','Miles Brundage','Steven Adler',"Cullen O’Keefe",'Rosie Campbell','Teddy Lee','Pamela Mishkin','Tyna Eloundou','Alan Hickey','Katarina Slama','Lama Ahmad','Paul McMillan','Alex Beutel','Alexandre Passos','David G. Robinson'],venue='OpenAI',kind='Whitepaper',url='https://openai.com/index/practices-for-governing-agentic-ai-systems/',alternative='https://cdn.openai.com/papers/practices-for-governing-agentic-ai-systems.pdf',topics=[1,10,13],aiFit=3,
 summary='Das Whitepaper beschreibt Verantwortlichkeiten beim Einsatz weitgehend selbstständig handelnder KI-Systeme. Es schlägt sieben Praktiken vor, darunter begrenzte Handlungsspielräume, nachvollziehbare Aktivitäten und die Möglichkeit, ein System zu unterbrechen. Offene Fragen zur Umsetzung werden ausdrücklich benannt.',
 relevance='Begründet, warum Nutzende die Aktivitäten und Grenzen eines persönlichen Agenten verstehen und kontrollieren können sollten. Ergänzt den Kontext deiner Arbeit, untersucht aber keine Persönlichkeitsprofile oder Feedbackoberflächen.',
 insights=['Unterscheidet Rollen und Verantwortlichkeiten im Lebenszyklus agentischer Systeme.','Betont Aufgabenprüfung, Freigaben, geeignete Voreinstellungen, Nachvollziehbarkeit, Monitoring, Zurechenbarkeit und Unterbrechbarkeit.','Die Praktiken sind Vorschläge für Governance und Systemgestaltung; ihre Wirksamkeit wird nicht durch eine vergleichende Nutzerstudie belegt.'],
 limitations='Whitepaper des Anbieters, keine empirische HCI-Vergleichsstudie. Breiter Agentenbezug statt spezifischer Untersuchung persönlicher Modellannahmen.',pdfName='practices-for-governing-agentic-ai-systems.pdf'),
 dict(title='Eine stärkere Grundlage für die Erinnerung in ChatGPT',year=2026,publicationDate='2026-06-04',authorList=['OpenAI'],venue='OpenAI',kind='Webbeitrag',url='https://openai.com/de-DE/index/chatgpt-memory-dreaming/',alternative='',topics=[1,2,8,10,13],aiFit=5,
 summary='OpenAI beschreibt Dreaming als Hintergrundprozess, der Erinnerungen aus früheren Gesprächen zusammenführt und aktualisiert. Eine sichtbare Zusammenfassung ermöglicht laut Anbieter Einblick und Korrekturen. Die Veröffentlichung erläutert interne Bewertungen von Kontextnutzung, Präferenzen und zeitlicher Aktualität.',
 relevance='Konkrete Produktreferenz für verständliche, korrigierbare persönliche Annahmen und den Umgang mit veralteten Informationen.',
 insights=['Erinnerungen werden über mehrere Gespräche hinweg synthetisiert.','Die beschriebene Zusammenfassung erlaubt Ergänzungen, Aktualisierungen und Hinweise zur Verwendung einzelner Themen.','Bewertet werden Erinnerungsfunktionen; ein Vergleich deiner drei Gestaltungskonzepte wird nicht berichtet.'],
 limitations='Anbieterbericht, keine unabhängig begutachtete HCI-Studie. Beschriebene Produktfunktionen können je nach Version und Freischaltung abweichen.',pdfName=None),
 dict(title='The components of agent memory',year=2026,publicationDate='2026-11-06',authorList=['Anthropic'],venue='Anthropic Engineering',kind='Webbeitrag',url='https://www.anthropic.com/research/components-of-agent-memory',alternative='',topics=[2,7,10,13,15],aiFit=4,
 summary='Anthropic beschreibt Agentengedächtnis als gespeicherten Kontext außerhalb der Modellgewichte. Der Beitrag unterscheidet Gesprächsprotokolle, Notizen, strukturierte Repräsentationen und vorab geladenen Kontext. Hintergrundverarbeitung soll diese Ebenen ordnen und Fehler anhand der ursprünglichen Quellen korrigieren.',
 relevance='Hilfreich für die Trennung zwischen Ausgangsdaten, abgeleiteten Annahmen und tatsächlich verwendetem Kontext im Feedbacksystem.',
 insights=['Gespeicherte Annahmen können falsch sein oder mit der Zeit veralten.','Dreaming prüft und verdichtet Erinnerungen; der Nutzen hängt von Aufgabe, Modell und Struktur ab.','Die Beispiele und technischen Evaluationen untersuchen keine Feedbackoberfläche für Persönlichkeitsannahmen.'],
 limitations='Technischer Anbieterbeitrag mit internen Evaluationen; kein unabhängiger Nachweis von Usability oder psychologischer Gültigkeit eines persönlichen Profils.',pdfName=None)
]
manifest=[]
for p in items:
 pdf=p.pop('pdfName');topics=p.pop('topics');matches=[x for x in D['papers'] if x.get('url','').rstrip('/')==p['url'].rstrip('/') or x['title'].lower()==p['title'].lower()]
 if matches:entry=matches[0];new=False
 else:
  p['id']=max(x['id'] for x in D['papers'] if isinstance(x['id'],int))+1
  p.update(doi='',authors=', '.join(p['authorList']),origin='Eigene Recherche',addedDate='2026-11-30',aiDate='2026-11-30',aiReason='KI-Einschätzung: '+str(p['aiFit'])+'/5; '+('direkter Bezug zur Profilkorrektur.' if p['aiFit']==5 else 'technische oder konzeptionelle Ergänzung.'),citations=None,citationSource=None,citationUrl='',citationDate=None,evidence='Original-PDF und offizielle Veröffentlichungsseite geprüft.' if pdf else 'Offizieller Anbieterbeitrag geprüft am 30.11.2026; Herstellerangaben als solche eingeordnet.',evidenceUrl=p['url'],publicationSource={'label':'Anthropic' if 'anthropic.com' in p['url'] else 'OpenAI','publisher':'Anthropic' if 'anthropic.com' in p['url'] else 'OpenAI','type':'Unternehmenspublikation','basis':'Offizielle Veröffentlichungsseite','url':p['url']},provenance=[],discoverySources=[],provenanceStatus='Vom Nutzer bereitgestellt',originNote='Von Johannes Specht am 30.11.2026 bereitgestellt; der vorherige Suchweg wurde nicht angegeben.',publicationHost='anthropic.com' if 'anthropic.com' in p['url'] else 'openai.com')
  D['papers'].append(p);entry=p;new=True
  for t in topics:D['assignments'].append({'topic':t,'rank':max([x['rank'] for x in D['assignments'] if x['topic']==t],default=0)+1,'paper':entry['id']})
 manifest.append({'id':entry['id'],'url':entry['url'],'file':str(Path('/Users/johannesspecht/Downloads')/pdf) if pdf else None,'new':new})
for pid,url,pdf in [(11,'https://841.io/doc/scrutable-recs.pdf','scrutable-recs.pdf'),(275,'https://arxiv.org/abs/2505.04260v3','2505.04260v3.pdf')]:
 entry=next(p for p in D['papers'] if p['id']==pid)
 entry['evidence']='Bereitgestellte Original-PDF geprüft am 30.11.2026; '+('arXiv-Version 3 vom 25.07.2026 mit UIST-2026-Titel und DOI.' if pid==275 else 'SIGIR-2022-Positionspapier; identisch mit dem bereits erfassten Werk.')
 if pid==275:
  entry['authorList'][-1]='D Shin';entry['authors']=', '.join(entry['authorList'])
  entry['titleAliases']=list(dict.fromkeys(entry.get('titleAliases',[])+['Steerable Chatbots: Personalizing LLMs with Preference-Based Activation Steering']))
  entry['insights']=['Vergleicht SELECT mit direktem Präferenzregler, CALIBRATE mit vorbereitenden Auswahlentscheidungen und LEARN mit im Dialog erschlossenen Präferenzen.','Eine explorative Within-Subject-Studie mit 14 Personen untersucht die drei Konzepte und einen promptingbasierten Vergleichsansatz.','Teilnehmende bewerteten direkte Kontrolle, Anpassbarkeit, Transparenz und Fortbestand von Einstellungen unterschiedlich; untersucht wird Antwortpersonalisierung statt Korrektur eines Persönlichkeitsmodells.']
 manifest.append({'id':pid,'url':url,'file':str(Path('/Users/johannesspecht/Downloads')/pdf),'new':False})
for m in manifest:
 p=next(p for p in D['papers'] if p['id']==m['id']);contribution={'by':'Johannes Specht','date':'2026-11-30','url':m['url'],'pdfName':Path(m['file']).name if m['file'] else None}
 if p.get('userResearch') and p['userResearch']!=contribution:p.setdefault('userResearchReferences',[]).append(contribution)
 else:p['userResearch']=contribution
 source={'service':'Eigene Recherche · Johannes Specht','route':'Vom Nutzer bereitgestellter Link'+(' und PDF' if m['file'] else ''),'query':'Keine Suchanfrage angegeben','status':'Originalquelle geprüft','hitTitle':p['title'],'url':m['url'],'match':'Titel / DOI / Originalquelle','kind':'user-supplied','date':'2026-11-30'}
 if not any(x.get('kind')=='user-supplied' and x.get('url')==m['url'] for x in p.get('provenance',[])):p.setdefault('provenance',[]).append(source)
 if 'Eigene Recherche · Johannes Specht' not in p.setdefault('discoverySources',[]):p['discoverySources'].append('Eigene Recherche · Johannes Specht')
for product in P['products']:
 for pid,url,title in [('chatgpt','https://openai.com/de-DE/index/chatgpt-memory-dreaming/','Dreaming: Hintergrundverarbeitung und Korrektur persönlicher Erinnerungen'),('claude','https://www.anthropic.com/research/components-of-agent-memory','Agent Memory: Ebenen, Quellenprüfung und Dreaming')]:
  if product['id']==pid and not any(x['url']==url for x in product['sources']):product['sources'].append({'title':title,'url':url,'researchedBy':'Johannes Specht','addedDate':'2026-11-30'})
D['date']='2026-11-30'
(R/'Recherche-Daten.json').write_text(json.dumps(D,ensure_ascii=False,indent=2));(R/'Produktrecherche-2026-11-28.json').write_text(json.dumps(P,ensure_ascii=False,indent=2));(R/'Arbeitsdateien/Eigene-Recherche-2026-11-30-B.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
print('Total',len(D['papers']));print(json.dumps(manifest,ensure_ascii=False,indent=2))
