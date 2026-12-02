import {test,expect} from '@playwright/test';
import {samplePdf} from './samplePdf.js';
const pdf=samplePdf('Synthetic import test');
async function openForm(page){if(await page.getByRole('button',{name:'Zurück zur Bibliothek',exact:true}).isVisible())await page.getByRole('button',{name:'Zurück zur Bibliothek',exact:true}).click();await page.goto('/?import-tests#literatur');await expect(page.locator('.local-banner')).toHaveCount(0);await page.getByRole('button',{name:'Paper hinzufügen',exact:true}).click();}
test('duplicates by title, DOI and original URL open the existing reader without writes',async({page})=>{
 await page.goto('/#literatur');await expect(page.locator('.local-banner')).toHaveCount(0);
 const row=page.locator('.paper').first(),title=await row.locator('.paper-title-link').innerText(),url=await row.getByRole('link',{name:'Originalquelle ↗',exact:true}).getAttribute('href');
 let writes=0;page.on('request',r=>{if(r.method()==='POST'&&/\/api\/(paper$|pdf\/|ai\/overview)/.test(r.url()))writes++});
 for(const values of [{title:title.toUpperCase().replace(/[:—-]/g,' ')},{title:'Same DOI under a different title',doi:url},{title:'Same original link',url}]){
  await openForm(page);const dialog=page.getByRole('dialog');
  await dialog.getByRole('textbox',{name:'Titel'}).fill(values.title);
  if(values.doi)await dialog.getByRole('textbox',{name:'DOI',exact:true}).fill(values.doi);
  if(values.url)await dialog.getByRole('textbox',{name:'Link',exact:true}).fill(values.url);
  await dialog.getByRole('button',{name:'Paper speichern',exact:true}).click();
  await expect(page.locator('.reader-paper-title')).toHaveText(title);
 }
 expect(writes).toBe(0);
});
test('PDF import generates an overview once and detects the same file under another name',async({page})=>{
 let calls=0;
 await page.route('**/api/ai/overview',async route=>{calls++;const r=await page.request.get('/api/state'),state=await r.json();const p=state.papers.find(x=>x.title==='Synthetic AI import');await route.fulfill({json:{paper:{...p,summary:'Generated synthetic overview.',relevance:'Synthetic relevance.',insights:['Synthetic finding.'],overviewStatus:'ready'}}});});
 await openForm(page);let dialog=page.getByRole('dialog');
 await dialog.getByRole('textbox',{name:'Titel'}).fill('Synthetic AI import');
 await dialog.locator('input[type=file]').setInputFiles({name:'synthetic-import.pdf',mimeType:'application/pdf',buffer:pdf});
 await expect(dialog.locator('.paper-entry-upload')).toContainText('synthetic-import.pdf');
 await dialog.getByRole('button',{name:'Paper speichern',exact:true}).click();
 await expect(page.locator('.paper').first()).toContainText('Generated synthetic overview.');
 await openForm(page);dialog=page.getByRole('dialog');await dialog.getByRole('textbox',{name:'Titel'}).fill('Another filename and title');
 await dialog.locator('input[type=file]').setInputFiles({name:'renamed.pdf',mimeType:'application/pdf',buffer:pdf});
 await dialog.getByRole('button',{name:'Paper speichern',exact:true}).click();
 await expect(page.locator('.reader-paper-title')).toHaveText('Synthetic AI import');expect(calls).toBe(1);
});
test('failed AI enrichment keeps the paper and can be retried from details',async({page})=>{
 await page.route('**/api/ai/overview',route=>route.fulfill({status:400,json:{error:'Synthetic provider unavailable'}}));
 await openForm(page);const dialog=page.getByRole('dialog');await dialog.getByRole('textbox',{name:'Titel'}).fill('Synthetic retry import');
 await dialog.locator('input[type=file]').setInputFiles({name:'retry.pdf',mimeType:'application/pdf',buffer:samplePdf('Synthetic retry import')});
 await dialog.getByRole('button',{name:'Paper speichern',exact:true}).click();
 await expect(page.locator('.notice')).toContainText('Synthetic provider unavailable');
 await page.locator('.paper-title-link').first().click();await page.getByRole('tab',{name:'Details',exact:true}).click();await expect(page.getByRole('button',{name:'KI-Einordnung starten'})).toBeEnabled();
 await page.getByRole('button',{name:'KI-Einordnung starten'}).click();await expect(page.locator('.reader-message')).toContainText('Synthetic provider unavailable');
});
test('server rejects duplicate inserts atomically and dark row actions use neutral resting surfaces',async({page})=>{
 await page.goto('/#literatur');await expect(page.locator('.local-banner')).toHaveCount(0);
 const state=await(await page.request.get('/api/state')).json(),headers={'X-Library-Token':state.token};
 const paper={id:'synthetic-server-dedupe',title:'Synthetic server identity',doi:'10.1234/duplicate-test',insights:[],authors:'Test',topics:[]};
 const responses=await Promise.all([page.request.post('/api/paper',{headers,data:{paper}}),page.request.post('/api/paper',{headers,data:{paper:{...paper,id:'synthetic-server-dedupe-two'}}})]);
 expect((await Promise.all(responses.map(r=>r.json()))).filter(x=>x.existing)).toHaveLength(1);
 await page.getByRole('switch',{name:'Dunkle Ansicht',exact:true}).check();
 const archive=page.locator('.paper-row-actions .archive-action').first(),open=page.locator('.paper-row-actions .open-paper-action').first();
 await expect(archive).toHaveCSS('background-color','rgba(0, 0, 0, 0)');await expect(open).toHaveCSS('background-color','rgb(211, 213, 216)');await expect(open).toHaveCSS('border-top-width','0px');
 await archive.hover();await expect(archive).not.toHaveCSS('background-color','rgba(0, 0, 0, 0)');
});
