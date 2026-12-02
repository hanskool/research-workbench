import React,{useState} from 'react';
export default function EditableChapterTitle({value,onChange}){
 const [editing,setEditing]=useState(false),[draft,setDraft]=useState(value);
 function finish(){const name=draft.trim();if(name&&name!==value)onChange(name);setEditing(false)}
 return editing?<input className="editable-chapter-title" aria-label="Kapiteltitel bearbeiten" autoFocus maxLength={120} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={finish} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();finish()}if(e.key==='Escape'){e.preventDefault();setEditing(false)}}}/>:<span tabIndex={0} role="button" title="Doppelklick zum Umbenennen" onDoubleClick={()=>{setDraft(value);setEditing(true)}} onKeyDown={e=>{if(e.key==='Enter'||e.key==='F2'){setDraft(value);setEditing(true)}}}>{value}</span>;
}
