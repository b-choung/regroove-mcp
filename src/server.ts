import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';

// stdout은 JSON-RPC 전용이다. 로그는 console.error로만 남긴다.
function createServer() {
  return new McpServer({ name: 'regroove', version: '0.1.0' });
}

void serveStdio(createServer);
