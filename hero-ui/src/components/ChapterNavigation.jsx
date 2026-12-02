import React,{useState} from 'react';
import {Plus,Check,X} from 'lucide-react';
import {Button,Input} from './reui.jsx';
export default function ChapterNavigation({chapters,active,onSelect,onChange,count}) {
 const [editing,setEditing]=useState(null),[name,setName]=useState(''),[error,setError]=useState('');
 function begin(c){setEditing(c?.id||'new');setName(c?.name||'');setError('');}
 function submit(e){e.preventDefault();const title=name.trim();if(!title){setError('Bitte gib einen Kapiteltitel ein.');return;}if(chapters.some(c=>c.id!==editing&&c.name.toLowerCase()===title.toLowerCase())){setError('Dieses Kapitel gibt es bereits.');return;}
 const next=editing==='new'?[...chapters,{id:'custom-'+crypto.randomUUID(),number:String(chapters.length+1),name:title,description:''}]:chapters.map(c=>c.id===editing?{...c,name:title}:c);onChange(next);setEditing(null);}
 const form=<form className="chapter-edit" onSubmit={submit}><Input autoFocus aria-label="Kapiteltitel" value={name} maxLength={120} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')setEditing(null)}}/><div><Button type="submit" size="sm" variant="secondary" aria-label="Kapitel speichern"><Check size={14}/></Button><Button size="sm" variant="ghost" onPress={()=>setEditing(null)} aria-label="Bearbeitung abbrechen"><X size={14}/></Button></div>{error&&<small role="alert">{error}</small>}</form>;
 return <>{chapters.map(c=><React.Fragment key={c.id}>{editing===c.id?form:<div className="chapter-item"><Button className="chapter-nav-item" size="sm" variant="ghost" aria-current={active===c.id?'true':undefined} onPress={()=>onSelect(c.id)} onDoubleClick={()=>begin(c)} onKeyDown={e=>{if(e.key==='F2'){e.preventDefault();begin(c)}}} title="Doppelklick zum Umbenennen"><span className="chapter-index">{c.number.padStart(2,'0')}</span><span className="chapter-name">{c.name}</span><span>{count(c.id)}</span></Button></div>}</React.Fragment>)}{editing==='new'?form:<Button className="chapter-add" variant="ghost" size="sm" onPress={()=>begin(null)}><Plus size={15}/>Kapitel hinzufügen</Button>}</>;
}
