/**
 * The site list that scripts/resolve.ts turns into real Wayback Machine snapshots.
 *
 * Every entry is queried against the Wayback CDX API once per year in `years`.
 * If a year has no capture the entry is dropped for that year — no timestamps are invented.
 *
 * `earliest: true` is only used for the pre-1996 "Text Web" era: the Wayback Machine
 * did not start crawling until 1996, so for 1991–1995 we show the earliest surviving
 * capture of pages that preserve the original content, and say so in `note`.
 */
export interface SiteSpec {
  url: string;
  label: string;
  years: [number, number];
  note?: string;
  kind?: 'site' | 'crypto';
  earliest?: boolean;
}

export const SITES: SiteSpec[] = [
  // ── 1991–93 "Text Web" (+1994–95 for pages the crawler never saw live) ──
  {
    url: 'info.cern.ch/hypertext/WWW/TheProject.html',
    label: 'CERN: The WWW Project',
    years: [1991, 1993],
    earliest: true,
    note: 'The first website, as preserved by CERN. The Wayback Machine began crawling in 1996, so this is its earliest surviving capture.',
  },
  {
    url: 'www.w3.org/History/19921103-hypertext/hypertext/WWW/TheProject.html',
    label: 'WWW Project (Nov 1992 copy)',
    years: [1991, 1993],
    earliest: true,
    note: 'W3C’s archived copy of the CERN project page as of 3 Nov 1992; earliest Wayback capture of that copy.',
  },
  {
    url: 'info.cern.ch',
    label: 'info.cern.ch',
    years: [1991, 1993],
    earliest: true,
    note: 'Home of the first web server. Earliest Wayback capture.',
  },
  {
    url: 'www.ncsa.uiuc.edu/SDG/Software/Mosaic/NCSAMosaicHome.html',
    label: 'NCSA Mosaic',
    years: [1993, 1995],
    earliest: true,
    note: 'Mosaic (1993) made the web graphical. Earliest Wayback capture of its home page.',
  },
  {
    url: 'www.ncsa.uiuc.edu/SDG/Software/Mosaic/Docs/whats-new.html',
    label: "What's New (NCSA)",
    years: [1993, 1995],
    earliest: true,
    note: 'The web’s first “what’s new” directory. Earliest Wayback capture.',
  },

  // ── 1994–97 "Homestead" ──
  { url: 'yahoo.com', label: 'Yahoo!', years: [1994, 2007], earliest: true, note: 'Founded 1994 as “Jerry and David’s Guide to the World Wide Web”.' },
  { url: 'geocities.com', label: 'GeoCities', years: [1994, 2009], earliest: true, note: 'Free homesteads in themed “neighborhoods”. Shut down in 2009.' },
  { url: 'home.netscape.com', label: 'Netscape', years: [1994, 2001], earliest: true },
  { url: 'altavista.digital.com', label: 'AltaVista', years: [1996, 1998] },
  { url: 'hotmail.com', label: 'Hotmail', years: [1996, 2000] },
  { url: 'whitehouse.gov', label: 'The White House', years: [1995, 1997], earliest: true, note: 'One of the first government home pages (launched 1994).' },
  { url: 'amazon.com', label: 'Amazon', years: [1995, 2001], earliest: true, note: '“Earth’s Biggest Bookstore.”' },
  { url: 'spacejam.com', label: 'Space Jam', years: [1996, 1997] },

  // ── 1998–2001 "56k" ──
  { url: 'google.com', label: 'Google', years: [1998, 2026] },
  { url: 'ebay.com', label: 'eBay', years: [1997, 2004] },
  { url: 'napster.com', label: 'Napster', years: [1999, 2001] },
  { url: 'aol.com', label: 'AOL', years: [1997, 2002] },
  { url: 'ask.com', label: 'Ask Jeeves', years: [1999, 2002] },
  { url: 'hampsterdance.com', label: 'Hampster Dance', years: [1998, 2000] },

  // ── 2002–2007 "Web 2.0" ──
  { url: 'myspace.com', label: 'MySpace', years: [2003, 2009] },
  { url: 'youtube.com', label: 'YouTube', years: [2005, 2026] },
  { url: 'en.wikipedia.org', label: 'Wikipedia', years: [2002, 2026] },
  { url: 'thefacebook.com', label: 'thefacebook', years: [2004, 2005] },
  { url: 'facebook.com', label: 'Facebook', years: [2006, 2015] },
  { url: 'digg.com', label: 'Digg', years: [2005, 2010] },
  { url: 'flickr.com', label: 'Flickr', years: [2004, 2008] },
  { url: 'friendster.com', label: 'Friendster', years: [2002, 2004] },
  { url: 'del.icio.us', label: 'del.icio.us', years: [2004, 2007] },

  // ── 2008–2012 "Aero & Apps" ──
  { url: 'twitter.com', label: 'Twitter', years: [2007, 2022] },
  { url: 'reddit.com', label: 'reddit', years: [2006, 2026] },
  { url: 'tumblr.com', label: 'Tumblr', years: [2007, 2015] },
  { url: 'instagram.com', label: 'Instagram', years: [2010, 2019] },

  // ── 2013–2019 "Flat & Feeds" ──
  { url: 'vine.co', label: 'Vine', years: [2013, 2016] },
  { url: 'snapchat.com', label: 'Snapchat', years: [2012, 2019] },
  { url: 'musical.ly', label: 'musical.ly', years: [2015, 2017] },
  { url: 'tiktok.com', label: 'TikTok', years: [2018, 2026] },
  { url: 'twitch.tv', label: 'Twitch', years: [2013, 2019] },

  // ── 2020–2026 "Now" ──
  { url: 'zoom.us', label: 'Zoom', years: [2020, 2021] },
  { url: 'chat.openai.com', label: 'ChatGPT', years: [2022, 2024] },
  { url: 'chatgpt.com', label: 'ChatGPT', years: [2025, 2026] },
  { url: 'claude.ai', label: 'Claude', years: [2023, 2026] },
  { url: 'x.com', label: 'X', years: [2023, 2026] },

  // ── Crypto chapter ──
  { url: 'bitcoin.org/bitcoin.pdf', label: 'Bitcoin whitepaper', years: [2008, 2010], kind: 'crypto', earliest: true, note: '“Bitcoin: A Peer-to-Peer Electronic Cash System” by Satoshi Nakamoto, 31 Oct 2008.' },
  { url: 'bitcoin.org', label: 'bitcoin.org', years: [2009, 2012], kind: 'crypto' },
  { url: 'bitcoin.org/smf/', label: 'Bitcoin Forum (bitcointalk)', years: [2009, 2010], kind: 'crypto', earliest: true, note: 'The forum started at bitcoin.org/smf in Nov 2009 before moving to bitcointalk.org.' },
  { url: 'bitcointalk.org', label: 'bitcointalk.org', years: [2010, 2013], kind: 'crypto' },
  { url: 'ethereum.org', label: 'Ethereum', years: [2014, 2016], kind: 'crypto' },
  { url: 'cryptokitties.co', label: 'CryptoKitties', years: [2017, 2018], kind: 'crypto', note: 'The game that clogged Ethereum in Dec 2017.' },
  { url: 'larvalabs.com/cryptopunks', label: 'CryptoPunks', years: [2017, 2021], kind: 'crypto' },
  { url: 'opensea.io', label: 'OpenSea', years: [2018, 2026], kind: 'crypto', note: 'NFT summer 2021 ran through here.' },
  { url: 'boredapeyachtclub.com', label: 'Bored Ape Yacht Club', years: [2021, 2022], kind: 'crypto' },
  { url: 'base.org', label: 'Base', years: [2023, 2026], kind: 'crypto' },
  { url: 'poidh.xyz', label: 'poidh — pics or it didn’t happen', years: [2024, 2026], kind: 'crypto', earliest: true, note: 'The final stop: on-chain bounties. This app was built for poidh bounty #1585.' },
];
