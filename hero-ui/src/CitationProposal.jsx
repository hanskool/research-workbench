import React,{useLayoutEffect,useRef} from 'react';
import {Button} from './components/reui.jsx';
import {ArrowUpRight,Check,Archive,Info} from 'lucide-react';

export const relationLabel={supports:'Stützt die Aussage',qualifies:'Schränkt die Aussage ein',contradicts:'Widerlegt die Aussage',related:'Neutral',neutral:'Neutral'};
export default function CitationProposal({item,onOpen,location,draft,onDraft,onAccept,onDismiss,onRestore,onArchive,accepted,busy,error,saved=false}){
 const dismissed=item.review==='dismissed',located=location?.id===item.id&&location.rects?.length;
 const locationError=location?.id===item.id&&location.error;
 const field=useRef(null);
 useLayoutEffect(()=>{const el=field.current;if(!el)return;let width=0;const fit=()=>{if(!el.getClientRects().length)return;el.style.height='auto';el.style.height=(el.scrollHeight+2)+'px'};fit();const observer=new ResizeObserver(([e])=>{if(e.contentRect.width!==width){width=e.contentRect.width;fit()}});observer.observe(el);return()=>observer.disconnect()},[draft]);
 return <section id={'proposal-'+item.id} className={'ai-proposal evidence-card is-open '+(accepted?'is-accepted':dismissed?'is-dismissed':'')} aria-label={'Fundstelle '+item.index}>
  <div className="evidence-heading"><span className="ai-source-number">{item.index}</span><span className="ai-relation" data-relation={item.relation}>{relationLabel[item.relation]||'Neutral'}</span>{accepted&&<span className="evidence-accepted" role="img" aria-label="Übernommen" title="Übernommen"><Check size={16} aria-hidden="true"/></span>}{dismissed&&<span className="ai-proposal-state">Verworfen</span>}</div>
  <div className="evidence-body"><label htmlFor={'meaning-'+item.id}>Inhalt der Textstelle</label><textarea ref={field} id={'meaning-'+item.id} value={draft||''} onChange={e=>onDraft?.(e.target.value)} readOnly={!onDraft||(!saved&&accepted)} disabled={busy} rows={2} placeholder="Inhalt der Textstelle in eigenen Worten …"/>
   <div className="evidence-question"><span>Deine Anfrage</span><p>{item.question||'Manuell im Paper markiert'}</p></div>
   {locationError&&<p className="ai-proposal-location" role="status"><Info size={14}/>{locationError}</p>}
   {error&&<p className="paper-ai-error" role="alert">{error}</p>}
  </div>
  <footer className="evidence-actions"><a className="evidence-source" href={'#pdf-page-'+item.page} onClick={e=>{e.preventDefault();onOpen?.(true)}} aria-label={'Textstelle im PDF · Seite '+item.page}>Textstelle<ArrowUpRight size={14}/></a>{saved?<Button variant="ghost" size="sm" onPress={onArchive} isDisabled={busy}><Archive size={14}/>Archivieren</Button>:accepted?null:dismissed?<Button variant="secondary" size="sm" onPress={onRestore} isDisabled={busy}>Erneut prüfen</Button>:<><Button variant="ghost" size="sm" onPress={onDismiss} isDisabled={busy}>Verwerfen</Button><Button size="sm" onPress={onAccept} isDisabled={busy||!located||!draft?.trim()} title={!located?'Zuerst die Textstelle im PDF öffnen':undefined}>{busy?'Speichert …':'Übernehmen'}</Button></>}</footer>
 </section>
}
