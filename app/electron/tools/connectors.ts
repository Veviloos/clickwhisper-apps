/* Connectors: MCP servers the person adds in Settings → Connectors. Each server tool becomes one tool for the model. */
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { app, ipcMain, shell } from 'electron';
import { decrypt, encrypt, secretsAvailable } from '../secret';
import { auth } from '@modelcontextprotocol/sdk/client/auth.js';
import type { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { argsPreview, checkNew, isAuthError, openClient, resultOf, schemaOf, SIGN_IN, toolName, type ConnectorCfg, type McpTool, type Secrets } from './connectors-lib';
import { authProvider, callbackOf, randomState, type OAuthState } from './oauth-lib';
import { onInit, store } from './setup';
import { fail, type ToolDef } from './types';

type Live = { status: 'connecting' | 'connected' | 'error' | 'off' | 'signin'; error?: string; client?: Client; tools: McpTool[] };
const live = new Map<string, Live>();

const cfgs = (): ConnectorCfg[] => store.readData().connectors ?? [];
/** Told after every change to the connectors, their secrets or their "Always allow" answers: sync sends them to the phone. */
let onChange = () => {};
export const onConnectorsChange = (f: () => void) => { onChange = f; };
const saveCfgs = (c: ConnectorCfg[]) => { store.writeData({ connectors: c }); onChange(); };
/** "Always allow" answers: connector id → tool names. */
const allowed = (): Record<string, string[]> => store.readData().connectorAllowed ?? {};

/* Header and env values: one encrypted JSON map per connector id, like keys.bin in main.ts. */
const secretsFile = () => path.join(store.dataDir, 'connectors.bin');
function readSecrets(): Record<string, Secrets> {
  try {
    if (secretsAvailable() && fs.existsSync(secretsFile())) {
      const { text, legacy } = decrypt(fs.readFileSync(secretsFile()));
      const s = JSON.parse(text);
      if (legacy) writeSecrets(s);
      return s;
    }
  } catch { /* unreadable: connectors run without their secrets */ }
  return {};
}
function writeSecrets(s: Record<string, Secrets>) {
  if (!secretsAvailable()) throw new Error('Secure storage is not available on this Mac.');
  fs.writeFileSync(secretsFile(), encrypt(JSON.stringify(s)), { mode: 0o600 });
  onChange();
}

/* Signing in (OAuth): the browser comes back to this Mac on a fixed local port, which the connector's client was registered with. */
const PORT = 53682;
const redirectFor = (port: number) => `http://127.0.0.1:${port}/callback`;
function saveOAuth(id: string, o: OAuthState) {
  const all = readSecrets();
  all[id] = { ...all[id], oauth: o };
  writeSecrets(all);
}
/** The provider used while connecting: saved tokens only, refreshed when they run out; never opens the browser. */
const quietAuth = (c: ConnectorCfg) => {
  const o = readSecrets()[c.id]?.oauth ?? {};
  return authProvider(o, (s) => saveOAuth(c.id, s), o.client?.redirect_uris?.[0] ?? redirectFor(PORT));
};

// Apps opened from the Finder get a bare PATH (no Homebrew, nvm, uv…), so npx/uvx would not be found.
// Ask the login shell for its PATH once and give it to every local command; we still spawn the command
// directly (not through the shell) so its arguments never need shell quoting.
let loginPath: Promise<string> | undefined;
const shellPath = () => loginPath ??= new Promise((resolve) => {
  const fallback = [process.env.PATH, '/opt/homebrew/bin', '/usr/local/bin'].filter(Boolean).join(':');
  if (process.platform !== 'darwin') return resolve(process.env.PATH ?? fallback);
  execFile(process.env.SHELL || '/bin/zsh', ['-ilc', 'printf "@@%s@@" "$PATH"'], { timeout: 5000 }, (_e, out) => {
    resolve(/@@(.*)@@/.exec(String(out ?? ''))?.[1] || fallback);
  });
});

async function connect(c: ConnectorCfg) {
  await disconnect(c.id);
  if (!c.enabled) return void live.set(c.id, { status: 'off', tools: [] });
  const me: Live = { status: 'connecting', tools: [] };
  live.set(c.id, me);
  try {
    const client = await openClient(c, readSecrets()[c.id] ?? {}, await shellPath(), 20_000, c.url ? quietAuth(c) : undefined);
    const tools: McpTool[] = [];
    let cursor: string | undefined;
    do {
      const page = await client.listTools(cursor ? { cursor } : undefined, { timeout: 20_000 });
      tools.push(...page.tools);
      cursor = page.nextCursor;
    } while (cursor && tools.length < 500);
    if (live.get(c.id) !== me) return void client.close().catch(() => {}); // removed or reconnected meanwhile
    Object.assign(me, { status: 'connected', client, tools });
    client.onclose = () => { if (live.get(c.id) === me) Object.assign(me, { status: 'error', error: 'The connector stopped.', client: undefined, tools: [] }); };
  } catch (e: any) {
    if (live.get(c.id) !== me) return;
    if (e?.message === SIGN_IN || isAuthError(e)) Object.assign(me, { status: 'signin', error: '' });
    else Object.assign(me, { status: 'error', error: String(e?.message ?? e).slice(0, 600) });
  }
}

async function disconnect(id: string) {
  const l = live.get(id);
  live.delete(id);
  if (l?.client) { l.client.onclose = undefined; await l.client.close().catch(() => {}); }
}

onInit(() => {
  if (store.shot) return;
  for (const c of cfgs()) void connect(c);
  app.on('will-quit', () => { for (const id of [...live.keys()]) void disconnect(id); });
});

/* What the Settings tab sees: never the header or env values, only their names. */
ipcMain.handle('connectors:list', () => {
  if (store.shot) return [];
  const sec = readSecrets();
  return cfgs().map((c) => {
    const l = live.get(c.id) ?? { status: c.enabled ? 'connecting' : 'off', tools: [] };
    return {
      id: c.id, name: c.name, plugin: c.plugin ?? '', enabled: c.enabled, url: c.url ?? '', command: c.command ?? '', args: c.args ?? [],
      headerNames: Object.keys(sec[c.id]?.headers ?? {}), envNames: Object.keys(sec[c.id]?.env ?? {}),
      status: l.status, error: l.error ?? '', tools: l.tools.length, signedIn: !!sec[c.id]?.oauth?.tokens,
    };
  });
});

ipcMain.handle('connectors:add', async (_e, input: unknown) => {
  if (store.shot) return;
  const { cfg, secrets } = checkNew(input, cfgs().map((c) => c.name));
  const c: ConnectorCfg = { id: crypto.randomUUID(), ...cfg };
  if (Object.keys(secrets.headers ?? secrets.env ?? {}).length || secrets.oauth) writeSecrets({ ...readSecrets(), [c.id]: secrets });
  saveCfgs([...cfgs(), c]);
  await connect(c);
  return c.id;
});

/** One sign-in at a time: a second press of "Sign in" ends the first. */
let signing: AbortController | null = null;
const page = (title: string, text: string) => `<!doctype html><meta charset="utf-8"><title>${title}</title>`
  + `<body style="font:16px -apple-system,sans-serif;background:#111214;color:#EDEAE3;display:grid;place-items:center;height:90vh;text-align:center">`
  + `<div><h2 style="color:#FF5A1F">${title}</h2><p>${text}</p></div>`;

/** Opens the connector's sign-in page in the browser and waits (up to 5 minutes) for it to come back with a code. */
ipcMain.handle('connectors:signin', async (_e, id: unknown) => {
  const c = cfgs().find((x) => x.id === id && x.url);
  if (!c || store.shot) return;
  signing?.abort();
  const ac = new AbortController();
  signing = ac;
  const server = http.createServer();
  const port = await new Promise<number>((resolve, reject) => {
    server.once('error', () => server.listen(0, '127.0.0.1', () => resolve((server.address() as any).port))); // the usual port is taken
    server.listen(PORT, '127.0.0.1', () => resolve(PORT));
    ac.signal.addEventListener('abort', () => reject(new Error('Stopped.')));
  });
  const greek = store.readData().settings?.language === 'el';
  const st = randomState();
  // A fresh start: the person pressed "Sign in" because the old sign-in no longer works (or to switch account), and the
  // server may have forgotten the client too. A client ID they brought themselves stays.
  const o: OAuthState = { ...(readSecrets()[c.id]?.oauth ?? {}), tokens: undefined, client: undefined };
  const code = new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The sign-in took too long. Try again.')), 300_000);
    ac.signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('Stopped.')); });
    server.on('request', (q, res) => {
      if (!q.url?.startsWith('/callback')) { res.writeHead(404); return res.end(); }
      const r = callbackOf('http://127.0.0.1' + q.url);
      const ok = !('error' in r) && r.state === st;
      res.writeHead(ok ? 200 : 400, { 'content-type': 'text/html; charset=utf-8' });
      res.end(ok ? page(greek ? 'Συνδέθηκες' : 'Signed in', greek ? 'Μπορείς να κλείσεις αυτή την καρτέλα και να γυρίσεις στο Clickwhisper.' : 'You can close this tab and go back to Clickwhisper.')
        : page(greek ? 'Η σύνδεση δεν έγινε' : 'Not signed in', greek ? 'Γύρνα στο Clickwhisper και δοκίμασε ξανά.' : 'Go back to Clickwhisper and try again.'));
      clearTimeout(timer);
      if ('error' in r) reject(new Error(r.error));
      else if (r.state !== st) reject(new Error('The sign-in answer did not match this sign-in. Try again.'));
      else resolve(r.code);
    });
  });
  code.catch(() => {}); // read below; this only keeps an early failure from being unhandled
  try {
    const provider = authProvider(o, (s) => saveOAuth(c.id, s), redirectFor(port), {
      open: (u) => { if (u.protocol === 'https:' || u.protocol === 'http:') void shell.openExternal(u.href); }, state: st,
    });
    if (await auth(provider, { serverUrl: c.url! }) === 'REDIRECT') await auth(provider, { serverUrl: c.url!, authorizationCode: await code });
  } finally {
    server.close();
    if (signing === ac) signing = null;
  }
  await connect(c);
});

