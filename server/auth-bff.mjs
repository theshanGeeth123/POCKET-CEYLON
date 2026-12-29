// Reference Production Auth BFF Server for Pocket Ceylon (Zero External Dependencies)
// Implements:
//   - Fail-closed startup guard: crashes if NODE_ENV=production && ENABLE_DEMO_AUTH=true
//   - HttpOnly; Secure; SameSite=Lax HMAC-SHA256 signed session cookies
//   - Strict Origin CSRF verification on mutating endpoints
//   - Per-IP rate limiting + scrypt password hashing
//   - User-scoped trip storage with server-side payload validation
import http from 'node:http'
import crypto from 'node:crypto'

const NODE_ENV = process.env.NODE_ENV || 'development'
const ENABLE_DEMO_AUTH = process.env.ENABLE_DEMO_AUTH === 'true'
const PORT = Number(process.env.PORT || 8787)
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173'
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex')

// Fail-closed security kill-switch
if (NODE_ENV === 'production' && ENABLE_DEMO_AUTH) {
  console.error('FATAL SECURITY ERROR: ENABLE_DEMO_AUTH=true is forbidden in NODE_ENV=production.')
  process.exit(1)
}
if (NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
  console.error('FATAL SECURITY ERROR: SESSION_SECRET must be explicitly set in production.')
  process.exit(1)
}

const COOKIE_NAME = NODE_ENV === 'production' ? '__Host-pc_sid' : 'pc_sid'
const rateLimits = new Map()
const userTrips = new Map()

// Example user store (replace with Postgres / Supabase / SQLite in production)
const users = new Map()
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}
function verifyPassword(password, stored) {
  const [salt, key] = String(stored).split(':')
  if (!salt || !key) return false
  const derived = crypto.scryptSync(password, salt, 64)
  return crypto.timingSafeEqual(derived, Buffer.from(key, 'hex'))
}

function signSession(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url')
  return `${data}.${sig}`
}

function verifySession(token) {
  if (!token || !token.includes('.')) return null
  const [data, sig] = token.split('.')
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url')
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null
  }
  const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'))
  if (!parsed.exp || Date.now() > parsed.exp) return null
  return parsed
}

function getCookie(req, name) {
  const raw = req.headers.cookie || ''
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return null
}

function readJson(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0
    const chunks = []
    req.on('data', (c) => {
      total += c.length
      if (total > maxBytes) {
        req.destroy()
        reject(new Error('Payload too large'))
      } else chunks.push(c)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
  })
}

function send(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    ...extraHeaders,
  })
  res.end(JSON.stringify(body))
}

function checkRateLimit(ip) {
  const now = Date.now()
  const entry = rateLimits.get(ip) || { count: 0, reset: now + 60_000 }
  if (now > entry.reset) {
    entry.count = 0
    entry.reset = now + 60_000
  }
  entry.count++
  rateLimits.set(ip, entry)
  return entry.count <= 20
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {})

  // CSRF defense on mutating requests
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
    const origin = req.headers.origin
    if (origin && origin !== ALLOWED_ORIGIN) {
      return send(res, 403, { error: 'Forbidden origin' })
    }
  }

  const url = new URL(req.url, `http://127.0.0.1:${PORT}`)
  const session = verifySession(getCookie(req, COOKIE_NAME))

  if (req.method === 'GET' && url.pathname === '/api/auth/me') {
    return send(res, 200, { user: session ? { id: session.uid, name: session.name, email: session.email } : null })
  }

  if (req.method === 'GET' && url.pathname === '/api/auth/google') {
    const clientId = process.env.GOOGLE_CLIENT_ID
    const redirectUri = process.env.GOOGLE_REDIRECT_URI
    if (!clientId || !redirectUri) {
      return send(res, 501, { error: 'Google OAuth not configured (set GOOGLE_CLIENT_ID and GOOGLE_REDIRECT_URI)' })
    }
    const state = crypto.randomBytes(16).toString('hex')
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      access_type: 'online',
      prompt: 'select_account',
    })
    res.writeHead(302, { Location: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` })
    res.end()
    return
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/register') {
    if (!checkRateLimit(req.socket.remoteAddress)) return send(res, 429, { error: 'Too many requests' })
    try {
      const { email, password, name } = await readJson(req, 8192)
      const norm = String(email || '').trim().toLowerCase()
      if (!norm.includes('@') || String(password || '').length < 8) {
        return send(res, 400, { error: 'Valid email and password (min 8 chars) required' })
      }
      if (users.has(norm)) return send(res, 409, { error: 'Account already exists' })
      const uid = crypto.randomUUID()
      const user = { id: uid, email: norm, name: String(name || norm.split('@')[0]).slice(0, 60), hash: hashPassword(password) }
      users.set(norm, user)
      const token = signSession({ uid: user.id, email: user.email, name: user.name, exp: Date.now() + 7 * 86400_000 })
      const cookieFlags = `Path=/; HttpOnly; SameSite=Lax${NODE_ENV === 'production' ? '; Secure' : ''}`
      return send(
        res,
        201,
        { user: { id: user.id, email: user.email, name: user.name } },
        { 'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; ${cookieFlags}` },
      )
    } catch (e) {
      return send(res, 400, { error: e.message })
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    if (!checkRateLimit(req.socket.remoteAddress)) return send(res, 429, { error: 'Too many requests' })
    try {
      const { email, password } = await readJson(req, 8192)
      const norm = String(email || '').trim().toLowerCase()
      const user = users.get(norm)
      if (!user || !verifyPassword(String(password || ''), user.hash)) {
        return send(res, 401, { error: 'Invalid credentials' })
      }
      const token = signSession({ uid: user.id, email: user.email, name: user.name, exp: Date.now() + 7 * 86400_000 })
      const cookieFlags = `Path=/; HttpOnly; SameSite=Lax${NODE_ENV === 'production' ? '; Secure' : ''}`
      return send(
        res,
        200,
        { user: { id: user.id, email: user.email, name: user.name } },
        { 'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; ${cookieFlags}` },
      )
    } catch (e) {
      return send(res, 400, { error: e.message })
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
    const cookieFlags = `Path=/; HttpOnly; SameSite=Lax; Max-Age=0${NODE_ENV === 'production' ? '; Secure' : ''}`
    return send(res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE_NAME}=; ${cookieFlags}` })
  }

  if (url.pathname === '/api/trips') {
    if (!session) return send(res, 401, { error: 'Authentication required' })
    if (req.method === 'GET') {
      return send(res, 200, { trips: userTrips.get(session.uid) || [] })
    }
    if (req.method === 'PUT') {
      try {
        const { trips } = await readJson(req, 512 * 1024)
        if (!Array.isArray(trips) || trips.length > 100) return send(res, 400, { error: 'Invalid trips payload' })
        const sanitized = trips.map((t) => ({
          uid: String(t.uid || '').slice(0, 64),
          name: String(t.name || '').slice(0, 80),
          from: String(t.from || '').slice(0, 120),
          to: String(t.to || '').slice(0, 120),
          days: Math.max(1, Math.min(31, Number(t.days) || 1)),
          note: String(t.note || '').slice(0, 10000),
          stops: Array.isArray(t.stops) ? t.stops.slice(0, 60) : [],
        }))
        userTrips.set(session.uid, sanitized)
        return send(res, 200, { ok: true, count: sanitized.length })
      } catch (e) {
        return send(res, 400, { error: e.message })
      }
    }
  }

  send(res, 404, { error: 'Not found' })
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Pocket Ceylon Auth BFF listening on http://127.0.0.1:${PORT} (env=${NODE_ENV})`)
})
