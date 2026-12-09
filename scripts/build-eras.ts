/** Writes src/data/eras.json from scripts/eras.src.ts. Pass --verified=path to drop facts whose source did not resolve. */
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ERAS, SPEEDS, PAGE_WEIGHT, BROWSERS, FACTS } from './eras.src.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const badFile = resolve(ROOT, 'scripts/bad-sources.json');
const bad: string[] = existsSync(badFile) ? JSON.parse(readFileSync(badFile, 'utf8')) : [];
const facts = FACTS.filter((f) => !bad.includes(f.sourceUrl));
if (bad.length) console.log(`Dropping ${FACTS.length - facts.length} facts with unresolvable sources`);
writeFileSync(resolve(ROOT, 'src/data/eras.json'), JSON.stringify({ eras: ERAS, speeds: SPEEDS, pageWeight: PAGE_WEIGHT, browsers: BROWSERS, facts }, null, 1) + '\n');
console.log(`Wrote eras.json with ${facts.length} facts`);
