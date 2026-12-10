/**
 * scripts/resolve.ts — find REAL Wayback Machine snapshots for every era site.
 *
 *   npx tsx scripts/resolve.ts
 *
 * For each site we ask the Wayback CDX API for the first 200-OK capture of every year in
 * its range. That is the per-year query
 *   https://web.archive.org/cdx/search/cdx?url={url}&from={year}&to={year}&output=json&filter=statuscode:200&limit=1
 * batched into one request per site with `collapse=timestamp:4` (one row per year), which
 * keeps us well under the CDX rate limit. Sites with no capture in a year are dropped for
 * that year. Timestamps are never invented: every row below came back from the CDX API.
 *
 * Output: src/data/snapshots.json  — [{ year, site, label, timestamp, archiveUrl, note, kind }]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITES, type SiteSpec } from './sites.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'src/data/snapshots.json');
/** Raw CDX answers per site, so an interrupted run resumes where it stopped (delete to re-query). */
const CACHE = resolve(ROOT, 'scripts/.cdx-cache.json');
const EXCLUDED = resolve(ROOT, 'scripts/excluded-captures.json');
type CompactRow = [year: number, timestamp: string, original: string, laterCapture: 0 | 1];
const rawCache: Record<string, Snapshot[] | CompactRow[]> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
const cacheKey = (s: SiteSpec) => `${s.url}|${s.years[0]}-${s.years[1]}|${s.earliest ? 'e' : ''}`;
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 1);
const PAUSE_MS = Number(process.env.PAUSE_MS ?? 1500);
/** --cache-only: write snapshots.json from already-cached CDX answers, skip everything else (offline dev). */
const CACHE_ONLY = process.argv.includes('--cache-only');

export interface Snapshot {
  year: number;
  site: string;
  label: string;
  timestamp: string;
  archiveUrl: string;
  original: string;
  note: string;
  kind: 'site' | 'crypto';
  /** true when the capture is the earliest surviving one after `year`, not from `year` itself */
  laterCapture: boolean;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Row = { timestamp: string; original: string };

async function cdx(url: string, from?: number, to?: number, opts: { limit?: number; collapseYear?: boolean; attempts?: number; timeoutMs?: number } = {}): Promise<Row[]> {
  const q = new URL('https://web.archive.org/cdx/search/cdx');
  q.searchParams.set('url', url);
  if (from) q.searchParams.set('from', String(from));
  if (to) q.searchParams.set('to', String(to));
  q.searchParams.set('output', 'json');
  q.searchParams.set('filter', 'statuscode:200');
  if (opts.collapseYear) q.searchParams.set('collapse', 'timestamp:4');
  else q.searchParams.set('limit', String(opts.limit ?? 1));
  const attempts = opts.attempts ?? 5;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch(q, { signal: AbortSignal.timeout(opts.timeoutMs ?? 60_000), headers: { 'User-Agent': 'eialy-resolver/1.0 (open-source nostalgia project)' } });
      if (res.status === 429) {
        await res.body?.cancel();
        const wait = 60_000 * attempt;
        console.warn(`  429 rate-limited; cooling down ${wait / 1000}s`);
        await sleep(wait);
        continue;
      }
      if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
      const text = (await res.text()).trim();
      if (!text) return [];
      const rows = JSON.parse(text) as string[][];
      if (rows.length < 2) return [];
      const [header, ...data] = rows;
      return data.map((row) => ({ timestamp: row[header.indexOf('timestamp')], original: row[header.indexOf('original')] }));
    } catch (err) {
      if (attempt === attempts) break;
      const wait = 4000 * attempt;
      console.warn(`  retry ${attempt} for ${url} ${from ?? ''}: ${(err as Error).message}; waiting ${wait}ms`);
      await sleep(wait);
    }
  }
  throw new Error(`CDX failed for ${url} ${from ?? ''} after ${attempts} attempts — refusing to write partial data`);
}

function toSnapshot(spec: SiteSpec, year: number, hit: Row, laterCapture: boolean): Snapshot {
  let note = spec.note ?? '';
  if (laterCapture) note = `${note}${note ? ' ' : ''}Earliest surviving capture (${hit.timestamp.slice(0, 4)}).`.trim();
  return {
    year,
    site: spec.url,
    label: spec.label,
    timestamp: hit.timestamp,
    archiveUrl: `https://web.archive.org/web/${hit.timestamp}/${hit.original}`,
    original: hit.original,
    note,
    kind: spec.kind ?? 'site',
    laterCapture,
  };
}

