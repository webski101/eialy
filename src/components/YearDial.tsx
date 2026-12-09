import { useEffect, useRef } from 'react';
import { ERAS, FIRST_YEAR, LAST_YEAR, YEARS, eraFor, speedFor, formatSpeed } from '../lib/data';
import { click } from '../lib/audio';

const ITEM = 56; // px per year tick

/**
 * The year dial: a horizontal scroller that snaps to years.
 * Drag it (mouse or touch), scroll it, click a year, or use the arrow keys.
 */
export default function YearDial({ year, onChange }: { year: number; onChange: (y: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const raf = useRef(0);
  const yearRef = useRef(year);
  yearRef.current = year;

  // Keep the dial centred on the current year when it changes from outside (keys, clicks).
  useEffect(() => {
    const el = ref.current;
    if (!el || drag.current) return;
    const target = (year - FIRST_YEAR) * ITEM;
    if (Math.abs(el.scrollLeft - target) > ITEM / 2) el.scrollTo({ left: target, behavior: 'smooth' });
  }, [year]);

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = (yearRef.current - FIRST_YEAR) * ITEM;
  }, []);

  const onScroll = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      const y = FIRST_YEAR + Math.round(el.scrollLeft / ITEM);
      if (y !== yearRef.current && y >= FIRST_YEAR && y <= LAST_YEAR) {
        click();
        onChange(y);
      }
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return; // touch uses native scrolling
    const el = ref.current!;
    drag.current = { x: e.clientX, left: el.scrollLeft, moved: false };
    el.classList.add('dragging');
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 3 && !d.moved) {
      d.moved = true;
      ref.current!.setPointerCapture(e.pointerId);
    }
    if (d.moved) ref.current!.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const d = drag.current;
    const el = ref.current;
    drag.current = null;
    if (!el) return;
    el.classList.remove('dragging');
    if (d?.moved) {
      const y = FIRST_YEAR + Math.round(el.scrollLeft / ITEM);
      el.scrollTo({ left: (y - FIRST_YEAR) * ITEM, behavior: 'smooth' });
    }
  };
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) ref.current!.scrollLeft += e.deltaY > 0 ? ITEM : -ITEM;
  };

  const era = eraFor(year);
  return (
    <div className="dial">
      <div className="dial-readout">
        <button className="dial-step" aria-label="Previous year" onClick={() => onChange(year - 1)} disabled={year <= FIRST_YEAR}>◀</button>
        <div className="dial-now">
          <strong>{year}</strong>
          <span>{era.name} · {formatSpeed(speedFor(year).kbps)}</span>
        </div>
        <button className="dial-step" aria-label="Next year" onClick={() => onChange(year + 1)} disabled={year >= LAST_YEAR}>▶</button>
      </div>
      <div className="dial-track-wrap">
        <div className="dial-needle" aria-hidden />
        <div
          ref={ref}
          className="dial-track"
          role="slider"
          tabIndex={0}
          aria-label="Year dial"
          aria-valuemin={FIRST_YEAR}
          aria-valuemax={LAST_YEAR}
          aria-valuenow={year}
          aria-valuetext={`${year}, ${era.name}`}
          onScroll={onScroll}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onWheel={onWheel}
          style={{ '--item': `${ITEM}px` } as React.CSSProperties}
        >
          <div className="dial-spacer" />
          {YEARS.map((y) => {
            const e = eraFor(y);
            return (
              <div
                key={y}
                className={`dial-year era-band-${e.id} ${y === year ? 'on' : ''} ${y === e.from ? 'era-start' : ''}`}
                onClick={() => !drag.current?.moved && onChange(y)}
                title={`${y} · ${e.name}`}
              >
                {y === e.from && <span className="dial-era-label">{e.name}</span>}
                <span className="dial-tick" />
                <span className="dial-label">{y % 5 === 0 || y === year || y === FIRST_YEAR || y === LAST_YEAR ? y : `’${String(y).slice(2)}`}</span>
              </div>
            );
          })}
          <div className="dial-spacer" />
        </div>
      </div>
      <div className="dial-eras" aria-hidden>
        {ERAS.map((e) => (
          <span key={e.id} className={`era-band-${e.id} ${e.id === era.id ? 'on' : ''}`} style={{ flex: e.to - e.from + 1 }} />
        ))}
      </div>
    </div>
  );
}
