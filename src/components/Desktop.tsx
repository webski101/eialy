import { useCallback, useEffect, useState } from 'react';
import { eraFor, pinsFor, sitesFor, formatTimestamp, type Snapshot } from '../lib/data';
import { click, isMuted, onMuteChange, setMuted } from '../lib/audio';
import { navigate } from '../lib/router';
import BrowserWindow from './BrowserWindow';
import FactsPanel from './FactsPanel';
import IdCard from './IdCard';
import SiteIcon from './SiteIcon';

function useMuted() {
  const [m, setM] = useState(isMuted());
  useEffect(() => {
    const off = onMuteChange(setM);
    return () => { off(); };
  }, []);
  return m;
}

export default function Desktop({ year, onYear }: { year: number; onYear: (y: number) => void }) {
  const era = eraFor(year);
  const sites = sitesFor(year);
  const pins = pinsFor(year);
  const [open, setOpen] = useState<Snapshot | null>(null);
  const [closed, setClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [idCard, setIdCard] = useState(false);
  const [factsOpen, setFactsOpen] = useState(() => typeof innerWidth === 'number' && innerWidth > 900);
  const [t1, setT1] = useState(() => localStorage.getItem('eialy:t1') === '1');
  const muted = useMuted();

  // When the year settles, open that year's top site (unless the user closed the browser).
  useEffect(() => {
    const t = setTimeout(() => {
      setOpen((cur) => {
        if (closed) return null;
        const same = cur && sitesFor(year).concat(pinsFor(year)).find((s) => s.site === cur.site);
        return same ?? sitesFor(year)[0] ?? pinsFor(year)[0] ?? null;
      });
    }, 450);
    return () => clearTimeout(t);
  }, [year, closed]);

  const openSite = (s: Snapshot) => {
    click();
    setClosed(false);
    setOpen(s);
  };
  const toggleT1 = () => {
    const v = !t1;
    setT1(v);
    localStorage.setItem('eialy:t1', v ? '1' : '0');
  };
  const onBusy = useCallback((b: boolean) => setBusy(b), []);

  return (
    <div className={`desktop ${busy ? 'busy' : ''}`}>
      <div className="desktop-bg" aria-hidden />
      <nav className="icons" aria-label={`Sites in ${year}`}>
        {sites.map((s) => (
          <button key={s.site} className={`icon ${open?.site === s.site ? 'selected' : ''}`} onClick={() => openSite(s)} title={`${s.label} — archived ${formatTimestamp(s.timestamp)}`}>
            <SiteIcon label={s.label} era={era.id} />
            <span className="icon-label">{s.label}</span>
          </button>
        ))}
        {sites.length === 0 && <p className="empty">No archived sites for {year}.</p>}
      </nav>

      {pins.length > 0 && (
        <aside className="pins" aria-label="Crypto chapter">
          {pins.map((p) => (
            <button key={p.site} className={`pin ${open?.site === p.site ? 'selected' : ''}`} onClick={() => openSite(p)} title={p.note || p.label}>
              <span className="pin-head" aria-hidden />
              <span className="pin-kicker">crypto · {p.timestamp.slice(0, 4)}</span>
              <span className="pin-label">{p.label}</span>
            </button>
          ))}
        </aside>
      )}

      <main className="stage">
        {open ? (
          <BrowserWindow key={`${open.site}-${open.timestamp}`} snap={open} year={year} t1={t1} onBusy={onBusy} onClose={() => { setClosed(true); setOpen(null); }} />
        ) : (
          <div className="stage-empty">
            <p>Double-click… well, single-click an icon to go online in {year}.</p>
          </div>
        )}
      </main>

      {factsOpen && (
        <div className="facts-wrap">
          <FactsPanel year={year} onIdCard={() => setIdCard(true)} />
        </div>
      )}

      <div className="taskbar">
        <button className="start" onClick={() => { click(); navigate('/sources'); }} title="All sources">
          <span className="start-logo" aria-hidden /> eialy
        </button>
        <button className={`task ${factsOpen ? 'on' : ''}`} onClick={() => setFactsOpen((f) => !f)}>📰 {year}</button>
        <button className="task" onClick={() => setIdCard(true)}>🪪 ID card</button>
        <span className="tray">
          <button className={`tray-btn ${t1 ? 'on' : ''}`} onClick={toggleT1} title="T1 mode: skip the slow loading" aria-pressed={t1}>
            {t1 ? 'T1 ⚡' : 'T1'}
          </button>
          <button className="tray-btn" onClick={() => setMuted(!muted)} aria-pressed={!muted} aria-label={muted ? 'Unmute sound' : 'Mute sound'} title={muted ? 'Sound is off — click to unmute' : 'Mute'}>
            <SpeakerIcon muted={muted} />
          </button>
          <span className="clock">{year}</span>
        </span>
      </div>

      {idCard && <IdCard initialYear={year} onClose={() => setIdCard(false)} onYear={onYear} />}
    </div>
  );
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden shapeRendering="crispEdges" style={{ display: 'block' }}>
      <path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor" />
      {muted
        ? <path d="M11 6l4 4M15 6l-4 4" stroke="currentColor" strokeWidth="1.5" />
        : <path d="M11 5.5q2 2.5 0 5M13 4q3.5 4 0 8" stroke="currentColor" strokeWidth="1.2" fill="none" />}
    </svg>
  );
}
