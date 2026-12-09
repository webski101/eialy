/**
 * Renders the Open Graph card (public/og.png, 1200×630) from scripts/og/og.html
 * using Playwright + 98.css. Playwright is not a project dependency; install it
 * (`npm i -D playwright && npx playwright install chromium`) before running:
 *   npx tsx scripts/og.ts
 */
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.goto(pathToFileURL(path.join(root, 'scripts/og/og.html')).href)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: path.join(root, 'public/og.png') })
await browser.close()
console.log('wrote public/og.png')
