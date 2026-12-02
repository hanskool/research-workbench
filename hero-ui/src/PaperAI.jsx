import React,{useEffect,useRef,useState} from 'react';
import {Button} from './components/reui.jsx';
import {Search,LoaderCircle,X} from 'lucide-react';
import './paper-ai.css';
import PaperComposer from './components/PaperComposer.jsx';
import CitationProposal from './CitationProposal.jsx';
import AIConnectionDialog from './components/AIConnectionDialog.jsx';
import {samePassage} from './quoteLocation.mjs';
const modelLabel=id=>id.replace(/^gpt-/,'GPT‑').replace(/-astra/g,' Astra').replace(/-sol/g,' Sol');
export default function PaperAI({paper,meta,api,server,active,onConversation,onClose,onPreview,location,onAccept,highlights=[],contextRequest}){
 const[status,setStatus]=useState(null),[settings,setSettings]=useState(false),[secret,setSecret]=useState(''),[models,setModels]=useState([]),[modelError,setModelError]=useState('');
 const[question,setQuestion]=useState(''),[result,setResult]=useState(null),[pending,setPending]=useState(''),[busy,setBusy]=useState(false),[connecting,setConnecting]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const[drafts,setDrafts]=useState({}),[reviewBusy,setReviewBusy]=useState(false),[reviewError,setReviewError]=useState(''),[reviewId,setReviewId]=useState(null),[noteContext,setNoteContext]=useState(null);
 const composerInput=useRef(null),settingsReturnFocus=useRef(null),generation=useRef(0),busyRef=useRef(false),scroll=useRef(null),acceptedIds=useRef(new Set());
 function openSettings(){settingsReturnFocus.current=document.activeElement;setSecret('');setSettings(true)}
 const items=turn=>(turn?.citations||[]).filter(c=>c.verified).map(c=>({...c,id:`ai-${turn.id}-${c.index}`,turnId:turn.id,documentSha:turn.documentSha,model:turn.model,question:turn.question}));
 function accepted(item){return acceptedIds.current.has(item.id)||highlights.some(h=>h.id===item.id||samePassage(h,item))}
 function openReview(item){setReviewId(item.id);setReviewError('');onPreview(item)}
 function nextReview(after){const next=items(result).find(c=>c.id!==after.id&&c.review!=='dismissed'&&!accepted(c));if(next){openReview(next);requestAnimationFrame(()=>document.getElementById('proposal-'+next.id)?.scrollIntoView({block:'nearest',behavior:'smooth'}))}else{setReviewId(null);onPreview(null)}}
 useEffect(()=>{if(!active){generation.current++;setResult(null);setDrafts({});setQuestion('');setNoteContext(null);setReviewError('');setError('');setReviewId(null);setPending('');acceptedIds.current.clear()}},[active]);
 useEffect(()=>{if(!contextRequest||contextRequest.documentSha!==meta?.sha256)return;setNoteContext(contextRequest);setQuestion('Welche Stellen im Paper stützen oder relativieren diesen Gedanken?');requestAnimationFrame(()=>composerInput.current?.focus())},[contextRequest]);
 async function loadModels(){setModelError('');try{const result=await api('/api/ai/models',{});setModels(result.models||[])}catch(e){setModelError(e.message)}}
 useEffect(()=>{
  let live=true;generation.current++;setResult(null);setNoteContext(null);setQuestion('');setLoading(true);setError('');
  if(!server){setLoading(false);return}
  fetch('/api/ai/status').then(async response=>{if(!response.ok)throw Error('Die KI-Funktion ist nicht erreichbar. Bitte den Bibliotheksserver neu starten.');const st=await response.json();if(live){setStatus(st);if(st.credentialError)setError(st.credentialError)}}).catch(e=>{if(live)setError(e.message)}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false;generation.current++};
 },[paper.id,meta?.sha256,server]);
 useEffect(()=>{if(status?.configured)loadModels()},[status?.configured]);
 useEffect(()=>{scroll.current?.scrollTo({top:0})},[result,pending]);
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
  if(!status?.configured){openSettings();return}
  if(!meta){setError('Bitte zuerst die PDF dieses Papers hochladen.');return}
  onConversation();const revision=generation.current,submitted=question.trim();busyRef.current=true;setBusy(true);setPending(submitted);setQuestion('');setResult(null);setDrafts({});setError('');onPreview(null);
  try{const answer=await api('/api/ai/ask',{paperId:String(paper.id),documentSha:meta.sha256,question:submitted,mode:'search',ephemeral:true,noteContext});if(revision===generation.current){setResult(answer);setNoteContext(null);const first=items(answer).find(c=>!accepted(c));if(first)openReview(first)}}catch(e){if(revision===generation.current){setError(e.message);setQuestion(submitted)}}finally{busyRef.current=false;setBusy(false);if(revision===generation.current)setPending('')}
 }
 function decision(item,value){setResult(turn=>({...turn,citations:turn.citations.map(c=>c.index===item.index?{...c,review:value}:c)}));if(value==='dismissed')nextReview(item);else openReview(item)}
 async function accept(item){
  if(reviewBusy||location?.id!==item.id||!location.rects?.length)return;
  setReviewBusy(true);setReviewError('');
  try{await onAccept(item,drafts[item.id]??item.comment??'',location.rects);acceptedIds.current.add(item.id);nextReview(item)}catch(e){setReviewError(e.message)}finally{setReviewBusy(false)}
 }
 const preferred=['gpt-6.2-astra','gpt-6.2-sol','gpt-4.1-mini'];
 const modelOptions=Array.from(new Set([status?.model,...models.map(m=>m.id)].filter(Boolean))).sort((a,b)=>{const rank=x=>preferred.includes(x)?preferred.indexOf(x):preferred.length;return rank(a)-rank(b)||b.localeCompare(a)}).map(id=>[id,modelLabel(id)]);
 const evidence=items(result);
 return <section className={'paper-ai '+(active?'is-chat':'is-docked')} aria-label="Fundstellensuche">
  <div className="paper-ai-panel" role="region" aria-label="Gefundene Textstellen" hidden={!active}>
   <header className="paper-chat-heading"><span>Fundstellen prüfen</span><Button variant="ghost" size="sm" aria-label="Fundstellensuche schließen" onPress={onClose}><X size={16}/></Button></header>
   <div className="paper-ai-scroll" ref={scroll}>
    {!result&&!pending&&<div className="paper-ai-empty"><Search size={22}/><h2>Finde Belege im Paper</h2><p>{meta?'Prüfe eine Aussage oder stelle eine Frage. Du kannst bestätigende, neutrale und widersprechende Stellen finden.':'Lade rechts eine PDF hoch, um Originalstellen zu prüfen.'}</p>{!status?.configured&&server&&<Button variant="secondary" size="sm" onPress={openSettings}>KI verbinden</Button>}</div>}
    {pending&&<><div className="paper-ai-user">{pending}</div><div className="paper-ai-working" role="status"><LoaderCircle size={16}/>Sucht im Paper …</div></>}
    {result&&<><div className="paper-ai-user">{result.question}</div>{result.answer?.trim()&&<div className="paper-ai-answer">{result.answer}</div>}{!evidence.length&&<p className="evidence-empty" role="status">Keine überprüfbare Fundstelle gefunden.</p>}
     <div className="ai-proposal-list">{evidence.map(item=><CitationProposal key={item.id} item={item} onOpen={()=>openReview(item)} location={location} draft={drafts[item.id]??item.comment??''} onDraft={value=>setDrafts(d=>({...d,[item.id]:value}))} onAccept={()=>accept(item)} onDismiss={()=>decision(item,'dismissed')} onRestore={()=>decision(item,'pending')} accepted={accepted(item)} busy={reviewBusy} error={reviewId===item.id?reviewError:''}/>)}</div>
     {result.warning&&<p className="paper-ai-warning">{result.warning}</p>}
    </>}
   </div>
  </div>
  <div className="paper-ai-dock">
   {error&&<p role="alert" className="paper-ai-error">{error}</p>}
   <PaperComposer question={question} onChange={value=>{setQuestion(value);if(value.trim()&&!active)onConversation()}} onSubmit={ask} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(!busy&&server&&!loading)ask(e)}}} onSettings={openSettings} onClearContext={()=>setNoteContext(null)} noteContext={noteContext} composerInput={composerInput} busy={busy} loading={loading} server={server} connecting={connecting} meta={meta} status={status} modelOptions={modelOptions} changeModel={changeModel}/>
   {modelError&&<button className="paper-ai-model-error" onClick={loadModels}>{modelError} Erneut laden</button>}
  </div>
  <AIConnectionDialog returnFocusRef={settingsReturnFocus} open={settings} onOpenChange={setSettings} status={status} secret={secret} onSecret={setSecret} onSubmit={configure} onDisconnect={disconnect} busy={connecting||busy} error={error} models={modelOptions} onModel={changeModel}/>
 </section>
}
