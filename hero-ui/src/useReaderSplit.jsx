import {useState,useRef,useEffect} from 'react';
const KEY='literature-reader-details-share-v2',DEFAULT=38;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export function useReaderSplit(){
 const grid=useRef(null),drag=useRef(null),current=useRef(DEFAULT);
 const [value,setValue]=useState(()=>{try{const saved=Number(localStorage.getItem(KEY));return saved>=25&&saved<=75?saved:DEFAULT}catch{return DEFAULT}});
 const [bounds,setBounds]=useState([25,75]),[dragging,setDragging]=useState(false);
 current.current=value;
 const persist=v=>{try{localStorage.setItem(KEY,String(v))}catch{}};
 const change=(v,save=false)=>{const next=clamp(v,...bounds);current.current=next;setValue(next);if(save)persist(next)};
 useEffect(()=>{const observer=new ResizeObserver(([e])=>{if(e.contentRect.width<=760)return;const usable=e.contentRect.width-14;const limits=[Math.max(25,320/usable*100),Math.min(75,100-300/usable*100)];setBounds(limits);setValue(v=>clamp(v,...limits))});observer.observe(grid.current);return()=>observer.disconnect()},[]);
 function finish(e){if(!drag.current)return;drag.current=null;setDragging(false);persist(current.current);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}
 return {grid,value,dragging,handleProps:{
  role:'separator',tabIndex:0,'aria-label':'Breite von PDF und Notizen ändern','aria-orientation':'vertical','aria-controls':'reader-details-pane reader-pdf-pane','aria-valuemin':Math.round(bounds[0]),'aria-valuemax':Math.round(bounds[1]),'aria-valuenow':Math.round(value),'aria-valuetext':`Details ${Math.round(value)} Prozent, PDF ${100-Math.round(value)} Prozent`,title:'Ziehen zum Anpassen · Doppelklick zum Zurücksetzen',
  onPointerDown:e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.focus();e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,value:current.current,width:grid.current.getBoundingClientRect().width-14};setDragging(true)},
  onPointerMove:e=>{if(drag.current)change(drag.current.value+(e.clientX-drag.current.x)/drag.current.width*100)},
  onPointerUp:finish,onPointerCancel:finish,onLostPointerCapture:()=>{if(drag.current){drag.current=null;setDragging(false);persist(current.current)}},
  onDoubleClick:()=>change(DEFAULT,true),
  onKeyDown:e=>{const step=e.shiftKey?10:2;const targets={ArrowLeft:current.current-step,ArrowRight:current.current+step,Home:bounds[0],End:bounds[1],Enter:DEFAULT};if(e.key in targets){e.preventDefault();change(targets[e.key],true)}}
 }};
}