/** Forgets the sign-in (the tokens; the registered client stays for the next sign-in). */
ipcMain.handle('connectors:signout', async (_e, id: unknown) => {
  const c = cfgs().find((x) => x.id === id);
  const o = c && readSecrets()[c.id]?.oauth;
  if (!c || !o || store.shot) return;
  saveOAuth(c.id, { ...o, tokens: undefined });
  await connect(c);
});

ipcMain.handle('connectors:toggle', async (_e, id: unknown, enabled: unknown) => {
  const list = cfgs().map((c) => (c.id === id ? { ...c, enabled: !!enabled } : c));
  const c = list.find((x) => x.id === id);
  if (!c || store.shot) return;
  saveCfgs(list);
  await connect(c);
});

ipcMain.handle('connectors:reconnect', async (_e, id: unknown) => {
  const c = cfgs().find((x) => x.id === id);
  if (c && !store.shot) await connect(c);
});

ipcMain.handle('connectors:remove', async (_e, id: unknown) => {
  if (typeof id !== 'string' || store.shot) return;
  await disconnect(id);
  saveCfgs(cfgs().filter((c) => c.id !== id));
  const { [id]: _a, ...rest } = allowed();
  store.writeData({ connectorAllowed: rest });
  const sec = readSecrets();
  if (sec[id]) { delete sec[id]; writeSecrets(sec); }
});

