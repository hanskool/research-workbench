import React,{useState,useEffect,useRef,useCallback,useLayoutEffect,useId} from 'react';
import {Button,TextArea,Input,TextField,Label,Switch,Select,ListBox,Card} from './components/reui.jsx';
import * as pdfjs from 'pdfjs-dist';
import 'pdfjs-dist/web/pdf_viewer.css';
import './reader.css';
import QuickScan,{useQuickScan} from './QuickScan.jsx';
import {BookOpen,ArrowLeft,MoreHorizontal,Archive,Search,MessageSquare,FileUp,LayoutGrid,FileText,Highlighter} from 'lucide-react';
import {DropdownMenu} from 'radix-ui';
import NotionPanel from './NotionPanel.jsx';
import PaperAI from './PaperAI.jsx';
import SectionTabs from './components/SectionTabs.jsx';
import PaperDetails from './components/PaperDetails.jsx';
import PaperAbstract from './components/PaperAbstract.jsx';
import CitationProposal from './CitationProposal.jsx';
import {palette} from './writing.js';
import {mergeHighlightRects} from './highlightRects.mjs';
import {locateQuote,samePassage} from './quoteLocation.mjs';
import {useReaderSplit} from './useReaderSplit.jsx';
pdfjs.GlobalWorkerOptions.workerSrc=new URL('./assets/pdf.worker.min.mjs',location.href).href;
const shortAuthor=p=>{const names=(p.authorList?.length?p.authorList:[p.authors||'Ohne Autor']).map(x=>x.trim().split(/\s+/).at(-1));return names.length>2?names[0]+' et al.':names.join(' & ')};
export const citation=(p,h)=>`(${shortAuthor(p)}, ${p.year||'o. J.'}, ${h.printedPage?'S. '+h.printedPage:'PDF-S. '+h.page+'; Druckseite prüfen'})`;
const Arrow=()=> <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12 4l-6 6 6 6M6 10h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;

