// MCP bridge for active Codex chats whose tool list predates registration.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';

const [action = 'pending', id, ...message] = process.argv.slice(2);
const commands = {
  pending: ['agentation_get_all_pending', {}],
  watch: ['agentation_watch_annotations', { timeoutSeconds: 50, batchWindowSeconds: 2 }],
  acknowledge: ['agentation_acknowledge', { annotationId: id }],
  resolve: ['agentation_resolve', { annotationId: id, summary: message.join(' ') }],
  reply: ['agentation_reply', { annotationId: id, message: message.join(' ') }],
};
if (!commands[action] || (['acknowledge', 'resolve', 'reply'].includes(action) && !id)) {
  console.error('Usage: feedback.mjs pending|watch|acknowledge ID|resolve ID SUMMARY|reply ID MESSAGE');
  process.exit(1);
}
const client = new Client({ name: 'research-workbench', version: '1.0.0' });
try {
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL('../node_modules/agentation-mcp/dist/cli.js', import.meta.url)),
      'server', '--mcp-only', '--http-url', 'http://127.0.0.1:4747'],
  }));
  const [name, args] = commands[action];
  const result = await client.callTool({ name, arguments: args });
  for (const item of result.content ?? []) if (item.type === 'text') console.log(item.text);
  if (result.isError) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
