import erasJson from '../data/eras.json';
import snapshotsJson from '../data/snapshots.json';

export type EraId = 'text' | 'homestead' | '56k' | 'web2' | 'aero' | 'flat' | 'now';
export interface Era { id: EraId; name: string; from: number; to: number; desktop: string; blurb: string }
export interface Fact { year: number; type: 'meme' | 'milestone' | 'browser' | 'crypto'; text: string; sourceUrl: string }
export interface Snapshot {
  year: number;
  site: string;
  label: string;
  timestamp: string;
  archiveUrl: string;
  original: string;
  note: string;
  kind: 'site' | 'crypto';
  laterCapture: boolean;
}
interface Ranged { from: number; to: number; sourceUrl: string }

export const ERAS = erasJson.eras as Era[];
export const FACTS = erasJson.facts as Fact[];
const SPEEDS = erasJson.speeds as Array<Ranged & { kbps: number; label: string }>;
const WEIGHTS = erasJson.pageWeight as Array<Ranged & { kb: number; estimate: boolean }>;
const BROWSERS = erasJson.browsers as Array<Ranged & { name: string }>;
export const SNAPSHOTS = snapshotsJson as Snapshot[];

export const FIRST_YEAR = 1991;
export const LAST_YEAR = 2026;
export const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);

const pick = <T extends { from: number; to: number }>(list: T[], year: number): T =>
  list.find((x) => year >= x.from && year <= x.to) ?? list[list.length - 1];

export const eraFor = (year: number) => pick(ERAS, year);
export const speedFor = (year: number) => pick(SPEEDS, year);
export const weightFor = (year: number) => pick(WEIGHTS, year);
export const browserFor = (year: number) => pick(BROWSERS, year);
export const factsFor = (year: number) => FACTS.filter((f) => f.year === year);
export const clampYear = (y: number) => Math.min(LAST_YEAR, Math.max(FIRST_YEAR, Math.round(y)));

/** Up to `max` desktop icons for a year — newest-launched sites first, they define the era. */
export function sitesFor(year: number, max = 6): Snapshot[] {
  const list = SNAPSHOTS.filter((s) => s.year === year && s.kind === 'site');
  const firstSeen = new Map<string, number>();
  for (const s of SNAPSHOTS) if (!firstSeen.has(s.site)) firstSeen.set(s.site, s.year);
  return [...list]
    .sort((a, b) => Number(a.laterCapture) - Number(b.laterCapture) || firstSeen.get(b.site)! - firstSeen.get(a.site)!)
    .slice(0, max);
}
export const pinsFor = (year: number) => SNAPSHOTS.filter((s) => s.year === year && s.kind === 'crypto');

/** The page as it should load inside our frame: `if_` = iframe mode (archive-rewritten assets, no toolbar). */
export const frameUrl = (s: Snapshot) => `https://web.archive.org/web/${s.timestamp}if_/${s.original}`;

export function formatTimestamp(ts: string) {
  const d = new Date(Date.UTC(+ts.slice(0, 4), +ts.slice(4, 6) - 1, +ts.slice(6, 8)));
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatSpeed(kbps: number) {
  if (kbps >= 1000) return `${(kbps / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} Mbps`;
  return `${kbps} kbps`;
}

export const BOUNTY_URL = 'https://poidh.xyz/base/bounty/1585';
export const REPO_URL = 'https://github.com/webski101/eialy';
