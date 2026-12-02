import React,{useEffect,useRef,useState} from 'react';
import {ArrowUp,Plus,X,Check,Search,BookOpen,Globe,LockKeyhole,ArrowRight,ChevronRight,Pencil} from 'lucide-react';
import {Button,Modal,Input,TextArea} from './components/reui.jsx';
import './research-start.css';
import ChatImport from './components/ChatImport.jsx';

const portals=[
 {id:'semantic',name:'Semantic Scholar',reason:'Verwandte Arbeiten und Zitationsbeziehungen',open:true},
 {id:'openalex',name:'OpenAlex',reason:'Breite Suche über Fachgebiete hinweg',open:true},
 {id:'acm',name:'ACM Digital Library',reason:'HCI, Interaktionsdesign und Nutzerstudien',open:false},
 {id:'ieee',name:'IEEE Xplore',reason:'Technische Ansätze und Systementwicklung',open:false},
 {id:'pubmed',name:'PubMed',reason:'Medizin und Gesundheitsforschung',open:true},
 {id:'arxiv',name:'arXiv',reason:'Aktuelle Preprints, noch nicht zwingend begutachtet',open:true},
];
const integrations=[{id:'chatgpt',name:'ChatGPT Deep Research'},{id:'consensus',name:'Consensus MCP'}];
export const researchDraftKey='research-workbench-onboarding-demo-v1';
export function clearResearchDraft(){try{sessionStorage.removeItem(researchDraftKey)}catch{}}
function PlanSection({index,open,onToggle,title,summary,children}){return <section className="start-disclosure"><h2><button type="button" className="start-disclosure-trigger" aria-expanded={open} aria-controls={'plan-section-'+index} onClick={onToggle}><ChevronRight size={15}/><span>{title}</span><small>{summary}</small></button></h2><div id={'plan-section-'+index} hidden={!open}>{children}</div></section>}
function initial(){try{const v=JSON.parse(sessionStorage.getItem(researchDraftKey));return v&&typeof v==='object'?v:{}}catch{return {}}}
function planFor(topic){
 const hci=/\b(ki|ai|hci)\b|interaktion|intelligenz|computer|modell|personal/i.test(topic),medical=/medizin|gesundheit|therap|patient|clinical/i.test(topic);
 const query=topic.replaceAll('"','').trim();
 return {terms:[{id:crypto.randomUUID(),text:topic,enabled:true},{id:crypto.randomUUID(),text:`"${query}" AND (review OR survey)`,enabled:true},{id:crypto.randomUUID(),text:hci?'("personal AI" OR "user model") AND (feedback OR control)':`"${query}" AND (evaluation OR empirical study)`,enabled:true}],sources:medical?['semantic','openalex','pubmed']:hci?['semantic','acm','ieee','arxiv']:['semantic','openalex','arxiv']};
}