/* All pages keep their place in the document; only nearby pages allocate a canvas. */
function PdfPage({doc,page,width,zoom,ratio,scrollRoot,highlights,focus,onSelect,onHighlight,proposal,onLocated,scanPassages}){
 const slot=useRef(),canvas=useRef(),text=useRef(),paper=useRef(),measured=useRef(false);
 const[near,setNear]=useState(page===1),[aspect,setAspect]=useState(ratio),[ready,setReady]=useState(false),[error,setError]=useState(''),[hasText,setHasText]=useState(true);
 const [scanRects,setScanRects]=useState([]);
 const w=Math.max(240,width)*zoom,h=w*aspect;
 useEffect(()=>{
  if(!ready||!near){setScanRects([]);return}
  setScanRects((scanPassages||[]).filter(p=>p.page===page).flatMap(p=>{const found=locateQuote(text.current,paper.current,p.quote);return (found.rects||[]).map(rect=>({...rect,id:p.id,label:p.label}))}));
 },[scanPassages,page,ready,near,w]);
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
 <div className="scan-highlight-layer" aria-hidden="true">{scanRects.map((r,i)=><span key={r.id+'-'+i} style={{left:r.x*100+'%',top:r.y*100+'%',width:r.width*100+'%',height:r.height*100+'%'}}/>)}</div>
 <div className="highlight-layer">{marks.flatMap(mark=>mergeHighlightRects(mark.rects||[]).map((r,i)=><button key={mark.id+'-'+i} className={(focus===mark.id?'active-mark ':'')+(mark.id==='ai-preview'?'ai-preview-mark':'')} style={{'--mark-rgb':palette[mark.colorIndex??0],left:r.x*100+'%',top:r.y*100+'%',width:r.width*100+'%',height:r.height*100+'%'}} title={mark.comment||mark.quote} aria-label={'Gedanke '+(mark.number||'')+' zur Textstelle: '+(mark.comment||mark.quote).slice(0,90)} onClick={()=>onHighlight(mark.id)}/>))}</div></div>
 {ready&&!hasText&&<p className="reader-hint">Für diese gescannte Seite ist eine Textebene (OCR) nötig, um Text zu markieren.</p>}</section>
}
function PdfDocument({doc,zoom,highlights,focus,onSelect,onHighlight,jump,onPage,proposal,onLocated,scanPassages}){
 const pane=useRef();const[width,setWidth]=useState(600),[ratio,setRatio]=useState(1.414);
 useEffect(()=>{const obs=new ResizeObserver(([e])=>setWidth(Math.max(240,e.contentRect.width-48)));obs.observe(pane.current);return()=>obs.disconnect()},[]);
 useEffect(()=>{let live=true;doc.getPage(1).then(p=>{if(live){const v=p.getViewport({scale:1});setRatio(v.height/v.width)}});return()=>{live=false}},[doc]);
 useEffect(()=>{if(!jump)return;const parent=pane.current,el=parent.querySelector('[data-page="'+jump.page+'"]');if(!el)return;const paper=el.querySelector('.pdf-paper');const pr=parent.getBoundingClientRect(),er=paper.getBoundingClientRect();const y=jump.rects?.[0]?.y||0;parent.scrollTo({top:parent.scrollTop+er.top-pr.top+y*er.height-72,behavior:'auto'});onPage(jump.page)},[jump,width,ratio,zoom]);
 function scrolled(){const root=pane.current;if(!root)return;const top=root.getBoundingClientRect().top+100;let nearest=1,min=Infinity;for(const el of root.querySelectorAll('.pdf-page-slot')){const r=el.getBoundingClientRect();const dist=r.top<=top&&r.bottom>=top?0:Math.abs(r.top-top);if(dist<min){nearest=Number(el.dataset.page);min=dist}}onPage(nearest)}
 return <div ref={pane} className="document-pane" onScroll={scrolled} tabIndex={0} aria-label="PDF durchgehend scrollen">{Array.from({length:doc.numPages},(_,i)=><PdfPage key={i+1} doc={doc} page={i+1} width={width} zoom={zoom} ratio={ratio} scrollRoot={pane} highlights={highlights} focus={focus} onSelect={onSelect} onHighlight={onHighlight} proposal={proposal} onLocated={onLocated} scanPassages={scanPassages}/>)}</div>
}
// A plain writing surface that grows with its content, including after resizing the split.
function EditableText({label,value,onChange,placeholder,className=''}){
 const id=useId(),field=useRef(null);
 useLayoutEffect(()=>{
  const el=field.current;let width=0;
  const fit=()=>{
   if(!el.getClientRects().length)return;
   el.style.height='auto';
   const style=getComputedStyle(el),border=style.boxSizing==='border-box'?parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth):0;
   el.style.height=Math.ceil(el.scrollHeight+border)+'px';
  };fit();
  const observer=new ResizeObserver(([entry])=>{if(entry.contentRect.width!==width){width=entry.contentRect.width;fit()}});
  observer.observe(el);return()=>observer.disconnect();
 },[value]);
 return <div className={'editable-prose '+className}><label htmlFor={id}>{label}</label><textarea ref={field} id={id} rows={2} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/></div>
}
function Thought({h,index,paper,onFocus,onSave}){
 const[value,setValue]=useState(h.comment||'');
 const item={...h,index,question:h.aiSource?.question,relation:h.aiSource?.relation||'related'};
 return <div id={'comment-'+h.id}><CitationProposal item={item} saved accepted draft={value} onDraft={v=>{setValue(v);onSave({...h,comment:v})}} onOpen={()=>onFocus(h,true)} onArchive={()=>onSave({...h,comment:value,archived:true})}/></div>;
}
export default function Reader({onGenerateOverview,chapterOptions=[],suggestedChapter,paper,onClose,onArchive,api,token,server,documents,onDocument,initialHighlights,onHighlights,reviewed,onReviewed,rating,annotation,onAnnotation}){
 const[meta,setMeta]=useState(documents[String(paper.id)]),[doc,setDoc]=useState(null),[page,setPage]=useState(1),[zoom,setZoom]=useState(1),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[saving,setSaving]=useState(false),[selection,setSelection]=useState(null),[comment,setComment]=useState(''),[printed,setPrinted]=useState(''),[highlights,setHighlights]=useState(initialHighlights||[]),[focus,setFocus]=useState(''),[jump,setJump]=useState(null);
 const split=useReaderSplit();
 const scanState=useQuickScan({paperId:paper.id,meta,server,api});
 const scanPassages=scanState.visible?scanState.scan?.passages:undefined;
 const [readerView,setReaderView]=useState('notes'),[chatOpen,setChatOpen]=useState(false);
 function closeChat(){previewProposal(null);setChatOpen(false);requestAnimationFrame(()=>document.getElementById('reader-tab-'+readerView)?.focus())}
 const [contextRequest,setContextRequest]=useState(null);
 function askThought(h,index){setChatOpen(true);setContextRequest({id:h.id,label:'Gedanke '+index,comment:h.comment,quote:h.quote,page:h.page,documentSha:h.documentSha,nonce:Date.now()})}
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
 function switchReader(view){previewProposal(null);setChatOpen(false);setReaderView(view)}
 async function acceptProposal(item,text,rects){
  if(!rects?.length||item.documentSha!==meta?.sha256)throw Error('Bitte die aktuelle Fundstelle zuerst in der PDF prüfen.');
  const existing=highlightRef.current.find(h=>h.id===item.id||samePassage(h,item));
  if(existing)return existing;
  const h={id:item.id,quote:item.quote,page:item.page,rects,comment:text.trim(),printedPage:'',documentSha:meta.sha256,documentName:meta.name,colorIndex:highlightRef.current.length%palette.length,createdAt:new Date().toISOString(),aiSource:{turnId:item.turnId,index:item.index,model:item.model,question:item.question,relation:item.relation}};
  if(!await save(h))throw Error('Die Textstelle konnte nicht gespeichert werden. Bitte erneut versuchen.');
  return h;
 }
 useEffect(()=>{previewProposal(null)},[meta?.sha256,previewProposal]);
 const [overviewGenerating,setOverviewGenerating]=useState(false);
 async function generatePaperOverview(){setOverviewGenerating(true);try{await onGenerateOverview(meta);setMessage('KI-Einordnung erstellt.')}catch(e){setMessage(e.message)}finally{setOverviewGenerating(false)}}
 const [overviewStatus,setOverviewStatus]=useState('');
 const [showArchived,setShowArchived]=useState(false);
 const overviewRevision=useRef(0);
 async function saveOverview(patch){const revision=++overviewRevision.current;setOverviewStatus('');const result=await onAnnotation(patch);if(revision===overviewRevision.current)setOverviewStatus(result==='saved'?'':result==='browser'?'Im Browser gesichert – lokaler Abgleich offen':'Speichern fehlgeschlagen');}
 const upload=useRef(),highlightRef=useRef(initialHighlights||[]),saveQueue=useRef(Promise.resolve()),thoughtPane=useRef();
 useEffect(()=>{if(!meta||!server)return;let dead=false;const task=pdfjs.getDocument({url:'/api/pdf/'+paper.id+'?sha='+meta.sha256,cMapUrl:'/assets/cmaps/',cMapPacked:true,standardFontDataUrl:'/assets/standard_fonts/',wasmUrl:'/assets/wasm/'});setDoc(null);task.promise.then(d=>{if(!dead){setDoc(d);setPage(1);setJump(null)}}).catch(e=>{if(!dead)setMessage('PDF konnte nicht geöffnet werden: '+e.message)});return()=>{dead=true;task.destroy()}},[meta?.sha256,server]);
 async function find(){if(!server)return;setBusy(true);setMessage('Suche eine frei zugängliche PDF …');try{const m=await api('/api/fetchpdf/'+paper.id,{});setMeta(m);onDocument(paper.id,m);setMessage('PDF bereit.')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 
 async function attach(e){const f=e.target.files[0];if(!f)return;setBusy(true);try{if(f.size>40*1024*1024)throw Error('Bitte eine PDF bis 40 MB auswählen.');const r=await fetch('/api/pdf/'+paper.id,{method:'POST',headers:{'X-Library-Token':token,'X-File-Name':encodeURIComponent(f.name),'Content-Type':'application/pdf'},body:f});const m=await r.json();if(!r.ok)throw Error(m.error);setMeta(m);onDocument(paper.id,m);setSelection(null);setMessage('')}catch(e){setMessage(e.message)}finally{setBusy(false);e.target.value=''}}
 async function save(h){try{setSaving(true);saveQueue.current=saveQueue.current.catch(()=>{}).then(()=>api('/api/highlight',{paperId:String(paper.id),highlight:h}));await saveQueue.current;const latest=highlightRef.current;const next=latest.some(x=>x.id===h.id)?latest.map(x=>x.id===h.id?h:x):[...latest,h];highlightRef.current=next;setHighlights(next);onHighlights(paper.id,next);setMessage('Gespeichert.');return true}catch(e){setMessage('Nicht gespeichert: '+e.message);return false}finally{setSaving(false)}}
 async function add(){if(!selection||saving)return;const h={...selection,id:crypto.randomUUID(),comment:comment.trim(),printedPage:printed.trim(),documentSha:meta.sha256,documentName:meta.name,colorIndex:highlights.length%palette.length,createdAt:new Date().toISOString()};if(await save(h)){setFocus(h.id);setSelection(null);setComment('');setPrinted('');window.getSelection()?.removeAllRanges()}}
 function choose(s){switchReader('notes');if(selection&&comment.trim()){setMessage('Speichere zuerst deinen begonnenen Gedanken oder verwirf den Entwurf.');return}setSelection(s);setComment('');setPrinted('');setFocus('draft');requestAnimationFrame(()=>document.getElementById('new-thought')?.scrollIntoView({block:'nearest',behavior:'smooth'}))}
 function focusThought(h,force=false){if(force||focus!==h.id){setFocus(h.id);setJump({...h,nonce:Date.now()})}}
 function focusFromPDF(id){if(id==='ai-preview')return;switchReader('notes');setFocus(id);requestAnimationFrame(()=>document.getElementById('comment-'+id)?.scrollIntoView({behavior:'smooth',block:'nearest'}))}
 const colored=highlights.map((h,i)=>({...h,colorIndex:h.colorIndex??i%palette.length}));
 const current=colored.filter(h=>!h.archived&&h.documentSha===meta?.sha256).sort((a,b)=>a.page-b.page||a.createdAt.localeCompare(b.createdAt));const others=highlights.filter(h=>!h.archived&&h.documentSha!==meta?.sha256),archived=highlights.filter(h=>h.archived);
 const marks=[...(proposal&&proposalLocation?.rects?[{...proposal,rects:proposalLocation.rects,id:'ai-preview',comment:'KI-Vorschlag · noch nicht übernommen',colorIndex:2}]:[]),...current.map((h,i)=>({...h,number:i+1})),...(selection?[{...selection,id:'draft',comment:'Neuer Gedanke',colorIndex:highlights.length%palette.length}]:[])];
 const onPage=useCallback(n=>setPage(n),[]);
 return <div className="reader-screen"><header className="reader-header"><div className="reader-title"><Button className="reader-back" variant="ghost" size="sm" onPress={onClose} aria-label="Zurück zur Bibliothek"><ArrowLeft size={17}/><span>Literatur</span></Button></div><div className="reader-controls"><NotionPanel api={api} server={server}/>{annotation?.archived&&<span className="reader-hint">Archiviert</span>}<Switch className="review-toggle" size="sm" isSelected={reviewed} onChange={onReviewed} aria-label="Paper evaluiert"><Switch.Content><Switch.Control><Switch.Thumb/></Switch.Control><Label>Bereits evaluiert</Label></Switch.Content></Switch></div><input ref={upload} hidden type="file" accept="application/pdf,.pdf" onChange={attach}/></header>
 <div ref={split.grid} className={"reader-grid reader-resizable"+(split.dragging?" is-resizing":"")} style={{'--reader-left':split.value+'fr','--reader-right':(100-split.value)+'fr'}}> <section id="reader-details-pane" className={'reader-thoughts '+(chatOpen?'with-ai-chat':'with-ai-dock')}><div className="reader-view-switch"><SectionTabs value={readerView} onChange={switchReader} idPrefix="reader" label="Publikationsansicht" items={[{id:'notes',label:'Paper',icon:BookOpen},{id:'details',label:'Details',icon:FileText}]}/></div><div className="pane-header"><p className="reader-paper-meta">{[shortAuthor(paper),paper.year].filter(Boolean).join(' · ')}</p><h1 className="reader-paper-title">{paper.title}</h1></div> {message&&!['Gespeichert.','PDF bereit.'].includes(message)&&<div className="reader-message" role="status">{message}<Button variant="ghost" size="sm" aria-label="Hinweis schließen" onPress={()=>setMessage('')}>×</Button></div>}<div className="paper-details-page" role="tabpanel" id="reader-panel-details" aria-labelledby="reader-tab-details" hidden={chatOpen||readerView!=='details'}><PaperDetails paper={paper} meta={meta} rating={rating}/>{paper.overviewStatus==='pending'&&<div className="overview-pending"><p>Die KI-Einordnung für die Bibliotheksübersicht steht noch aus.</p><Button variant="secondary" size="sm" isDisabled={!server||!meta||overviewGenerating} onPress={generatePaperOverview}>{overviewGenerating?'KI ordnet ein …':'KI-Einordnung starten'}</Button></div>}</div><PaperAI contextRequest={contextRequest} paper={paper} meta={meta} api={api} server={server} active={chatOpen} onConversation={()=>setChatOpen(true)} onClose={closeChat} onPage={page=>setJump({page,nonce:Date.now()})} onPreview={previewProposal} location={proposalLocation} onAccept={acceptProposal} highlights={highlights}/><div className="thoughts-scroll" role="tabpanel" id="reader-panel-notes" aria-labelledby="reader-tab-notes" hidden={chatOpen||readerView!=='notes'} ref={thoughtPane}>

 <section className="paper-reading-summary">
 <div className="paper-chapter"><Select className="reui-select chapter-select" value={annotation.chapter||suggestedChapter} onChange={chapter=>saveOverview({chapter})}><Label>Kapitel</Label><Select.Trigger><Select.Value/><Select.Indicator/></Select.Trigger><Select.Popover><ListBox>{chapterOptions.filter(([id])=>id!=='__auto__').map(([id,label])=><ListBox.Item key={id} id={id} textValue={label}/>)}</ListBox></Select.Popover></Select></div>
 {overviewStatus&&<p className="reader-save-error" role="alert">{overviewStatus}</p>}
 <PaperAbstract paper={paper} meta={meta} server={server}/>
 </section>
 <section className="notes-section passage-notes" aria-labelledby="passages-heading"><div className="notes-section-heading sources-heading"><div><h3 id="passages-heading">Textstellen <span className="passage-count">{current.length}</span></h3><p>Übernommene Belege und eigene Markierungen.</p></div><Switch size="sm" className="archive-visibility" isSelected={showArchived} onChange={setShowArchived} aria-label="Archivierte Gedanken anzeigen"><Switch.Content><Switch.Control/><Label>Archivierte</Label></Switch.Content></Switch></div>
 {selection&&<section id="new-thought" className="thought thought-draft" style={{'--mark-rgb':palette[highlights.length%palette.length]}}><div className="thought-top"><span>PDF-Seite {selection.page}</span></div><TextField value={comment} onChange={setComment}><Label>Dein Gedanke</Label><TextArea className="thought-writing" rows={6} placeholder="Notiz oder Textentwurf zu dieser Stelle …"/></TextField><p className="citation-preview thought-citation">{citation(paper,{...selection,printedPage:printed})}</p><div className="thought-actions"><Button className="save-thought-action" isDisabled={saving} onPress={add}>Gedanken speichern</Button><Button className="discard-thought-action" variant="ghost" onPress={()=>{setSelection(null);setComment('');window.getSelection()?.removeAllRanges()}}>Verwerfen</Button></div></section>}
 {current.length===0&&!selection&&<div className="thought-empty"><span className="thought-empty-icon"><BookOpen size={21}/></span><div><h3>Gedanken direkt am Text festhalten</h3><p>{meta?'Markiere eine Stelle in der PDF und notiere, was du daraus für deine Arbeit mitnehmen möchtest.':'Lade eine PDF hoch, um deine Gedanken mit konkreten Textstellen zu verknüpfen.'}</p></div></div>}
 {current.map((h,i)=><Thought key={h.id} h={h} index={i+1} active={focus===h.id} paper={paper} onFocus={focusThought} onSave={save} onAsk={askThought}/>)}
 {others.length>0&&<details className="reader-details"><summary>Gedanken zu anderen PDF-Versionen ({others.length})</summary>{others.map(h=><section className="thought" key={h.id}><p>{h.comment}</p><p className="citation-preview">{citation(paper,h)}</p><small>{h.documentName} · PDF-Seite {h.page}</small></section>)}</details>}
 </section>
 {showArchived&&archived.length>0&&<section className="notes-section archive-notes" aria-labelledby="archive-heading"><div className="notes-section-heading"><h3 id="archive-heading">Archivierte Gedanken</h3><p>Aus deinen aktiven Notizen ausgeblendet. Du kannst sie jederzeit wiederherstellen.</p></div>{archived.length===0?<div className="thought-empty"><p>Hier sind noch keine Gedanken archiviert.</p></div>:archived.map(h=><section className="archived-thought" key={h.id}><div className="archived-thought-heading"><span>PDF-Seite {h.page}</span><Button variant="outline" size="sm" onPress={()=>save({...h,archived:false})}>Wiederherstellen</Button></div><p className="archived-thought-text">{h.comment||'Kein Gedanke eingetragen.'}</p><p className="citation-preview">{citation(paper,h)}</p></section>)}</section>}
 </div></section> <div {...split.handleProps} className="reader-divider"><span aria-hidden="true"/></div>
<section id="reader-pdf-pane" className="reader-document"><QuickScan state={scanState} meta={meta} server={server} onPage={page=>setJump({page,nonce:Date.now()})}/>{meta&&<div className="pdf-floating-tools"><span>Seite {page} / {doc?.numPages||'…'}</span><div className="zoom-controls"><Button variant="ghost" size="sm" aria-label="PDF verkleinern" isDisabled={zoom<=.75} onPress={()=>setZoom(z=>Math.max(.75,z-.25))}>−</Button><Button variant="ghost" size="sm" onPress={()=>setZoom(1)}>{Math.round(zoom*100)} %</Button><Button variant="ghost" size="sm" aria-label="PDF vergrößern" isDisabled={zoom>=2} onPress={()=>setZoom(z=>Math.min(2,z+.25))}>+</Button></div><Button className="pdf-manage" variant="ghost" size="sm" isDisabled={!server||busy} onPress={()=>upload.current.click()}><FileUp size={15}/><span>PDF ersetzen</span></Button></div>}
 {!meta||!server?<div className="pdf-empty-surface"><div className="pdf-empty-card"><svg width="36" height="40" viewBox="0 0 36 40" fill="none" aria-hidden="true"><path d="M8 2h13l9 9v26H8zM21 2v10h9M13 21h12M13 27h9" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg><h2>Paper hochladen</h2><p>Lade das Original hoch, um das Abstract zu lesen und Fundstellen direkt im Text zu prüfen.</p><Button variant="secondary" isDisabled={!server||busy} onPress={()=>upload.current.click()}>PDF auswählen</Button>{paper.url&&<a href={paper.url} target="_blank" rel="noreferrer">Originalpaper öffnen ↗</a>}<Button variant="ghost" size="sm" isDisabled={!server||busy} onPress={find}>{busy?'Suche läuft …':'Frei verfügbare PDF suchen'}</Button>{!server&&<p className="reader-hint">Für den Upload bitte „Bibliothek starten.command“ öffnen.</p>}</div></div>:doc?<PdfDocument doc={doc} zoom={zoom} highlights={marks} focus={focus} onSelect={choose} onHighlight={focusFromPDF} jump={jump} onPage={onPage} proposal={proposal} onLocated={locateProposal} scanPassages={scanPassages}/>:<p className="reader-loading">PDF wird geöffnet …</p>}</section>
</div>
 </div>
}
