import { useEffect, useState } from 'react';
import { cleanError, confirmIt } from './ui';
import { count, t } from './i18n';
import { CATALOG, CATEGORIES, type CatalogEntry, type Category } from './connector-catalog';

type Row = {
  id: string; name: string; plugin: string; enabled: boolean; url: string; command: string; args: string[];
  headerNames: string[]; envNames: string[]; status: 'connecting' | 'connected' | 'error' | 'off' | 'signin'; error: string; tools: number; signedIn: boolean;
};
const call = (ch: string, ...a: unknown[]) => window.api.invoke('connectors:' + ch, ...a);
const phone = () => window.api.platform === 'android';
const CAT_LABEL: Record<Category, string> = { work: 'Work', design: 'Design', dev: 'Developer', money: 'Payments' };

/** The brand's logo (Simple Icons) on its colour, or its first letter. */
export function ConnectorLogo({ e, size = 36 }: { e: Pick<CatalogEntry, 'name' | 'color' | 'path'>; size?: number }) {
  return (
    <span className="cn-logo" style={{ width: size, height: size, background: e.color }} aria-hidden>
      {e.path ? <svg viewBox="0 0 24 24" width={size * 0.56} height={size * 0.56} fill="#fff"><path d={e.path} /></svg> : <b>{e.name[0].toUpperCase()}</b>}
    </span>
  );
}

const statusText = (c: Row) => c.status === 'off' ? t('Off') : c.status === 'connecting' ? t('Connecting…') : c.status === 'signin' ? t('Needs sign-in')
  : c.status === 'error' ? t('Can’t connect') : count(c.tools, 'Connected · 1 tool', 'Connected · {n} tools');

function ConnectorRow({ c, run, waiting }: { c: Row; run(ch: string, ...a: unknown[]): Promise<void>; waiting: boolean }) {
  const saved = [...c.headerNames, ...c.envNames];
  const local = !c.url;
  return (
    <div className={'provider' + (c.status === 'connected' ? ' on' : '')}>
      <div className="provider-head">
        <b>{c.name}</b>
        <span className={'status' + (c.status === 'signin' ? ' need' : '')}>{waiting ? t('Waiting for the sign-in…') : statusText(c)}</span>
      </div>
      <p className="muted">
        {c.plugin ? t('from plugin {name}', { name: c.plugin }) + ' · ' : ''}{c.url || [c.command, ...c.args].join(' ')}
        {saved.length ? ' · ' + t('{name} saved', { name: saved.join(', ') }) : ''}
        {local && phone() ? ' · ' + t('Runs on your Mac while it is connected') : ''}
      </p>
      {c.status === 'error' && <p className="problem">{c.error}</p>}
      <div className="key-row">
        {c.status === 'signin' && c.enabled && <button className="btn primary" disabled={waiting} onClick={() => run('signin', c.id)}>{t('Sign in')}</button>}
        <button className="btn" onClick={() => run('toggle', c.id, !c.enabled)}>{t(c.enabled ? 'Turn off' : 'Turn on')}</button>
        {c.enabled && c.status !== 'signin' && <button className="btn" onClick={() => run('reconnect', c.id)}>{t('Reconnect')}</button>}
        {c.signedIn && <button className="btn" onClick={() => run('signout', c.id)}>{t('Sign out')}</button>}
        <button className="btn" onClick={() => confirmIt(t('Remove the connector “{name}”?', { name: c.name }), t('Remove')) && run('remove', c.id)}>{t('Remove')}</button>
      </div>
    </div>
  );
}

/** One catalog card: "Sign in" adds the connector and opens its sign-in page. */
function CatalogCard({ e, row, waiting, connect }: { e: CatalogEntry; row?: Row; waiting: boolean; connect(): void }) {
  const right = waiting ? <span className="muted small">{t('Waiting for the sign-in…')}</span>
    : row?.status === 'connected' ? <span className="ok small">● {t('Connected')}</span>
    : row?.status === 'connecting' ? <span className="muted small">{t('Connecting…')}</span>
    : row && !row.enabled ? <span className="muted small">{t('Off')}</span>
    : row?.status === 'error' ? <button className="btn small" onClick={connect}>{t('Try again')}</button>
    : <button className="btn primary small" onClick={connect}>{t('Sign in')}</button>;
  return (
    <div className="cn-card">
      <ConnectorLogo e={e} />
      <div className="cn-main"><b>{e.name}</b><span className="muted">{t(e.desc)}</span></div>
      <div className="cn-right">{right}</div>
    </div>
  );
}

