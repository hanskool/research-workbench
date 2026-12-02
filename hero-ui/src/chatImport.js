// Local text extraction only. Imported content is never rendered as HTML or executed.
const contentText=value=>typeof value==='string'?value:Array.isArray(value)?value.map(contentText).filter(Boolean).join('\n'):value&&typeof value==='object'?contentText(value.parts||value.text||value.content||''):'';
function conversation(value,index){
 let messages=[];
 if(value?.mapping&&typeof value.mapping==='object'){
  const nodes=value.mapping,path=[],seen=new Set();let id=value.current_node;
  while(id&&nodes[id]&&!seen.has(id)){seen.add(id);path.unshift(nodes[id]);id=nodes[id].parent}
  messages=(path.length?path:Object.values(nodes)).map(n=>n.message).filter(Boolean).map(m=>({role:m.author?.role,text:contentText(m.content)}));
 }else if(Array.isArray(value?.chat_messages||value?.messages)){
  messages=(value.chat_messages||value.messages).map(m=>({role:m.sender||m.role,text:contentText(m.text||m.content)}));
 }
 messages=messages.filter(m=>m.text.trim()&&!['system','tool'].includes(m.role));
 if(!messages.length)return null;
 const first=messages.find(m=>['human','user'].includes(m.role))||messages[0];
 return {title:String(value.name||value.title||`Chat ${index+1}`),prompt:first.text.trim().slice(0,1500)};
}
export function parseChatFile(text,name){
 if(/\.json$/i.test(name)){
  let value;try{value=JSON.parse(text)}catch{throw Error('Die JSON-Datei ist nicht gültig.')}
  const list=Array.isArray(value)?value:Array.isArray(value.conversations)?value.conversations:[value];
  const chats=list.slice(0,100).map(conversation).filter(Boolean);
  if(!chats.length)throw Error('Kein lesbarer Chat gefunden. Exportiere den Verlauf alternativ als TXT oder Markdown.');
  return chats;
 }
 if(/\.html?$/i.test(name)){
  const template=document.createElement('template');
  template.innerHTML=text;
  template.content.querySelectorAll('script,style,noscript,template').forEach(el=>el.remove());
  text=template.content.textContent||'';
 }
 const prompt=text.replace(/\r/g,'').trim().slice(0,1500);
 if(prompt.length<8)throw Error('Die Datei enthält zu wenig lesbaren Text für ein Thema.');
 return [{title:name,prompt}];
}
