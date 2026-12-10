/**
 * Audits every capture in src/data/snapshots.json: fetches the raw archived page
 * (`id_` mode) and prints status, size, visible-text length and <title>, so parked
 * domains and empty JS shells can be spotted and listed in scripts/excluded-captures.json.
 *
 *   npx tsx scripts/audit-captures.ts > audit.tsv
 *
 * Runs one request at a time with a pause between them: the Wayback Machine answers
 * bursts with 429 Too Many Requests.
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

type Snap = { year: number; site: string; label: string; timestamp: string; original: string }
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const snaps: Snap[] = JSON.parse(readFileSync(resolve(ROOT, 'src/data/snapshots.json'), 'utf8'))
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const unique = new Map<string, Snap>()
for (const s of snaps) if (!unique.has(`${s.timestamp} ${s.original}`)) unique.set(`${s.timestamp} ${s.original}`, s)

console.log(['site', 'label', 'timestamp', 'status', 'htmlLen', 'textLen', 'title'].join('\t'))
for (const s of unique.values()) {
  const url = `https://web.archive.org/web/${s.timestamp}id_/${s.original}`
  let row = ['ERR', '0', '0', '']
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(40_000), redirect: 'follow' })
      const html = await res.text()
      if (res.status === 429) {
        await sleep(20_000 * (attempt + 1))
        continue
      }
      const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 70)
      const text = html
        .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      row = [String(res.status), String(html.length), String(text.length), title]
      break
    } catch (e) {
      row = ['ERR', '0', '0', (e as Error).name]
      await sleep(5000)
    }
  }
  console.log([s.site, s.label, s.timestamp, ...row].join('\t'))
  await sleep(1500)
}
