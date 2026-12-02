import React,{useEffect,useRef,useState} from 'react';
import {Button,TextField,TextArea,Input,Label,Select,ListBox} from './components/reui.jsx';
import {ArrowUp,Settings2,MessageSquare,ArrowUpRight,Copy,Check,X,Search,LoaderCircle} from 'lucide-react';
import './paper-ai.css';
import CitationProposal from './CitationProposal.jsx';
import {samePassage} from './quoteLocation.mjs';

const modelLabel=id=>id.replace(/^gpt-/,'GPT‑').replace(/-astra/g,' Astra').replace(/-sol/g,' Sol').replace(/-luna/g,' Luna').replace(/-terra/g,' Terra');
const reasoning=id=>/^(gpt-[56]|o[134])/.test(id||'');
function Choice({label,value,onChange,options,disabled,className=''}){
 return <Select className={'ai-choice '+className} value={value} onChange={onChange} disabled={disabled}><Select.Trigger aria-label={label}><Select.Value/></Select.Trigger><Select.Popover className="ai-choice-popover"><ListBox>{options.map(([id,text])=><ListBox.Item key={id} id={id} textValue={text}/>)}</ListBox></Select.Popover></Select>
}
export default function PaperAI({paper,meta,api,server,active,onConversation,onPreview,location,onAccept,highlights=[],contextRequest}){
 const[status,setStatus]=useState(null),[settings,setSettings]=useState(false),[secret,setSecret]=useState(''),[models,setModels]=useState([]),[modelError,setModelError]=useState('');
 const[question,setQuestion]=useState(''),[mode,setMode]=useState('auto'),[turns,setTurns]=useState([]),[pending,setPending]=useState(''),[busy,setBusy]=useState(false),[connecting,setConnecting]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[copied,setCopied]=useState('');
 const[reviewId,setReviewId]=useState(null),[drafts,setDrafts]=useState({}),[reviewBusy,setReviewBusy]=useState(false),[reviewError,setReviewError]=useState('');
 const [noteContext,setNoteContext]=useState(null),[pendingContext,setPendingContext]=useState(null);
 const composerInput=useRef(null);
 useEffect(()=>{setNoteContext(null);setQuestion('')},[paper.id,meta?.sha256]);
 useEffect(()=>{if(!contextRequest||contextRequest.documentSha!==meta?.sha256)return;setNoteContext(contextRequest);setMode('search');setQuestion(q=>q.trim()?q:'Welche Stellen im Paper stützen oder relativieren diesen Gedanken?');requestAnimationFrame(()=>composerInput.current?.focus())},[contextRequest]);
 const scroll=useRef(null),generation=useRef(0),activeRef=useRef(active),busyRef=useRef(false);activeRef.current=active;
 const items=turn=>(turn.citations||[]).filter(c=>c.verified).map(c=>({...c,id:`ai-${turn.id}-${c.index}`,turnId:turn.id,documentSha:turn.documentSha,model:turn.model,question:turn.question}));
 function nextReview(after){const next=turns.flatMap(items).find(c=>c.id!==after.id&&c.review!=='dismissed'&&!highlights.some(h=>h.id===c.id||samePassage(h,c)));openReview(next||after,!!next)}
 function openReview(item,open=true){setReviewId(open?item.id:null);setReviewError('');onPreview(open?item:null)}
 useEffect(()=>{if(!active){setReviewId(null);setReviewError('')}},[active]);
 async function loadModels(){setModelError('');try{const result=await api('/api/ai/models',{});setModels(result.models||[])}catch(e){setModelError(e.message)}}
 useEffect(()=>{
  const revision=++generation.current;let live=true;setTurns([]);setError('');setLoading(true);setReviewId(null);
  if(!server){setLoading(false);return}
  Promise.all([fetch('/api/ai/status'),fetch('/api/ai/history/'+paper.id)]).then(async([s,h])=>{
   if(!s.ok||!h.ok)throw Error('Die KI-Funktion ist nicht erreichbar. Bitte den Bibliotheksserver neu starten.');
   const st=await s.json(),history=await h.json();if(!live||revision!==generation.current)return;
   setStatus(st);setTurns(history.turns||[]);if(st.credentialError)setError(st.credentialError);
  }).catch(e=>{if(live)setError(e.message)}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[paper.id,meta?.sha256,server]);
 useEffect(()=>{if(status?.configured)loadModels()},[status?.configured]);
 useEffect(()=>{if(active&&scroll.current)scroll.current.scrollTo({top:scroll.current.scrollHeight,behavior:'smooth'})},[turns.length,pending,active]);
 useEffect(()=>{if(active&&reviewId)requestAnimationFrame(()=>document.getElementById('proposal-'+reviewId)?.scrollIntoView({block:'start',behavior:'smooth'}))},[reviewId,active]);
 async function configure(e){
  e.preventDefault();setConnecting(true);setError('');
  try{setStatus(await api('/api/ai/configure',{key:secret,model:status?.model,effort:status?.effort}));setSecret('');setSettings(false)}catch(e){setError(e.message)}finally{setConnecting(false)}
 }
 async function changeModel(model,effort=status?.effort||'medium'){
  setConnecting(true);setError('');
  try{setStatus(await api('/api/ai/configure',{model,effort}))}catch(e){setError(e.message)}finally{setConnecting(false)}
 }
 async function disconnect(){setConnecting(true);setError('');try{setStatus(await api('/api/ai/disconnect',{}));setSecret('');setModels([])}catch(e){setError(e.message)}finally{setConnecting(false)}}
 async function ask(e){
  e.preventDefault();if(busyRef.current||!question.trim())return;
  if(!status?.configured){onConversation();setSettings(true);return}
  if(!meta)return;
  const revision=generation.current,submitted=question.trim(),submittedContext=noteContext;setPendingContext(submittedContext);busyRef.current=true;setBusy(true);setPending(submitted);setQuestion('');setError('');onConversation();
  try{const answer=await api('/api/ai/ask',{paperId:String(paper.id),documentSha:meta.sha256,question:submitted,mode,noteContext:submittedContext});if(revision===generation.current){setTurns(t=>[...t,answer]);setNoteContext(current=>current?.nonce===submittedContext?.nonce?null:current);if(activeRef.current){const first=items(answer).find(c=>c.review!=='dismissed');if(first)openReview(first)}}}catch(e){if(revision===generation.current){setError(e.message);setQuestion(submitted)}}finally{busyRef.current=false;setBusy(false);setPending('');setPendingContext(null)}
 }
 async function decision(item,value){
  setReviewBusy(true);setReviewError('');
  try{await api('/api/ai/review',{paperId:String(paper.id),documentSha:meta.sha256,turnId:item.turnId,index:item.index,decision:value});setTurns(ts=>ts.map(t=>t.id===item.turnId?{...t,citations:t.citations.map(c=>c.index===item.index?{...c,review:value}:c)}:t));if(value==='dismissed')nextReview(item);else openReview(item)}catch(e){setReviewError(e.message)}finally{setReviewBusy(false)}
 }
 async function accept(item){
  if(reviewBusy||location?.id!==item.id||!location.rects?.length)return;
  setReviewBusy(true);setReviewError('');
  try{await onAccept(item,drafts[item.id]??item.comment??'',location.rects);nextReview(item)}catch(e){setReviewError(e.message)}finally{setReviewBusy(false)}
 }
 async function copy(turn){try{await navigator.clipboard.writeText(turn.answer+'\n\n'+items(turn).map(c=>`[${c.index}] PDF-S. ${c.page}: „${c.quote}“`).join('\n'));setCopied(turn.id)}catch{setError('Kopieren nicht möglich. Bitte den Antworttext markieren und kopieren.')}}
 function answerText(turn){return turn.answer.split(/(\[\d+\])/g).map((part,i)=>{const index=Number(part.slice(1,-1)),item=/^\[\d+\]$/.test(part)?items(turn).find(c=>c.index===index):null;return item?<button key={i} className="ai-inline-cite" onClick={()=>{openReview(item);requestAnimationFrame(()=>document.getElementById('proposal-'+item.id)?.scrollIntoView({block:'nearest',behavior:'smooth'}))}} aria-label={'Fundstelle '+index+' prüfen'}>{index}</button>:part})}
 const ready=!!meta&&status?.configured&&server&&!loading;
 const preferred=['gpt-6.2-astra','gpt-6.2-sol','gpt-6-astra','gpt-5.5','gpt-5.4-mini','gpt-4.1-mini'];
 const modelOptions=Array.from(new Set([status?.model,...models.map(m=>m.id)].filter(Boolean))).sort((a,b)=>{const rank=x=>preferred.includes(x)?preferred.indexOf(x):preferred.length;return rank(a)-rank(b)||b.localeCompare(a)}).map(id=>[id,modelLabel(id)]);
 return <section className={'paper-ai '+(active?'is-chat':'is-docked')} aria-label="Paper-Chat">
  <div className="paper-ai-scroll" ref={scroll} hidden={!active}>
   {(settings||(!status?.configured&&!loading))&&server&&<form className="paper-ai-setup" onSubmit={configure}>
    <header><h2>{status?.configured?'KI-Einstellungen':'KI verbinden'}</h2>{status?.configured&&<Button variant="ghost" size="sm" onPress={()=>setSettings(false)} aria-label="Einstellungen schließen"><X size={16}/></Button>}</header>
    <TextField value={secret} onChange={setSecret}><Label>OpenAI-API-Schlüssel</Label><Input type="password" autoComplete="off" placeholder={status?.configured?'Gespeichert · leer lassen zum Beibehalten':'sk-…'}/></TextField>
    <p>Der Schlüssel bleibt im macOS-Schlüsselbund. Beim Absenden gehen der PDF-Text und dein Gespräch an OpenAI. Die Nutzung wird über dein API-Konto abgerechnet.</p>
    <div className="paper-ai-setup-actions"><Button type="submit" isDisabled={connecting||busy||(!secret&&!status?.configured)}>{connecting?'Speichert …':'Speichern'}</Button>{status?.configured&&<Button variant="ghost" onPress={disconnect} isDisabled={connecting||busy}>Zugang entfernen</Button>}</div>
   </form>}
   {loading?<p className="paper-ai-hint" role="status">Verlauf wird geladen …</p>:!meta?<div className="paper-ai-empty"><h2>Fragen an dieses Paper</h2><p>Lade links die PDF hoch, damit die KI das Original lesen kann.</p></div>:status?.configured&&turns.length===0&&!pending&&<div className="paper-ai-empty"><MessageSquare size={22}/><h2>Was möchtest du wissen?</h2><p>Besprich das Paper oder lass dir eine konkrete Aussage im Original zeigen.</p><div className="paper-ai-suggestions">{['Was ist der wissenschaftliche Beitrag?','Wo beschreiben die Autoren die Grenzen?'].map(q=><Button variant="secondary" size="sm" key={q} onPress={()=>setQuestion(q)}>{q}<ArrowUpRight size={13}/></Button>)}</div></div>}
   {turns.map(turn=><article key={turn.id} className="paper-ai-turn"><div className="paper-ai-user">{turn.noteContext&&<span className="ai-context-reference"><MessageSquare size={12}/>{turn.noteContext.label} · PDF-S. {turn.noteContext.page}</span>}{turn.question}</div><div className="paper-ai-answer">{answerText(turn)}</div>
    <div className="ai-proposal-list">{items(turn).length>0&&<div className="ai-review-progress"><span>{items(turn).length} {items(turn).length===1?'Fundstelle':'Fundstellen'}</span><span>{items(turn).filter(c=>c.review!=='dismissed'&&!highlights.some(h=>h.id===c.id||samePassage(h,c))).length} offen</span></div>}{items(turn).map(item=>{const accepted=highlights.find(h=>h.id===item.id||samePassage(h,item));return <CitationProposal key={item.id} item={item} open={reviewId===item.id&&active} onOpen={open=>openReview(item,open)} location={location} draft={accepted?.comment??drafts[item.id]??item.comment??''} onDraft={value=>setDrafts(d=>({...d,[item.id]:value}))} onAccept={()=>accept(item)} onDismiss={()=>decision(item,'dismissed')} onRestore={()=>decision(item,'pending')} accepted={!!accepted} busy={reviewBusy} error={reviewId===item.id?reviewError:''}/>})}</div>
    {turn.warning&&<p className="paper-ai-warning">{turn.warning}</p>}{turn.citations?.some(c=>!c.verified)&&<Button variant="ghost" size="sm" className="ai-retry" onPress={()=>{setQuestion(turn.question);setNoteContext(turn.noteContext?{...turn.noteContext,nonce:Date.now()}:null);setMode('search')}}>Frage erneut prüfen</Button>}<div className="paper-ai-turn-footer"><span>{modelLabel(turn.model)}{turn.effort?' · '+({low:'Niedrig',medium:'Mittel',high:'Hoch'}[turn.effort]||turn.effort):''}</span><Button variant="ghost" size="sm" onPress={()=>copy(turn)} aria-label="Antwort kopieren">{copied===turn.id?<Check size={14}/>:<Copy size={14}/>}</Button></div>
   </article>)}
   {pending&&<div className="paper-ai-turn"><div className="paper-ai-user">{pendingContext&&<span className="ai-context-reference"><MessageSquare size={12}/>{pendingContext.label} · PDF-S. {pendingContext.page}</span>}{pending}</div><div className="paper-ai-working" role="status"><LoaderCircle size={16}/>Liest das Paper …</div></div>}
  </div>
  <div className="paper-ai-dock">
   {error&&<p role="alert" className="paper-ai-error">{error}</p>}
   <form className="paper-ai-composer" onSubmit={ask}>
    {noteContext&&<div className="ai-context-chip"><MessageSquare size={14}/><span title={noteContext.comment}>{noteContext.label} · PDF-S. {noteContext.page}<small>{noteContext.comment||'Markierte Textstelle'}</small></span><Button variant="ghost" size="sm" onPress={()=>setNoteContext(null)} aria-label="Gedanken aus der Anfrage entfernen"><X size={14}/></Button></div>}
    <TextField value={question} onChange={setQuestion} aria-label="Frage zum Paper"><TextArea ref={composerInput} rows={2} maxLength={6000} disabled={busy||loading||!server} placeholder="Frag zum Paper oder suche eine Textstelle …" onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(!busy&&server&&(ready||!status?.configured))ask(e)}}}/></TextField>
    <div className="paper-ai-composer-tools"><div className="paper-ai-options">
     <Choice label="Art der Anfrage" value={mode} onChange={setMode} disabled={busy} options={[["auto","Chat"],["search","Fundstellen"]]}/>
     {status?.configured&&<Choice label="KI-Modell" value={status.model} onChange={changeModel} options={modelOptions} disabled={busy||connecting}/>}
     {status?.configured&&reasoning(status.model)&&<Choice label="Denkaufwand" value={status.effort||'medium'} onChange={value=>changeModel(status.model,value)} options={[["low","Niedrig"],["medium","Mittel"],["high","Hoch"]]} disabled={busy||connecting}/>}
    </div><div className="paper-ai-send"><Button variant="ghost" size="sm" onPress={()=>{onConversation();setSettings(v=>!v);setSecret('')}} isDisabled={!server||busy} aria-label="KI-Einstellungen"><Settings2 size={16}/></Button><Button type="submit" className="paper-ai-submit" isDisabled={busy||connecting||loading||!question.trim()||(!meta&&status?.configured)} aria-label="Nachricht senden">{busy?<LoaderCircle size={17} className="ai-spinning"/>:<ArrowUp size={18}/>}</Button></div></div>
   </form>
   {modelError&&<button className="paper-ai-model-error" onClick={loadModels}>{modelError} Erneut laden</button>}
  </div>
 </section>
}