/* Sync: the connectors, their secrets (sign-ins too) and "Always allow" answers go to the phone as one record, end-to-end encrypted. */
export type ConnectorsRec = { list: ConnectorCfg[]; secrets: Record<string, Secrets>; allowed: Record<string, string[]> };
export const connectorsRecord = (): ConnectorsRec => ({ list: cfgs(), secrets: secretsAvailable() ? readSecrets() : {}, allowed: allowed() });
/** The phone's newer record: saved here, and each connector that changed connects again. */
export async function applyConnectors(v: ConnectorsRec) {
  if (store.shot || !v || !Array.isArray(v.list)) return;
  const before = cfgs(), sec = readSecrets();
  const same = (c: ConnectorCfg) => {
    const b = before.find((x) => x.id === c.id);
    return !!b && JSON.stringify(b) === JSON.stringify(c) && JSON.stringify(sec[c.id] ?? {}) === JSON.stringify(v.secrets?.[c.id] ?? {});
  };
  // A local command runs programs on this Mac, so sync can never start one: a command that is new here, or whose
  // command, arguments or environment changed, arrives switched off, and only someone at this Mac turns it on
  // (Plugins → Connectors shows the command). The phone can turn one off, not on.
  let held = false;
  const list = v.list.map((c) => {
    if (c.url || !c.enabled) return c;
    const b = before.find((x) => x.id === c.id);
    const same = !!b && !b.url && b.command === c.command && JSON.stringify(b.args ?? []) === JSON.stringify(c.args ?? [])
      && JSON.stringify(sec[c.id]?.env ?? {}) === JSON.stringify(v.secrets?.[c.id]?.env ?? {});
    if (same && b!.enabled) return c;
    held = true;
    return { ...c, enabled: false };
  });
  const quiet = onChange;
  onChange = () => {}; // what came from the phone is not sent back to it
  try {
    store.writeData({ connectors: list, connectorAllowed: v.allowed ?? {} });
    if (secretsAvailable() && v.secrets) writeSecrets(v.secrets);
  } finally { onChange = quiet; }
  if (held) onChange(); // the phone sees them off
  for (const c of before) if (!list.some((x) => x.id === c.id)) await disconnect(c.id);
  for (const c of list) if (!same(c)) await connect(c);
}

