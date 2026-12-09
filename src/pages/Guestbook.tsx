import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BOUNTY_URL, REPO_URL } from '../lib/data';
import { navigate } from '../lib/router';
import { GUESTBOOK_ADDRESS } from '../lib/chain';

const Onchain = lazy(() => import('../components/OnchainGuestbook'));

type Entry = { id: string; name: string; message: string; homepage?: string; year?: number; at: string };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function Guestbook({ year }: { year: number }) {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [configured, setConfigured] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState({ name: '', homepage: '', message: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    document.title = 'eialy · sign my guestbook';
    document.documentElement.dataset.era = 'guestbook';
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/guestbook', { headers: { accept: 'application/json' } });
      if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) throw new Error(`HTTP ${r.status}`);
      const d = (await r.json()) as { entries: Entry[]; configured?: boolean };
      setEntries(d.entries);
      setConfigured(d.configured !== false);
      setLoadError('');
    } catch {
      setEntries([]);
      setLoadError('The guestbook server is not answering (are you running `npm run dev`? The API only exists on Vercel).');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFlash(null);
    try {
      const r = await fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...form, year }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      setEntries((list) => [d.entry as Entry, ...(list ?? [])].slice(0, 50));
      setForm({ name: '', homepage: '', message: '', website: '' });
      setFlash({ ok: true, text: 'Thanks for signing my guestbook!! Come back soon!' });
    } catch (err) {
      setFlash({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="gb-page">
      <div className="gb-wrap">
        <p className="gb-back">
          <a href={`/?y=${year}`} onClick={(e) => { e.preventDefault(); navigate(`/?y=${year}`); }}>&lt;&lt; Back to the dial</a>
          {' | '}
          <a href="/sources" onClick={(e) => { e.preventDefault(); navigate('/sources'); }}>Sources</a>
        </p>

        <h1 className="gb-title"><span>~*~</span> Sign My Guestbook <span>~*~</span></h1>
        <div className="gb-marquee" aria-hidden><span>Welcome to my guestbook!!! Please sign it and tell your friends about eialy!!! *** You can sign it two ways: the free way (below) or ON THE BLOCKCHAIN (Base) ***</span></div>

        <table className="gb-table gb-form-table" cellPadding={6}>
          <tbody>
            <tr><th colSpan={2}>Sign the guestbook (free, no wallet)</th></tr>
            <tr>
              <td colSpan={2}>
                {!configured && <p className="gb-error">Guestbook storage isn’t configured on this deployment.</p>}
                <form onSubmit={submit} className="gb-form">
                  <label>Your name: <input value={form.name} onChange={set('name')} maxLength={40} required /></label>
                  <label>Homepage URL: <input value={form.homepage} onChange={set('homepage')} maxLength={200} placeholder="http://www.geocities.com/..." /></label>
                  <label className="gb-hp" aria-hidden>Website: <input value={form.website} onChange={set('website')} tabIndex={-1} autoComplete="off" /></label>
                  <label>Message:
                    <textarea value={form.message} onChange={set('message')} maxLength={280} rows={4} required />
                  </label>
                  <div className="gb-actions">
                    <button type="submit" disabled={busy || !configured}>{busy ? 'Sending…' : 'Sign Guestbook!'}</button>
                    <button type="reset" onClick={() => setForm({ name: '', homepage: '', message: '', website: '' })}>Clear</button>
                    <small>{280 - form.message.length} characters left</small>
                  </div>
                </form>
                {flash && <p className={flash.ok ? 'gb-ok' : 'gb-error'} role="status">{flash.text}</p>}
              </td>
            </tr>
          </tbody>
        </table>

        <Suspense fallback={<p className="gb-loading">Loading the blockchain… (please wait, it’s 1999)</p>}>
          {GUESTBOOK_ADDRESS ? <Onchain /> : (
            <table className="gb-table" cellPadding={6}>
              <tbody>
                <tr><th>On-chain guestbook (Base)</th></tr>
                <tr><td>
                  The <a href={`${REPO_URL}/blob/main/contracts/Guestbook.sol`} target="_blank" rel="noopener">Guestbook contract</a> is
                  ready (<code>sign(string)</code> emits <code>Signed</code>; <code>recent(50)</code> reads the latest entries) but isn’t
                  deployed on this site yet. Set <code>VITE_GUESTBOOK_ADDRESS</code> after deploying it to turn this panel on.
                </td></tr>
              </tbody>
            </table>
          )}
        </Suspense>

        <h2 className="gb-h2">Latest entries</h2>
        {loadError && <p className="gb-error">{loadError}</p>}
        {entries === null ? (
          <p className="gb-loading">Loading entries…</p>
        ) : entries.length === 0 ? (
          <p className="gb-loading">No entries yet. Be the first to sign!</p>
        ) : (
          <div className="gb-entries">
            {entries.map((e) => (
              <table key={e.id} className="gb-table gb-entry" cellPadding={6}>
                <tbody>
                  <tr>
                    <th>
                      {e.homepage ? <a href={e.homepage} target="_blank" rel="noopener nofollow ugc">{e.name}</a> : e.name}
                      {e.year && <span className="gb-year"> · online since {e.year}</span>}
                    </th>
                    <th className="gb-date">{fmt(e.at)}</th>
                  </tr>
                  <tr><td colSpan={2} className="gb-msg">{e.message}</td></tr>
                </tbody>
              </table>
            ))}
          </div>
        )}

        <p className="gb-badges" aria-hidden>
          <span>Made with Notepad</span><span>Best viewed 800×600</span><span>Y2K compliant</span>
        </p>
        <footer className="site-footer static gb-footer">
          Best viewed in Netscape 4.0 · built for <a href={BOUNTY_URL} target="_blank" rel="noopener">poidh bounty #1585</a>
          {' · '}<a href={REPO_URL} target="_blank" rel="noopener">source code</a>
        </footer>
      </div>
    </div>
  );
}
