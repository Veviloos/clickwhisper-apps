// Self-check for connectors-lib.ts: node --no-warnings electron/tools/connectors-lib.test.mts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { argsPreview, checkNew, SIGN_IN, openClient, parsePairs, resultOf, schemaOf, splitArgs, toolName } from './connectors-lib.ts';

// Names: safe, ≤64, unique.
const taken = new Set<string>();
assert.equal(toolName('My Files', 'read.file', taken), 'My_Files__read_file');
assert.equal(toolName('My Files', 'read file', taken), 'My_Files__read_file_2');
const long = toolName('x'.repeat(50), 'y'.repeat(80), taken);
assert.match(long, /^[a-zA-Z0-9_-]{1,64}$/);
assert.equal(toolName('Ελληνικά', 'δ', taken), 'x__x');

assert.deepEqual(parsePairs('Authorization: Bearer a:b\n\n X-Y : 1 ', ':'), { Authorization: 'Bearer a:b', 'X-Y': '1' });
assert.deepEqual(parsePairs('A=1=2', '='), { A: '1=2' });
assert.throws(() => parsePairs('no separator', ':'));
assert.deepEqual(splitArgs('-y @scope/pkg "/a b/c" \'d e\''), ['-y', '@scope/pkg', '/a b/c', 'd e']);

assert.throws(() => checkNew({ name: 'A', url: 'ftp://x' }, []));
assert.throws(() => checkNew({ name: 'a', command: 'x' }, ['A']), /already/);
assert.throws(() => checkNew({ name: 'A' }, []));
assert.deepEqual(checkNew({ name: ' A ', url: 'https://x.dev/mcp', headers: 'K: v' }, []),
  { cfg: { name: 'A', enabled: true, url: 'https://x.dev/mcp' }, secrets: { headers: { K: 'v' } } });

assert.deepEqual(schemaOf(undefined), { type: 'object', properties: {} });
assert.deepEqual(schemaOf({ type: 'object', properties: { a: {} }, required: ['a'] }).required, ['a']);
assert.ok(argsPreview({ s: 'x'.repeat(1000) }).length <= 601);

const r = resultOf({ content: [{ type: 'text', text: 'a' }, { type: 'image', mimeType: 'image/png', data: 'AA' }, { type: 'image', mimeType: 'image/png', data: 'BB' }, { type: 'text', text: 'b' }] });
assert.deepEqual(r, { ok: true, text: 'a\nb', image: { mime: 'image/png', data: 'AA' } });
assert.equal(resultOf({ content: [{ type: 'text', text: 'bad' }], isError: true }).ok, false);
assert.ok(resultOf({ content: [{ type: 'text', text: 'x'.repeat(40000) }] }).text.length < 30100);
assert.equal(resultOf({ content: [{ type: 'image', mimeType: 'image/gif', data: 'A' }] }).image, undefined);

// A real MCP server over stdio, built with the SDK's server classes.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cw-mcp-'));
const sdk = (p: string) => JSON.stringify(path.resolve('node_modules/@modelcontextprotocol/sdk/dist/cjs', p));
fs.writeFileSync(path.join(dir, 'server.cjs'), `
const { Server } = require(${sdk('server/index.js')});
const { StdioServerTransport } = require(${sdk('server/stdio.js')});
const { ListToolsRequestSchema, CallToolRequestSchema } = require(${sdk('types.js')});
const s = new Server({ name: 't', version: '1' }, { capabilities: { tools: {} } });
s.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: [{ name: 'echo', description: 'Echo', inputSchema: { type: 'object', properties: { text: { type: 'string' } } } }] }));
s.setRequestHandler(CallToolRequestSchema, async (q) => ({ content: [{ type: 'text', text: q.params.arguments.text + ' ' + process.env.SECRET }] }));
s.connect(new StdioServerTransport());
`);
// PATH holds only node's folder: the command is found through the PATH we pass, as on a Mac with the login PATH.
const client = await openClient({ id: '1', name: 'T', enabled: true, command: 'node', args: [path.join(dir, 'server.cjs')] },
  { env: { SECRET: 's3' } }, path.dirname(process.execPath));
