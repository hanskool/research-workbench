import { test, expect } from '@playwright/test';
import { WORKBENCH_TOOLS } from '../src/appEdition.js';

test('edition exposes the intended destinations and preserves the library', async ({page}) => {
  await page.goto('/Literaturdatenbank.html#literatur');
  for (const name of ['Recherche starten', 'Designsystem', 'Komponenten']) {
    const link = page.getByRole('link', {name});
    if (WORKBENCH_TOOLS) await expect(link).toBeVisible();
    else await expect(link).toHaveCount(0);
  }
  await expect(page.getByText('Daten & Verbindungen', {exact:true})).toBeVisible();
  await expect(page.getByRole('switch', {name:'Dunkle Ansicht'})).toBeVisible();
  if (!WORKBENCH_TOOLS) {
    for (const hash of ['start', 'storybook/citation', 'design-system']) {
      await page.goto('/Literaturdatenbank.html#' + hash);
      await expect(page.getByRole('navigation', {name:'Bibliotheksbereiche'})).toBeVisible();
      await expect(page.locator('.paper-title-link').first()).toBeVisible();
    }
  }
});
