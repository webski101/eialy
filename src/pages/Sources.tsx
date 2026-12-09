import { useEffect } from 'react';
import erasJson from '../data/eras.json';
import { ERAS, FACTS, SNAPSHOTS, YEARS, BOUNTY_URL, REPO_URL, formatTimestamp, eraFor } from '../lib/data';
import { navigate } from '../lib/router';

/** /sources — generated from the same JSON the app runs on. Every item, grouped by year. */
export default function Sources() {
  useEffect(() => {
    document.title = 'eialy · sources';
    document.documentElement.dataset.era = 'sources';
  }, []);
  const speeds = erasJson.speeds;
  const browsers = erasJson.browsers;
  const weights = erasJson.pageWeight;
  return (
    <div className="sources-page">
      <header>
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>← back to the dial</a>
        <h1>Sources</h1>
        <p>
          Every archived page in eialy is a real Wayback Machine capture found with the{' '}
          <a href="https://github.com/internetarchive/wayback/tree/master/wayback-cdx-server" target="_blank" rel="noopener">CDX API</a>{' '}
          (<code>scripts/resolve.ts</code>). Every fact links to where it came from. {SNAPSHOTS.length} snapshots ·{' '}
          {FACTS.length} facts · generated automatically from <code>src/data/*.json</code>.
        </p>
        <p>
          Built for <a href={BOUNTY_URL} target="_blank" rel="noopener">poidh bounty #1585</a> · <a href={REPO_URL} target="_blank" rel="noopener">source code (MIT)</a>
        </p>
      </header>

      {YEARS.map((y) => {
        const snaps = SNAPSHOTS.filter((s) => s.year === y);
        const facts = FACTS.filter((f) => f.year === y);
        const era = eraFor(y);
        return (
          <section key={y} id={`y${y}`}>
            <h2>
              {y} <small>{era.name}</small>
            </h2>
            {snaps.length > 0 && (
              <>
                <h3>Archived pages</h3>
                <ul>
                  {snaps.map((s) => (
                    <li key={s.site}>
                      {s.kind === 'crypto' && <span className="tag">crypto</span>} <b>{s.label}</b> — {s.original}, captured {formatTimestamp(s.timestamp)} ·{' '}
                      <a href={s.archiveUrl} target="_blank" rel="noopener">{s.archiveUrl}</a>
                      {s.note && <div className="note">{s.note}</div>}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {facts.length > 0 && (
              <>
                <h3>Facts</h3>
                <ul>
                  {facts.map((f, i) => (
                    <li key={i}>
                      <span className="tag">{f.type}</span> {f.text} · <a href={f.sourceUrl} target="_blank" rel="noopener">{f.sourceUrl}</a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        );
      })}

      <section>
        <h2>Connection speeds, browsers & page weight</h2>
        <ul>
          {speeds.map((s) => <li key={s.label + s.from}>{s.from}–{s.to}: {s.label} · <a href={s.sourceUrl} target="_blank" rel="noopener">{s.sourceUrl}</a></li>)}
          {browsers.map((b) => <li key={b.name}>{b.from}–{b.to}: {b.name} · <a href={b.sourceUrl} target="_blank" rel="noopener">{b.sourceUrl}</a></li>)}
          {weights.map((w) => <li key={w.from}>{w.from}–{w.to}: {w.estimate ? '~' : ''}{w.kb} KB per page{w.estimate ? ' (estimate)' : ' (HTTP Archive median)'} · <a href={w.sourceUrl} target="_blank" rel="noopener">{w.sourceUrl}</a></li>)}
        </ul>
      </section>

      <section>
        <h2>Eras</h2>
        <ul>{ERAS.map((e) => <li key={e.id}><b>{e.from}–{e.to} {e.name}</b>: {e.desktop}. {e.blurb}</li>)}</ul>
      </section>

      <section>
        <h2>Credits</h2>
        <ul>
          <li><a href="https://github.com/jdan/98.css" target="_blank" rel="noopener">98.css</a> by Jordan Scales — MIT</li>
          <li><a href="https://github.com/botoxparty/XP.css" target="_blank" rel="noopener">XP.css</a> by Adam Hammad — MIT</li>
          <li><a href="https://github.com/khang-nd/7.css" target="_blank" rel="noopener">7.css</a> by Khang Nguyen — MIT</li>
          <li>Archived pages: the <a href="https://web.archive.org/" target="_blank" rel="noopener">Internet Archive Wayback Machine</a>. Please consider <a href="https://archive.org/donate" target="_blank" rel="noopener">donating</a>.</li>
          <li>Fonts: VT323 and Inter (SIL OFL) via Fontsource.</li>
          <li>All sounds are synthesized live with the Web Audio API; all icons are generated SVG. No proprietary logos, icons or audio files are used.</li>
        </ul>
      </section>
      <footer className="site-footer static">
        Best viewed in Netscape 4.0 · built for <a href={BOUNTY_URL} target="_blank" rel="noopener">poidh bounty #1585</a>
      </footer>
    </div>
  );
}
