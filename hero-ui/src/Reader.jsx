import React,{useState,useEffect,useRef,useCallback,useLayoutEffect,useId} from 'react';
import {Button,TextArea,Input,TextField,Label,Switch,Select,ListBox,Card,ToggleButtonGroup,ToggleButton} from './components/reui.jsx';
import * as pdfjs from 'pdfjs-dist';
import 'pdfjs-dist/web/pdf_viewer.css';
import './reader.css';
import {Popover,PopoverTrigger,PopoverContent} from './components/ui/popover';
import {BookOpen,ExternalLink,ArrowLeft,MoreHorizontal,Archive,Search,MessageSquare,FileUp} from 'lucide-react';
import {DropdownMenu} from 'radix-ui';
import NotionPanel from './NotionPanel.jsx';
import PaperAI from './PaperAI.jsx';
import {palette} from './writing.js';
import {mergeHighlightRects} from './highlightRects.mjs';
import {locateQuote,samePassage} from './quoteLocation.mjs';
import {useReaderSplit} from './useReaderSplit.jsx';
pdfjs.GlobalWorkerOptions.workerSrc=new URL('./assets/pdf.worker.min.mjs',location.href).href;
const shortAuthor=p=>{const names=(p.authorList?.length?p.authorList:[p.authors||'Ohne Autor']).map(x=>x.trim().split(/\s+/).at(-1));return names.length>2?names[0]+' et al.':names.join(' & ')};
export const citation=(p,h)=>`(${shortAuthor(p)}, ${p.year||'o. J.'}, ${h.printedPage?'S. '+h.printedPage:'PDF-S. '+h.page+'; Druckseite prüfen'})`;
const reference=p=>`${p.authors} (${p.year||'o. J.'}). ${p.title}. ${p.venue||''}${p.doi?' https://doi.org/'+p.doi:p.url?' '+p.url:''}`;
const Arrow=()=> <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12 4l-6 6 6 6M6 10h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;

