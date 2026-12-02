import {test,expect} from '@playwright/test';
import {samplePdf} from './samplePdf.js';

test('expanded evidence cards save only accepted passages and discard the temporary search',async({page})=>{
 const calls=[];
 await page.route('**/api/ai/**',async route=>{
  const path=new URL(route.request().url()).pathname;calls.push(path);
  if(path.endsWith('/models'))return route.fulfill({json:{models:[{id:'test-model'}]}});
  if(path.endsWith('/ask')){
   const request=route.request().postDataJSON();expect(request.mode).toBe('search');expect(request.ephemeral).toBe(true);
   return route.fulfill({json:{id:'evidence-session',documentSha:request.documentSha,model:'test-model',question:request.question,answer:'',citations:[{index:1,page:1,quote:'Feedback improves control.',comment:'Feedback helps people control the system.',relation:'supports',verified:true},{index:2,page:1,quote:'Some limits remain.',comment:'Some limitations remain despite feedback.',relation:'qualifies',verified:true}]}});
  }
  return route.fulfill({json:{configured:true,model:'test-model'}});
 });
 await page.goto('/?evidence-workspace#literatur');await page.locator('.paper-title-link').first().click();
 const title=await page.locator('.reader-paper-title').innerText();
 await page.locator('.reader-header input[type=file]').setInputFiles({name:'evidence-test.pdf',mimeType:'application/pdf',buffer:samplePdf('Feedback improves control. Some limits remain.')});
 await expect(page.locator('.textLayer')).toContainText('Feedback improves control.');
 const question=page.getByRole('textbox',{name:'Fundstellen suchen'});
 await question.fill('Does feedback improve control?');await question.press('Enter');
 const proposals=page.locator('.paper-ai .evidence-card');await expect(proposals).toHaveCount(2);
 await expect(proposals.first()).toContainText('Stützt die Aussage');
 await expect(proposals.first()).toContainText('Does feedback improve control?');
 await expect(proposals.first().getByRole('textbox',{name:'Inhalt der Textstelle'})).toHaveValue('Feedback helps people control the system.');
 await expect(proposals.locator('blockquote')).toHaveCount(0);
 await expect(proposals.locator('[aria-expanded]')).toHaveCount(0);
 await expect(proposals.first().getByRole('button',{name:'Übernehmen',exact:true})).toBeEnabled();
 await proposals.first().getByRole('button',{name:'Übernehmen',exact:true}).click();
 await expect(proposals.first().getByRole('img',{name:'Übernommen',exact:true})).toBeVisible();
 await proposals.nth(1).getByRole('button',{name:'Verwerfen',exact:true}).click();
 await page.getByRole('button',{name:'Fundstellensuche schließen'}).click();
 await expect(page.getByRole('tabpanel',{name:'Paper',exact:true})).toBeVisible();
 await expect(page.locator('#reader-panel-notes .evidence-card')).toHaveCount(1);
 await expect(question).toHaveValue('');
 await question.fill('Another request');await expect(proposals).toHaveCount(0);
 await page.getByRole('button',{name:'Fundstellensuche schließen'}).click();
 await page.getByRole('button',{name:'Zurück zur Bibliothek',exact:true}).click();await page.reload();
 await page.getByRole('radio',{name:'Bereits bearbeitet oder markiert',exact:true}).click();
 await page.getByRole('button',{name:title,exact:true}).click();
 const saved=page.locator('#reader-panel-notes .evidence-card');await expect(saved).toHaveCount(1);
 await expect(saved).toContainText('Does feedback improve control?');
 await expect(saved.getByRole('textbox')).toHaveValue('Feedback helps people control the system.');
 // Existing evidence remains editable and is saved on the server, not just in React.
 const edited='Edited evidence note persists after reloading the library.';
 const saving=page.waitForResponse(r=>r.url().endsWith('/api/highlight')&&r.request().method()==='POST');
 await saved.getByRole('textbox').fill(edited);await saving;
 await page.reload();await page.getByRole('radio',{name:'Bereits bearbeitet oder markiert',exact:true}).click();await page.getByRole('button',{name:title,exact:true}).click();
 await expect(page.locator('#reader-panel-notes .evidence-card').getByRole('textbox')).toHaveValue(edited);
 expect(calls.some(p=>p.includes('/history/')||p.endsWith('/review'))).toBe(false);
});

