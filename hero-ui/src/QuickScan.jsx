import React,{useEffect,useRef,useState} from 'react';
import {Button,Switch,Label} from './components/reui.jsx';
import {Popover,PopoverTrigger,PopoverContent} from './components/ui/popover';
import {ScanText,LoaderCircle} from 'lucide-react';

export function useQuickScan({paperId,meta,server,api}){
 const [scan,setScan]=useState(null),[visible,setVisible]=useState(true),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const generation=useRef(0),running=useRef(false);
 useEffect(()=>{
  const revision=++generation.current;let live=true;setScan(null);setVisible(true);setError('');setBusy(false);
  if(!meta||!server){setLoading(false);return}
  setLoading(true);
  fetch('/api/ai/scan/'+paperId).then(async response=>{if(!response.ok)throw Error('Schnellscan nicht erreichbar. Bitte den Bibliotheksserver neu starten.');return response.json()}).then(data=>{if(live&&revision===generation.current&&data.scan?.documentSha===meta.sha256)setScan(data.scan)}).catch(e=>{if(live)setError(e.message)}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[paperId,meta?.sha256,server]);
 async function start(){
  if(running.current||scan||!meta||loading)return;
  const revision=generation.current;running.current=true;setBusy(true);setError('');
  try{const result=await api('/api/ai/scan',{paperId:String(paperId),documentSha:meta.sha256});if(revision===generation.current){setScan(result);setVisible(true)}}catch(e){if(revision===generation.current)setError(e.message)}finally{running.current=false;if(revision===generation.current)setBusy(false)}
 }
 return {scan,visible,setVisible,loading,busy,error,start};
}
export default function QuickScan({state,meta,server,onPage}){
 const {scan,visible,setVisible,loading,busy,error,start}=state;
 return <div className="pdf-scan-tools"><Popover><PopoverTrigger asChild><Button variant="secondary" size="sm" className="quick-scan-trigger" isDisabled={!meta||!server} title={!meta?'Zuerst eine PDF hochladen':'Wichtige Passagen zum schnellen Lesen'}>{busy?<LoaderCircle size={15} className="ai-spinning"/>:<ScanText size={15}/>}Schnell-Scan{scan&&<span className="scan-count">{scan.passages.length}</span>}</Button></PopoverTrigger><PopoverContent align="end" className="quick-scan-popover">
 <h2>Schnell-Scan</h2>
 {loading?<p role="status">Gespeicherten Scan laden …</p>:scan?<>
 <div className="scan-visibility"><Switch isSelected={visible} onChange={setVisible} aria-label="Schnellscan-Markierungen anzeigen"><Switch.Content><Switch.Control/><Label>Gelbe Markierungen</Label></Switch.Content></Switch><small>{scan.passages.length} Textstellen</small></div>
 <p>{scan.summary}</p><div className="scan-passages">{scan.passages.map((passage,i)=><button key={passage.id} onClick={()=>{setVisible(true);onPage(passage.page)}}><span>{i+1}. {passage.label}</span><small>S. {passage.page}</small></button>)}</div>
 {scan.warning&&<p className="scan-warning">{scan.warning}</p>}<small>Gespeichert · {scan.model}. Ein- und Ausblenden startet keinen neuen Scan. KI-Lesehilfe: Kontext und Abbildungen im Original prüfen.</small>
 </>:<><p>Die entscheidenden Passagen zu Beitrag, Methode, Ergebnissen und Grenzen werden gelb markiert.</p><p className="scan-disclosure">Einmal pro PDF-Version mit deinem gewählten KI-Modell. Beim Start wird der PDF-Text an OpenAI gesendet; es gelten deine API-Kosten. Danach bleibt der Scan lokal gespeichert.</p><Button onPress={start} isDisabled={busy||loading} aria-busy={busy}>{busy?'Paper wird gelesen …':'Schnell-Scan starten'}</Button></>}
 {error&&<p role="alert" className="paper-ai-error">{error}</p>}
 </PopoverContent></Popover></div>
}
