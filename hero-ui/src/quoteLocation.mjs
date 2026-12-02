// Keep source offsets while ignoring PDF layout whitespace and Unicode ligatures.
export function canonicalIndex(chunks,withoutHyphens=false){
 let text='',map=[];
 chunks.forEach((value,node)=>{
  let offset=0;
  for(const char of value){
   const end=offset+char.length;
   for(const c of char.normalize('NFKC')){
    if(/\s|\u00ad/.test(c)||(withoutHyphens&&/[-‐‑]/.test(c)))continue;
    text+=c;for(let i=0;i<c.length;i++)map.push({node,start:offset,end});
   }
   offset=end;
  }
 });
 return {text,map};
}
export function quoteOffsets(chunks,quote){
 for(const withoutHyphens of [false,true]){
  const {text,map}=canonicalIndex(chunks,withoutHyphens),needle=canonicalIndex([quote],withoutHyphens).text;
  if(needle.length<12)return {error:'Die Textstelle ist zu kurz, um sie eindeutig zu markieren.'};
  const start=text.indexOf(needle);if(start<0)continue;
  if(text.indexOf(needle,start+1)>=0)return {error:'Das Zitat kommt auf dieser Seite mehrfach vor. Bitte die passende Stelle manuell markieren.'};
  return {start:map[start],end:map[start+needle.length-1]};
 }
 return {error:'Der Wortlaut ist geprüft, lässt sich in der PDF-Ansicht aber nicht eindeutig markieren. Bitte die Stelle dort manuell auswählen.'};
}
export function samePassage(a,b){
 return a.documentSha===b.documentSha&&a.page===b.page&&canonicalIndex([a.quote]).text===canonicalIndex([b.quote]).text;
}
export function locateQuote(layer,paper,quote){
 const nodes=[],walker=document.createTreeWalker(layer,NodeFilter.SHOW_TEXT);
 while(walker.nextNode())nodes.push(walker.currentNode);
 const match=quoteOffsets(nodes.map(n=>n.textContent),quote);
 if(match.error)return match;
 const range=document.createRange();range.setStart(nodes[match.start.node],match.start.start);range.setEnd(nodes[match.end.node],match.end.end);
 const box=paper.getBoundingClientRect();
 if(!box.width||!box.height)return {error:'Die PDF-Seite ist noch nicht sichtbar.'};
 const rects=Array.from(range.getClientRects()).filter(r=>r.width>1&&r.height>1).map(r=>{
  const x=Math.max(0,(r.left-box.left)/box.width),y=Math.max(0,(r.top-box.top)/box.height);
  return {x,y,width:Math.min(1-x,r.width/box.width),height:Math.min(1-y,r.height/box.height)};
 }).filter(r=>r.width>0&&r.height>0);
 return rects.length?{rects}:{error:'Die Fundstelle konnte nicht sichtbar markiert werden.'};
}
