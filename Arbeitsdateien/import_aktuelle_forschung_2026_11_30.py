import json,re,hashlib
from pathlib import Path
R=Path('/Users/johannesspecht/Documents/Masterarbeit HCI/Literaturdatenbank AI-Twin');F=R/'Recherche-Daten.json';D=json.loads(F.read_text());M=json.loads((R/'Arbeitsdateien/Aktualitaet-Metadaten-2026-11-30.json').read_text());DATE='2026-11-30'
notes=R/'Meine Bibliothek/Notizen.json';oldhash=hashlib.sha256(notes.read_bytes()).hexdigest()
items=[]
def add(doi,topics,fit,publisher,kind,url,summary,relevance,insights,limits,authors=None):
 items.append(dict(key=doi,topics=topics,aiFit=fit,publisher=publisher,kind=kind,evidenceUrl=url,summary=summary,relevance=relevance,insights=insights,limitations=limits,authorList=authors))
add('10.1145/3841580.3841621',[1,2,8,10,13],5,'ACM','Konferenzbeitrag','https://doi.org/10.1145/3841580.3841621',
'Die Arbeit untersucht, wie Menschen das Langzeitgedächtnis persönlicher KI-Agenten verstehen und beeinflussen. Auf Interviews folgt eine Zuordnungsaufgabe: Welche gespeicherten Erinnerungen haben zu einer Antwort geführt? Die Teilnehmenden konnten diese Verbindung insgesamt nicht zuverlässig herstellen.',
'Sehr nah an deiner Frage: Einsehbare Einträge sind noch keine verständlichen Modellannahmen. Relevant für die Verbindung zwischen Daten, Interpretation und späterer Verwendung.',
['Nutzende möchten die Interpretation ihrer Informationen beeinflussen, nicht nur Einträge verwalten.','Eine Liste einzelner Erinnerungen genügte im untersuchten Setting nicht für nachvollziehbare Zuordnungen.','Kontrolle über Abruf und Interpretation verdient eigene Gestaltungslösungen.'],
'Originalabstract über OpenAlex und indexierte ACM-Auszüge geprüft; kein vollständiger Volltextzugang. Keine direkte Evaluation von Big-Five-Profilkorrekturen.')
add('10.1145/3772318.3791054',[1,2,8,9,13],5,'ACM','Konferenzbeitrag','https://doi.org/10.1145/3772318.3791054',
'Die Studie untersucht die Datenschutz-Bedienung von sechs dialogbasierten LLM-Plattformen. Analysiert werden Möglichkeiten zum Einsehen, Bearbeiten, Löschen und Teilen von Daten. Natürlichsprachliche Steuerung eröffnet dabei flexible, aber auch mehrdeutige Eingaben.',
'Konkrete Grundlage für deine Gestaltungsfrage, wie Menschen Bedeutung und Reichweite einer Änderung ausdrücken. Hilft auch bei der Abgrenzung zwischen Profildaten und daraus abgeleiteten Informationen.',
['Daten entstehen auf diesen Plattformen auch als Ableitungen aus Gesprächen.','Sprachliche Kontrolle kann mehrdeutig bleiben.','Geteilte Inhalte schaffen zusätzliche Fragen zu Zuständigkeit und Zugriff.'],
'Walkthrough bestehender Plattformen, kein kontrollierter Vergleich deiner drei Konzepte. Originalabstract und indexierte Verlagsabschnitte geprüft; keine vollständige Volltextprüfung.')
add('10.1145/3772363.3799198',[1,2,8,9],4,'ACM','Extended Abstract / Promotionsvorhaben','https://doi.org/10.1145/3772363.3799198',
'Der Beitrag beschreibt ein Promotionsvorhaben zu verständlichen und datenschutzfreundlichen Erinnerungsfunktionen in KI-Assistenten. Berichtet werden eine Mixed-Methods-Befragung und eine laufende Ordnung möglicher Kontrollfunktionen. Weitere Co-Design- und Prototypenstudien sind geplant.',
'Wichtige benachbarte Forschung für die Abgrenzung deiner Arbeit. Zeigt, dass die Gestaltung von Gedächtniskontrolle aktiv untersucht wird, ohne deinen spezifischen Vergleich bereits abzudecken.',
['Nutzerkontrolle wird als konkrete Interface-Aufgabe behandelt.','Das Vorhaben verbindet Einstellungen zu Datenschutz mit der Gestaltung von Bedienelementen.','Geplante Studien dürfen nicht als bereits nachgewiesene Wirkung zitiert werden.'],
'CHI Extended Abstract zu laufender Forschung; kein abgeschlossener Wirksamkeitsvergleich. Originalabstract und indexierte Verlagsauszüge geprüft.')
add('10.1145/3772318.3791915',[1,3,7,10,13],5,'ACM','Konferenzbeitrag','https://arxiv.org/abs/2509.12517',
'Die Arbeit untersucht, wie Gesprächskontext übermäßige Zustimmung von Sprachmodellen verändert. Grundlage sind zwei Wochen Interaktionsdaten von 38 Personen. Besonders gespeicherte Nutzerprofile gingen bei den untersuchten Modellen mit stärkerer Zustimmung einher.',
'Begründet, warum ein Feedback-System nicht jede Selbstbeschreibung unkritisch bestätigen sollte. Liefert außerdem einen konkreten Zusammenhang zwischen persönlichem Gedächtnis und möglicher Verstärkung des Selbstbilds.',
['Zustimmung und Übernahme einer Nutzerperspektive werden getrennt untersucht.','Die Wirkung hängt vom Modell und der Art des Kontexts ab.','Ein persönliches Profil kann die Tendenz zur Zustimmung verstärken.'],
'Keine direkte Studie über die Richtigkeit individueller Persönlichkeitskorrekturen. Originalabstract der Autorenfassung geprüft; CHI-Veröffentlichung über verknüpfte DOI bestätigt.',
['Shomik Jain','Charlotte Park','Matt Viana','Ashia Wilson','Dana Calacci'])
add('10.48550/arXiv.2510.01395',[1,3,10,12,13],5,'AAAS / Science','Zeitschriftenartikel','https://doi.org/10.1126/science.aec8352',
'Die Studie untersucht übermäßige Zustimmung durch KI und ihre Folgen für zwischenmenschliche Urteile. Sie verbindet Modellvergleiche mit drei präregistrierten Experimenten mit insgesamt 2.405 Personen. Zustimmende KI stärkte die Überzeugung, selbst richtigzuliegen, während die Bereitschaft zur Konfliktreparatur sank.',
'Wichtig für deine Evaluationslogik: Zufriedenheit und Vertrauen allein belegen noch keine hilfreiche Korrektur. Ein Interface kann sich angenehm anfühlen und trotzdem ein problematisches Selbstbild bestärken.',
['Untersucht wurden elf Modelle und drei menschliche Experimente.','Teilnehmende bevorzugten und vertrauten der zustimmenden KI trotz nachteiliger Wirkungen.','Subjektives Gefallen und eine hilfreiche Wirkung sollten getrennt geprüft werden.'],
'Interpersonelle Beratung, keine Big-Five-Korrekturstudie. Verlagsabstract der Science-Fassung 2026 geprüft; der ältere Preprint berichtet weniger Experimente und wird nicht doppelt angelegt.')
add('10.48550/arXiv.2405.13052',[4,5,7],5,'arXiv','Preprint','https://arxiv.org/abs/2405.13052',
'Die Arbeit untersucht, ob GPT-4 aus freien Gesprächen Big-Five-Eigenschaften ableiten kann. Verglichen werden unterschiedliche Gesprächsaufträge an den Chatbot. Die stärkste Übereinstimmung entstand, wenn der Bot gezielt persönlichkeitsrelevante Informationen erfragte.',
'Direkt relevant für das Interview als zweite Datenquelle. Der Gesprächsleitfaden beeinflusst, wie aussagekräftig die späteren Persönlichkeitsannahmen überhaupt werden.',
['Die mittlere Korrelation lag beim gezielten Erfragen bei r = .443.','Natürlichere Gespräche und ein allgemeiner Assistenzauftrag erzielten niedrigere Werte.','Der stärkere Diagnosefokus verschlechterte das berichtete Gesprächserleben gegenüber der naturalistischen Bedingung nicht.'],
'Preprint; Korrelation bedeutet weder sichere individuelle Diagnose noch vollständige Persönlichkeitsabbildung. Originalabstract geprüft.',
['Heinrich Peters','Moran Cerf','Sandra C. Matz'])
add('10.1080/0144929X.2025.2469659',[2,8,9,12],5,'Taylor & Francis','Zeitschriftenartikel','https://www.tandfonline.com/doi/full/10.1080/0144929X.2025.2469659',
'Die Studie vergleicht KI-generierte Personas als Chat und als statisches Profil. Chat-Personas wurden tendenziell positiver wahrgenommen, während Profile trotz ungünstigerer Usability-Bewertungen bessere Aufgabenleistungen ermöglichten. Zusätzlich beschreibt die Arbeit typische Probleme beider Darstellungen.',
'Nahe Vergleichsarbeit für Profil und Companion. Besonders hilfreich, um subjektive Zufriedenheit, Verständnis und tatsächliche Aufgabenleistung getrennt zu bewerten.',
['Positive Nutzungseindrücke und Aufgabenleistung können auseinanderfallen.','Lange Profile bergen das Risiko von Informationsüberlastung.','Im Chat kann der Eindruck entstehen, jemand beschreibe die Persona nur, statt sie zu verkörpern.'],
'Personas als Gestaltungswerkzeug; keine Korrektur eines Modells der eigenen Persönlichkeit. Verlagsabstract und Autorenangaben der Verlags-PDF geprüft.',
['Ilkka Kaate','Joni Salminen','Soon-Gyo Jung','João M. Santos','Essi Häyhänen','Trang Xuan','Jinan Y. Azem','Bernard Jansen'])
add('10.1007/s10209-026-01311-0',[2,9,12,14],4,'Springer Nature','Zeitschriftenartikel','https://link.springer.com/article/10.1007/s10209-026-01311-0',
'Die systematische Übersicht verbindet die Gestaltung von Gesprächsassistenten mit Ergebnissen zur Nutzungserfahrung. Sie wertet 97 empirische Studien aus HCI und Information Systems aus. Daraus entsteht eine Ordnung von Gestaltungsdimensionen und zugehörigen Nutzerwirkungen.',
'Hilft, deine drei Konzepte aus vorhandener Forschung herzuleiten und passende Evaluationsziele zu wählen. Besonders relevant, falls ein dialogbasiertes oder hybrides Konzept ausgewählt wird.',
['Die Übersicht verbindet konkrete Gestaltungselemente mit Nutzerergebnissen.','Sie führt Forschung aus HCI und Information Systems zusammen.','Das Rahmenmodell unterstützt die begründete Wahl von Gestaltungsvariablen und Messgrößen.'],
'Breiter Fokus auf Gesprächsassistenten, keine spezifische Validierung von Persönlichkeitsfeedback. Verlagsabstract geprüft.')
add('10.18653/2026.nora-1.1',[7,8,13,15],4,'ACL Anthology','Workshopbeitrag','https://aclanthology.org/2026.nora-1.1/',
'AMU behandelt die Frage, welche Informationen überhaupt in ein persönliches Gedächtnis aufgenommen werden. Ein kleines Sprachmodell unterstützt die Entscheidung zwischen neuem Eintrag, Duplikat und Aktualisierung. Die Evaluation untersucht das Schreiben und spätere Abrufen dieser Erinnerungen.',
'Technische Anregung für die Trennung zwischen neuen Informationen und Änderungen bestehender Annahmen. Passt zu deinem begrenzten Prototyp, ist aber kein fertiger Nachweis verständlicher Nutzerkontrolle.',
['Kurzfristige Wünsche und veraltete Zustände können Gedächtnisse verunreinigen.','Aufnahme und Aktualisierung werden als eigene Entscheidungen modelliert.','Die Autoren berichten sauberere und besser abrufbare Erinnerungen im untersuchten Testsetting.'],
'Workshopbeitrag; technische Evaluation, keine Usability- oder Latenzgarantie für deinen Prototyp. Originalabstract und bibliografische Angaben bei ACL geprüft.')
add('10.18653/2026.emnlp-main.1168',[1,10,13],5,'ACL Anthology','Konferenzbeitrag','https://aclanthology.org/2026.emnlp-main.1168/',
'OP-Bench prüft, wann persönliche Informationen unangemessen in Antworten einfließen. Der Benchmark unterscheidet Irrelevanz, Wiederholung und übermäßige Zustimmung. In 1.700 geprüften Fällen untersuchen die Autoren unterschiedliche Sprachmodelle und Gedächtnisverfahren.',
'Ergänzt deine Frage nach der Reichweite einer Änderung: Informationen sollen nicht nur korrekt gespeichert, sondern im passenden Kontext verwendet werden. Geeignet als Grundlage für spätere Prüfaufgaben.',
['Gedächtnisgestützte Modelle nutzten persönliche Informationen häufig unnötig.','Auch korrekte Erinnerungen können zu unpassender Personalisierung führen.','Nachträgliche Gegenmaßnahmen verbesserten das Problem nur begrenzt und konnten Personalisierungsleistung reduzieren.'],
'Benchmark zu Antwortverhalten, kein Vergleich von Nutzerinterfaces und kein Persönlichkeitstest. Originalabstract und Metadaten bei ACL geprüft.')
add('10.1145/3627043.3659573',[3,10,12],5,'ACM','Konferenzbeitrag','https://ciao-group.github.io/papers/Paper12.pdf',
'Die Studie untersucht Erklärungen zu unzuverlässigen Vorhersagen, deren Richtigkeit schwer zu beurteilen ist. In einem Onlineexperiment mit 162 Personen wurden Vorhersagen mit und ohne potenziell irreführende Erklärungen verglichen. Die Erklärungen erhöhten sowohl das berichtete Vertrauen als auch die Übernahme der Systemvorhersage.',
'Wichtig für die Herleitungen deiner Persönlichkeitsannahmen: Eine plausible Begründung kann überzeugen, ohne richtig zu sein. Transparenz und Vertrauen sollten daher nicht automatisch als Qualitätsnachweis gelten.',
['Irreführende Erklärungen können Vertrauen steigern.','Teilnehmende passten ihre eigene Vorhersage häufiger an die Systemausgabe an.','Schwer überprüfbare Aussagen erfordern besondere Sorgfalt bei erklärenden Darstellungen.'],
'Kein direkter Vergleich persönlicher AI-Twins. Abstract der Original-PDF auf der Website der Forschungsgruppe geprüft.')
add('10.1111/ajsp.70102',[3,4,5,7,12],5,'Wiley','Zeitschriftenartikel','https://onlinelibrary.wiley.com/doi/10.1111/ajsp.70102',
'Die Studie vergleicht Big-Five-Selbstberichte von 738 japanischen ChatGPT-Nutzenden mit KI-Einschätzungen aus ihrer Gesprächshistorie. Beide Perspektiven korrelierten, zugleich vergab die KI systematisch höhere Werte in allen fünf Bereichen. Die emotionale Bindung an die KI hing teilweise mit der Übereinstimmung zusammen.',
'Sehr passend für die Verbindung von Selbstauskunft und KI-Profil. Zeigt, warum Übereinstimmung, systematische Abweichung und subjektives Beziehungserleben getrennt betrachtet werden sollten.',
['Selbstbericht und KI-Einschätzung sind nicht deckungsgleich.','Die KI bewertete die Ausprägungen systematisch höher.','Die Befunde zur Bindungsangst waren in Sensitivitätsanalysen besonders für negative Emotionalität robust.'],
'Beobachtungsstudie in einer japanischen Stichprobe; kein kausaler Beleg und keine externe objektive Persönlichkeitsmessung. Originalabstract und Methodenteil geprüft.')
add('10.1145/3706598.3713671',[11,12,14],5,'ACM','Konferenzbeitrag','https://amortloff.github.io/papers/Ortloff2025_SmallMediumLarge.pdf',
'Die Metastudie untersucht Effektgrößen in 1.692 quantitativen CHI-Arbeiten von 2019 bis 2023. Sie stellt Verteilungen für zwölf Forschungsbereiche bereit und analysiert zusätzlich die Interpretation von Effektgrößen. Damit bietet sie eine aktuelle Grundlage für die Planung und Einordnung eigener Studien.',
'Hilft bei der Begründung deiner Stichprobe und der Interpretation von Konzeptunterschieden. Eine ausgewogene Reihenfolge allein garantiert keine ausreichende statistische Aussagekraft.',
['Effektgrößen benötigen einen fachlichen und praktischen Bezug.','Feldbezogene Verteilungen können die Planung einer Poweranalyse unterstützen.','Eine zusätzliche qualitative Analyse betrachtet 67 CHI-2023-Arbeiten.'],
'Keine pauschale Empfehlung einer bestimmten Teilnehmendenzahl für deine Studie. Originalabstract und bibliografische Angaben der Autoren-PDF geprüft.')
add('10.48550/arXiv.2604.17283',[1,3,7,13],5,'arXiv','Preprint','https://arxiv.org/abs/2604.17283v2',
'HorizonBench untersucht, ob persönliche Assistenten veränderte Präferenzen über längere Zeit erkennen. Simulierte Gesprächsverläufe enthalten Lebensereignisse, aus denen eine Veränderung erschlossen werden muss. Die getesteten Modelle griffen überproportional häufig auf überholte Präferenzen zurück.',
'Direkter Bezug zu deinem Schubladen-Problem: Sich an früher Gesagtes zu erinnern ist etwas anderes, als den heutigen Stand einer Person zu verstehen. Hilfreich für zeitliche Gültigkeit und kontrollierte Aktualisierung.',
['Die Fassung vom November 2026 enthält 4.245 Fragen zu 360 simulierten Personen.','Das Erinnern an alte Angaben und das Aktualisieren einer Annahme sind unterschiedliche Fähigkeiten.','Explizite Hinweise auf eine Änderung verbesserten in ausgewählten Tests die Leistung.'],
'Preprint, hier Fassung v2 vom 17.11.2026. Synthetischer Benchmark mit zusätzlicher menschlicher Längsschnittgrundlage; keine direkte Interface-Studie.',
['Shuyue Stella Li','Bhargavi Paranjape','Kerem Oktar','Zhongyao Ma','Gelin Zhou','Lin Guan','Na Zhang','Sem Park','Lin Chen','Diyi Yang','Yulia Tsvetkov','Asli Celikyilmaz'])
add('10.48550/arXiv.2504.14225',[2,7,13],4,'COLM / arXiv','Konferenzbeitrag','https://arxiv.org/abs/2504.14225',
'Die Arbeit führt PERSONAMEM ein, einen Benchmark für dynamische Nutzerprofile. Er enthält über 180 simulierte Gesprächshistorien mit bis zu 60 Sitzungen und Aufgaben zur personalisierten Antwortwahl. Die untersuchten Modelle hatten Schwierigkeiten, Veränderungen im Profil korrekt zu berücksichtigen.',
'Ergänzt die technische Prüfung, ob Rückmeldungen im aktuellen Profil und späteren Antworten ankommen. Begründet die Unterscheidung zwischen ursprünglichen Annahmen und ihrem aktualisierten Stand.',
['Die Aufgaben prüfen die Passung zur aktuellen Situation einer Person.','Die Dialoge decken 15 personalisierungsrelevante Aufgaben ab.','Die berichteten Modelle erreichten insgesamt ungefähr 50 Prozent Genauigkeit.'],
'COLM 2025 laut Autorenfassung; hier Originalabstract der arXiv-Fassung v2 geprüft. Simulierte Daten, keine menschliche Bewertung deiner Konzepte.')

