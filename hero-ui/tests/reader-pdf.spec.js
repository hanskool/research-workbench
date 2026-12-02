import {WORKBENCH_TOOLS} from '../src/appEdition.js';
import { test, expect } from '@playwright/test';

import {samplePdf} from './samplePdf.js';

test('PDF scan action and zoom remain usable across reader widths', async ({page}) => {
  await page.route('**/api/ai/status', route => route.fulfill({json:{configured:false}}));
  await page.route('**/api/ai/history/**', route => route.fulfill({json:{turns:[]}}));
  await page.goto('/?pdf-layout-test#literatur');
  await expect(page.locator('.local-banner')).toHaveCount(0);
  await page.locator('.paper-title-link').first().click();
  await page.locator('.reader-header input[type=file]').setInputFiles({name:'synthetic-reader.pdf',mimeType:'application/pdf',buffer:samplePdf()});
  await expect(page.locator('.textLayer')).toContainText('Synthetic reader layout test');
  await expect(page.locator('.reader-message').filter({hasText:'PDF gespeichert'})).toHaveCount(0);
  for(const width of [1440,768,390]) {
    await page.setViewportSize({width,height:900});
    await expect(page.locator('.pdf-floating-tools')).toBeVisible();
    await expect(page.getByRole('button',{name:'Schnell-Scan',exact:true})).toBeVisible();
    await page.getByRole('tab',{name:'Details',exact:true}).click();
    await expect(page.getByRole('tabpanel',{name:'Details',exact:true})).toContainText('synthetic-reader.pdf');
  }
});


test('quick scan is explicit, highlights original text and reuses the saved result', async ({page}) => {
 let scan=null,posts=0;
 await page.route('**/api/ai/scan**', async route=>{
  if(route.request().method()==='POST'){
   posts++;
   const {documentSha}=route.request().postDataJSON();
   scan={documentSha,model:'test-model',summary:'Synthetic contribution.',passages:[{id:'scan-1',page:1,quote:'Synthetic reader layout test',label:'Beitrag'}]};
   return route.fulfill({json:scan});
  }
  return route.fulfill({json:{scan}});
 });
 await page.route('**/api/ai/status',route=>route.fulfill({json:{configured:false}}));
 await page.route('**/api/ai/history/**',route=>route.fulfill({json:{turns:[]}}));
 await page.goto('/?quick-scan-test#literatur');
 await expect(page.locator('.local-banner')).toHaveCount(0);
 await page.locator('.paper-title-link').first().click();
 await page.locator('.reader-header input[type=file]').setInputFiles({name:'synthetic-scan.pdf',mimeType:'application/pdf',buffer:samplePdf()});
 await expect(page.locator('.textLayer')).toContainText('Synthetic reader layout test');
 expect(posts).toBe(0);
 await page.getByRole('button',{name:'Schnell-Scan',exact:true}).click();
 await page.getByRole('button',{name:'Schnell-Scan starten',exact:true}).click();
 await expect(page.locator('.scan-highlight-layer > span')).toHaveCount(1);
 expect(posts).toBe(1);
 const toggle=page.getByRole('switch',{name:'Schnellscan-Markierungen anzeigen'});
 await toggle.click();
 await expect(page.locator('.scan-highlight-layer > span')).toHaveCount(0);
 await toggle.click();
 await expect(page.locator('.scan-highlight-layer > span')).toHaveCount(1);
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'PDF vergrößern',exact:true}).click();
 await expect(page.locator('.scan-highlight-layer > span')).toHaveCount(1);
 await page.getByRole('button',{name:'Zurück zur Bibliothek',exact:true}).click();
 await page.locator('.paper-title-link').first().click();
 await expect(page.locator('.scan-highlight-layer > span')).toHaveCount(1);
 expect(posts).toBe(1);
});

test('switch thumbs stay inside their tracks in both themes and states', async ({page})=>{
 if(WORKBENCH_TOOLS){
 await page.goto('/?switch-geometry#storybook/selection');
 for(const dark of [false,true]) {
  if(dark)await page.getByRole('button',{name:'Dunkle Ansicht',exact:true}).click();
  const switches=page.getByRole('switch');
  for(const control of await switches.all()) {
   for(let state=0;state<2;state++) {
    const track=await control.boundingBox();
    const thumb=await control.locator('[data-slot="switch-thumb"]').boundingBox();
    expect(Math.abs((thumb.y+thumb.height/2)-(track.y+track.height/2)-1)).toBeLessThan(0.6);
    expect(thumb.x).toBeGreaterThanOrEqual(track.x+2);
    expect(thumb.x+thumb.width).toBeLessThanOrEqual(track.x+track.width-2);
    await control.click();
   }
  }
 }
 }
 await page.goto('/?switch-geometry-library#literatur');
 const theme=page.getByRole('switch',{name:'Dunkle Ansicht',exact:true});
 for(const dark of [false,true]) {
  await theme.setChecked(dark);
  const review=page.locator('.paper').first().getByRole('switch');
  for(const control of [theme,review]) {
   const track=await control.boundingBox();
   const thumb=await control.locator('[data-slot="switch-thumb"]').boundingBox();
   expect(Math.abs((thumb.y+thumb.height/2)-(track.y+track.height/2)-1)).toBeLessThan(0.6);
  }
  await review.click();
  const track=await review.boundingBox();
  const thumb=await review.locator('[data-slot="switch-thumb"]').boundingBox();
  expect(Math.abs((thumb.y+thumb.height/2)-(track.y+track.height/2)-1)).toBeLessThan(0.6);
 }
});
