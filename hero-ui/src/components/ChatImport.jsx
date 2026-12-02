import React,{useRef,useState} from 'react';
import {Upload} from 'lucide-react';
import {Button,Modal,TextArea} from './reui.jsx';
import {parseChatFile} from '../chatImport.js';
export default function ChatImport({onImport}){
 const input=useRef(null),trigger=useRef(null),[open,setOpen]=useState(false),[chats,setChats]=useState([]),[selected,setSelected]=useState(0),[topic,setTopic]=useState(''),[name,setName]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 async function read(e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  setError('');setChats([]);setTopic('');setName(file.name);setOpen(true);
  if(!/\.(txt|md|json|html?)$/i.test(file.name)){setError('Bitte TXT, Markdown, JSON oder HTML auswählen. ZIP-Exporte vorher entpacken.');return}
  if(file.size>2*1024*1024){setError('Die Datei ist größer als 2 MB. Exportiere bitte einen einzelnen Chat.');return}
  setLoading(true);
  try{const items=parseChatFile(await file.text(),file.name);setChats(items);setSelected(0);setTopic(items[0].prompt)}catch(e){setError(e.message||'Die Datei konnte nicht gelesen werden.')}finally{setLoading(false)}
 }
 return <div className="start-chat-import"><button ref={trigger} className="start-import-trigger" onClick={()=>input.current?.click()}><Upload size={15}/>Chat importieren</button><span>Aus Claude, ChatGPT oder Gemini</span><input ref={input} className="start-file-input" type="file" accept=".txt,.md,.json,.html,.htm" aria-label="Chat-Datei hochladen" onChange={read}/>
 <Modal isOpen={open} onOpenChange={setOpen}><Modal.Backdrop><Modal.Container><Modal.Dialog className="start-import-dialog" onCloseAutoFocus={e=>{e.preventDefault();trigger.current?.focus()}}><Modal.CloseTrigger aria-label="Chat-Import schließen"/><Modal.Header><Modal.Heading>Chat als Startpunkt</Modal.Heading></Modal.Header><Modal.Body><p className="start-import-filename">{name}</p>{loading?<p role="status">Datei wird gelesen …</p>:chats.length>0&&<>{chats.length>1&&<label>Chat auswählen<select aria-label="Chat auswählen" value={selected} onChange={e=>{const i=Number(e.target.value);setSelected(i);setTopic(chats[i].prompt)}}>{chats.map((c,i)=><option key={i} value={i}>{c.title}</option>)}</select></label>}<label htmlFor="imported-chat-topic">Themenvorschlag</label><TextArea id="imported-chat-topic" aria-label="Themenvorschlag aus Chat" value={topic} onChange={e=>setTopic(e.target.value)} maxLength={1500} rows={6}/><p>Die erste Nutzernachricht bzw. der Textanfang dient als Vorschlag. Formuliere daraus deine Forschungsfrage. Die Datei wird nur lokal gelesen.</p></>}{error&&<p className="start-error" role="alert">{error}</p>}</Modal.Body><Modal.Footer><Button variant="secondary" onPress={()=>input.current?.click()}>Andere Datei</Button><Button isDisabled={loading||!chats.length||topic.trim().length<8} onPress={()=>{onImport(topic.trim());setOpen(false)}}>Thema übernehmen</Button></Modal.Footer></Modal.Dialog></Modal.Container></Modal.Backdrop></Modal>
 </div>;
}