const { tools } = await client.listTools();
assert.deepEqual(tools.map((t) => t.name), ['echo']);
assert.deepEqual(resultOf(await client.callTool({ name: 'echo', arguments: { text: 'hi' } })), { ok: true, text: 'hi s3' });
// An aborted call rejects.
const ac = new AbortController(); ac.abort();
await assert.rejects(client.callTool({ name: 'echo', arguments: { text: 'x' } }, undefined, { signal: ac.signal }));
await client.close();

// A missing command fails with an error, not a hang.
await assert.rejects(openClient({ id: '2', name: 'B', enabled: true, command: 'no-such-cmd-xyz' }, {}, '/nonexistent', 5000));

// A remote server answering 401 → "sign in".
const http = await import('node:http');
const srv = http.createServer((_q, res) => { res.writeHead(401, { 'www-authenticate': 'Bearer' }); res.end('{}'); }).listen(0);
const port = (srv.address() as any).port;
await assert.rejects(openClient({ id: '3', name: 'C', enabled: true, url: `http://127.0.0.1:${port}/mcp` }, { headers: { Authorization: 'Bearer x' } }, '', 5000),
  (e: Error) => e.message === SIGN_IN);
srv.close();

// A remote Streamable HTTP server gets the saved headers.
const { McpServer } = await import('@modelcontextprotocol/sdk/server/mcp.js');
const { StreamableHTTPServerTransport } = await import('@modelcontextprotocol/sdk/server/streamableHttp.js');
let auth = '';
const web = http.createServer(async (q, res) => {
  auth = String(q.headers.authorization ?? '');
  const m = new McpServer({ name: 'w', version: '1' });
  m.registerTool('ping', { description: 'Ping' }, async () => ({ content: [{ type: 'text', text: 'pong' }] }));
  const t = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await m.connect(t);
  await t.handleRequest(q, res);
}).listen(0);
const wc = await openClient({ id: '4', name: 'W', enabled: true, url: `http://127.0.0.1:${(web.address() as any).port}/mcp` }, { headers: { Authorization: 'Bearer t0k' } }, '', 5000);
assert.equal(resultOf(await wc.callTool({ name: 'ping', arguments: {} })).text, 'pong');
assert.equal(auth, 'Bearer t0k');
await wc.close();
web.close();

