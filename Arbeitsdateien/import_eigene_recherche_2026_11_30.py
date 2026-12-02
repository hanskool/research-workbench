from pathlib import Path
import json,shutil,datetime,re
ROOT=Path(__file__).resolve().parents[1]
D=json.loads((ROOT/'Recherche-Daten.json').read_text())
backup=ROOT/'Sicherungen'/('Vor_Eigener_Recherche_'+datetime.datetime.now().strftime('%Y-%m-%d_%H-%M-%S'))
backup.mkdir()
for rel in ['Recherche-Daten.json','hero-ui/src/main.jsx','hero-ui/src/Reader.jsx','Literaturdatenbank.html','Meine Bibliothek/Notizen.json']:
 dest=backup/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/rel,dest)
new=[
 dict(title='Devising Scrutable User Models for Time Management Assistants',doi='10.1145/3631700.3665182',year=2024,authorList=['Jovan Jeromela','Owen Conlan'],venue='UMAP Adjunct 2024',kind='Konferenzbeitrag',topics=[1,2,8,9,10],aiFit=5,
 summary='Der Beitrag untersucht konzeptionell, wie Menschen die Nutzermodelle proaktiver Zeitmanagement-Assistenten einsehen und verstehen können. Er beschreibt einen Kalender-Prototyp und zwei geplante Studien. Im Mittelpunkt stehen nachvollziehbare Personalisierung, Datenkontrolle und passende Erwartungen an den Assistenten.',
 relevance='Direkte Grundlage für dein Feedbacksystem: Der Beitrag verbindet die sichtbare Darstellung eines Nutzermodells mit dessen interner Struktur und den Handlungsmöglichkeiten eines persönlichen Assistenten.',
 insights=['Unterscheidet das Untersuchen und Verstehen eines Modells von der eigentlichen Kontrolle und Änderung des Modells.','Schlägt kontextbezogene Visualisierungen und textuelle Begründungen für Kalenderempfehlungen vor.','Die beschriebene Aufgabenstudie mit Think-aloud und Fokusgruppen sowie die Langzeitstudie sind geplant; der Beitrag berichtet noch keine Ergebnisse dieser Studien.'],
 limitations='Konzeptioneller Projektbericht mit geplanten Studien; kein empirischer Nachweis, dass die vorgeschlagenen Oberflächen Vertrauen oder Verständlichkeit verbessern.'),
 dict(title='Empowering People to Harness and Control their Multimodal Data in Scrutable User models',doi='10.1145/3664647.3680509',year=2024,authorList=['Judy Kay'],venue='ACM Multimedia 2024',kind='Konferenzbeitrag',topics=[1,7,8,10],aiFit=4,
 summary='Dieses zweiseitige Vortragsabstract beschreibt einsehbare Nutzermodelle für langfristige, multimodale persönliche Daten. Judy Kay verweist auf Beispiele aus Wearables, persönlicher Selbstbeobachtung und Lernumgebungen. Ziel ist, dass Menschen ihre Daten zur Reflexion nutzen und deren Verwendung kontrollieren können.',
 relevance='Verbindet den umfassenderen AI-Twin-Gedanken mit einsehbaren Modellen und persönlicher Reflexion. Besonders relevant für die Frage, wie Unsicherheit und unterschiedliche Datenquellen verständlich dargestellt werden.',
 insights=['Einsehbare Modelle werden als nutzerzentrierter Zugang zu erklärbarer KI beschrieben.','Die Forschungsagenda nennt Unsicherheitskommunikation sowie unterschiedliche Oberflächen für schnelle und gründliche Auseinandersetzung.','Fallstudien werden angekündigt und referenziert; ihre Methoden und Ergebnisse müssen in den jeweiligen Originalpublikationen nachgelesen werden.'],
 limitations='Vortragsabstract, keine eigenständige detaillierte Evaluationsstudie. Die erwähnte große Datenbasis gehört zu einer referenzierten Fallstudie.'),
 dict(title='“As Long as It Does What I Want, I’d Be Happy to Trust It”: Exploring User Perspectives on a Scrutable Assistant for Time Management',doi='10.1145/3774935.3806186',year=2026,authorList=['Jovan Jeromela','Matt Murtagh White','Jasmina Gajcin','Alok Debnath','Dipto Barman','Owen Conlan'],venue='UMAP 2026',kind='Konferenzbeitrag',topics=[1,2,8,10,12,14],aiFit=5,
 summary='In einer aufgabenbasierten Studie erprobten 22 Personen den einsehbaren Zeitmanagement-Assistenten SIPA4TM und diskutierten ihn anschließend in Fokusgruppen. Das System verbindet regelbasierte Vorschläge mit Einblicken in sein Nutzermodell und abgestuften Berechtigungen. Die qualitative Auswertung untersucht Vertrauen, Erwartungen und die tatsächliche Nutzung der Einblicksmöglichkeiten.',
 relevance='Besonders nahe an deiner Studie: Zeigt, dass angebotene Modelleinblicke nicht automatisch genutzt werden und dass Kontrolle im Verhältnis zum erwarteten Nutzen betrachtet werden muss. Hilfreich für Aufgaben, Think-aloud-Auswertung und Interpretation deiner drei Konzepte.',
 insights=['Teilnehmende untersuchten das System häufig zielgerichtet durch Ausprobieren statt durch direkte Betrachtung des Nutzermodells.','Erwartete Folgen für Zeitaufwand, Selbstbild und soziale Stellung beeinflussten, ob Menschen dem Assistenten vertrauen wollten und Modelleinblicke sinnvoll fanden.','Die Autoren schlagen abgestufte Fähigkeiten und Berechtigungen, explizite Unsicherheit und eine an Nutzererwartungen orientierte Gestaltung vor.'],
 limitations='Explorative Studie mit 22 Personen, Rollenspiel und standardisierter Einführung; keine Langzeitstudie mit eigenen Kalenderdaten und kein Vergleich deiner drei Persönlichkeits-Feedbackkonzepte.'),
 dict(title='Privacy Dashboards: The Impact of the Type of Personal Data and User Control on Trust and Perceived Risk',doi='10.1145/3386392.3399557',year=2020,authorList=['Eelco Herder','Olaf van Maaren'],venue='UMAP Adjunct 2020',kind='Konferenzbeitrag',topics=[1,8,10,12],aiFit=4,
 summary='Die Studie vergleicht in einem experimentellen Webshop verschiedene Datenschutz-Dashboards mit insgesamt 97 Teilnehmenden; fünf wurden zusätzlich interviewt. Variiert werden die sichtbaren Datentypen und die Möglichkeit, Daten zu ändern oder zu löschen. Untersucht werden Vertrauen, wahrgenommenes Datenschutzrisiko und Kaufabsicht.',
 relevance='Relevant für die Unterscheidung zwischen erhobenen Informationen und daraus abgeleiteten Zuschreibungen. Hilft zu begründen, warum das Sichtbarmachen eines persönlichen Modells auch Unbehagen oder Misstrauen auslösen kann.',
 insights=['Gegenüber einer reinen Datenschutzerklärung gingen Dashboards mit höherem Vertrauen und geringerem wahrgenommenem Datenschutzrisiko einher.','Das Weglassen abgeleiteter Daten war mit günstigeren Bewertungen verbunden; die Art der sichtbaren Daten spielte eine wichtige Rolle.','Der zusätzliche Vertrauensunterschied durch Bearbeitungs- und Löschmöglichkeiten erreichte mit p = 0,084 nicht das übliche 5-Prozent-Signifikanzniveau; kein signifikanter Unterschied bei Risiko oder Kaufabsicht.'],
 limitations='97 Teilnehmende auf neun Bedingungen verteilt, kleine Gruppen und Webshop-Kontext. Die Formulierung zur Signifikanz des Kontrolleffekts ist im Artikel uneinheitlich; maßgeblich ist der berichtete p-Wert in Abschnitt 4.1.'),
 dict(title='Enabling User Agency in Scalable Content Recommendations with Large Language Models',doi='10.65109/CBUQ6936',year=2026,authorList=['Yucheng Li','Gerrit J.J. Van den Burg','Wei Liu','Zhunxuan Wang','Abhishek Tripathi','Murat Sensoy'],venue='AAMAS 2026',kind='Konferenzbeitrag',topics=[2,8,10,13,15],aiFit=4,
 summary='Der Beitrag stellt eine Empfehlungsarchitektur mit persönlichen Agenten und bearbeitbaren Interessenprofilen in natürlicher Sprache vor. Einzelne Profileinträge haben lernbare Gewichte; ein gemeinsamer Embedding-Raum ermöglicht effiziente Inhaltssuche. Die technische Evaluation nutzt Nachrichten- und Buchdaten aus MIND und Goodreads.',
 relevance='Relevant für eine mögliche technische Weiterverwendung korrigierter Profilannahmen: Lesbare Einträge können mit einer maschinenverarbeitbaren Repräsentation verbunden werden. Das Paper modelliert Interessen für Empfehlungen und keine umfassende Persönlichkeit.',
 insights=['Trennt das lokale Lernen persönlicher Profile von der effizienten Suche auf Anbieterseite.','Berichtet auf MIND und Goodreads bessere Empfehlungswerte als die untersuchten starken Vergleichsverfahren.','Editierbarkeit und Übertragbarkeit sind Architekturziele; die berichtete Evaluation ist kein Nachweis subjektiv erlebter Kontrolle oder guter Bedienbarkeit einer Feedbackoberfläche.'],
 limitations='Technische Benchmark-Evaluation mit Empfehlungsdaten. Die Übertragbarkeit auf Persönlichkeitsannahmen und das Erleben der Profilbearbeitung muss separat untersucht werden.')
]
ids=['10.1145/3631700.3665182','10.1145/3664647.3680509','10.1145/3774935.3806186','10.1145/2395123.2395129','10.1145/3386392.3399557','10.1145/3477495.3531873','10.1145/3331184.3331211','10.65109/CBUQ6936']
created=[]
for p in new:
 if any(x.get('doi','').lower()==p['doi'].lower() for x in D['papers']):continue
 p['id']=max(x['id'] for x in D['papers'] if isinstance(x['id'],int))+1
 topics=p.pop('topics');publisher='IFAAMAS' if p['doi'].startswith('10.65109/') else 'ACM'
 p.update(authors=', '.join(p['authorList']),url='https://dl.acm.org/doi/'+p['doi'],alternative='',origin='Eigene Recherche',addedDate='2026-11-30',evidence='Bereitgestellte Original-PDF geprüft; Methoden, Ergebnisse und Grenzen getrennt dargestellt.',evidenceUrl='https://doi.org/'+p['doi'],aiDate='2026-11-30',aiReason='KI-Einschätzung: '+p['relevance'],citations=None,citationSource=None,citationUrl='',citationDate=None,publicationSource={'label':publisher,'publisher':publisher,'type':'Verlag / Fachgesellschaft','basis':'Publikationsangabe in der vom Nutzer bereitgestellten Original-PDF','url':'https://dl.acm.org/doi/'+p['doi']},publicationHost='dl.acm.org',provenance=[],discoverySources=[],provenanceStatus='Vom Nutzer bereitgestellt',originNote='Von Johannes Specht selbst recherchiert und am 30.11.2026 mit Titel, DOI-Link und PDF bereitgestellt. Der konkrete vorherige Suchweg wurde nicht angegeben.')
 D['papers'].append(p);created.append(p['id'])
 for topic in topics:D['assignments'].append({'topic':topic,'rank':1+max([a['rank'] for a in D['assignments'] if a['topic']==topic],default=0),'paper':p['id']})
