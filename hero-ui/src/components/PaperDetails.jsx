import React from 'react';
import {ExternalLink} from 'lucide-react';
const safeUrl = value => { try { const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:null; } catch { return null; } };
export default function PaperDetails({paper,meta,rating}) {
 const source=safeUrl(paper.url),evidence=safeUrl(paper.evidenceUrl);
 const reference=`${paper.authors} (${paper.year||'o. J.'}). ${paper.title}. ${paper.venue||''}${paper.doi?' https://doi.org/'+paper.doi:source?' '+source:''}`;
 const rows=[
  ['Titel',paper.title],['Autoren',paper.authors||paper.authorList?.join(', ')],['Jahr',paper.year],
  ['Veröffentlicht in',paper.venue],['Verlag / Plattform',paper.publicationSource?.label],['Publikationsform',paper.kind],
  ['DOI',paper.doi],['Zitationen',paper.citations==null?'Nicht bekannt':paper.citations.toLocaleString('de-DE')],
  ['Deine Wertung',rating?rating+' / 5':'Noch offen'],['PDF',meta?.name||'Noch nicht hinterlegt'],
  ['Originalquelle',source?<a href={source} target="_blank" rel="noreferrer">Originalquelle öffnen <ExternalLink size={14}/></a>:null],
  ['Prüfstand',<>{paper.evidence||'Nicht angegeben'}{evidence&&<a href={evidence} target="_blank" rel="noreferrer">Nachweis öffnen <ExternalLink size={14}/></a>}</>],
  ['Literaturangabe',reference],
  ...(paper.limitations?[['Hinweise zur Einordnung',paper.limitations]]:[]),
 ];
 return <div className="paper-details-table-wrap"><table className="paper-details-table" aria-label="Bibliografische Angaben"><thead><tr><th scope="col">Eigenschaft</th><th scope="col">Angabe</th></tr></thead><tbody>{rows.map(([label,value])=><tr key={label}><th scope="row">{label}</th><td>{value??'Nicht angegeben'}</td></tr>)}</tbody></table></div>;
}
