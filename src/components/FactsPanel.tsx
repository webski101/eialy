import { browserFor, eraFor, factsFor, formatSpeed, speedFor, weightFor } from '../lib/data';

const TYPE_LABEL = { meme: 'Meme', milestone: 'Milestone', browser: 'Browser', crypto: 'Crypto' } as const;
const host = (u: string) => new URL(u).hostname.replace(/^www\./, '');

function hits() {
  try {
    const n = Number(localStorage.getItem('eialy:hits') ?? 0);
    return String(n).padStart(6, '0');
  } catch {
    return '000001';
  }
}

export default function FactsPanel({ year, onIdCard }: { year: number; onIdCard: () => void }) {
  const era = eraFor(year);
  const speed = speedFor(year);
  const browser = browserFor(year);
  const weight = weightFor(year);
  const facts = factsFor(year);
  return (
    <div className="window facts active">
      <div className="title-bar">
        <div className="title-bar-text">{year} — {era.name}</div>
      </div>
      <div className="window-body facts-body" data-hits={hits()}>
        <p className="era-blurb">{era.blurb}</p>
        <ul className="stats">
          <li><b>Connection</b> <span>{speed.label} <small>({formatSpeed(speed.kbps)})</small> <a href={speed.sourceUrl} target="_blank" rel="noopener">[src]</a></span></li>
          <li><b>Browser</b> <span>{browser.name} <a href={browser.sourceUrl} target="_blank" rel="noopener">[src]</a></span></li>
          <li><b>Page size</b> <span>{weight.estimate ? '~' : ''}{weight.kb >= 1000 ? `${(weight.kb / 1000).toFixed(1)} MB` : `${weight.kb} KB`}{weight.estimate ? ' (est.)' : ''} <a href={weight.sourceUrl} target="_blank" rel="noopener">[src]</a></span></li>
        </ul>
        <ul className="facts-list">
          {facts.map((f, i) => (
            <li key={i} className={`fact fact-${f.type}`}>
              <span className="fact-type">{TYPE_LABEL[f.type]}</span> {f.text}{' '}
              <a href={f.sourceUrl} target="_blank" rel="noopener" className="fact-src">source: {host(f.sourceUrl)}</a>
            </li>
          ))}
        </ul>
        <button className="idcard-btn" onClick={onIdCard}>🪪 Make my Internet ID card</button>
      </div>
    </div>
  );
}
