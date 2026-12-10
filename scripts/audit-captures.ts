/**
 * Audits every capture in src/data/snapshots.json: fetches the raw archived page
 * (`id_` mode) and records status, size, visible-text length and <title> in
 * scripts/capture-audit.tsv, so parked domains and empty JS shells can be spotted
 * and listed in scripts/excluded-captures.json.
 *
 *   npx tsx scripts/audit-captures.ts            # resumes: skips captures already in the report
 *   npx tsx scripts/audit-captures.ts --fresh    # start over
 *
 * Runs slowly on purpose (two requests at a time, with pauses): the Wayback Machine
 * answers bursts with 429 Too Many Requests.
 */
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

type Snap = { year: number; site: string; label: string; timestamp: string; original: string }
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = resolve(ROOT, 'scripts/capture-audit.tsv')
const HEADER = ['site', 'label', 'timestamp', 'status', 'htmlLen', 'textLen', 'title'].join('\t')
const snaps: Snap[] = JSON.parse(readFileSync(resolve(ROOT, 'src/data/snapshots.json'), 'utf8'))
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

if (process.argv.includes('--fresh') || !existsSync(OUT)) writeFileSync(OUT, HEADER + '\n')
// Rows that got a real answer are kept; errors and rate-limit rows are retried.
const done = new Set(
  readFileSync(OUT, 'utf8')
    .split('\n')
    .slice(1)
    .map((l) => l.split('\t'))
    .filter((c) => c.length >= 4 && c[3] !== 'ERR' && c[3] !== '429')
    .map((c) => `${c[0]} ${c[2]}`),
)

const unique = new Map<string, Snap>()
for (const s of snaps) {
  const key = `${s.site} ${s.timestamp}`
  if (!done.has(key) && !unique.has(key)) unique.set(key, s)
}
const queue = [...unique.values()]
console.log(`${done.size} already audited, ${queue.length} to go`)

async function audit(s: Snap): Promise<string[]> {
  const url = `https://web.archive.org/web/${s.timestamp}id_/${s.original}`
  let row = ['ERR', '0', '0', '']
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(25_000), redirect: 'follow' })
      const html = await res.text()
      if (res.status === 429) {
        row = ['429', '0', '0', '']
        await sleep(15_000 * (attempt + 1))
        continue
      }
      const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 70)
      const text = html
        .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      return [String(res.status), String(html.length), String(text.length), title]
    } catch (e) {
      row = ['ERR', '0', '0', (e as Error).name]
      await sleep(3000)
    }
  }
  return row
}

async function worker() {
  for (let s = queue.shift(); s; s = queue.shift()) {
    const row = await audit(s)
    appendFileSync(OUT, [s.site, s.label, s.timestamp, ...row].join('\t') + '\n')
    await sleep(1000)
  }
}
await Promise.all([worker(), worker()])

// Rewrite the report sorted, keeping only the latest row per capture.
const rows = new Map<string, string>()
for (const line of readFileSync(OUT, 'utf8').split('\n').slice(1)) {
  const c = line.split('\t')
  if (c.length >= 4) rows.set(`${c[0]} ${c[2]}`, line)
}
writeFileSync(OUT, [HEADER, ...[...rows.values()].sort()].join('\n') + '\n')
console.log(`wrote ${rows.size} rows to ${OUT}`)