async function resolveSite(spec: SiteSpec): Promise<Snapshot[]> {
  const [from, to] = [spec.years[0], Math.min(spec.years[1], 2026)];
  let byYear: Map<number, Row>;
  try {
    const rows = await cdx(spec.url, from, to, { collapseYear: true, attempts: 2, timeoutMs: 45_000 });
    byYear = new Map(rows.map((r) => [Number(r.timestamp.slice(0, 4)), r]));
  } catch {
    // Very large sites can time out on a multi-year scan: fall back to the plain per-year query.
    console.warn(`  ${spec.url}: batched query failed, querying year by year`);
    byYear = new Map();
    for (let y = from; y <= to; y++) {
      const [hit] = await cdx(spec.url, y, y);
      if (hit) byYear.set(y, hit);
      await sleep(PAUSE_MS);
    }
  }
  const out: Snapshot[] = [];
  let earliest: Row | undefined;
  for (let year = from; year <= to; year++) {
    const hit = byYear.get(year);
    if (hit) {
      out.push(toSnapshot(spec, year, hit, false));
    } else if (spec.earliest) {
      // No capture in this year (e.g. before the Wayback Machine existed): use the earliest later capture.
      if (earliest === undefined) earliest = (await cdx(spec.url, year))[0];
      if (earliest && Number(earliest.timestamp.slice(0, 4)) > year) out.push(toSnapshot(spec, year, earliest, true));
    }
  }
  return out;
}

/** The cache may hold compact rows ([year, timestamp, original, later]) exported from another machine. */
function loadCache(): Record<string, Snapshot[]> {
  const out: Record<string, Snapshot[]> = {};
  for (const [key, rows] of Object.entries(rawCache)) {
    const spec = SITES.find((s) => cacheKey(s) === key);
    if (!spec) continue;
    out[key] = rows.map((r) =>
      Array.isArray(r) ? toSnapshot(spec, r[0], { timestamp: r[1], original: r[2] }, r[3] === 1) : r,
    );
  }
  return out;
}
const cache = loadCache();

async function main() {
  const jobs = [...SITES];
  console.log(`Resolving ${jobs.length} sites against the CDX API…`);
  const results: Snapshot[] = [];
  let i = 0;
  let done = 0;
  async function worker() {
    while (i < jobs.length) {
      const spec = jobs[i++];
      const key = cacheKey(spec);
      const cached = cache[key];
      if (!cached && CACHE_ONLY) { done++; continue; }
      const snaps = cached ?? (await resolveSite(spec));
      if (!cached) {
        cache[key] = snaps;
        writeFileSync(CACHE, JSON.stringify(cache));
      }
      done++;
      results.push(...snaps);
      console.log(`[${done}/${jobs.length}] ${spec.url} → ${snaps.length} years: ${snaps.map((s) => s.timestamp.slice(0, 8)).join(' ') || 'none (dropped)'}`);
      if (!cached) await sleep(PAUSE_MS);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const order = new Map(SITES.map((s, idx) => [s.url, idx]));
  // labels/notes may have been edited since caching: refresh them from SITES
  const bySite = new Map(SITES.map((x) => [x.url, x]));
  for (const r of results) {
    const spec = bySite.get(r.site)!;
    r.label = spec.label;
    r.kind = spec.kind ?? 'site';
    const base = spec.note ?? '';
    r.note = r.laterCapture ? `${base}${base ? ' ' : ''}Earliest surviving capture (${r.timestamp.slice(0, 4)}).` : base;
  }
  // Captures that exist but are not the site itself (parked domain, empty JS shell, error page)
  // are listed with a reason in scripts/excluded-captures.json, found by scripts/audit-captures.ts.
  const excluded: { site: string; timestamp: string; reason: string }[] = existsSync(EXCLUDED)
    ? JSON.parse(readFileSync(EXCLUDED, 'utf8'))
    : [];
  const drop = new Set(excluded.map((e) => `${e.site}|${e.timestamp}`));
  const kept = results.filter((r) => !drop.has(`${r.site}|${r.timestamp}`));
  if (kept.length < results.length) console.log(`Excluded ${results.length - kept.length} placeholder captures (see ${EXCLUDED})`);
  kept.sort((a, b) => a.year - b.year || order.get(a.site)! - order.get(b.site)!);
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(kept, null, 1) + '\n');
  console.log(`Wrote ${kept.length} snapshots to ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