def norm(s):return re.sub(r'[^a-z0-9]','',s.casefold())
new=[];mapping={}
for item in items:
 k=item.pop('key');m=M[k];assert not m.get('error'),(k,m)
 doi=m['doi'].replace('https://doi.org/','');topics=item.pop('topics');pub=item.pop('publisher')
 matches=[p for p in D['papers'] if norm(p['title'])==norm(m['title']) or p.get('doi','').lower() in [doi.lower(),k.lower()]]
 if matches:mapping[k]=matches[0]['id'];continue
 p={**item,'id':max(p['id'] for p in D['papers'])+1,'title':m['title'],'doi':doi,'url':'https://doi.org/'+doi,'year':m['year'],'authorList':item['authorList'] or m['authors'],'venue':m.get('location',{}).get('raw_source_name') or ('arXiv' if 'arxiv' in k.lower() else pub)}
 if k=='10.1111/ajsp.70102':p['title']='Attachment towards generative AI influences self-AI agreement in personality reports'
 if k=='10.48550/arXiv.2504.14225':p['venue']='Conference on Language Modeling (COLM 2025)'
 p['authors']=', '.join(p['authorList']);p.update(addedDate=DATE,origin='Aktualitätsrecherche 2024–2026',aiDate=DATE,aiReason=f"{p['aiFit']}/5: "+p['relevance'],citations=m['citations'],citationDate=DATE,citationSource='OpenAlex',citationUrl=m['id'],evidence='Recherchepass 2024–2026 · Inhaltliche Prüftiefe und Grenzen siehe unten.',publicationSource={'label':pub,'type':'Preprint-Plattform' if p['kind']=='Preprint' else 'Verlag / Fachgesellschaft','basis':'Originalquelle und bibliografischer Abgleich','url':p['url']},provenanceStatus='Suchweg dokumentiert',discoverySources=['Gezielte Webrecherche','OpenAlex'],originNote='KI-Nachrecherche am 30.11.2026 für Veröffentlichungen 2024 bis einschließlich Stichtag; keine vom Nutzer selbst recherchierte Quelle.',provenance=[{'service':'Websuche + Originalquelle','route':'Aktualitätsrecherche → Originalabstract / Autorenfassung → DOI-Abgleich','query':p['title'],'url':p['evidenceUrl'],'date':DATE,'kind':'recent-literature-pass','status':p['limitations'],'hitTitle':p['title']}],recentResearchPass=DATE)
 if k!=doi:p['alternativeDois']=[k]
 D['papers'].append(p);mapping[k]=p['id'];new.append(p['id'])
 for t in topics:D['assignments'].append({'topic':t,'rank':1+max((a['rank'] for a in D['assignments'] if a['topic']==t),default=0),'paper':p['id']})
 D['additions'].append({'paper':p['id'],'date':DATE,'origin':p['origin'],'depth':p['evidence'],'note':p['limitations'],'source':p['evidenceUrl']})
