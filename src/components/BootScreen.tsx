import { useEffect, useState } from 'react';
import { eraFor, speedFor, formatSpeed, type EraId } from '../lib/data';

const LINES: Record<EraId, (y: number) => string[]> = {
  text: () => ['eialy BIOS v1.0', 'Memory test: 8192K OK', 'Mounting /net …', 'Starting WorldWideWeb.app'],
  homestead: () => ['eialy BIOS v2.1  © 1994', 'Memory test: 8192K OK', 'C:\\> win', 'Starting eialy 95 …'],
  '56k': () => ['Detecting modem on COM2 … found', 'Initializing ATZ … OK', 'Loading eialy 98 …'],
  web2: () => ['eialy XP', 'Welcome'],
  aero: () => ['Starting eialy 7'],
  flat: () => [''],
  now: () => [''],
};

/** A short "reboot" into the new era: CRT flicker + era-specific boot screen. */
export default function BootScreen({ era, year, onDone }: { era: EraId; year: number; onDone: () => void }) {
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ms = reduce ? 350 : era === 'flat' || era === 'now' ? 700 : 1300;
  const [shown, setShown] = useState(1);
  const lines = LINES[era](year);
  useEffect(() => {
    const t = setTimeout(onDone, ms);
    const step = setInterval(() => setShown((n) => n + 1), ms / (lines.length + 1));
    return () => {
      clearTimeout(t);
      clearInterval(step);
    };
  }, [era, ms, onDone, lines.length]);
  const e = eraFor(year);
  return (
    <div className={`boot boot-${era}`} onClick={onDone} role="status" aria-live="polite">
      <div className="boot-inner">
        {lines.slice(0, shown).map((l, i) => (
          <div key={i} className="boot-line">{l}</div>
        ))}
        {(era === 'web2' || era === 'aero' || era === 'flat' || era === 'now') && <div className="boot-bar"><span /></div>}
        <div className="boot-meta">{e.name} · {year} · {formatSpeed(speedFor(year).kbps)}</div>
      </div>
    </div>
  );
}
