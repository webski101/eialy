# eialy: dial up the internet, 1991 → 2026

**eialy** is an internet nostalgia machine. One year dial at the bottom of the screen runs from 1991 to 2026. When you turn it, the whole site reboots into that year: the desktop chrome, fonts, cursor, sounds, colour depth and connection speed all change. An era-styled browser window then loads **real archived copies** of that year's top sites from the Internet Archive's Wayback Machine, at that year's modem speed.

Built for **[poidh bounty #1585](https://poidh.xyz/base/bounty/1585)**.

> Best viewed in Netscape 4.0 · built for [poidh bounty #1585](https://poidh.xyz/base/bounty/1585)

![eialy in 2005 (Web 2.0 era)](docs/screenshots/2005.png)

| 1992 · Text Web | 1996 · Homestead | 1999 · 56k |
|---|---|---|
| ![1992](docs/screenshots/1992.png) | ![1996](docs/screenshots/1996.png) | ![1999](docs/screenshots/1999.png) |
| **2010 · Aero & Apps** | **2016 · Flat & Feeds** | **2024 · Now** |
| ![2010](docs/screenshots/2010.png) | ![2016](docs/screenshots/2016.png) | ![2024](docs/screenshots/2024.png) |

## What it does

- **Year dial (1991–2026).** Drag it, scroll it, or use ← → / Home / End. It snaps to each year, and on mobile it becomes a horizontal scroller. The URL keeps the year (`?y=1999`), so any year can be shared as a link.
- **Seven eras, seven operating-system moods**, each with original CSS and SVG art:

  | Years | Era | Look | Speed |
  |---|---|---|---|
  | 1991–93 | Text Web | green phosphor terminal | 9.6–14.4 kbps |
  | 1994–97 | Homestead | Win 3.1/95 grey, starfield, under-construction banner, hit counter | 28.8–33.6 kbps |
  | 1998–2001 | 56k | [98.css](https://github.com/jdan/98.css) | 56 kbps |
  | 2002–07 | Web 2.0 | [XP.css](https://github.com/botoxparty/XP.css) | DSL |
  | 2008–12 | Aero & Apps | [7.css](https://github.com/khang-nd/7.css) | broadband |
  | 2013–19 | Flat & Feeds | flat, coral | 4G / cable |
  | 2020–26 | Now | dark glass, dock | fibre / 5G |

- **Reboots between eras.** Crossing into a new era plays a boot screen ("Starting eialy 95…"). Moving within an era gives a CRT flicker.
- **Colour depth.** The archived page is passed through SVG filters: 4-level greyscale for the text web, the 216-colour web-safe palette for the Homestead era, and 15-bit colour at 56k.
- **Speed simulation.** Each page is throttled to its era's real connection speed. The page reveals top to bottom in steps while the status bar counts `Opening page… 12% of 48K`. A **T1 mode** button skips the wait.
- **Sound, all synthesized live with the Web Audio API.** There's a full modem handshake (dial tone, DTMF, ringback, answer tone, V.8 warble, training noise), plus clicks and per-era startup chimes. Sound starts **muted**; use the speaker button in the taskbar to turn it on. No sound files are shipped.
- **Each year's desktop** shows 3–6 site icons for that year and a **facts sidebar** with connection, browser, page weight, milestones and memes. Every entry links to its source.
- **Crypto chapter.** Sticky-note pins mark the Bitcoin whitepaper (2008), bitcointalk (2009–10), Ethereum (2015), CryptoKitties (2017), CryptoPunks and Bored Apes (NFT summer 2021), Base, and the final stop, **poidh.xyz**. They come from the same CDX resolver as everything else.
- **Internet ID card.** Pick the year you first got online and get a shareable PNG with your browser, speed, top site and that year's meme.
- **[/guestbook](https://eialy.vercel.app/guestbook)** is a 1999-style guestbook. It can be signed for free (entries stored in Vercel Blob, newest 50 shown). There is also an optional on-chain panel for **Base**: [`contracts/Guestbook.sol`](contracts/Guestbook.sol), where `sign(string)` emits `Signed`, `recent(50)` reads the latest entries and `count()` is the on-chain hit counter. It uses viem + wagmi and turns on once `VITE_GUESTBOOK_ADDRESS` is set.
- **[/sources](https://eialy.vercel.app/sources)** is generated from the data files. It lists every snapshot (with its Wayback timestamp) and every fact (with its source URL), grouped by year.

## Authentic material, and where it comes from

Nothing on the desktops is invented. Every item comes from one of two generated data files.

### `src/data/snapshots.json`: Wayback Machine snapshots via the CDX API

`scripts/sites.ts` is the hand-written list of sites and the years each one is relevant. `scripts/resolve.ts` asks the [Wayback CDX API](https://github.com/internetarchive/wayback/tree/master/wayback-cdx-server) for real captures:

```
https://web.archive.org/cdx/search/cdx?url=<site>&from=<y1>&to=<y2>
    &output=json&fl=timestamp,original,statuscode
    &filter=statuscode:200&collapse=timestamp:4
```

`collapse=timestamp:4` returns the first successful capture of each year. If the batched query times out, the script falls back to one `limit=1` query per year. The rules:

- **No invented timestamps.** Every `timestamp` in the file is a capture the CDX API returned.
- **No snapshot, no site.** A site with no capture in a given year is dropped for that year.
- **Pre-1996 years.** The archive only began crawling in 1996, so 1991–95 pages such as CERN and NCSA Mosaic use the *earliest surviving* capture. Those are flagged `laterCapture: true`, and the UI says so ("Earliest surviving capture (1997)").

- **No placeholders.** A capture can be real and still be useless, for example a parked domain before a company bought it. `scripts/audit-captures.ts` fetches every capture and records its status, size, visible text and `<title>` in [`scripts/capture-audit.tsv`](scripts/capture-audit.tsv) (it runs in CI, see `.github/workflows/audit.yml`). Captures that turn out to be parked or empty go in [`scripts/excluded-captures.json`](scripts/excluded-captures.json), each with a reason, and the resolver drops them.

Each record has the form `{ year, site, label, timestamp, archiveUrl, original, note, kind, laterCapture }`.

```bash
npx tsx scripts/resolve.ts          # query CDX (polite: 1 request at a time, backs off on 429)
npx tsx scripts/resolve.ts --cache-only   # rebuild snapshots.json from scripts/.cdx-cache.json
npx tsx scripts/audit-captures.ts > scripts/capture-audit.tsv   # check every capture for parked/empty pages
```

### `src/data/eras.json`: facts, speeds, browsers and page weights

These are written by hand in `scripts/eras.src.ts`. Every fact carries a `sourceUrl`. `scripts/verify-sources.ts` fetches each one and writes any dead links to `scripts/bad-sources.json`. `scripts/build-eras.ts` drops those facts and writes `eras.json`.

```bash
npx tsx scripts/verify-sources.ts && npx tsx scripts/build-eras.ts
```

### Step 0: why live iframes, not screenshots

Before building anything, I tested whether archived pages can be embedded. The Wayback Machine's `id_` (raw) mode is blocked from framing by its Content-Security-Policy. Its **`if_` (iframe) mode** works: `https://web.archive.org/web/<timestamp>if_/<url>` serves the original page with assets rewritten through the archive and no toolbar, and it is allowed in an `<iframe>`. So eialy loads **live archived pages** inside a sandboxed iframe, with no top-level navigation. This means:

- visitors see the real page, with working links, served by the archive itself;
- there are no copied screenshots of third-party sites in this repo;
- every frame also has an "archive.org ↗" link and a "Wayback ‹date›" link to open the capture directly.

## Stack

- [Vite](https://vite.dev/) + React + TypeScript, with static output, deployed on [Vercel](https://vercel.com/).
- [98.css](https://github.com/jdan/98.css) by Jordan Scales, [XP.css](https://github.com/botoxparty/XP.css) by Adam Hammad and [7.css](https://github.com/khang-nd/7.css) by Khang Nguyen (all MIT). They are lazy-loaded so that only one is active at a time. The text, homestead, flat and now eras are plain hand-written CSS.
- Fonts: [VT323](https://fontsource.org/fonts/vt323) and [Inter](https://fontsource.org/fonts/inter) (OFL) via Fontsource.
- [html-to-image](https://github.com/bubkoo/html-to-image) for the ID-card PNG.
- No proprietary logos, icons or sound files are used. Site icons are generated SVG letter tiles, cursors are original SVGs, every sound is synthesized at runtime, and the "Bliss-like" hill is a CSS gradient.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173/?y=1999
npm run build      # tsc + vite build → dist/
```

The OG image (`public/og.png`, a 98-style dialog box that references bounty #1585) is rendered from `scripts/og/og.html`:

```bash
npx tsx scripts/og.ts   # needs Playwright available
```

### Guestbook contract

```bash
npx tsx scripts/compile-guestbook.ts            # solc-js → contracts/Guestbook.json + src/lib/guestbookAbi.ts
npm i --no-save ganache@7 && node contracts/Guestbook.test.mjs   # local EVM test
DEPLOYER_PRIVATE_KEY=0x... npx tsx scripts/deploy-guestbook.ts   # Base mainnet (--sepolia for testnet)
```

Then set `VITE_GUESTBOOK_ADDRESS` in the Vercel project and redeploy.

### Screenshots

`scripts/screenshots.ts` captures `docs/screenshots/*.png` and the 1200×630 claim image `docs/claim-2005.png` from the live site. The archived pages have to really load, so it runs in GitHub Actions (`.github/workflows/screenshots.yml`), which commits the images back.

## Credits

- Archived pages © their original owners, served by the [Internet Archive's Wayback Machine](https://web.archive.org/). Please [donate to the Internet Archive](https://archive.org/donate).
- 98.css, XP.css and 7.css: see above (MIT).
- Facts link to their sources, mostly Wikipedia (CC BY-SA).

## License

[MIT](LICENSE)

---

Built for [poidh bounty #1585](https://poidh.xyz/base/bounty/1585).
