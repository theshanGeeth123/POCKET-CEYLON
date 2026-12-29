// Production BFF ServerAuthAdapter
// Uses HttpOnly; Secure; SameSite=Lax cookies via fetch(..., { credentials: 'include' }).
// Never stores JWTs, session tokens, or passwords in localStorage.

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

export const SERVER_AUTH_ENABLED = Boolean(API_BASE)

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }))
    throw new Error(err.error || `HTTP ${res.status}`)
  }
  return res.json()
}

export async function fetchServerSession() {
  if (!SERVER_AUTH_ENABLED) return null
  try {
    const data = await apiFetch('/api/auth/me', { method: 'GET' })
    return data.user || null
  } catch {
    return null
  }
}

export async function serverRegister(name, email, password) {
  if (!SERVER_AUTH_ENABLED) {
    throw new Error('Cloud sync server not connected yet. Run `npm run auth:bff` and set VITE_API_BASE_URL to enable cloud accounts; your trips are safely saved on this device.')
  }
  const data = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  })
  return data.user
}

export async function serverSignIn(email, password) {
  if (!SERVER_AUTH_ENABLED) {
    throw new Error('Cloud sync server not connected yet. Run `npm run auth:bff` and set VITE_API_BASE_URL to enable cloud accounts; your trips are safely saved on this device.')
  }
  const data = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  return data.user
}

export function getGoogleAuthUrl() {
  if (!SERVER_AUTH_ENABLED) return ''
  return `${API_BASE}/api/auth/google`
}

export async function serverSignOut() {
  if (!SERVER_AUTH_ENABLED) return
  await apiFetch('/api/auth/logout', { method: 'POST' })
}

export async function syncTripsToServer(trips) {
  if (!SERVER_AUTH_ENABLED) return null
  return apiFetch('/api/trips', {
    method: 'PUT',
    body: JSON.stringify({ trips }),
  })
}