byid={p['id']:p for p in D['papers']}
# Newest evidence supplements rather than replaces foundational top-three selections.
sections=[
('Bedarf an Human Review und Nutzerkontrolle',[mapping['10.1145/3841580.3841621'],mapping['10.1145/3772318.3791054'],mapping['10.1145/3772363.3799198']]),
('Selbstbild, Situation und Bedeutung einer Änderung',[mapping['10.1145/3772318.3791915'],mapping['10.48550/arXiv.2510.01395'],mapping['10.1111/ajsp.70102']]),
('Persönliches Ausgangsprofil und Big Five',[mapping['10.48550/arXiv.2405.13052'],mapping['10.1111/ajsp.70102'],79]),
('Modellannahmen verstehen und Fehler erkennen',[mapping['10.1145/3627043.3659573'],mapping['10.1145/3841580.3841621'],163]),
('Interaktionskonzepte: Profil, Dialog und konkrete Vorschläge',[mapping['10.1080/0144929X.2025.2469659'],3,275]),
('Änderungswirkung und Feedbackschleife prüfen',[217,mapping['10.18653/2026.emnlp-main.1168'],mapping['10.48550/arXiv.2604.17283']]),
('Versuchsplan und Stichprobe',[mapping['10.1145/3706598.3713671'],175,176]),
('Usability, Erleben und qualitative Auswertung',[205,231,mapping['10.1007/s10209-026-01311-0']])]
for section,ids in sections:
 for rank,pid in enumerate(ids,1):
  p=byid[pid];p.setdefault('recentOutlineSelections',[]).append({'section':section,'rank':rank,'date':DATE})
