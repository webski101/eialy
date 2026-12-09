import { useCallback, useEffect, useRef, useState } from 'react';
import { clampYear, eraFor, type EraId } from './lib/data';
import { applyTheme, clearTheme, preloadThemes } from './lib/theme';
import { startup } from './lib/audio';
import { useRoute } from './lib/router';
import YearDial from './components/YearDial';
import Desktop from './components/Desktop';
import BootScreen from './components/BootScreen';
import Footer from './components/Footer';
import Sources from './pages/Sources';
import Guestbook from './pages/Guestbook';

/** SVG filters that quantize archived pages to the colour depth of the era's displays. */
function DepthFilters() {
  const levels = (n: number) => Array.from({ length: n }, (_, i) => (i / (n - 1)).toFixed(3)).join(' ');
  const q = (id: string, n: number, grey = false) => (
    <filter id={id} colorInterpolationFilters="sRGB">
      {grey && <feColorMatrix type="saturate" values="0" />}
      <feComponentTransfer>
        <feFuncR type="discrete" tableValues={levels(n)} />
        <feFuncG type="discrete" tableValues={levels(n)} />
        <feFuncB type="discrete" tableValues={levels(n)} />
      </feComponentTransfer>
    </filter>
  );
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      {q('depth-2bit', 4, true)}
      {q('depth-8bit', 6)}
      {q('depth-16bit', 32)}
    </svg>
  );
}

function initialYear() {
  const q = new URLSearchParams(location.search).get('y');
  const n = q ? Number(q) : NaN;
  return Number.isFinite(n) ? clampYear(n) : 1999;
}

export default function App() {
  const route = useRoute();
  const [year, setYearState] = useState(initialYear);
  const era = eraFor(year).id as EraId;
  const [booting, setBooting] = useState<EraId | null>(null);
  const prevEra = useRef<EraId>(era);
  const [flicker, setFlicker] = useState(0);

  const setYear = useCallback((y: number) => setYearState(clampYear(y)), []);

  useEffect(() => {
    if (route !== '/') { clearTheme(route.slice(1)); return; }
    void applyTheme(era);
    preloadThemes();
  }, [era, route]);

  // Reboot into the new era when it changes; a quick CRT flicker for a plain year change.
  useEffect(() => {
    if (prevEra.current !== era) {
      prevEra.current = era;
      setBooting(era);
      startup(era);
    } else {
      setFlicker((f) => f + 1);
    }
    const url = new URL(location.href);
    url.searchParams.set('y', String(year));
    history.replaceState(null, '', url);
    document.title = `eialy · ${year} — dial up the internet`;
  }, [year, era]);

  // Keyboard: arrows step years everywhere (unless typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setYearState((y) => clampYear(y - 1)); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setYearState((y) => clampYear(y + 1)); }
      if (e.key === 'Home') setYearState(1991);
      if (e.key === 'End') setYearState(2026);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (route === '/sources') return <Sources />;
  if (route === '/guestbook') return <Guestbook year={year} />;

  return (
    <div className={`app era-${era}`}>
      <DepthFilters />
      <div className="crt" key={flicker} aria-hidden />
      <Desktop year={year} onYear={setYear} />
      <div className="bottom-dock">
        <Footer />
        <YearDial year={year} onChange={setYear} />
      </div>
      {booting && <BootScreen era={booting} year={year} onDone={() => setBooting(null)} />}
    </div>
  );
}
