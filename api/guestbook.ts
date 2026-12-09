/**
 * The free, unsigned guestbook: a Vercel Function backed by Vercel Blob.
 *
 *   GET  /api/guestbook  → { entries: Entry[] }  (newest 50)
 *   POST /api/guestbook  { name, message, homepage? } → { entry }
 *
 * Every entry is a small JSON blob. Its pathname begins with an inverted
 * timestamp, so the store's lexicographic listing is newest-first and
 * `list({ limit: 50 })` returns the latest 50 entries without scanning.
 */
import { list, put } from '@vercel/blob'

type Entry = { id: string; name: string; message: string; homepage?: string; year?: number; at: string }

const PREFIX = 'guestbook/'
const MAX_NAME = 40
const MAX_MESSAGE = 280
const COOLDOWN_MS = 30_000
const recent = new Map<string, number>() // best-effort, per-instance rate limit

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } })

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max) : ''

export async function GET() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ entries: [], configured: false })
  const { blobs } = await list({ prefix: PREFIX, limit: 50 })
  const entries = (
    await Promise.all(
      blobs.map(async (b) => {
        try {
          const r = await fetch(b.url)
          return r.ok ? ((await r.json()) as Entry) : null
        } catch {
          return null
        }
      }),
    )
  ).filter((e): e is Entry => !!e)
  return json({ entries, configured: true }, 200, { 'cache-control': 'public, s-maxage=5, stale-while-revalidate=30' })
}

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ error: 'Guestbook storage is not configured.' }, 503)
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'
  const last = recent.get(ip) ?? 0
  if (Date.now() - last < COOLDOWN_MS) return json({ error: 'Whoa there, speedy! Wait 30 seconds between signatures.' }, 429)

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Bad request.' }, 400)
  }
  if (clean(body.website, 100)) return json({ error: 'Bad request.' }, 400) // honeypot field
  const name = clean(body.name, MAX_NAME)
  const message = clean(body.message, MAX_MESSAGE)
  let homepage = clean(body.homepage, 200)
  if (!name || !message) return json({ error: 'Please fill in your name and a message.' }, 400)
  if (homepage) {
    try {
      const u = new URL(/^https?:\/\//i.test(homepage) ? homepage : `https://${homepage}`)
      homepage = u.protocol === 'http:' || u.protocol === 'https:' ? u.href : ''
    } catch {
      homepage = ''
    }
  }
  const yearNum = Number(body.year)
  const now = Date.now()
  const id = `${String(9_999_999_999_999 - now).padStart(13, '0')}-${Math.random().toString(36).slice(2, 8)}`
  const entry: Entry = {
    id,
    name,
    message,
    ...(homepage ? { homepage } : {}),
    ...(Number.isInteger(yearNum) && yearNum >= 1991 && yearNum <= 2026 ? { year: yearNum } : {}),
    at: new Date(now).toISOString(),
  }
  await put(`${PREFIX}${id}.json`, JSON.stringify(entry), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
  })
  recent.set(ip, now)
  if (recent.size > 5000) recent.clear()
  return json({ entry }, 201)
}