// Signing in (OAuth with dynamic registration and PKCE), using the saved tokens, refreshing them, and asking again when that fails.
{
  const { auth: sdkAuth } = await import('@modelcontextprotocol/sdk/client/auth.js');
  const { authProvider, callbackOf } = await import('./oauth-lib.ts');
  const crypto = await import('node:crypto');
  let valid = 'A1', challenge = '', refresh = 'R1', registered = 0;
  const host = () => `http://127.0.0.1:${(as.address() as any).port}`;
  const json = (res: any, v: unknown, code = 200) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(v)); };
  const body = (q: any) => new Promise<string>((r) => { let b = ''; q.on('data', (d: any) => { b += d; }); q.on('end', () => r(b)); });
  const as = http.createServer(async (q, res) => {
    const u = new URL(q.url!, host());
    if (u.pathname === '/mcp') {
      if (q.headers.authorization !== `Bearer ${valid}`) { res.writeHead(401, { 'www-authenticate': `Bearer resource_metadata="${host()}/.well-known/oauth-protected-resource/mcp"` }); return res.end(); }
      const m = new McpServer({ name: 'o', version: '1' });
      m.registerTool('ping', { description: 'Ping' }, async () => ({ content: [{ type: 'text', text: 'pong' }] }));
      const t = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      await m.connect(t);
      return t.handleRequest(q, res);
    }
    if (u.pathname === '/.well-known/oauth-protected-resource/mcp') return json(res, { resource: `${host()}/mcp`, authorization_servers: [host()] });
    if (u.pathname === '/.well-known/oauth-authorization-server') return json(res, {
      issuer: host(), authorization_endpoint: `${host()}/authorize`, token_endpoint: `${host()}/token`, registration_endpoint: `${host()}/register`,
      response_types_supported: ['code'], code_challenge_methods_supported: ['S256'], grant_types_supported: ['authorization_code', 'refresh_token'], token_endpoint_auth_methods_supported: ['none'],
    });
    if (u.pathname === '/register') { registered++; return json(res, { ...JSON.parse(await body(q)), client_id: 'c' + registered }, 201); }
    if (u.pathname === '/authorize') {
      challenge = u.searchParams.get('code_challenge') ?? '';
      res.writeHead(302, { location: `${u.searchParams.get('redirect_uri')}?code=abc&state=${u.searchParams.get('state')}` });
      return res.end();
    }
    if (u.pathname === '/token') {
      const f = new URLSearchParams(await body(q));
      if (f.get('grant_type') === 'authorization_code' && f.get('code') === 'abc'
        && crypto.createHash('sha256').update(f.get('code_verifier') ?? '').digest('base64url') === challenge) return json(res, { access_token: 'A1', refresh_token: 'R1', token_type: 'Bearer', expires_in: 3600 });
      if (f.get('grant_type') === 'refresh_token' && f.get('refresh_token') === refresh) { refresh = 'R2'; return json(res, { access_token: 'A2', refresh_token: 'R2', token_type: 'Bearer', expires_in: 3600 }); }
      return json(res, { error: 'invalid_grant' }, 400);
    }
    res.writeHead(404); res.end();
  }).listen(0);
  await new Promise((r) => as.once('listening', r));
  const cfg = { id: '5', name: 'O', enabled: true, url: `${host()}/mcp` };
  const o: any = {};
  let saves = 0, opened: URL | undefined;
  const redirect = 'http://127.0.0.1:53682/callback';
  const signIn = authProvider(o, () => { saves++; }, redirect, { open: (u) => { opened = u; }, state: 'st1' });
  assert.equal(await sdkAuth(signIn, { serverUrl: cfg.url }), 'REDIRECT');
  assert.equal(o.client.client_id, 'c1');
  assert.deepEqual(o.client.redirect_uris, [redirect]);
  // The browser: the sign-in page sends it back with a code.
  const back = (await fetch(opened!, { redirect: 'manual' })).headers.get('location')!;
  const cb = callbackOf(back);
  assert.ok(!('error' in cb) && cb.state === 'st1');
  assert.equal(await sdkAuth(signIn, { serverUrl: cfg.url, authorizationCode: (cb as any).code }), 'AUTHORIZED');
  assert.equal(o.tokens.access_token, 'A1');
  assert.ok(saves >= 2);
  // Connecting with the saved tokens (no browser).
  const quiet = () => authProvider(o, () => { saves++; }, o.client.redirect_uris[0]);
  const c1 = await openClient(cfg, { oauth: o }, '', 5000, quiet());
  assert.equal(resultOf(await c1.callTool({ name: 'ping', arguments: {} })).text, 'pong');
  await c1.close();
  // The access token runs out: refreshed on its own, the same client reused.
  valid = 'A2';
  const c2 = await openClient(cfg, { oauth: o }, '', 5000, quiet());
  assert.equal(o.tokens.access_token, 'A2');
  assert.equal(registered, 1);
  await c2.close();
  // Refresh no longer accepted → "sign in" (and nothing is wiped, so the other device keeps its own).
  valid = 'gone'; refresh = 'nope';
  await assert.rejects(openClient(cfg, { oauth: o }, '', 5000, quiet()), (e: Error) => e.message === SIGN_IN);
  assert.equal(o.tokens.access_token, 'A2');
  // The answer from the sign-in page: an error comes through as text.
  assert.deepEqual(callbackOf('http://127.0.0.1/callback?error=access_denied&error_description=No'), { error: 'No' });
  as.close();
}
// A client ID from the form is kept with the connector; a secret without an ID is refused.
assert.deepEqual(checkNew({ name: 'G', url: 'https://gmailmcp.googleapis.com/mcp/v1', clientId: ' id1 ', clientSecret: 's' }, []).secrets.oauth, { clientId: 'id1', clientSecret: 's' });
assert.throws(() => checkNew({ name: 'G', url: 'https://x.example/mcp', clientSecret: 's' }, []));
fs.rmSync(dir, { recursive: true });
console.log('connectors-lib: ok');
