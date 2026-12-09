import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { YEARS, browserFor, eraFor, factsFor, sitesFor, speedFor } from '../lib/data';

/** "Internet ID card": pick the year you first got online, get a shareable PNG. */
export default function IdCard({ initialYear, onClose, onYear }: { initialYear: number; onClose: () => void; onYear: (y: number) => void }) {
  const [year, setYear] = useState(initialYear);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const era = eraFor(year);
  const meme = factsFor(year).find((f) => f.type === 'meme') ?? factsFor(year)[0];
  const top = sitesFor(year)[0];
  const serial = `${year}-${String((year * 7919) % 10000).padStart(4, '0')}`;

  const render = async () => {
    const node = cardRef.current!;
    return toPng(node, { pixelRatio: 2, cacheBust: true, filter: (n) => !(n instanceof HTMLElement && n.dataset.noexport) });
  };
  const download = async () => {
    setBusy(true);
    try {
      const url = await render();
      const a = document.createElement('a');
      a.href = url;
      a.download = `eialy-internet-id-${year}.png`;
      a.click();
    } finally {
      setBusy(false);
    }
  };
  const share = async () => {
    setBusy(true);
    try {
      const url = await render();
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], `eialy-internet-id-${year}.png`, { type: 'image/png' });
      const text = `I first got online in ${year} (${browserFor(year).name}, ${speedFor(year).label}). Dial up yours:`;
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text, url: `${location.origin}/?y=${year}` });
      else {
        await navigator.clipboard?.writeText(`${text} ${location.origin}/?y=${year}`);
        alert('Link copied! (Your browser cannot share images directly — use Download.)');
      }
    } catch {
      /* user cancelled */
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Internet ID card">
      <div className="window idcard-window active" onClick={(e) => e.stopPropagation()}>
        <div className="title-bar">
          <div className="title-bar-text">Internet ID card</div>
          <div className="title-bar-controls">
            <button aria-label="Close" onClick={onClose} />
          </div>
        </div>
        <div className="window-body idcard-body">
          <div className="idcard-form">
            <label>
              I first got online in{' '}
              <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
                {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
            <label>
              Screen name{' '}
              <input value={name} maxLength={24} placeholder="xXsk8rXx" onChange={(e) => setName(e.target.value)} />
            </label>
          </div>

          <div ref={cardRef} className={`idcard idcard-${era.id}`}>
            <div className="idcard-head">
              <span>INTERNET ID</span>
              <span className="idcard-serial">No. {serial}</span>
            </div>
            <div className="idcard-main">
              <div className="idcard-photo" aria-hidden>
                <span>{(name || 'guest').charAt(0).toUpperCase()}</span>
              </div>
              <dl>
                <dt>Screen name</dt><dd>{name || 'guest'}</dd>
                <dt>First online</dt><dd className="idcard-year">{year}</dd>
                <dt>Browser</dt><dd>{browserFor(year).name}</dd>
                <dt>Speed</dt><dd>{speedFor(year).label}</dd>
                <dt>Top site</dt><dd>{top?.label ?? '—'}</dd>
                <dt>Meme</dt><dd>{meme?.text ?? '—'}</dd>
              </dl>
            </div>
            <div className="idcard-foot">
              <span>eialy · {era.name} era</span>
              <span>built for poidh bounty #1585</span>
            </div>
          </div>

          <div className="idcard-actions">
            <button onClick={download} disabled={busy}>💾 Download PNG</button>
            <button onClick={share} disabled={busy}>📤 Share</button>
            <button onClick={() => { onYear(year); onClose(); }}>Go to {year} →</button>
          </div>
          {meme && <p className="idcard-src">Meme source: <a href={meme.sourceUrl} target="_blank" rel="noopener">{meme.sourceUrl}</a></p>}
        </div>
      </div>
    </div>
  );
}