export default function ResearchStart({renderResults}){
 const [saved]=useState(initial);
 // Retain drafts from the former wizard; its three planning pages now share one view.
 const [step,setStep]=useState(saved.step===4?4:saved.step>0?1:0);
 const [planStep,setPlanStep]=useState(saved.planStep===null?null:Math.max(0,Math.min(3,saved.planStep||0)));
 const [topic,setTopic]=useState(saved.topic||''),[terms,setTerms]=useState(saved.terms||[]),[sources,setSources]=useState(saved.sources||[]),[connections,setConnections]=useState(saved.connections||[]),[criteria,setCriteria]=useState(saved.criteria||[]);
 const [draft,setDraft]=useState(saved.step? '':saved.topic||''),[mode,setMode]=useState(saved.planStep===1?'criterion':'query'),[editingTopic,setEditingTopic]=useState(false),[dialog,setDialog]=useState(null),[consent,setConsent]=useState(false),[error,setError]=useState(''),[run,setRun]=useState(-1),[notice,setNotice]=useState('');
 const scroll=useRef(null),composer=useRef(null),dialogTrigger=useRef(null);
 const selected=terms.filter(t=>t.enabled&&t.text.trim()),usable=sources.filter(id=>portals.find(p=>p.id===id)?.open||connections.includes(id));
 const busy=run>=0&&run<3;
 useEffect(()=>{try{const theme=JSON.parse(localStorage.getItem('masterarbeit-theme'));if(theme)document.documentElement.classList.toggle('dark',theme==='dark')}catch{}},[]);
 useEffect(()=>{try{sessionStorage.setItem(researchDraftKey,JSON.stringify({step,planStep,topic:step===0?draft:topic,terms,sources,connections,criteria}))}catch{}},[step,planStep,topic,draft,terms,sources,connections,criteria]);
 useEffect(()=>{if(!busy)return;const t=setTimeout(()=>setRun(v=>v+1),650);return()=>clearTimeout(t)},[run,busy]);
 useEffect(()=>{scroll.current?.scrollTo({top:0});},[step,run>=0]);
 function focusComposer(){requestAnimationFrame(()=>composer.current?.querySelector('textarea')?.focus())}
 function reset(){clearResearchDraft();setStep(0);setTopic('');setDraft('');setTerms([]);setSources([]);setConnections([]);setCriteria([]);setRun(-1);setError('');setNotice('');setEditingTopic(false);setMode('query');setPlanStep(0);setDialog(null);focusComposer()}
 function changed(){setRun(-1);setNotice('')}
 function submit(e){
  e.preventDefault();const text=draft.trim();if(!text||busy)return;
  if(step===0||editingTopic){
   if(text.length<8){setError('Beschreibe dein Thema bitte in mindestens acht Zeichen.');return}
   const plan=planFor(text);setTopic(text);setTerms(plan.terms);setSources(plan.sources);setCriteria([]);setStep(1);setPlanStep(0);setMode('query');setEditingTopic(false);setNotice('');
  }else if(mode==='query'){
   if(terms.some(t=>t.text.toLowerCase()===text.toLowerCase())){setError('Dieser Suchauftrag ist bereits im Plan.');return}
   setTerms(v=>[...v,{id:crypto.randomUUID(),text,enabled:true}]);setNotice('Suchauftrag ergänzt. Du kannst ihn direkt im Plan bearbeiten.');
  }else{
   if(criteria.some(t=>t.text.toLowerCase()===text.toLowerCase())){setError('Dieses Kriterium ist bereits im Plan.');return}
   setCriteria(v=>[...v,{id:crypto.randomUUID(),text}]);setNotice('Auswahlkriterium ergänzt. Es ist für die spätere Prüfung vorgemerkt.');
  }
  setRun(-1);setDraft('');setError('');focusComposer();
 }
 function connect(item){dialogTrigger.current=document.activeElement;setDialog(item);setConsent(false)}
 function toggleSource(id){changed();setSources(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id])}
 function toggleConnection(item){changed();connections.includes(item.id)?setConnections(v=>v.filter(x=>x!==item.id)):connect(item)}
 function editTopic(){setDraft(topic);setEditingTopic(true);setError('');focusComposer()}
 if(step===4)return renderResults({topic,terms,sources,connections,criteria},()=>{setStep(1);setPlanStep(0);setMode('query');setRun(-1)},reset);
 const stage=step===0?0:run>=0?2:1;
 const pending=!!draft.trim()||editingTopic;
 function toggleSection(index){setPlanStep(current=>current===index?null:index);if(!draft.trim())setMode(index===1?'criterion':'query');setError('');setNotice('')}

 return <div className={"research-start"+(step===0?" is-empty":run>=0?" is-searching":"")}>
  <aside className="start-sidebar">
   <a className="start-brand" href="#literatur"><BookOpen size={18}/><span>Research Workbench</span></a>
   <nav aria-label="Recherche-Navigation"><button onClick={reset} aria-current="page"><Plus size={16}/>Neue Recherche</button><a href="#literatur"><BookOpen size={16}/>Meine Bibliothek</a></nav>
   {topic&&step>0&&<div className="start-current"><span>Aktuelle Recherche</span><p>{topic}</p></div>}
  </aside>
  <main className="start-main">
   <header className="start-topbar"><span><Search size={16}/>Recherche</span><span className="start-demo-label">Demo · keine Live-Suche</span></header>
   <div className="start-scroll" ref={scroll} hidden={step===0}>
    <div className="start-content">
     {step>0&&run<0&&<>
      <div className="start-user-message"><p>{topic}</p><Button variant="ghost" size="sm" aria-label="Thema bearbeiten" isDisabled={busy} onPress={editTopic}><Pencil size={14}/></Button></div>
      <div className="start-agent-heading"><span className="start-agent-icon"><Search size={16}/></span><div><div className="start-step-caption">Dein Rechercheplan</div><h1>So würde ich die Recherche angehen</h1><p>Prüfe die Suchaufträge und passe den Plan an.</p></div></div>
      <section className="start-plan" aria-label="Rechercheplan">
       <fieldset disabled={busy}>
        <PlanSection index={0} title="Suchaufträge" summary={selected.length+' aktiv'} open={planStep===0} onToggle={()=>toggleSection(0)}>
        <div className="start-query-list">{terms.map((t,i)=><div className="start-query" key={t.id}><input type="checkbox" aria-label={'Suchauftrag '+(i+1)+' verwenden'} checked={t.enabled} onChange={()=>{changed();setTerms(v=>v.map(x=>x.id===t.id?{...x,enabled:!x.enabled}:x))}}/><Input aria-label={'Suchauftrag '+(i+1)} value={t.text} maxLength={1500} onChange={e=>{changed();setTerms(v=>v.map(x=>x.id===t.id?{...x,text:e.target.value}:x))}}/><Button variant="ghost" size="sm" aria-label={'Suchauftrag '+(i+1)+' entfernen'} onPress={()=>{changed();setTerms(v=>v.filter(x=>x.id!==t.id))}}><X size={14}/></Button></div>)}</div>
        {!terms.length&&<p className="start-empty">Ergänze unten einen Suchauftrag.</p>}
        <Button className="start-inline-add" variant="ghost" size="sm" onPress={()=>{setMode('query');setEditingTopic(false);focusComposer()}}><Plus size={14}/>Suchauftrag ergänzen</Button></PlanSection>
        <PlanSection index={1} title="Auswahlkriterien" summary={criteria.length?criteria.length+' Kriterien':'Optional'} open={planStep===1} onToggle={()=>toggleSection(1)}><div className="start-disclosure-body"><p>Was muss eine Arbeit erfüllen? Zum Beispiel Zeitraum, Studientyp oder Zielgruppe. Die Demo merkt Kriterien vor, bewertet damit aber keine echten Treffer.</p>{criteria.map((c,i)=><div className="start-query" key={c.id}><Input aria-label={'Auswahlkriterium '+(i+1)} value={c.text} maxLength={1500} onChange={e=>{changed();setCriteria(v=>v.map(x=>x.id===c.id?{...x,text:e.target.value}:x))}}/><Button variant="ghost" size="sm" aria-label={'Auswahlkriterium '+(i+1)+' entfernen'} onPress={()=>{changed();setCriteria(v=>v.filter(x=>x.id!==c.id))}}><X size={14}/></Button></div>)}<Button variant="secondary" size="sm" onPress={()=>{setMode('criterion');setEditingTopic(false);focusComposer()}}><Plus size={14}/>Kriterium ergänzen</Button></div></PlanSection>
        <PlanSection index={2} title="Quellen & Zugänge" summary={usable.length+' zugänglich'} open={planStep===2} onToggle={()=>toggleSection(2)}><div className="start-source-list">{portals.map(p=><article className="start-source" key={p.id}><input type="checkbox" aria-label={p.name+' durchsuchen'} checked={sources.includes(p.id)} onChange={()=>toggleSource(p.id)}/><div><h3>{p.name}</h3><p>{p.reason}</p><small className={p.open||connections.includes(p.id)?'access-ready':'access-locked'}>{p.open?<><Globe size={12}/>Offener Zugang</>:connections.includes(p.id)?<><Check size={12}/>In der Demo verbunden</>:<><LockKeyhole size={12}/>Zugang erforderlich</>}</small></div>{!p.open&&<Button variant="secondary" size="sm" onPress={()=>toggleConnection(p)}>{connections.includes(p.id)?'Trennen':'Zugang einrichten'}</Button>}</article>)}</div></PlanSection>
        <PlanSection index={3} title="Zusätzliche Recherche" summary="Optional" open={planStep===3} onToggle={()=>toggleSection(3)}><div className="start-disclosure-body"><p>Zusätzliche Suchläufe von ChatGPT oder Consensus einbeziehen.</p>{integrations.map(p=><article className="start-integration" key={p.id}><div><h3>{p.name}</h3><small>{connections.includes(p.id)?'In der Demo verbunden':'Nicht verbunden'}</small></div><Button variant="secondary" size="sm" onPress={()=>toggleConnection(p)}>{connections.includes(p.id)?'Trennen':'Verbinden'}</Button></article>)}</div></PlanSection>
       </fieldset>
       <div className="start-plan-footer"><div><span>{selected.length} Suchaufträge · {usable.length} zugängliche Quellen</span><small>Demo mit Beispieldaten</small></div><Button isDisabled={!selected.length||!usable.length||pending} onPress={()=>{setRun(0);setNotice('')}}>Recherche starten<ArrowRight size={15}/></Button></div>
      </section>
      {((planStep===0&&!selected.length)||(planStep===2&&!usable.length))&&<p className="start-error" role="status">Wähle mindestens einen Suchauftrag und eine zugängliche Datenbank.</p>}

     </>}
     {run>=0&&<section className="start-search-state" aria-label="Simulierter Recherchefortschritt">
      <div className={'start-search-motion'+(!busy?' is-complete':'')} aria-hidden="true"><span/><span/><span/>{busy?<Search size={24}/>:<Check size={24}/>}</div>
      <div role="status" aria-live="polite"><h1>{busy?'Paper werden recherchiert':'Deine Beispielübersicht ist bereit'}</h1><p>{Math.round(Math.min(run,3)/3*8)} Paper gefunden <span>·</span> {Math.round(Math.min(run,3)/3*usable.length)} von {usable.length} Portalen gescannt</p></div>
      <small>Simulierter Durchlauf · keine Live-Suche</small>
      {busy?<Button variant="ghost" onPress={()=>setRun(-1)}>Abbrechen</Button>:<Button onPress={()=>setStep(4)}>Ergebnisse ansehen<ArrowRight size={15}/></Button>}
     </section>}
    </div>
   </div>
   <div className="start-dock" hidden={run>=0}>
    {step===0&&<h1 className="start-question">Wozu möchtest du recherchieren?</h1>}
    {step>0&&<ol className="start-steps" aria-label="Rechercheschritte">{['Thema','Plan prüfen','Literatur sichten'].map((label,i)=><li key={label} aria-current={stage===i?'step':undefined} className={stage>i?'done':''}><span>{stage>i?<Check size={12}/>:i+1}</span>{label}{i<2&&<ChevronRight size={12}/>}</li>)}</ol>}
    {(run<0)&&<form className="start-composer" ref={composer} onSubmit={submit}>
     <TextArea autoFocus aria-label={step===0?'Dein Forschungsthema':editingTopic?'Forschungsthema bearbeiten':mode==='query'?'Suchauftrag ergänzen':'Auswahlkriterium ergänzen'} disabled={busy} value={draft} onChange={e=>{setDraft(e.target.value);setError('')}} maxLength={1500} placeholder={step===0?'Beschreibe dein Thema oder stelle eine Frage …':editingTopic?'Beschreibe dein Forschungsthema …':mode==='query'?'Einen weiteren Suchbegriff oder Suchauftrag ergänzen …':'Zum Beispiel: empirische Studien ab 2020 …'} rows={2} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form.requestSubmit()}}}/>
     <div className="start-composer-tools">{step===0?<span><Search size={14}/>Literaturrecherche</span>:editingTopic?<span>Thema ändern <Button variant="ghost" size="sm" onPress={()=>{setEditingTopic(false);setDraft('');setError('')}}>Abbrechen</Button></span>:<span>{mode==='criterion'?"Auswahlkriterium ergänzen":"Suchauftrag ergänzen"}</span>}<Button type="submit" aria-label={step===0?'Rechercheplan erstellen':editingTopic?'Thema übernehmen':'Ergänzung übernehmen'} isDisabled={busy||!draft.trim()}><ArrowUp size={17}/></Button></div>
    </form>}
    {step===0&&<ChatImport onImport={text=>{setDraft(text);setError('');focusComposer()}}/>}
    <div className="start-composer-status" aria-live="polite">{error?<span className="start-error" role="alert">{error}</span>:notice|| (editingTopic?'Ein neues Thema ersetzt die Suchaufträge und Kriterien.':step>0&&draft.trim()?'Ergänzung erst übernehmen oder das Eingabefeld leeren.':step>0?'Enter zum Senden · Shift + Enter für eine neue Zeile':'')}</div>
   </div>
  </main>
  <Modal isOpen={!!dialog} onOpenChange={v=>{if(!v)setDialog(null)}}><Modal.Backdrop><Modal.Container><Modal.Dialog className="start-access-dialog" onCloseAutoFocus={e=>{e.preventDefault();dialogTrigger.current?.focus()}}><Modal.CloseTrigger aria-label="Zugang schließen"/><Modal.Header><Modal.Heading>{dialog?.name} verbinden</Modal.Heading></Modal.Header><Modal.Body><span className="start-demo-label">Simulierter Zugang</span><p>Später meldest du dich direkt beim Anbieter an und gibst den Zugriff frei. Hier wird die Verbindung nur simuliert – ohne Passwort oder echten Account-Zugriff.</p><label className="start-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>Ich möchte die Freigabe in der Demo simulieren.</label></Modal.Body><Modal.Footer><Button variant="secondary" onPress={()=>setDialog(null)}>Abbrechen</Button><Button isDisabled={!consent} onPress={()=>{changed();setConnections(v=>[...new Set([...v,dialog.id])]);setDialog(null)}}>Demo-Freigabe bestätigen</Button></Modal.Footer></Modal.Dialog></Modal.Container></Modal.Backdrop></Modal>
 </div>;
}
