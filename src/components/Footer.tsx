import { BOUNTY_URL, REPO_URL } from '../lib/data';
import { navigate } from '../lib/router';

export default function Footer() {
  return (
    <footer className="site-footer">
      <span>
        Best viewed in Netscape 4.0 · built for{' '}
        <a href={BOUNTY_URL} target="_blank" rel="noopener">poidh bounty #1585</a>
      </span>
      <span className="footer-links">
        <a href="/sources" onClick={(e) => { e.preventDefault(); navigate('/sources'); }}>sources</a>
        <a href="/guestbook" onClick={(e) => { e.preventDefault(); navigate('/guestbook'); }}>guestbook</a>
        <a href={REPO_URL} target="_blank" rel="noopener">source code</a>
      </span>
    </footer>
  );
}
