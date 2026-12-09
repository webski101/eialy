import { useEffect, useRef, useState } from 'react';
import { browserFor, eraFor, formatTimestamp, frameUrl, speedFor, weightFor, type EraId, type Snapshot } from '../lib/data';
import { modem } from '../lib/audio';

const DIALUP: EraId[] = ['text', 'homestead', '56k'];
let connectedEra: EraId | null = null;

type Phase = 'dialing' | 'loading' | 'waiting' | 'done';

/** Fictional 555 number: the handshake is synthesized, nobody is actually called. */
const DIAL_STAGES = ['Dialing 555-0199…', 'Verifying user name and password…', 'Logging on to network…'];
const AT_LINES = ['ATZ', 'OK', 'ATDT5550199', 'CONNECT'];

function DialBox({ era, stage, speed, bps }: { era: EraId; stage: number; speed: string; bps: number }) {
  if (era === 'text') {
    const n = Math.min(AT_LINES.length, 1 + stage * 2);
    return (
      <pre className="dial-term" aria-live="polite">
        {AT_LINES.slice(0, n).map((l) => (l === 'CONNECT' ? `CONNECT ${bps}` : l)).join('\n')}
        <span className="blink">_</span>
      </pre>
    );
  }
  return (
    <div className="window dial-box" role="status" aria-live="polite">
      <div className="title-bar"><div className="title-bar-text">Connecting to eialy</div></div>
      <div className="window-body">
        <div className="dial-row">
          <svg width="40" height="40" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden>
            <rect x="1" y="3" width="8" height="6" fill="#c0c0c0" stroke="#000" strokeWidth=".5" />
            <rect x="2" y="4" width="6" height="4" fill="#000080" />
            <rect x="8" y="8" width="7" height="5" fill="#c0c0c0" stroke="#000" strokeWidth=".5" />
            <rect x="10" y="10" width="1" height="1" fill={stage % 2 ? '#0f0' : '#060'} />
            <rect x="12" y="10" width="1" height="1" fill={stage > 0 ? '#0f0' : '#060'} />
          </svg>
          <div>
            <p className="dial-status">Status: {DIAL_STAGES[stage]}</p>
            <p className="dial-speed">Modem: {speed}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Simulated transfer time for one page at that year's typical speed and page weight. */
export function transferMs(year: number) {
  const kb = weightFor(year).kb;
  const kbps = speedFor(year).kbps;
  return Math.min(22000, Math.max(350, ((kb * 8) / kbps) * 1000));
}

const fmtKB = (kb: number) => (kb >= 1000 ? `${(kb / 1000).toFixed(1)}MB` : `${Math.round(kb)}K`);

export default function BrowserWindow({
  snap, year, t1, onClose, onBusy,
}: { snap: Snapshot; year: number; t1: boolean; onClose: () => void; onBusy: (b: boolean) => void }) {
  const era = eraFor(year).id as EraId;
  const [phase, setPhase] = useState<Phase>('loading');
  const [progress, setProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [dialStage, setDialStage] = useState(0);
  const loadedRef = useRef(false);
  const kb = weightFor(year).kb;
  const total = t1 ? 300 : transferMs(year);
  const url = frameUrl(snap);

  useEffect(() => {
    loadedRef.current = false;
    setLoaded(false);
    setProgress(0);
    let raf = 0;
    let stopModem = () => {};
    let cancelled = false;
    const dial = !t1 && DIALUP.includes(era) && connectedEra !== era;
    const dialMs = dial ? 4200 : 0;
    if (dial) {
      setPhase('dialing');
      stopModem = modem(0.6);
    } else setPhase('loading');
    const t0 = performance.now();
    const start = t0 + dialMs;
    setDialStage(0);
    const tick = (now: number) => {
      if (cancelled) return;
      if (now < start) {
        setDialStage(Math.min(DIAL_STAGES.length - 1, Math.floor(((now - t0) / dialMs) * DIAL_STAGES.length)));
        raf = requestAnimationFrame(tick);
        return;
      }
      if (dial && connectedEra !== era) { connectedEra = era; setPhase('loading'); }
      const p = Math.min(1, (now - start) / total);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else setPhase(loadedRef.current ? 'done' : 'waiting');
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelled = true; cancelAnimationFrame(raf); stopModem(); };
  }, [url, total, era, t1]);

  useEffect(() => {
    if (phase === 'waiting' && loaded) setPhase('done');
  }, [phase, loaded]);
  useEffect(() => { onBusy(phase !== 'done'); }, [phase, onBusy]);
  useEffect(() => () => onBusy(false), [onBusy]);

  const steps = era === 'text' ? 6 : 14;
  const revealed = phase === 'dialing' ? 0 : loaded || phase === 'done' ? Math.floor(progress * steps) / steps : 0;
  const pct = Math.round(progress * 100);
  const status =
    phase === 'dialing' ? `Dialing… connecting at ${speedFor(year).label.split(' ')[0]}`
    : phase === 'loading' ? `Opening page… ${pct}% of ${fmtKB(kb)}`
    : phase === 'waiting' ? 'Waiting for reply from web.archive.org…'
    : 'Document: Done';
  const browser = browserFor(year).name;

  return (
    <div className={`window browser ${maximized ? 'maximized' : ''} active`} role="region" aria-label={`${snap.label} in ${browser}`}>
      <div className="title-bar">
        <div className="title-bar-text">{snap.label} — {browser}</div>
        <div className="title-bar-controls">
          <button aria-label="Maximize" onClick={() => setMaximized((m) => !m)} />
          <button aria-label="Close" onClick={onClose} />
        </div>
      </div>
      <div className="window-body browser-body">
        <div className="browser-toolbar">
          <span className="addr-label">{era === 'text' ? 'URL:' : 'Address'}</span>
          <input className="addr" readOnly value={snap.original.replace(/:80\//, '/').replace(/\/{2,}$/, '/')} aria-label="Original address" />
          <a className="toolbar-btn source-link" href={snap.archiveUrl} target="_blank" rel="noopener" title="Open this snapshot on the Internet Archive">
            archive.org ↗
          </a>
        </div>
        <div className={`viewport depth-${era}`}>
          <iframe
            key={url}
            src={url}
            title={`${snap.label}, archived ${formatTimestamp(snap.timestamp)}`}
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            referrerPolicy="no-referrer"
            loading="eager"
            onLoad={() => { loadedRef.current = true; setLoaded(true); }}
          />
          {revealed < 1 && (
            <div className="reveal" style={{ top: `${revealed * 100}%` }}>
              {phase === 'dialing' && <DialBox era={era} stage={dialStage} speed={speedFor(year).label} bps={Math.round(speedFor(year).kbps * 1000)} />}
              {phase === 'waiting' && <div className="reveal-msg">Contacting web.archive.org…</div>}
            </div>
          )}
        </div>
        <div className="status-bar">
          <p className="status-bar-field status-main">{status}</p>
          <p className="status-bar-field">
            <a href={snap.archiveUrl} target="_blank" rel="noopener">Wayback {formatTimestamp(snap.timestamp)}</a>
          </p>
          <p className="status-bar-field progress-field" aria-hidden>
            <span className="mini-progress"><span style={{ width: `${pct}%` }} /></span>
          </p>
        </div>
        {snap.note && <div className="snap-note">{snap.note}</div>}
      </div>
    </div>
  );
}
