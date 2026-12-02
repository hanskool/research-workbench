import React from 'react';
import {Button,TextField,TextArea,Label} from './components/reui.jsx';
import {ArrowUpRight,Check,ChevronDown,X} from 'lucide-react';

export const relationLabel={supports:'Stützt die Aussage',qualifies:'Schränkt sie ein',contradicts:'Widerspricht der Aussage',related:'Zur Frage'};
export default function CitationProposal({item,open,onOpen,location,draft,onDraft,onAccept,onDismiss,onRestore,accepted,busy,error}){
 const dismissed=item.review==='dismissed',located=location?.id===item.id&&location.rects?.length;
 return <section id={'proposal-'+item.id} className={'ai-proposal '+(open?'is-open ':'')+(accepted?'is-accepted':dismissed?'is-dismissed':'')}>
  <button type="button" className="ai-proposal-heading" onClick={()=>onOpen(!open)} aria-expanded={open} aria-label={'Fundstelle '+item.index+' auf PDF-Seite '+item.page+' prüfen'}>
   <span className="ai-source-number">{item.index}</span><span>PDF-Seite {item.page}</span><span className="ai-proposal-state">{accepted?<><Check size={13}/>Übernommen</>:dismissed?'Verworfen':relationLabel[item.relation]||'Zur Frage'}</span><ChevronDown size={15}/>
  </button>
  <blockquote onClick={()=>onOpen(true)}>{item.quote}</blockquote>
  {open?<div className="ai-proposal-review">
   <TextField value={draft} onChange={onDraft}><Label>Gedanke zur Textstelle <span>· KI-Entwurf</span></Label><TextArea rows={3} disabled={busy||accepted} placeholder="Was möchtest du zu dieser Stelle festhalten?"/></TextField>
   <div className="ai-proposal-location" role="status">{located?<><span className="ai-location-dot"/>Im PDF markiert</>:location?.id===item.id&&location.error?location.error:'Stelle wird im PDF gesucht …'}</div>
   {error&&<p className="paper-ai-error" role="alert">{error}</p>}
   <footer>{accepted?<span className="ai-proposal-confirmed"><Check size={14}/>In deiner Karteikarte gespeichert</span>:dismissed?<Button variant="secondary" size="sm" onPress={onRestore} isDisabled={busy}>Erneut prüfen</Button>:<><Button variant="ghost" size="sm" className="ai-proposal-dismiss" onPress={onDismiss} isDisabled={busy}><X size={14}/>Verwerfen</Button><Button size="sm" onPress={onAccept} isDisabled={busy||!located||!draft.trim()}>{busy?'Speichert …':'Übernehmen'}</Button></>}</footer>
  </div>:<button className="ai-proposal-preview" onClick={()=>onOpen(true)}><ArrowUpRight size={13}/>{accepted?'Im PDF ansehen':'Im PDF prüfen'}</button>}
 </section>
}