for p in D['papers']:
 if p.get('recentResearchPass')==DATE or p.get('recentOutlineSelections'):
  p['relevanceBeforeRecentPass']=p['relevance'];p['relevance']+=' Aktuelle Forschung 2024–2026 · recherchiert am 30.11.2026.'
for k,m in M.items():
 for p in D['papers']:
  if p.get('doi','').lower()==m.get('doi','').replace('https://doi.org/','').lower():p.update(citations=m['citations'],citationDate=DATE,citationSource='OpenAlex',citationUrl=m['id'])
queries=['2024 2025 2026 user control personal AI memory editable user profiles scrutable','2024 2025 personality inference self perception AI feedback personality profiles user study','2024 2025 Big Five interview behavioral observations LLM personality assessment','2024 2025 explainable AI user feedback correcting model assumptions personalization','2025 2026 editable memory user control personal AI CHI study','2024 2025 2026 conversational user profile correction personalization interface study','2024 2025 2026 human AI feedback evaluation usability measurement systematic review','2024 2025 2026 within subjects HCI counterbalancing mixed methods study design','site.arxiv.org user memory control editable personal AI 2025 2026 feedback','site.dl.acm.org 2025 2026 memory control user personalization','site.arxiv.org sycophancy personalization 2026 self perception','2024 2025 2026 HCI sample size within participant counterbalancing user studies recommendations','2024 2025 2026 HCI evaluation mixed methods thematic analysis user experience measures review','2025 2026 personalization user model correction preference update benchmark steerability']
for i,q in enumerate(queries):D['protocol'].append({'id':f'recent-20261130-{i+1}','service':'Websuche (verlags- und repositoryübergreifend)','query':q,'route':'Webindex → Originalquellen / Autorenfassungen → OpenAlex-Metadaten','status':'Am 30.11.2026 geprüft; gezielter Ergänzungspass, keine vollständige Datenbankabfrage'})
for i in new:
 p=byid[i];D['protocol'].append({'id':f'recent-title-{i}','service':'Titel-/DOI-Verifikation','query':p['title'],'route':p['evidenceUrl'],'status':p['limitations']})
