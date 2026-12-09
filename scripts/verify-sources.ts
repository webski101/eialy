/** Checks that every sourceUrl in eras.src.ts resolves with HTTP 2xx/3xx. Writes scripts/bad-sources.json. */
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPEEDS, PAGE_WEIGHT, BROWSERS, FACTS } from './eras.src.ts';

const urls = [...new Set([...SPEEDS, ...PAGE_WEIGHT, ...BROWSERS, ...FACTS].map((x) => x.sourceUrl))];
const bad: string[] = [];
for (const u of urls) {
  let status = 0;
  for (let a = 0; a < 3 && !status; a++) {
    try {
      const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'eialy-source-check/1.0' } });
      status = r.status;
    } catch {
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  const ok = status >= 200 && status < 400;
  console.log(`${ok ? 'OK ' : 'BAD'} ${status} ${u}`);
  if (!ok) bad.push(u);
}
writeFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'bad-sources.json'), JSON.stringify(bad, null, 1) + '\n');
console.log(`${urls.length - bad.length}/${urls.length} sources OK`);
