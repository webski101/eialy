/**
 * Captures README screenshots and the 1200×630 claim image from a live deployment.
 * Pages load from the Wayback Machine, so this needs a machine that can reach archive.org
 * (it runs in .github/workflows/screenshots.yml).
 *
 *   npm i --no-save playwright && npx playwright install chromium
 *   BASE=https://eialy.vercel.app npx tsx scripts/screenshots.ts
 */
import { createRequire } from 'node:module'
import { existsSync, mkdirSync } from 'node:fs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const BASE = (process.env.BASE ?? 'https://eialy.vercel.app').replace(/\/$/, '')

type Shot = { year: number; width: number; height: number; out: string }
const shots: Shot[] = [
  ...[1992, 1996, 1999, 2005, 2010, 2016, 2024].map((year) => ({ year, width: 1366, height: 800, out: `docs/screenshots/${year}.png` })),
  { year: 2005, width: 1200, height: 630, out: 'docs/claim-2005.png' },
]

mkdirSync('docs/screenshots', { recursive: true })
const browser = await chromium.launch()
let failed = 0
/** Visible text inside the archived page's frame, or 0 if it has not rendered (blank, 429, still loading). */
async function archivedTextLength(page: any): Promise<number> {
  const frame = page.frames().find((f: any) => f.url().includes('web.archive.org/web/'))
  if (!frame) return 0
  try {
    return await frame.evaluate(() => (document.body?.innerText ?? '').trim().length)
  } catch {
    return 0
  }
}

for (const s of shots) {
  const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: 1 })
  // T1 mode skips the simulated modem wait; the archived page still has to load for real.
  await page.addInitScript(() => localStorage.setItem('eialy:t1', '1'))
  let ok = false
  for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
    await page.goto(`${BASE}/?y=${s.year}`, { waitUntil: 'domcontentloaded' })
    try {
      await page.waitForFunction(() => document.querySelector('.status-main')?.textContent?.includes('Done'), null, { timeout: 90_000 })
      await page.waitForTimeout(5000) // let images inside the archived page settle
      ok = (await archivedTextLength(page)) > 40
    } catch {
      ok = false
    }
    if (!ok) {
      console.warn(`! ${s.year} (${s.out}): archived page blank or slow, attempt ${attempt}`)
      await page.waitForTimeout(15_000 * attempt) // the archive rate-limits bursts
    }
  }
  if (ok || !existsSync(s.out)) {
    await page.screenshot({ path: s.out })
    console.log(`wrote ${s.out}${ok ? '' : ' (archived page did not render)'}`)
  } else {
    console.log(`kept the existing ${s.out}: archived page did not render`)
  }
  if (!ok) failed++
  await page.close()
  await new Promise((r) => setTimeout(r, 3000))
}
await browser.close()
if (failed === shots.length) process.exit(1)