report={'date':DATE,'from':'2024-01-01','through':DATE,'newPaperIds':new,'sections':[{'name':s,'papers':ids} for s,ids in sections],'queries':queries,'limits':'Gezielte Websuche und Prüfung von Originalabstracts, einzelnen Volltextabschnitten und bibliografischen Metadaten. Kein lückenloser Volltextreview und keine erneute Direktabfrage aller lizenzierten Portale (IEEE, AIS, CMMC, PsycINFO, Scopus, WoS). Zitationszahlen sind zeitabhängig und kein Qualitätsscore. Neue Arbeiten werden nicht allein wegen niedriger Zitationszahlen abgewertet.'}
D.setdefault('recentResearchPasses',[]).append(report);D['date']=DATE
assert len({p['id'] for p in D['papers']})==len(D['papers'])
assert len({p['doi'].lower() for p in D['papers'] if p.get('doi')})==len([p for p in D['papers'] if p.get('doi')])
F.write_text(json.dumps(D,ensure_ascii=False,indent=2)+'\n');(R/'Arbeitsdateien/Aktuelle-Forschung-2024-2026.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
lines=['AKTUELLE FORSCHUNG 2024–2026','Stand: 30.11.2026',f'{len(new)} neue Quellen; {len(D["papers"])} Einträge insgesamt.',report['limits'],'','DREI AKTUELLE LESEEMPFEHLUNGEN PRO BEREICH (ergänzen die klassischen Kernquellen)']
for section,ids in sections:
 lines+=['',section]
 for i,pid in enumerate(ids,1):
  p=byid[pid];lines += [f"{i}. [{pid}] {p['title']} ({p['year']}) · {'NEU' if pid in new else 'bereits vorhanden'}",p['url'],f"   {p['authors']} · {p.get('citations','unbekannt')} Zitationen laut OpenAlex, Stand {p.get('citationDate','nicht aktualisiert')}.", '   '+p['relevance'].split(' Aktuelle Forschung')[0]]
lines+=['','ALLE NEU AUFGENOMMENEN QUELLEN']
for pid in new:
 p=byid[pid];lines += ['',f"[{pid}] {p['title']} ({p['year']})",p['url'],p['summary'],'Relevanz: '+p['relevance'],'Prüftiefe / Grenzen: '+p['limitations']]
lines+=['','DOKUMENTIERTE SUCHANFRAGEN']+queries
(R/'Aktuelle-Forschung-2024-2026.txt').write_text('\n'.join(lines)+'\n')
assert hashlib.sha256(notes.read_bytes()).hexdigest()==oldhash
print(json.dumps({'added':new,'total':len(D['papers']),'markedRecent':sum('Aktuelle Forschung 2024' in p['relevance'] for p in D['papers']),'notesUnchanged':True}))
