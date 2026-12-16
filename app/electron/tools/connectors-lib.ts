/* Connectors (MCP servers): the parts that need no Electron, so connectors-lib.test.mts can run them. */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import type { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { getDefaultEnvironment, StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { isAuthError, SIGN_IN, type ConnectorCfg, type Secrets } from './mcp-lib.ts';

export * from './mcp-lib.ts';

/**
 * Connects to one server, giving up after `ms`. Remote: Streamable HTTP, then SSE, signing in with `auth` when the server
 * asks (a 401 without saved tokens throws SIGN_IN). Local: the command with `path` as PATH.
 */
export async function openClient(cfg: ConnectorCfg, secrets: Secrets, path: string, ms = 20_000, auth?: OAuthClientProvider): Promise<Client> {
  const attempt = async (make: () => any, errTail = () => '') => {
    const client = new Client({ name: 'Clickwhisper', version: '1' });
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        client.connect(make(), { timeout: ms }),
        new Promise((_, no) => { timer = setTimeout(() => no(new Error('The connector did not answer in time.')), ms); }),
      ]);
      return client;
    } catch (e: any) {
      client.close().catch(() => {});
      const tail = errTail();
      throw tail ? new Error(`${e?.message ?? e}\n${tail}`, { cause: e }) : e;
    } finally { clearTimeout(timer); }
  };
  if (cfg.url) {
    const init = { requestInit: { headers: secrets.headers ?? {} }, ...(auth ? { authProvider: auth } : {}) };
    try {
      return await attempt(() => new StreamableHTTPClientTransport(new URL(cfg.url!), init));
    } catch (e) {
      if (isAuthError(e)) throw new Error(SIGN_IN);
      try { return await attempt(() => new SSEClientTransport(new URL(cfg.url!), init)); } catch (e2) {
        throw isAuthError(e2) ? new Error(SIGN_IN) : e;
      }
    }
  }
  let stderr = '';
  return attempt(() => {
    const t = new StdioClientTransport({
      command: cfg.command!, args: cfg.args ?? [], stderr: 'pipe',
      env: { ...getDefaultEnvironment(), PATH: path, ...(secrets.env ?? {}) },
    });
    t.stderr?.on('data', (d) => { stderr = (stderr + d).slice(-500); });
    return t;
  }, () => stderr.trim());
}
