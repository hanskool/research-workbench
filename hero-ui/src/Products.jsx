import React,{useState,useMemo,useRef} from 'react';
import {Button,Card,Chip,TextField,Input,TextArea,Label,Select,ListBox,Switch,Modal} from './components/reui.jsx';
import research from '../../Produktrecherche-2026-11-28.json';
import './products.css';
import CategoryChip from './components/CategoryChip.jsx';
import SearchField from './SearchField';
import {ChevronDown,ArrowUpRight} from 'lucide-react';

export const productCategories=[...new Set(research.products.map(p=>p.category))];
export const productCounts=Object.fromEntries(productCategories.map(c=>[c,research.products.filter(p=>p.category===c).length]));
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const domain=url=>new URL(url).hostname.replace(/^www\./,'');
const own=(annotations,p)=>annotations['product:'+p.id]||{note:'',rating:null,reviewed:false};
function Filter({label,value,onChange,options}){
 return <Select className={'filter reui-select'+(value?' has-value':'')} value={value||'all'} onChange={v=>onChange(v==='all'?'':String(v))}>
  <Label>{label}</Label><Select.Trigger><Select.Value/><Select.Indicator/></Select.Trigger>
  <Select.Popover className="reui-popover" placement="bottom start"><ListBox>{options.map(([id,text])=><ListBox.Item key={id||'all'} id={id||'all'} textValue={text}><Label>{text}</Label><ListBox.ItemIndicator/></ListBox.Item>)}</ListBox></Select.Popover>
 </Select>;
}
function Preview({p}){
 const[failed,setFailed]=useState(false),[embed,setEmbed]=useState(false);
 const image=p.preview?.image&&!failed;
 return <div className="product-preview">
  <Modal onOpenChange={open=>{if(!open)setEmbed(false)}}>
   <Button variant="ghost" className="product-preview-trigger" aria-label={'Vorschau von '+p.name+' vergrößern'}>
    {image?<img src={p.preview.image} alt={p.preview.imageAlt||('Vorschaubild des Anbieters: '+p.name)} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<span className="product-preview-fallback"><span>{domain(p.website)}</span><strong>{p.name}</strong><span>{p.tagline}</span></span>}
    <span className="preview-expand" aria-hidden="true">↗</span>
   </Button>
   <Modal.Backdrop><Modal.Container size="lg"><Modal.Dialog className="product-preview-dialog">
    <Modal.CloseTrigger aria-label="Vorschau schließen"/><Modal.Header><Modal.Heading>{p.name}</Modal.Heading><p>{p.tagline}</p></Modal.Header>
    <Modal.Body>
     {embed?<><p className="preview-embed-note">Externe Website. Falls sie hier nicht lädt, öffne sie über den Link unten.</p><iframe title={'Website-Vorschau: '+p.name} src={p.preview.finalUrl||p.preview.page} sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" loading="lazy"/></>:image?<img className="product-preview-large" src={p.preview.image} alt={p.preview.imageAlt||('Vorschaubild: '+p.name)} referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<p>Kein Vorschaubild verfügbar. Die Website erreichst du über den Link unten.</p>}
     <p className="preview-credit">{embed?'Die Einbettung wird vom Anbieter geladen.':(p.preview.imageLabel||'Vorschaubild des Anbieters · keine eigene Funktionsprüfung.')} <a href={p.preview?.page||p.website} target="_blank" rel="noreferrer">Bildquelle ↗</a></p>
    </Modal.Body>
    <Modal.Footer>{p.preview?.embedAllowed&&<Button variant="secondary" onPress={()=>setEmbed(v=>!v)}>{embed?'Bild anzeigen':'Website hier ansehen'}</Button>}<a className="product-external-link" href={p.website} target="_blank" rel="noreferrer">Website öffnen ↗</a><Button variant="ghost" slot="close">Schließen</Button></Modal.Footer>
   </Modal.Dialog></Modal.Container></Modal.Backdrop>
  </Modal>
  <div className="preview-caption"><span>{image?(p.preview.imageLabel||'Anbieter-Vorschau'):'Vorschau nicht verfügbar'}</span><a href={p.website} target="_blank" rel="noreferrer">{domain(p.website)} ↗</a></div>
  <div className="product-sources"><h3>Quellen</h3>{p.sources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noreferrer"><span>{s.title}</span><ArrowUpRight size={13} aria-hidden="true"/></a>)}<span className="product-checked-date">Geprüft am 28.11.2026</span></div><details className="product-access"><summary>Zugang und Prüfstand</summary><p>{p.access}</p></details>
 </div>;
}
export default function Products({category,onCategory,annotations,onSave,server}){
 const[showRemoved,setShowRemoved]=useState(false);
 const[query,setQuery]=useState(''),[control,setControl]=useState(''),[stage,setStage]=useState(''),[review,setReview]=useState(''),[sort,setSort]=useState('recommended'),[filters,setFilters]=useState(false),[limit,setLimit]=useState(8);
 const viewKey=JSON.stringify([category,control,stage,review,sort,query]);
 const ranking=useRef({key:null,annotations:{}});
 if(ranking.current.key!==viewKey)ranking.current={key:viewKey,annotations};
 const rank=p=>own(ranking.current.annotations,p).rating??0;
 const rows=useMemo(()=>research.products.filter(p=>(showRemoved?own(annotations,p).archived:!own(annotations,p).archived)&&(!category||p.category===category)&&(!control||p.control===control)&&(!stage||p.status===stage)&&(!review||!!own(annotations,p).reviewed===(review==='done'))&&normalize([p.name,p.company,p.tagline,p.summary,p.model,p.feedback,p.relevance,p.question,own(annotations,p).note].join(' ')).includes(normalize(query))).sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'de'):sort==='mine'?rank(b)-rank(a)||b.aiFit-a.aiFit:Number(b.seed)-Number(a.seed)||b.aiFit-a.aiFit),[category,control,stage,review,sort,query,annotations,showRemoved]);
 const active=[category&&{label:category,clear:()=>onCategory('')},control&&{label:'Feedback: '+control,clear:()=>setControl('')},stage&&{label:stage,clear:()=>setStage('')},review&&{label:review==='done'?'Geprüft':'Noch zu prüfen',clear:()=>setReview('')},query&&{label:'Suche: '+query,clear:()=>setQuery('')}].filter(Boolean);
 const reset=()=>{onCategory('');setQuery('');setControl('');setStage('');setReview('');setLimit(8)};
 const setFilter=setter=>value=>{setter(value);setLimit(8)};
 function exportResearch(){const data={...research,products:rows.map(p=>({...p,myAssessment:own(annotations,p)}))};const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='Produktrecherche-Auswahl.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 return <section className="products-view">
  <header><div><h1>{category||'Produkte & Entwicklungen'}</h1><p>Wie persönliche KI entsteht – und was Menschen an ihrem digitalen Bild verändern können.</p></div><span className="product-research-date">Stand 28.11.2026</span></header>
  <div className="library-toolbar"><div className="filterbar"><div className="search-row"><Button className="filter-toggle" variant="secondary" aria-expanded={filters} aria-controls="product-filters" onPress={()=>setFilters(v=>!v)}><svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 6h8m4 0h2M3 14h2m4 0h8M11 3v6M5 11v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>Filter{active.length>0&&<span className="filter-count">{active.length}</span>}<ChevronDown size={14} aria-hidden="true" style={{transform:filters?'rotate(180deg)':undefined}}/></Button><SearchField label="Produkte durchsuchen" placeholder="Produkte, Funktionen oder Notizen suchen …" value={query} onChange={setFilter(setQuery)}/></div>
   {filters&&<div className="filter-row product-filter-row" id="product-filters"><Filter label="Feedback am persönlichen Modell" value={control} onChange={setFilter(setControl)} options={[['','Alle Möglichkeiten'],...[...new Set(research.products.map(p=>p.control))].map(x=>[x,x])]}/><Filter label="Entwicklungsstand" value={stage} onChange={setFilter(setStage)} options={[['','Alle Entwicklungsstände'],...[...new Set(research.products.map(p=>p.status))].map(x=>[x,x])]}/><Filter label="Meine Prüfung" value={review} onChange={setFilter(setReview)} options={[['','Alle Einträge'],['todo','Noch zu prüfen'],['done','Geprüft']]}/><Filter label="Reihenfolge" value={sort} onChange={setFilter(setSort)} options={[['recommended','Deine Beispiele zuerst'],['mine','Meine Wertung'],['name','Name A–Z']]}/></div>}
   {active.length>0&&<div className="active-filter-summary" aria-label="Aktive Produktfilter">{active.map(f=><Button key={f.label} className="active-filter-chip" size="sm" variant="secondary" onPress={f.clear} aria-label={f.label+' entfernen'}>{f.label}<span aria-hidden="true">×</span></Button>)}<Button size="sm" variant="ghost" onPress={reset}>Alle löschen</Button></div>}
  </div>
  <div className="list-meta"><Button size="sm" variant="ghost" onPress={()=>setShowRemoved(v=>!v)}>{showRemoved?'Aktive Produkte anzeigen':'Entfernte anzeigen'}</Button><span aria-live="polite">{rows.length} {rows.length===1?'Eintrag':'Einträge'} · Anbieter- und Projektquellen</span><Button size="sm" variant="ghost" onPress={exportResearch}>Auswahl exportieren ↗</Button></div>
  </div><div className="product-list">{rows.slice(0,limit).map(p=>{const mine=own(annotations,p);return <Card key={p.id} className="product-card" variant="transparent">
   <Card.Header className="product-card-heading"><div><div className="product-eyebrow"><span className="product-company">{p.company}</span><CategoryChip category={p.category}/>{p.seed&&<span className="product-seed-label">Dein Beispiel</span>}</div><h2 className="card__title"><a href={p.website} target="_blank" rel="noreferrer">{p.name}<span aria-hidden="true"> ↗</span></a></h2><Card.Description>{p.tagline}</Card.Description></div><Chip size="sm" className={'product-stage'+(p.status==='Historischer Vergleich'?' is-historical':'')}>{p.status}</Chip></Card.Header>
   <Card.Content className="product-card-body"><Preview p={p}/><div className="product-description"><div className="product-copy-grid"><section><h3>Überblick</h3><p>{p.summary}</p><h3>Persönliches Modell</h3><p>{p.model}</p></section><section><h3>Feedback und Kontrolle <Chip size="sm" className={'product-control '+(p.control==='Bearbeitbar'?'is-editable':'')}>{p.control}</Chip></h3><p>{p.feedback}</p><h3>Relevanz für meine Arbeit</h3><p>{p.relevance}</p></section></div><section className="product-question"><h3>Offene Frage</h3><p>{p.question}</p></section></div>
   <aside className="product-assessment" aria-label={'Meine Einschätzung zu '+p.name}><div><div className="rating-heading"><h3>Wertung</h3><span className="personal-score rated" title={mine.rating==null?'KI-Vorschlag, bis du selbst bewertest':'Deine Wertung'}>{(mine.rating??p.aiFit)?(mine.rating??p.aiFit)+' / 5':'Noch offen'}</span></div><div className="ratings">{[1,2,3,4,5].map(n=><Button size="sm" key={n} variant={(mine.rating??p.aiFit)===n?'primary':'secondary'} aria-pressed={(mine.rating??p.aiFit)===n} aria-label={n+' von 5 für '+p.name} onPress={()=>onSave(p,{rating:mine.rating===n?null:n})}>{n}</Button>)}</div><Switch size="sm" className="review-toggle" isSelected={!!mine.reviewed} onChange={v=>onSave(p,{reviewed:v})} aria-label={'Produkt geprüft: '+p.name}><Switch.Content><Switch.Control><Switch.Thumb/></Switch.Control><Label>{mine.reviewed?'Selbst geprüft':'Noch selbst prüfen'}</Label></Switch.Content></Switch></div><TextField className="product-note" value={mine.note||''} onChange={v=>onSave(p,{note:v})}><Label>Meine Notizen</Label><TextArea rows={3} placeholder={'Notizen zu '+p.name+' …'}/><small>{server?'Automatisch im Projektordner gespeichert.':'Automatisch in diesem Browser gespeichert.'}</small></TextField><div className="product-row-actions"><a href={p.website} target="_blank" rel="noreferrer">Website öffnen ↗</a><Button variant="ghost" size="sm" onPress={()=>onSave(p,{archived:!mine.archived})}>{mine.archived?'Wiederherstellen':'Entfernen'}</Button></div></aside></Card.Content>
  </Card>})}</div>
  {!rows.length&&<div className="empty">{showRemoved?'Keine entfernten Produkte.':'Keine Produkte passen zu diesen Filtern.'}<Button variant="secondary" onPress={reset}>Filter zurücksetzen</Button></div>}
  {rows.length>limit&&<Button className="load-more" variant="secondary" onPress={()=>setLimit(v=>v+8)}>Weitere anzeigen ({Math.min(limit,rows.length)} / {rows.length})</Button>}

  <p className="product-footnote">„Nicht dokumentiert“ heißt: in den verlinkten Quellen nicht belegt. Die KI-Passung beschreibt die Nähe zu deiner Arbeit, nicht die Qualität des Produkts.</p>
 </section>;
}