test('original abstract collapses and no-evidence or clarification responses remain honest',async({page})=>{
 await page.route('**/api/ai/status',r=>r.fulfill({json:{configured:true,model:'test-model'}}));
 await page.route('**/api/ai/models',r=>r.fulfill({json:{models:[{id:'test-model'}]}}));
 let sha='';
 await page.route('**/api/abstract/**',r=>r.fulfill({json:{documentSha:sha,abstract:'An original abstract sentence about a synthetic experiment. '.repeat(12)}}));
 await page.route('**/api/ai/ask',r=>r.fulfill({json:{id:'empty',documentSha:sha,question:r.request().postDataJSON().question,answer:'Which aspect of control do you mean? No supporting passage was found.',citations:[]}}));
 await page.goto('/?evidence-empty#literatur');await page.locator('.paper-title-link').first().click();
 const upload=page.waitForResponse(r=>r.url().includes('/api/pdf/')&&r.request().method()==='POST');
 await page.locator('.reader-header input[type=file]').setInputFiles({name:'abstract-test.pdf',mimeType:'application/pdf',buffer:samplePdf('A separate abstract test paper')});
 sha=(await(await upload).json()).sha256;
 // A tab reload refetches the original abstract after the PDF is known.
 await page.getByRole('button',{name:'Zurück zur Bibliothek',exact:true}).click();await page.locator('.paper-title-link').first().click();
 const abstract=page.locator('#paper-abstract-text');await expect(abstract).toContainText('An original abstract');
 await page.getByRole('button',{name:'Mehr anzeigen',exact:true}).click();await expect(abstract).not.toHaveClass('is-collapsed');
 await page.getByRole('button',{name:'Weniger',exact:true}).click();await expect(abstract).toHaveClass('is-collapsed');
 await page.getByRole('textbox',{name:'Fundstellen suchen'}).fill('What about control?');await page.getByRole('button',{name:'Nachricht senden',exact:true}).click();
 await expect(page.locator('.paper-ai-answer')).toContainText('Which aspect');
 await expect(page.getByRole('status')).toContainText(['Keine überprüfbare Fundstelle gefunden.']);
 await expect(page.locator('.paper-ai .evidence-card')).toHaveCount(0);
});

test('pending note writes protect closing the page until the server confirms saving',async({page})=>{
 let release,started=false;
 const gate=new Promise(resolve=>{release=resolve});
 await page.route('**/api/annotation',async route=>{started=true;await gate;await route.continue()});
 await page.goto('/?pending-save#literatur');
 await expect(page.locator('.local-banner')).toBeHidden();
 const noteTitle=await page.locator('.paper-title-link').first().innerText();
 const input=page.locator('.paper').first().getByRole('textbox',{name:'Deine offenen Fragen'});
 await input.fill('Synthetic pending-write check');
 await expect.poll(()=>started).toBe(true);
 const protectedPage=()=>page.evaluate(()=>{const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);return event.defaultPrevented});
 expect(await protectedPage()).toBe(true);
 release();
 await expect.poll(protectedPage).toBe(false);
 await page.reload();
 await page.getByRole('radio',{name:'Bereits bearbeitet oder markiert',exact:true}).click();
 await expect(page.locator('.paper').filter({has:page.getByRole('button',{name:noteTitle,exact:true})}).getByRole('textbox',{name:'Deine offenen Fragen'})).toHaveValue('Synthetic pending-write check');
});
