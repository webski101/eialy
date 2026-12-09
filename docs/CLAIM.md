# poidh bounty #1585 claim: eialy

**One-line pitch:** eialy is an internet time machine with a single dial: turn it from 1991 to 2026 and the whole site reboots into that year's desktop, sounds and modem speed, then loads real Wayback Machine copies of that year's top sites.

- **Live:** https://eialy.vercel.app
- **Repo (MIT):** https://github.com/webski101/eialy
- **Bounty:** https://poidh.xyz/base/bounty/1585
- **Claim image (XP era, 1200×630):** `docs/claim-2005.png`

## What makes it different

1. **Every page is real and every item is sourced.** Snapshots come from the Wayback CDX API (`scripts/resolve.ts`), and each timestamp is a capture the archive actually returned; nothing is invented. Sites without a capture are dropped. Every fact links to its source, and [/sources](https://eialy.vercel.app/sources) lists everything by year.
2. **The whole machine changes era, not just a skin.** There are seven eras, each with its own desktop (98.css, XP.css, 7.css and hand-written CSS), cursor, fonts, boot screen and colour depth. SVG filters reduce the archived page to a 4-grey terminal, the 216-colour web-safe palette, or 15-bit colour at 56k.
3. **You feel the bandwidth.** Pages are throttled to the era's real speed (9.6 kbps up to fibre) and reveal top to bottom with `Opening page… 12% of 48K`. Dial-up years first play a modem handshake synthesized live with the Web Audio API: dial tone, DTMF, answer tone, V.8 warble and training noise. Impatient visitors can use **T1 mode**.
4. **Crypto chapter in the same pipeline.** Pins for the Bitcoin whitepaper, bitcointalk, Ethereum, CryptoKitties, CryptoPunks/BAYC, Base and finally **poidh.xyz** all come from the same CDX resolver as everything else.
5. **Shareable.** The **Internet ID card** turns the year you got online into a PNG showing your browser, speed, top site and that year's meme. A **1999-style guestbook** can be signed for free (Vercel Blob). A **Base** contract (`contracts/Guestbook.sol`, tested) adds on-chain signing and a hit counter once it is deployed.
6. **No borrowed assets.** No proprietary logos, icons or sound files are used. Icons, cursors and the boot art are original SVG/CSS, and every sound is generated at runtime.

Best viewed in Netscape 4.0 · built for poidh bounty #1585