/**
 * A plugin's connectors join the list switched off: a plugin's local command runs code from the download,
 * so the person turns each one on in Settings, where its command is shown.
 */
export async function addPluginServers(plugin: string, servers: Record<string, { command?: string; args?: string[]; env?: Record<string, string>; url?: string }>) {
  await removePluginServers(plugin);
  const list = cfgs();
  const sec = readSecrets();
  let wroteSecrets = false;
  for (const [server, s] of Object.entries(servers)) {
    let name = `${plugin}-${server}`.slice(0, 40);
    for (let i = 2; list.some((c) => c.name.toLowerCase() === name.toLowerCase()); i++) name = `${plugin}-${server}`.slice(0, 37) + '-' + i;
    const c: ConnectorCfg = { id: crypto.randomUUID(), name, enabled: false, plugin, ...(s.url ? { url: s.url } : { command: s.command, args: s.args ?? [] }) };
    if (s.env && Object.keys(s.env).length) { sec[c.id] = { env: s.env }; wroteSecrets = true; }
    list.push(c);
    live.set(c.id, { status: 'off', tools: [] });
  }
  if (wroteSecrets) writeSecrets(sec);
  saveCfgs(list);
}

export async function removePluginServers(plugin: string) {
  const gone = cfgs().filter((c) => c.plugin === plugin);
  if (!gone.length) return;
  for (const c of gone) await disconnect(c.id);
  saveCfgs(cfgs().filter((c) => c.plugin !== plugin));
  const sec = readSecrets();
  if (gone.some((c) => sec[c.id])) { for (const c of gone) delete sec[c.id]; writeSecrets(sec); }
}

/** One tool per server tool of every connected connector (only the local commands with `localOnly`: the phone runs the remote ones itself). */
export const connectorTools = (localOnly = false): ToolDef[] => {
  const taken = new Set<string>();
  const out: ToolDef[] = [];
  for (const c of cfgs()) {
    if (localOnly && c.url) continue;
    const l = live.get(c.id);
    if (l?.status !== 'connected') continue;
    for (const tool of l.tools) out.push({
      name: toolName(c.name, tool.name, taken),
      description: `[${c.name}] ${tool.description ?? tool.name}`.slice(0, 1024),
      schema: schemaOf(tool.inputSchema),
      title: () => ({ t: 'Use {name}', name: c.name }),
      detail: () => tool.name,
      run: async (args, ctx) => {
        const client = live.get(c.id)?.client;
        if (!client) return fail(`The ${c.name} connector is not connected.`);
        // ask before the first use; read-only hints are not trusted.
        if (!allowed()[c.id]?.includes(tool.name)) {
          const a = await ctx.ask({ title: { t: 'Allow {name} to run?', name: `${c.name}: ${tool.name}` }, text: argsPreview(args), always: { t: 'Always allow' } });
          if (a === 'deny') return fail('The person did not allow this tool.');
          if (a === 'always') {
            const all = allowed();
            store.writeData({ connectorAllowed: { ...all, [c.id]: [...new Set([...(all[c.id] ?? []), tool.name])] } });
            onChange();
          }
        }
        const r = await client.callTool({ name: tool.name, arguments: args ?? {} }, undefined, { signal: ctx.signal, timeout: 300_000 });
        return resultOf(r);
      },
    });
  }
  return out;
};
