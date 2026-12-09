import type { EraId } from '../lib/data';

/**
 * Original, generated icons — no copied logos. A per-era "file" glyph with the site's initial.
 */
const PALETTE = ['#c0392b', '#2e86c1', '#28b463', '#d68910', '#8e44ad', '#17a589', '#cb4335', '#2471a3'];
const hue = (s: string) => PALETTE[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

export default function SiteIcon({ label, era }: { label: string; era: EraId }) {
  const ch = label.replace(/[^A-Za-z0-9]/g, '').charAt(0).toUpperCase() || '?';
  const c = hue(label);
  if (era === 'text') {
    return (
      <svg className="site-icon" viewBox="0 0 32 32" aria-hidden>
        <rect x="3" y="2" width="26" height="28" fill="#111" stroke="#9f9" strokeWidth="2" />
        <text x="16" y="22" textAnchor="middle" fontFamily="VT323, monospace" fontSize="18" fill="#9f9">{ch}</text>
      </svg>
    );
  }
  if (era === 'homestead' || era === '56k') {
    // chunky pixel "page" with folded corner
    return (
      <svg className="site-icon pixel" viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden>
        <path d="M5 2h16l6 6v22H5z" fill="#fff" stroke="#000" strokeWidth="2" />
        <path d="M21 2v6h6" fill="#c0c0c0" stroke="#000" strokeWidth="2" />
        <rect x="8" y="12" width="16" height="14" fill={c} />
        <text x="16" y="24" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="12" fill="#fff">{ch}</text>
      </svg>
    );
  }
  if (era === 'web2' || era === 'aero') {
    // glossy orb
    const id = `g-${ch}-${era}`;
    return (
      <svg className="site-icon" viewBox="0 0 32 32" aria-hidden>
        <defs>
          <radialGradient id={id} cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#fff" stopOpacity=".95" />
            <stop offset=".35" stopColor={c} />
            <stop offset="1" stopColor="#000" stopOpacity=".55" />
          </radialGradient>
        </defs>
        <rect x="2" y="2" width="28" height="28" rx={era === 'aero' ? 7 : 5} fill={`url(#${id})`} />
        <ellipse cx="16" cy="9" rx="11" ry="5" fill="#fff" opacity=".35" />
        <text x="16" y="22" textAnchor="middle" fontFamily="Tahoma, Segoe UI, sans-serif" fontWeight="bold" fontSize="14" fill="#fff">{ch}</text>
      </svg>
    );
  }
  // flat & now
  return (
    <svg className="site-icon" viewBox="0 0 32 32" aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx={era === 'now' ? 9 : 6} fill={c} />
      <text x="16" y="21.5" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight="600" fontSize="14" fill="#fff">{ch}</text>
    </svg>
  );
}
