export const normalizedTitle=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export const normalizedDoi=value=>String(value||'').trim().replace(/^https?:\/\/(?:dx\.)?doi.org\//i,'').replace(/^doi:\s*/i,'').replace(/\/$/,'').toLowerCase();
export function normalizedUrl(value){try{const u=new URL(value);u.hash='';u.hostname=u.hostname.replace(/^www\./,'');return u.href.replace(/\/$/,'')}catch{return ''}}
export function duplicatePaper(papers,input,documents={},sha=''){
 const title=normalizedTitle(input.title),doi=normalizedDoi(input.doi||(/doi\.org\//i.test(input.url||'')?input.url:'')),url=normalizedUrl(input.url);
 return papers.find(p=>(doi&&[p.doi,/doi\.org\//i.test(p.url||'')?p.url:''].some(x=>normalizedDoi(x)===doi))||(title&&normalizedTitle(p.title)===title)||(url&&normalizedUrl(p.url)===url)||(sha&&documents[String(p.id)]?.sha256===sha));
}
