import React,{useEffect,useState} from 'react';
import {ChevronDown} from 'lucide-react';
export default function PaperAbstract({paper,meta,server}){
 const[expanded,setExpanded]=useState(false),[text,setText]=useState(typeof paper.abstract==='string'?paper.abstract:''),[loading,setLoading]=useState(false);
 useEffect(()=>{
  let live=true;setExpanded(false);const original=typeof paper.abstract==='string'?paper.abstract:'';setText(original);setLoading(false);
  if(original||!meta||!server)return;
  setLoading(true);
  fetch('/api/abstract/'+paper.id).then(r=>r.ok?r.json():null).then(data=>{if(live&&data?.documentSha===meta.sha256)setText(data.abstract||'')}).catch(()=>{}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[paper.id,paper.abstract,meta?.sha256,server]);
 return <section className="paper-abstract"><div className="paper-abstract-heading"><h2>Abstract</h2>{text&&<button type="button" aria-expanded={expanded} aria-controls="paper-abstract-text" onClick={()=>setExpanded(v=>!v)}>{expanded?'Weniger':'Mehr anzeigen'}<ChevronDown size={14}/></button>}</div><p id="paper-abstract-text" className={expanded?'':'is-collapsed'}>{loading?'Abstract wird aus der PDF gelesen …':text||'Kein Original-Abstract hinterlegt.'}</p></section>
}
