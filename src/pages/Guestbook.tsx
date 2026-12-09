import { useEffect } from 'react';
import { BOUNTY_URL } from '../lib/data';
import { navigate } from '../lib/router';

export default function Guestbook({ year }: { year: number }) {
  useEffect(() => {
    document.title = 'eialy · guestbook';
    document.documentElement.dataset.era = 'guestbook';
  }, []);
  return (
    <div className="guestbook-page">
      <a href={`/?y=${year}`} onClick={(e) => { e.preventDefault(); navigate(`/?y=${year}`); }}>← back to the dial</a>
      <h1>~*~ Sign My Guestbook ~*~</h1>
      <p className="blink">The guestbook is under construction!</p>
      <p>Come back soon.</p>
      <footer className="site-footer static">
        Best viewed in Netscape 4.0 · built for <a href={BOUNTY_URL} target="_blank" rel="noopener">poidh bounty #1585</a>
      </footer>
    </div>
  );
}