manifest=[]
for doi in ids:
 matches=[p for p in D['papers'] if p.get('doi','').lower()==doi.lower()];assert len(matches)==1,(doi,matches)
 p=matches[0];name=doi.split('/')[-1]+'.pdf'
 p['userResearch']={'by':'Johannes Specht','date':'2026-11-30','url':'https://dl.acm.org/doi/'+doi,'pdfName':name}
 record={'service':'Eigene Recherche · Johannes Specht','route':'Vom Nutzer mit Titel, DOI-Link und PDF bereitgestellt','query':'Keine Suchanfrage angegeben','status':'Original-PDF zugeordnet','hitTitle':p['title'],'url':'https://dl.acm.org/doi/'+doi,'match':'DOI und PDF-Titel','kind':'user-supplied','date':'2026-11-30'}
 if not any(x.get('kind')=='user-supplied' and x.get('date')=='2026-11-30' for x in p.get('provenance',[])):p.setdefault('provenance',[]).append(record)
 if 'Eigene Recherche · Johannes Specht' not in p.setdefault('discoverySources',[]):p['discoverySources'].append('Eigene Recherche · Johannes Specht')
 manifest.append({'id':p['id'],'doi':doi,'file':str(Path('/Users/johannesspecht/Downloads')/name),'title':p['title'],'new':p['id'] in created})
D['date']='2026-11-30'
(ROOT/'Recherche-Daten.json').write_text(json.dumps(D,ensure_ascii=False,indent=2))
(ROOT/'Arbeitsdateien/Eigene-Recherche-2026-11-30.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
print('New:',created,'Total:',len(D['papers']),'Backup:',backup)
for m in manifest:print(m['id'],'NEW' if m['new'] else 'EXISTING',m['title'])
