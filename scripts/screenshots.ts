/**
 * Captures README screenshots and the 1200×630 claim image from a live deployment.
 * Pages load from the Wayback Machine, so this needs a machine that can reach archive.org
 * (it runs in .github/workflows/screenshots.yml).
 *
 *   npm i --no-save playwright && npx playwright install chromium
 *   BASE=https://eialy.vercel.app npx tsx scripts/screenshots.ts
 */
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'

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
for (const s of shots) {
  const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: 1 })
  // T1 mode skips the simulated modem wait; the archived page still has to load for real.
  await page.addInitScript(() => localStorage.setItem('eialy:t1', '1'))
  await page.goto(`${BASE}/?y=${s.year}`, { waitUntil: 'domcontentloaded' })
  try {
    await page.waitForFunction(() => document.querySelector('.status-main')?.textContent?.includes('Done'), null, { timeout: 90_000 })
    await page.waitForTimeout(4000) // let images inside the archived page settle
  } catch {
    failed++
    console.warn(`! ${s.year}: archived page did not finish loading in time`)
  }
  await page.screenshot({ path: s.out })
  console.log(`wrote ${s.out}`)
  await page.close()
}
await browser.close()
if (failed === shots.length) process.exit(1)
