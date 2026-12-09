// Vercel function: stores one copy of the kitchen, guarded by the SYNC_PASSWORD env var.
// Needs a Vercel Blob store connected to the project. Works with either kind of connection:
// the newer BLOB_STORE_ID + OIDC token, or the older BLOB_READ_WRITE_TOKEN,
// and with a public or private store.
import { put, get } from '@vercel/blob'
import crypto from 'node:crypto'

function passwordOk(given, expected) {
  const a = Buffer.from(String(given || ''))
  const b = Buffer.from(String(expected))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

const ACCESS_ORDER = ['private', 'public']

export default async function handler(req, res) {
  const expected = process.env.SYNC_PASSWORD
  if (!expected) return res.status(500).json({ error: 'SYNC_PASSWORD isn’t set in Vercel yet.' })
  if (!passwordOk(req.headers['x-sync-password'], expected)) {
    return res.status(401).json({ error: 'Wrong sync password.' })
  }

  // The file name is derived from the password, so its address can't be guessed.
  const key = crypto.createHash('sha256').update('openkitchen:' + expected).digest('hex').slice(0, 32)
  const pathname = `openkitchen/kitchen-${key}.json`

  const creds = {}
  const oidc = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN
  if (!process.env.BLOB_READ_WRITE_TOKEN && oidc && process.env.BLOB_STORE_ID) {
    creds.oidcToken = String(oidc)
    creds.storeId = process.env.BLOB_STORE_ID
  }

  try {
    if (req.method === 'GET') {
      let lastErr
      for (const access of ACCESS_ORDER) {
        try {
          const result = await get(pathname, { access, useCache: false, ...creds })
          if (!result) return res.status(200).json({ state: null })
          const text = await new Response(result.stream).text()
          return res.status(200).json({ state: JSON.parse(text) })
        } catch (err) {
          if (err?.name === 'BlobNotFoundError') return res.status(200).json({ state: null })
          lastErr = err
        }
      }
      throw lastErr
    }

    if (req.method === 'PUT') {
      const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
      let lastErr
      for (const access of ACCESS_ORDER) {
        try {
          await put(pathname, body, {
            access,
            addRandomSuffix: false,
            allowOverwrite: true,
            contentType: 'application/json',
            cacheControlMaxAge: 60,
            ...creds,
          })
          return res.status(200).json({ ok: true })
        } catch (err) {
          lastErr = err
        }
      }
      throw lastErr
    }

    res.setHeader('Allow', 'GET, PUT')
    return res.status(405).json({ error: 'Use GET or PUT.' })
  } catch (err) {
    return res.status(500).json({ error: 'Storage error: ' + (err?.message || 'unknown') })
  }
}