export function ConnectorsTab() {
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState<string | null>(null); // a connector id, or a catalog id while it is being added
  const [kind, setKind] = useState<'url' | 'command'>('url');
  const [adding, setAdding] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<'all' | 'connected' | Category>('all');
  const empty = { name: '', url: '', headers: '', command: '', args: '', env: '', clientId: '', clientSecret: '' };
  const [f, setF] = useState(empty);
  const load = () => call('list').then(setRows, () => {});
  useEffect(() => {
    load();
    const timer = setInterval(load, 2000); // connecting happens in the background
    window.addEventListener('cw-capabilities', load);
    return () => { clearInterval(timer); window.removeEventListener('cw-capabilities', load); };
  }, []);
  const run = async (ch: string, ...a: unknown[]) => {
    const signin = ch === 'signin';
    if (signin) setWaiting(String(a[0])); else setBusy(true);
    try { await call(ch, ...a); setMsg(''); return true; } catch (e) { setMsg(cleanError(e)); return false; } finally { if (signin) setWaiting(null); else setBusy(false); load(); }
  };
  const add = async () => {
    const input = kind === 'url' ? { name: f.name, url: f.url, headers: f.headers, clientId: f.clientId, clientSecret: f.clientSecret } : { name: f.name, command: f.command, args: f.args, env: f.env };
    if (await run('add', input)) { setF(empty); setAdding(false); setAdvanced(false); }
  };
  /** A catalog entry: added (once) under its own name, then signed in. */
  const connect = async (e: CatalogEntry) => {
    let row = rows.find((r) => r.url === e.url);
    setWaiting(e.id);
    try {
      if (!row) {
        const taken = new Set(rows.map((r) => r.name.toLowerCase()));
        let name = e.name;
        for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${e.name} ${i}`;
        const id = await call('add', { name, url: e.url });
        row = { id } as Row;
      } else if (!row.enabled) await call('toggle', row.id, true);
      await call('signin', row.id);
      setMsg('');
    } catch (err) { setMsg(cleanError(err)); } finally { setWaiting(null); load(); }
  };
  const field = (k: keyof typeof empty, label: string, placeholder: string, multi = false, secret = false) => (
    <label className="field">
      <span>{label}</span>
      {multi
        ? <textarea rows={2} placeholder={placeholder} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        : <input type={secret ? 'password' : 'text'} placeholder={placeholder} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}
    </label>
  );
  const byUrl = (url: string) => rows.find((r) => r.url === url);
  const needle = q.trim().toLowerCase();
  const shown = CATALOG.filter((e) => (!needle || `${e.name} ${e.desc} ${t(e.desc)}`.toLowerCase().includes(needle))
    && (cat === 'all' || (cat === 'connected' ? byUrl(e.url)?.status === 'connected' : e.cat === cat)));
  return (
    <>
      <div className="section-head">
        <h3>{t('Connectors')}</h3>
        {!adding && <button className="btn" onClick={() => setAdding(true)}>+ {t('My own connector')}</button>}
      </div>
      <p className="muted">{t('Connect the apps you use: tap Sign in and log in to your account in the browser. You’re asked before a connector tool runs.')}</p>
      {adding && <div className="cn-form">
        <h3>{t('My own connector')}</h3>
        {field('name', t('Name'), 'GitHub')}
        {!phone() && <label className="field">
          <span>{t('Type')}</span>
          <select className="select" value={kind} onChange={(e) => setKind(e.target.value === 'command' ? 'command' : 'url')}>
            <option value="url">{t('Remote server (URL)')}</option>
            <option value="command">{t('Local command')}</option>
          </select>
        </label>}
        {kind === 'url' || phone() ? (
          <>
            {field('url', t('Server address'), 'https://example.com/mcp')}
            {field('headers', t('Headers (optional, one per line)'), 'Authorization: Bearer …', true)}
            <button className="link cn-adv" onClick={() => setAdvanced(!advanced)}>{advanced ? '▾' : '▸'} {t('Advanced settings')}</button>
            {advanced && <>
              {field('clientId', t('OAuth client ID (optional)'), '…apps.googleusercontent.com')}
              {field('clientSecret', t('OAuth client secret (optional)'), '', false, true)}
              <p className="muted">{t('Only for servers that don’t let apps register by themselves, like Google’s. Most don’t need it.')}</p>
            </>}
          </>
        ) : (
          <>
            {field('command', t('Command'), 'npx')}
            {field('args', t('Arguments'), '-y @modelcontextprotocol/server-filesystem /Users/you/Documents')}
            {field('env', t('Environment (optional, one per line)'), 'API_KEY=…', true)}
          </>
        )}
        <div className="key-row">
          <button className="btn primary" disabled={busy || !f.name.trim() || !(kind === 'url' || phone() ? f.url : f.command).trim()} onClick={add}>{t('Add')}</button>
          <button className="btn" onClick={() => { setAdding(false); setAdvanced(false); setF(empty); }}>{t('Cancel')}</button>
        </div>
      </div>}
      {msg && <p className="problem">{msg}</p>}
      <input className="cn-search" type="search" placeholder={t('Search connectors…')} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="filter-tabs cn-cats" role="tablist">
        {(['all', 'connected', ...CATEGORIES] as const).map((k) => (
          <button key={k} role="tab" aria-selected={cat === k} className={'filter-tab' + (cat === k ? ' active' : '')} onClick={() => setCat(k)}>
            {t(k === 'all' ? 'All' : k === 'connected' ? 'In use' : CAT_LABEL[k])}
          </button>
        ))}
      </div>
      <div className="cn-grid">
        {shown.map((e) => {
          const row = byUrl(e.url);
          return <CatalogCard key={e.id} e={e} row={row} waiting={waiting === e.id || (!!row && waiting === row.id)} connect={() => connect(e)} />;
        })}
        {!shown.length && <p className="muted">{t('No matching connectors')}</p>}
      </div>
      {rows.length > 0 && <h3 className="cn-mine">{t('Your connectors')}</h3>}
      {rows.map((c) => <ConnectorRow key={c.id} c={c} waiting={waiting === c.id} run={async (ch, ...a) => { await run(ch, ...a); }} />)}
    </>
  );
}
