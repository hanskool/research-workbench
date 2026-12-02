import { test, expect } from '@playwright/test';
import { WORKBENCH_TOOLS } from '../src/appEdition.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const feedbackBuild = process.env.AGENTATION_TEST_MODE === 'feedback';

test('standard build omits the feedback toolbar and its bundle', async ({ page }) => {
  test.skip(feedbackBuild, 'Only applies to the standard build');
  const response = await page.goto('/#design-system');
  expect(await response.text()).not.toContain('agentation-toolbar');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('agentation-toolbar')).toHaveCount(0);
});

test.describe('explicit feedback build', () => {
  test.skip(!feedbackBuild || !WORKBENCH_TOOLS, 'Requires npm run test:feedback');
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('copies element context and restores annotations by hash route', async ({ page }) => {
    const externalRequests = [];
    page.on('request', request => {
      if (/^https?:/.test(request.url()) && !request.url().startsWith('http://127.0.0.1:8736/') && !request.url().startsWith('http://127.0.0.1:4748/')) externalRequests.push(request.url());
    });
    await page.goto('/#design-system');
    await page.locator('[aria-label="Start feedback mode"]').click();
    await page.locator('h1').click();
    await page.getByPlaceholder('What should change?').fill('Überschrift bitte größer machen.');
    await page.locator('[data-annotation-popup]').getByText('Add', { exact: true }).click();
    await page.locator('[aria-label="Copy feedback"]').click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('Research Workbench');
    expect(copied).toContain('#design-system');
    expect(copied).toContain('**Location:**');
    expect(copied).toContain('Überschrift bitte größer machen.');
    await expect(page.locator('[data-annotation-marker]')).toHaveCount(1);
    await page.evaluate(() => { location.hash = 'storybook/buttons'; });
    await expect(page.locator('.ds-story')).toBeVisible();
    await expect(page.locator('[data-annotation-marker]')).toHaveCount(0);
    await page.evaluate(() => { location.hash = 'design-system'; });
    await expect(page.locator('[data-annotation-marker]')).toHaveCount(1);
    expect(externalRequests).toEqual([]);
  });

  test('allows writing and saving feedback inside a modal', async ({ page }) => {
    await page.goto('/#storybook/dialog');
    await page.getByRole('button', { name: 'Paper hinzufügen', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('[data-agentation-portal]')).toHaveCount(1);
    await page.locator('[aria-label="Start feedback mode"]').click();
    await dialog.locator('h2').click();
    await page.getByPlaceholder('What should change?').fill('Mehr Abstand im Dialog.');
    await page.locator('[data-annotation-popup]').getByText('Add', { exact: true }).click();
    await page.locator('[aria-label="Copy feedback"]').click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Mehr Abstand im Dialog.');
    await expect(dialog).toBeVisible();
  });
});

// Exercise the real MCP protocol and browser event stream, with a disposable server.
test('browser comments reach MCP and resolutions return to the browser', async ({ page }) => {
  test.skip(!feedbackBuild || !WORKBENCH_TOOLS, 'Requires the isolated MCP server');
  const client = new Client({ name: 'workbench-feedback-test', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ['node_modules/agentation-mcp/dist/cli.js', 'server', '--mcp-only', '--http-url', 'http://127.0.0.1:4748'],
  });
  const call = async (name, args = {}) => {
    const result = await client.callTool({ name, arguments: args });
    expect(result.isError).not.toBe(true);
    return JSON.parse(result.content[0].text);
  };
  try {
    await client.connect(transport);
    expect((await client.listTools()).tools).toHaveLength(9);
    await page.goto('/?mcp-roundtrip=1#design-system');
    await page.locator('[aria-label="Start feedback mode"]').click();
    await page.locator('h1').click();
    await page.getByPlaceholder('What should change?').fill('MCP integration test: heading spacing.');
    await page.locator('[data-annotation-popup]').getByText('Add', { exact: true }).click();
    let annotation;
    await expect.poll(async () => {
      annotation = (await call('agentation_get_all_pending')).annotations.find(a => a.comment === 'MCP integration test: heading spacing.');
      return Boolean(annotation);
    }).toBe(true);
    expect(annotation.elementPath).toContain('h1');
    await call('agentation_acknowledge', { annotationId: annotation.id });
    await call('agentation_reply', { annotationId: annotation.id, message: 'Automated connection check received.' });
    await call('agentation_resolve', { annotationId: annotation.id, summary: 'Synthetic connection check completed.' });
    await expect(page.locator('[data-annotation-marker]')).toHaveCount(0);
  } finally {
    await client.close();
  }
});