/* All pages keep their place in the document; only nearby pages allocate a canvas. */
function PdfPage({doc,page,width,zoom,ratio,scrollRoot,highlights,focus,onSelect,onHighlight,proposal,onLocated}){
 const slot=useRef(),canvas=useRef(),text=useRef(),paper=useRef(),measured=useRef(false);
 const[near,setNear]=useState(page===1),[aspect,setAspect]=useState(ratio),[ready,setReady]=useState(false),[error,setError]=useState(''),[hasText,setHasText]=useState(true);
 const w=Math.max(240,width)*zoom,h=w*aspect;
 useEffect(()=>{if(!measured.current)setAspect(ratio)},[ratio]);
 useEffect(()=>{const obs=new IntersectionObserver(([e])=>setNear(e.isIntersecting),{root:scrollRoot.current,rootMargin:'700px 0px'});obs.observe(slot.current);return()=>obs.disconnect()},[scrollRoot]);
 useEffect(()=>{
  if(!near){setReady(false);return}
  let dead=false,task,layer;setReady(false);setError('');
  (async()=>{const pg=await doc.getPage(page);if(dead)return;const base=pg.getViewport({scale:1});measured.current=true;setAspect(base.height/base.width);const viewport=pg.getViewport({scale:w/base.width});const dpr=Math.min(devicePixelRatio||1,2);const cvs=canvas.current;cvs.width=Math.ceil(viewport.width*dpr);cvs.height=Math.ceil(viewport.height*dpr);task=pg.render({canvasContext:cvs.getContext('2d'),viewport,transform:[dpr,0,0,dpr,0,0]});await task.promise;if(dead)return;const content=await pg.getTextContent();if(dead)return;setHasText(content.items.some(i=>i.str?.trim()));text.current.replaceChildren();text.current.style.setProperty('--scale-factor',viewport.scale);text.current.style.setProperty('--total-scale-factor',viewport.scale);layer=new pdfjs.TextLayer({textContentSource:content,container:text.current,viewport});await layer.render();if(!dead)setReady(true)})().catch(e=>{if(!dead&&e.name!=='RenderingCancelledException')setError(e.message)});
  return()=>{dead=true;task?.cancel();layer?.cancel()};
 },[doc,page,w,near]);
 useEffect(()=>{
  if(!proposal||proposal.page!==page||!ready||!near)return;
  const result=locateQuote(text.current,paper.current,proposal.quote);
  onLocated({id:proposal.id,...result});
 },[proposal?.id,page,ready,near,w,onLocated]);
 function select(){const sel=window.getSelection();if(!sel?.rangeCount||sel.isCollapsed)return;const r=sel.getRangeAt(0);if(!text.current.contains(r.startContainer)||!text.current.contains(r.endContainer))return;const quote=sel.toString().trim();if(!quote)return;const box=paper.current.getBoundingClientRect();const rects=Array.from(r.getClientRects()).filter(x=>x.width>1&&x.height>1).map(x=>({x:Math.max(0,(x.left-box.left)/box.width),y:Math.max(0,(x.top-box.top)/box.height),width:Math.min(1,x.width/box.width),height:Math.min(1,x.height/box.height)}));onSelect({quote,page,rects});}
 const marks=highlights.filter(x=>x.page===page&&!x.archived);
 return <section ref={slot} className="pdf-page-slot" id={'pdf-page-'+page} data-page={page} aria-label={'PDF-Seite '+page} style={{width:w}}><div className="pdf-page-caption">Seite {page}</div><div ref={paper} className="pdf-paper" style={{width:w,height:h}}>
 {near&&<><canvas ref={canvas} style={{width:w,height:h}}/><div className="textLayer" ref={text} onMouseUp={select} onKeyUp={select}/></>}
 {!ready&&<div className="page-placeholder">{error?'Seite konnte nicht geladen werden: '+error:'Seite '+page}</div>}
 <div className="highlight-layer">{marks.flatMap(mark=>mergeHighlightRects(mark.rects||[]).map((r,i)=><button key={mark.id+'-'+i} className={(focus===mark.id?'active-mark ':'')+(mark.id==='ai-preview'?'ai-preview-mark':'')} style={{'--mark-rgb':palette[mark.colorIndex??0],left:r.x*100+'%',top:r.y*100+'%',width:r.width*100+'%',height:r.height*100+'%'}} title={mark.comment||mark.quote} aria-label={'Gedanke '+(mark.number||'')+' zur Textstelle: '+(mark.comment||mark.quote).slice(0,90)} onClick={()=>onHighlight(mark.id)}/>))}</div></div>
 {ready&&!hasText&&<p className="reader-hint">Für diese gescannte Seite ist eine Textebene (OCR) nötig, um Text zu markieren.</p>}</section>
}
function PdfDocument({doc,zoom,highlights,focus,onSelect,onHighlight,jump,onPage,proposal,onLocated}){
 const pane=useRef();const[width,setWidth]=useState(600),[ratio,setRatio]=useState(1.414);
 useEffect(()=>{const obs=new ResizeObserver(([e])=>setWidth(Math.max(240,e.contentRect.width-48)));obs.observe(pane.current);return()=>obs.disconnect()},[]);
 useEffect(()=>{let live=true;doc.getPage(1).then(p=>{if(live){const v=p.getViewport({scale:1});setRatio(v.height/v.width)}});return()=>{live=false}},[doc]);
 useEffect(()=>{if(!jump)return;const parent=pane.current,el=parent.querySelector('[data-page="'+jump.page+'"]');if(!el)return;const paper=el.querySelector('.pdf-paper');const pr=parent.getBoundingClientRect(),er=paper.getBoundingClientRect();const y=jump.rects?.[0]?.y||0;parent.scrollTo({top:parent.scrollTop+er.top-pr.top+y*er.height-72,behavior:'auto'});onPage(jump.page)},[jump,width,ratio,zoom]);
 function scrolled(){const root=pane.current;if(!root)return;const top=root.getBoundingClientRect().top+100;let nearest=1,min=Infinity;for(const el of root.querySelectorAll('.pdf-page-slot')){const r=el.getBoundingClientRect();const dist=r.top<=top&&r.bottom>=top?0:Math.abs(r.top-top);if(dist<min){nearest=Number(el.dataset.page);min=dist}}onPage(nearest)}
 return <div ref={pane} className="document-pane" onScroll={scrolled} tabIndex={0} aria-label="PDF durchgehend scrollen">{Array.from({length:doc.numPages},(_,i)=><PdfPage key={i+1} doc={doc} page={i+1} width={width} zoom={zoom} ratio={ratio} scrollRoot={pane} highlights={highlights} focus={focus} onSelect={onSelect} onHighlight={onHighlight} proposal={proposal} onLocated={onLocated}/>)}</div>
}
// A plain writing surface that grows with its content, including after resizing the split.
function EditableText({label,value,onChange,placeholder,className=''}){
 const id=useId(),field=useRef(null);
 useLayoutEffect(()=>{
  const el=field.current;let width=0;
  const fit=()=>{el.style.height='auto';el.style.height=el.scrollHeight+'px'};fit();
  const observer=new ResizeObserver(([entry])=>{if(entry.contentRect.width!==width){width=entry.contentRect.width;fit()}});
  observer.observe(el);return()=>observer.disconnect();
 },[value]);
 return <div className={'editable-prose '+className}><label htmlFor={id}>{label}</label><textarea ref={field} id={id} rows={2} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/></div>
}
function Thought({h,index,active,paper,onFocus,onSave,onAsk}){
 const[value,setValue]=useState(h.comment||'');
 return <section id={'comment-'+h.id} className={'thought '+(active?'is-focused':'')} style={{'--mark-rgb':palette[h.colorIndex??0]}} onFocusCapture={()=>onFocus(h)}>
 <div className="thought-top"><span className="thought-number">{index}</span><Button variant="ghost" size="sm" onPress={()=>onFocus(h,true)}>Textstelle auf PDF-Seite {h.page} <span aria-hidden="true">↗</span></Button>
 <DropdownMenu.Root><DropdownMenu.Trigger asChild><Button className="thought-menu-trigger" variant="ghost" aria-label={'Aktionen für Gedanke '+index}><MoreHorizontal size={18}/></Button></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className="thought-menu" align="end" sideOffset={6}><DropdownMenu.Item className="thought-menu-archive" onSelect={()=>onSave({...h,comment:value,archived:true})}><Archive size={15}/>Archivieren</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root>
 </div>
 <EditableText label="Mein Gedanke" className="thought-prose" value={value} onChange={v=>{setValue(v);onSave({...h,comment:v})}} placeholder="Notiz oder Textentwurf zu dieser Stelle …"/>
 <div className="thought-bottom"><p className="citation-preview thought-citation">{citation(paper,h)}</p><Button variant="ghost" size="sm" className="thought-ask" onPress={()=>onAsk({...h,comment:value},index)}><MessageSquare size={14}/>Im Chat prüfen</Button></div>
 </section>
}
export default function Reader({chapterOptions=[],suggestedChapter,paper,onClose,onArchive,api,token,server,documents,onDocument,initialHighlights,onHighlights,reviewed,onReviewed,rating,annotation,onAnnotation}){
 const[meta,setMeta]=useState(documents[String(paper.id)]),[doc,setDoc]=useState(null),[page,setPage]=useState(1),[zoom,setZoom]=useState(1),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[saving,setSaving]=useState(false),[selection,setSelection]=useState(null),[comment,setComment]=useState(''),[printed,setPrinted]=useState(''),[highlights,setHighlights]=useState(initialHighlights||[]),[focus,setFocus]=useState(''),[jump,setJump]=useState(null);
 const split=useReaderSplit();
 const [readerView,setReaderView]=useState('notes');
 const footerRef=useRef(null),[footerHeight,setFooterHeight]=useState(72);
 useLayoutEffect(()=>{const observer=new ResizeObserver(([e])=>{if(e.target.offsetHeight)setFooterHeight(e.target.offsetHeight)});observer.observe(footerRef.current);return()=>observer.disconnect()},[]);
 const [contextRequest,setContextRequest]=useState(null);
 function askThought(h,index){switchReader('chat');setContextRequest({id:h.id,label:'Gedanke '+index,comment:h.comment,quote:h.quote,page:h.page,documentSha:h.documentSha,nonce:Date.now()})}
 const [proposal,setProposal]=useState(null),[proposalLocation,setProposalLocation]=useState(null);
 const proposalRef=useRef(null);
 const previewProposal=useCallback(value=>{
  proposalRef.current=value;setProposal(value);setProposalLocation(null);
  if(value){setJump({page:value.page,nonce:Date.now()});setFocus('ai-preview')}
 },[]);
 const locateProposal=useCallback(result=>{
  if(result.id!==proposalRef.current?.id)return;
  setProposalLocation(result);
  if(result.rects?.length)setJump({page:proposalRef.current.page,rects:result.rects,nonce:Date.now()});
 },[]);
 function switchReader(view){previewProposal(null);setReaderView(view)}
 async function acceptProposal(item,text,rects){
  if(!rects?.length||item.documentSha!==meta?.sha256)throw Error('Bitte die aktuelle Fundstelle zuerst in der PDF prüfen.');
  const existing=highlightRef.current.find(h=>h.id===item.id||samePassage(h,item));
  if(existing)return existing;
  const h={id:item.id,quote:item.quote,page:item.page,rects,comment:text.trim(),printedPage:'',documentSha:meta.sha256,documentName:meta.name,colorIndex:highlightRef.current.length%palette.length,createdAt:new Date().toISOString(),aiSource:{turnId:item.turnId,index:item.index,model:item.model,question:item.question,relation:item.relation}};
  if(!await save(h))throw Error('Die Textstelle konnte nicht gespeichert werden. Bitte erneut versuchen.');
  return h;
 }
 useEffect(()=>{previewProposal(null)},[meta?.sha256,previewProposal]);
 const [overviewStatus,setOverviewStatus]=useState('');
 const [quietSaveStatus,setQuietSaveStatus]=useState('Änderungen werden automatisch gespeichert.');
 useEffect(()=>{
  const text=saving?'Speichert …':overviewStatus||(message==='Gespeichert.'?'Lokal gespeichert':'');
  if(text==='Speichert …'){const timer=setTimeout(()=>setQuietSaveStatus(text),500);return()=>clearTimeout(timer)}
  if(text)setQuietSaveStatus(text);
 },[saving,overviewStatus,message]);
 const [showArchived,setShowArchived]=useState(false);
 const overviewRevision=useRef(0);
 async function saveOverview(patch){const revision=++overviewRevision.current;setOverviewStatus('Speichert …');const result=await onAnnotation(patch);if(revision===overviewRevision.current)setOverviewStatus(result==='saved'?'Lokal gespeichert':result==='browser'?'Im Browser gesichert – lokaler Abgleich offen':'Speichern fehlgeschlagen');}
 const upload=useRef(),highlightRef=useRef(initialHighlights||[]),saveQueue=useRef(Promise.resolve()),thoughtPane=useRef();
 useEffect(()=>{if(!meta||!server)return;let dead=false;const task=pdfjs.getDocument({url:'/api/pdf/'+paper.id+'?sha='+meta.sha256,cMapUrl:'/assets/cmaps/',cMapPacked:true,standardFontDataUrl:'/assets/standard_fonts/',wasmUrl:'/assets/wasm/'});setDoc(null);task.promise.then(d=>{if(!dead){setDoc(d);setPage(1);setJump(null)}}).catch(e=>{if(!dead)setMessage('PDF konnte nicht geöffnet werden: '+e.message)});return()=>{dead=true;task.destroy()}},[meta?.sha256,server]);
 async function find(){if(!server)return;setBusy(true);setMessage('Suche eine frei zugängliche PDF …');try{const m=await api('/api/fetchpdf/'+paper.id,{});setMeta(m);onDocument(paper.id,m);setMessage('PDF bereit.')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 
 async function attach(e){const f=e.target.files[0];if(!f)return;setBusy(true);try{if(f.size>40*1024*1024)throw Error('Bitte eine PDF bis 40 MB auswählen.');const r=await fetch('/api/pdf/'+paper.id,{method:'POST',headers:{'X-Library-Token':token,'X-File-Name':encodeURIComponent(f.name),'Content-Type':'application/pdf'},body:f});const m=await r.json();if(!r.ok)throw Error(m.error);setMeta(m);onDocument(paper.id,m);setSelection(null);setMessage('PDF gespeichert. Deine Gedanken bleiben mit der jeweiligen Version verbunden.')}catch(e){setMessage(e.message)}finally{setBusy(false);e.target.value=''}}
 async function save(h){try{setSaving(true);saveQueue.current=saveQueue.current.catch(()=>{}).then(()=>api('/api/highlight',{paperId:String(paper.id),highlight:h}));await saveQueue.current;const latest=highlightRef.current;const next=latest.some(x=>x.id===h.id)?latest.map(x=>x.id===h.id?h:x):[...latest,h];highlightRef.current=next;setHighlights(next);onHighlights(paper.id,next);setMessage('Gespeichert.');return true}catch(e){setMessage('Nicht gespeichert: '+e.message);return false}finally{setSaving(false)}}
 async function add(){if(!selection||saving)return;const h={...selection,id:crypto.randomUUID(),comment:comment.trim(),printedPage:printed.trim(),documentSha:meta.sha256,documentName:meta.name,colorIndex:highlights.length%palette.length,createdAt:new Date().toISOString()};if(await save(h)){setFocus(h.id);setSelection(null);setComment('');setPrinted('');window.getSelection()?.removeAllRanges()}}
 function choose(s){switchReader('notes');if(selection&&comment.trim()){setMessage('Speichere zuerst deinen begonnenen Gedanken oder verwirf den Entwurf.');return}setSelection(s);setComment('');setPrinted('');setFocus('draft');requestAnimationFrame(()=>document.getElementById('new-thought')?.scrollIntoView({block:'nearest',behavior:'smooth'}))}
 function focusThought(h,force=false){if(force||focus!==h.id){setFocus(h.id);setJump({...h,nonce:Date.now()})}}
 function focusFromPDF(id){if(id==='ai-preview')return;switchReader('notes');setFocus(id);requestAnimationFrame(()=>document.getElementById('comment-'+id)?.scrollIntoView({behavior:'smooth',block:'nearest'}))}
 const colored=highlights.map((h,i)=>({...h,colorIndex:h.colorIndex??i%palette.length}));
 const current=colored.filter(h=>!h.archived&&h.documentSha===meta?.sha256).sort((a,b)=>a.page-b.page||a.createdAt.localeCompare(b.createdAt));const others=highlights.filter(h=>!h.archived&&h.documentSha!==meta?.sha256),archived=highlights.filter(h=>h.archived);
 const marks=[...(proposal&&proposalLocation?.rects?[{...proposal,rects:proposalLocation.rects,id:'ai-preview',comment:'KI-Vorschlag · noch nicht übernommen',colorIndex:2}]:[]),...current.map((h,i)=>({...h,number:i+1})),...(selection?[{...selection,id:'draft',comment:'Neuer Gedanke',colorIndex:highlights.length%palette.length}]:[])];
 const onPage=useCallback(n=>setPage(n),[]);
 return <div className="reader-screen"><header className="reader-header"><div className="reader-title"><Button className="reader-back" variant="ghost" size="sm" onPress={onClose} aria-label="Zurück zur Bibliothek"><ArrowLeft size={17}/><span>Literatur</span></Button></div><div className="reader-controls"><NotionPanel api={api} server={server}/>{annotation?.archived&&<span className="reader-hint">Archiviert</span>}<Switch className="review-toggle" size="sm" isSelected={reviewed} onChange={onReviewed} aria-label="Paper evaluiert"><Switch.Content><Switch.Control><Switch.Thumb/></Switch.Control><Label>Bereits evaluiert</Label></Switch.Content></Switch>{rating&&<span className="personal-score rated">{rating} / 5</span>}</div><input ref={upload} hidden type="file" accept="application/pdf,.pdf" onChange={attach}/></header>
 <div ref={split.grid} className={"reader-grid reader-resizable"+(split.dragging?" is-resizing":"")} style={{'--reader-left':split.value+'fr','--reader-right':(100-split.value)+'fr'}}><section id="reader-pdf-pane" className="reader-document">{meta&&<div className="pdf-floating-tools"><span>Seite {page} / {doc?.numPages||'…'}</span><div className="zoom-controls"><Button variant="ghost" size="sm" aria-label="PDF verkleinern" isDisabled={zoom<=.75} onPress={()=>setZoom(z=>Math.max(.75,z-.25))}>−</Button><Button variant="ghost" size="sm" onPress={()=>setZoom(1)}>{Math.round(zoom*100)} %</Button><Button variant="ghost" size="sm" aria-label="PDF vergrößern" isDisabled={zoom>=2} onPress={()=>setZoom(z=>Math.min(2,z+.25))}>+</Button></div><Button className="pdf-manage" variant="ghost" size="sm" isDisabled={!server||busy} onPress={()=>upload.current.click()}><FileUp size={15}/><span>PDF ersetzen</span></Button></div>}
 {!meta||!server?<div className="pdf-empty-surface"><div className="pdf-empty-card"><svg width="36" height="40" viewBox="0 0 36 40" fill="none" aria-hidden="true"><path d="M8 2h13l9 9v26H8zM21 2v10h9M13 21h12M13 27h9" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg><h2>Paper hochladen</h2><p>Deine Zusammenfassung und Einsatzideen kannst du schon festhalten. Mit der PDF kommen die markierten Textstellen dazu.</p><Button variant="secondary" isDisabled={!server||busy} onPress={()=>upload.current.click()}>PDF auswählen</Button>{paper.url&&<a href={paper.url} target="_blank" rel="noreferrer">Originalpaper öffnen ↗</a>}<Button variant="ghost" size="sm" isDisabled={!server||busy} onPress={find}>{busy?'Suche läuft …':'Frei verfügbare PDF suchen'}</Button>{!server&&<p className="reader-hint">Für den Upload bitte „Bibliothek starten.command“ öffnen.</p>}</div></div>:doc?<PdfDocument doc={doc} zoom={zoom} highlights={marks} focus={focus} onSelect={choose} onHighlight={focusFromPDF} jump={jump} onPage={onPage} proposal={proposal} onLocated={locateProposal}/>:<p className="reader-loading">PDF wird geöffnet …</p>}</section>
 <div {...split.handleProps} className="reader-divider"><span aria-hidden="true"/></div>
 <section style={{'--reader-footer-height':footerHeight+'px'}} className={'reader-thoughts '+(readerView==='notes'?'with-ai-dock':'with-ai-chat')}><div className="pane-header"><h1 className="reader-paper-title">{paper.title}</h1></div><div className="reader-view-switch"><ToggleButtonGroup className="reader-mode-toggle" aria-label="Karteikarte oder Chat" selectedKeys={new Set([readerView])} onSelectionChange={keys=>switchReader([...keys][0])}><ToggleButton id="notes">Karteikarte</ToggleButton><ToggleButton id="chat">Chat</ToggleButton></ToggleButtonGroup></div><PaperAI contextRequest={contextRequest} paper={paper} meta={meta} api={api} server={server} active={readerView==='chat'} onConversation={()=>switchReader('chat')} onPage={page=>setJump({page,nonce:Date.now()})} onPreview={previewProposal} location={proposalLocation} onAccept={acceptProposal} highlights={highlights}/><div className="thoughts-scroll" hidden={readerView!=='notes'} ref={thoughtPane}>
 {message&&!['Gespeichert.','PDF bereit.'].includes(message)&&<div className="reader-message" role="status">{message}<Button variant="ghost" size="sm" aria-label="Hinweis schließen" onPress={()=>setMessage('')}>×</Button></div>}
 <section className="reader-overview-fields reader-card-fields" aria-labelledby="general-notes-heading">
 <h2 id="general-notes-heading" className="reader-section-title">Allgemein</h2>
 <div className="paper-chapter"><Select className="reui-select chapter-select" value={annotation.chapter||'__auto__'} onChange={chapter=>saveOverview({chapter:chapter==='__auto__'?null:chapter})}><Label>Kapitel</Label><Select.Trigger><Select.Value/><Select.Indicator/></Select.Trigger><Select.Popover><ListBox>{chapterOptions.map(([id,label])=><ListBox.Item key={id} id={id} textValue={label}/>)}</ListBox></Select.Popover></Select><small>{annotation.chapter?'Selbst zugeordnet.':'Vorschlag: '+suggestedChapter}</small></div>
 <EditableText label="Zusammenfassung" value={annotation?.summary||''} onChange={summary=>saveOverview({summary})} placeholder="Worum geht es? Was sind die wichtigsten Erkenntnisse?"/>
 <EditableText label="Verwendungszweck in meiner Arbeit" value={annotation?.usage||''} onChange={usage=>saveOverview({usage})} placeholder="Wie möchte ich dieses Paper in meiner Arbeit verwenden?"/>

 {annotation?.note&&<details className="reader-details"><summary>Weitere Notizen aus der Literaturübersicht</summary><TextField value={annotation.note} onChange={note=>saveOverview({note})}><Label>Weitere Notizen</Label><TextArea rows={4}/></TextField></details>}
 </section>
 <section className="notes-section passage-notes" aria-labelledby="passages-heading"><div className="notes-section-heading sources-heading"><div><h3 id="passages-heading">Textstellen & Gedanken</h3><p>Gedanken mit einer konkreten Stelle im Paper.</p></div><span>{current.length}</span></div>
 {selection&&<section id="new-thought" className="thought thought-draft" style={{'--mark-rgb':palette[highlights.length%palette.length]}}><div className="thought-top"><span>PDF-Seite {selection.page}</span></div><TextField value={comment} onChange={setComment}><Label>Dein Gedanke</Label><TextArea className="thought-writing" rows={6} placeholder="Notiz oder Textentwurf zu dieser Stelle …"/></TextField><p className="citation-preview thought-citation">{citation(paper,{...selection,printedPage:printed})}</p><div className="thought-actions"><Button className="save-thought-action" isDisabled={saving} onPress={add}>Gedanken speichern</Button><Button className="discard-thought-action" variant="ghost" onPress={()=>{setSelection(null);setComment('');window.getSelection()?.removeAllRanges()}}>Verwerfen</Button></div></section>}
 {current.length===0&&!selection&&<div className="thought-empty"><span className="thought-empty-icon"><BookOpen size={21}/></span><div><h3>Gedanken direkt am Text festhalten</h3><p>{meta?'Markiere eine Stelle in der PDF und notiere, was du daraus für deine Arbeit mitnehmen möchtest.':'Lade eine PDF hoch, um deine Gedanken mit konkreten Textstellen zu verknüpfen.'}</p></div></div>}
 {current.map((h,i)=><Thought key={h.id} h={h} index={i+1} active={focus===h.id} paper={paper} onFocus={focusThought} onSave={save} onAsk={askThought}/>)}
 {others.length>0&&<details className="reader-details"><summary>Gedanken zu anderen PDF-Versionen ({others.length})</summary>{others.map(h=><section className="thought" key={h.id}><p>{h.comment}</p><p className="citation-preview">{citation(paper,h)}</p><small>{h.documentName} · PDF-Seite {h.page}</small></section>)}</details>}
 </section>
 {showArchived&&<section className="notes-section archive-notes" aria-labelledby="archive-heading"><div className="notes-section-heading"><h3 id="archive-heading">Archivierte Gedanken</h3><p>Aus deinen aktiven Notizen ausgeblendet. Du kannst sie jederzeit wiederherstellen.</p></div>{archived.length===0?<div className="thought-empty"><p>Hier sind noch keine Gedanken archiviert.</p></div>:archived.map(h=><section className="archived-thought" key={h.id}><div className="archived-thought-heading"><span>PDF-Seite {h.page}</span><Button variant="outline" size="sm" onPress={()=>save({...h,archived:false})}>Wiederherstellen</Button></div><p className="archived-thought-text">{h.comment||'Kein Gedanke eingetragen.'}</p><p className="citation-preview">{citation(paper,h)}</p></section>)}</section>}
 </div><div ref={footerRef} className="citation-footer" hidden={readerView!=='notes'}><span className="reader-save-status" role="status" aria-live="polite">{quietSaveStatus}</span><Switch size="sm" className="archive-visibility" isSelected={showArchived} onChange={setShowArchived} aria-label="Archivierte Gedanken anzeigen"><Switch.Content><Switch.Control><Switch.Thumb/></Switch.Control><Label>Archivierte anzeigen{archived.length>0?' · '+archived.length:''}</Label></Switch.Content></Switch><Popover><PopoverTrigger asChild><Button variant="ghost" size="sm"><BookOpen size={14}/>Paperdetails & Zitierhinweis</Button></PopoverTrigger><PopoverContent side="top" align="end" sideOffset={10} className="citation-popover" aria-label="Paperdetails und Zitierhinweise"><h2>Paperdetails & Zitierhinweis</h2><div className="metadata-sheet"><dl>{[
 ['Titel',paper.title],['Autoren',paper.authors||paper.authorList?.join(', ')],['Jahr',paper.year],['Veröffentlicht in',paper.venue],['Verlag / Plattform',paper.publicationSource?.label],['Publikationsform',paper.kind],['DOI',paper.doi],['Zitationen',paper.citations==null?'Nicht bekannt':paper.citations.toLocaleString('de-DE')],['Wertung',rating?rating+' / 5':'Noch offen'],['PDF',meta?.name||'Noch nicht hinterlegt']
 ].map(([label,value])=><React.Fragment key={label}><dt>{label}</dt><dd>{value||'Nicht angegeben'}</dd></React.Fragment>)}</dl>{paper.url&&<a href={paper.url} target="_blank" rel="noreferrer">Originalquelle öffnen <ExternalLink size={13}/></a>}{paper.evidence&&<div className="metadata-evidence"><span>Prüfstand</span><p>{paper.evidence}</p></div>}</div><h3 className="reference-heading">Literaturangabe</h3><p>{reference(paper)}</p><p className="citation-note">„PDF-S.“ zählt die Dateiseiten. Für deine Arbeit bei Bedarf die gedruckte Seitenzahl ergänzen und den verlangten Zitierstil prüfen.</p></PopoverContent></Popover></div></section></div>
 </div>
}
